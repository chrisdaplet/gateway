/**
 * Velodrome Stake Position Route
 *
 * CRITICAL SAFETY: This route uses the proper staking flow:
 * 1. approve() - Approve gauge to transfer NFT
 * 2. gauge.deposit() - Stake via deposit function
 *
 * NEVER use safeTransferFrom() directly to transfer NFTs to gauges!
 * This will result in PERMANENTLY STUCK FUNDS.
 */

import { BigNumber, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { VelodromeStakePositionRequest, VelodromeGaugeTxResponse, VelodromeGaugeTxResponseType } from '../schemas';
import { Velodrome } from '../velodrome';

export const stakePositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { network: string; positionAddress: string; poolAddress?: string; gaugeAddress?: string };
    Reply: VelodromeGaugeTxResponseType;
  }>(
    '/stake-position',
    {
      schema: {
        description:
          'Stake an LP NFT position in a gauge to earn VELO emissions. The position must be owned by the wallet.',
        tags: ['/connector/velodrome'],
        body: VelodromeStakePositionRequest,
        response: {
          200: VelodromeGaugeTxResponse,
        },
      },
    },
    async (request): Promise<VelodromeGaugeTxResponseType> => {
      try {
        const { network, positionAddress, poolAddress, gaugeAddress: directGaugeAddress } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const velodrome = await Velodrome.getInstance(network);

        // Determine gauge address
        let gaugeAddress = directGaugeAddress;
        if (!gaugeAddress) {
          if (!poolAddress) {
            // Try to get pool address from the position
            const position = await velodrome.getPosition(BigNumber.from(positionAddress));
            if (!position || position.liquidity.isZero()) {
              throw httpErrors.notFound(`Position ${positionAddress} not found or has no liquidity`);
            }
            // Look up pool from position tokens and tick spacing
            const poolAddr = await velodrome.getPool(position.token0, position.token1, position.tickSpacing);
            if (poolAddr === ethers.constants.AddressZero) {
              throw httpErrors.notFound('Could not find pool for this position');
            }
            gaugeAddress = await velodrome.getGaugeForPool(poolAddr);
          } else {
            gaugeAddress = await velodrome.getGaugeForPool(poolAddress);
          }
        }

        if (!gaugeAddress || gaugeAddress === ethers.constants.AddressZero) {
          throw httpErrors.notFound('No gauge found for this pool');
        }

        // Check if gauge is alive
        const isAlive = await velodrome.isGaugeAlive(gaugeAddress);
        if (!isAlive) {
          throw httpErrors.badRequest('Gauge is not active for emissions');
        }

        // Get wallet signer
        const wallet = await velodrome.getWallet(walletAddress);
        const tokenId = BigNumber.from(positionAddress);

        // Stake the position (uses safe approve + deposit flow)
        const tx = await velodrome.stakePosition(wallet, gaugeAddress, tokenId);
        await tx.wait();

        return {
          success: true,
          txHash: tx.hash,
          message: `Position ${positionAddress} staked in gauge ${gaugeAddress}`,
        };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError(`Failed to stake position: ${e.message}`);
      }
    },
  );
};

export default stakePositionRoute;
