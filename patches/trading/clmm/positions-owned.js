"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.positionsOwnedRoute = void 0;
exports.getUnifiedPositionsOwned = getUnifiedPositionsOwned;
const typebox_1 = require("@sinclair/typebox");
const ethereum_config_1 = require("../../chains/ethereum/ethereum.config");
const solana_config_1 = require("../../chains/solana/solana.config");
const positionsOwned_1 = require("../../connectors/aerodrome/clmm-routes/positionsOwned");
const positionsOwned_2 = require("../../connectors/meteora/clmm-routes/positionsOwned");
const positionsOwned_3 = require("../../connectors/orca/clmm-routes/positionsOwned");
const positionsOwned_4 = require("../../connectors/pancakeswap/clmm-routes/positionsOwned");
const positionsOwned_5 = require("../../connectors/pancakeswap-sol/clmm-routes/positionsOwned");
const positionsOwned_6 = require("../../connectors/raydium/clmm-routes/positionsOwned");
const positionsOwned_7 = require("../../connectors/uniswap/clmm-routes/positionsOwned");
const clmm_schema_1 = require("../../schemas/clmm-schema");
const logger_1 = require("../../services/logger");
function getDefaultWalletForChain(chain) {
    try {
        if (chain.toLowerCase() === 'solana') {
            const solanaChainConfig = (0, solana_config_1.getSolanaChainConfig)();
            return solanaChainConfig.defaultWallet;
        }
        else {
            const ethereumChainConfig = (0, ethereum_config_1.getEthereumChainConfig)();
            return ethereumChainConfig.defaultWallet;
        }
    }
    catch {
        return undefined;
    }
}
const UnifiedPositionsOwnedRequestSchema = typebox_1.Type.Object({
    connector: typebox_1.Type.String({
        description: 'CLMM connector (raydium, meteora, pancakeswap-sol, uniswap, pancakeswap, orca, aerodrome)',
        enum: ['raydium', 'meteora', 'pancakeswap-sol', 'uniswap', 'pancakeswap', 'orca', 'aerodrome'],
        default: 'meteora',
        examples: ['meteora'],
    }),
    chainNetwork: typebox_1.Type.String({
        description: 'Chain and network in format: chain-network (e.g., solana-mainnet-beta, ethereum-mainnet)',
        default: 'solana-mainnet-beta',
        examples: ['solana-mainnet-beta'],
    }),
    walletAddress: typebox_1.Type.Optional(typebox_1.Type.String({
        description: 'Wallet address (required - specify the wallet address to query)',
    })),
});
function parseChainNetwork(chainNetwork) {
    const parts = chainNetwork.split('-');
    if (parts.length < 2) {
        throw new Error(`Invalid chain-network format: ${chainNetwork}. Expected format: chain-network (e.g., solana-mainnet-beta, ethereum-mainnet)`);
    }
    const chain = parts[0];
    const network = parts.slice(1).join('-');
    return { chain, network };
}
async function getSolanaPositionsOwned(fastify, connector, network, walletAddress) {
    logger_1.logger.info(`[CLMM] Getting positions owned from ${connector} on solana/${network}`);
    switch (connector) {
        case 'raydium':
            return await (0, positionsOwned_6.getPositionsOwned)(fastify, network, walletAddress);
        case 'meteora':
            return await (0, positionsOwned_2.getPositionsOwned)(fastify, network, walletAddress);
        case 'pancakeswap-sol':
            return await (0, positionsOwned_5.getPositionsOwned)(fastify, network, walletAddress);
        case 'orca':
            return await (0, positionsOwned_3.getPositionsOwned)(fastify, network, walletAddress);
        default:
            throw fastify.httpErrors.badRequest(`Unsupported Solana CLMM connector: ${connector}`);
    }
}
async function getEthereumPositionsOwned(fastify, connector, network, walletAddress) {
    logger_1.logger.info(`[CLMM] Getting positions owned from ${connector} on ethereum/${network}`);
    switch (connector) {
        case 'uniswap':
            return await (0, positionsOwned_7.getPositionsOwned)(fastify, network, walletAddress);
        case 'pancakeswap':
            return await (0, positionsOwned_4.getPositionsOwned)(fastify, network, walletAddress);
        case 'aerodrome':
            return await (0, positionsOwned_1.getPositionsOwned)(network, walletAddress);
        default:
            throw fastify.httpErrors.badRequest(`Unsupported Ethereum CLMM connector: ${connector}`);
    }
}
async function getUnifiedPositionsOwned(fastify, connector, chainNetwork, walletAddress) {
    const { chain, network } = parseChainNetwork(chainNetwork);
    const effectiveWalletAddress = walletAddress || getDefaultWalletForChain(chain);
    logger_1.logger.info(`[UnifiedCLMM] Getting positions owned using ${connector} on ${chain}/${network} for wallet: ${effectiveWalletAddress}`);
    switch (chain.toLowerCase()) {
        case 'ethereum':
            return getEthereumPositionsOwned(fastify, connector, network, effectiveWalletAddress);
        case 'solana':
            return getSolanaPositionsOwned(fastify, connector, network, effectiveWalletAddress);
        default:
            throw fastify.httpErrors.badRequest(`Unsupported chain: ${chain}`);
    }
}
const positionsOwnedRoute = async (fastify) => {
    fastify.get('/positions-owned', {
        schema: {
            description: 'Get all CLMM positions owned by a wallet from any supported connector',
            tags: ['/trading/clmm'],
            querystring: UnifiedPositionsOwnedRequestSchema,
            response: {
                200: typebox_1.Type.Array(clmm_schema_1.PositionInfoSchema),
            },
        },
    }, async (request, reply) => {
        const { connector, chainNetwork, walletAddress } = request.query;
        try {
            const result = await getUnifiedPositionsOwned(fastify, connector, chainNetwork, walletAddress);
            return reply.code(200).send(result);
        }
        catch (error) {
            logger_1.logger.error(`[UnifiedCLMM] Positions owned error: ${error.message}`);
            throw error;
        }
    });
};
exports.positionsOwnedRoute = positionsOwnedRoute;
exports.default = exports.positionsOwnedRoute;
//# sourceMappingURL=positions-owned.js.map