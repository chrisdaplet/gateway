/**
 * Aerodrome Request/Response Schemas
 */

import { Type, Static } from '@sinclair/typebox';

// Base request with network
export const AerodromeNetworkRequest = Type.Object({
  network: Type.Literal('base', { description: 'Aerodrome is only available on Base network' }),
});
export type AerodromeNetworkRequestType = Static<typeof AerodromeNetworkRequest>;

// Pool Info Request
export const AerodromeClmmGetPoolInfoRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address' }),
});
export type AerodromeClmmGetPoolInfoRequestType = Static<typeof AerodromeClmmGetPoolInfoRequest>;

// Positions Owned Request
export const AerodromeClmmPositionsOwnedRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.Optional(Type.String({ description: 'Optional pool address to filter positions' })),
});
export type AerodromeClmmPositionsOwnedRequestType = Static<typeof AerodromeClmmPositionsOwnedRequest>;

// Position Info Request
export const AerodromeClmmPositionInfoRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
});
export type AerodromeClmmPositionInfoRequestType = Static<typeof AerodromeClmmPositionInfoRequest>;

// Open Position Request
export const AerodromeClmmOpenPositionRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address' }),
  lowerPrice: Type.String({ description: 'Lower price bound' }),
  upperPrice: Type.String({ description: 'Upper price bound' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base token to provide' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote token to provide' })),
  baseTokenAddress: Type.Optional(
    Type.String({ description: 'Base token contract address (to determine correct token0/token1 mapping)' }),
  ),
  quoteTokenAddress: Type.Optional(
    Type.String({ description: 'Quote token contract address (to determine correct token0/token1 mapping)' }),
  ),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
export type AerodromeClmmOpenPositionRequestType = Static<typeof AerodromeClmmOpenPositionRequest>;

// Close Position Request
export const AerodromeClmmClosePositionRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
export type AerodromeClmmClosePositionRequestType = Static<typeof AerodromeClmmClosePositionRequest>;

// Add Liquidity Request
export const AerodromeClmmAddLiquidityRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base token to add' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote token to add' })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
export type AerodromeClmmAddLiquidityRequestType = Static<typeof AerodromeClmmAddLiquidityRequest>;

// Remove Liquidity Request
export const AerodromeClmmRemoveLiquidityRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
  liquidityPct: Type.Optional(Type.Number({ description: 'Percentage of liquidity to remove (0-100)', default: 100 })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
export type AerodromeClmmRemoveLiquidityRequestType = Static<typeof AerodromeClmmRemoveLiquidityRequest>;

// Collect Fees Request
export const AerodromeClmmCollectFeesRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
});
export type AerodromeClmmCollectFeesRequestType = Static<typeof AerodromeClmmCollectFeesRequest>;

// Quote Position Request
export const AerodromeClmmQuotePositionRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address' }),
  lowerPrice: Type.String({ description: 'Lower price bound' }),
  upperPrice: Type.String({ description: 'Upper price bound' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base token' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote token' })),
});
export type AerodromeClmmQuotePositionRequestType = Static<typeof AerodromeClmmQuotePositionRequest>;

// Quote Swap Request
export const AerodromeClmmQuoteSwapRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address' }),
  baseToken: Type.String({ description: 'Base token symbol or address' }),
  quoteToken: Type.Optional(Type.String({ description: 'Quote token symbol or address' })),
  amount: Type.Number({ description: 'Amount to swap' }),
  side: Type.String({ description: 'Trade direction', enum: ['BUY', 'SELL'] }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});
export type AerodromeClmmQuoteSwapRequestType = Static<typeof AerodromeClmmQuoteSwapRequest>;

// Execute Swap Request
export const AerodromeClmmExecuteSwapRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address' }),
  baseToken: Type.String({ description: 'Base token symbol or address' }),
  quoteToken: Type.Optional(Type.String({ description: 'Quote token symbol or address' })),
  amount: Type.Number({ description: 'Amount to swap' }),
  side: Type.String({ description: 'Trade direction', enum: ['BUY', 'SELL'] }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});
export type AerodromeClmmExecuteSwapRequestType = Static<typeof AerodromeClmmExecuteSwapRequest>;

// ============================================
// Gauge Staking Schemas
// ============================================

// Get Gauge Info Request
export const AerodromeGaugeInfoRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.String({ description: 'Pool contract address to get gauge for' }),
});
export type AerodromeGaugeInfoRequestType = Static<typeof AerodromeGaugeInfoRequest>;

// Gauge Info Response
export const AerodromeGaugeInfoResponse = Type.Object({
  gaugeAddress: Type.String({ description: 'Gauge contract address' }),
  poolAddress: Type.String({ description: 'Associated pool address' }),
  rewardToken: Type.String({ description: 'Reward token address (AERO)' }),
  isAlive: Type.Boolean({ description: 'Whether gauge is active for emissions' }),
});
export type AerodromeGaugeInfoResponseType = Static<typeof AerodromeGaugeInfoResponse>;

// Get Staked Positions Request
export const AerodromeStakedPositionsRequest = Type.Object({
  network: Type.Literal('base'),
  poolAddress: Type.Optional(Type.String({ description: 'Optional pool address to filter by gauge' })),
  gaugeAddress: Type.Optional(Type.String({ description: 'Optional gauge address directly' })),
});
export type AerodromeStakedPositionsRequestType = Static<typeof AerodromeStakedPositionsRequest>;

// Staked Position Info
export const AerodromeStakedPositionInfo = Type.Object({
  tokenId: Type.String({ description: 'Position NFT token ID' }),
  gaugeAddress: Type.String({ description: 'Gauge contract address' }),
  poolAddress: Type.String({ description: 'Associated pool address' }),
  earnedRewards: Type.String({ description: 'Earned AERO rewards (raw)' }),
  earnedRewardsFormatted: Type.Number({ description: 'Earned AERO rewards (formatted)' }),
});
export type AerodromeStakedPositionInfoType = Static<typeof AerodromeStakedPositionInfo>;

// Stake Position Request
export const AerodromeStakePositionRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID to stake' }),
  poolAddress: Type.Optional(Type.String({ description: 'Pool address (to look up gauge)' })),
  gaugeAddress: Type.Optional(Type.String({ description: 'Gauge address directly (overrides poolAddress)' })),
});
export type AerodromeStakePositionRequestType = Static<typeof AerodromeStakePositionRequest>;

// Unstake Position Request
export const AerodromeUnstakePositionRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID to unstake' }),
  gaugeAddress: Type.String({ description: 'Gauge address the position is staked in' }),
});
export type AerodromeUnstakePositionRequestType = Static<typeof AerodromeUnstakePositionRequest>;

// Claim Rewards Request
export const AerodromeClaimRewardsRequest = Type.Object({
  network: Type.Literal('base'),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
  gaugeAddress: Type.String({ description: 'Gauge address the position is staked in' }),
});
export type AerodromeClaimRewardsRequestType = Static<typeof AerodromeClaimRewardsRequest>;

// Transaction Response
export const AerodromeGaugeTxResponse = Type.Object({
  success: Type.Boolean({ description: 'Whether the transaction was submitted' }),
  txHash: Type.String({ description: 'Transaction hash' }),
  message: Type.Optional(Type.String({ description: 'Additional message' })),
});
export type AerodromeGaugeTxResponseType = Static<typeof AerodromeGaugeTxResponse>;
