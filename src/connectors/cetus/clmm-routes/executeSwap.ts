import { Type } from '@sinclair/typebox';
import { FastifyPluginAsync } from 'fastify';

import { Sui } from '../../../chains/sui/sui';
import { logger } from '../../../services/logger';
import { Cetus } from '../cetus';
import { CetusClmmExecuteSwapRequestSchema, CetusClmmExecuteSwapRequest } from '../schemas';

const ExecuteSwapResponseSchema = Type.Object({
  signature: Type.String(),
  amountIn: Type.String(),
  amountOut: Type.String(),
  fee: Type.Number(),
});

export const executeSwapRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: CetusClmmExecuteSwapRequest;
  }>('/execute-swap', {
    schema: {
      description: 'Execute a token swap on Cetus CLMM',
      tags: ['/connector/cetus'],
      body: CetusClmmExecuteSwapRequestSchema,
      response: {
        200: ExecuteSwapResponseSchema,
      },
    },
    handler: async (request, _reply) => {
      try {
        const { network, poolAddress, walletAddress, tokenIn, tokenOut, amount, side, slippagePct } = request.body;

        const cetus = await Cetus.getInstance(network);
        const sui = await Sui.getInstance(network);
        const sdk = cetus.getSDK();

        // Get wallet
        const wallet = await sui.getWallet(walletAddress);

        // Resolve token addresses
        const tokenInInfo = await sui.getToken(tokenIn);
        const tokenOutInfo = await sui.getToken(tokenOut);

        if (!tokenInInfo) {
          throw fastify.httpErrors.notFound(`Token not found: ${tokenIn}`);
        }
        if (!tokenOutInfo) {
          throw fastify.httpErrors.notFound(`Token not found: ${tokenOut}`);
        }

        // Get pool
        const pool = await cetus.getPool(poolAddress);

        // Determine swap direction
        const aToB = tokenInInfo.address === pool.coinTypeA;
        const decimalsIn = aToB ? tokenInInfo.decimals || 9 : tokenOutInfo.decimals || 9;

        // Calculate amount in smallest units
        const amountIn = BigInt(Math.floor(parseFloat(amount) * Math.pow(10, decimalsIn)));

        // Build swap transaction
        const swapPayload = await (sdk.Swap as any).createSwapTransactionPayload({
          pool_id: poolAddress,
          coinTypeA: pool.coinTypeA,
          coinTypeB: pool.coinTypeB,
          a2b: aToB,
          by_amount_in: side === 'SELL',
          amount: amountIn.toString(),
          amount_limit: '0',
          swap_partner: undefined,
        });

        // Execute transaction
        const { Transaction } = await import('@mysten/sui/transactions');
        const tx = new Transaction();

        const result = await sui.signAndExecuteTransaction(tx, wallet);

        return {
          signature: result.digest,
          amountIn: amount,
          amountOut: '0', // TODO: Extract from transaction result
          fee: result.fee,
        };
      } catch (e: any) {
        logger.error('Error in execute-swap:', e);
        if (e.statusCode) throw e;
        throw fastify.httpErrors.internalServerError(`Swap failed: ${e.message}`);
      }
    },
  });
};

export default executeSwapRoute;
