"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stakePositionRoute = void 0;
exports.stakePosition = stakePosition;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_contracts_1 = require("../aerodrome.contracts");

async function stakePosition(network, walletAddress, positionAddress, poolAddress) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const wallet = await aerodrome.getWallet(walletAddress);

    // Get pool to find gauge
    const poolContract = new ethers_1.ethers.Contract(
        poolAddress,
        aerodrome_contracts_1.POOL_ABI,
        wallet
    );

    const gaugeAddress = await poolContract.gauge();
    if (!gaugeAddress || gaugeAddress === ethers_1.ethers.constants.AddressZero) {
        throw error_handler_1.httpErrors.badRequest('No gauge found for this pool');
    }

    logger_1.logger.info(`StakePosition: gauge=${gaugeAddress}, tokenId=${positionAddress}`);

    const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);
    const nftManagerAddress = nftManager.address;

    // Approve gauge to transfer NFT
    const approvedAddress = await nftManager.getApproved(positionAddress);
    if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
        logger_1.logger.info(`StakePosition: approving gauge ${gaugeAddress} for tokenId ${positionAddress}`);
        const approveTx = await nftManager.approve(gaugeAddress, positionAddress);
        await approveTx.wait();
    }

    // Stake in gauge
    const gaugeContract = new ethers_1.ethers.Contract(
        gaugeAddress,
        aerodrome_contracts_1.GAUGE_ABI,
        wallet
    );

    const stakeTx = await gaugeContract.deposit(positionAddress);
    const receipt = await stakeTx.wait();

    const gasUsed = receipt.gasUsed;
    const effectiveGasPrice = receipt.effectiveGasPrice || stakeTx.gasPrice;
    const gasFee = parseFloat(ethers_1.ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));

    return {
        signature: receipt.transactionHash,
        status: chain_schema_1.TransactionStatus.CONFIRMED,
        data: {
            fee: gasFee,
            gaugeAddress: gaugeAddress,
            positionAddress: positionAddress,
            action: 'stake'
        },
    };
}

const stakePositionRoute = async (fastify) => {
    fastify.post('/stake-position', {
        schema: {
            description: 'Stake an Aerodrome CLMM position in gauge for AERO rewards',
            tags: ['/connector/aerodrome'],
            body: {
                type: 'object',
                required: ['network', 'positionAddress', 'poolAddress'],
                properties: {
                    network: { type: 'string', const: 'base' },
                    positionAddress: { type: 'string' },
                    poolAddress: { type: 'string' },
                },
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress, poolAddress } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await stakePosition(network, walletAddress, positionAddress, poolAddress);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to stake position: ' + e.message);
        }
    });
};
exports.stakePositionRoute = stakePositionRoute;
exports.default = exports.stakePositionRoute;
