/**
 * Velodrome Slipstream Configuration
 *
 * Velodrome is a Uniswap V3 fork (Slipstream) on Optimism chain
 */

import { ConfigManagerV2 } from '../../services/config-manager-v2';

export namespace VelodromeConfig {
  export interface NetworkConfig {
    allowedSlippage: number;
    ttl: number;
    maximumHops: number;
  }

  export interface Config {
    allowedSlippage: number;
    ttl: number;
    maximumHops: number;
  }

  export const config: Config = {
    allowedSlippage: ConfigManagerV2.getInstance().get('velodrome.allowedSlippage') || 2,
    ttl: ConfigManagerV2.getInstance().get('velodrome.ttl') || 60,
    maximumHops: ConfigManagerV2.getInstance().get('velodrome.maximumHops') || 4,
  };
}
