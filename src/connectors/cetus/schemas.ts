import { Type, Static } from '@sinclair/typebox';

// Base request types for Cetus CLMM
export const CetusClmmFetchPoolsRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  limit: Type.Optional(Type.Number({ description: 'Maximum number of pools to return', default: 50 })),
  tokenA: Type.Optional(Type.String({ description: 'Token A symbol or address to filter by' })),
  tokenB: Type.Optional(Type.String({ description: 'Token B symbol or address to filter by' })),
});

export type CetusClmmFetchPoolsRequest = Static<typeof CetusClmmFetchPoolsRequestSchema>;

export const CetusClmmPoolInfoRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  poolAddress: Type.String({ description: 'Cetus pool address' }),
});

export type CetusClmmPoolInfoRequest = Static<typeof CetusClmmPoolInfoRequestSchema>;

export const CetusClmmPositionsOwnedRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  poolAddress: Type.Optional(Type.String({ description: 'Optional pool address to filter' })),
});

export type CetusClmmPositionsOwnedRequest = Static<typeof CetusClmmPositionsOwnedRequestSchema>;

export const CetusClmmPositionInfoRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  positionAddress: Type.String({ description: 'Position NFT address' }),
});

export type CetusClmmPositionInfoRequest = Static<typeof CetusClmmPositionInfoRequestSchema>;

export const CetusClmmQuoteSwapRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  poolAddress: Type.String({ description: 'Cetus pool address' }),
  tokenIn: Type.String({ description: 'Input token symbol or address' }),
  tokenOut: Type.String({ description: 'Output token symbol or address' }),
  amount: Type.String({ description: 'Amount to swap' }),
  side: Type.Union([Type.Literal('BUY'), Type.Literal('SELL')], {
    description: 'Trade side: BUY or SELL',
  }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmQuoteSwapRequest = Static<typeof CetusClmmQuoteSwapRequestSchema>;

export const CetusClmmExecuteSwapRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  poolAddress: Type.String({ description: 'Cetus pool address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  tokenIn: Type.String({ description: 'Input token symbol or address' }),
  tokenOut: Type.String({ description: 'Output token symbol or address' }),
  amount: Type.String({ description: 'Amount to swap' }),
  side: Type.Union([Type.Literal('BUY'), Type.Literal('SELL')], {
    description: 'Trade side: BUY or SELL',
  }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmExecuteSwapRequest = Static<typeof CetusClmmExecuteSwapRequestSchema>;

export const CetusClmmOpenPositionRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  poolAddress: Type.String({ description: 'Cetus pool address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  lowerPrice: Type.String({ description: 'Lower price bound' }),
  upperPrice: Type.String({ description: 'Upper price bound' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base token to deposit' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote token to deposit' })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmOpenPositionRequest = Static<typeof CetusClmmOpenPositionRequestSchema>;

export const CetusClmmAddLiquidityRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  positionAddress: Type.String({ description: 'Position NFT address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  baseTokenAmount: Type.Optional(Type.String({ description: 'Amount of base token to add' })),
  quoteTokenAmount: Type.Optional(Type.String({ description: 'Amount of quote token to add' })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmAddLiquidityRequest = Static<typeof CetusClmmAddLiquidityRequestSchema>;

export const CetusClmmRemoveLiquidityRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  positionAddress: Type.String({ description: 'Position NFT address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  liquidityPct: Type.Optional(Type.Number({ description: 'Percentage of liquidity to remove (0-100)', default: 100 })),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmRemoveLiquidityRequest = Static<typeof CetusClmmRemoveLiquidityRequestSchema>;

export const CetusClmmCollectFeesRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  positionAddress: Type.String({ description: 'Position NFT address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
});

export type CetusClmmCollectFeesRequest = Static<typeof CetusClmmCollectFeesRequestSchema>;

export const CetusClmmClosePositionRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, devnet)' }),
  positionAddress: Type.String({ description: 'Position NFT address' }),
  walletAddress: Type.String({ description: 'Sui wallet address' }),
  slippagePct: Type.Optional(Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});

export type CetusClmmClosePositionRequest = Static<typeof CetusClmmClosePositionRequestSchema>;
