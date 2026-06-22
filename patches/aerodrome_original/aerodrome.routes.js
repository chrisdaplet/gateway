"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aerodromeRoutes = void 0;
const clmm_routes_1 = require("./clmm-routes");
const aerodromeRoutes = async (fastify) => {
    await fastify.register(clmm_routes_1.aerodromeClmmRoutes, { prefix: '/clmm' });
};
exports.aerodromeRoutes = aerodromeRoutes;
exports.default = exports.aerodromeRoutes;
//# sourceMappingURL=aerodrome.routes.js.map