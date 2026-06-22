import sensible from '@fastify/sensible';
import type { FastifyPluginAsync } from 'fastify';

import { bluefinPerpRoutes } from './perp-routes';

// Perp routes wrapper
const bluefinPerpRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);

  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      if (routeOptions.schema && routeOptions.schema.tags) {
        routeOptions.schema.tags = ['/connector/bluefin'];
      }
    });

    await instance.register(bluefinPerpRoutes);
  });
};

// Export all routes
export const bluefinRoutes = {
  perp: bluefinPerpRoutesWrapper,
};

export default bluefinRoutes;
