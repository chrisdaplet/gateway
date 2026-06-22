"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VelodromeGaugeTxResponse = exports.VelodromeClaimRewardsRequest = exports.VelodromeUnstakePositionRequest = exports.VelodromeStakePositionRequest = exports.VelodromeStakedPositionInfo = exports.VelodromeStakedPositionsRequest = exports.VelodromeGaugeInfoResponse = exports.VelodromeGaugeInfoRequest = exports.VelodromeClmmFetchPoolsRequest = exports.VelodromeClmmExecuteSwapRequest = exports.VelodromeClmmQuoteSwapRequest = exports.VelodromeClmmCollectFeesRequest = exports.VelodromeClmmClosePositionRequest = exports.VelodromeClmmOpenPositionRequest = exports.VelodromeClmmPositionInfoRequest = exports.VelodromeClmmPositionsOwnedRequest = exports.VelodromeClmmPoolInfoRequest = exports.VelodromeNetworkRequest = void 0;
const typebox_1 = require("@sinclair/typebox");
exports.VelodromeNetworkRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
});
exports.VelodromeClmmPoolInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
});
exports.VelodromeClmmPositionsOwnedRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
});
exports.VelodromeClmmPositionInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenId: typebox_1.Type.String({ description: 'NFT token ID' }),
});
exports.VelodromeClmmOpenPositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address' }),
    lowerPrice: typebox_1.Type.String({ description: 'Lower price bound' }),
    upperPrice: typebox_1.Type.String({ description: 'Upper price bound' }),
    baseTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of base (token0) to add' })),
    quoteTokenAmount: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Amount of quote (token1) to add' })),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.VelodromeClmmClosePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenId: typebox_1.Type.String({ description: 'NFT token ID to close' }),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.VelodromeClmmCollectFeesRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenId: typebox_1.Type.String({ description: 'NFT token ID' }),
});
exports.VelodromeClmmQuoteSwapRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenIn: typebox_1.Type.String({ description: 'Input token address' }),
    tokenOut: typebox_1.Type.String({ description: 'Output token address' }),
    amount: typebox_1.Type.String({ description: 'Amount to swap' }),
    tickSpacing: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Pool tick spacing', default: 100 })),
});
exports.VelodromeClmmExecuteSwapRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenIn: typebox_1.Type.String({ description: 'Input token address' }),
    tokenOut: typebox_1.Type.String({ description: 'Output token address' }),
    amount: typebox_1.Type.String({ description: 'Amount to swap' }),
    tickSpacing: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Pool tick spacing', default: 100 })),
    slippagePct: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Slippage tolerance percentage', default: 2 })),
});
exports.VelodromeClmmFetchPoolsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name' }),
    tokenA: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'First token address' })),
    tokenB: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Second token address' })),
});
exports.VelodromeGaugeInfoRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
    poolAddress: typebox_1.Type.String({ description: 'Pool contract address to get gauge for' }),
});
exports.VelodromeGaugeInfoResponse = typebox_1.Type.Object({
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge contract address' }),
    poolAddress: typebox_1.Type.String({ description: 'Associated pool address' }),
    rewardToken: typebox_1.Type.String({ description: 'Reward token address (VELO)' }),
    isAlive: typebox_1.Type.Boolean({ description: 'Whether gauge is active for emissions' }),
});
exports.VelodromeStakedPositionsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
    poolAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Optional pool address to filter by gauge' })),
    gaugeAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Optional gauge address directly' })),
});
exports.VelodromeStakedPositionInfo = typebox_1.Type.Object({
    tokenId: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge contract address' }),
    poolAddress: typebox_1.Type.String({ description: 'Associated pool address' }),
    earnedRewards: typebox_1.Type.String({ description: 'Earned VELO rewards (raw)' }),
    earnedRewardsFormatted: typebox_1.Type.Number({ description: 'Earned VELO rewards (formatted)' }),
});
exports.VelodromeStakePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID to stake' }),
    poolAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Pool address (to look up gauge)' })),
    gaugeAddress: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Gauge address directly (overrides poolAddress)' })),
});
exports.VelodromeUnstakePositionRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID to unstake' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge address the position is staked in' }),
});
exports.VelodromeClaimRewardsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.String({ description: 'Network name (optimism)' }),
    positionAddress: typebox_1.Type.String({ description: 'Position NFT token ID' }),
    gaugeAddress: typebox_1.Type.String({ description: 'Gauge address the position is staked in' }),
});
exports.VelodromeGaugeTxResponse = typebox_1.Type.Object({
    success: typebox_1.Type.Boolean({ description: 'Whether the transaction was submitted' }),
    txHash: typebox_1.Type.String({ description: 'Transaction hash' }),
    message: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Additional message' })),
});
//# sourceMappingURL=schemas.js.map