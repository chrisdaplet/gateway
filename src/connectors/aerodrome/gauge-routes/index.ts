/**
 * Aerodrome Gauge Routes Index
 */

import { FastifyPluginAsync } from 'fastify';

import { claimRewardsRoute } from './claimRewards';
import { gaugeInfoRoute } from './gaugeInfo';
import { stakedPositionsRoute } from './stakedPositions';
import { stakePositionRoute } from './stakePosition';
import { unstakePositionRoute } from './unstakePosition';

export const aerodromeGaugeRoutes: FastifyPluginAsync = async (fastify) => {
  // Register all gauge routes
  await fastify.register(gaugeInfoRoute);
  await fastify.register(stakedPositionsRoute);
  await fastify.register(stakePositionRoute);
  await fastify.register(unstakePositionRoute);
  await fastify.register(claimRewardsRoute);
};

export default aerodromeGaugeRoutes;
