"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.unstakePositionRoute = void 0;
exports.unstakePosition = unstakePosition;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_contracts_1 = require("../aerodrome.contracts");

async function unstakePosition(network, walletAddress, positionAddress, poolAddress) {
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

    logger_1.logger.info(`UnstakePosition: gauge=${gaugeAddress}, tokenId=${positionAddress}`);

    // Unstake from gauge (withdraw returns NFT to wallet)
    const gaugeContract = new ethers_1.ethers.Contract(
        gaugeAddress,
        aerodrome_contracts_1.GAUGE_ABI,
        wallet
    );

    const unstakeTx = await gaugeContract.withdraw(positionAddress);
    const receipt = await unstakeTx.wait();

    const gasUsed = receipt.gasUsed;
    const effectiveGasPrice = receipt.effectiveGasPrice || unstakeTx.gasPrice;
    const gasFee = parseFloat(ethers_1.ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));

    return {
        signature: receipt.transactionHash,
        status: chain_schema_1.TransactionStatus.CONFIRMED,
        data: {
            fee: gasFee,
            gaugeAddress: gaugeAddress,
            positionAddress: positionAddress,
            action: 'unstake'
        },
    };
}

const unstakePositionRoute = async (fastify) => {
    fastify.post('/unstake-position', {
        schema: {
            description: 'Unstake an Aerodrome CLMM position from gauge',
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
            return await unstakePosition(network, walletAddress, positionAddress, poolAddress);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to unstake position: ' + e.message);
        }
    });
};
exports.unstakePositionRoute = unstakePositionRoute;
exports.default = exports.unstakePositionRoute;
