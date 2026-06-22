"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startGateway = exports.gatewayApp = void 0;
const child_process_1 = require("child_process");
const child_process_2 = require("child_process");
const util_1 = require("util");
const rate_limit_1 = __importDefault(require("@fastify/rate-limit"));
const swagger_1 = __importDefault(require("@fastify/swagger"));
const swagger_ui_1 = __importDefault(require("@fastify/swagger-ui"));
const typebox_1 = require("@sinclair/typebox");
const fastify_1 = __importDefault(require("fastify"));
const ethereum_routes_1 = require("./chains/ethereum/ethereum.routes");
const solana_routes_1 = require("./chains/solana/solana.routes");
const config_routes_1 = require("./config/config.routes");
const _0x_routes_1 = require("./connectors/0x/0x.routes");
const aerodrome_routes_1 = require("./connectors/aerodrome/aerodrome.routes");
const bluefin_routes_1 = require("./connectors/bluefin/bluefin.routes");
const cetus_routes_1 = require("./connectors/cetus/cetus.routes");
const velodrome_routes_1 = require("./connectors/velodrome/velodrome.routes");
const jupiter_routes_1 = require("./connectors/jupiter/jupiter.routes");
const meteora_routes_1 = require("./connectors/meteora/meteora.routes");
const orca_routes_1 = require("./connectors/orca/orca.routes");
const pancakeswap_routes_1 = require("./connectors/pancakeswap/pancakeswap.routes");
const pancakeswap_sol_routes_1 = require("./connectors/pancakeswap-sol/pancakeswap-sol.routes");
const raydium_routes_1 = require("./connectors/raydium/raydium.routes");
const uniswap_routes_1 = require("./connectors/uniswap/uniswap.routes");
const https_1 = require("./https");
const pools_routes_1 = require("./pools/pools.routes");
const config_manager_v2_1 = require("./services/config-manager-v2");
const logger_1 = require("./services/logger");
const startup_banner_1 = require("./services/startup-banner");
const tokens_routes_1 = require("./tokens/tokens.routes");
const trading_routes_1 = require("./trading/trading.routes");
const version_1 = require("./version");
const wallet_routes_1 = require("./wallet/wallet.routes");
const index_1 = require("./index");
const devMode = process.argv.includes('--dev') || process.env.GATEWAY_TEST_MODE === 'dev';
const execPromise = (0, util_1.promisify)(child_process_2.exec);
const swaggerOptions = {
    openapi: {
        info: {
            title: 'Hummingbot Gateway',
            description: 'API endpoints for interacting with DEXs and blockchains',
            version: version_1.GATEWAY_VERSION,
        },
        servers: [
            {
                url: `http://localhost:${config_manager_v2_1.ConfigManagerV2.getInstance().get('server.port')}`,
            },
        ],
        tags: [
            { name: '/config', description: 'System configuration endpoints' },
            { name: '/wallet', description: 'Wallet management endpoints' },
            { name: '/tokens', description: 'Token management endpoints' },
            { name: '/pools', description: 'Pool management endpoints' },
            { name: '/trading/swap', description: 'Unified cross-chain swap endpoints' },
            { name: '/trading/clmm', description: 'Unified cross-chain CLMM (Concentrated Liquidity) endpoints' },
            {
                name: '/chain/solana',
                description: 'Solana and SVM-based chain endpoints',
            },
            {
                name: '/chain/ethereum',
                description: 'Ethereum and EVM-based chain endpoints',
            },
            {
                name: '/connector/jupiter',
                description: 'Jupiter connector endpoints',
            },
            {
                name: '/connector/meteora',
                description: 'Meteora connector endpoints',
            },
            {
                name: '/connector/orca',
                description: 'Orca connector endpoints',
            },
            {
                name: '/connector/raydium',
                description: 'Raydium connector endpoints',
            },
            {
                name: '/connector/uniswap',
                description: 'Uniswap connector endpoints',
            },
            { name: '/connector/0x', description: '0x connector endpoints' },
            {
                name: '/connector/pancakeswap-sol',
                description: 'PancakeSwap Solana connector endpoints',
            },
            {
                name: '/connector/pancakeswap',
                description: 'PancakeSwap EVM connector endpoints',
            },
            {
                name: '/connector/aerodrome',
                description: 'Aerodrome Slipstream connector endpoints (Base chain)',
            },
            {
                name: '/connector/cetus',
                description: 'Cetus CLMM connector endpoints (Sui chain)',
            },
            {
                name: '/connector/bluefin',
                description: 'Bluefin perpetual futures connector endpoints (Sui chain)',
            },
            {
                name: '/connector/velodrome',
                description: 'Velodrome Slipstream connector endpoints (Optimism chain)',
            },
        ],
        components: {
            parameters: {
                queryExample: {
                    in: 'query',
                    name: 'example',
                    schema: {
                        type: 'object',
                    },
                },
            },
        },
    },
    transform: ({ schema, url }) => {
        try {
            return {
                schema: schema ? typebox_1.Type.Strict(schema) : schema,
                url: url,
            };
        }
        catch (error) {
            return { schema, url };
        }
    },
    hideUntagged: true,
    exposeRoute: true,
};
let docsServer = null;
const configureGatewayServer = () => {
    const server = (0, fastify_1.default)({
        logger: config_manager_v2_1.ConfigManagerV2.getInstance().get('server.fastifyLogs')
            ? {
                level: 'info',
                transport: {
                    target: 'pino-pretty',
                    options: {
                        translateTime: 'HH:MM:ss Z',
                        ignore: 'pid,hostname',
                    },
                },
            }
            : false,
        https: devMode ? undefined : (0, https_1.getHttpsOptions)(),
    });
    const docsPort = config_manager_v2_1.ConfigManagerV2.getInstance().get('server.docsPort');
    docsServer = docsPort ? (0, fastify_1.default)() : null;
    server.withTypeProvider();
    if (docsServer) {
        docsServer.withTypeProvider();
    }
    server.register(rate_limit_1.default, {
        max: 300,
        timeWindow: '1 minute',
        global: true,
        errorResponseBuilder: function (_request, context) {
            return {
                statusCode: 429,
                error: 'Too Many Requests',
                message: `Rate limit exceeded, retry in ${context.after}`,
                date: Date.now(),
                expiresIn: context.ttl,
            };
        },
    });
    server.register(swagger_1.default, swaggerOptions);
    if (!docsPort) {
        server.register(swagger_ui_1.default, {
            routePrefix: '/docs',
            uiConfig: {
                docExpansion: 'none',
                deepLinking: false,
                tryItOutEnabled: true,
                displayRequestDuration: true,
                persistAuthorization: true,
                filter: true,
                defaultModelExpandDepth: 3,
                defaultModelsExpandDepth: 3,
            },
            staticCSP: true,
            transformStaticCSP: (header) => header,
        });
    }
    else {
        docsServer?.register(swagger_1.default, swaggerOptions);
        docsServer?.register(swagger_ui_1.default, {
            routePrefix: '/',
            uiConfig: {
                docExpansion: 'none',
                deepLinking: false,
                tryItOutEnabled: true,
                displayRequestDuration: true,
                persistAuthorization: true,
                filter: true,
            },
        });
    }
    const registerRoutes = async (app) => {
        app.register(config_routes_1.configRoutes, { prefix: '/config' });
        app.register(wallet_routes_1.walletRoutes, { prefix: '/wallet' });
        app.register(tokens_routes_1.tokensRoutes, { prefix: '/tokens' });
        app.register(pools_routes_1.poolRoutes, { prefix: '/pools' });
        app.register(trading_routes_1.tradingRoutes, { prefix: '/trading/swap' });
        app.register(trading_routes_1.tradingClmmRoutes, { prefix: '/trading/clmm' });
        app.register(solana_routes_1.solanaRoutes, { prefix: '/chains/solana' });
        app.register(ethereum_routes_1.ethereumRoutes, { prefix: '/chains/ethereum' });
        app.register(jupiter_routes_1.jupiterRoutes.router, {
            prefix: '/connectors/jupiter/router',
        });
        app.register(meteora_routes_1.meteoraRoutes.clmm, { prefix: '/connectors/meteora/clmm' });
        app.register(orca_routes_1.orcaRoutes.clmm, { prefix: '/connectors/orca/clmm' });
        app.register(raydium_routes_1.raydiumRoutes.amm, { prefix: '/connectors/raydium/amm' });
        app.register(raydium_routes_1.raydiumRoutes.clmm, { prefix: '/connectors/raydium/clmm' });
        app.register(uniswap_routes_1.uniswapRoutes.router, {
            prefix: '/connectors/uniswap/router',
        });
        app.register(uniswap_routes_1.uniswapRoutes.amm, { prefix: '/connectors/uniswap/amm' });
        app.register(uniswap_routes_1.uniswapRoutes.clmm, { prefix: '/connectors/uniswap/clmm' });
        app.register(_0x_routes_1.register0xRoutes);
        app.register(pancakeswap_routes_1.pancakeswapRoutes.router, {
            prefix: '/connectors/pancakeswap/router',
        });
        app.register(pancakeswap_routes_1.pancakeswapRoutes.amm, { prefix: '/connectors/pancakeswap/amm' });
        app.register(pancakeswap_routes_1.pancakeswapRoutes.clmm, { prefix: '/connectors/pancakeswap/clmm' });
        app.register(pancakeswap_sol_routes_1.pancakeswapSolRoutes, { prefix: '/connectors/pancakeswap-sol' });
        app.register(aerodrome_routes_1.aerodromeRoutes, { prefix: '/connectors/aerodrome' });
        app.register(cetus_routes_1.cetusRoutes.clmm, { prefix: '/connectors/cetus/clmm' });
        app.register(bluefin_routes_1.bluefinRoutes.perp, { prefix: '/connectors/bluefin/perp' });
        app.register(velodrome_routes_1.velodromeRoutes.clmm, { prefix: '/connectors/velodrome/clmm' });
        app.register(velodrome_routes_1.velodromeRoutes.gauge, { prefix: '/connectors/velodrome/gauge' });
    };
    registerRoutes(server);
    if (docsServer) {
        registerRoutes(docsServer);
    }
    server.addContentTypeParser('application/json', { parseAs: 'string' }, server.getDefaultJsonParser('ignore', 'ignore'));
    server.setErrorHandler((error, request, reply) => {
        if ('validation' in error && error.validation) {
            logger_1.logger.warn(`Validation error on ${request.method} ${request.url}: ${error.message}`);
            return reply.status(400).send({
                statusCode: 400,
                error: 'Validation Error',
                message: error.message,
                validation: error.validation,
            });
        }
        if (error.statusCode && error.statusCode >= 400) {
            return reply.status(error.statusCode).send({
                statusCode: error.statusCode,
                error: error.name,
                message: error.message,
            });
        }
        logger_1.logger.error('Unhandled error:', {
            error: error.message,
            stack: error.stack,
            url: request.url,
            params: request.params,
        });
        reply.status(500).send({
            statusCode: 500,
            error: 'Internal Server Error',
            message: 'An unexpected error occurred',
        });
    });
    server.get('/', async () => {
        return { status: 'ok' };
    });
    server.post('/restart', async (_req, reply) => {
        await reply.status(200).send();
        (0, child_process_1.spawn)(process.argv[0], process.argv.slice(1), {
            detached: true,
            stdio: 'inherit',
        });
        process.exit(0);
    });
    return server;
};
exports.gatewayApp = configureGatewayServer();
const startGateway = async () => {
    const port = config_manager_v2_1.ConfigManagerV2.getInstance().get('server.port');
    const docsPort = config_manager_v2_1.ConfigManagerV2.getInstance().get('server.docsPort');
    const protocol = devMode ? 'http' : 'https';
    console.log(`\n${index_1.asciiLogo.trim()}`);
    logger_1.logger.info(`⚡️ Gateway version ${version_1.GATEWAY_VERSION} starting at ${protocol}://localhost:${port}`);
    logger_1.logger.info(`🔧 Log level configured as: ${config_manager_v2_1.ConfigManagerV2.getInstance().get('server.logLevel') || 'info'}`);
    try {
        try {
            logger_1.logger.info(`Checking for processes using port ${port}...`);
            if (process.platform === 'win32') {
                try {
                    const { stdout } = await execPromise(`netstat -ano | findstr :${port}`);
                    if (stdout) {
                        const lines = stdout.trim().split('\n');
                        for (const line of lines) {
                            const parts = line.trim().split(/\s+/);
                            if (parts.length > 4) {
                                const pid = parts[parts.length - 1];
                                logger_1.logger.info(`Found process ${pid} using port ${port}, killing...`);
                                await execPromise(`taskkill /F /PID ${pid}`);
                            }
                        }
                    }
                }
                catch (err) {
                    logger_1.logger.info(`No process found using port ${port}`);
                }
            }
            else {
                try {
                    const { stdout } = await execPromise(`lsof -i :${port} -t`);
                    if (stdout.trim()) {
                        const pids = stdout.trim().split('\n');
                        for (const pid of pids) {
                            if (pid.trim()) {
                                logger_1.logger.info(`Found process ${pid} using port ${port}, killing...`);
                                await execPromise(`kill -9 ${pid}`);
                            }
                        }
                    }
                }
                catch (err) {
                    logger_1.logger.info(`No process found using port ${port}`);
                }
            }
        }
        catch (error) {
            logger_1.logger.warn(`Error while checking for processes on port ${port}: ${error}`);
        }
        if (devMode) {
            logger_1.logger.info('🔴 Running in development mode with (unsafe!) HTTP endpoints');
            await exports.gatewayApp.listen({ port, host: '0.0.0.0' });
        }
        else {
            logger_1.logger.info('🟢 Running in secured mode with behind HTTPS endpoints');
            await exports.gatewayApp.listen({ port, host: '0.0.0.0' });
        }
        const docsUrl = docsPort ? `http://localhost:${docsPort}` : `${protocol}://localhost:${port}/docs`;
        logger_1.logger.info(`📓 Documentation available at ${docsUrl}`);
        (0, startup_banner_1.displayChainConfigurations)();
        const shutdown = async () => {
            logger_1.logger.info('Shutting down gracefully...');
            await exports.gatewayApp.close();
            logger_1.logger.info('Gateway stopped');
            process.exit(0);
        };
        process.on('SIGTERM', shutdown);
        process.on('SIGINT', shutdown);
    }
    catch (err) {
        logger_1.logger.error(`Failed to start the server: ${err}`);
        process.exit(1);
    }
};
exports.startGateway = startGateway;
//# sourceMappingURL=app.js.map