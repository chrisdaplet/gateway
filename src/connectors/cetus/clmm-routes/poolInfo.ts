import { FastifyPluginAsync } from 'fastify';

import { CetusPoolInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmPoolInfoRequestSchema, CetusClmmPoolInfoRequest } from '../schemas';

export const poolInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: CetusClmmPoolInfoRequest;
  }>('/pool-info', {
    schema: {
      description: 'Get detailed information about a Cetus CLMM pool',
      tags: ['/connector/cetus'],
      querystring: CetusClmmPoolInfoRequestSchema,
      response: {
        200: CetusPoolInfoSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, poolAddress } = request.query;

        const cetus = await Cetus.getInstance(network);
        const poolInfo = await cetus.getPoolInfo(poolAddress);

        if (!poolInfo) {
          throw fastify.httpErrors.notFound(`Pool not found: ${poolAddress}`);
        }

        return poolInfo;
      } catch (e: any) {
        logger.error('Error in pool-info:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError('Error processing the request');
      }
    },
  });
};

export default poolInfoRoute;
