/**
 * Velodrome Slipstream - Get Positions Owned
 * Returns all LP positions owned by a wallet
 */

import { Contract, BigNumber } from 'ethers';
import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync, FastifyInstance } from 'fastify';

import { Ethereum } from '../../../chains/ethereum/ethereum';
import { PositionInfo, PositionInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Velodrome } from '../velodrome';
import { VELODROME_CONTRACTS, POSITION_MANAGER_ABI, POOL_ABI, ERC20_ABI } from '../velodrome.contracts';

const PositionsOwnedRequest = Type.Object({
  network: Type.Optional(Type.String({ examples: ['optimism'], default: 'optimism' })),
  address: Type.String({ examples: ['<ethereum-wallet-address>'] }),
  poolAddress: Type.String({ examples: ['<pool-address>'] }),
});

const PositionsOwnedResponse = Type.Array(PositionInfoSchema);

// Additional ABI methods for enumeration
const ENUMERABLE_ABI = [
  'function balanceOf(address owner) external view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, int24 tickSpacing, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
];

function formatTokenAmount(rawAmount: string, decimals: number): number {
  const amount = BigNumber.from(rawAmount);
  const divisor = BigNumber.from(10).pow(decimals);
  return parseFloat(amount.mul(1000000).div(divisor).toString()) / 1000000;
}

function sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, decimals0: number, decimals1: number): number {
  const Q96 = BigNumber.from(2).pow(96);
  const sqrtPrice = sqrtPriceX96.mul(BigNumber.from(10).pow(18)).div(Q96);
  const price = sqrtPrice.mul(sqrtPrice).div(BigNumber.from(10).pow(18));
  return parseFloat(price.toString()) / 1e18 * Math.pow(10, decimals0 - decimals1);
}

function tickToPrice(tick: number): number {
  return Math.pow(1.0001, tick);
}

export async function getPositionsOwned(
  fastify: FastifyInstance,
  network: string,
  walletAddress: string,
  poolAddress: string,
): Promise<PositionInfo[]> {
  const velodrome = await Velodrome.getInstance(network);
  const ethereum = await Ethereum.getInstance(network);

  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw fastify.httpErrors.badRequest(`Velodrome not available on network: ${network}`);
  }

  // Create position manager contract
  const positionManager = new Contract(
    contracts.nonfungiblePositionManager,
    ENUMERABLE_ABI,
    ethereum.provider,
  );

  // Get pool contract for price info
  const poolContract = new Contract(poolAddress, POOL_ABI, ethereum.provider);

  // Get pool info
  const [token0Address, token1Address, tickSpacing, slot0] = await Promise.all([
    poolContract.token0(),
    poolContract.token1(),
    poolContract.tickSpacing(),
    poolContract.slot0(),
  ]);

  const currentTick = slot0.tick;
  const sqrtPriceX96 = slot0.sqrtPriceX96;

  // Get token info
  const token0Contract = new Contract(token0Address, ERC20_ABI, ethereum.provider);
  const token1Contract = new Contract(token1Address, ERC20_ABI, ethereum.provider);

  const [token0Decimals, token1Decimals, token0Symbol, token1Symbol] = await Promise.all([
    token0Contract.decimals(),
    token1Contract.decimals(),
    token0Contract.symbol(),
    token1Contract.symbol(),
  ]);

  // Calculate current price
  const currentPrice = sqrtPriceX96ToPrice(sqrtPriceX96, token0Decimals, token1Decimals);

  // Get number of positions owned
  const balanceOf = await positionManager.balanceOf(walletAddress);
  const numPositions = balanceOf.toNumber();

  if (numPositions === 0) {
    return [];
  }

  const positions: PositionInfo[] = [];

  for (let i = 0; i < numPositions; i++) {
    try {
      const tokenId = await positionManager.tokenOfOwnerByIndex(walletAddress, i);
      const positionDetails = await positionManager.positions(tokenId);

      // Check if position is for this pool (matching tokens and tickSpacing)
      const posToken0 = positionDetails.token0.toLowerCase();
      const posToken1 = positionDetails.token1.toLowerCase();
      const posTickSpacing = positionDetails.tickSpacing;

      if (
        posToken0 !== token0Address.toLowerCase() ||
        posToken1 !== token1Address.toLowerCase() ||
        posTickSpacing !== tickSpacing
      ) {
        continue; // Skip positions not in this pool
      }

      // Skip positions with no liquidity
      if (positionDetails.liquidity.eq(0)) {
        continue;
      }

      const tickLower = positionDetails.tickLower;
      const tickUpper = positionDetails.tickUpper;
      const liquidity = positionDetails.liquidity;

      // Calculate token amounts using liquidity math
      // Simplified calculation - actual math is more complex
      const lowerPrice = tickToPrice(tickLower);
      const upperPrice = tickToPrice(tickUpper);

      // Calculate amounts based on current tick position
      let amount0 = 0;
      let amount1 = 0;

      if (currentTick < tickLower) {
        // Price below range - all token0
        const sqrtLower = Math.sqrt(lowerPrice);
        const sqrtUpper = Math.sqrt(upperPrice);
        amount0 = parseFloat(liquidity.toString()) * (1/sqrtLower - 1/sqrtUpper) / 1e18;
      } else if (currentTick >= tickUpper) {
        // Price above range - all token1
        const sqrtLower = Math.sqrt(lowerPrice);
        const sqrtUpper = Math.sqrt(upperPrice);
        amount1 = parseFloat(liquidity.toString()) * (sqrtUpper - sqrtLower) / 1e18;
      } else {
        // Price in range - mix of both
        const sqrtPrice = Math.sqrt(currentPrice);
        const sqrtLower = Math.sqrt(lowerPrice);
        const sqrtUpper = Math.sqrt(upperPrice);
        amount0 = parseFloat(liquidity.toString()) * (1/sqrtPrice - 1/sqrtUpper) / 1e18;
        amount1 = parseFloat(liquidity.toString()) * (sqrtPrice - sqrtLower) / 1e18;
      }

      // Adjust for decimals
      amount0 = amount0 / Math.pow(10, token0Decimals - 18);
      amount1 = amount1 / Math.pow(10, token1Decimals - 18);

      // Get fees owed
      const fee0 = formatTokenAmount(positionDetails.tokensOwed0.toString(), token0Decimals);
      const fee1 = formatTokenAmount(positionDetails.tokensOwed1.toString(), token1Decimals);

      // Determine base/quote ordering (WETH typically base, or alphabetical)
      const isBaseToken0 =
        token0Symbol === 'WETH' || token0Symbol === 'ETH' ||
        (token1Symbol !== 'WETH' && token1Symbol !== 'ETH' &&
         token0Address.toLowerCase() < token1Address.toLowerCase());

      const [baseTokenAddress, quoteTokenAddress] = isBaseToken0
        ? [token0Address, token1Address]
        : [token1Address, token0Address];

      const [baseTokenAmount, quoteTokenAmount] = isBaseToken0
        ? [amount0, amount1]
        : [amount1, amount0];

      const [baseFeeAmount, quoteFeeAmount] = isBaseToken0
        ? [fee0, fee1]
        : [fee1, fee0];

      // Adjust prices based on token ordering
      const [adjustedLowerPrice, adjustedUpperPrice] = isBaseToken0
        ? [lowerPrice, upperPrice]
        : [1/upperPrice, 1/lowerPrice];

      const adjustedCurrentPrice = isBaseToken0 ? currentPrice : 1/currentPrice;

      positions.push({
        address: tokenId.toString(),
        poolAddress: poolAddress,
        baseTokenAddress,
        quoteTokenAddress,
        baseTokenAmount: Math.abs(baseTokenAmount),
        quoteTokenAmount: Math.abs(quoteTokenAmount),
        baseFeeAmount,
        quoteFeeAmount,
        lowerBinId: tickLower,
        upperBinId: tickUpper,
        lowerPrice: adjustedLowerPrice,
        upperPrice: adjustedUpperPrice,
        price: adjustedCurrentPrice,
      });
    } catch (err) {
      logger.warn(`Error fetching Velodrome position ${i} for wallet ${walletAddress}: ${err.message}`);
    }
  }

  return positions;
}

export const positionsOwnedRoute: FastifyPluginAsync = async (fastify) => {
  await fastify.register(require('@fastify/sensible'));

  fastify.get<{
    Querystring: typeof PositionsOwnedRequest.static;
    Reply: typeof PositionsOwnedResponse.static;
  }>(
    '/positions-owned',
    {
      schema: {
        description: 'Get all Velodrome Slipstream positions owned by a wallet for a specific pool',
        tags: ['/connector/velodrome'],
        querystring: PositionsOwnedRequest,
        response: {
          200: PositionsOwnedResponse,
        },
      },
    },
    async (request) => {
      try {
        const { address, poolAddress } = request.query;
        const network = request.query.network || 'optimism';
        return await getPositionsOwned(fastify, network, address, poolAddress);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw fastify.httpErrors.internalServerError('Failed to fetch Velodrome positions');
      }
    },
  );
};

export default positionsOwnedRoute;
