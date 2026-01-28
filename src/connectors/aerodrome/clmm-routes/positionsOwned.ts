/**
 * Aerodrome CLMM Positions Owned Route
 */

import { Type } from '@sinclair/typebox';
import { ethers, BigNumber } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { PositionInfo, PositionInfoSchema } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome, AerodromePosition } from '../aerodrome';
import { AerodromeClmmPositionsOwnedRequest } from '../schemas';

async function formatPosition(
  aerodrome: Aerodrome,
  position: AerodromePosition,
  poolAddress?: string,
): Promise<PositionInfo> {
  // Get token info
  const token0 = await aerodrome.getToken(position.token0);
  const token1 = await aerodrome.getToken(position.token1);

  // Calculate prices from ticks
  const lowerPrice = aerodrome.tickToPrice(position.tickLower);
  const upperPrice = aerodrome.tickToPrice(position.tickUpper);

  // Get current pool price if we have a pool address
  let currentPrice = 0;
  let actualPoolAddress = poolAddress || '';

  if (poolAddress) {
    try {
      const poolInfo = await aerodrome.getPoolInfo(poolAddress);
      currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
    } catch (e) {
      logger.warn(`Could not get pool info for position: ${e}`);
    }
  } else {
    // Try to find the pool
    try {
      actualPoolAddress = await aerodrome.getPoolAddress(position.token0, position.token1, position.tickSpacing);
      if (actualPoolAddress && actualPoolAddress !== ethers.constants.AddressZero) {
        const poolInfo = await aerodrome.getPoolInfo(actualPoolAddress);
        currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0.decimals, token1.decimals);
      }
    } catch (e) {
      logger.warn(`Could not find pool for position: ${e}`);
    }
  }

  // Format token amounts (simplified - actual amounts depend on current price and tick range)
  const liquidityBN = position.liquidity;
  const baseTokenAmount = parseFloat(
    ethers.utils.formatUnits(liquidityBN.div(BigNumber.from(10).pow(18 - token0.decimals)).toString(), token0.decimals),
  );
  const quoteTokenAmount = parseFloat(
    ethers.utils.formatUnits(liquidityBN.div(BigNumber.from(10).pow(18 - token1.decimals)).toString(), token1.decimals),
  );

  // Format fee amounts
  const baseFeeAmount = parseFloat(ethers.utils.formatUnits(position.tokensOwed0.toString(), token0.decimals));
  const quoteFeeAmount = parseFloat(ethers.utils.formatUnits(position.tokensOwed1.toString(), token1.decimals));

  return {
    address: position.tokenId.toString(),
    poolAddress: actualPoolAddress,
    baseTokenAddress: position.token0,
    quoteTokenAddress: position.token1,
    baseTokenAmount: baseTokenAmount,
    quoteTokenAmount: quoteTokenAmount,
    price: currentPrice,
    lowerPrice: lowerPrice,
    upperPrice: upperPrice,
    baseFeeAmount: baseFeeAmount,
    quoteFeeAmount: quoteFeeAmount,
    lowerBinId: position.tickLower,
    upperBinId: position.tickUpper,
  };
}

export async function getPositionsOwned(
  network: string,
  walletAddress?: string,
  poolAddress?: string,
): Promise<PositionInfo[]> {
  const aerodrome = await Aerodrome.getInstance(network);

  if (!walletAddress) {
    return [];
  }

  let positions: AerodromePosition[];

  if (poolAddress) {
    positions = await aerodrome.getPositionsForPool(walletAddress, poolAddress);
  } else {
    positions = await aerodrome.getPositionsOwnedByWallet(walletAddress);
  }

  const formattedPositions = await Promise.all(positions.map((pos) => formatPosition(aerodrome, pos, poolAddress)));

  return formattedPositions;
}

export const positionsOwnedRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: { network: string; poolAddress?: string };
    Reply: Record<string, any>;
  }>(
    '/positions-owned',
    {
      schema: {
        description: 'Get all CLMM positions owned by the authenticated wallet',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeClmmPositionsOwnedRequest,
        response: {
          200: Type.Array(PositionInfoSchema),
        },
      },
    },
    async (request): Promise<PositionInfo[]> => {
      try {
        const { network, poolAddress } = request.query;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        return await getPositionsOwned(network, walletAddress, poolAddress);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to fetch positions');
      }
    },
  );
};

export default positionsOwnedRoute;
