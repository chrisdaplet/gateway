import { FastifyPluginAsync } from 'fastify';
import { QuoteSwapResponseType } from '../../../schemas/clmm-schema';
export declare function quoteSwap(network: string, poolAddress: string, baseToken: string, _quoteToken: string, amount: number, side: 'BUY' | 'SELL', slippagePct?: number): Promise<QuoteSwapResponseType>;
export declare const quoteSwapRoute: FastifyPluginAsync;
export default quoteSwapRoute;
