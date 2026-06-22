"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.claimRewardsRoute = void 0;
const ethers_1 = require("ethers");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const velodrome_1 = require("../velodrome");
const schemas_1 = require("../schemas");
const claimRewardsRoute = async (fastify) => {
    fastify.post('/claim-rewards', {
        schema: {
            description: 'Claim pending VELO rewards for a staked position without unstaking.',
            tags: ['/connector/velodrome'],
            body: schemas_1.VelodromeClaimRewardsRequest,
            response: {
                200: schemas_1.VelodromeGaugeTxResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, positionAddress, gaugeAddress } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            const velodrome = await velodrome_1.Velodrome.getInstance(network);
            const wallet = await velodrome.getWallet(walletAddress);
            const tokenId = ethers_1.BigNumber.from(positionAddress);
            const tx = await velodrome.claimRewards(wallet, gaugeAddress, tokenId);
            await tx.wait();
            return {
                success: true,
                txHash: tx.hash,
                message: `VELO rewards claimed for position ${positionAddress}`,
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