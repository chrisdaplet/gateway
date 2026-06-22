/**
 * Velodrome Slipstream Configuration
 * Concentrated liquidity DEX on Optimism chain
 */

export namespace VelodromeConfig {
  export const chain = 'ethereum';
  export const networks = ['optimism'];
  export const tradingTypes = ['clmm'];

  export interface RootConfig {
    slippagePct: number;
    availableNetworks: Array<AvailableNetworks>;
  }

  export interface AvailableNetworks {
    chain: string;
    networks: string[];
  }

  export function config(): RootConfig {
    return {
      slippagePct: 1,
      availableNetworks: [
        {
          chain: 'ethereum',
          networks: ['optimism'],
        },
      ],
    };
  }
}
