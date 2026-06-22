"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.collectFeesRoute = void 0;
exports.collectFees = collectFees;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
async function collectFees(network, walletAddress, positionAddress) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const wallet = await aerodrome.getWallet(walletAddress);
    const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);
    const tokenId = ethers_1.BigNumber.from(positionAddress);
    const position = await aerodrome.getPositionByTokenId(tokenId);
    if (!position) {
        throw error_handler_1.httpErrors.notFound('Position not found or has no liquidity');
    }
    const token0 = await aerodrome.getToken(position.token0);
    const token1 = await aerodrome.getToken(position.token1);
    const MaxUint128 = ethers_1.BigNumber.from(2).pow(128).sub(1);
    const collectParams = {
        tokenId: tokenId,
        recipient: walletAddress,
        amount0Max: MaxUint128,
        amount1Max: MaxUint128,
    };
    const tx = await nftManager.collect(collectParams);
    const receipt = await tx.wait();
    let amount0Collected = 0;
    let amount1Collected = 0;
    for (const log of receipt.logs) {
        try {
            const parsed = nftManager.interface.parseLog(log);
            if (parsed.name === 'Collect') {
                amount0Collected = parseFloat(ethers_1.ethers.utils.formatUnits(parsed.args.amount0, token0.decimals));
                amount1Collected = parseFloat(ethers_1.ethers.utils.formatUnits(parsed.args.amount1, token1.decimals));
                break;
            }
        }
        catch {
        }
    }
    const gasUsed = receipt.gasUsed;
    const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
    const gasFee = parseFloat(ethers_1.ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));
    return {
        signature: receipt.transactionHash,
        status: chain_schema_1.TransactionStatus.CONFIRMED,
        data: {
            fee: gasFee,
            baseFeeAmountCollected: amount0Collected,
            quoteFeeAmountCollected: amount1Collected,
        },
    };
}
const collectFeesRoute = async (fastify) => {
    fastify.post('/collect-fees', {
        schema: {
            description: 'Collect accumulated fees from an Aerodrome CLMM position',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeClmmCollectFeesRequest,
            response: {
                200: clmm_schema_1.CollectFeesResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await collectFees(network, walletAddress, positionAddress);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to collect fees');
        }
    });
};
exports.collectFeesRoute = collectFeesRoute;
exports.default = exports.collectFeesRoute;
//# sourceMappingURL=collectFees.js.map