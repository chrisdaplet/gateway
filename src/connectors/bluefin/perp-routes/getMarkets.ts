import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinNetworkSchema, BluefinMarketsResponseSchema } from '../schemas';

export const getMarketsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string };
  }>('/markets', {
    schema: {
      description: 'Get available perpetual markets on Bluefin',
      tags: ['/connector/bluefin'],
      querystring: BluefinNetworkSchema,
      response: {
        200: BluefinMarketsResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network } = request.query;
        const bluefin = await Bluefin.getInstance(network);
        const markets = await bluefin.getMarkets();

        return { markets };
      } catch (e: any) {
        logger.error('Error in get-markets:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to get markets: ${e.message}`);
      }
    },
  });
};

export default getMarketsRoute;
