import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import {
  BluefinCancelOrderRequestSchema,
  BluefinCancelOrderResponseSchema,
  BluefinCancelOrderRequest,
  BluefinCancelAllOrdersRequestSchema,
  BluefinCancelAllOrdersResponseSchema,
  BluefinCancelAllOrdersRequest,
} from '../schemas';

export const cancelOrderRoute: FastifyPluginAsync = async (fastify) => {
  // Cancel single order
  fastify.post<{
    Body: BluefinCancelOrderRequest;
  }>('/cancel-order', {
    schema: {
      description: 'Cancel a specific order',
      tags: ['/connector/bluefin'],
      body: BluefinCancelOrderRequestSchema,
      response: {
        200: BluefinCancelOrderResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol, orderHash } = request.body;
        const bluefin = await Bluefin.getInstance(network);
        const response = await bluefin.cancelOrder(walletAddress, symbol, orderHash);

        return response;
      } catch (e: any) {
        logger.error('Error in cancel-order:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to cancel order: ${e.message}`);
      }
    },
  });

  // Cancel all orders
  fastify.post<{
    Body: BluefinCancelAllOrdersRequest;
  }>('/cancel-all-orders', {
    schema: {
      description: 'Cancel all open orders',
      tags: ['/connector/bluefin'],
      body: BluefinCancelAllOrdersRequestSchema,
      response: {
        200: BluefinCancelAllOrdersResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol } = request.body;
        const bluefin = await Bluefin.getInstance(network);
        const response = await bluefin.cancelAllOrders(walletAddress, symbol);

        return response;
      } catch (e: any) {
        logger.error('Error in cancel-all-orders:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to cancel orders: ${e.message}`);
      }
    },
  });
};

export default cancelOrderRoute;
