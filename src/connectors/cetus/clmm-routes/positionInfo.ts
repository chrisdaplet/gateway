import { FastifyPluginAsync } from 'fastify';

import { CetusPositionInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmPositionInfoRequestSchema, CetusClmmPositionInfoRequest } from '../schemas';

export const positionInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: CetusClmmPositionInfoRequest;
  }>('/position-info', {
    schema: {
      description: 'Get detailed information about a Cetus CLMM position',
      tags: ['/connector/cetus'],
      querystring: CetusClmmPositionInfoRequestSchema,
      response: {
        200: CetusPositionInfoSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, positionAddress } = request.query;

        const cetus = await Cetus.getInstance(network);
        const positionInfo = await cetus.getPositionInfo(positionAddress);

        if (!positionInfo) {
          throw fastify.httpErrors.notFound(`Position not found: ${positionAddress}`);
        }

        return positionInfo;
      } catch (e: any) {
        logger.error('Error in position-info:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError('Error processing the request');
      }
    },
  });
};

export default positionInfoRoute;
