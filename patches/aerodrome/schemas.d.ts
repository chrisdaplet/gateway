import { Static } from '@sinclair/typebox';
export declare const AerodromeNetworkRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
}>;
export type AerodromeNetworkRequestType = Static<typeof AerodromeNetworkRequest>;
export declare const AerodromeClmmGetPoolInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeClmmGetPoolInfoRequestType = Static<typeof AerodromeClmmGetPoolInfoRequest>;
export declare const AerodromeClmmPositionsOwnedRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type AerodromeClmmPositionsOwnedRequestType = Static<typeof AerodromeClmmPositionsOwnedRequest>;
export declare const AerodromeClmmPositionInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeClmmPositionInfoRequestType = Static<typeof AerodromeClmmPositionInfoRequest>;
export declare const AerodromeClmmOpenPositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
    lowerPrice: import("@sinclair/typebox").TString;
    upperPrice: import("@sinclair/typebox").TString;
    baseTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    quoteTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    baseTokenAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    quoteTokenAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmOpenPositionRequestType = Static<typeof AerodromeClmmOpenPositionRequest>;
export declare const AerodromeClmmClosePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmClosePositionRequestType = Static<typeof AerodromeClmmClosePositionRequest>;
export declare const AerodromeClmmAddLiquidityRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    baseTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    quoteTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmAddLiquidityRequestType = Static<typeof AerodromeClmmAddLiquidityRequest>;
export declare const AerodromeClmmRemoveLiquidityRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    liquidityPct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmRemoveLiquidityRequestType = Static<typeof AerodromeClmmRemoveLiquidityRequest>;
export declare const AerodromeClmmCollectFeesRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeClmmCollectFeesRequestType = Static<typeof AerodromeClmmCollectFeesRequest>;
export declare const AerodromeClmmQuotePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
    lowerPrice: import("@sinclair/typebox").TString;
    upperPrice: import("@sinclair/typebox").TString;
    baseTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    quoteTokenAmount: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type AerodromeClmmQuotePositionRequestType = Static<typeof AerodromeClmmQuotePositionRequest>;
export declare const AerodromeClmmQuoteSwapRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
    baseToken: import("@sinclair/typebox").TString;
    quoteToken: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    amount: import("@sinclair/typebox").TNumber;
    side: import("@sinclair/typebox").TString;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmQuoteSwapRequestType = Static<typeof AerodromeClmmQuoteSwapRequest>;
export declare const AerodromeClmmExecuteSwapRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
    baseToken: import("@sinclair/typebox").TString;
    quoteToken: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    amount: import("@sinclair/typebox").TNumber;
    side: import("@sinclair/typebox").TString;
    slippagePct: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TNumber>;
}>;
export type AerodromeClmmExecuteSwapRequestType = Static<typeof AerodromeClmmExecuteSwapRequest>;
export declare const AerodromeGaugeInfoRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeGaugeInfoRequestType = Static<typeof AerodromeGaugeInfoRequest>;
export declare const AerodromeGaugeInfoResponse: import("@sinclair/typebox").TObject<{
    gaugeAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
    rewardToken: import("@sinclair/typebox").TString;
    isAlive: import("@sinclair/typebox").TBoolean;
}>;
export type AerodromeGaugeInfoResponseType = Static<typeof AerodromeGaugeInfoResponse>;
export declare const AerodromeStakedPositionsRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    poolAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    gaugeAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type AerodromeStakedPositionsRequestType = Static<typeof AerodromeStakedPositionsRequest>;
export declare const AerodromeStakedPositionInfo: import("@sinclair/typebox").TObject<{
    tokenId: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TString;
    earnedRewards: import("@sinclair/typebox").TString;
    earnedRewardsFormatted: import("@sinclair/typebox").TNumber;
}>;
export type AerodromeStakedPositionInfoType = Static<typeof AerodromeStakedPositionInfo>;
export declare const AerodromeStakePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    poolAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
    gaugeAddress: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type AerodromeStakePositionRequestType = Static<typeof AerodromeStakePositionRequest>;
export declare const AerodromeUnstakePositionRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeUnstakePositionRequestType = Static<typeof AerodromeUnstakePositionRequest>;
export declare const AerodromeClaimRewardsRequest: import("@sinclair/typebox").TObject<{
    network: import("@sinclair/typebox").TLiteral<"base">;
    positionAddress: import("@sinclair/typebox").TString;
    gaugeAddress: import("@sinclair/typebox").TString;
}>;
export type AerodromeClaimRewardsRequestType = Static<typeof AerodromeClaimRewardsRequest>;
export declare const AerodromeGaugeTxResponse: import("@sinclair/typebox").TObject<{
    success: import("@sinclair/typebox").TBoolean;
    txHash: import("@sinclair/typebox").TString;
    message: import("@sinclair/typebox").TOptional<import("@sinclair/typebox").TString>;
}>;
export type AerodromeGaugeTxResponseType = Static<typeof AerodromeGaugeTxResponse>;
