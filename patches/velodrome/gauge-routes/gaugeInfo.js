"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gaugeInfoRoute = void 0;
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const velodrome_1 = require("../velodrome");
const schemas_1 = require("../schemas");
const gaugeInfoRoute = async (fastify) => {
    fastify.get('/gauge-info', {
        schema: {
            description: 'Get gauge information for a pool. Gauges allow staking LP NFTs to earn VELO emissions.',
            tags: ['/connector/velodrome'],
            querystring: schemas_1.VelodromeGaugeInfoRequest,
            response: {
                200: schemas_1.VelodromeGaugeInfoResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress } = request.query;
            const velodrome = await velodrome_1.Velodrome.getInstance(network);
            const gaugeAddress = await velodrome.getGaugeForPool(poolAddress);
            if (!gaugeAddress || gaugeAddress === '0x0000000000000000000000000000000000000000') {
                throw error_handler_1.httpErrors.notFound(`No gauge found for pool ${poolAddress}`);
            }
            const [rewardToken, isAlive] = await Promise.all([
                velodrome.getRewardToken(gaugeAddress),
                velodrome.isGaugeAlive(gaugeAddress),
            ]);
            return {
                gaugeAddress,
                poolAddress,
                rewardToken,
                isAlive,
            };
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to get gauge info');
        }
    });
};
exports.gaugeInfoRoute = gaugeInfoRoute;
exports.default = exports.gaugeInfoRoute;
//# sourceMappingURL=gaugeInfo.js.map