"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AerodromeConfig = void 0;
const config_manager_v2_1 = require("../../services/config-manager-v2");
var AerodromeConfig;
(function (AerodromeConfig) {
    AerodromeConfig.chain = 'ethereum';
    AerodromeConfig.networks = ['base'];
    AerodromeConfig.tradingTypes = ['clmm'];
    AerodromeConfig.config = {
        slippagePct: config_manager_v2_1.ConfigManagerV2.getInstance().get('aerodrome.slippagePct') || 2,
        availableNetworks: [
            {
                chain: AerodromeConfig.chain,
                networks: AerodromeConfig.networks,
            },
        ],
    };
})(AerodromeConfig || (exports.AerodromeConfig = AerodromeConfig = {}));
//# sourceMappingURL=aerodrome.config.js.map