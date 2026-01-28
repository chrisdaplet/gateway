/**
 * Aerodrome CLMM Routes Index
 */

import { FastifyPluginAsync } from 'fastify';

import { closePositionRoute } from './closePosition';
import { collectFeesRoute } from './collectFees';
import { executeSwapRoute } from './executeSwap';
import { fetchPoolsRoute } from './fetchPools';
import { openPositionRoute } from './openPosition';
import { poolInfoRoute } from './poolInfo';
import { positionsOwnedRoute } from './positionsOwned';
import { quoteSwapRoute } from './quoteSwap';

export const aerodromeClmmRoutes: FastifyPluginAsync = async (fastify) => {
  // Register all CLMM routes
  await fastify.register(poolInfoRoute);
  await fastify.register(positionsOwnedRoute);
  await fastify.register(collectFeesRoute);
  await fastify.register(closePositionRoute);
  await fastify.register(openPositionRoute);
  await fastify.register(quoteSwapRoute);
  await fastify.register(executeSwapRoute);
  await fastify.register(fetchPoolsRoute);
};

export default aerodromeClmmRoutes;
