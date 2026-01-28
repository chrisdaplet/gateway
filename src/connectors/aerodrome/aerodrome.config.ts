import { AvailableNetworks } from '../../services/base';
import { ConfigManagerV2 } from '../../services/config-manager-v2';

export namespace AerodromeConfig {
  // Aerodrome is only deployed on Base
  export const chain = 'ethereum';
  export const networks = ['base'];
  export type Network = 'base';

  // Aerodrome only supports CLMM (Slipstream concentrated liquidity)
  export const tradingTypes = ['clmm'] as const;

  export interface RootConfig {
    slippagePct: number;
    availableNetworks: Array<AvailableNetworks>;
  }

  export const config: RootConfig = {
    slippagePct: ConfigManagerV2.getInstance().get('aerodrome.slippagePct') || 2,
    availableNetworks: [
      {
        chain,
        networks: networks,
      },
    ],
  };
}
