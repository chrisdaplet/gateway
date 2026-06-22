"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stakedPositionsRoute = void 0;
const typebox_1 = require("@sinclair/typebox");
const ethers_1 = require("ethers");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
const stakedPositionsRoute = async (fastify) => {
    fastify.get('/staked-positions', {
        schema: {
            description: 'Get all positions staked in a gauge by the authenticated wallet',
            tags: ['/connector/aerodrome'],
            querystring: schemas_1.AerodromeStakedPositionsRequest,
            response: {
                200: typebox_1.Type.Array(schemas_1.AerodromeStakedPositionInfo),
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress, gaugeAddress: directGaugeAddress } = request.query;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
            let gaugeAddress = directGaugeAddress;
            if (!gaugeAddress && poolAddress) {
                gaugeAddress = await aerodrome.getGaugeForPool(poolAddress);
                if (gaugeAddress === ethers_1.ethers.constants.AddressZero) {
                    return [];
                }
            }
            if (!gaugeAddress) {
                throw error_handler_1.httpErrors.badRequest('Either poolAddress or gaugeAddress is required');
            }
            const stakedPositions = await aerodrome.getStakedPositions(walletAddress, gaugeAddress);
            return stakedPositions.map((pos) => ({
                tokenId: pos.tokenId.toString(),
                gaugeAddress: pos.gaugeAddress,
                poolAddress: pos.poolAddress,
                earnedRewards: pos.earnedRewards.toString(),
                earnedRewardsFormatted: parseFloat(ethers_1.ethers.utils.formatUnits(pos.earnedRewards, 18)),
            }));
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to fetch staked positions');
        }
    });
};
exports.stakedPositionsRoute = stakedPositionsRoute;
exports.default = exports.stakedPositionsRoute;
//# sourceMappingURL=stakedPositions.js.map