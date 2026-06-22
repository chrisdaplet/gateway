import { FastifyPluginAsync } from 'fastify';

import { logger } from '../../../services/logger';
import { Bluefin } from '../bluefin';
import {
  BluefinAdjustLeverageRequestSchema,
  BluefinAdjustLeverageResponseSchema,
  BluefinAdjustLeverageRequest,
} from '../schemas';

export const leverageRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: BluefinAdjustLeverageRequest;
  }>('/adjust-leverage', {
    schema: {
      description: 'Adjust leverage for a trading pair',
      tags: ['/connector/bluefin'],
      body: BluefinAdjustLeverageRequestSchema,
      response: {
        200: BluefinAdjustLeverageResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, walletAddress, symbol, leverage } = request.body;
        const bluefin = await Bluefin.getInstance(network);
        const response = await bluefin.adjustLeverage(walletAddress, symbol, leverage);

        return response;
      } catch (e: any) {
        logger.error('Error in adjust-leverage:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Failed to adjust leverage: ${e.message}`);
      }
    },
  });
};

export default leverageRoute;
