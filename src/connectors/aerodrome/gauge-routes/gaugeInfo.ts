/**
 * Aerodrome Gauge Info Route
 */

import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeGaugeInfoRequest, AerodromeGaugeInfoResponse, AerodromeGaugeInfoResponseType } from '../schemas';

export const gaugeInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; poolAddress: string };
    Reply: AerodromeGaugeInfoResponseType;
  }>(
    '/gauge-info',
    {
      schema: {
        description: 'Get gauge information for a pool. Gauges allow staking LP NFTs to earn AERO emissions.',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeGaugeInfoRequest,
        response: {
          200: AerodromeGaugeInfoResponse,
        },
      },
    },
    async (request): Promise<AerodromeGaugeInfoResponseType> => {
      try {
        const { network, poolAddress } = request.query;

        const aerodrome = await Aerodrome.getInstance(network);
        const gaugeInfo = await aerodrome.getGaugeInfo(poolAddress);

        if (!gaugeInfo) {
          throw httpErrors.notFound(`No gauge found for pool ${poolAddress}`);
        }

        return {
          gaugeAddress: gaugeInfo.gaugeAddress,
          poolAddress: gaugeInfo.poolAddress,
          rewardToken: gaugeInfo.rewardToken,
          isAlive: gaugeInfo.isAlive,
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
