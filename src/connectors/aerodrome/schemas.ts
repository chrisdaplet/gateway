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
