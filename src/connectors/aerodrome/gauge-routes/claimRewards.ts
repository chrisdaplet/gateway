/**
 * Aerodrome Claim Rewards Route
 */

import { BigNumber } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeClaimRewardsRequest, AerodromeGaugeTxResponse, AerodromeGaugeTxResponseType } from '../schemas';

export const claimRewardsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { network: string; positionAddress: string; gaugeAddress: string };
    Reply: AerodromeGaugeTxResponseType;
  }>(
    '/claim-rewards',
    {
      schema: {
        description: 'Claim pending AERO rewards for a staked position without unstaking.',
        tags: ['/connector/aerodrome'],
        body: AerodromeClaimRewardsRequest,
        response: {
          200: AerodromeGaugeTxResponse,
        },
      },
    },
    async (request): Promise<AerodromeGaugeTxResponseType> => {
      try {
        const { network, positionAddress, gaugeAddress } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const aerodrome = await Aerodrome.getInstance(network);

        // Get wallet signer
        const wallet = await aerodrome.getWallet(walletAddress);
        const tokenId = BigNumber.from(positionAddress);

        // Claim rewards
        const tx = await aerodrome.claimRewards(wallet, gaugeAddress, tokenId);
        await tx.wait();

        return {
          success: true,
          txHash: tx.hash,
          message: `AERO rewards claimed for position ${positionAddress}`,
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
