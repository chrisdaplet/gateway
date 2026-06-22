/**
 * Velodrome Slipstream Connector
 * Concentrated liquidity DEX on Optimism chain
 * Based on Uniswap V3 architecture
 */

import { Contract, BigNumber } from 'ethers';
import { Token } from '@uniswap/sdk-core';
import { Ethereum, TokenInfo } from '../../chains/ethereum/ethereum';
import { logger } from '../../services/logger';
import { VelodromeConfig } from './velodrome.config';
import {
  VELODROME_CONTRACTS,
  POSITION_MANAGER_ABI,
  POOL_FACTORY_ABI,
  POOL_ABI,
  ERC20_ABI,
} from './velodrome.contracts';

export interface VelodromePosition {
  tokenId: string;
  token0: string;
  token1: string;
  tickSpacing: number;
  tickLower: number;
  tickUpper: number;
  liquidity: string;
  tokensOwed0: string;
  tokensOwed1: string;
  feeGrowthInside0LastX128: string;
  feeGrowthInside1LastX128: string;
}

export interface VelodromePoolInfo {
  address: string;
  token0: string;
  token1: string;
  tickSpacing: number;
  fee: number;
  liquidity: string;
  sqrtPriceX96: string;
  tick: number;
}

export class Velodrome {
  private static _instances: { [name: string]: Velodrome } = {};

  private ethereum: Ethereum;
  public config: VelodromeConfig.RootConfig;

  private chainId: number;
  private _ready: boolean = false;

  // Contracts
  private positionManager: Contract;
  private poolFactory: Contract;

  private networkName: string;

  private constructor(network: string) {
    this.networkName = network;
    this.config = VelodromeConfig.config();
  }

  public static async getInstance(network: string): Promise<Velodrome> {
    if (!(network in Velodrome._instances)) {
      Velodrome._instances[network] = new Velodrome(network);
      await Velodrome._instances[network].init();
    }
    return Velodrome._instances[network];
  }

  public async init(): Promise<void> {
    try {
      this.ethereum = await Ethereum.getInstance(this.networkName);
      this.chainId = this.ethereum.chainId;

      const contracts = VELODROME_CONTRACTS[this.networkName];
      if (!contracts) {
        throw new Error(`Velodrome not available on network: ${this.networkName}`);
      }

      // Initialize Position Manager
      this.positionManager = new Contract(
        contracts.nonfungiblePositionManager,
        POSITION_MANAGER_ABI,
        this.ethereum.provider,
      );

      // Initialize Pool Factory
      this.poolFactory = new Contract(
        contracts.poolFactory,
        POOL_FACTORY_ABI,
        this.ethereum.provider,
      );

      if (!this.ethereum.ready()) {
        await this.ethereum.init();
      }

      this._ready = true;
      logger.info(`Velodrome connector initialized for network: ${this.networkName}`);
    } catch (error) {
      logger.error(`Error initializing Velodrome: ${error.message}`);
      throw error;
    }
  }

  public ready(): boolean {
    return this._ready;
  }

  public getChainId(): number {
    return this.chainId;
  }

  public getNetworkName(): string {
    return this.networkName;
  }

  public getEthereum(): Ethereum {
    return this.ethereum;
  }

  public getPositionManagerAddress(): string {
    return VELODROME_CONTRACTS[this.networkName].nonfungiblePositionManager;
  }

  public getPoolFactoryAddress(): string {
    return VELODROME_CONTRACTS[this.networkName].poolFactory;
  }

  /**
   * Get token info from Ethereum
   */
  public async getToken(symbolOrAddress: string): Promise<Token | null> {
    const tokenInfo = await this.ethereum.getToken(symbolOrAddress);
    return tokenInfo ? this.getUniswapToken(tokenInfo) : null;
  }

  /**
   * Create a Uniswap SDK Token object from token info
   */
  public getUniswapToken(tokenInfo: TokenInfo): Token {
    return new Token(
      this.chainId,
      tokenInfo.address,
      tokenInfo.decimals,
      tokenInfo.symbol,
      tokenInfo.name,
    );
  }

  /**
   * Get number of positions owned by address
   */
  public async getPositionCount(walletAddress: string): Promise<number> {
    const balance = await this.positionManager.balanceOf(walletAddress);
    return balance.toNumber();
  }

  /**
   * Get position token ID by index
   */
  public async getPositionTokenId(walletAddress: string, index: number): Promise<string> {
    const tokenId = await this.positionManager.tokenOfOwnerByIndex(walletAddress, index);
    return tokenId.toString();
  }

  /**
   * Get position data by token ID
   */
  public async getPosition(tokenId: string): Promise<VelodromePosition> {
    const position = await this.positionManager.positions(tokenId);
    return {
      tokenId,
      token0: position.token0,
      token1: position.token1,
      tickSpacing: position.tickSpacing,
      tickLower: position.tickLower,
      tickUpper: position.tickUpper,
      liquidity: position.liquidity.toString(),
      tokensOwed0: position.tokensOwed0.toString(),
      tokensOwed1: position.tokensOwed1.toString(),
      feeGrowthInside0LastX128: position.feeGrowthInside0LastX128.toString(),
      feeGrowthInside1LastX128: position.feeGrowthInside1LastX128.toString(),
    };
  }

  /**
   * Get all positions owned by address
   */
  public async getPositionsOwned(walletAddress: string): Promise<VelodromePosition[]> {
    const count = await this.getPositionCount(walletAddress);
    const positions: VelodromePosition[] = [];

    for (let i = 0; i < count; i++) {
      const tokenId = await this.getPositionTokenId(walletAddress, i);
      const position = await this.getPosition(tokenId);
      positions.push(position);
    }

    return positions;
  }

  /**
   * Get pool address for token pair
   */
  public async getPoolAddress(token0: string, token1: string, tickSpacing: number): Promise<string | null> {
    try {
      const poolAddress = await this.poolFactory.getPool(token0, token1, tickSpacing);
      if (poolAddress === '0x0000000000000000000000000000000000000000') {
        return null;
      }
      return poolAddress;
    } catch (error) {
      logger.error(`Error getting pool address: ${error.message}`);
      return null;
    }
  }

  /**
   * Get pool info by address
   */
  public async getPoolInfo(poolAddress: string): Promise<VelodromePoolInfo> {
    const poolContract = new Contract(poolAddress, POOL_ABI, this.ethereum.provider);

    const [token0, token1, tickSpacing, fee, liquidity, slot0] = await Promise.all([
      poolContract.token0(),
      poolContract.token1(),
      poolContract.tickSpacing(),
      poolContract.fee(),
      poolContract.liquidity(),
      poolContract.slot0(),
    ]);

    return {
      address: poolAddress,
      token0,
      token1,
      tickSpacing,
      fee,
      liquidity: liquidity.toString(),
      sqrtPriceX96: slot0.sqrtPriceX96.toString(),
      tick: slot0.tick,
    };
  }

  /**
   * Get token amounts for a position
   */
  public async getPositionAmounts(
    tokenId: string,
    poolAddress: string,
  ): Promise<{ amount0: string; amount1: string; fee0: string; fee1: string }> {
    const position = await this.getPosition(tokenId);
    const poolInfo = await this.getPoolInfo(poolAddress);

    // Calculate amounts based on liquidity and price
    // This is a simplified calculation - actual calculation requires more complex math
    const sqrtPriceX96 = BigNumber.from(poolInfo.sqrtPriceX96);
    const liquidity = BigNumber.from(position.liquidity);

    // For now, return the owed tokens (fees collected)
    return {
      amount0: '0', // Would need full calculation
      amount1: '0', // Would need full calculation
      fee0: position.tokensOwed0,
      fee1: position.tokensOwed1,
    };
  }

  /**
   * Get token info from contract
   */
  public async getTokenInfo(tokenAddress: string): Promise<{ symbol: string; decimals: number; name: string }> {
    const tokenContract = new Contract(tokenAddress, ERC20_ABI, this.ethereum.provider);
    const [symbol, decimals, name] = await Promise.all([
      tokenContract.symbol(),
      tokenContract.decimals(),
      tokenContract.name(),
    ]);
    return { symbol, decimals, name };
  }

  /**
   * Check NFT ownership
   */
  public async checkNFTOwnership(positionId: string, walletAddress: string): Promise<void> {
    const owner = await this.positionManager.ownerOf(positionId);
    if (owner.toLowerCase() !== walletAddress.toLowerCase()) {
      throw new Error(`Position ${positionId} is not owned by wallet ${walletAddress}`);
    }
  }

  /**
   * Get wallet instance
   */
  public async getWallet(walletAddress: string): Promise<any> {
    return await this.ethereum.getWallet(walletAddress);
  }

  /**
   * Calculate price from sqrtPriceX96
   */
  public sqrtPriceX96ToPrice(sqrtPriceX96: string, decimals0: number, decimals1: number): number {
    const sqrtPrice = BigNumber.from(sqrtPriceX96);
    const Q96 = BigNumber.from(2).pow(96);

    // price = (sqrtPriceX96 / 2^96)^2 * 10^(decimals0 - decimals1)
    const priceX192 = sqrtPrice.mul(sqrtPrice);
    const Q192 = Q96.mul(Q96);

    // Convert to number (may lose precision for very large numbers)
    const price = priceX192.mul(BigNumber.from(10).pow(18)).div(Q192);
    const adjustedPrice = Number(price.toString()) / 1e18 * Math.pow(10, decimals0 - decimals1);

    return adjustedPrice;
  }

  /**
   * Calculate tick from price
   */
  public priceToTick(price: number): number {
    return Math.floor(Math.log(price) / Math.log(1.0001));
  }

  /**
   * Calculate price from tick
   */
  public tickToPrice(tick: number): number {
    return Math.pow(1.0001, tick);
  }

  /**
   * Close and cleanup
   */
  public async close(): Promise<void> {
    if (this.networkName in Velodrome._instances) {
      delete Velodrome._instances[this.networkName];
    }
  }
}
