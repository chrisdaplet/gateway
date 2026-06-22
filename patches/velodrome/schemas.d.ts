import { Static } from '@sinclair/typebox';
export declare const VelodromeNetworkRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
}>;
export declare const VelodromeClmmPoolInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
}>;
export declare const VelodromeClmmPositionsOwnedRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
}>;
export declare const VelodromeClmmPositionInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenId: import("@sinclair/typebox").TString;
}>;
export declare const VelodromeClmmOpenPositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
    lowerPrice: import("@sinclair/typebox").TString;
    upperPrice: import("@sinclair/typebox").TString;
    baseTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    quoteTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare const VelodromeClmmClosePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenId: import("@sinclair/typebox").TString;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare const VelodromeClmmCollectFeesRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenId: import("@sinclair/typebox").TString;
}>;
export declare const VelodromeClmmQuoteSwapRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenIn: import("@sinclair/typebox").TString;
    tokenOut: import("@sinclair/typebox").TString;
    amount: import("@sinclair/typebox").TString;
    tickSpacing: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare const VelodromeClmmExecuteSwapRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenIn: import("@sinclair/typebox").TString;
    tokenOut: import("@sinclair/typebox").TString;
    amount: import("@sinclair/typebox").TString;
    tickSpacing: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export declare const VelodromeClmmFetchPoolsRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    tokenA: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    tokenB: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type VelodromeClmmPoolInfoRequestType = Static<typeof VelodromeClmmPoolInfoRequest>;
export type VelodromeClmmPositionsOwnedRequestType = Static<typeof VelodromeClmmPositionsOwnedRequest>;
export type VelodromeClmmPositionInfoRequestType = Static<typeof VelodromeClmmPositionInfoRequest>;
export type VelodromeClmmOpenPositionRequestType = Static<typeof VelodromeClmmOpenPositionRequest>;
export type VelodromeClmmClosePositionRequestType = Static<typeof VelodromeClmmClosePositionRequest>;
export type VelodromeClmmCollectFeesRequestType = Static<typeof VelodromeClmmCollectFeesRequest>;
export type VelodromeClmmQuoteSwapRequestType = Static<typeof VelodromeClmmQuoteSwapRequest>;
export type VelodromeClmmExecuteSwapRequestType = Static<typeof VelodromeClmmExecuteSwapRequest>;
export type VelodromeClmmFetchPoolsRequestType = Static<typeof VelodromeClmmFetchPoolsRequest>;
export declare const VelodromeGaugeInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
}>;
export type VelodromeGaugeInfoRequestType = Static<typeof VelodromeGaugeInfoRequest>;
export declare const VelodromeGaugeInfoResponse: import("@sinclair/typebox").TObject<{
    gaugeAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
    rewardToken: import("@sinclair/typebox").TString;
    isAlive: import("@sinclair/typebox").TBoolean;
}>;
export type VelodromeGaugeInfoResponseType = Static<typeof VelodromeGaugeInfoResponse>;
export declare const VelodromeStakedPositionsRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    gaugeAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type VelodromeStakedPositionsRequestType = Static<typeof VelodromeStakedPositionsRequest>;
export declare const VelodromeStakedPositionInfo: import("@sinclair/typebox").TObject<{
    tokenId: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
    earnedRewards: import("@sinclair/typebox").TString;
    earnedRewardsFormatted: import("@sinclair/typebox").TNumber;
}>;
export type VelodromeStakedPositionInfoType = Static<typeof VelodromeStakedPositionInfo>;
export declare const VelodromeStakePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    positionAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    gaugeAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type VelodromeStakePositionRequestType = Static<typeof VelodromeStakePositionRequest>;
export declare const VelodromeUnstakePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    positionAddress: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
}>;
export type VelodromeUnstakePositionRequestType = Static<typeof VelodromeUnstakePositionRequest>;
export declare const VelodromeClaimRewardsRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TString;
    positionAddress: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
}>;
export type VelodromeClaimRewardsRequestType = Static<typeof VelodromeClaimRewardsRequest>;
export declare const VelodromeGaugeTxResponse: import("@sinclair/typebox").TObject<{
    success: import("@sinclair/typebox").TBoolean;
    txHash: import("@sinclair/typebox").TString;
    message: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type VelodromeGaugeTxResponseType = Static<typeof VelodromeGaugeTxResponse>;
