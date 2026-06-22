"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.poolInfoRoute = void 0;
exports.getPoolInfo = getPoolInfo;
const ethers_1 = require("ethers");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
async function getPoolInfo(network, poolAddress) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    if (!poolAddress) {
        throw error_handler_1.httpErrors.badRequest('Pool address is required');
    }
    const poolInfo = await aerodrome.getPoolInfo(poolAddress);
    const token0 = await aerodrome.getToken(poolInfo.token0);
    const token1 = await aerodrome.getToken(poolInfo.token1);
    const price = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
    const feePct = poolInfo.fee / 1000000;
    const liquidityStr = poolInfo.liquidity.toString();
    const baseTokenAmount = parseFloat(ethers_1.ethers.utils.formatUnits(liquidityStr, token0.decimals));
    const quoteTokenAmount = parseFloat(ethers_1.ethers.utils.formatUnits(liquidityStr, token1.decimals));
    return {
        address: poolAddress,
        baseTokenAddress: poolInfo.token0,
        quoteTokenAddress: poolInfo.token1,
        binStep: poolInfo.tickSpacing,
        feePct: feePct,
        price: price,
        baseTokenAmount: baseTokenAmount,
        quoteTokenAmount: quoteTokenAmount,
        activeBinId: poolInfo.tick,
    };
}
const poolInfoRoute = async (fastify) => {
    fastify.get('/pool-info', {
        schema: {
            description: 'Get CLMM pool information from Aerodrome Slipstream',
            tags: ['/connector/aerodrome'],
            querystring: schemas_1.AerodromeClmmGetPoolInfoRequest,
            response: {
                200: clmm_schema_1.PoolInfoSchema,
            },
        },
    }, async (request) => {
        try {
            const { poolAddress, network } = request.query;
            return await getPoolInfo(network, poolAddress);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to fetch pool info');
        }
    });
};
exports.poolInfoRoute = poolInfoRoute;
exports.default = exports.poolInfoRoute;
//# sourceMappingURL=poolInfo.js.map