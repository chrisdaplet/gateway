"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aerodromeRoutes = void 0;
const clmm_routes_1 = require("./clmm-routes");
const gauge_routes_1 = require("./gauge-routes");
const aerodromeRoutes = async (fastify) => {
    await fastify.register(clmm_routes_1.aerodromeClmmRoutes, { prefix: '/clmm' });
    await fastify.register(gauge_routes_1.aerodromeGaugeRoutes, { prefix: '/gauge' });
};
exports.aerodromeRoutes = aerodromeRoutes;
exports.default = exports.aerodromeRoutes;
//# sourceMappingURL=aerodrome.routes.js.map