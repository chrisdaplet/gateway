import {
  CetusClmmSDK,
  initMainnetSDK,
  initTestnetSDK,
  TickMath,
  Percentage,
  adjustForSlippage,
  d,
} from '@cetusprotocol/cetus-sui-clmm-sdk';
import BN from 'bn.js';

import { Sui } from '../../chains/sui/sui';
import { CetusPoolInfo, CetusPositionInfo } from '../../schemas/clmm-schema';
import { httpErrors } from '../../services/error-handler';
import { logger } from '../../services/logger';

import { CetusConfig } from './cetus.config';

// Pool interface based on SDK
interface CetusPool {
  poolAddress: string;
  coinTypeA: string;
  coinTypeB: string;
  fee_rate: number;
  current_sqrt_price: string;
  current_tick_index: number;
  liquidity: string;
  tickSpacing: number;
  coin_a?: string;
  coin_b?: string;
}

// Position interface
interface CetusPosition {
  pos_object_id: string;
  pool: string;
  tick_lower_index: number;
  tick_upper_index: number;
  liquidity: string;
}

export class Cetus {
  private static _instances: { [name: string]: Cetus };
  private sui: Sui;
  private sdk: CetusClmmSDK;
  public config: CetusConfig.RootConfig;
  public network: string;
  private poolCache: Map<string, CetusPool> = new Map();

  private constructor() {
    this.config = CetusConfig.config;
    this.sui = null as any;
  }

  public static async getInstance(network: string): Promise<Cetus> {
    if (!Cetus._instances) {
      Cetus._instances = {};
    }
    if (!Cetus._instances[network]) {
      const instance = new Cetus();
      await instance.init(network);
      Cetus._instances[network] = instance;
    }
    return Cetus._instances[network];
  }

  private async init(network: string) {
    try {
      this.network = network;
      this.sui = await Sui.getInstance(network);

      // Initialize Cetus SDK using the proper SDK factory functions
      // The SDK provides pre-configured mainnet/testnet settings with all required packages
      if (network === 'mainnet') {
        this.sdk = initMainnetSDK(this.sui.config.nodeURL);
      } else {
        this.sdk = initTestnetSDK(this.sui.config.nodeURL);
      }

      logger.info(`Initializing Cetus connector for network: ${network}`);
    } catch (error) {
      logger.error('Failed to initialize Cetus:', error);
      throw error;
    }
  }

  getSDK(): CetusClmmSDK {
    return this.sdk;
  }

  getSui(): Sui {
    return this.sui;
  }

  async getPool(poolAddress: string): Promise<CetusPool> {
    if (this.poolCache.has(poolAddress)) {
      return this.poolCache.get(poolAddress)!;
    }

    try {
      const pool = await this.sdk.Pool.getPool(poolAddress);
      if (!pool) {
        throw httpErrors.badRequest(`Pool not found: ${poolAddress}`);
      }
      const cetusPool: CetusPool = {
        poolAddress,
        coinTypeA: (pool as any).coinTypeA || '',
        coinTypeB: (pool as any).coinTypeB || '',
        fee_rate: (pool as any).fee_rate || 0,
        current_sqrt_price: (pool as any).current_sqrt_price || '0',
        current_tick_index: (pool as any).current_tick_index || 0,
        liquidity: (pool as any).liquidity || '0',
        tickSpacing: (pool as any).tickSpacing || 1,
      };
      this.poolCache.set(poolAddress, cetusPool);
      return cetusPool;
    } catch (error: any) {
      logger.error(`Failed to get pool ${poolAddress}: ${error.message}`);
      throw httpErrors.badRequest(`Invalid pool address: ${error.message}`);
    }
  }

  async getPools(limit: number = 50, tokenA?: string, tokenB?: string): Promise<CetusPool[]> {
    try {
      logger.info('Fetching Cetus pools...');

      // Fetch all pools from the SDK
      const pools = (await this.sdk.Pool.getPools([])) as any[];

      let filteredPools = pools;

      // Filter by tokens if specified
      if (tokenA && tokenB) {
        filteredPools = pools.filter((pool: any) => {
          return (
            (pool.coinTypeA === tokenA && pool.coinTypeB === tokenB) ||
            (pool.coinTypeA === tokenB && pool.coinTypeB === tokenA)
          );
        });
      } else if (tokenA) {
        filteredPools = pools.filter((pool: any) => {
          return pool.coinTypeA === tokenA || pool.coinTypeB === tokenA;
        });
      }

      const returnLength = Math.min(filteredPools.length, limit);
      logger.info(`Found ${filteredPools.length} matching Cetus pools, returning first ${returnLength}`);

      return filteredPools.slice(0, returnLength).map((pool: any) => ({
        poolAddress: pool.poolAddress || '',
        coinTypeA: pool.coinTypeA || '',
        coinTypeB: pool.coinTypeB || '',
        fee_rate: pool.fee_rate || 0,
        current_sqrt_price: pool.current_sqrt_price || '0',
        current_tick_index: pool.current_tick_index || 0,
        liquidity: pool.liquidity || '0',
        tickSpacing: pool.tickSpacing || 1,
      }));
    } catch (error) {
      logger.error('Failed to fetch Cetus pools:', error);
      return [];
    }
  }

  async getPoolInfo(poolAddress: string): Promise<CetusPoolInfo | null> {
    try {
      const pool = await this.getPool(poolAddress);
      if (!pool) {
        logger.error(`Pool not found: ${poolAddress}`);
        return null;
      }

      // Get token info
      const baseToken = await this.sui.getToken(pool.coinTypeA);
      const quoteToken = await this.sui.getToken(pool.coinTypeB);

      const baseDecimals = baseToken?.decimals || 9;
      const quoteDecimals = quoteToken?.decimals || 9;

      // Calculate current price from sqrtPrice
      const currentPrice = TickMath.sqrtPriceX64ToPrice(new BN(pool.current_sqrt_price), baseDecimals, quoteDecimals);

      // Calculate fee percentage
      const feePct = pool.fee_rate / 10000; // Fee rate is in basis points * 100

      return {
        address: poolAddress,
        baseTokenAddress: pool.coinTypeA,
        quoteTokenAddress: pool.coinTypeB,
        feePct,
        price: currentPrice.toNumber(),
        baseTokenAmount: 0, // Would need to fetch reserves
        quoteTokenAmount: 0,
        tickSpacing: pool.tickSpacing,
        currentTick: pool.current_tick_index,
        liquidity: pool.liquidity,
      };
    } catch (error) {
      logger.debug(`Could not decode ${poolAddress} as Cetus pool: ${error}`);
      return null;
    }
  }

  async getPositionsForWallet(walletAddress: string, poolAddress?: string): Promise<CetusPositionInfo[]> {
    logger.info(`Fetching Cetus positions for wallet: ${walletAddress}`);

    try {
      // Fetch all positions owned by the wallet
      const positions = (await this.sdk.Position.getPositionList(walletAddress, [])) as any[];

      if (!positions || positions.length === 0) {
        logger.info(`No positions found for wallet: ${walletAddress}`);
        return [];
      }

      // Filter by pool if specified
      let filteredPositions = positions;
      if (poolAddress) {
        filteredPositions = positions.filter((pos: any) => pos.pool === poolAddress);
      }

      const positionInfos: CetusPositionInfo[] = [];

      for (const position of filteredPositions) {
        try {
          const pool = await this.getPool(position.pool);
          const baseToken = await this.sui.getToken(pool.coinTypeA);
          const quoteToken = await this.sui.getToken(pool.coinTypeB);

          const baseDecimals = baseToken?.decimals || 9;
          const quoteDecimals = quoteToken?.decimals || 9;

          // Calculate prices from ticks
          const lowerPrice = TickMath.tickIndexToPrice(position.tick_lower_index, baseDecimals, quoteDecimals);
          const upperPrice = TickMath.tickIndexToPrice(position.tick_upper_index, baseDecimals, quoteDecimals);

          positionInfos.push({
            address: position.pos_object_id,
            poolAddress: position.pool,
            lowerPrice: lowerPrice.toNumber(),
            upperPrice: upperPrice.toNumber(),
            lowerTick: position.tick_lower_index,
            upperTick: position.tick_upper_index,
            liquidity: position.liquidity.toString(),
            baseTokenAmount: 0, // Would need to calculate from liquidity
            quoteTokenAmount: 0,
            unclaimedFeesBase: 0,
            unclaimedFeesQuote: 0,
          });
        } catch (error: any) {
          logger.warn(`Failed to process position ${position.pos_object_id}: ${error.message}`);
        }
      }

      return positionInfos;
    } catch (error: any) {
      logger.error(`Failed to fetch positions: ${error.message}`);
      throw error;
    }
  }

  async getPositionInfo(positionAddress: string): Promise<CetusPositionInfo | null> {
    try {
      const position = (await this.sdk.Position.getPositionById(positionAddress)) as any;
      if (!position) {
        return null;
      }

      const pool = await this.getPool(position.pool);
      const baseToken = await this.sui.getToken(pool.coinTypeA);
      const quoteToken = await this.sui.getToken(pool.coinTypeB);

      const baseDecimals = baseToken?.decimals || 9;
      const quoteDecimals = quoteToken?.decimals || 9;

      // Calculate prices from ticks
      const lowerPrice = TickMath.tickIndexToPrice(position.tick_lower_index, baseDecimals, quoteDecimals);
      const upperPrice = TickMath.tickIndexToPrice(position.tick_upper_index, baseDecimals, quoteDecimals);

      // Fetch fees
      let unclaimedFeesBase = 0;
      let unclaimedFeesQuote = 0;
      try {
        // batchFetchPositionFees returns Record<string, CollectFeesQuote>
        const feesRecord = await this.sdk.Position.batchFetchPositionFees([position.pos_object_id]);
        const feeData = feesRecord[position.pos_object_id];
        if (feeData) {
          unclaimedFeesBase = Number(feeData.feeOwedA || 0) / Math.pow(10, baseDecimals);
          unclaimedFeesQuote = Number(feeData.feeOwedB || 0) / Math.pow(10, quoteDecimals);
        }
      } catch (e: any) {
        logger.debug(`Could not fetch fees for position ${positionAddress}: ${e.message}`);
      }

      return {
        address: position.pos_object_id,
        poolAddress: position.pool,
        lowerPrice: lowerPrice.toNumber(),
        upperPrice: upperPrice.toNumber(),
        lowerTick: position.tick_lower_index,
        upperTick: position.tick_upper_index,
        liquidity: position.liquidity.toString(),
        baseTokenAmount: 0,
        quoteTokenAmount: 0,
        unclaimedFeesBase,
        unclaimedFeesQuote,
      };
    } catch (error: any) {
      logger.error(`Failed to get position info: ${error.message}`);
      return null;
    }
  }

  async quoteSwap(
    poolAddress: string,
    tokenIn: string,
    _tokenOut: string,
    amount: string,
    side: 'BUY' | 'SELL',
    slippagePct: number = 1,
  ): Promise<{
    expectedAmountOut: string;
    minAmountOut: string;
    priceImpact: number;
    fee: string;
  }> {
    const pool = await this.getPool(poolAddress);

    const baseToken = await this.sui.getToken(pool.coinTypeA);
    const quoteToken = await this.sui.getToken(pool.coinTypeB);

    // Determine swap direction
    const aToB = tokenIn === pool.coinTypeA || tokenIn === baseToken?.symbol;
    const decimalsIn = aToB ? baseToken?.decimals || 9 : quoteToken?.decimals || 9;
    const decimalsOut = aToB ? quoteToken?.decimals || 9 : baseToken?.decimals || 9;

    // Calculate amount in smallest units
    const amountIn = BigInt(Math.floor(parseFloat(amount) * Math.pow(10, decimalsIn)));

    // Get quote from SDK
    const quote = await (this.sdk.Swap as any).preswap({
      pool,
      currentSqrtPrice: new BN(pool.current_sqrt_price),
      coinTypeA: pool.coinTypeA,
      coinTypeB: pool.coinTypeB,
      decimalsA: baseToken?.decimals || 9,
      decimalsB: quoteToken?.decimals || 9,
      a2b: aToB,
      byAmountIn: side === 'SELL',
      amount: amountIn.toString(),
    });

    // Calculate slippage-adjusted minimum
    const slippage = Percentage.fromDecimal(d(slippagePct / 100));
    const estimatedOut = new BN(quote.estimatedAmountOut || '0');
    const minOut = adjustForSlippage(estimatedOut, slippage, false);

    return {
      expectedAmountOut: (Number(quote.estimatedAmountOut || 0) / Math.pow(10, decimalsOut)).toString(),
      minAmountOut: (Number(minOut.toString()) / Math.pow(10, decimalsOut)).toString(),
      priceImpact: quote.isExceed ? 100 : 0,
      fee: (Number(quote.estimatedFeeAmount || 0) / Math.pow(10, decimalsIn)).toString(),
    };
  }

  // Helper method to calculate tick from price
  priceToTick(price: number, decimalsA: number, decimalsB: number, tickSpacing: number): number {
    const tick = TickMath.priceToTickIndex(d(price), decimalsA, decimalsB);
    // Round to nearest valid tick
    return Math.round(tick / tickSpacing) * tickSpacing;
  }

  // Helper method to calculate price from tick
  tickToPrice(tick: number, decimalsA: number, decimalsB: number): number {
    return TickMath.tickIndexToPrice(tick, decimalsA, decimalsB).toNumber();
  }

  clearPoolCache(): void {
    this.poolCache.clear();
  }

  async close(): Promise<void> {
    this.poolCache.clear();
    if (this.network in Cetus._instances) {
      delete Cetus._instances[this.network];
    }
  }

  public static disconnectAll(): void {
    if (Cetus._instances) {
      Cetus._instances = {};
    }
  }
}
