"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.positionsOwnedRoute = void 0;
exports.getPositionsOwned = getPositionsOwned;
const typebox_1 = require("@sinclair/typebox");
const ethers_1 = require("ethers");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
async function formatPosition(aerodrome, position, poolAddress) {
    const token0 = await aerodrome.getToken(position.token0);
    const token1 = await aerodrome.getToken(position.token1);
    const lowerPrice = aerodrome.tickToPrice(position.tickLower);
    const upperPrice = aerodrome.tickToPrice(position.tickUpper);
    let currentPrice = 0;
    let actualPoolAddress = poolAddress || '';
    if (poolAddress) {
        try {
            const poolInfo = await aerodrome.getPoolInfo(poolAddress);
            currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
        }
        catch (e) {
            logger_1.logger.warn(`Could not get pool info for position: ${e}`);
        }
    }
    else {
        try {
            actualPoolAddress = await aerodrome.getPoolAddress(position.token0, position.token1, position.tickSpacing);
            if (actualPoolAddress && actualPoolAddress !== ethers_1.ethers.constants.AddressZero) {
                const poolInfo = await aerodrome.getPoolInfo(actualPoolAddress);
                currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
            }
        }
        catch (e) {
            logger_1.logger.warn(`Could not find pool for position: ${e}`);
        }
    }
    const liquidityBN = position.liquidity;
    let baseTokenAmount = 0;
    let quoteTokenAmount = 0;
    try {
        const L = parseFloat(liquidityBN.toString());
        const estimatedTotalUSD = L / 1e18;
        if (currentPrice > 0) {
            const priceRatio = Math.min(Math.max((currentPrice - lowerPrice) / (upperPrice - lowerPrice), 0), 1);
            const baseRatio = 1 - priceRatio;
            const quoteRatio = priceRatio;
            baseTokenAmount = (estimatedTotalUSD * baseRatio) / currentPrice;
            quoteTokenAmount = estimatedTotalUSD * quoteRatio;
        }
        else {
            baseTokenAmount = estimatedTotalUSD / 2 / (lowerPrice + upperPrice) * 2;
            quoteTokenAmount = estimatedTotalUSD / 2;
        }
    }
    catch (e) {
        logger_1.logger.warn(`Error calculating position amounts: ${e}`);
    }
    const baseFeeAmount = parseFloat(ethers_1.ethers.utils.formatUnits(position.tokensOwed0.toString(), token0.decimals));
    const quoteFeeAmount = parseFloat(ethers_1.ethers.utils.formatUnits(position.tokensOwed1.toString(), token1.decimals));
    return {
        address: position.tokenId.toString(),
        poolAddress: actualPoolAddress,
        baseTokenAddress: position.token0,
        quoteTokenAddress: position.token1,
        baseTokenAmount: baseTokenAmount,
        quoteTokenAmount: quoteTokenAmount,
        price: currentPrice,
        lowerPrice: lowerPrice,
        upperPrice: upperPrice,
        baseFeeAmount: baseFeeAmount,
        quoteFeeAmount: quoteFeeAmount,
        lowerBinId: position.tickLower,
        upperBinId: position.tickUpper,
    };
}
async function getPositionsOwned(network, walletAddress, poolAddress) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    if (!walletAddress) {
        return [];
    }
    let positions;
    if (poolAddress) {
        positions = await aerodrome.getPositionsForPool(walletAddress, poolAddress);
    }
    else {
        positions = await aerodrome.getPositionsOwnedByWallet(walletAddress);
    }
    const formattedPositions = await Promise.all(positions.map((pos) => formatPosition(aerodrome, pos, poolAddress)));
    return formattedPositions;
}
const positionsOwnedRoute = async (fastify) => {
    fastify.get('/positions-owned', {
        schema: {
            description: 'Get all CLMM positions owned by the authenticated wallet',
            tags: ['/connector/aerodrome'],
            querystring: schemas_1.AerodromeClmmPositionsOwnedRequest,
            response: {
                200: typebox_1.Type.Array(clmm_schema_1.PositionInfoSchema),
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress } = request.query;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await getPositionsOwned(network, walletAddress, poolAddress);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to fetch positions');
        }
    });
};
exports.positionsOwnedRoute = positionsOwnedRoute;
exports.default = exports.positionsOwnedRoute;
//# sourceMappingURL=positionsOwned.js.map