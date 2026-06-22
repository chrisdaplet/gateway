/**
 * Aerodrome CLMM Quote Swap Route
 */

import { BigNumber, Contract, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { Ethereum } from '../../../chains/ethereum/ethereum';
import { QuoteSwapResponse, QuoteSwapResponseType } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeConfig } from '../aerodrome.config';
import { getQuoterAddress, QUOTER_ABI, ERC20_ABI } from '../aerodrome.contracts';
import { AerodromeClmmQuoteSwapRequest, AerodromeClmmQuoteSwapRequestType } from '../schemas';

/**
 * Format token amount from raw to decimal
 */
function formatTokenAmount(rawAmount: string, decimals: number): number {
  return parseFloat(ethers.utils.formatUnits(rawAmount, decimals));
}

/**
 * Get swap quote from Aerodrome CLMM
 */
export async function quoteSwap(
  network: string,
  poolAddress: string,
  baseToken: string,
  _quoteToken: string,
  amount: number,
  side: 'BUY' | 'SELL',
  slippagePct: number = AerodromeConfig.config.slippagePct,
): Promise<QuoteSwapResponseType> {
  const aerodrome = await Aerodrome.getInstance(network);
  const ethereum = aerodrome.chain;

  // Get pool info to determine tick spacing and token order
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);

  // Get token contracts for decimals
  const token0Contract = new Contract(poolInfo.token0, ERC20_ABI, ethereum.provider);
  const token1Contract = new Contract(poolInfo.token1, ERC20_ABI, ethereum.provider);

  const [token0Decimals, token0Symbol, token1Decimals, token1Symbol] = await Promise.all([
    token0Contract.decimals(),
    token0Contract.symbol(),
    token1Contract.decimals(),
    token1Contract.symbol(),
  ]);

  // Determine input and output tokens based on side and base/quote
  // baseToken is what we're trading (selling in SELL, buying in BUY)
  const baseTokenLower = baseToken.toLowerCase();
  const isBaseToken0 =
    poolInfo.token0.toLowerCase() === baseTokenLower || token0Symbol.toLowerCase() === baseTokenLower;

  let tokenIn: string;
  let tokenOut: string;
  let tokenInDecimals: number;
  let tokenOutDecimals: number;

  if (side === 'SELL') {
    // SELL: selling base token for quote token
    if (isBaseToken0) {
      tokenIn = poolInfo.token0;
      tokenOut = poolInfo.token1;
      tokenInDecimals = token0Decimals;
      tokenOutDecimals = token1Decimals;
    } else {
      tokenIn = poolInfo.token1;
      tokenOut = poolInfo.token0;
      tokenInDecimals = token1Decimals;
      tokenOutDecimals = token0Decimals;
    }
  } else {
    // BUY: buying base token with quote token
    if (isBaseToken0) {
      tokenIn = poolInfo.token1;
      tokenOut = poolInfo.token0;
      tokenInDecimals = token1Decimals;
      tokenOutDecimals = token0Decimals;
    } else {
      tokenIn = poolInfo.token0;
      tokenOut = poolInfo.token1;
      tokenInDecimals = token0Decimals;
      tokenOutDecimals = token1Decimals;
    }
  }

  // Get quoter contract
  const quoterAddress = getQuoterAddress(network);
  const quoter = new Contract(quoterAddress, QUOTER_ABI, ethereum.provider);

  // Parse amount to raw format
  const amountRaw = ethers.utils.parseUnits(amount.toString(), side === 'SELL' ? tokenInDecimals : tokenOutDecimals);

  let amountIn: BigNumber;
  let amountOut: BigNumber;

  if (side === 'SELL') {
    // For SELL, we know the exact input amount
    const quoteParams = {
      tokenIn,
      tokenOut,
      amountIn: amountRaw,
      tickSpacing: poolInfo.tickSpacing,
      sqrtPriceLimitX96: 0, // No price limit
    };

    try {
      const result = await quoter.callStatic.quoteExactInputSingle(quoteParams);
      amountIn = amountRaw;
      amountOut = result.amountOut;
    } catch (error) {
      logger.error(`Quoter error: ${error.message}`);
      throw httpErrors.internalServerError(`Failed to get quote: ${error.message}`);
    }
  } else {
    // For BUY, we need to estimate the input amount
    // Aerodrome quoter only supports exactInput, so we'll need to simulate
    // We'll use the current price to estimate and add slippage
    const currentPrice = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0Decimals, token1Decimals);

    // Estimate input amount based on current price
    let estimatedInput: number;
    if (isBaseToken0) {
      // base is token0, quote is token1
      // BUY base: need quote tokens to buy base
      estimatedInput = amount * currentPrice * (1 + slippagePct / 100);
    } else {
      // base is token1, quote is token0
      // BUY base: need quote tokens (token0) to buy base (token1)
      estimatedInput = (amount / currentPrice) * (1 + slippagePct / 100);
    }

    // Truncate to the correct number of decimals to avoid underflow errors
    const estimatedInputStr = estimatedInput.toFixed(tokenInDecimals);
    const estimatedInputRaw = ethers.utils.parseUnits(estimatedInputStr, tokenInDecimals);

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
    } catch (error) {
      logger.error(`Quoter error: ${error.message}`);
      throw httpErrors.internalServerError(`Failed to get quote: ${error.message}`);
    }
  }

  // Format amounts
  const amountInFormatted = formatTokenAmount(amountIn.toString(), tokenInDecimals);
  const amountOutFormatted = formatTokenAmount(amountOut.toString(), tokenOutDecimals);

  // Calculate price
  const price = amountOutFormatted / amountInFormatted;

  // Calculate slippage-adjusted amounts
  const slippageMultiplier = 1 - slippagePct / 100;
  const minAmountOut = amountOutFormatted * slippageMultiplier;
  const maxAmountIn = amountInFormatted * (1 + slippagePct / 100);

  // Calculate price impact (simplified)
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

export const quoteSwapRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: AerodromeClmmQuoteSwapRequestType;
    Reply: QuoteSwapResponseType;
  }>(
    '/quote-swap',
    {
      schema: {
        description: 'Get swap quote for Aerodrome CLMM',
        tags: ['/connector/aerodrome'],
        querystring: AerodromeClmmQuoteSwapRequest,
        response: {
          200: QuoteSwapResponse,
        },
      },
    },
    async (request): Promise<QuoteSwapResponseType> => {
      try {
        const { network, poolAddress, baseToken, quoteToken, amount, side, slippagePct } = request.query;

        if (!poolAddress) {
          throw httpErrors.badRequest('Pool address is required for Aerodrome swaps');
        }

        return await quoteSwap(
          network,
          poolAddress,
          baseToken,
          quoteToken || '',
          amount,
          side as 'BUY' | 'SELL',
          slippagePct,
        );
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to get swap quote');
      }
    },
  );
};

export default quoteSwapRoute;
