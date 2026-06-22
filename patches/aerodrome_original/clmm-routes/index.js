"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aerodromeClmmRoutes = void 0;
const closePosition_1 = require("./closePosition");
const collectFees_1 = require("./collectFees");
const executeSwap_1 = require("./executeSwap");
const fetchPools_1 = require("./fetchPools");
const openPosition_1 = require("./openPosition");
const poolInfo_1 = require("./poolInfo");
const positionsOwned_1 = require("./positionsOwned");
const quoteSwap_1 = require("./quoteSwap");
const aerodromeClmmRoutes = async (fastify) => {
    await fastify.register(poolInfo_1.poolInfoRoute);
    await fastify.register(positionsOwned_1.positionsOwnedRoute);
    await fastify.register(collectFees_1.collectFeesRoute);
    await fastify.register(closePosition_1.closePositionRoute);
    await fastify.register(openPosition_1.openPositionRoute);
    await fastify.register(quoteSwap_1.quoteSwapRoute);
    await fastify.register(executeSwap_1.executeSwapRoute);
    await fastify.register(fetchPools_1.fetchPoolsRoute);
};
exports.aerodromeClmmRoutes = aerodromeClmmRoutes;
exports.default = exports.aerodromeClmmRoutes;
//# sourceMappingURL=index.js.map