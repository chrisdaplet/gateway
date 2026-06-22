"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getConnectorsRoute = exports.connectorsConfig = void 0;
const typebox_1 = require("@sinclair/typebox");
const pancakeswap_config_1 = require("../../connectors/pancakeswap/pancakeswap.config");
const _0x_config_1 = require("../../connectors/0x/0x.config");
const aerodrome_config_1 = require("../../connectors/aerodrome/aerodrome.config");
const jupiter_config_1 = require("../../connectors/jupiter/jupiter.config");
const velodrome_config_1 = require("../../connectors/velodrome/velodrome.config");
const meteora_config_1 = require("../../connectors/meteora/meteora.config");
const orca_config_1 = require("../../connectors/orca/orca.config");
const pancakeswap_sol_config_1 = require("../../connectors/pancakeswap-sol/pancakeswap-sol.config");
const raydium_config_1 = require("../../connectors/raydium/raydium.config");
const uniswap_config_1 = require("../../connectors/uniswap/uniswap.config");
const logger_1 = require("../../services/logger");
const ConnectorSchema = typebox_1.Type.Object({
    name: typebox_1.Type.String(),
    trading_types: typebox_1.Type.Array(typebox_1.Type.String()),
    chain: typebox_1.Type.String(),
    networks: typebox_1.Type.Array(typebox_1.Type.String()),
});
const ConnectorsResponseSchema = typebox_1.Type.Object({
    connectors: typebox_1.Type.Array(ConnectorSchema),
});
exports.connectorsConfig = [
    {
        name: 'jupiter',
        trading_types: [...jupiter_config_1.JupiterConfig.tradingTypes],
        chain: jupiter_config_1.JupiterConfig.chain,
        networks: [...jupiter_config_1.JupiterConfig.networks],
    },
    {
        name: 'meteora',
        trading_types: [...meteora_config_1.MeteoraConfig.tradingTypes],
        chain: meteora_config_1.MeteoraConfig.chain,
        networks: [...meteora_config_1.MeteoraConfig.networks],
    },
    {
        name: 'raydium',
        trading_types: [...raydium_config_1.RaydiumConfig.tradingTypes],
        chain: raydium_config_1.RaydiumConfig.chain,
        networks: [...raydium_config_1.RaydiumConfig.networks],
    },
    {
        name: 'uniswap',
        trading_types: [...uniswap_config_1.UniswapConfig.tradingTypes],
        chain: uniswap_config_1.UniswapConfig.chain,
        networks: [...uniswap_config_1.UniswapConfig.networks],
    },
    {
        name: '0x',
        trading_types: [..._0x_config_1.ZeroXConfig.tradingTypes],
        chain: _0x_config_1.ZeroXConfig.chain,
        networks: [..._0x_config_1.ZeroXConfig.networks],
    },
    {
        name: 'pancakeswap',
        trading_types: [...pancakeswap_config_1.PancakeswapConfig.tradingTypes],
        chain: pancakeswap_config_1.PancakeswapConfig.chain,
        networks: [...pancakeswap_config_1.PancakeswapConfig.networks],
    },
    {
        name: 'pancakeswap-sol',
        trading_types: [...pancakeswap_sol_config_1.PancakeswapSolConfig.tradingTypes],
        chain: pancakeswap_sol_config_1.PancakeswapSolConfig.chain,
        networks: [...pancakeswap_sol_config_1.PancakeswapSolConfig.networks],
    },
    {
        name: 'orca',
        trading_types: [...orca_config_1.OrcaConfig.tradingTypes],
        chain: orca_config_1.OrcaConfig.chain,
        networks: [...orca_config_1.OrcaConfig.networks],
    },
    {
        name: 'aerodrome',
        trading_types: [...aerodrome_config_1.AerodromeConfig.tradingTypes],
        chain: aerodrome_config_1.AerodromeConfig.chain,
        networks: [...aerodrome_config_1.AerodromeConfig.networks],
    },
    {
        name: 'velodrome',
        trading_types: [...velodrome_config_1.VelodromeConfig.tradingTypes],
        chain: velodrome_config_1.VelodromeConfig.chain,
        networks: [...velodrome_config_1.VelodromeConfig.networks],
    },
];
const getConnectorsRoute = async (fastify) => {
    fastify.get('/connectors', {
        schema: {
            description: 'Returns a list of available DEX connectors and their supported blockchain networks.',
            tags: ['/config'],
            response: {
                200: ConnectorsResponseSchema,
            },
        },
    }, async () => {
        logger_1.logger.info('Getting available DEX connectors and networks');
        const connectors = exports.connectorsConfig;
        logger_1.logger.info('Available connectors: ' + connectors.map((c) => c.name).join(', '));
        return { connectors };
    });
};
exports.getConnectorsRoute = getConnectorsRoute;
exports.default = exports.getConnectorsRoute;
//# sourceMappingURL=getConnectors.js.map