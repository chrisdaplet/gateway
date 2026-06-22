/**
 * Velodrome CLMM Pool Info Route
 */

import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { VelodromeClmmPoolInfoRequest, VelodromeClmmPoolInfoRequestType } from '../schemas';
import { Velodrome } from '../velodrome';

// Pool info response schema for Velodrome (V3-style)
const VelodromePoolInfoResponse = Type.Object({
  address: Type.String(),
  baseTokenAddress: Type.String(),
  quoteTokenAddress: Type.String(),
  feePct: Type.Number(),
  price: Type.Number(),
  baseTokenAmount: Type.Number(),
  quoteTokenAmount: Type.Number(),
  tickSpacing: Type.Number(),
  currentTick: Type.Number(),
  liquidity: Type.String(),
});

export const poolInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: VelodromeClmmPoolInfoRequestType;
  }>(
    '/pool-info',
    {
      schema: {
        description: 'Get Velodrome CLMM pool information',
        tags: ['/connector/velodrome'],
        querystring: VelodromeClmmPoolInfoRequest,
        response: {
          200: VelodromePoolInfoResponse,
        },
      },
    },
    async (request) => {
      try {
        const { network, poolAddress } = request.query;

        const velodrome = await Velodrome.getInstance(network);
        const poolInfo = await velodrome.getPoolInfo(poolAddress);

        // Get token info
        const token0 = await velodrome.getToken(poolInfo.token0);
        const token1 = await velodrome.getToken(poolInfo.token1);

        // Calculate price from sqrtPriceX96
        const price = velodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);

        // Calculate fee percentage from fee
        const feePct = poolInfo.fee / 10000;

        return {
          address: poolAddress,
          baseTokenAddress: poolInfo.token0,
          quoteTokenAddress: poolInfo.token1,
          feePct,
          price,
          baseTokenAmount: 0,
          quoteTokenAmount: 0,
          tickSpacing: poolInfo.tickSpacing,
          currentTick: poolInfo.tick,
          liquidity: poolInfo.liquidity.toString(),
        };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to get pool info');
      }
    },
  );
};

export default poolInfoRoute;
