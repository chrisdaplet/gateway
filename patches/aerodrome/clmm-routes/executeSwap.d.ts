import { FastifyPluginAsync } from 'fastify';
import { ExecuteSwapResponseType } from '../../../schemas/clmm-schema';
export declare function executeSwap(network: string, walletAddress: string, baseToken: string, quoteToken: string, amount: number, side: 'BUY' | 'SELL', poolAddress?: string, slippagePct?: number): Promise<ExecuteSwapResponseType>;
export declare const executeSwapRoute: FastifyPluginAsync;
export default executeSwapRoute;
