import { FastifyPluginAsync } from 'fastify';
import { PoolInfo } from '../../../schemas/clmm-schema';
export declare function getPoolInfo(network: string, poolAddress: string): Promise<PoolInfo>;
export declare const poolInfoRoute: FastifyPluginAsync;
export default poolInfoRoute;
