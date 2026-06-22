import { Token } from '@uniswap/sdk-core';
import { BigNumber, Contract, ethers, Wallet } from 'ethers';
import { Ethereum } from '../../chains/ethereum/ethereum';
import { AerodromeConfig } from './aerodrome.config';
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
export declare class Aerodrome {
    private static _instances;
    private _chain;
    private _network;
    private _nftPositionManager;
    private _factory;
    private _voter;
    private _ready;
    private constructor();
    static getInstance(network: string): Promise<Aerodrome>;
    private init;
    get chain(): Ethereum;
    get network(): string;
    get nftPositionManager(): Contract;
    get factory(): Contract;
    get voter(): Contract;
    get ready(): boolean;
    getToken(tokenAddress: string): Promise<Token>;
    getPoolInfo(poolAddress: string): Promise<AerodromePoolInfo>;
    getPoolAddress(tokenA: string, tokenB: string, tickSpacing: number): Promise<string>;
    getPositionsOwnedByWallet(walletAddress: string): Promise<AerodromePosition[]>;
    getPositionsForPool(walletAddress: string, poolAddress: string): Promise<AerodromePosition[]>;
    getPositionByTokenId(tokenId: BigNumber): Promise<AerodromePosition | null>;
    sqrtPriceX96ToPrice(sqrtPriceX96: BigNumber, token0Decimals: number, token1Decimals: number): number;
    priceToTick(price: number): number;
    tickToPrice(tick: number): number;
    getWallet(address: string): Promise<Wallet>;
    getQuoter(): Contract;
    getSwapRouter(signer: Wallet): Contract;
    getNftPositionManagerWithSigner(signer: Wallet): Contract;
    get tradingTypes(): readonly string[];
    static get config(): AerodromeConfig.RootConfig;
    getGaugeForPool(poolAddress: string): Promise<string>;
    isGaugeAlive(gaugeAddress: string): Promise<boolean>;
    getGaugeInfo(poolAddress: string): Promise<GaugeInfo | null>;
    getStakedPositions(walletAddress: string, gaugeAddress: string): Promise<StakedPosition[]>;
    getEarnedRewards(gaugeAddress: string, tokenId: BigNumber): Promise<BigNumber>;
    stakePosition(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    unstakePosition(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    claimRewards(signer: Wallet, gaugeAddress: string, tokenId: BigNumber): Promise<ethers.ContractTransaction>;
    getAeroTokenAddress(): string;
    getGaugeWithSigner(gaugeAddress: string, signer: Wallet): Contract;
}
export default Aerodrome;
