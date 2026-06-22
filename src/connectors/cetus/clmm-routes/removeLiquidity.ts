import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmRemoveLiquidityRequestSchema, CetusClmmRemoveLiquidityRequest } from '../schemas';

const RemoveLiquidityResponseSchema = Type.Object({
  signature: Type.String(),
  baseTokenAmount: Type.Number(),
  quoteTokenAmount: Type.Number(),
  fee: Type.Number(),
});

export const removeLiquidityRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmRemoveLiquidityRequest;
  }>('/remove-liquidity', {
    schema: {
      description: 'Remove liquidity from a Cetus CLMM position',
      tags: ['/connector/cetus'],
      body: CetusClmmRemoveLiquidityRequestSchema,
      response: {
        200: RemoveLiquidityResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, positionAddress, walletAddress, liquidityPct } = request.body;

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

        // Calculate liquidity to remove
        const liquidityBN = BigInt(position.liquidity);
        const liquidityToRemove = (liquidityBN * BigInt(liquidityPct || 100)) / BigInt(100);

        // Build remove liquidity transaction using SDK
        const removeLiquidityPayload = await (sdk.Position as any).createRemoveLiquidityPayload({
          pool_id: position.poolAddress,
          pos_id: positionAddress,
          delta_liquidity: liquidityToRemove.toString(),
          min_amount_a: '0',
          min_amount_b: '0',
          collect_fee: false,
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        const result = await sui.signAndExecuteTransaction(tx, wallet);

        return {
          signature: result.digest,
          baseTokenAmount: 0,
          quoteTokenAmount: 0,
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in remove-liquidity:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Remove liquidity failed: ${e.message}`);
      }
    },
  });
};

export default removeLiquidityRoute;
