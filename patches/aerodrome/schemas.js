"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AerodromeGaugeTxResponse = exports.AerodromeClaimRewardsRequest = exports.AerodromeUnstakePositionRequest = exports.AerodromeStakePositionRequest = exports.AerodromeStakedPositionInfo = exports.AerodromeStakedPositionsRequest = exports.AerodromeGaugeInfoResponse = exports.AerodromeGaugeInfoRequest = exports.AerodromeClmmExecuteSwapRequest = exports.AerodromeClmmQuoteSwapRequest = exports.AerodromeClmmQuotePositionRequest = exports.AerodromeClmmCollectFeesRequest = exports.AerodromeClmmRemoveLiquidityRequest = exports.AerodromeClmmAddLiquidityRequest = exports.AerodromeClmmClosePositionRequest = exports.AerodromeClmmOpenPositionRequest = exports.AerodromeClmmPositionInfoRequest = exports.AerodromeClmmPositionsOwnedRequest = exports.AerodromeClmmGetPoolInfoRequest = exports.AerodromeNetworkRequest = void 0;
const typebox_1 = require("@sinclair/typebox");
exports.AerodromeNetworkRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base', { description: 'Aerodrome is only available on Base network' }),
});
exports.AerodromeClmmGetPoolInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
});
exports.AerodromeClmmPositionsOwnedRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Optional pool address to filter positions' })),
});
exports.AerodromeClmmPositionInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
});
exports.AerodromeClmmOpenPositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
    lowerPrice: typebox_1.Type.String({ description: 'Lower price bound' }),
    upperPrice: typebox_1.Type.String({ description: 'Upper price bound' }),
    baseTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of base token to provide' })),
    quoteTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of quote token to provide' })),
    baseTokenAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Base token contract address (to determine correct token0/token1 mapping)' })),
    quoteTokenAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Quote token contract address (to determine correct token0/token1 mapping)' })),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.AerodromeClmmClosePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.AerodromeClmmAddLiquidityRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    baseTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of base token to add' })),
    quoteTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of quote token to add' })),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.AerodromeClmmRemoveLiquidityRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    liquidityPct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Percentage of liquidity to remove (0-100)', default: 100 })),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.AerodromeClmmCollectFeesRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
});
exports.AerodromeClmmQuotePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
    lowerPrice: typebox_1.Type.String({ description: 'Lower price bound' }),
    upperPrice: typebox_1.Type.String({ description: 'Upper price bound' }),
    baseTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of base token' })),
    quoteTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of quote token' })),
});
exports.AerodromeClmmQuoteSwapRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
    baseToken: typebox_1.Type.String({ description: 'Base token symbol or address' }),
    quoteToken: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Quote token symbol or address' })),
    amount: typebox_1.Type.Number({ description: 'Amount to swap' }),
    side: typebox_1.Type.String({ description: 'Trade direction', enum: ['BUY', 'SELL'] }),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});
exports.AerodromeClmmExecuteSwapRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
    baseToken: typebox_1.Type.String({ description: 'Base token symbol or address' }),
    quoteToken: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Quote token symbol or address' })),
    amount: typebox_1.Type.Number({ description: 'Amount to swap' }),
    side: typebox_1.Type.String({ description: 'Trade direction', enum: ['BUY', 'SELL'] }),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 1 })),
});
exports.AerodromeGaugeInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address to get gauge for' }),
});
exports.AerodromeGaugeInfoResponse = typebox_1.Type.Object({
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge contract address' }),
    poolAddress: typebox_1.Type.String({ description: 'Associated pool address' }),
    rewardToken: typebox_1.Type.String({ description: 'Reward token address (AERO)' }),
    isAlive: typebox_1.Type.Boolean({ description: 'Whether gauge is active for emissions' }),
});
exports.AerodromeStakedPositionsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    poolAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Optional pool address to filter by gauge' })),
    gaugeAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Optional gauge address directly' })),
});
exports.AerodromeStakedPositionInfo = typebox_1.Type.Object({
    tokenId: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge contract address' }),
    poolAddress: typebox_1.Type.String({ description: 'Associated pool address' }),
    earnedRewards: typebox_1.Type.String({ description: 'Earned AERO rewards (raw)' }),
    earnedRewardsFormatted: typebox_1.Type.Number({ description: 'Earned AERO rewards (formatted)' }),
});
exports.AerodromeStakePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID to stake' }),
    poolAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Pool address (to look up gauge)' })),
    gaugeAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Gauge address directly (overrides poolAddress)' })),
});
exports.AerodromeUnstakePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID to unstake' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge address the position is staked in' }),
});
exports.AerodromeClaimRewardsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge address the position is staked in' }),
});
exports.AerodromeGaugeTxResponse = typebox_1.Type.Object({
    success: typebox_1.Type.Boolean({ description: 'Whether the transaction was submitted' }),
    txHash: typebox_1.Type.String({ description: 'Transaction hash' }),
    message: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Additional message' })),
});
//# sourceMappingURL=schemas.js.map