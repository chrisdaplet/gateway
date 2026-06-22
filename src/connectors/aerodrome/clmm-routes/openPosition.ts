/**
 * Aerodrome CLMM Open Position Route
 */

import { BigNumber, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { TransactionStatus } from '../../../schemas/chain-schema';
import { OpenPositionResponse, OpenPositionResponseType } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { ERC20_ABI, getNftPositionManagerAddress } from '../aerodrome.contracts';
import { AerodromeClmmOpenPositionRequest, AerodromeClmmOpenPositionRequestType } from '../schemas';

export async function openPosition(
  network: string,
  walletAddress: string,
  lowerPrice: number,
  upperPrice: number,
  poolAddress: string,
  baseTokenAmount?: number,
  quoteTokenAmount?: number,
  slippagePct: number = 2,
  baseTokenAddress?: string,
  _quoteTokenAddress?: string,
): Promise<OpenPositionResponseType> {
  const aerodrome = await Aerodrome.getInstance(network);
  const wallet = await aerodrome.getWallet(walletAddress);
  const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);

  // Get pool info
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);

  // Get token info
  const token0 = await aerodrome.getToken(poolInfo.token0);
  const token1 = await aerodrome.getToken(poolInfo.token1);

  // Determine if base token is token0 or token1
  // If baseTokenAddress is provided, use it to determine the mapping
  // Otherwise, assume base=token0 (backward compatible)
  let baseIsToken0 = true;
  if (baseTokenAddress) {
    baseIsToken0 = poolInfo.token0.toLowerCase() === baseTokenAddress.toLowerCase();
  }

  logger.info(`OpenPosition: base=${baseTokenAddress}, token0=${poolInfo.token0}, baseIsToken0=${baseIsToken0}`);

  // Apply decimal adjustment to convert user-friendly price to raw tick price
  // Raw tick price = (token1_raw_amount / token0_raw_amount)
  // User price = (token1_human_amount / token0_human_amount)
  // Relationship: raw_price = user_price * 10^(token1.decimals) / 10^(token0.decimals)
  //                         = user_price * 10^(token1.decimals - token0.decimals)
  //                         = user_price / 10^(token0.decimals - token1.decimals)
  let rawLowerPrice = lowerPrice;
  let rawUpperPrice = upperPrice;
  const decimalDiff = token0.decimals - token1.decimals;

  if (decimalDiff < 0) {
    // token1 has more decimals (e.g., USDC(6)/cbBTC(8)) - multiply
    const adjustment = Math.pow(10, -decimalDiff);
    rawLowerPrice = lowerPrice * adjustment;
    rawUpperPrice = upperPrice * adjustment;
    logger.info(`OpenPosition: decimal adjustment applied (x${adjustment})`);
  } else if (decimalDiff > 0) {
    // token0 has more decimals (e.g., WETH(18)/USDC(6)) - divide
    const adjustment = Math.pow(10, decimalDiff);
    rawLowerPrice = lowerPrice / adjustment;
    rawUpperPrice = upperPrice / adjustment;
    logger.info(`OpenPosition: decimal adjustment applied (/${adjustment})`);
  }

  logger.info(`OpenPosition: decimals0=${token0.decimals}, decimals1=${token1.decimals}`);
  logger.info(
    `OpenPosition: userPrices=[${lowerPrice}, ${upperPrice}], rawPrices=[${rawLowerPrice}, ${rawUpperPrice}]`,
  );

  // Calculate ticks from decimal-adjusted prices
  let tickLower = aerodrome.priceToTick(rawLowerPrice);
  let tickUpper = aerodrome.priceToTick(rawUpperPrice);

  logger.info(`OpenPosition: calculated ticks=[${tickLower}, ${tickUpper}]`);

  // Round ticks to nearest tick spacing
  const tickSpacing = poolInfo.tickSpacing;
  tickLower = Math.floor(tickLower / tickSpacing) * tickSpacing;
  tickUpper = Math.ceil(tickUpper / tickSpacing) * tickSpacing;

  // Ensure tick order
  if (tickLower >= tickUpper) {
    throw httpErrors.badRequest('Lower price must be less than upper price');
  }

  // Parse token amounts - correctly map base/quote to token0/token1
  let amount0Desired = BigNumber.from(0);
  let amount1Desired = BigNumber.from(0);

  if (baseIsToken0) {
    // base = token0, quote = token1
    if (baseTokenAmount !== undefined) {
      const amount0Str = baseTokenAmount.toFixed(token0.decimals);
      amount0Desired = ethers.utils.parseUnits(amount0Str, token0.decimals);
    }
    if (quoteTokenAmount !== undefined) {
      const amount1Str = quoteTokenAmount.toFixed(token1.decimals);
      amount1Desired = ethers.utils.parseUnits(amount1Str, token1.decimals);
    }
  } else {
    // base = token1, quote = token0
    if (baseTokenAmount !== undefined) {
      const amount1Str = baseTokenAmount.toFixed(token1.decimals);
      amount1Desired = ethers.utils.parseUnits(amount1Str, token1.decimals);
    }
    if (quoteTokenAmount !== undefined) {
      const amount0Str = quoteTokenAmount.toFixed(token0.decimals);
      amount0Desired = ethers.utils.parseUnits(amount0Str, token0.decimals);
    }
  }

  logger.info(`OpenPosition amounts: amount0=${amount0Desired.toString()}, amount1=${amount1Desired.toString()}`);

  if (amount0Desired.isZero() && amount1Desired.isZero()) {
    throw httpErrors.badRequest('At least one token amount must be provided');
  }

  // Calculate minimum amounts with slippage
  const slippageMultiplier = BigNumber.from(Math.floor((100 - slippagePct) * 100)).div(10000);
  const amount0Min = amount0Desired.mul(slippageMultiplier);
  const amount1Min = amount1Desired.mul(slippageMultiplier);

  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

  // Approve tokens if needed
  const token0Contract = new ethers.Contract(poolInfo.token0, ERC20_ABI, wallet);
  const token1Contract = new ethers.Contract(poolInfo.token1, ERC20_ABI, wallet);
  const nftManagerAddress = nftManager.address;

  if (amount0Desired.gt(0)) {
    const allowance0 = await token0Contract.allowance(walletAddress, nftManagerAddress);
    if (allowance0.lt(amount0Desired)) {
      const approveTx = await token0Contract.approve(nftManagerAddress, ethers.constants.MaxUint256);
      await approveTx.wait();
    }
  }

  if (amount1Desired.gt(0)) {
    const allowance1 = await token1Contract.allowance(walletAddress, nftManagerAddress);
    if (allowance1.lt(amount1Desired)) {
      const approveTx = await token1Contract.approve(nftManagerAddress, ethers.constants.MaxUint256);
      await approveTx.wait();
    }
  }

  // Mint new position
  const mintParams = {
    token0: poolInfo.token0,
    token1: poolInfo.token1,
    tickSpacing: tickSpacing,
    tickLower: tickLower,
    tickUpper: tickUpper,
    amount0Desired: amount0Desired,
    amount1Desired: amount1Desired,
    amount0Min: amount0Min,
    amount1Min: amount1Min,
    recipient: walletAddress,
    deadline: deadline,
    sqrtPriceX96: 0, // Use current pool price
  };

  const tx = await nftManager.mint(mintParams);
  const receipt = await tx.wait();

  // Parse the minted position from events
  let tokenId = '0';
  let actualAmount0 = 0;
  let actualAmount1 = 0;

  for (const log of receipt.logs) {
    try {
      const parsed = nftManager.interface.parseLog(log);
      if (parsed.name === 'IncreaseLiquidity' || parsed.name === 'Transfer') {
        if (parsed.args.tokenId) {
          tokenId = parsed.args.tokenId.toString();
        }
        if (parsed.args.amount0) {
          actualAmount0 = parseFloat(ethers.utils.formatUnits(parsed.args.amount0, token0.decimals));
        }
        if (parsed.args.amount1) {
          actualAmount1 = parseFloat(ethers.utils.formatUnits(parsed.args.amount1, token1.decimals));
        }
      }
    } catch {
      // Skip logs that don't match
    }
  }

  // Calculate gas fee in ETH
  const gasUsed = receipt.gasUsed;
  const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
  const gasFee = parseFloat(ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));

  return {
    signature: receipt.transactionHash,
    status: TransactionStatus.CONFIRMED,
    data: {
      fee: gasFee,
      positionAddress: tokenId,
      positionRent: 0, // Not applicable for EVM chains
      baseTokenAmountAdded: actualAmount0 || parseFloat(ethers.utils.formatUnits(amount0Desired, token0.decimals)),
      quoteTokenAmountAdded: actualAmount1 || parseFloat(ethers.utils.formatUnits(amount1Desired, token1.decimals)),
    },
  };
}

export const openPositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: AerodromeClmmOpenPositionRequestType;
    Reply: Record<string, any>;
  }>(
    '/open-position',
    {
      schema: {
        description: 'Open a new Aerodrome CLMM position',
        tags: ['/connector/aerodrome'],
        body: AerodromeClmmOpenPositionRequest,
        response: {
          200: OpenPositionResponse,
        },
      },
    },
    async (request): Promise<OpenPositionResponseType> => {
      try {
        const {
          network,
          poolAddress,
          lowerPrice,
          upperPrice,
          baseTokenAmount,
          quoteTokenAmount,
          baseTokenAddress,
          quoteTokenAddress,
          slippagePct,
        } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        return await openPosition(
          network,
          walletAddress,
          parseFloat(lowerPrice),
          parseFloat(upperPrice),
          poolAddress,
          baseTokenAmount ? parseFloat(baseTokenAmount) : undefined,
          quoteTokenAmount ? parseFloat(quoteTokenAmount) : undefined,
          slippagePct,
          baseTokenAddress,
          undefined, // quoteTokenAddress not used
        );
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to open position');
      }
    },
  );
};

export default openPositionRoute;
