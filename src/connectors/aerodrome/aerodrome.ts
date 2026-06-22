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
  getVoterAddress,
  getAeroTokenAddress,
  NFT_POSITION_MANAGER_ABI,
  FACTORY_ABI,
  POOL_ABI,
  ERC20_ABI,
  QUOTER_ABI,
  SWAP_ROUTER_ABI,
  VOTER_ABI,
  CL_GAUGE_ABI,
  ERC721_ABI,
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

export interface GaugeInfo {
  gaugeAddress: string;
  poolAddress: string;
  rewardToken: string;
  isAlive: boolean;
}

export interface StakedPosition {
  tokenId: BigNumber;
  gaugeAddress: string;
  poolAddress: string;
  earnedRewards: BigNumber;
}

export class Aerodrome {
  private static _instances: { [network: string]: Aerodrome } = {};
  private _chain: Ethereum;
  private _network: string;
  private _nftPositionManager: Contract;
  private _factory: Contract;
  private _voter: Contract;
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
    const voterAddress = getVoterAddress(this._network);

    this._nftPositionManager = new Contract(nftManagerAddress, NFT_POSITION_MANAGER_ABI, this._chain.provider);
    this._factory = new Contract(factoryAddress, FACTORY_ABI, this._chain.provider);
    this._voter = new Contract(voterAddress, VOTER_ABI, this._chain.provider);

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

  public get voter(): Contract {
    return this._voter;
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
    // Normalize wallet address to checksum format
    const normalizedAddress = ethers.utils.getAddress(walletAddress);
    logger.info(`[Aerodrome] Getting positions for wallet: ${normalizedAddress}`);

    const balance = await this._nftPositionManager.balanceOf(normalizedAddress);
    logger.info(`[Aerodrome] Wallet ${normalizedAddress} has ${balance.toString()} position NFTs`);
    const positions: AerodromePosition[] = [];

    for (let i = 0; i < balance.toNumber(); i++) {
      const tokenId = await this._nftPositionManager.tokenOfOwnerByIndex(normalizedAddress, i);
      logger.info(`[Aerodrome] Found position NFT tokenId: ${tokenId.toString()}`);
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

  // ============================================
  // Gauge Staking Methods
  // ============================================

  /**
   * Get the gauge address for a pool
   */
  public async getGaugeForPool(poolAddress: string): Promise<string> {
    const gaugeAddress = await this._voter.gauges(poolAddress);
    return gaugeAddress;
  }

  /**
   * Check if a gauge is alive (active for emissions)
   */
  public async isGaugeAlive(gaugeAddress: string): Promise<boolean> {
    return await this._voter.isAlive(gaugeAddress);
  }

  /**
   * Get gauge info for a pool
   */
  public async getGaugeInfo(poolAddress: string): Promise<GaugeInfo | null> {
    try {
      const gaugeAddress = await this.getGaugeForPool(poolAddress);

      // Check if gauge exists (address is not zero)
      if (gaugeAddress === ethers.constants.AddressZero) {
        logger.info(`[Aerodrome] No gauge found for pool ${poolAddress}`);
        return null;
      }

      const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);
      const isAlive = await this.isGaugeAlive(gaugeAddress);
      const rewardToken = await gaugeContract.rewardToken();

      return {
        gaugeAddress,
        poolAddress,
        rewardToken,
        isAlive,
      };
    } catch (error) {
      logger.error(`[Aerodrome] Error getting gauge info for pool ${poolAddress}: ${error}`);
      return null;
    }
  }

  /**
   * Get positions staked in a gauge by a wallet
   */
  public async getStakedPositions(walletAddress: string, gaugeAddress: string): Promise<StakedPosition[]> {
    const normalizedAddress = ethers.utils.getAddress(walletAddress);
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);

    try {
      // Get all staked token IDs for this wallet
      const stakedTokenIds: BigNumber[] = await gaugeContract.stakedValues(normalizedAddress);
      const poolAddress = await gaugeContract.pool();

      const positions: StakedPosition[] = [];
      for (const tokenId of stakedTokenIds) {
        const earnedRewards = await gaugeContract.earned(tokenId);
        positions.push({
          tokenId,
          gaugeAddress,
          poolAddress,
          earnedRewards,
        });
      }

      return positions;
    } catch (error) {
      logger.error(`[Aerodrome] Error getting staked positions from gauge ${gaugeAddress}: ${error}`);
      return [];
    }
  }

  /**
   * Get earned rewards for a specific position
   */
  public async getEarnedRewards(gaugeAddress: string, tokenId: BigNumber): Promise<BigNumber> {
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);
    return await gaugeContract.earned(tokenId);
  }

  /**
   * Stake an NFT position in the gauge
   * Returns the transaction hash
   *
   * CRITICAL: This method uses the correct staking flow:
   *   1. Verify wallet owns the NFT
   *   2. Approve gauge for the tokenId
   *   3. Call gauge.deposit(tokenId)
   *
   * WARNING: NEVER use safeTransferFrom() directly to transfer NFTs to gauges!
   * safeTransferFrom bypasses the deposit registration and will result in
   * PERMANENTLY STUCK FUNDS that cannot be recovered even by admins.
   *
   * The gauge.deposit() method internally:
   *   - Verifies caller owns the NFT
   *   - Calls safeTransferFrom to move NFT to gauge
   *   - Registers caller in _stakes mapping
   *   - Emits Deposit event
   *
   * This pattern applies to all similar CLMM DEXs (Aerodrome, Velodrome, etc.)
   */
  public async stakePosition(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Aerodrome] Staking position ${tokenId.toString()} in gauge ${gaugeAddress}`);

    const nftManager = this.getNftPositionManagerWithSigner(signer);

    // SAFETY CHECK 1: Verify the wallet owns the NFT before attempting to stake
    const currentOwner = await nftManager.ownerOf(tokenId);
    if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
      throw new Error(
        `Wallet ${signer.address} does not own NFT ${tokenId.toString()}. ` +
          `Current owner: ${currentOwner}. Cannot stake NFT you don't own.`,
      );
    }
    logger.info(`[Aerodrome] Verified wallet owns NFT ${tokenId.toString()}`);

    // SAFETY CHECK 2: Verify NFT is not already in the gauge
    if (currentOwner.toLowerCase() === gaugeAddress.toLowerCase()) {
      throw new Error(
        `NFT ${tokenId.toString()} is already in gauge ${gaugeAddress}. ` +
          `If you cannot withdraw it, the deposit may not have been registered correctly.`,
      );
    }

    // Step 1: Approve the gauge to transfer the NFT (if not already approved)
    const approvedAddress = await nftManager.getApproved(tokenId);
    if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
      logger.info(`[Aerodrome] Approving gauge ${gaugeAddress} for tokenId ${tokenId.toString()}`);
      const approveTx = await nftManager.approve(gaugeAddress, tokenId);
      await approveTx.wait();
      logger.info(`[Aerodrome] Approval confirmed: ${approveTx.hash}`);
    }

    // Step 2: Call gauge.deposit(tokenId) - this is the ONLY correct way to stake
    // DO NOT use safeTransferFrom directly - it will not register the deposit!
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.deposit(tokenId);
    logger.info(`[Aerodrome] Stake transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Unstake an NFT position from the gauge
   * This will also claim any pending rewards
   */
  public async unstakePosition(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Aerodrome] Unstaking position ${tokenId.toString()} from gauge ${gaugeAddress}`);

    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.withdraw(tokenId);
    logger.info(`[Aerodrome] Unstake transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Claim rewards for a staked position without unstaking
   */
  public async claimRewards(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Aerodrome] Claiming rewards for position ${tokenId.toString()} from gauge ${gaugeAddress}`);

    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.getReward(tokenId);
    logger.info(`[Aerodrome] Claim transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Get the AERO token address
   */
  public getAeroTokenAddress(): string {
    return getAeroTokenAddress(this._network);
  }

  /**
   * Get a gauge contract with signer
   */
  public getGaugeWithSigner(gaugeAddress: string, signer: Wallet): Contract {
    return new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
  }
}

export default Aerodrome;
