import { Token } from '@uniswap/sdk-core';
import { BigNumber, Contract, ethers, Wallet } from 'ethers';
import { Ethereum } from '../../chains/ethereum/ethereum';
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
export declare class Velodrome {
    private static _instances;
    private _chain;
    private _network;
    private _nftPositionManager;
    private _factory;
    private _ready;
    private constructor();
    static getInstance(network: string): Promise<Velodrome>;
    private init;
    get chain(): Ethereum;
    get network(): string;
    get nftPositionManager(): Contract;
    get factory(): Contract;
    get ready(): boolean;
    getWallet(address: string): Promise<Wallet>;
    getToken(address: string): Promise<Token>;
    getPoolInfo(poolAddress: string): Promise<VelodromePoolInfo>;
    getPool(token0: string, token1: string, tickSpacing: number): Promise<string>;
    getPositionsOwned(ownerAddress: string): Promise<VelodromePosition[]>;
    getPosition(tokenId: BigNumber | number): Promise<VelodromePosition>;
    getNftPositionManagerWithSigner(wallet: Wallet): Contract;
    getSwapRouterWithSigner(wallet: Wallet): Contract;
    getQuoter(): Contract;
    priceToTick(price: number): number;
    tickToPrice(tick: number): number;
    sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, decimals0: number, decimals1: number): number;
    static disconnectAll(): void;
    getGaugeForPool(poolAddress: string): Promise<string>;
    isGaugeAlive(gaugeAddress: string): Promise<boolean>;
    getStakedPositions(gaugeAddress: string, walletAddress: string): Promise<BigNumber[]>;
    isPositionStaked(gaugeAddress: string, walletAddress: string, tokenId: BigNumber): Promise<boolean>;
    getEarnedRewards(gaugeAddress: string, tokenId: BigNumber): Promise<BigNumber>;
    getRewardToken(gaugeAddress: string): Promise<string>;
    stakePosition(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    unstakePosition(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    claimRewards(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    getVeloTokenAddress(): string;
    getGaugeWithSigner(gaugeAddress: string, signer: Wallet): Contract;
}
