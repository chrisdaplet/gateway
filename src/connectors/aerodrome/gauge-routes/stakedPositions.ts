/**
 * Aerodrome Staked Positions Route
 */

import { Type } from '@sinclair/typebox';
import { ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import {
  AerodromeStakedPositionsRequest,
  AerodromeStakedPositionInfo,
  AerodromeStakedPositionInfoType,
} from '../schemas';

export const stakedPositionsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; poolAddress?: string; gaugeAddress?: string };
    Reply: AerodromeStakedPositionInfoType[];
  }>(
    '/staked-positions',
    {
      schema: {
        description: 'Get all positions staked in a gauge by the authenticated wallet',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeStakedPositionsRequest,
        response: {
          200: Type.Array(AerodromeStakedPositionInfo),
        },
      },
    },
    async (request): Promise<AerodromeStakedPositionInfoType[]> => {
      try {
        const { network, poolAddress, gaugeAddress: directGaugeAddress } = request.query;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const aerodrome = await Aerodrome.getInstance(network);

        // Determine gauge address
        let gaugeAddress = directGaugeAddress;
        if (!gaugeAddress && poolAddress) {
          gaugeAddress = await aerodrome.getGaugeForPool(poolAddress);
          if (gaugeAddress === ethers.constants.AddressZero) {
            return []; // No gauge for this pool
          }
        }

        if (!gaugeAddress) {
          throw httpErrors.badRequest('Either poolAddress or gaugeAddress is required');
        }

        const stakedPositions = await aerodrome.getStakedPositions(walletAddress, gaugeAddress);

        // Format positions with readable reward amounts
        return stakedPositions.map((pos) => ({
          tokenId: pos.tokenId.toString(),
          gaugeAddress: pos.gaugeAddress,
          poolAddress: pos.poolAddress,
          earnedRewards: pos.earnedRewards.toString(),
          earnedRewardsFormatted: parseFloat(ethers.utils.formatUnits(pos.earnedRewards, 18)), // AERO has 18 decimals
        }));
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to fetch staked positions');
      }
    },
  );
};

export default stakedPositionsRoute;
