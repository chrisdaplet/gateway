/**
 * Velodrome Staked Positions Route
 */

import { Type } from '@sinclair/typebox';
import { ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import {
  VelodromeStakedPositionsRequest,
  VelodromeStakedPositionInfo,
  VelodromeStakedPositionInfoType,
} from '../schemas';
import { Velodrome } from '../velodrome';

export const stakedPositionsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; poolAddress?: string; gaugeAddress?: string };
    Reply: VelodromeStakedPositionInfoType[];
  }>(
    '/staked-positions',
    {
      schema: {
        description: 'Get all positions staked in a gauge by the authenticated wallet',
        tags: ['/connector/velodrome'],
        querystring: VelodromeStakedPositionsRequest,
        response: {
          200: Type.Array(VelodromeStakedPositionInfo),
        },
      },
    },
    async (request): Promise<VelodromeStakedPositionInfoType[]> => {
      try {
        const { network, poolAddress, gaugeAddress: directGaugeAddress } = request.query;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const velodrome = await Velodrome.getInstance(network);

        // Determine gauge address
        let gaugeAddress = directGaugeAddress;
        if (!gaugeAddress && poolAddress) {
          gaugeAddress = await velodrome.getGaugeForPool(poolAddress);
          if (gaugeAddress === ethers.constants.AddressZero) {
            return []; // No gauge for this pool
          }
        }

        if (!gaugeAddress) {
          throw httpErrors.badRequest('Either poolAddress or gaugeAddress is required');
        }

        // Get staked position token IDs
        const stakedTokenIds = await velodrome.getStakedPositions(gaugeAddress, walletAddress);

        // Get details for each staked position
        const positions: VelodromeStakedPositionInfoType[] = [];
        for (const tokenId of stakedTokenIds) {
          const earnedRewards = await velodrome.getEarnedRewards(gaugeAddress, tokenId);
          positions.push({
            tokenId: tokenId.toString(),
            gaugeAddress,
            poolAddress: poolAddress || '',
            earnedRewards: earnedRewards.toString(),
            earnedRewardsFormatted: parseFloat(ethers.utils.formatUnits(earnedRewards, 18)), // VELO has 18 decimals
          });
        }

        return positions;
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
