import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinFundingRateRequestSchema, BluefinFundingRateResponseSchema } from '../schemas';

export const fundingRateRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; symbol: string };
  }>('/funding-rate', {
    schema: {
      description: 'Get current funding rate for a perpetual market',
      tags: ['/connector/bluefin'],
      querystring: BluefinFundingRateRequestSchema,
      response: {
        200: BluefinFundingRateResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, symbol } = request.query;
        const bluefin = await Bluefin.getInstance(network);
        const fundingRate = await bluefin.getFundingRate(symbol);

        return fundingRate;
      } catch (e: any) {
        logger.error('Error in funding-rate:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to get funding rate: ${e.message}`);
      }
    },
  });
};

export default fundingRateRoute;
