/**
 * Velodrome Routes Registration
 *
 * CRITICAL SAFETY: Gauge staking routes use the proper flow:
 * 1. approve() - Approve gauge to transfer NFT
 * 2. gauge.deposit() - Stake via deposit function
 *
 * NEVER use safeTransferFrom() directly to transfer NFTs to gauges!
 * This will result in PERMANENTLY STUCK FUNDS.
 */

import sensible from '@fastify/sensible';
import type { FastifyPluginAsync } from 'fastify';

import { velodromeClmmRoutes } from './clmm-routes';
import { velodromeGaugeRoutes } from './gauge-routes';

// CLMM routes wrapper
const velodromeClmmRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);

  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      if (routeOptions.schema && routeOptions.schema.tags) {
        routeOptions.schema.tags = ['/connector/velodrome'];
      }
    });

    await instance.register(velodromeClmmRoutes);
  });
};

// Gauge routes wrapper
const velodromeGaugeRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);

  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      if (routeOptions.schema && routeOptions.schema.tags) {
        routeOptions.schema.tags = ['/connector/velodrome'];
      }
    });

    await instance.register(velodromeGaugeRoutes);
  });
};

// Export all routes
export const velodromeRoutes = {
  clmm: velodromeClmmRoutesWrapper,
  gauge: velodromeGaugeRoutesWrapper,
};

export default velodromeRoutes;
