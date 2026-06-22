/**
 * Velodrome Gauge Info Route
 */

import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { VelodromeGaugeInfoRequest, VelodromeGaugeInfoResponse, VelodromeGaugeInfoResponseType } from '../schemas';
import { Velodrome } from '../velodrome';

export const gaugeInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; poolAddress: string };
    Reply: VelodromeGaugeInfoResponseType;
  }>(
    '/gauge-info',
    {
      schema: {
        description: 'Get gauge information for a pool. Gauges allow staking LP NFTs to earn VELO emissions.',
        tags: ['/connector/velodrome'],
        querystring: VelodromeGaugeInfoRequest,
        response: {
          200: VelodromeGaugeInfoResponse,
        },
      },
    },
    async (request): Promise<VelodromeGaugeInfoResponseType> => {
      try {
        const { network, poolAddress } = request.query;

        const velodrome = await Velodrome.getInstance(network);

        // Get gauge address for pool
        const gaugeAddress = await velodrome.getGaugeForPool(poolAddress);

        if (!gaugeAddress || gaugeAddress === '0x0000000000000000000000000000000000000000') {
          throw httpErrors.notFound(`No gauge found for pool ${poolAddress}`);
        }

        // Get gauge details
        const [rewardToken, isAlive] = await Promise.all([
          velodrome.getRewardToken(gaugeAddress),
          velodrome.isGaugeAlive(gaugeAddress),
        ]);

        return {
          gaugeAddress,
          poolAddress,
          rewardToken,
          isAlive,
        };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to get gauge info');
      }
    },
  );
};

export default gaugeInfoRoute;
