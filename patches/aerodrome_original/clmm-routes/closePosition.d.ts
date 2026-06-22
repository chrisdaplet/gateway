import { FastifyPluginAsync } from 'fastify';
import { ClosePositionResponseType } from '../../../schemas/clmm-schema';
export declare function closePosition(network: string, walletAddress: string, positionAddress: string, _slippagePct?: number): Promise<ClosePositionResponseType>;
export declare const closePositionRoute: FastifyPluginAsync;
export default closePositionRoute;
