/**
 * Velodrome Slipstream - Get Pool Info
 * Returns pool information including price, liquidity, and fee
 */

import { Contract, BigNumber } from 'ethers';
import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync, FastifyInstance } from 'fastify';

import { Ethereum } from '../../../chains/ethereum/ethereum';
import { PoolInfo, PoolInfoSchema } from '../../../schemas/clmm-schema';
import { logger } from '../../../services/logger';
import { Velodrome } from '../velodrome';
import { POOL_ABI, ERC20_ABI } from '../velodrome.contracts';

const PoolInfoRequest = Type.Object({
  network: Type.Optional(Type.String({ examples: ['optimism'], default: 'optimism' })),
  poolAddress: Type.String({ examples: ['<pool-address>'] }),
});

function sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, decimals0: number, decimals1: number): number {
  const Q96 = BigNumber.from(2).pow(96);
  const sqrtPrice = sqrtPriceX96.mul(BigNumber.from(10).pow(18)).div(Q96);
  const price = sqrtPrice.mul(sqrtPrice).div(BigNumber.from(10).pow(18));
  return parseFloat(price.toString()) / 1e18 * Math.pow(10, decimals0 - decimals1);
}

export async function getPoolInfo(
  _fastify: FastifyInstance,
  network: string,
  poolAddress: string,
): Promise<PoolInfo> {
  const _velodrome = await Velodrome.getInstance(network);
  const ethereum = await Ethereum.getInstance(network);

  // Get pool contract
  const poolContract = new Contract(poolAddress, POOL_ABI, ethereum.provider);

  // Get pool info
  const [token0Address, token1Address, tickSpacing, fee, liquidity, slot0] = await Promise.all([
    poolContract.token0(),
    poolContract.token1(),
    poolContract.tickSpacing(),
    poolContract.fee(),
    poolContract.liquidity(),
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
  const price = sqrtPriceX96ToPrice(sqrtPriceX96, token0Decimals, token1Decimals);

  // Calculate fee percentage
  const feePct = fee / 10000; // fee is in hundredths of a bip (1e-6)

  // Determine base/quote ordering
  const isBaseToken0 =
    token0Symbol === 'WETH' || token0Symbol === 'ETH' ||
    (token1Symbol !== 'WETH' && token1Symbol !== 'ETH' &&
     token0Address.toLowerCase() < token1Address.toLowerCase());

  const [baseTokenAddress, quoteTokenAddress] = isBaseToken0
    ? [token0Address, token1Address]
    : [token1Address, token0Address];

  // Adjust price based on token ordering
  const adjustedPrice = isBaseToken0 ? price : 1/price;

  return {
    address: poolAddress,
    baseTokenAddress,
    quoteTokenAddress,
    feePct,
    price: adjustedPrice,
    baseTokenAmount: 0, // Would need to calculate from liquidity
    quoteTokenAmount: 0, // Would need to calculate from liquidity
    activeBinId: currentTick,
  };
}

export const poolInfoRoute: FastifyPluginAsync = async (fastify) => {
  await fastify.register(require('@fastify/sensible'));

  fastify.get<{
    Querystring: typeof PoolInfoRequest.static;
    Reply: PoolInfo;
  }>(
    '/pool-info',
    {
      schema: {
        description: 'Get Velodrome Slipstream pool information',
        tags: ['/connector/velodrome'],
        querystring: PoolInfoRequest,
        response: {
          200: PoolInfoSchema,
        },
      },
    },
    async (request) => {
      try {
        const { poolAddress } = request.query;
        const network = request.query.network || 'optimism';
        return await getPoolInfo(fastify, network, poolAddress);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw fastify.httpErrors.internalServerError('Failed to fetch Velodrome pool info');
      }
    },
  );
};

export default poolInfoRoute;
