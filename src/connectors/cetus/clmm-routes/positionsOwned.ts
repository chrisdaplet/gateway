import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { CetusPositionInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmPositionsOwnedRequestSchema, CetusClmmPositionsOwnedRequest } from '../schemas';

export const positionsOwnedRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: CetusClmmPositionsOwnedRequest;
  }>('/positions-owned', {
    schema: {
      description: 'Get all Cetus CLMM positions owned by a wallet',
      tags: ['/connector/cetus'],
      querystring: CetusClmmPositionsOwnedRequestSchema,
      response: {
        200: Type.Array(CetusPositionInfoSchema),
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, poolAddress } = request.query;

        const cetus = await Cetus.getInstance(network);
        const positions = await cetus.getPositionsForWallet(walletAddress, poolAddress);

        return positions;
      } catch (e: any) {
        logger.error('Error in positions-owned:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError('Error processing the request');
      }
    },
  });
};

export default positionsOwnedRoute;
