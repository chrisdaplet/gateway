"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.closePositionRoute = void 0;
exports.closePosition = closePosition;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
async function closePosition(network, walletAddress, positionAddress, _slippagePct = 2) {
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
    const deadline = Math.floor(Date.now() / 1000) + 60 * 20;
    const decreaseParams = {
        tokenId: tokenId,
        liquidity: position.liquidity,
        amount0Min: 0,
        amount1Min: 0,
        deadline: deadline,
    };
    const decreaseTx = await nftManager.decreaseLiquidity(decreaseParams);
    await decreaseTx.wait();
    const MaxUint128 = ethers_1.BigNumber.from(2).pow(128).sub(1);
    const collectParams = {
        tokenId: tokenId,
        recipient: walletAddress,
        amount0Max: MaxUint128,
        amount1Max: MaxUint128,
    };
    const collectTx = await nftManager.collect(collectParams);
    const collectReceipt = await collectTx.wait();
    try {
        const burnTx = await nftManager.burn(tokenId);
        await burnTx.wait();
    }
    catch (e) {
        logger_1.logger.warn(`Could not burn position NFT: ${e}`);
    }
    let amount0Collected = 0;
    let amount1Collected = 0;
    for (const log of collectReceipt.logs) {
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
    const gasUsed = collectReceipt.gasUsed;
    const effectiveGasPrice = collectReceipt.effectiveGasPrice || collectTx.gasPrice;
    const gasFee = parseFloat(ethers_1.ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));
    const baseFeeAmount = parseFloat(ethers_1.ethers.utils.formatUnits(position.tokensOwed0.toString(), token0.decimals));
    const quoteFeeAmount = parseFloat(ethers_1.ethers.utils.formatUnits(position.tokensOwed1.toString(), token1.decimals));
    return {
        signature: collectReceipt.transactionHash,
        status: chain_schema_1.TransactionStatus.CONFIRMED,
        data: {
            fee: gasFee,
            positionRentRefunded: 0,
            baseTokenAmountRemoved: amount0Collected,
            quoteTokenAmountRemoved: amount1Collected,
            baseFeeAmountCollected: baseFeeAmount,
            quoteFeeAmountCollected: quoteFeeAmount,
        },
    };
}
const closePositionRoute = async (fastify) => {
    fastify.post('/close-position', {
        schema: {
            description: 'Close an Aerodrome CLMM position (remove all liquidity and collect fees)',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeClmmClosePositionRequest,
            response: {
                200: clmm_schema_1.ClosePositionResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress, slippagePct } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await closePosition(network, walletAddress, positionAddress, slippagePct);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to close position');
        }
    });
};
exports.closePositionRoute = closePositionRoute;
exports.default = exports.closePositionRoute;
//# sourceMappingURL=closePosition.js.map