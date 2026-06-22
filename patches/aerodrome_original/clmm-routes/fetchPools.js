"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchPoolsRoute = void 0;
exports.fetchPools = fetchPools;
const typebox_1 = require("@sinclair/typebox");
const ethers_1 = require("ethers");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_contracts_1 = require("../aerodrome.contracts");
const COMMON_TICK_SPACINGS = [1, 50, 100, 200, 2000];
const AerodromeClmmFetchPoolsRequest = typebox_1.Type.Object({
    network: typebox_1.Type.Literal('base'),
    tokenA: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'First token symbol or address' })),
    tokenB: typebox_1.Type.Optional(typebox_1.Type.String({ description: 'Second token symbol or address' })),
    tickSpacing: typebox_1.Type.Optional(typebox_1.Type.Number({ description: 'Specific tick spacing to search (default: all common values)' })),
});
async function resolveTokenAddress(ethereum, token) {
    if (ethers_1.ethers.utils.isAddress(token)) {
        return token;
    }
    const tokenInfo = await ethereum.getToken(token);
    if (tokenInfo) {
        return tokenInfo.address;
    }
    return null;
}
async function fetchPools(network, tokenA, tokenB, tickSpacing) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const ethereum = aerodrome.chain;
    if (!tokenA || !tokenB) {
        throw error_handler_1.httpErrors.badRequest('Both tokenA and tokenB are required to discover Aerodrome pools');
    }
    const tokenAAddress = await resolveTokenAddress(ethereum, tokenA);
    const tokenBAddress = await resolveTokenAddress(ethereum, tokenB);
    if (!tokenAAddress) {
        throw error_handler_1.httpErrors.notFound(`Token ${tokenA} not found`);
    }
    if (!tokenBAddress) {
        throw error_handler_1.httpErrors.notFound(`Token ${tokenB} not found`);
    }
    const factoryAddress = (0, aerodrome_contracts_1.getFactoryAddress)(network);
    const factory = new ethers_1.Contract(factoryAddress, aerodrome_contracts_1.FACTORY_ABI, ethereum.provider);
    const pools = [];
    const tickSpacingsToSearch = tickSpacing ? [tickSpacing] : COMMON_TICK_SPACINGS;
    for (const ts of tickSpacingsToSearch) {
        try {
            const poolAddress = await factory.getPool(tokenAAddress, tokenBAddress, ts);
            if (poolAddress && poolAddress !== ethers_1.ethers.constants.AddressZero) {
                try {
                    const poolInfo = await aerodrome.getPoolInfo(poolAddress);
                    const token0Contract = new ethers_1.Contract(poolInfo.token0, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
                    const token1Contract = new ethers_1.Contract(poolInfo.token1, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
                    const [token0Decimals, token1Decimals] = await Promise.all([
                        token0Contract.decimals(),
                        token1Contract.decimals(),
                    ]);
                    const price = aerodrome.sqrtPriceX96ToPrice(poolInfo.sqrtPriceX96, token0Decimals, token1Decimals);
                    const feePct = poolInfo.fee / 10000;
                    const baseTokenAmount = 0;
                    const quoteTokenAmount = 0;
                    pools.push({
                        address: poolAddress,
                        baseTokenAddress: poolInfo.token0,
                        quoteTokenAddress: poolInfo.token1,
                        feePct,
                        price,
                        baseTokenAmount,
                        quoteTokenAmount,
                        activeBinId: poolInfo.tick,
                    });
                }
                catch (error) {
                    logger_1.logger.warn(`Failed to get pool info for ${poolAddress}: ${error.message}`);
                }
            }
        }
        catch (error) {
            logger_1.logger.debug(`No pool found for ${tokenA}-${tokenB} with tick spacing ${ts}`);
        }
    }
    return pools;
}
const fetchPoolsRoute = async (fastify) => {
    fastify.get('/fetch-pools', {
        schema: {
            description: 'Fetch Aerodrome CLMM pools for a token pair',
            tags: ['/connector/aerodrome'],
            querystring: AerodromeClmmFetchPoolsRequest,
            response: {
                200: typebox_1.Type.Array(clmm_schema_1.PoolInfoSchema),
            },
        },
    }, async (request) => {
        try {
            const { network, tokenA, tokenB, tickSpacing } = request.query;
            return await fetchPools(network, tokenA, tokenB, tickSpacing);
        }
        catch (e) {
            logger_1.logger.error('Error in fetch-pools:', e);
            if (e.statusCode)
                throw e;
            throw error_handler_1.httpErrors.internalServerError('Error processing the request');
        }
    });
};
exports.fetchPoolsRoute = fetchPoolsRoute;
exports.default = exports.fetchPoolsRoute;
//# sourceMappingURL=fetchPools.js.map