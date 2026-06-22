import { FastifyPluginAsync } from 'fastify';
import { OpenPositionResponseType } from '../../../schemas/clmm-schema';
export declare function openPosition(network: string, walletAddress: string, lowerPrice: number, upperPrice: number, poolAddress: string, baseTokenAmount?: number, quoteTokenAmount?: number, slippagePct?: number, baseTokenAddress?: string, _quoteTokenAddress?: string): Promise<OpenPositionResponseType>;
export declare const openPositionRoute: FastifyPluginAsync;
export default openPositionRoute;
