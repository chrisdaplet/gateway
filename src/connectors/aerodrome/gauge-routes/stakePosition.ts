/**
 * Aerodrome Stake Position Route
 */

import { BigNumber, ethers } from 'ethers';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeStakePositionRequest, AerodromeGaugeTxResponse, AerodromeGaugeTxResponseType } from '../schemas';

export const stakePositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { network: string; positionAddress: string; poolAddress?: string; gaugeAddress?: string };
    Reply: AerodromeGaugeTxResponseType;
  }>(
    '/stake-position',
    {
      schema: {
        description:
          'Stake an LP NFT position in a gauge to earn AERO emissions. The position must be owned by the wallet.',
        tags: ['/connector/aerodrome'],
        body: AerodromeStakePositionRequest,
        response: {
          200: AerodromeGaugeTxResponse,
        },
      },
    },
    async (request): Promise<AerodromeGaugeTxResponseType> => {
      try {
        const { network, positionAddress, poolAddress, gaugeAddress: directGaugeAddress } = request.body;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const aerodrome = await Aerodrome.getInstance(network);

        // Determine gauge address
        let gaugeAddress = directGaugeAddress;
        if (!gaugeAddress) {
          if (!poolAddress) {
            // Try to get pool address from the position
            const position = await aerodrome.getPositionByTokenId(BigNumber.from(positionAddress));
            if (!position) {
              throw httpErrors.notFound(`Position ${positionAddress} not found or has no liquidity`);
            }
            // Look up pool from position tokens and tick spacing
            const poolAddr = await aerodrome.getPoolAddress(position.token0, position.token1, position.tickSpacing);
            if (poolAddr === ethers.constants.AddressZero) {
              throw httpErrors.notFound('Could not find pool for this position');
            }
            gaugeAddress = await aerodrome.getGaugeForPool(poolAddr);
          } else {
            gaugeAddress = await aerodrome.getGaugeForPool(poolAddress);
          }
        }

        if (!gaugeAddress || gaugeAddress === ethers.constants.AddressZero) {
          throw httpErrors.notFound('No gauge found for this pool');
        }

        // Check if gauge is alive
        const isAlive = await aerodrome.isGaugeAlive(gaugeAddress);
        if (!isAlive) {
          throw httpErrors.badRequest('Gauge is not active for emissions');
        }

        // Get wallet signer
        const wallet = await aerodrome.getWallet(walletAddress);
        const tokenId = BigNumber.from(positionAddress);

        // Stake the position
        const tx = await aerodrome.stakePosition(wallet, gaugeAddress, tokenId);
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
