import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import { BluefinAccountBalanceRequestSchema, BluefinAccountBalanceResponseSchema } from '../schemas';

export const getBalanceRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; walletAddress: string };
  }>('/balance', {
    schema: {
      description: 'Get account balance and margin information',
      tags: ['/connector/bluefin'],
      querystring: BluefinAccountBalanceRequestSchema,
      response: {
        200: BluefinAccountBalanceResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress } = request.query;
        const bluefin = await Bluefin.getInstance(network);
        const balance = await bluefin.getAccountBalance(walletAddress);

        return balance;
      } catch (e: any) {
        logger.error('Error in get-balance:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to get balance: ${e.message}`);
      }
    },
  });
};

export default getBalanceRoute;
