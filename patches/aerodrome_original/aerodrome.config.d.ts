import { AvailableNetworks } from '../../services/base';
export declare namespace AerodromeConfig {
    const chain = "ethereum";
    const networks: string[];
    type Network = 'base';
    const tradingTypes: readonly ["clmm"];
    interface RootConfig {
        slippagePct: number;
        availableNetworks: Array<AvailableNetworks>;
    }
    const config: RootConfig;
}
