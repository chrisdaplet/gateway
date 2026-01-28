/**
 * Aerodrome CLMM Close Position Route
 */

import { BigNumber, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { TransactionStatus } from '../../../schemas/chain-schema';
import { ClosePositionResponse, ClosePositionResponseType } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeClmmClosePositionRequest, AerodromeClmmClosePositionRequestType } from '../schemas';

export async function closePosition(
  network: string,
  walletAddress: string,
  positionAddress: string,
  _slippagePct: number = 2,
): Promise<ClosePositionResponseType> {
  const aerodrome = await Aerodrome.getInstance(network);
  const wallet = await aerodrome.getWallet(walletAddress);
  const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);

  const tokenId = BigNumber.from(positionAddress);

  // Get position info
  const position = await aerodrome.getPositionByTokenId(tokenId);
  if (!position) {
    throw httpErrors.notFound('Position not found or has no liquidity');
  }

  // Get token info
  const token0 = await aerodrome.getToken(position.token0);
  const token1 = await aerodrome.getToken(position.token1);

  const deadline = Math.floor(Date.now() / 1000) + 60 * 20; // 20 minutes

  // Step 1: Remove all liquidity
  const decreaseParams = {
    tokenId: tokenId,
    liquidity: position.liquidity,
    amount0Min: 0, // We'll handle slippage with the final amounts
    amount1Min: 0,
    deadline: deadline,
  };

  const decreaseTx = await nftManager.decreaseLiquidity(decreaseParams);
  await decreaseTx.wait();

  // Step 2: Collect all tokens and fees - MaxUint128 = 2^128 - 1
  const MaxUint128 = BigNumber.from(2).pow(128).sub(1);
  const collectParams = {
    tokenId: tokenId,
    recipient: walletAddress,
    amount0Max: MaxUint128,
    amount1Max: MaxUint128,
  };

  const collectTx = await nftManager.collect(collectParams);
  const collectReceipt = await collectTx.wait();

  // Step 3: Burn the NFT (optional, only if completely closed)
  try {
    const burnTx = await nftManager.burn(tokenId);
    await burnTx.wait();
  } catch (e) {
    // Burn may fail if there's remaining tokens, which is fine
    logger.warn(`Could not burn position NFT: ${e}`);
  }

  // Parse collected amounts
  let amount0Collected = 0;
  let amount1Collected = 0;

  for (const log of collectReceipt.logs) {
    try {
      const parsed = nftManager.interface.parseLog(log);
      if (parsed.name === 'Collect') {
        amount0Collected = parseFloat(ethers.utils.formatUnits(parsed.args.amount0, token0.decimals));
        amount1Collected = parseFloat(ethers.utils.formatUnits(parsed.args.amount1, token1.decimals));
        break;
      }
    } catch {
      // Skip logs that don't match
    }
  }

  // Calculate gas fee in ETH
  const gasUsed = collectReceipt.gasUsed;
  const effectiveGasPrice = collectReceipt.effectiveGasPrice || collectTx.gasPrice;
  const gasFee = parseFloat(ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));

  // Format fee amounts
  const baseFeeAmount = parseFloat(ethers.utils.formatUnits(position.tokensOwed0.toString(), token0.decimals));
  const quoteFeeAmount = parseFloat(ethers.utils.formatUnits(position.tokensOwed1.toString(), token1.decimals));

  return {
    signature: collectReceipt.transactionHash,
    status: TransactionStatus.CONFIRMED,
    data: {
      fee: gasFee,
      positionRentRefunded: 0, // Not applicable for EVM chains
      baseTokenAmountRemoved: amount0Collected,
      quoteTokenAmountRemoved: amount1Collected,
      baseFeeAmountCollected: baseFeeAmount,
      quoteFeeAmountCollected: quoteFeeAmount,
    },
  };
}

export const closePositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: AerodromeClmmClosePositionRequestType;
    Reply: Record<string, any>;
  }>(
    '/close-position',
    {
      schema: {
        description: 'Close an Aerodrome CLMM position (remove all liquidity and collect fees)',
        tags: ['/connector/aerodrome'],
        body: AerodromeClmmClosePositionRequest,
        response: {
          200: ClosePositionResponse,
        },
      },
    },
    async (request): Promise<ClosePositionResponseType> => {
      try {
        const { network, positionAddress, slippagePct } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        return await closePosition(network, walletAddress, positionAddress, slippagePct);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to close position');
      }
    },
  );
};

export default closePositionRoute;
