import sensible from '@fastify/sensible';
import type { FastifyPluginAsync } from 'fastify';

import { cetusClmmRoutes } from './clmm-routes';

// CLMM routes including swap endpoints
const cetusClmmRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);

  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      if (routeOptions.schema && routeOptions.schema.tags) {
        routeOptions.schema.tags = ['/connector/cetus'];
      }
    });

    await instance.register(cetusClmmRoutes);
  });
};

// Export the CLMM routes
export const cetusRoutes = {
  clmm: cetusClmmRoutesWrapper,
};

export default cetusRoutes;
