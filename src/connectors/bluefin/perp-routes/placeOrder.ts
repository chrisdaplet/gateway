import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinPlaceOrderRequestSchema, BluefinPlaceOrderResponseSchema, BluefinPlaceOrderRequest } from '../schemas';

export const placeOrderRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: BluefinPlaceOrderRequest;
  }>('/place-order', {
    schema: {
      description: 'Place a perpetual futures order',
      tags: ['/connector/bluefin'],
      body: BluefinPlaceOrderRequestSchema,
      response: {
        200: BluefinPlaceOrderResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol, side, orderType, quantity, price, leverage, reduceOnly, timeInForce } =
          request.body;

        const bluefin = await Bluefin.getInstance(network);
        const response = await bluefin.placeOrder(
          walletAddress,
          symbol,
          side,
          orderType,
          quantity,
          price,
          leverage,
          reduceOnly,
          timeInForce,
        );

        return {
          orderId: response.hash,
          symbol: response.symbol,
          side: response.side,
          orderType: response.orderType,
          price: response.price,
          quantity: response.quantity,
          status: response.orderStatus,
          createdAt: response.createdAt,
        };
      } catch (e: any) {
        logger.error('Error in place-order:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to place order: ${e.message}`);
      }
    },
  });
};

export default placeOrderRoute;
