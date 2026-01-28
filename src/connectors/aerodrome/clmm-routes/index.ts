/**
 * Aerodrome CLMM Routes Index
 */

import { FastifyPluginAsync } from 'fastify';

import { closePositionRoute } from './closePosition';
import { collectFeesRoute } from './collectFees';
import { openPositionRoute } from './openPosition';
import { poolInfoRoute } from './poolInfo';
import { positionsOwnedRoute } from './positionsOwned';

export const aerodromeClmmRoutes: FastifyPluginAsync = async (fastify) => {
  // Register all CLMM routes
  await fastify.register(poolInfoRoute);
  await fastify.register(positionsOwnedRoute);
  await fastify.register(collectFeesRoute);
  await fastify.register(closePositionRoute);
  await fastify.register(openPositionRoute);
};

export default aerodromeClmmRoutes;
