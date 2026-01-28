/**
 * Aerodrome CLMM Fetch Pools Route
 *
 * Aerodrome uses a factory contract to get pool addresses by token pair and tick spacing.
 * Unlike Solana DEXes, we can't easily enumerate all pools, but we can discover pools
 * by querying the factory with specific token pairs and tick spacings.
 */

import { Type } from '@sinclair/typebox';
import { Contract, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { Ethereum } from '../../../chains/ethereum/ethereum';
import { PoolInfo, PoolInfoSchema } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { getFactoryAddress, FACTORY_ABI, ERC20_ABI } from '../aerodrome.contracts';

// Common tick spacings on Aerodrome Slipstream
const COMMON_TICK_SPACINGS = [1, 50, 100, 200, 2000];

// Fetch Pools Request Schema
const AerodromeClmmFetchPoolsRequest = Type.Object({
  network: Type.Literal('base'),
  tokenA: Type.Optional(Type.String({ description: 'First token symbol or address' })),
  tokenB: Type.Optional(Type.String({ description: 'Second token symbol or address' })),
  tickSpacing: Type.Optional(
    Type.Number({ description: 'Specific tick spacing to search (default: all common values)' }),
  ),
});

type AerodromeClmmFetchPoolsRequestType = typeof AerodromeClmmFetchPoolsRequest.static;

/**
 * Resolve token address from symbol or address
 */
async function resolveTokenAddress(ethereum: Ethereum, token: string): Promise<string | null> {
  // If it's already an address, return it
  if (ethers.utils.isAddress(token)) {
    return token;
  }

  // Try to resolve from token list
  const tokenInfo = await ethereum.getToken(token);
  if (tokenInfo) {
    return tokenInfo.address;
  }

  return null;
}

/**
 * Fetch pools from Aerodrome factory
 */
export async function fetchPools(
  network: string,
  tokenA?: string,
  tokenB?: string,
  tickSpacing?: number,
): Promise<PoolInfo[]> {
  const aerodrome = await Aerodrome.getInstance(network);
  const ethereum = aerodrome.chain;

  // If no tokens specified, we can't enumerate pools
  if (!tokenA || !tokenB) {
    throw httpErrors.badRequest('Both tokenA and tokenB are required to discover Aerodrome pools');
  }

  // Resolve token addresses
  const tokenAAddress = await resolveTokenAddress(ethereum, tokenA);
  const tokenBAddress = await resolveTokenAddress(ethereum, tokenB);

  if (!tokenAAddress) {
    throw httpErrors.notFound(`Token ${tokenA} not found`);
  }
  if (!tokenBAddress) {
    throw httpErrors.notFound(`Token ${tokenB} not found`);
  }

  const factoryAddress = getFactoryAddress(network);
  const factory = new Contract(factoryAddress, FACTORY_ABI, ethereum.provider);

  const pools: PoolInfo[] = [];
  const tickSpacingsToSearch = tickSpacing ? [tickSpacing] : COMMON_TICK_SPACINGS;

  // Search for pools with each tick spacing
  for (const ts of tickSpacingsToSearch) {
    try {
      const poolAddress = await factory.getPool(tokenAAddress, tokenBAddress, ts);

      // Check if pool exists (non-zero address)
      if (poolAddress && poolAddress !== ethers.constants.AddressZero) {
        try {
          const poolInfo = await aerodrome.getPoolInfo(poolAddress);

          // Get token info
          const token0Contract = new Contract(poolInfo.token0, ERC20_ABI, ethereum.provider);
          const token1Contract = new Contract(poolInfo.token1, ERC20_ABI, ethereum.provider);

          const [token0Decimals, token1Decimals] = await Promise.all([
            token0Contract.decimals(),
            token1Contract.decimals(),
          ]);

          // Calculate price from sqrtPriceX96
          const price = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0Decimals, token1Decimals);

          // Calculate fee percentage (Aerodrome fee is in units of 1/1,000,000)
          const feePct = poolInfo.fee / 10000;

          // Calculate token amounts from liquidity (simplified)
          const baseTokenAmount = 0; // Would need position-specific calculation
          const quoteTokenAmount = 0;

          pools.push({
            address: poolAddress,
            baseTokenAddress: poolInfo.token0,
            quoteTokenAddress: poolInfo.token1,
            feePct,
            price,
            baseTokenAmount,
            quoteTokenAmount,
            activeBinId: poolInfo.tick, // Use tick as bin ID equivalent
          });
        } catch (error) {
          logger.warn(`Failed to get pool info for ${poolAddress}: ${error.message}`);
        }
      }
    } catch (error) {
      // Pool doesn't exist for this tick spacing, continue
      logger.debug(`No pool found for ${tokenA}-${tokenB} with tick spacing ${ts}`);
    }
  }

  return pools;
}

export const fetchPoolsRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: AerodromeClmmFetchPoolsRequestType;
    Reply: PoolInfo[];
  }>(
    '/fetch-pools',
    {
      schema: {
        description: 'Fetch Aerodrome CLMM pools for a token pair',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeClmmFetchPoolsRequest,
        response: {
          200: Type.Array(PoolInfoSchema),
        },
      },
    },
    async (request): Promise<PoolInfo[]> => {
      try {
        const { network, tokenA, tokenB, tickSpacing } = request.query;
        return await fetchPools(network, tokenA, tokenB, tickSpacing);
      } catch (e) {
        logger.error('Error in fetch-pools:', e);
        if (e.statusCode) throw e;
        throw httpErrors.internalServerError('Error processing the request');
      }
    },
  );
};

export default fetchPoolsRoute;
