"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quoteSwapRoute = void 0;
exports.quoteSwap = quoteSwap;
const ethers_1 = require("ethers");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_config_1 = require("../aerodrome.config");
const aerodrome_contracts_1 = require("../aerodrome.contracts");
const schemas_1 = require("../schemas");
function formatTokenAmount(rawAmount, decimals) {
    return parseFloat(ethers_1.ethers.utils.formatUnits(rawAmount, decimals));
}
async function quoteSwap(network, poolAddress, baseToken, _quoteToken, amount, side, slippagePct = aerodrome_config_1.AerodromeConfig.config.slippagePct) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const ethereum = aerodrome.chain;
    const poolInfo = await aerodrome.getPoolInfo(poolAddress);
    const token0Contract = new ethers_1.Contract(poolInfo.token0, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
    const token1Contract = new ethers_1.Contract(poolInfo.token1, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
    const [token0Decimals, token0Symbol, token1Decimals, token1Symbol] = await Promise.all([
        token0Contract.decimals(),
        token0Contract.symbol(),
        token1Contract.decimals(),
        token1Contract.symbol(),
    ]);
    const baseTokenLower = baseToken.toLowerCase();
    const isBaseToken0 = poolInfo.token0.toLowerCase() === baseTokenLower || token0Symbol.toLowerCase() === baseTokenLower;
    let tokenIn;
    let tokenOut;
    let tokenInDecimals;
    let tokenOutDecimals;
    if (side === 'SELL') {
        if (isBaseToken0) {
            tokenIn = poolInfo.token0;
            tokenOut = poolInfo.token1;
            tokenInDecimals = token0Decimals;
            tokenOutDecimals = token1Decimals;
        }
        else {
            tokenIn = poolInfo.token1;
            tokenOut = poolInfo.token0;
            tokenInDecimals = token1Decimals;
            tokenOutDecimals = token0Decimals;
        }
    }
    else {
        if (isBaseToken0) {
            tokenIn = poolInfo.token1;
            tokenOut = poolInfo.token0;
            tokenInDecimals = token1Decimals;
            tokenOutDecimals = token0Decimals;
        }
        else {
            tokenIn = poolInfo.token0;
            tokenOut = poolInfo.token1;
            tokenInDecimals = token0Decimals;
            tokenOutDecimals = token1Decimals;
        }
    }
    const quoterAddress = (0, aerodrome_contracts_1.getQuoterAddress)(network);
    const quoter = new ethers_1.Contract(quoterAddress, aerodrome_contracts_1.QUOTER_ABI, ethereum.provider);
    const amountRaw = ethers_1.ethers.utils.parseUnits(amount.toString(), side === 'SELL' ? tokenInDecimals : tokenOutDecimals);
    let amountIn;
    let amountOut;
    if (side === 'SELL') {
        const quoteParams = {
            tokenIn,
            tokenOut,
            amountIn: amountRaw,
            tickSpacing: poolInfo.tickSpacing,
            sqrtPriceLimitX96: 0,
        };
        try {
            const result = await quoter.callStatic.quoteExactInputSingle(quoteParams);
            amountIn = amountRaw;
            amountOut = result.amountOut;
        }
        catch (error) {
            logger_1.logger.error(`Quoter error: ${error.message}`);
            throw error_handler_1.httpErrors.internalServerError(`Failed to get quote: ${error.message}`);
        }
    }
    else {
        const currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0Decimals, token1Decimals);
        let estimatedInput;
        if (isBaseToken0) {
            estimatedInput = amount * currentPrice * (1 + slippagePct / 100);
        }
        else {
            estimatedInput = (amount / currentPrice) * (1 + slippagePct / 100);
        }
        const estimatedInputStr = estimatedInput.toFixed(tokenInDecimals);
        const estimatedInputRaw = ethers_1.ethers.utils.parseUnits(estimatedInputStr, tokenInDecimals);
        const quoteParams = {
            tokenIn,
            tokenOut,
            amountIn: estimatedInputRaw,
            tickSpacing: poolInfo.tickSpacing,
            sqrtPriceLimitX96: 0,
        };
        try {
            const result = await quoter.callStatic.quoteExactInputSingle(quoteParams);
            amountIn = estimatedInputRaw;
            amountOut = result.amountOut;
        }
        catch (error) {
            logger_1.logger.error(`Quoter error: ${error.message}`);
            throw error_handler_1.httpErrors.internalServerError(`Failed to get quote: ${error.message}`);
        }
    }
    const amountInFormatted = formatTokenAmount(amountIn.toString(), tokenInDecimals);
    const amountOutFormatted = formatTokenAmount(amountOut.toString(), tokenOutDecimals);
    const price = amountOutFormatted / amountInFormatted;
    const slippageMultiplier = 1 - slippagePct / 100;
    const minAmountOut = amountOutFormatted * slippageMultiplier;
    const maxAmountIn = amountInFormatted * (1 + slippagePct / 100);
    const currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0Decimals, token1Decimals);
    const executionPrice = isBaseToken0 ? price : 1 / price;
    const priceImpactPct = Math.abs(((executionPrice - currentPrice) / currentPrice) * 100);
    return {
        poolAddress,
        tokenIn,
        tokenOut,
        amountIn: amountInFormatted,
        amountOut: amountOutFormatted,
        price,
        slippagePct,
        minAmountOut,
        maxAmountIn,
        priceImpactPct,
    };
}
const quoteSwapRoute = async (fastify) => {
    fastify.get('/quote-swap', {
        schema: {
            description: 'Get swap quote for Aerodrome CLMM',
            tags: ['/connector/aerodrome'],
            querystring: schemas_1.AerodromeClmmQuoteSwapRequest,
            response: {
                200: clmm_schema_1.QuoteSwapResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress, baseToken, quoteToken, amount, side, slippagePct } = request.query;
            if (!poolAddress) {
                throw error_handler_1.httpErrors.badRequest('Pool address is required for Aerodrome swaps');
            }
            return await quoteSwap(network, poolAddress, baseToken, quoteToken || '', amount, side, slippagePct);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to get swap quote');
        }
    });
};
exports.quoteSwapRoute = quoteSwapRoute;
exports.default = exports.quoteSwapRoute;
//# sourceMappingURL=quoteSwap.js.map