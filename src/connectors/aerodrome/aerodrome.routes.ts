/**
 * Aerodrome Connector Routes
 * Registers all Aerodrome endpoints
 */

import { FastifyPluginAsync } from 'fastify';
import sensible from '@fastify/sensible';

import { aerodromeClmmRoutes } from './clmm-routes';

const aerodromeClmmRoutesWrapper: FastifyPluginAsync = async (fastify) => {
  await fastify.register(sensible);
  await fastify.register(async (instance) => {
    instance.addHook('onRoute', (routeOptions) => {
      routeOptions.schema = routeOptions.schema || {};
      routeOptions.schema.tags = ['/connector/aerodrome'];
    });
    await instance.register(aerodromeClmmRoutes);
  });
};

export const aerodromeRoutes = {
  clmm: aerodromeClmmRoutesWrapper,
};

export default aerodromeRoutes;
