/**
 * Velodrome CLMM Positions Owned Route
 */

import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { VelodromeClmmPositionsOwnedRequest, VelodromeClmmPositionsOwnedRequestType } from '../schemas';
import { Velodrome } from '../velodrome';

const PositionResponse = Type.Object({
  tokenId: Type.String(),
  poolAddress: Type.String(),
  token0: Type.String(),
  token1: Type.String(),
  tickLower: Type.Number(),
  tickUpper: Type.Number(),
  liquidity: Type.String(),
  tokensOwed0: Type.String(),
  tokensOwed1: Type.String(),
});

const PositionsOwnedResponse = Type.Object({
  positions: Type.Array(PositionResponse),
});

export const positionsOwnedRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{
    Querystring: VelodromeClmmPositionsOwnedRequestType;
  }>(
    '/positions-owned',
    {
      schema: {
        description: 'Get all Velodrome CLMM positions owned by a wallet',
        tags: ['/connector/velodrome'],
        querystring: VelodromeClmmPositionsOwnedRequest,
        response: {
          200: PositionsOwnedResponse,
        },
      },
    },
    async (request) => {
      try {
        const { network } = request.query;
        const walletAddress = request.headers['x-wallet-address'] as string;

        if (!walletAddress) {
          throw httpErrors.badRequest('Wallet address required in x-wallet-address header');
        }

        const velodrome = await Velodrome.getInstance(network);
        const positions = await velodrome.getPositionsOwned(walletAddress);

        // Get pool addresses for each position
        const formattedPositions = await Promise.all(
          positions.map(async (pos) => {
            const poolAddress = await velodrome.getPool(pos.token0, pos.token1, pos.tickSpacing);
            return {
              tokenId: pos.tokenId.toString(),
              poolAddress,
              token0: pos.token0,
              token1: pos.token1,
              tickLower: pos.tickLower,
              tickUpper: pos.tickUpper,
              liquidity: pos.liquidity.toString(),
              tokensOwed0: pos.tokensOwed0.toString(),
              tokensOwed1: pos.tokensOwed1.toString(),
            };
          }),
        );

        return { positions: formattedPositions };
      } catch (e) {
        logger.error(e);
        if (e.statusCode) {
          throw e;
        }
        throw httpErrors.internalServerError('Failed to get positions');
      }
    },
  );
};

export default positionsOwnedRoute;
