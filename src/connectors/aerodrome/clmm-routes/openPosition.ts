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
): Promise<OpenPositionResponseType> {
  const aerodrome = await Aerodrome.getInstance(network);
  const wallet = await aerodrome.getWallet(walletAddress);
  const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);

  // Get pool info
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);

  // Get token info
  const token0 = await aerodrome.getToken(poolInfo.token0);
  const token1 = await aerodrome.getToken(poolInfo.token1);

  // Calculate ticks from prices
  let tickLower = aerodrome.priceToTick(lowerPrice);
  let tickUpper = aerodrome.priceToTick(upperPrice);

  // Round ticks to nearest tick spacing
  const tickSpacing = poolInfo.tickSpacing;
  tickLower = Math.floor(tickLower / tickSpacing) * tickSpacing;
  tickUpper = Math.ceil(tickUpper / tickSpacing) * tickSpacing;

  // Ensure tick order
  if (tickLower >= tickUpper) {
    throw httpErrors.badRequest('Lower price must be less than upper price');
  }

  // Parse token amounts
  let amount0Desired = BigNumber.from(0);
  let amount1Desired = BigNumber.from(0);

  if (baseTokenAmount !== undefined) {
    amount0Desired = ethers.utils.parseUnits(baseTokenAmount.toString(), token0.decimals);
  }
  if (quoteTokenAmount !== undefined) {
    amount1Desired = ethers.utils.parseUnits(quoteTokenAmount.toString(), token1.decimals);
  }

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
        const { network, poolAddress, lowerPrice, upperPrice, baseTokenAmount, quoteTokenAmount, slippagePct } =
          request.body;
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
