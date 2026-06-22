import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmQuoteSwapRequestSchema, CetusClmmQuoteSwapRequest } from '../schemas';

const QuoteSwapResponseSchema = Type.Object({
  expectedAmountOut: Type.String(),
  minAmountOut: Type.String(),
  priceImpact: Type.Number(),
  fee: Type.String(),
});

export const quoteSwapRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: CetusClmmQuoteSwapRequest;
    Reply: {
      expectedAmountOut: string;
      minAmountOut: string;
      priceImpact: number;
      fee: string;
    };
  }>('/quote-swap', {
    schema: {
      description: 'Get a quote for swapping tokens on Cetus CLMM',
      tags: ['/connector/cetus'],
      querystring: CetusClmmQuoteSwapRequestSchema,
      response: {
        200: QuoteSwapResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, poolAddress, tokenIn, tokenOut, amount, side, slippagePct } = request.query;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);

        // Resolve token addresses
        const tokenInInfo = await sui.getToken(tokenIn);
        const tokenOutInfo = await sui.getToken(tokenOut);

        if (!tokenInInfo) {
          throw fastify.httpErrors.notFound(`Token not found: ${tokenIn}`);
        }
        if (!tokenOutInfo) {
          throw fastify.httpErrors.notFound(`Token not found: ${tokenOut}`);
        }

        const quote = await cetus.quoteSwap(
          poolAddress,
          tokenInInfo.address,
          tokenOutInfo.address,
          amount,
          side,
          slippagePct || 1,
        );

        return quote;
      } catch (e) {
        logger.error('Error in quote-swap:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError('Error processing the request');
      }
    },
  });
};

export default quoteSwapRoute;
