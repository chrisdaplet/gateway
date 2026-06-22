import { FastifyPluginAsync } from 'fastify';
import { PoolInfo } from '../../../schemas/clmm-schema';
export declare function fetchPools(network: string, tokenA?: string, tokenB?: string, tickSpacing?: number): Promise<PoolInfo[]>;
export declare const fetchPoolsRoute: FastifyPluginAsync;
export default fetchPoolsRoute;
