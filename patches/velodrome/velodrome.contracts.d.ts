export declare const VELODROME_CONTRACTS: Record<string, {
    nftPositionManager: string;
    factory: string;
    swapRouter: string;
    quoter: string;
    voter: string;
    veloToken: string;
}>;
export declare function getNftPositionManagerAddress(network: string): string;
export declare function getFactoryAddress(network: string): string;
export declare function getSwapRouterAddress(network: string): string;
export declare function getQuoterAddress(network: string): string;
export declare function getVoterAddress(network: string): string;
export declare function getVeloTokenAddress(network: string): string;
export declare const NFT_POSITION_MANAGER_ABI: string[];
export declare const FACTORY_ABI: string[];
export declare const POOL_ABI: string[];
export declare const SWAP_ROUTER_ABI: string[];
export declare const QUOTER_ABI: string[];
export declare const ERC20_ABI: string[];
export declare const TICK_SPACINGS: {
    VERY_LOW: number;
    LOW: number;
    MEDIUM: number;
    HIGH: number;
};
export declare const VOTER_ABI: string[];
export declare const CL_GAUGE_ABI: string[];
export declare const ERC721_ABI: string[];
