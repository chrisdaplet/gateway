import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinPositionsRequestSchema, BluefinPositionsResponseSchema } from '../schemas';

export const getPositionsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; walletAddress: string; symbol?: string };
  }>('/positions', {
    schema: {
      description: 'Get perpetual positions for a wallet',
      tags: ['/connector/bluefin'],
      querystring: BluefinPositionsRequestSchema,
      response: {
        200: BluefinPositionsResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol } = request.query;
        const bluefin = await Bluefin.getInstance(network);
        const positions = await bluefin.getPositions(walletAddress, symbol);

        return { positions };
      } catch (e: any) {
        logger.error('Error in get-positions:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to get positions: ${e.message}`);
      }
    },
  });
};

export default getPositionsRoute;
