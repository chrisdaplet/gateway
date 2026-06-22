import crypto from 'crypto';

import { SuiClient, getFullnodeUrl } from '@mysten/sui/client';
import { Ed25519Keypair } from '@mysten/sui/keypairs/ed25519';
import { Transaction } from '@mysten/sui/transactions';
import fse from 'fs-extra';

import { ConfigManagerCertPassphrase } from '../../services/config-manager-cert-passphrase';
import { logger } from '../../services/logger';
import { TokenService } from '../../services/token-service';
import { Token } from '../../tokens/types';
import { getSafeWalletFilePath } from '../../wallet/utils';

import { SuiNetworkConfig, getSuiNetworkConfig, getSuiChainConfig } from './sui.config';
import { mistToSui, suiToMist, isValidSuiAddress, normalizeSuiAddress } from './sui.utils';

// SUI type for native token
const SUI_TYPE = '0x2::sui::SUI';

// Transaction status codes
enum TransactionResponseStatusCode {
  FAILED = -1,
  UNCONFIRMED = 0,
  CONFIRMED = 1,
}

export class Sui {
  public client: SuiClient;
  public network: string;
  public nativeTokenSymbol: string;

  public config: SuiNetworkConfig;

  private static _instances: { [name: string]: Sui };

  private constructor(network: string) {
    this.network = network;
    this.config = getSuiNetworkConfig(network);
    this.nativeTokenSymbol = this.config.nativeCurrencySymbol;

    // Initialize Sui client
    const nodeURL = this.config.nodeURL || getFullnodeUrl(network as 'mainnet' | 'testnet' | 'devnet');
    logger.info(`Initializing Sui connector for network: ${this.network}, RPC URL: ${nodeURL}`);

    this.client = new SuiClient({ url: nodeURL });
  }

  public static async getInstance(network: string): Promise<Sui> {
    if (!Sui._instances) {
      Sui._instances = {};
    }
    if (!Sui._instances[network]) {
      const instance = new Sui(network);
      // Add to instances BEFORE init() to prevent duplicates
      Sui._instances[network] = instance;
      await instance.init();
    }
    return Sui._instances[network];
  }

  private async init(): Promise<void> {
    try {
      // Verify connection by fetching latest checkpoint
      const checkpoint = await this.client.getLatestCheckpointSequenceNumber();
      logger.info(`Sui ${this.network} connected. Latest checkpoint: ${checkpoint}`);
    } catch (e) {
      logger.error(`Failed to initialize Sui ${this.network}: ${e}`);
      throw e;
    }
  }

  /**
   * Get the token list from TokenService
   */
  async getTokenList(): Promise<Token[]> {
    return await TokenService.getInstance().loadTokenList('sui', this.network);
  }

  /**
   * Get token by symbol or address
   */
  async getToken(addressOrSymbol: string): Promise<Token | null> {
    const tokenList = await this.getTokenList();

    // First try to find by symbol (case-insensitive)
    const normalizedSearch = addressOrSymbol.toUpperCase().trim();
    let token = tokenList.find((t) => t.symbol.toUpperCase().trim() === normalizedSearch);

    // If not found by symbol, try to find by address
    if (!token) {
      token = tokenList.find((t) => t.address.toLowerCase() === addressOrSymbol.toLowerCase());
    }

    // If still not found and it looks like a Sui type, create a placeholder
    if (!token && addressOrSymbol.includes('::')) {
      try {
        // Fetch coin metadata from chain
        const metadata = await this.client.getCoinMetadata({ coinType: addressOrSymbol });
        if (metadata) {
          token = {
            address: addressOrSymbol,
            symbol: metadata.symbol || `UNKNOWN_${addressOrSymbol.slice(0, 8)}`,
            name: metadata.name || addressOrSymbol,
            decimals: metadata.decimals,
          };
        }
      } catch (e) {
        logger.debug(`Could not fetch metadata for ${addressOrSymbol}: ${e.message}`);
        return null;
      }
    }

    return token || null;
  }

  /**
   * Get keypair from private key (base64 or hex encoded)
   */
  getKeypairFromPrivateKey(privateKey: string): Ed25519Keypair {
    // Try to decode as base64 first (Sui wallet format)
    try {
      // Check if it's a bech32 format (suiprivkey1...)
      if (privateKey.startsWith('suiprivkey')) {
        return Ed25519Keypair.fromSecretKey(privateKey);
      }

      // Try base64 (32-byte secret key)
      const secretKey = new Uint8Array(Buffer.from(privateKey, 'base64'));
      if (secretKey.length === 32) {
        return Ed25519Keypair.fromSecretKey(secretKey);
      }

      // Try hex format
      const hexKey = privateKey.startsWith('0x') ? privateKey.slice(2) : privateKey;
      const hexSecretKey = new Uint8Array(Buffer.from(hexKey, 'hex'));
      if (hexSecretKey.length === 32) {
        return Ed25519Keypair.fromSecretKey(hexSecretKey);
      }

      throw new Error('Invalid private key format');
    } catch (e) {
      throw new Error(`Failed to parse Sui private key: ${e.message}`);
    }
  }

  /**
   * Validate Sui address format
   */
  public static validateAddress(address: string): string {
    if (!isValidSuiAddress(address)) {
      throw new Error(`Invalid Sui address format: ${address}`);
    }
    return normalizeSuiAddress(address);
  }

  /**
   * Get wallet keypair from stored encrypted key
   */
  async getWallet(address: string): Promise<Ed25519Keypair> {
    try {
      const validatedAddress = Sui.validateAddress(address);
      const safeWalletPath = getSafeWalletFilePath('sui', validatedAddress);

      const encryptedPrivateKey: string = await fse.readFile(safeWalletPath, 'utf8');

      const walletKey = ConfigManagerCertPassphrase.readWalletKey();
      if (!walletKey) {
        throw new Error('missing wallet encryption key');
      }
      const decrypted = await this.decrypt(encryptedPrivateKey, walletKey);

      return this.getKeypairFromPrivateKey(decrypted);
    } catch (error) {
      if (error.message.includes('Invalid Sui address')) {
        throw error;
      }
      if (error.code === 'ENOENT') {
        throw new Error(`Wallet not found for address: ${address}`);
      }
      throw error;
    }
  }

  /**
   * Get public key/address for a wallet
   */
  async getPublicKey(address: string): Promise<string> {
    const validatedAddress = Sui.validateAddress(address);
    return validatedAddress;
  }

  /**
   * Encrypt a secret using AES-256-CTR
   */
  async encrypt(secret: string, password: string): Promise<string> {
    const algorithm = 'aes-256-ctr';
    const iv = crypto.randomBytes(16);
    const salt = crypto.randomBytes(32);
    const key = crypto.pbkdf2Sync(password, new Uint8Array(salt), 5000, 32, 'sha512');
    const cipher = crypto.createCipheriv(algorithm, new Uint8Array(key), new Uint8Array(iv));

    const encryptedBuffers = [
      new Uint8Array(cipher.update(new Uint8Array(Buffer.from(secret)))),
      new Uint8Array(cipher.final()),
    ];
    const encrypted = Buffer.concat(encryptedBuffers);

    return JSON.stringify({
      algorithm,
      iv: iv.toJSON(),
      salt: salt.toJSON(),
      encrypted: encrypted.toJSON(),
    });
  }

  /**
   * Decrypt a secret using AES-256-CTR
   */
  async decrypt(encryptedSecret: string, password: string): Promise<string> {
    const hash = JSON.parse(encryptedSecret);
    const salt = new Uint8Array(Buffer.from(hash.salt, 'utf8'));
    const iv = new Uint8Array(Buffer.from(hash.iv, 'utf8'));

    const key = crypto.pbkdf2Sync(password, salt, 5000, 32, 'sha512');

    const decipher = crypto.createDecipheriv(hash.algorithm, new Uint8Array(key), iv);

    const decryptedBuffers = [
      new Uint8Array(decipher.update(new Uint8Array(Buffer.from(hash.encrypted, 'hex')))),
      new Uint8Array(decipher.final()),
    ];
    const decrypted = Buffer.concat(decryptedBuffers);

    return decrypted.toString();
  }

  /**
   * Get SUI balance for an address
   */
  async getSuiBalance(address: string): Promise<number> {
    const validatedAddress = Sui.validateAddress(address);
    const balance = await this.client.getBalance({
      owner: validatedAddress,
      coinType: SUI_TYPE,
    });
    return mistToSui(balance.totalBalance);
  }

  /**
   * Get all token balances for an address
   */
  async getBalances(address: string, tokens?: string[]): Promise<Record<string, number>> {
    const validatedAddress = Sui.validateAddress(address);
    const balances: Record<string, number> = {};

    // Always get SUI balance
    const effectiveSymbols = tokens && tokens.length === 0 ? undefined : tokens;
    if (!effectiveSymbols || effectiveSymbols.some((s) => s.toUpperCase() === 'SUI')) {
      balances['SUI'] = await this.getSuiBalance(validatedAddress);
    }

    // Return early if only SUI was requested
    if (effectiveSymbols && effectiveSymbols.length === 1 && effectiveSymbols[0].toUpperCase() === 'SUI') {
      return balances;
    }

    // Get all coin balances
    const allBalances = await this.client.getAllBalances({ owner: validatedAddress });
    const tokenList = await this.getTokenList();

    // Process coin balances
    for (const coinBalance of allBalances) {
      if (coinBalance.coinType === SUI_TYPE) continue; // Already handled

      // Find token info
      const tokenInfo = tokenList.find((t) => t.address === coinBalance.coinType);

      if (tokenInfo) {
        const balance = Number(coinBalance.totalBalance) / Math.pow(10, tokenInfo.decimals);

        // Filter by requested tokens if specified
        if (effectiveSymbols) {
          if (
            effectiveSymbols.some(
              (s) => s.toUpperCase() === tokenInfo.symbol.toUpperCase() || s === coinBalance.coinType,
            )
          ) {
            balances[tokenInfo.symbol] = balance;
          }
        } else if (balance > 0) {
          // Include all non-zero balances
          balances[tokenInfo.symbol] = balance;
        }
      }
    }

    // Set 0 balances for requested but not found tokens
    if (effectiveSymbols) {
      for (const symbol of effectiveSymbols) {
        if (!(symbol in balances) && symbol.toUpperCase() !== 'SUI') {
          balances[symbol] = 0;
        }
      }
    }

    return balances;
  }

  /**
   * Get transaction details by digest
   */
  async getTransaction(digest: string): Promise<any> {
    return await this.client.getTransactionBlock({
      digest,
      options: {
        showEffects: true,
        showEvents: true,
        showInput: true,
        showBalanceChanges: true,
      },
    });
  }

  /**
   * Get transaction status code
   */
  async getTransactionStatusCode(txData: any): Promise<TransactionResponseStatusCode> {
    if (!txData) {
      return TransactionResponseStatusCode.UNCONFIRMED;
    }

    const effects = txData.effects;
    if (!effects) {
      return TransactionResponseStatusCode.UNCONFIRMED;
    }

    if (effects.status?.status === 'success') {
      return TransactionResponseStatusCode.CONFIRMED;
    } else if (effects.status?.status === 'failure') {
      return TransactionResponseStatusCode.FAILED;
    }

    return TransactionResponseStatusCode.UNCONFIRMED;
  }

  /**
   * Get current checkpoint number (equivalent to block number)
   */
  async getCurrentBlockNumber(): Promise<number> {
    const checkpoint = await this.client.getLatestCheckpointSequenceNumber();
    return parseInt(checkpoint);
  }

  /**
   * Estimate gas for a transaction
   */
  async estimateGas(_tx?: Transaction): Promise<number> {
    // Return default gas budget in SUI
    return mistToSui(this.config.defaultGasBudget);
  }

  /**
   * Execute and confirm a transaction
   */
  async signAndExecuteTransaction(
    tx: Transaction,
    signer: Ed25519Keypair,
    gasBudget?: number,
  ): Promise<{ digest: string; fee: number }> {
    // Set gas budget
    const budget = gasBudget || this.config.defaultGasBudget;
    tx.setGasBudget(budget);

    // Sign and execute
    const result = await this.client.signAndExecuteTransaction({
      transaction: tx,
      signer,
      options: {
        showEffects: true,
        showBalanceChanges: true,
      },
    });

    // Wait for confirmation
    const confirmedTx = await this.client.waitForTransaction({
      digest: result.digest,
      options: {
        showEffects: true,
        showBalanceChanges: true,
      },
    });

    // Calculate fee from gas used
    const gasUsed = confirmedTx.effects?.gasUsed;
    let fee = 0;
    if (gasUsed) {
      const computationCost = BigInt(gasUsed.computationCost || 0);
      const storageCost = BigInt(gasUsed.storageCost || 0);
      const storageRebate = BigInt(gasUsed.storageRebate || 0);
      fee = mistToSui(computationCost + storageCost - storageRebate);
    }

    return {
      digest: result.digest,
      fee,
    };
  }

  /**
   * Confirm a transaction by digest
   */
  async confirmTransaction(digest: string, timeout: number = 30000): Promise<{ confirmed: boolean; txData?: any }> {
    try {
      const txData = await this.client.waitForTransaction({
        digest,
        timeout,
        options: {
          showEffects: true,
          showBalanceChanges: true,
        },
      });

      const status = txData.effects?.status?.status;
      const confirmed = status === 'success';

      if (!confirmed && status === 'failure') {
        logger.error(`Transaction ${digest} failed: ${txData.effects?.status?.error}`);
      }

      return { confirmed, txData };
    } catch (error) {
      logger.error(`Failed to confirm transaction ${digest}: ${error.message}`);
      return { confirmed: false };
    }
  }

  /**
   * Extract balance changes from a transaction
   */
  async extractBalanceChangesAndFee(
    digest: string,
    owner: string,
    tokens: string[],
  ): Promise<{ balanceChanges: number[]; fee: number }> {
    const txData = await this.getTransaction(digest);

    if (!txData) {
      throw new Error(`Transaction ${digest} not found`);
    }

    // Calculate fee
    const gasUsed = txData.effects?.gasUsed;
    let fee = 0;
    if (gasUsed) {
      const computationCost = BigInt(gasUsed.computationCost || 0);
      const storageCost = BigInt(gasUsed.storageCost || 0);
      const storageRebate = BigInt(gasUsed.storageRebate || 0);
      fee = mistToSui(computationCost + storageCost - storageRebate);
    }

    // Extract balance changes
    const balanceChanges = txData.balanceChanges || [];
    const tokenList = await this.getTokenList();
    const normalizedOwner = Sui.validateAddress(owner);

    const changes = tokens.map((token) => {
      // Find the coin type for this token
      let coinType: string;
      if (token.toUpperCase() === 'SUI') {
        coinType = SUI_TYPE;
      } else {
        const tokenInfo = tokenList.find((t) => t.symbol.toUpperCase() === token.toUpperCase() || t.address === token);
        coinType = tokenInfo?.address || token;
      }

      // Find balance change for this token and owner
      const change = balanceChanges.find(
        (bc: any) => bc.coinType === coinType && bc.owner?.AddressOwner === normalizedOwner,
      );

      if (!change) return 0;

      // Get decimals
      const tokenInfo = tokenList.find((t) => t.address === coinType);
      const decimals = coinType === SUI_TYPE ? 9 : tokenInfo?.decimals || 9;

      return Number(change.amount) / Math.pow(10, decimals);
    });

    return { balanceChanges: changes, fee };
  }

  /**
   * Validate Sui private key format
   */
  public static validateSuiPrivateKey(secretKey: string): boolean {
    try {
      // Try bech32 format
      if (secretKey.startsWith('suiprivkey')) {
        Ed25519Keypair.fromSecretKey(secretKey);
        return true;
      }

      // Try base64 format (32 bytes)
      const base64Key = new Uint8Array(Buffer.from(secretKey, 'base64'));
      if (base64Key.length === 32) {
        Ed25519Keypair.fromSecretKey(base64Key);
        return true;
      }

      // Try hex format
      const hexKey = secretKey.startsWith('0x') ? secretKey.slice(2) : secretKey;
      const hexSecretKey = new Uint8Array(Buffer.from(hexKey, 'hex'));
      if (hexSecretKey.length === 32) {
        Ed25519Keypair.fromSecretKey(hexSecretKey);
        return true;
      }

      return false;
    } catch {
      return false;
    }
  }

  /**
   * Get example wallet address for documentation
   */
  public static async getWalletAddressExample(): Promise<string> {
    const chainConfig = getSuiChainConfig();
    return chainConfig.defaultWallet;
  }

  /**
   * Close instance
   */
  async close(): Promise<void> {
    if (this.network in Sui._instances) {
      delete Sui._instances[this.network];
    }
  }

  /**
   * Disconnect all instances
   */
  public static disconnectAll(): void {
    if (Sui._instances) {
      Sui._instances = {};
    }
  }
}
