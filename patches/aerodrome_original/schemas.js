"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AerodromeClmmExecuteSwapRequest = exports.AerodromeClmmQuoteSwapRequest = exports.AerodromeClmmQuotePositionRequest = exports.AerodromeClmmCollectFeesRequest = exports.AerodromeClmmRemoveLiquidityRequest = exports.AerodromeClmmAddLiquidityRequest = exports.AerodromeClmmClosePositionRequest = exports.AerodromeClmmOpenPositionRequest = exports.AerodromeClmmPositionInfoRequest = exports.AerodromeClmmPositionsOwnedRequest = exports.AerodromeClmmGetPoolInfoRequest = exports.AerodromeNetworkRequest = void 0;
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
//# sourceMappingURL=schemas.js.map