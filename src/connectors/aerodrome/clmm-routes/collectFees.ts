/**
 * Aerodrome CLMM Collect Fees Route
 */

import { BigNumber, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { TransactionStatus } from '../../../schemas/chain-schema';
import { CollectFeesResponse, CollectFeesResponseType } from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeClmmCollectFeesRequest, AerodromeClmmCollectFeesRequestType } from '../schemas';

export async function collectFees(
  network: string,
  walletAddress: string,
  positionAddress: string,
): Promise<CollectFeesResponseType> {
  const aerodrome = await Aerodrome.getInstance(network);
  const wallet = await aerodrome.getWallet(walletAddress);
  const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);

  const tokenId = BigNumber.from(positionAddress);

  // Get position info to get token addresses
  const position = await aerodrome.getPositionByTokenId(tokenId);
  if (!position) {
    throw httpErrors.notFound('Position not found or has no liquidity');
  }

  // Get token info
  const token0 = await aerodrome.getToken(position.token0);
  const token1 = await aerodrome.getToken(position.token1);

  // Collect all fees - MaxUint128 = 2^128 - 1
  const MaxUint128 = BigNumber.from(2).pow(128).sub(1);
  const collectParams = {
    tokenId: tokenId,
    recipient: walletAddress,
    amount0Max: MaxUint128,
    amount1Max: MaxUint128,
  };

  const tx = await nftManager.collect(collectParams);
  const receipt = await tx.wait();

  // Parse the collected amounts from the transaction receipt
  let amount0Collected = 0;
  let amount1Collected = 0;

  // Try to get amounts from events
  for (const log of receipt.logs) {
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
  const gasUsed = receipt.gasUsed;
  const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
  const gasFee = parseFloat(ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));

  return {
    signature: receipt.transactionHash,
    status: TransactionStatus.CONFIRMED,
    data: {
      fee: gasFee,
      baseFeeAmountCollected: amount0Collected,
      quoteFeeAmountCollected: amount1Collected,
    },
  };
}

export const collectFeesRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: AerodromeClmmCollectFeesRequestType;
    Reply: Record<string, any>;
  }>(
    '/collect-fees',
    {
      schema: {
        description: 'Collect accumulated fees from an Aerodrome CLMM position',
        tags: ['/connector/aerodrome'],
        body: AerodromeClmmCollectFeesRequest,
        response: {
          200: CollectFeesResponse,
        },
      },
    },
    async (request): Promise<CollectFeesResponseType> => {
      try {
        const { network, positionAddress } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        return await collectFees(network, walletAddress, positionAddress);
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to collect fees');
      }
    },
  );
};

export default collectFeesRoute;
