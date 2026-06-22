import { ConfigManagerV2 } from '../../services/config-manager-v2';

export namespace BluefinConfig {
  export interface MarketInfo {
    symbol: string;
    baseAsset: string;
    quoteAsset: string;
    pricePrecision: number;
    quantityPrecision: number;
    minOrderSize: number;
    tickSize: number;
  }

  export interface RootConfig {
    tradingAccountType: string;
    maxLeverage: number;
    defaultLeverage: number;
    orderTimeInForce: string;
  }

  export const config: RootConfig = {
    tradingAccountType: ConfigManagerV2.getInstance().get('bluefin.tradingAccountType') || 'cross',
    maxLeverage: ConfigManagerV2.getInstance().get('bluefin.maxLeverage') || 20,
    defaultLeverage: ConfigManagerV2.getInstance().get('bluefin.defaultLeverage') || 5,
    orderTimeInForce: ConfigManagerV2.getInstance().get('bluefin.orderTimeInForce') || 'GTC',
  };
}
