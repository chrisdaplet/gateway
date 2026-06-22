/**
 * Velodrome Claim Rewards Route
 */

import { BigNumber } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { VelodromeClaimRewardsRequest, VelodromeGaugeTxResponse, VelodromeGaugeTxResponseType } from '../schemas';
import { Velodrome } from '../velodrome';

export const claimRewardsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { network: string; positionAddress: string; gaugeAddress: string };
    Reply: VelodromeGaugeTxResponseType;
  }>(
    '/claim-rewards',
    {
      schema: {
        description: 'Claim pending VELO rewards for a staked position without unstaking.',
        tags: ['/connector/velodrome'],
        body: VelodromeClaimRewardsRequest,
        response: {
          200: VelodromeGaugeTxResponse,
        },
      },
    },
    async (request): Promise<VelodromeGaugeTxResponseType> => {
      try {
        const { network, positionAddress, gaugeAddress } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const velodrome = await Velodrome.getInstance(network);

        // Get wallet signer
        const wallet = await velodrome.getWallet(walletAddress);
        const tokenId = BigNumber.from(positionAddress);

        // Claim rewards
        const tx = await velodrome.claimRewards(wallet, gaugeAddress, tokenId);
        await tx.wait();

        return {
          success: true,
          txHash: tx.hash,
          message: `VELO rewards claimed for position ${positionAddress}`,
        };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError(`Failed to claim rewards: ${e.message}`);
      }
    },
  );
};

export default claimRewardsRoute;
