/**
 * Aerodrome Connector Routes
 */

import { FastifyPluginAsync } from 'fastify';

import { aerodromeClmmRoutes } from './clmm-routes';
import { aerodromeGaugeRoutes } from './gauge-routes';

/**
 * Aerodrome routes - registers both CLMM and Gauge routes
 * Aerodrome supports CLMM (Slipstream concentrated liquidity) and gauge staking for AERO emissions
 */
export const aerodromeRoutes: FastifyPluginAsync = async (fastify) => {
  // Register CLMM routes under /clmm
  await fastify.register(aerodromeClmmRoutes, { prefix: '/clmm' });

  // Register Gauge routes under /gauge for staking NFTs to earn AERO
  await fastify.register(aerodromeGaugeRoutes, { prefix: '/gauge' });
};

export default aerodromeRoutes;
