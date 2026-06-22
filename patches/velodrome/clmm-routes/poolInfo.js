"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.poolInfoRoute = void 0;
const typebox_1 = require("@sinclair/typebox");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const schemas_1 = require("../schemas");
const velodrome_1 = require("../velodrome");
const VelodromePoolInfoResponse = typebox_1.Type.Object({
    address: typebox_1.Type.String(),
    baseTokenAddress: typebox_1.Type.String(),
    quoteTokenAddress: typebox_1.Type.String(),
    feePct: typebox_1.Type.Number(),
    price: typebox_1.Type.Number(),
    baseTokenAmount: typebox_1.Type.Number(),
    quoteTokenAmount: typebox_1.Type.Number(),
    tickSpacing: typebox_1.Type.Number(),
    currentTick: typebox_1.Type.Number(),
    liquidity: typebox_1.Type.String(),
});
const poolInfoRoute = async (fastify) => {
    fastify.get('/pool-info', {
        schema: {
            description: 'Get Velodrome CLMM pool information',
            tags: ['/connector/velodrome'],
            querystring: schemas_1.VelodromeClmmPoolInfoRequest,
            response: {
                200: VelodromePoolInfoResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress } = request.query;
            const velodrome = await velodrome_1.Velodrome.getInstance(network);
            const poolInfo = await velodrome.getPoolInfo(poolAddress);
            const token0 = await velodrome.getToken(poolInfo.token0);
            const token1 = await velodrome.getToken(poolInfo.token1);
            const price = velodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
            const feePct = poolInfo.fee / 10000;
            return {
                address: poolAddress,
                baseTokenAddress: poolInfo.token0,
                quoteTokenAddress: poolInfo.token1,
                feePct,
                price,
                baseTokenAmount: 0,
                quoteTokenAmount: 0,
                tickSpacing: poolInfo.tickSpacing,
                currentTick: poolInfo.tick,
                liquidity: poolInfo.liquidity.toString(),
            };
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to get pool info');
        }
    });
};
exports.poolInfoRoute = poolInfoRoute;
exports.default = exports.poolInfoRoute;
//# sourceMappingURL=poolInfo.js.map