import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmOpenPositionRequestSchema, CetusClmmOpenPositionRequest } from '../schemas';

const OpenPositionResponseSchema = Type.Object({
  signature: Type.String(),
  positionAddress: Type.String(),
  baseTokenAmount: Type.Number(),
  quoteTokenAmount: Type.Number(),
  fee: Type.Number(),
});

export const openPositionRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmOpenPositionRequest;
  }>('/open-position', {
    schema: {
      description: 'Open a new liquidity position on Cetus CLMM',
      tags: ['/connector/cetus'],
      body: CetusClmmOpenPositionRequestSchema,
      response: {
        200: OpenPositionResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, poolAddress, walletAddress, lowerPrice, upperPrice, baseTokenAmount, quoteTokenAmount } =
          request.body;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);
        const sdk = cetus.getSDK();

        // Get wallet
        const wallet = await sui.getWallet(walletAddress);

        // Get pool info
        const pool = await cetus.getPool(poolAddress);
        const baseToken = await sui.getToken(pool.coinTypeA);
        const quoteToken = await sui.getToken(pool.coinTypeB);

        const baseDecimals = baseToken?.decimals || 9;
        const quoteDecimals = quoteToken?.decimals || 9;

        // Calculate tick range from prices
        const lowerTick = cetus.priceToTick(parseFloat(lowerPrice), baseDecimals, quoteDecimals, pool.tickSpacing);
        const upperTick = cetus.priceToTick(parseFloat(upperPrice), baseDecimals, quoteDecimals, pool.tickSpacing);

        // Calculate amounts
        const baseAmount = baseTokenAmount
          ? BigInt(Math.floor(parseFloat(baseTokenAmount) * Math.pow(10, baseDecimals)))
          : BigInt(0);
        const quoteAmount = quoteTokenAmount
          ? BigInt(Math.floor(parseFloat(quoteTokenAmount) * Math.pow(10, quoteDecimals)))
          : BigInt(0);

        // Build open position transaction using SDK
        // Note: SDK method names may vary - this is a template
        const openPositionPayload = await (sdk.Position as any).createAddLiquidityFixTokenPayload({
          pool_id: poolAddress,
          coinTypeA: pool.coinTypeA,
          coinTypeB: pool.coinTypeB,
          tick_lower: lowerTick,
          tick_upper: upperTick,
          fix_amount_a: baseAmount > 0,
          amount_a: baseAmount.toString(),
          amount_b: quoteAmount.toString(),
          slippage: 0.01,
          is_open: true,
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        // Note: Actual transaction building depends on SDK implementation
        const result = await sui.signAndExecuteTransaction(tx, wallet);

        // Extract position address from transaction result (simplified)
        const positionAddress = 'position_address_placeholder'; // TODO: Extract from result

        return {
          signature: result.digest,
          positionAddress,
          baseTokenAmount: parseFloat(baseTokenAmount || '0'),
          quoteTokenAmount: parseFloat(quoteTokenAmount || '0'),
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in open-position:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Open position failed: ${e.message}`);
      }
    },
  });
};

export default openPositionRoute;
