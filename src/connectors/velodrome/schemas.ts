/**
 * Velodrome CLMM Schemas
 */

import { Static, Type } from '@sinclair/typebox';

// Base request with network (Optimism)
export const VelodromeNetworkRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
});

// Pool info request
export const VelodromeClmmPoolInfoRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  poolAddress: Type.String({ description: 'Pool contract address' }),
});

// Positions owned request
export const VelodromeClmmPositionsOwnedRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
});

// Position info request (by tokenId)
export const VelodromeClmmPositionInfoRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenId: Type.String({ description: 'NFT token ID' }),
});

// Open position request
export const VelodromeClmmOpenPositionRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  poolAddress: Type.String({ description: 'Pool contract address' }),
  lowerPrice: Type.String({ description: 'Lower price bound' }),
  upperPrice: Type.String({ description: 'Upper price bound' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base (token0) to add' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote (token1) to add' })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});

// Close position request
export const VelodromeClmmClosePositionRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenId: Type.String({ description: 'NFT token ID to close' }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});

// Collect fees request
export const VelodromeClmmCollectFeesRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenId: Type.String({ description: 'NFT token ID' }),
});

// Quote swap request
export const VelodromeClmmQuoteSwapRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenIn: Type.String({ description: 'Input token address' }),
  tokenOut: Type.String({ description: 'Output token address' }),
  amount: Type.String({ description: 'Amount to swap' }),
  tickSpacing: Type.Optional(Type.Number({ description: 'Pool tick spacing', default: 100 })),
});

// Execute swap request
export const VelodromeClmmExecuteSwapRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenIn: Type.String({ description: 'Input token address' }),
  tokenOut: Type.String({ description: 'Output token address' }),
  amount: Type.String({ description: 'Amount to swap' }),
  tickSpacing: Type.Optional(Type.Number({ description: 'Pool tick spacing', default: 100 })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});

// Fetch pools request
export const VelodromeClmmFetchPoolsRequest = Type.Object({
  network: Type.String({ description: 'Network name' }),
  tokenA: Type.Optional(Type.String({ description: 'First token address' })),
  tokenB: Type.Optional(Type.String({ description: 'Second token address' })),
});

// Type exports - CLMM
export type VelodromeClmmPoolInfoRequestType = Static<typeof VelodromeClmmPoolInfoRequest>;
export type VelodromeClmmPositionsOwnedRequestType = Static<typeof VelodromeClmmPositionsOwnedRequest>;
export type VelodromeClmmPositionInfoRequestType = Static<typeof VelodromeClmmPositionInfoRequest>;
export type VelodromeClmmOpenPositionRequestType = Static<typeof VelodromeClmmOpenPositionRequest>;
export type VelodromeClmmClosePositionRequestType = Static<typeof VelodromeClmmClosePositionRequest>;
export type VelodromeClmmCollectFeesRequestType = Static<typeof VelodromeClmmCollectFeesRequest>;
export type VelodromeClmmQuoteSwapRequestType = Static<typeof VelodromeClmmQuoteSwapRequest>;
export type VelodromeClmmExecuteSwapRequestType = Static<typeof VelodromeClmmExecuteSwapRequest>;
export type VelodromeClmmFetchPoolsRequestType = Static<typeof VelodromeClmmFetchPoolsRequest>;

// ============================================
// Gauge Staking Schemas
// ============================================

// Get Gauge Info Request
export const VelodromeGaugeInfoRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
  poolAddress: Type.String({ description: 'Pool contract address to get gauge for' }),
});
export type VelodromeGaugeInfoRequestType = Static<typeof VelodromeGaugeInfoRequest>;

// Gauge Info Response
export const VelodromeGaugeInfoResponse = Type.Object({
  gaugeAddress: Type.String({ description: 'Gauge contract address' }),
  poolAddress: Type.String({ description: 'Associated pool address' }),
  rewardToken: Type.String({ description: 'Reward token address (VELO)' }),
  isAlive: Type.Boolean({ description: 'Whether gauge is active for emissions' }),
});
export type VelodromeGaugeInfoResponseType = Static<typeof VelodromeGaugeInfoResponse>;

// Get Staked Positions Request
export const VelodromeStakedPositionsRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
  poolAddress: Type.Optional(Type.String({ description: 'Optional pool address to filter by gauge' })),
  gaugeAddress: Type.Optional(Type.String({ description: 'Optional gauge address directly' })),
});
export type VelodromeStakedPositionsRequestType = Static<typeof VelodromeStakedPositionsRequest>;

// Staked Position Info
export const VelodromeStakedPositionInfo = Type.Object({
  tokenId: Type.String({ description: 'Position NFT token ID' }),
  gaugeAddress: Type.String({ description: 'Gauge contract address' }),
  poolAddress: Type.String({ description: 'Associated pool address' }),
  earnedRewards: Type.String({ description: 'Earned VELO rewards (raw)' }),
  earnedRewardsFormatted: Type.Number({ description: 'Earned VELO rewards (formatted)' }),
});
export type VelodromeStakedPositionInfoType = Static<typeof VelodromeStakedPositionInfo>;

// Stake Position Request
export const VelodromeStakePositionRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
  positionAddress: Type.String({ description: 'Position NFT token ID to stake' }),
  poolAddress: Type.Optional(Type.String({ description: 'Pool address (to look up gauge)' })),
  gaugeAddress: Type.Optional(Type.String({ description: 'Gauge address directly (overrides poolAddress)' })),
});
export type VelodromeStakePositionRequestType = Static<typeof VelodromeStakePositionRequest>;

// Unstake Position Request
export const VelodromeUnstakePositionRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
  positionAddress: Type.String({ description: 'Position NFT token ID to unstake' }),
  gaugeAddress: Type.String({ description: 'Gauge address the position is staked in' }),
});
export type VelodromeUnstakePositionRequestType = Static<typeof VelodromeUnstakePositionRequest>;

// Claim Rewards Request
export const VelodromeClaimRewardsRequest = Type.Object({
  network: Type.String({ description: 'Network name (optimism)' }),
  positionAddress: Type.String({ description: 'Position NFT token ID' }),
  gaugeAddress: Type.String({ description: 'Gauge address the position is staked in' }),
});
export type VelodromeClaimRewardsRequestType = Static<typeof VelodromeClaimRewardsRequest>;

// Transaction Response
export const VelodromeGaugeTxResponse = Type.Object({
  success: Type.Boolean({ description: 'Whether the transaction was submitted' }),
  txHash: Type.String({ description: 'Transaction hash' }),
  message: Type.Optional(Type.String({ description: 'Additional message' })),
});
export type VelodromeGaugeTxResponseType = Static<typeof VelodromeGaugeTxResponse>;
