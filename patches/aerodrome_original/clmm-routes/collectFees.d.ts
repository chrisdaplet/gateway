import { FastifyPluginAsync } from 'fastify';
import { CollectFeesResponseType } from '../../../schemas/clmm-schema';
export declare function collectFees(network: string, walletAddress: string, positionAddress: string): Promise<CollectFeesResponseType>;
export declare const collectFeesRoute: FastifyPluginAsync;
export default collectFeesRoute;
