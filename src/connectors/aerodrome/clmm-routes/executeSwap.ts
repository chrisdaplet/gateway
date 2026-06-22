/**
 * Aerodrome CLMM Execute Swap Route
 */

import { BigNumber, Contract, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { Ethereum } from '../../../chains/ethereum/ethereum';
import { TransactionStatus } from '../../../schemas/chain-schema';
import { ExecuteSwapResponse, ExecuteSwapResponseType } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeConfig } from '../aerodrome.config';
import { getSwapRouterAddress, SWAP_ROUTER_ABI, ERC20_ABI } from '../aerodrome.contracts';
import { AerodromeClmmExecuteSwapRequest, AerodromeClmmExecuteSwapRequestType } from '../schemas';

import { quoteSwap } from './quoteSwap';

// Default gas limit for swap operations
const SWAP_GAS_LIMIT = 350000;

/**
 * Format token amount from raw to decimal
 */
function formatTokenAmount(rawAmount: string, decimals: number): number {
  return parseFloat(ethers.utils.formatUnits(rawAmount, decimals));
}

/**
 * Execute swap on Aerodrome CLMM
 */
export async function executeSwap(
  network: string,
  walletAddress: string,
  baseToken: string,
  quoteToken: string,
  amount: number,
  side: 'BUY' | 'SELL',
  poolAddress?: string,
  slippagePct: number = AerodromeConfig.config.slippagePct,
): Promise<ExecuteSwapResponseType> {
  if (!poolAddress) {
    throw httpErrors.badRequest('Pool address is required for Aerodrome swaps');
  }

  const aerodrome = await Aerodrome.getInstance(network);
  const ethereum = aerodrome.chain;
  const wallet = await aerodrome.getWallet(walletAddress);

  // Get pool info
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);

  // Get quote first to determine amounts
  const quote = await quoteSwap(network, poolAddress, baseToken, quoteToken, amount, side, slippagePct);

  // Get token decimals
  const tokenInContract = new Contract(quote.tokenIn, ERC20_ABI, ethereum.provider);
  const tokenOutContract = new Contract(quote.tokenOut, ERC20_ABI, ethereum.provider);

  const [tokenInDecimals, tokenInSymbol, tokenOutDecimals, tokenOutSymbol] = await Promise.all([
    tokenInContract.decimals(),
    tokenInContract.symbol(),
    tokenOutContract.decimals(),
    tokenOutContract.symbol(),
  ]);

  // Check allowance
  const routerAddress = getSwapRouterAddress(network);
  const allowance = await tokenInContract.allowance(walletAddress, routerAddress);
  // Truncate to correct decimals to avoid underflow
  const amountInStr = quote.amountIn.toFixed(tokenInDecimals);
  const amountInRaw = ethers.utils.parseUnits(amountInStr, tokenInDecimals);

  if (BigNumber.from(allowance).lt(amountInRaw)) {
    const currentFormatted = formatTokenAmount(allowance.toString(), tokenInDecimals);
    throw httpErrors.badRequest(
      `Insufficient allowance for ${tokenInSymbol}. ` +
        `Current: ${currentFormatted} ${tokenInSymbol}, Required: ${quote.amountIn} ${tokenInSymbol}. ` +
        `Please approve the Aerodrome Swap Router (${routerAddress}) to spend your tokens.`,
    );
  }

  // Get swap router contract with signer
  const swapRouter = new Contract(routerAddress, SWAP_ROUTER_ABI, wallet);

  // Build swap parameters
  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes
  // Truncate to correct decimals to avoid underflow
  const minAmountOutStr = quote.minAmountOut.toFixed(tokenOutDecimals);
  const minAmountOut = ethers.utils.parseUnits(minAmountOutStr, tokenOutDecimals);

  const swapParams = {
    tokenIn: quote.tokenIn,
    tokenOut: quote.tokenOut,
    tickSpacing: poolInfo.tickSpacing,
    recipient: walletAddress,
    deadline,
    amountIn: amountInRaw,
    amountOutMinimum: minAmountOut,
    sqrtPriceLimitX96: 0, // No price limit
  };

  logger.info(`Executing Aerodrome swap:`);
  logger.info(`  Token In: ${quote.tokenIn} (${tokenInSymbol})`);
  logger.info(`  Token Out: ${quote.tokenOut} (${tokenOutSymbol})`);
  logger.info(`  Amount In: ${quote.amountIn} ${tokenInSymbol}`);
  logger.info(`  Expected Out: ${quote.amountOut} ${tokenOutSymbol}`);
  logger.info(`  Min Out: ${quote.minAmountOut} ${tokenOutSymbol}`);
  logger.info(`  Tick Spacing: ${poolInfo.tickSpacing}`);

  try {
    // Get gas options
    const gasPrice = await ethereum.provider.getGasPrice();
    const txOptions = {
      gasLimit: SWAP_GAS_LIMIT,
      gasPrice,
    };

    // Execute the swap
    const tx = await swapRouter.exactInputSingle(swapParams, txOptions);
    logger.info(`Transaction sent: ${tx.hash}`);

    // Wait for confirmation
    const receipt = await tx.wait();

    if (receipt.status === 0) {
      logger.error(`Transaction failed on-chain. Receipt: ${JSON.stringify(receipt)}`);
      throw httpErrors.internalServerError(
        'Transaction reverted on-chain. This could be due to slippage, insufficient funds, or other blockchain issues.',
      );
    }

    logger.info(`Transaction confirmed: ${receipt.transactionHash}`);
    logger.info(`Gas used: ${receipt.gasUsed.toString()}`);

    // Parse actual amounts from events
    let actualAmountIn = quote.amountIn;
    let actualAmountOut = quote.amountOut;

    // Try to get actual amounts from transfer events
    for (const log of receipt.logs) {
      try {
        // ERC20 Transfer event topic
        if (log.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef') {
          const from = '0x' + log.topics[1].slice(26);
          const to = '0x' + log.topics[2].slice(26);
          const value = BigNumber.from(log.data);

          if (from.toLowerCase() === walletAddress.toLowerCase()) {
            // This is the input token transfer
            actualAmountIn = formatTokenAmount(value.toString(), tokenInDecimals);
          } else if (to.toLowerCase() === walletAddress.toLowerCase()) {
            // This is the output token transfer
            actualAmountOut = formatTokenAmount(value.toString(), tokenOutDecimals);
          }
        }
      } catch {
        // Skip logs that don't match
      }
    }

    // Calculate balance changes
    const baseTokenLower = baseToken.toLowerCase();
    const isBaseTokenIn =
      quote.tokenIn.toLowerCase().includes(baseTokenLower) || tokenInSymbol.toLowerCase() === baseTokenLower;

    const baseTokenBalanceChange = isBaseTokenIn ? -actualAmountIn : actualAmountOut;
    const quoteTokenBalanceChange = isBaseTokenIn ? actualAmountOut : -actualAmountIn;

    // Calculate gas fee
    const gasUsed = receipt.gasUsed;
    const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
    const gasFee = formatTokenAmount(gasUsed.mul(effectiveGasPrice).toString(), 18);

    return {
      signature: receipt.transactionHash,
      status: TransactionStatus.CONFIRMED,
      data: {
        tokenIn: quote.tokenIn,
        tokenOut: quote.tokenOut,
        amountIn: actualAmountIn,
        amountOut: actualAmountOut,
        fee: gasFee,
        baseTokenBalanceChange,
        quoteTokenBalanceChange,
      },
    };
  } catch (error) {
    logger.error(`Swap execution error: ${error.message}`);

    if (error.statusCode) {
      throw error;
    }

    if (error.message && error.message.includes('insufficient funds')) {
      throw httpErrors.badRequest(
        'Insufficient funds for transaction. Please ensure you have enough ETH to cover gas costs.',
      );
    }

    throw httpErrors.internalServerError(`Failed to execute swap: ${error.message}`);
  }
}

export const executeSwapRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: AerodromeClmmExecuteSwapRequestType;
    Reply: ExecuteSwapResponseType;
  }>(
    '/execute-swap',
    {
      schema: {
        description: 'Execute a swap on Aerodrome CLMM',
        tags: ['/connector/aerodrome'],
        body: AerodromeClmmExecuteSwapRequest,
        response: {
          200: ExecuteSwapResponse,
        },
      },
    },
    async (request): Promise<ExecuteSwapResponseType> => {
      try {
        const { network, poolAddress, baseToken, quoteToken, amount, side, slippagePct } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        return await executeSwap(
          network,
          walletAddress,
          baseToken,
          quoteToken || '',
          amount,
          side as 'BUY' | 'SELL',
          poolAddress,
          slippagePct,
        );
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to execute swap');
      }
    },
  );
};

export default executeSwapRoute;
