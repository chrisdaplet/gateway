"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stakedPositionsRoute = void 0;
const typebox_1 = require("@sinclair/typebox");
const ethers_1 = require("ethers");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const velodrome_1 = require("../velodrome");
const schemas_1 = require("../schemas");
const stakedPositionsRoute = async (fastify) => {
    fastify.get('/staked-positions', {
        schema: {
            description: 'Get all positions staked in a gauge by the authenticated wallet',
            tags: ['/connector/velodrome'],
            querystring: schemas_1.VelodromeStakedPositionsRequest,
            response: {
                200: typebox_1.Type.Array(schemas_1.VelodromeStakedPositionInfo),
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress, gaugeAddress: directGaugeAddress } = request.query;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const velodrome = await velodrome_1.Velodrome.getInstance(network);
            let gaugeAddress = directGaugeAddress;
            if (!gaugeAddress && poolAddress) {
                gaugeAddress = await velodrome.getGaugeForPool(poolAddress);
                if (gaugeAddress === ethers_1.ethers.constants.AddressZero) {
                    return [];
                }
            }
            if (!gaugeAddress) {
                throw error_handler_1.httpErrors.badRequest('Either poolAddress or gaugeAddress is required');
            }
            const stakedTokenIds = await velodrome.getStakedPositions(gaugeAddress, walletAddress);
            const positions = [];
            for (const tokenId of stakedTokenIds) {
                const earnedRewards = await velodrome.getEarnedRewards(gaugeAddress, tokenId);
                positions.push({
                    tokenId: tokenId.toString(),
                    gaugeAddress,
                    poolAddress: poolAddress || '',
                    earnedRewards: earnedRewards.toString(),
                    earnedRewardsFormatted: parseFloat(ethers_1.ethers.utils.formatUnits(earnedRewards, 18)),
                });
            }
            return positions;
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