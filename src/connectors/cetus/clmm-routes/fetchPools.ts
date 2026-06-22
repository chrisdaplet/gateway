import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { CetusPoolInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmFetchPoolsRequestSchema, CetusClmmFetchPoolsRequest } from '../schemas';

export const fetchPoolsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: CetusClmmFetchPoolsRequest;
  }>('/fetch-pools', {
    schema: {
      description: 'Fetch info about Cetus CLMM pools on Sui',
      tags: ['/connector/cetus'],
      querystring: CetusClmmFetchPoolsRequestSchema,
      response: {
        200: Type.Array(CetusPoolInfoSchema),
      },
    },
    handler: async (request, _reply) => {
      try {
        const { limit, tokenA, tokenB, network } = request.query;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);

        let tokenTypeA: string | undefined;
        let tokenTypeB: string | undefined;

        if (tokenA) {
          const tokenInfoA = await sui.getToken(tokenA);
          if (!tokenInfoA) {
            throw fastify.httpErrors.notFound(`Token ${tokenA} not found`);
          }
          tokenTypeA = tokenInfoA.address;
        }

        if (tokenB) {
          const tokenInfoB = await sui.getToken(tokenB);
          if (!tokenInfoB) {
            throw fastify.httpErrors.notFound(`Token ${tokenB} not found`);
          }
          tokenTypeB = tokenInfoB.address;
        }

        const pools = await cetus.getPools(limit || 50, tokenTypeA, tokenTypeB);
        if (!Array.isArray(pools)) {
          logger.error('No matching Cetus pools found');
          return [];
        }

        const poolInfos = await Promise.all(
          pools.map(async (pool) => {
            try {
              return await cetus.getPoolInfo(pool.poolAddress);
            } catch (error: any) {
              logger.error(`Failed to get pool info for ${pool.poolAddress}: ${error.message}`);
              return null;
            }
          }),
        );

        return poolInfos.filter(Boolean);
      } catch (e: any) {
        logger.error('Error in fetch-pools:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError('Error processing the request');
      }
    },
  });
};

export default fetchPoolsRoute;
