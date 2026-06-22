import {
  BluefinClient,
  Networks,
  MasterInfo,
  GetPositionResponse,
  GetOrderResponse,
  PlaceOrderResponse,
  CancelOrderResponse,
  GetAccountDataResponse,
} from '@bluefin-exchange/bluefin-v2-client';
import { ORDER_SIDE, ORDER_TYPE, ORDER_STATUS, TIME_IN_FORCE } from '@firefly-exchange/library-sui';

import { Sui } from '../../chains/sui/sui';
import { httpErrors } from '../../services/error-handler';
import { logger } from '../../services/logger';

import { BluefinConfig } from './bluefin.config';

// Market info structure
export interface BluefinMarketInfo {
  symbol: string;
  baseAsset: string;
  quoteAsset: string;
  pricePrecision: number;
  quantityPrecision: number;
  minOrderSize: string;
  tickSize: string;
  maxLeverage: number;
}

// Position info structure
export interface BluefinPositionInfo {
  symbol: string;
  side: 'LONG' | 'SHORT' | 'NONE';
  quantity: string;
  entryPrice: string;
  markPrice: string;
  liquidationPrice: string;
  margin: string;
  leverage: string;
  unrealizedPnl: string;
  unrealizedPnlPercent: string;
}

// Order info structure
export interface BluefinOrderInfo {
  id: string;
  symbol: string;
  side: 'BUY' | 'SELL';
  orderType: string;
  price: string;
  quantity: string;
  filledQuantity: string;
  status: string;
  createdAt: number;
  leverage: string;
  reduceOnly: boolean;
}

// Response wrapper type from SDK
interface SDKResponse<T> {
  data: T;
  ok: boolean;
  status: number;
  response: { data: any; message: any; errorCode: any };
}

// Get network config based on network name
function getNetworkConfig(network: string) {
  switch (network.toLowerCase()) {
    case 'mainnet':
      return Networks.PRODUCTION_SUI;
    case 'testnet':
      return Networks.TESTNET_SUI;
    case 'devnet':
      return Networks.DEVNET_SUI;
    default:
      return Networks.PRODUCTION_SUI;
  }
}

export class Bluefin {
  private static _instances: { [key: string]: Bluefin } = {};
  private sui: Sui;
  private clientCache: Map<string, BluefinClient> = new Map();
  public config: BluefinConfig.RootConfig;
  public network: string;
  private networkConfig: any;
  private marketInfoCache: Map<string, BluefinMarketInfo> = new Map();
  private masterInfoCache: MasterInfo | null = null;
  private masterInfoCacheTime: number = 0;

  private constructor() {
    this.config = BluefinConfig.config;
    this.sui = null as any;
  }

  public static async getInstance(network: string): Promise<Bluefin> {
    const key = network;
    if (!Bluefin._instances[key]) {
      const instance = new Bluefin();
      await instance.init(network);
      Bluefin._instances[key] = instance;
    }
    return Bluefin._instances[key];
  }

  private async init(network: string) {
    try {
      this.network = network;
      this.sui = await Sui.getInstance(network);
      this.networkConfig = getNetworkConfig(network);
      logger.info(`Initializing Bluefin connector for network: ${network}`);
    } catch (error) {
      logger.error('Failed to initialize Bluefin:', error);
      throw error;
    }
  }

  /**
   * Get or create a BluefinClient for a specific wallet
   * Clients are cached per wallet address
   */
  async getClient(walletAddress: string): Promise<BluefinClient> {
    const cacheKey = `${this.network}:${walletAddress}`;

    if (this.clientCache.has(cacheKey)) {
      return this.clientCache.get(cacheKey)!;
    }

    try {
      // Get the wallet from Sui
      const wallet = await this.sui.getWallet(walletAddress);
      if (!wallet) {
        throw httpErrors.badRequest(`Wallet not found: ${walletAddress}`);
      }

      // Create Bluefin client with private key
      const client = new BluefinClient(
        true, // isTermAccepted
        this.networkConfig,
        wallet.getSecretKey(), // private key as hex string
        'ED25519', // signature scheme
      );

      // Initialize the client
      await client.init(true); // userOnboarding = true

      this.clientCache.set(cacheKey, client);
      return client;
    } catch (error: any) {
      logger.error(`Failed to create Bluefin client for ${walletAddress}: ${error.message}`);
      throw httpErrors.internalServerError(`Failed to initialize Bluefin client: ${error.message}`);
    }
  }

  /**
   * Get public client (no wallet required) for public data
   */
  private async getPublicClient(): Promise<BluefinClient> {
    const cacheKey = `${this.network}:public`;

    if (this.clientCache.has(cacheKey)) {
      return this.clientCache.get(cacheKey)!;
    }

    try {
      const client = new BluefinClient(true, this.networkConfig);
      await client.init(false); // No user onboarding needed for public data
      this.clientCache.set(cacheKey, client);
      return client;
    } catch (error: any) {
      logger.error(`Failed to create public Bluefin client: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get master info (all markets data)
   */
  async getMasterInfo(): Promise<MasterInfo> {
    const cacheAge = Date.now() - this.masterInfoCacheTime;
    if (this.masterInfoCache && cacheAge < 60000) {
      return this.masterInfoCache;
    }

    try {
      const client = await this.getPublicClient();
      const response = (await client.getMasterInfo()) as SDKResponse<MasterInfo>;

      if (!response.ok) {
        throw new Error(`Failed to get master info: ${response.response?.message || 'Unknown error'}`);
      }

      this.masterInfoCache = response.data;
      this.masterInfoCacheTime = Date.now();

      return response.data;
    } catch (error: any) {
      logger.error(`Failed to get master info: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get available markets
   */
  async getMarkets(): Promise<BluefinMarketInfo[]> {
    try {
      const masterInfo = await this.getMasterInfo();
      const markets: BluefinMarketInfo[] = [];

      for (const marketData of masterInfo.data || []) {
        const exchangeInfo = marketData.exchangeInfo;
        const marketInfo: BluefinMarketInfo = {
          symbol: marketData.symbol,
          baseAsset: exchangeInfo?.baseAssetSymbol || marketData.symbol.replace('-PERP', ''),
          quoteAsset: exchangeInfo?.quoteAssetSymbol || 'USDC',
          pricePrecision: 2,
          quantityPrecision: 4,
          minOrderSize: exchangeInfo?.minOrderSize?.toString() || '0.001',
          tickSize: exchangeInfo?.tickSize?.toString() || '0.01',
          maxLeverage: parseInt(exchangeInfo?.defaultLeverage || '20'),
        };
        markets.push(marketInfo);
        this.marketInfoCache.set(marketData.symbol, marketInfo);
      }

      return markets;
    } catch (error: any) {
      logger.error(`Failed to get markets: ${error.message}`);
      return [];
    }
  }

  /**
   * Get market info by symbol
   */
  async getMarketInfo(symbol: string): Promise<BluefinMarketInfo | null> {
    if (this.marketInfoCache.has(symbol)) {
      return this.marketInfoCache.get(symbol)!;
    }

    // Refresh cache
    await this.getMarkets();
    return this.marketInfoCache.get(symbol) || null;
  }

  /**
   * Get positions for a wallet
   */
  async getPositions(walletAddress: string, symbol?: string): Promise<BluefinPositionInfo[]> {
    try {
      const client = await this.getClient(walletAddress);
      const response = (await client.getUserPosition({ symbol })) as SDKResponse<GetPositionResponse[]>;

      if (!response.ok) {
        throw new Error(`Failed to get positions: ${response.response?.message || 'Unknown error'}`);
      }

      const positions = response.data || [];

      return positions.map((pos) => ({
        symbol: pos.symbol,
        side: pos.side === ORDER_SIDE.BUY ? 'LONG' : pos.side === ORDER_SIDE.SELL ? 'SHORT' : 'NONE',
        quantity: pos.quantity,
        entryPrice: pos.avgEntryPrice,
        markPrice: pos.positionValue,
        liquidationPrice: pos.liquidationPrice,
        margin: pos.margin,
        leverage: pos.leverage,
        unrealizedPnl: pos.unrealizedProfit,
        unrealizedPnlPercent: pos.unrealizedProfitPercent,
      }));
    } catch (error: any) {
      logger.error(`Failed to get positions: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get open orders for a wallet
   */
  async getOpenOrders(walletAddress: string, symbol?: string): Promise<BluefinOrderInfo[]> {
    try {
      const client = await this.getClient(walletAddress);
      const response = (await client.getUserOrders({
        symbol,
        statuses: [ORDER_STATUS.OPEN, ORDER_STATUS.PENDING],
      })) as SDKResponse<GetOrderResponse[]>;

      if (!response.ok) {
        throw new Error(`Failed to get orders: ${response.response?.message || 'Unknown error'}`);
      }

      const orders = response.data || [];

      return orders.map((order) => ({
        id: order.hash,
        symbol: order.symbol,
        side: order.side === ORDER_SIDE.BUY ? 'BUY' : 'SELL',
        orderType: order.orderType,
        price: order.price,
        quantity: order.quantity,
        filledQuantity: order.filledQty,
        status: order.orderStatus,
        createdAt: order.createdAt,
        leverage: order.leverage,
        reduceOnly: order.reduceOnly,
      }));
    } catch (error: any) {
      logger.error(`Failed to get open orders: ${error.message}`);
      throw error;
    }
  }

  /**
   * Place an order
   */
  async placeOrder(
    walletAddress: string,
    symbol: string,
    side: 'BUY' | 'SELL',
    orderType: 'MARKET' | 'LIMIT',
    quantity: number,
    price?: number,
    leverage?: number,
    reduceOnly?: boolean,
    timeInForce?: 'GTC' | 'IOC' | 'FOK',
  ): Promise<PlaceOrderResponse> {
    try {
      const client = await this.getClient(walletAddress);

      const orderSide = side === 'BUY' ? ORDER_SIDE.BUY : ORDER_SIDE.SELL;
      const orderTypeEnum = orderType === 'MARKET' ? ORDER_TYPE.MARKET : ORDER_TYPE.LIMIT;

      // TIME_IN_FORCE enum only has IMMEDIATE_OR_CANCEL and GOOD_TILL_TIME
      let tif: TIME_IN_FORCE;
      switch (timeInForce) {
        case 'IOC':
          tif = TIME_IN_FORCE.IMMEDIATE_OR_CANCEL;
          break;
        // FOK and GTC map to GTT (GOOD_TILL_TIME)
        default:
          tif = TIME_IN_FORCE.GOOD_TILL_TIME;
      }

      const orderParams = {
        symbol,
        side: orderSide,
        orderType: orderTypeEnum,
        quantity,
        price: price || 0,
        leverage: leverage || this.config.defaultLeverage,
        reduceOnly: reduceOnly || false,
        timeInForce: tif,
      };

      const response = (await client.postOrder(orderParams)) as SDKResponse<PlaceOrderResponse>;

      if (!response.ok) {
        throw new Error(`Order placement failed: ${response.response?.message || 'Unknown error'}`);
      }

      return response.data;
    } catch (error: any) {
      logger.error(`Failed to place order: ${error.message}`);
      throw httpErrors.badRequest(`Order placement failed: ${error.message}`);
    }
  }

  /**
   * Cancel an order
   */
  async cancelOrder(
    walletAddress: string,
    symbol: string,
    orderHash: string,
  ): Promise<{ success: boolean; message: string }> {
    try {
      const client = await this.getClient(walletAddress);
      const response = (await client.postCancelOrder({
        symbol,
        hashes: [orderHash],
      })) as SDKResponse<CancelOrderResponse>;

      if (!response.ok) {
        throw new Error(`Order cancellation failed: ${response.response?.message || 'Unknown error'}`);
      }

      return {
        success: response.data.data?.acceptedForCancelling?.length > 0,
        message: response.data.message,
      };
    } catch (error: any) {
      logger.error(`Failed to cancel order: ${error.message}`);
      throw httpErrors.badRequest(`Order cancellation failed: ${error.message}`);
    }
  }

  /**
   * Cancel all orders for a symbol
   */
  async cancelAllOrders(walletAddress: string, symbol?: string): Promise<{ success: boolean; cancelledCount: number }> {
    try {
      const client = await this.getClient(walletAddress);

      if (symbol) {
        const response = (await client.cancelAllOpenOrders(symbol)) as SDKResponse<CancelOrderResponse>;

        if (!response.ok) {
          throw new Error(`Failed to cancel orders: ${response.response?.message || 'Unknown error'}`);
        }

        return {
          success: true,
          cancelledCount: response.data.data?.acceptedForCancelling?.length || 0,
        };
      } else {
        // If no symbol provided, need to cancel for each market
        const markets = await this.getMarkets();
        let totalCancelled = 0;

        for (const market of markets) {
          try {
            const response = (await client.cancelAllOpenOrders(market.symbol)) as SDKResponse<CancelOrderResponse>;
            if (response.ok) {
              totalCancelled += response.data.data?.acceptedForCancelling?.length || 0;
            }
          } catch (e) {
            // Continue with other markets
          }
        }

        return { success: true, cancelledCount: totalCancelled };
      }
    } catch (error: any) {
      logger.error(`Failed to cancel all orders: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get account balance
   */
  async getAccountBalance(walletAddress: string): Promise<{
    availableBalance: string;
    totalBalance: string;
    marginUsed: string;
  }> {
    try {
      const client = await this.getClient(walletAddress);
      const response = (await client.getUserAccountData()) as SDKResponse<GetAccountDataResponse>;

      if (!response.ok) {
        throw new Error(`Failed to get account data: ${response.response?.message || 'Unknown error'}`);
      }

      const accountData = response.data;

      return {
        availableBalance: accountData.freeCollateral?.toString() || '0',
        totalBalance: accountData.accountValue?.toString() || '0',
        marginUsed: accountData.totalPositionMargin?.toString() || '0',
      };
    } catch (error: any) {
      logger.error(`Failed to get account balance: ${error.message}`);
      throw error;
    }
  }

  /**
   * Adjust leverage for a position
   */
  async adjustLeverage(walletAddress: string, symbol: string, leverage: number): Promise<{ success: boolean }> {
    try {
      const client = await this.getClient(walletAddress);
      await client.adjustLeverage({
        symbol,
        leverage,
      });
      return { success: true };
    } catch (error: any) {
      logger.error(`Failed to adjust leverage: ${error.message}`);
      throw httpErrors.badRequest(`Leverage adjustment failed: ${error.message}`);
    }
  }

  /**
   * Get funding rate for a symbol
   */
  async getFundingRate(symbol: string): Promise<{
    symbol: string;
    fundingRate: string;
    nextFundingTime: number;
  }> {
    try {
      const client = await this.getPublicClient();
      const response = await client.getMarketFundingRate(symbol);

      if (!response.ok) {
        throw new Error(`Failed to get funding rate: ${response.response?.message || 'Unknown error'}`);
      }

      const fundingData = response.data;

      return {
        symbol,
        fundingRate: fundingData?.fundingRate?.toString() || '0',
        nextFundingTime: fundingData?.nextTime || Date.now() + 3600000,
      };
    } catch (error: any) {
      logger.error(`Failed to get funding rate: ${error.message}`);
      throw error;
    }
  }

  getSui(): Sui {
    return this.sui;
  }

  clearCache(): void {
    this.marketInfoCache.clear();
    this.masterInfoCache = null;
    this.clientCache.clear();
  }

  async close(): Promise<void> {
    this.clearCache();
    if (this.network in Bluefin._instances) {
      delete Bluefin._instances[this.network];
    }
  }

  public static disconnectAll(): void {
    Bluefin._instances = {};
  }
}
