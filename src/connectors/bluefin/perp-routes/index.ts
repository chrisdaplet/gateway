import { FastifyPluginAsync } from 'fastify';

import { cancelOrderRoute } from './cancelOrder';
import { fundingRateRoute } from './fundingRate';
import { getBalanceRoute } from './getBalance';
import { getMarketsRoute } from './getMarkets';
import { getOrdersRoute } from './getOrders';
import { getPositionsRoute } from './getPositions';
import { leverageRoute } from './leverage';
import { placeOrderRoute } from './placeOrder';

export const bluefinPerpRoutes: FastifyPluginAsync = async (fastify) => {
  // Market info
  await fastify.register(getMarketsRoute);

  // Account data
  await fastify.register(getBalanceRoute);
  await fastify.register(getPositionsRoute);
  await fastify.register(getOrdersRoute);

  // Trading
  await fastify.register(placeOrderRoute);
  await fastify.register(cancelOrderRoute);

  // Position management
  await fastify.register(leverageRoute);

  // Market data
  await fastify.register(fundingRateRoute);
};

export default bluefinPerpRoutes;
