/**
 * Aerodrome Connector Routes
 */

import { FastifyPluginAsync } from 'fastify';

import { aerodromeClmmRoutes } from './clmm-routes';

/**
 * Register Aerodrome routes
 * Aerodrome only supports CLMM (Slipstream concentrated liquidity)
 */
export const aerodromeRoutes: FastifyPluginAsync = async (fastify) => {
  // Register CLMM routes under /connectors/aerodrome/clmm
  await fastify.register(aerodromeClmmRoutes, { prefix: '/clmm' });
};

export default aerodromeRoutes;
