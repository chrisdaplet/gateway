/**
 * Aerodrome Slipstream Connector for Hummingbot Gateway
 *
 * Aerodrome is a Uniswap V3 fork (Slipstream) on Base chain providing
 * concentrated liquidity market making (CLMM) functionality.
 */

import { Token } from '@uniswap/sdk-core';
import { BigNumber, Contract, ethers, Wallet } from 'ethers';

import { Ethereum } from '../../chains/ethereum/ethereum';
import { logger } from '../../services/logger';

import { AerodromeConfig } from './aerodrome.config';
import {
  getNftPositionManagerAddress,
  getFactoryAddress,
  getSwapRouterAddress,
  getQuoterAddress,
  NFT_POSITION_MANAGER_ABI,
  FACTORY_ABI,
  POOL_ABI,
  ERC20_ABI,
  QUOTER_ABI,
  SWAP_ROUTER_ABI,
} from './aerodrome.contracts';

export interface AerodromePosition {
  tokenId: BigNumber;
  token0: string;
  token1: string;
  tickSpacing: number;
  tickLower: number;
  tickUpper: number;
  liquidity: BigNumber;
  feeGrowthInside0LastX128: BigNumber;
  feeGrowthInside1LastX128: BigNumber;
  tokensOwed0: BigNumber;
  tokensOwed1: BigNumber;
}

export interface AerodromePoolInfo {
  address: string;
  token0: string;
  token1: string;
  tickSpacing: number;
  fee: number;
  liquidity: BigNumber;
  sqrtPriceX96: BigNumber;
  tick: number;
}

export class Aerodrome {
  private static _instances: { [network: string]: Aerodrome } = {};
  private _chain: Ethereum;
  private _network: string;
  private _nftPositionManager: Contract;
  private _factory: Contract;
  private _ready: boolean = false;

  private constructor(network: string) {
    this._network = network;
  }

  public static async getInstance(network: string): Promise<Aerodrome> {
    if (!Aerodrome._instances[network]) {
      const instance = new Aerodrome(network);
      await instance.init();
      Aerodrome._instances[network] = instance;
    }
    return Aerodrome._instances[network];
  }

  private async init(): Promise<void> {
    this._chain = await Ethereum.getInstance(this._network);

    const nftManagerAddress = getNftPositionManagerAddress(this._network);
    const factoryAddress = getFactoryAddress(this._network);

    this._nftPositionManager = new Contract(nftManagerAddress, NFT_POSITION_MANAGER_ABI, this._chain.provider);

    this._factory = new Contract(factoryAddress, FACTORY_ABI, this._chain.provider);

    this._ready = true;
    logger.info(`Aerodrome connector initialized for network: ${this._network}`);
  }

  public get chain(): Ethereum {
    return this._chain;
  }

  public get network(): string {
    return this._network;
  }

  public get nftPositionManager(): Contract {
    return this._nftPositionManager;
  }

  public get factory(): Contract {
    return this._factory;
  }

  public get ready(): boolean {
    return this._ready;
  }

  /**
   * Get a token object from address
   */
  public async getToken(tokenAddress: string): Promise<Token> {
    const tokenContract = new Contract(tokenAddress, ERC20_ABI, this._chain.provider);

    const [decimals, symbol, name] = await Promise.all([
      tokenContract.decimals(),
      tokenContract.symbol(),
      tokenContract.name(),
    ]);

    return new Token(this._chain.chainId, tokenAddress, decimals, symbol, name);
  }

  /**
   * Get pool information
   */
  public async getPoolInfo(poolAddress: string): Promise<AerodromePoolInfo> {
    const poolContract = new Contract(poolAddress, POOL_ABI, this._chain.provider);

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
      liquidity,
      sqrtPriceX96: slot0.sqrtPriceX96,
      tick: slot0.tick,
    };
  }

  /**
   * Get pool address from tokens and tick spacing
   */
  public async getPoolAddress(tokenA: string, tokenB: string, tickSpacing: number): Promise<string> {
    const poolAddress = await this._factory.getPool(tokenA, tokenB, tickSpacing);
    return poolAddress;
  }

  /**
   * Get all positions owned by a wallet
   */
  public async getPositionsOwnedByWallet(walletAddress: string): Promise<AerodromePosition[]> {
    const balance = await this._nftPositionManager.balanceOf(walletAddress);
    const positions: AerodromePosition[] = [];

    for (let i = 0; i < balance.toNumber(); i++) {
      const tokenId = await this._nftPositionManager.tokenOfOwnerByIndex(walletAddress, i);
      const position = await this._nftPositionManager.positions(tokenId);

      if (position.liquidity.gt(0)) {
        positions.push({
          tokenId,
          token0: position.token0,
          token1: position.token1,
          tickSpacing: position.tickSpacing,
          tickLower: position.tickLower,
          tickUpper: position.tickUpper,
          liquidity: position.liquidity,
          feeGrowthInside0LastX128: position.feeGrowthInside0LastX128,
          feeGrowthInside1LastX128: position.feeGrowthInside1LastX128,
          tokensOwed0: position.tokensOwed0,
          tokensOwed1: position.tokensOwed1,
        });
      }
    }

    return positions;
  }

  /**
   * Get positions for a specific pool
   */
  public async getPositionsForPool(walletAddress: string, poolAddress: string): Promise<AerodromePosition[]> {
    const poolInfo = await this.getPoolInfo(poolAddress);
    const allPositions = await this.getPositionsOwnedByWallet(walletAddress);

    // Filter positions for this pool's tokens and tick spacing
    return allPositions.filter(
      (pos) =>
        ((pos.token0.toLowerCase() === poolInfo.token0.toLowerCase() &&
          pos.token1.toLowerCase() === poolInfo.token1.toLowerCase()) ||
          (pos.token0.toLowerCase() === poolInfo.token1.toLowerCase() &&
            pos.token1.toLowerCase() === poolInfo.token0.toLowerCase())) &&
        pos.tickSpacing === poolInfo.tickSpacing,
    );
  }

  /**
   * Get position by token ID
   */
  public async getPositionByTokenId(tokenId: BigNumber): Promise<AerodromePosition | null> {
    try {
      const position = await this._nftPositionManager.positions(tokenId);

      if (position.liquidity.eq(0)) {
        return null;
      }

      return {
        tokenId,
        token0: position.token0,
        token1: position.token1,
        tickSpacing: position.tickSpacing,
        tickLower: position.tickLower,
        tickUpper: position.tickUpper,
        liquidity: position.liquidity,
        feeGrowthInside0LastX128: position.feeGrowthInside0LastX128,
        feeGrowthInside1LastX128: position.feeGrowthInside1LastX128,
        tokensOwed0: position.tokensOwed0,
        tokensOwed1: position.tokensOwed1,
      };
    } catch (error) {
      logger.error(`Error getting position ${tokenId}: ${error}`);
      return null;
    }
  }

  /**
   * Calculate price from sqrtPriceX96
   * Formula: price = (sqrtPriceX96 / 2^96)^2 * 10^(token0Decimals - token1Decimals)
   */
  public sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, token0Decimals: number, token1Decimals: number): number {
    // Use floating point for the calculation to avoid BigNumber overflow
    const sqrtPrice = parseFloat(sqrtPriceX96.toString()) / Math.pow(2, 96);
    const price = sqrtPrice * sqrtPrice;
    const decimalAdjustment = Math.pow(10, token0Decimals - token1Decimals);
    return price * decimalAdjustment;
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
   * Get wallet from address
   */
  public async getWallet(address: string): Promise<Wallet> {
    return this._chain.getWallet(address);
  }

  /**
   * Get the quoter contract
   */
  public getQuoter(): Contract {
    return new Contract(getQuoterAddress(this._network), QUOTER_ABI, this._chain.provider);
  }

  /**
   * Get the swap router contract
   */
  public getSwapRouter(signer: Wallet): Contract {
    return new Contract(getSwapRouterAddress(this._network), SWAP_ROUTER_ABI, signer);
  }

  /**
   * Get the NFT position manager with signer
   */
  public getNftPositionManagerWithSigner(signer: Wallet): Contract {
    return new Contract(getNftPositionManagerAddress(this._network), NFT_POSITION_MANAGER_ABI, signer);
  }

  /**
   * Get available trading types
   */
  public get tradingTypes(): readonly string[] {
    return AerodromeConfig.tradingTypes;
  }

  /**
   * Static config access
   */
  public static get config() {
    return AerodromeConfig.config;
  }
}

export default Aerodrome;
