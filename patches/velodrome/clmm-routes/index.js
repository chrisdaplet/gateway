"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.velodromeClmmRoutes = void 0;
const poolInfo_1 = require("./poolInfo");
const positionsOwned_1 = require("./positionsOwned");
const velodromeClmmRoutes = async (fastify) => {
    await fastify.register(poolInfo_1.poolInfoRoute);
    await fastify.register(positionsOwned_1.positionsOwnedRoute);
};
exports.velodromeClmmRoutes = velodromeClmmRoutes;
exports.default = exports.velodromeClmmRoutes;
//# sourceMappingURL=index.js.map