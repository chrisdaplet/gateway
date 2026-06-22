/**
 * Velodrome Slipstream Connector for Hummingbot Gateway
 *
 * Velodrome is a Uniswap V3 fork (Slipstream) on Optimism chain providing
 * concentrated liquidity market making (CLMM) functionality.
 */

import { Token } from '@uniswap/sdk-core';
import { BigNumber, Contract, ethers, Wallet } from 'ethers';

import { Ethereum } from '../../chains/ethereum/ethereum';
import { logger } from '../../services/logger';

import { VelodromeConfig } from './velodrome.config';
import {
  getNftPositionManagerAddress,
  getFactoryAddress,
  getSwapRouterAddress,
  getQuoterAddress,
  getVoterAddress,
  getVeloTokenAddress,
  NFT_POSITION_MANAGER_ABI,
  FACTORY_ABI,
  POOL_ABI,
  ERC20_ABI,
  QUOTER_ABI,
  SWAP_ROUTER_ABI,
  VOTER_ABI,
  CL_GAUGE_ABI,
  ERC721_ABI,
} from './velodrome.contracts';

export interface VelodromePosition {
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

export interface VelodromePoolInfo {
  address: string;
  token0: string;
  token1: string;
  tickSpacing: number;
  fee: number;
  liquidity: BigNumber;
  sqrtPriceX96: BigNumber;
  tick: number;
}

export class Velodrome {
  private static _instances: { [network: string]: Velodrome } = {};
  private _chain: Ethereum;
  private _network: string;
  private _nftPositionManager: Contract;
  private _factory: Contract;
  private _ready: boolean = false;

  private constructor(network: string) {
    this._network = network;
  }

  public static async getInstance(network: string): Promise<Velodrome> {
    if (!Velodrome._instances[network]) {
      const instance = new Velodrome(network);
      await instance.init();
      Velodrome._instances[network] = instance;
    }
    return Velodrome._instances[network];
  }

  private async init(): Promise<void> {
    this._chain = await Ethereum.getInstance(this._network);

    const nftManagerAddress = getNftPositionManagerAddress(this._network);
    const factoryAddress = getFactoryAddress(this._network);

    this._nftPositionManager = new Contract(nftManagerAddress, NFT_POSITION_MANAGER_ABI, this._chain.provider);

    this._factory = new Contract(factoryAddress, FACTORY_ABI, this._chain.provider);

    this._ready = true;
    logger.info(`Velodrome connector initialized for network: ${this._network}`);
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
   * Get wallet from address
   */
  public async getWallet(address: string): Promise<Wallet> {
    return this._chain.getWallet(address);
  }

  /**
   * Get token info
   */
  public async getToken(address: string): Promise<Token> {
    const tokenContract = new Contract(address, ERC20_ABI, this._chain.provider);

    const [name, symbol, decimals] = await Promise.all([
      tokenContract.name(),
      tokenContract.symbol(),
      tokenContract.decimals(),
    ]);

    return new Token(this._chain.chainId, address, decimals, symbol, name);
  }

  /**
   * Get pool info
   */
  public async getPoolInfo(poolAddress: string): Promise<VelodromePoolInfo> {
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
   * Get pool by token pair and tick spacing
   */
  public async getPool(token0: string, token1: string, tickSpacing: number): Promise<string> {
    return this._factory.getPool(token0, token1, tickSpacing);
  }

  /**
   * Get all positions owned by an address
   */
  public async getPositionsOwned(ownerAddress: string): Promise<VelodromePosition[]> {
    const balance = await this._nftPositionManager.balanceOf(ownerAddress);
    const positions: VelodromePosition[] = [];

    for (let i = 0; i < balance.toNumber(); i++) {
      const tokenId = await this._nftPositionManager.tokenOfOwnerByIndex(ownerAddress, i);
      const position = await this.getPosition(tokenId);
      positions.push(position);
    }

    return positions;
  }

  /**
   * Get position by token ID
   */
  public async getPosition(tokenId: BigNumber | number): Promise<VelodromePosition> {
    const position = await this._nftPositionManager.positions(tokenId);

    return {
      tokenId: BigNumber.from(tokenId),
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
  }

  /**
   * Get NFT Position Manager with signer
   */
  public getNftPositionManagerWithSigner(wallet: Wallet): Contract {
    return new Contract(getNftPositionManagerAddress(this._network), NFT_POSITION_MANAGER_ABI, wallet);
  }

  /**
   * Get Swap Router with signer
   */
  public getSwapRouterWithSigner(wallet: Wallet): Contract {
    return new Contract(getSwapRouterAddress(this._network), SWAP_ROUTER_ABI, wallet);
  }

  /**
   * Get Quoter contract
   */
  public getQuoter(): Contract {
    return new Contract(getQuoterAddress(this._network), QUOTER_ABI, this._chain.provider);
  }

  /**
   * Convert price to tick
   */
  public priceToTick(price: number): number {
    // tick = log1.0001(price)
    return Math.floor(Math.log(price) / Math.log(1.0001));
  }

  /**
   * Convert tick to price
   */
  public tickToPrice(tick: number): number {
    return Math.pow(1.0001, tick);
  }

  /**
   * Calculate price from sqrtPriceX96
   */
  public sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, decimals0: number, decimals1: number): number {
    const sqrtPrice = parseFloat(sqrtPriceX96.toString()) / Math.pow(2, 96);
    const price = sqrtPrice * sqrtPrice;
    const adjustedPrice = price * Math.pow(10, decimals0 - decimals1);
    return adjustedPrice;
  }

  public static disconnectAll(): void {
    Velodrome._instances = {};
  }

  // ============================================
  // GAUGE / STAKING METHODS
  // ============================================

  /**
   * Get the gauge address for a pool
   */
  public async getGaugeForPool(poolAddress: string): Promise<string> {
    const voterContract = new Contract(getVoterAddress(this._network), VOTER_ABI, this._chain.provider);
    return voterContract.gauges(poolAddress);
  }

  /**
   * Check if a gauge is valid and alive
   */
  public async isGaugeAlive(gaugeAddress: string): Promise<boolean> {
    const voterContract = new Contract(getVoterAddress(this._network), VOTER_ABI, this._chain.provider);
    const [isGauge, isAlive] = await Promise.all([
      voterContract.isGauge(gaugeAddress),
      voterContract.isAlive(gaugeAddress),
    ]);
    return isGauge && isAlive;
  }

  /**
   * Get staked positions for a wallet in a gauge
   */
  public async getStakedPositions(gaugeAddress: string, walletAddress: string): Promise<BigNumber[]> {
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);

    const stakedLength = await gaugeContract.stakedLength(walletAddress);
    const positions: BigNumber[] = [];

    for (let i = 0; i < stakedLength.toNumber(); i++) {
      const tokenId = await gaugeContract.stakedValues(walletAddress, i);
      positions.push(tokenId);
    }

    return positions;
  }

  /**
   * Check if a position is staked by a wallet
   */
  public async isPositionStaked(gaugeAddress: string, walletAddress: string, tokenId: BigNumber): Promise<boolean> {
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);
    return gaugeContract.stakedContains(walletAddress, tokenId);
  }

  /**
   * Get earned rewards for a staked position
   */
  public async getEarnedRewards(gaugeAddress: string, tokenId: BigNumber): Promise<BigNumber> {
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);
    return gaugeContract.earned(tokenId);
  }

  /**
   * Get the reward token address for a gauge
   */
  public async getRewardToken(gaugeAddress: string): Promise<string> {
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, this._chain.provider);
    return gaugeContract.rewardToken();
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
   *   - Registers caller in _stakes mapping (CRITICAL!)
   *   - Emits Deposit event
   */
  public async stakePosition(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Velodrome] Staking position ${tokenId.toString()} in gauge ${gaugeAddress}`);

    const nftManager = this.getNftPositionManagerWithSigner(signer);

    // SAFETY CHECK 1: Verify the wallet owns the NFT before attempting to stake
    const currentOwner = await nftManager.ownerOf(tokenId);
    if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
      throw new Error(
        `Wallet ${signer.address} does not own NFT ${tokenId.toString()}. ` +
          `Current owner: ${currentOwner}. Cannot stake NFT you don't own.`,
      );
    }
    logger.info(`[Velodrome] Verified wallet owns NFT ${tokenId.toString()}`);

    // SAFETY CHECK 2: Verify NFT is not already in the gauge
    if (currentOwner.toLowerCase() === gaugeAddress.toLowerCase()) {
      throw new Error(
        `NFT ${tokenId.toString()} is already in gauge ${gaugeAddress}. ` +
          `If you cannot withdraw it, the deposit may not have been registered correctly.`,
      );
    }

    // Step 1: Approve the gauge to transfer the NFT (if not already approved)
    const nftForApproval = new Contract(getNftPositionManagerAddress(this._network), ERC721_ABI, signer);
    const approvedAddress = await nftForApproval.getApproved(tokenId);
    if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
      logger.info(`[Velodrome] Approving gauge ${gaugeAddress} for tokenId ${tokenId.toString()}`);
      const approveTx = await nftForApproval.approve(gaugeAddress, tokenId);
      await approveTx.wait();
      logger.info(`[Velodrome] Approval confirmed: ${approveTx.hash}`);
    }

    // Step 2: Call gauge.deposit(tokenId) - this is the ONLY correct way to stake
    // DO NOT use safeTransferFrom directly - it will not register the deposit!
    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.deposit(tokenId);
    logger.info(`[Velodrome] Stake transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Unstake an NFT position from the gauge
   */
  public async unstakePosition(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Velodrome] Unstaking position ${tokenId.toString()} from gauge ${gaugeAddress}`);

    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.withdraw(tokenId);
    logger.info(`[Velodrome] Unstake transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Claim rewards for a staked position
   */
  public async claimRewards(
    signer: Wallet,
    gaugeAddress: string,
    tokenId: BigNumber,
  ): Promise<ethers.ContractTransaction> {
    logger.info(`[Velodrome] Claiming rewards for position ${tokenId.toString()} from gauge ${gaugeAddress}`);

    const gaugeContract = new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
    const tx = await gaugeContract.getReward(tokenId);
    logger.info(`[Velodrome] Claim transaction submitted: ${tx.hash}`);

    return tx;
  }

  /**
   * Get VELO token address
   */
  public getVeloTokenAddress(): string {
    return getVeloTokenAddress(this._network);
  }

  /**
   * Get gauge contract with signer
   */
  public getGaugeWithSigner(gaugeAddress: string, signer: Wallet): Contract {
    return new Contract(gaugeAddress, CL_GAUGE_ABI, signer);
  }
}
