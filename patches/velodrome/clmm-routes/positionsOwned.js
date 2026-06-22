"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.positionsOwnedRoute = void 0;
const typebox_1 = require("@sinclair/typebox");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const schemas_1 = require("../schemas");
const velodrome_1 = require("../velodrome");
const PositionResponse = typebox_1.Type.Object({
    tokenId: typebox_1.Type.String(),
    poolAddress: typebox_1.Type.String(),
    token0: typebox_1.Type.String(),
    token1: typebox_1.Type.String(),
    tickLower: typebox_1.Type.Number(),
    tickUpper: typebox_1.Type.Number(),
    liquidity: typebox_1.Type.String(),
    tokensOwed0: typebox_1.Type.String(),
    tokensOwed1: typebox_1.Type.String(),
});
const PositionsOwnedResponse = typebox_1.Type.Object({
    positions: typebox_1.Type.Array(PositionResponse),
});
const positionsOwnedRoute = async (fastify) => {
    fastify.get('/positions-owned', {
        schema: {
            description: 'Get all Velodrome CLMM positions owned by a wallet',
            tags: ['/connector/velodrome'],
            querystring: schemas_1.VelodromeClmmPositionsOwnedRequest,
            response: {
                200: PositionsOwnedResponse,
            },
        },
    }, async (request) => {
        try {
            const { network } = request.query;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const velodrome = await velodrome_1.Velodrome.getInstance(network);
            const positions = await velodrome.getPositionsOwned(walletAddress);
            const formattedPositions = await Promise.all(positions.map(async (pos) => {
                const poolAddress = await velodrome.getPool(pos.token0, pos.token1, pos.tickSpacing);
                return {
                    tokenId: pos.tokenId.toString(),
                    poolAddress,
                    token0: pos.token0,
                    token1: pos.token1,
                    tickLower: pos.tickLower,
                    tickUpper: pos.tickUpper,
                    liquidity: pos.liquidity.toString(),
                    tokensOwed0: pos.tokensOwed0.toString(),
                    tokensOwed1: pos.tokensOwed1.toString(),
                };
            }));
            return { positions: formattedPositions };
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to get positions');
        }
    });
};
exports.positionsOwnedRoute = positionsOwnedRoute;
exports.default = exports.positionsOwnedRoute;
//# sourceMappingURL=positionsOwned.js.map