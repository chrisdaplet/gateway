"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.gaugeInfoRoute = void 0;
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
const gaugeInfoRoute = async (fastify) => {
    fastify.get('/gauge-info', {
        schema: {
            description: 'Get gauge information for a pool. Gauges allow staking LP NFTs to earn AERO emissions.',
            tags: ['/connector/aerodrome'],
            querystring: schemas_1.AerodromeGaugeInfoRequest,
            response: {
                200: schemas_1.AerodromeGaugeInfoResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress } = request.query;
            const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
            const gaugeInfo = await aerodrome.getGaugeInfo(poolAddress);
            if (!gaugeInfo) {
                throw error_handler_1.httpErrors.notFound(`No gauge found for pool ${poolAddress}`);
            }
            return {
                gaugeAddress: gaugeInfo.gaugeAddress,
                poolAddress: gaugeInfo.poolAddress,
                rewardToken: gaugeInfo.rewardToken,
                isAlive: gaugeInfo.isAlive,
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