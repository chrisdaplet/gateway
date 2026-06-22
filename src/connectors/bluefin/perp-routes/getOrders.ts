import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinOrdersRequestSchema, BluefinOrdersResponseSchema } from '../schemas';

export const getOrdersRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; walletAddress: string; symbol?: string };
  }>('/orders', {
    schema: {
      description: 'Get open orders for a wallet',
      tags: ['/connector/bluefin'],
      querystring: BluefinOrdersRequestSchema,
      response: {
        200: BluefinOrdersResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol } = request.query;
        const bluefin = await Bluefin.getInstance(network);
        const orders = await bluefin.getOpenOrders(walletAddress, symbol);

        return { orders };
      } catch (e: any) {
        logger.error('Error in get-orders:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to get orders: ${e.message}`);
      }
    },
  });
};

export default getOrdersRoute;
