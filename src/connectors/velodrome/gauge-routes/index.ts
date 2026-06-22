/**
 * Velodrome Gauge Routes Index
 *
 * CRITICAL SAFETY: All staking operations use the proper flow:
 * 1. approve() - Approve gauge to transfer NFT
 * 2. gauge.deposit() - Stake via deposit function
 *
 * NEVER use safeTransferFrom() directly to transfer NFTs to gauges!
 * This will result in PERMANENTLY STUCK FUNDS with no recovery mechanism.
 */

import { FastifyPluginAsync } from 'fastify';

import { claimRewardsRoute } from './claimRewards';
import { gaugeInfoRoute } from './gaugeInfo';
import { stakedPositionsRoute } from './stakedPositions';
import { stakePositionRoute } from './stakePosition';
import { unstakePositionRoute } from './unstakePosition';

export const velodromeGaugeRoutes: FastifyPluginAsync = async (fastify) => {
  // Register all gauge routes
  await fastify.register(gaugeInfoRoute);
  await fastify.register(stakedPositionsRoute);
  await fastify.register(stakePositionRoute);
  await fastify.register(unstakePositionRoute);
  await fastify.register(claimRewardsRoute);
};

export default velodromeGaugeRoutes;
