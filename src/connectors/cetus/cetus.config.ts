import { ConfigManagerV2 } from '../../services/config-manager-v2';

export namespace CetusConfig {
  export interface RootConfig {
    allowedSlippage: number;
    defaultNetwork: string;
  }

  export const config: RootConfig = {
    allowedSlippage: ConfigManagerV2.getInstance().get('cetus.allowedSlippage') || 1,
    defaultNetwork: ConfigManagerV2.getInstance().get('cetus.defaultNetwork') || 'mainnet',
  };
}
