"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimRewardsRoute = void 0;
const ethers_1 = require("ethers");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const schemas_1 = require("../schemas");
const claimRewardsRoute = async (fastify) => {
    fastify.post('/claim-rewards', {
        schema: {
            description: 'Claim pending AERO rewards for a staked position without unstaking.',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeClaimRewardsRequest,
            response: {
                200: schemas_1.AerodromeGaugeTxResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress, gaugeAddress } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
            const wallet = await aerodrome.getWallet(walletAddress);
            const tokenId = ethers_1.BigNumber.from(positionAddress);
            const tx = await aerodrome.claimRewards(wallet, gaugeAddress, tokenId);
            await tx.wait();
            return {
                success: true,
                txHash: tx.hash,
                message: `AERO rewards claimed for position ${positionAddress}`,
            };
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError(`Failed to claim rewards: ${e.message}`);
        }
    });
};
exports.claimRewardsRoute = claimRewardsRoute;
exports.default = exports.claimRewardsRoute;
//# sourceMappingURL=claimRewards.js.map