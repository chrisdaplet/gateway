import { FastifyPluginAsync } from 'fastify';
import { PositionInfo } from '../../../schemas/clmm-schema';
export declare function getPositionsOwned(network: string, walletAddress?: string, poolAddress?: string): Promise<PositionInfo[]>;
export declare const positionsOwnedRoute: FastifyPluginAsync;
export default positionsOwnedRoute;
