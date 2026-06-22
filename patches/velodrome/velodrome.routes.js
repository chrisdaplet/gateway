"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.velodromeRoutes = void 0;
const sensible_1 = __importDefault(require("@fastify/sensible"));
const clmm_routes_1 = require("./clmm-routes");
const gauge_routes_1 = require("./gauge-routes");
const velodromeClmmRoutesWrapper = async (fastify) => {
    await fastify.register(sensible_1.default);
    await fastify.register(async (instance) => {
        instance.addHook('onRoute', (routeOptions) => {
            if (routeOptions.schema && routeOptions.schema.tags) {
                routeOptions.schema.tags = ['/connector/velodrome'];
            }
        });
        await instance.register(clmm_routes_1.velodromeClmmRoutes);
    });
};
const velodromeGaugeRoutesWrapper = async (fastify) => {
    await fastify.register(sensible_1.default);
    await fastify.register(async (instance) => {
        instance.addHook('onRoute', (routeOptions) => {
            if (routeOptions.schema && routeOptions.schema.tags) {
                routeOptions.schema.tags = ['/connector/velodrome'];
            }
        });
        await instance.register(gauge_routes_1.velodromeGaugeRoutes);
    });
};
exports.velodromeRoutes = {
    clmm: velodromeClmmRoutesWrapper,
    gauge: velodromeGaugeRoutesWrapper,
};
exports.default = exports.velodromeRoutes;
//# sourceMappingURL=velodrome.routes.js.map