/**
 * Aerodrome CLMM Pool Info Route
 */

import { ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { GetPoolInfoRequestType, PoolInfo, PoolInfoSchema } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeClmmGetPoolInfoRequest } from '../schemas';

export async function getPoolInfo(network: string, poolAddress: string): Promise<PoolInfo> {
  const aerodrome = await Aerodrome.getInstance(network);

  if (!poolAddress) {
    throw httpErrors.badRequest('Pool address is required');
  }

  // Get pool information
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);

  // Get token information
  const token0 = await aerodrome.getToken(poolInfo.token0);
  const token1 = await aerodrome.getToken(poolInfo.token1);

  // Calculate price from sqrtPriceX96
  const price = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);

  // Calculate fee percentage (Aerodrome uses fee in hundredths of a bip)
  const feePct = poolInfo.fee / 1000000; // Convert to percentage

  // Format liquidity amounts (simplified - actual amounts depend on tick range)
  const liquidityStr = poolInfo.liquidity.toString();
  const baseTokenAmount = parseFloat(ethers.utils.formatUnits(liquidityStr, token0.decimals));
  const quoteTokenAmount = parseFloat(ethers.utils.formatUnits(liquidityStr, token1.decimals));

  return {
    address: poolAddress,
    baseTokenAddress: poolInfo.token0,
    quoteTokenAddress: poolInfo.token1,
    binStep: poolInfo.tickSpacing,
    feePct: feePct,
    price: price,
    baseTokenAmount: baseTokenAmount,
    quoteTokenAmount: quoteTokenAmount,
    activeBinId: poolInfo.tick,
  };
}

export const poolInfoRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: GetPoolInfoRequestType;
    Reply: Record<string, any>;
  }>(
    '/pool-info',
    {
      schema: {
        description: 'Get CLMM pool information from Aerodrome Slipstream',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeClmmGetPoolInfoRequest,
        response: {
          200: PoolInfoSchema,
        },
      },
    },
    async (request): Promise<PoolInfo> => {
      try {
        const { poolAddress, network } = request.query;
        return await getPoolInfo(network, poolAddress);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to fetch pool info');
      }
    },
  );
};

export default poolInfoRoute;
