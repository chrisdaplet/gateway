"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aerodromeGaugeRoutes = void 0;
const claimRewards_1 = require("./claimRewards");
const gaugeInfo_1 = require("./gaugeInfo");
const stakedPositions_1 = require("./stakedPositions");
const stakePosition_1 = require("./stakePosition");
const unstakePosition_1 = require("./unstakePosition");
const aerodromeGaugeRoutes = async (fastify) => {
    await fastify.register(gaugeInfo_1.gaugeInfoRoute);
    await fastify.register(stakedPositions_1.stakedPositionsRoute);
    await fastify.register(stakePosition_1.stakePositionRoute);
    await fastify.register(unstakePosition_1.unstakePositionRoute);
    await fastify.register(claimRewards_1.claimRewardsRoute);
};
exports.aerodromeGaugeRoutes = aerodromeGaugeRoutes;
exports.default = exports.aerodromeGaugeRoutes;
//# sourceMappingURL=index.js.map