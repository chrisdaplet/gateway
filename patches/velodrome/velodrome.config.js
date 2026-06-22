"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VelodromeConfig = void 0;
const config_manager_v2_1 = require("../../services/config-manager-v2");
var VelodromeConfig;
(function (VelodromeConfig) {
    VelodromeConfig.config = {
        allowedSlippage: config_manager_v2_1.ConfigManagerV2.getInstance().get('velodrome.allowedSlippage') || 2,
        ttl: config_manager_v2_1.ConfigManagerV2.getInstance().get('velodrome.ttl') || 60,
        maximumHops: config_manager_v2_1.ConfigManagerV2.getInstance().get('velodrome.maximumHops') || 4,
    };
})(VelodromeConfig || (exports.VelodromeConfig = VelodromeConfig = {}));
//# sourceMappingURL=velodrome.config.js.map