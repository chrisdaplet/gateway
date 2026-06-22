import { ConfigManagerV2 } from '../../services/config-manager-v2';

import { getAvailableSuiNetworks } from './sui.utils';

export interface SuiNetworkConfig {
  chainID: string;
  nodeURL: string;
  nativeCurrencySymbol: string;
  geckoId: string;
  swapProvider?: string;
  defaultGasBudget: number;
  confirmRetryInterval: number;
  confirmRetryCount: number;
}

export interface SuiChainConfig {
  defaultNetwork: string;
  defaultWallet: string;
}

// Export available networks
export const networks = getAvailableSuiNetworks();

export function getSuiNetworkConfig(network: string): SuiNetworkConfig {
  const namespaceId = `sui-${network}`;
  return {
    chainID: ConfigManagerV2.getInstance().get(namespaceId + '.chainID'),
    nodeURL: ConfigManagerV2.getInstance().get(namespaceId + '.nodeURL'),
    nativeCurrencySymbol: ConfigManagerV2.getInstance().get(namespaceId + '.nativeCurrencySymbol'),
    geckoId: ConfigManagerV2.getInstance().get(namespaceId + '.geckoId'),
    swapProvider: ConfigManagerV2.getInstance().get(namespaceId + '.swapProvider'),
    defaultGasBudget: ConfigManagerV2.getInstance().get(namespaceId + '.defaultGasBudget'),
    confirmRetryInterval: ConfigManagerV2.getInstance().get(namespaceId + '.confirmRetryInterval'),
    confirmRetryCount: ConfigManagerV2.getInstance().get(namespaceId + '.confirmRetryCount'),
  };
}

export function getSuiChainConfig(): SuiChainConfig {
  return {
    defaultNetwork: ConfigManagerV2.getInstance().get('sui.defaultNetwork'),
    defaultWallet: ConfigManagerV2.getInstance().get('sui.defaultWallet'),
  };
}
