import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmAddLiquidityRequestSchema, CetusClmmAddLiquidityRequest } from '../schemas';

const AddLiquidityResponseSchema = Type.Object({
  signature: Type.String(),
  baseTokenAmount: Type.Number(),
  quoteTokenAmount: Type.Number(),
  fee: Type.Number(),
});

export const addLiquidityRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmAddLiquidityRequest;
  }>('/add-liquidity', {
    schema: {
      description: 'Add liquidity to an existing Cetus CLMM position',
      tags: ['/connector/cetus'],
      body: CetusClmmAddLiquidityRequestSchema,
      response: {
        200: AddLiquidityResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, positionAddress, walletAddress, baseTokenAmount, quoteTokenAmount } = request.body;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);
        const sdk = cetus.getSDK();

        // Get wallet
        const wallet = await sui.getWallet(walletAddress);

        // Get position info
        const position = await cetus.getPositionInfo(positionAddress);
        if (!position) {
          throw fastify.httpErrors.notFound(`Position not found: ${positionAddress}`);
        }

        // Get pool info
        const pool = await cetus.getPool(position.poolAddress);
        const baseToken = await sui.getToken(pool.coinTypeA);
        const quoteToken = await sui.getToken(pool.coinTypeB);

        const baseDecimals = baseToken?.decimals || 9;
        const quoteDecimals = quoteToken?.decimals || 9;

        // Calculate amounts
        const baseAmount = baseTokenAmount
          ? BigInt(Math.floor(parseFloat(baseTokenAmount) * Math.pow(10, baseDecimals)))
          : BigInt(0);
        const quoteAmount = quoteTokenAmount
          ? BigInt(Math.floor(parseFloat(quoteTokenAmount) * Math.pow(10, quoteDecimals)))
          : BigInt(0);

        // Build add liquidity transaction using SDK
        const addLiquidityPayload = await (sdk.Position as any).createAddLiquidityFixTokenPayload({
          pool_id: position.poolAddress,
          coinTypeA: pool.coinTypeA,
          coinTypeB: pool.coinTypeB,
          tick_lower: position.lowerTick,
          tick_upper: position.upperTick,
          fix_amount_a: baseAmount > 0,
          amount_a: baseAmount.toString(),
          amount_b: quoteAmount.toString(),
          slippage: 0.01,
          is_open: false,
          pos_id: positionAddress,
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        const result = await sui.signAndExecuteTransaction(tx, wallet);

        return {
          signature: result.digest,
          baseTokenAmount: parseFloat(baseTokenAmount || '0'),
          quoteTokenAmount: parseFloat(quoteTokenAmount || '0'),
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in add-liquidity:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Add liquidity failed: ${e.message}`);
      }
    },
  });
};

export default addLiquidityRoute;
