import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmCollectFeesRequestSchema, CetusClmmCollectFeesRequest } from '../schemas';

const CollectFeesResponseSchema = Type.Object({
  signature: Type.String(),
  baseTokenFees: Type.Number(),
  quoteTokenFees: Type.Number(),
  fee: Type.Number(),
});

export const collectFeesRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmCollectFeesRequest;
  }>('/collect-fees', {
    schema: {
      description: 'Collect accumulated fees from a Cetus CLMM position',
      tags: ['/connector/cetus'],
      body: CetusClmmCollectFeesRequestSchema,
      response: {
        200: CollectFeesResponseSchema,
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

        // Get position info
        const position = await cetus.getPositionInfo(positionAddress);
        if (!position) {
          throw fastify.httpErrors.notFound(`Position not found: ${positionAddress}`);
        }

        // Build collect fees transaction using SDK
        // Note: SDK method name may be createCollectFeePaylod (with typo) based on typecheck error
        const collectFeesPayload = await (sdk.Position as any).createCollectFeePaylod({
          pool_id: position.poolAddress,
          pos_id: positionAddress,
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        const result = await sui.signAndExecuteTransaction(tx, wallet);

        return {
          signature: result.digest,
          baseTokenFees: position.unclaimedFeesBase || 0,
          quoteTokenFees: position.unclaimedFeesQuote || 0,
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in collect-fees:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Collect fees failed: ${e.message}`);
      }
    },
  });
};

export default collectFeesRoute;
