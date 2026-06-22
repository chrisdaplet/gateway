/**
 * Velodrome CLMM Routes Index
 */

import { FastifyPluginAsync } from 'fastify';

import { poolInfoRoute } from './poolInfo';
import { positionsOwnedRoute } from './positionsOwned';

export const velodromeClmmRoutes: FastifyPluginAsync = async (fastify) => {
  // Register all CLMM routes
  await fastify.register(poolInfoRoute);
  await fastify.register(positionsOwnedRoute);
  // Additional routes can be added here as needed:
  // - openPosition
  // - closePosition
  // - collectFees
  // - quoteSwap
  // - executeSwap
  // - fetchPools
};

export default velodromeClmmRoutes;
