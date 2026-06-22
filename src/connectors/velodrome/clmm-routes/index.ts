/**
 * Velodrome Slipstream CLMM Routes
 */

import { FastifyPluginAsync } from 'fastify';

import poolInfoRoute from './poolInfo';
import positionsOwnedRoute from './positionsOwned';

export const velodromeClmmRoutes: FastifyPluginAsync = async (fastify) => {
  await fastify.register(poolInfoRoute);
  await fastify.register(positionsOwnedRoute);
};

export default velodromeClmmRoutes;
