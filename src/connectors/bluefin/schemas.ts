import { Type, Static } from '@sinclair/typebox';

// Base request schemas
export const BluefinNetworkSchema = Type.Object({
  network: Type.String({ description: 'Sui network (mainnet, testnet, devnet)' }),
});

export const BluefinWalletSchema = Type.Object({
  network: Type.String({ description: 'Sui network' }),
  walletAddress: Type.String({ description: 'Wallet address' }),
});

// Market schemas
export const BluefinMarketInfoSchema = Type.Object({
  symbol: Type.String(),
  baseAsset: Type.String(),
  quoteAsset: Type.String(),
  pricePrecision: Type.Number(),
  quantityPrecision: Type.Number(),
  minOrderSize: Type.String(),
  tickSize: Type.String(),
  maxLeverage: Type.Number(),
});

export const BluefinMarketsResponseSchema = Type.Object({
  markets: Type.Array(BluefinMarketInfoSchema),
});

// Position schemas
export const BluefinPositionInfoSchema = Type.Object({
  symbol: Type.String(),
  side: Type.Union([Type.Literal('LONG'), Type.Literal('SHORT'), Type.Literal('NONE')]),
  quantity: Type.String(),
  entryPrice: Type.String(),
  markPrice: Type.String(),
  liquidationPrice: Type.String(),
  margin: Type.String(),
  leverage: Type.String(),
  unrealizedPnl: Type.String(),
  unrealizedPnlPercent: Type.String(),
});

export const BluefinPositionsRequestSchema = Type.Intersect([
  BluefinWalletSchema,
  Type.Object({
    symbol: Type.Optional(Type.String({ description: 'Market symbol (e.g., BTC-PERP)' })),
  }),
]);

export const BluefinPositionsResponseSchema = Type.Object({
  positions: Type.Array(BluefinPositionInfoSchema),
});

// Order schemas
export const BluefinOrderInfoSchema = Type.Object({
  id: Type.String(),
  symbol: Type.String(),
  side: Type.Union([Type.Literal('BUY'), Type.Literal('SELL')]),
  orderType: Type.String(),
  price: Type.String(),
  quantity: Type.String(),
  filledQuantity: Type.String(),
  status: Type.String(),
  createdAt: Type.Number(),
  leverage: Type.String(),
  reduceOnly: Type.Boolean(),
});

export const BluefinOrdersRequestSchema = Type.Intersect([
  BluefinWalletSchema,
  Type.Object({
    symbol: Type.Optional(Type.String()),
  }),
]);

export const BluefinOrdersResponseSchema = Type.Object({
  orders: Type.Array(BluefinOrderInfoSchema),
});

// Place order schemas
export const BluefinPlaceOrderRequestSchema = Type.Object({
  network: Type.String({ description: 'Sui network' }),
  walletAddress: Type.String({ description: 'Wallet address' }),
  symbol: Type.String({ description: 'Market symbol (e.g., BTC-PERP)' }),
  side: Type.Union([Type.Literal('BUY'), Type.Literal('SELL')]),
  orderType: Type.Union([Type.Literal('MARKET'), Type.Literal('LIMIT')]),
  quantity: Type.Number({ description: 'Order quantity in base asset' }),
  price: Type.Optional(Type.Number({ description: 'Limit price (required for LIMIT orders)' })),
  leverage: Type.Optional(Type.Number({ description: 'Position leverage (default: 5)' })),
  reduceOnly: Type.Optional(Type.Boolean({ description: 'Reduce-only order' })),
  timeInForce: Type.Optional(Type.Union([Type.Literal('GTC'), Type.Literal('IOC'), Type.Literal('FOK')])),
});

export const BluefinPlaceOrderResponseSchema = Type.Object({
  orderId: Type.String(),
  symbol: Type.String(),
  side: Type.String(),
  orderType: Type.String(),
  price: Type.String(),
  quantity: Type.String(),
  status: Type.String(),
  createdAt: Type.Number(),
});

// Cancel order schemas
export const BluefinCancelOrderRequestSchema = Type.Object({
  network: Type.String(),
  walletAddress: Type.String(),
  symbol: Type.String(),
  orderHash: Type.String({ description: 'Order hash to cancel' }),
});

export const BluefinCancelOrderResponseSchema = Type.Object({
  success: Type.Boolean(),
  message: Type.String(),
});

export const BluefinCancelAllOrdersRequestSchema = Type.Object({
  network: Type.String(),
  walletAddress: Type.String(),
  symbol: Type.Optional(Type.String()),
});

export const BluefinCancelAllOrdersResponseSchema = Type.Object({
  success: Type.Boolean(),
  cancelledCount: Type.Number(),
});

// Account balance schemas
export const BluefinAccountBalanceRequestSchema = BluefinWalletSchema;

export const BluefinAccountBalanceResponseSchema = Type.Object({
  availableBalance: Type.String(),
  totalBalance: Type.String(),
  marginUsed: Type.String(),
});

// Leverage schemas
export const BluefinAdjustLeverageRequestSchema = Type.Object({
  network: Type.String(),
  walletAddress: Type.String(),
  symbol: Type.String(),
  leverage: Type.Number({ description: 'New leverage value' }),
});

export const BluefinAdjustLeverageResponseSchema = Type.Object({
  success: Type.Boolean(),
});

// Funding rate schemas
export const BluefinFundingRateRequestSchema = Type.Object({
  network: Type.String(),
  symbol: Type.String(),
});

export const BluefinFundingRateResponseSchema = Type.Object({
  symbol: Type.String(),
  fundingRate: Type.String(),
  nextFundingTime: Type.Number(),
});

// Type exports
export type BluefinMarketsResponse = Static<typeof BluefinMarketsResponseSchema>;
export type BluefinPositionsRequest = Static<typeof BluefinPositionsRequestSchema>;
export type BluefinPositionsResponse = Static<typeof BluefinPositionsResponseSchema>;
export type BluefinOrdersRequest = Static<typeof BluefinOrdersRequestSchema>;
export type BluefinOrdersResponse = Static<typeof BluefinOrdersResponseSchema>;
export type BluefinPlaceOrderRequest = Static<typeof BluefinPlaceOrderRequestSchema>;
export type BluefinPlaceOrderResponse = Static<typeof BluefinPlaceOrderResponseSchema>;
export type BluefinCancelOrderRequest = Static<typeof BluefinCancelOrderRequestSchema>;
export type BluefinCancelOrderResponse = Static<typeof BluefinCancelOrderResponseSchema>;
export type BluefinCancelAllOrdersRequest = Static<typeof BluefinCancelAllOrdersRequestSchema>;
export type BluefinCancelAllOrdersResponse = Static<typeof BluefinCancelAllOrdersResponseSchema>;
export type BluefinAccountBalanceRequest = Static<typeof BluefinAccountBalanceRequestSchema>;
export type BluefinAccountBalanceResponse = Static<typeof BluefinAccountBalanceResponseSchema>;
export type BluefinAdjustLeverageRequest = Static<typeof BluefinAdjustLeverageRequestSchema>;
export type BluefinAdjustLeverageResponse = Static<typeof BluefinAdjustLeverageResponseSchema>;
export type BluefinFundingRateRequest = Static<typeof BluefinFundingRateRequestSchema>;
export type BluefinFundingRateResponse = Static<typeof BluefinFundingRateResponseSchema>;
