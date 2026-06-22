/**
 * Aerodrome Unstake Position Route
 */

import { BigNumber } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeUnstakePositionRequest, AerodromeGaugeTxResponse, AerodromeGaugeTxResponseType } from '../schemas';

export const unstakePositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { network: string; positionAddress: string; gaugeAddress: string };
    Reply: AerodromeGaugeTxResponseType;
  }>(
    '/unstake-position',
    {
      schema: {
        description: 'Unstake an LP NFT position from a gauge. This will also claim any pending AERO rewards.',
        tags: ['/connector/aerodrome'],
        body: AerodromeUnstakePositionRequest,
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

        // Unstake the position (this also claims rewards)
        const tx = await aerodrome.unstakePosition(wallet, gaugeAddress, tokenId);
        await tx.wait();

        return {
          success: true,
          txHash: tx.hash,
          message: `Position ${positionAddress} unstaked from gauge ${gaugeAddress}. Any pending rewards have been claimed.`,
        };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError(`Failed to unstake position: ${e.message}`);
      }
    },
  );
};

export default unstakePositionRoute;
