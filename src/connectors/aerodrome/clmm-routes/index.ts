/**
 * Aerodrome Slipstream CLMM Routes
 */

import { FastifyPluginAsync } from 'fastify';

import poolInfoRoute from './poolInfo';
import positionsOwnedRoute from './positionsOwned';
import openPositionRoute from './openPosition';

export const aerodromeClmmRoutes: FastifyPluginAsync = async (fastify) => {
  await fastify.register(poolInfoRoute);
  await fastify.register(positionsOwnedRoute);
  await fastify.register(openPositionRoute);
};

export default aerodromeClmmRoutes;
