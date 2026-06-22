import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmClosePositionRequestSchema, CetusClmmClosePositionRequest } from '../schemas';

const ClosePositionResponseSchema = Type.Object({
  signature: Type.String(),
  baseTokenAmount: Type.Number(),
  quoteTokenAmount: Type.Number(),
  baseTokenFees: Type.Number(),
  quoteTokenFees: Type.Number(),
  fee: Type.Number(),
});

export const closePositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmClosePositionRequest;
  }>('/close-position', {
    schema: {
      description: 'Close a Cetus CLMM position (removes all liquidity and collects fees)',
      tags: ['/connector/cetus'],
      body: CetusClmmClosePositionRequestSchema,
      response: {
        200: ClosePositionResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, positionAddress, walletAddress } = request.body;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);
        const sdk = cetus.getSDK();

        // Get wallet
        const wallet = await sui.getWallet(walletAddress);

        // Get position info before closing
        const position = await cetus.getPositionInfo(positionAddress);
        if (!position) {
          throw fastify.httpErrors.notFound(`Position not found: ${positionAddress}`);
        }

        // Build close position transaction (remove all liquidity + collect fees + burn NFT)
        const closePositionPayload = await (sdk.Position as any).closePositionPayload({
          pool_id: position.poolAddress,
          pos_id: positionAddress,
          min_amount_a: '0',
          min_amount_b: '0',
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        const result = await sui.signAndExecuteTransaction(tx, wallet);

        return {
          signature: result.digest,
          baseTokenAmount: position.baseTokenAmount || 0,
          quoteTokenAmount: position.quoteTokenAmount || 0,
          baseTokenFees: position.unclaimedFeesBase || 0,
          quoteTokenFees: position.unclaimedFeesQuote || 0,
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in close-position:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Close position failed: ${e.message}`);
      }
    },
  });
};

export default closePositionRoute;
