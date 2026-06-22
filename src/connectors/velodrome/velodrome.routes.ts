/**
 * Velodrome Connector Routes
 * Registers all Velodrome endpoints
 */

import { FastifyPluginAsync } from 'fastify';
import sensible from '@fastify/sensible';

import { velodromeClmmRoutes } from './clmm-routes';

const velodromeClmmRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);
  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      routeOptions.schema = routeOptions.schema || {};
      routeOptions.schema.tags = ['/connector/velodrome'];
    });
    await instance.register(velodromeClmmRoutes);
  });
};

export const velodromeRoutes = {
  clmm: velodromeClmmRoutesWrapper,
};

export default velodromeRoutes;
