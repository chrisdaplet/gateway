import path from 'path';

import fse from 'fs-extra';

import { logger } from '../../services/logger';

/**
 * Get available Sui networks from template configuration files
 * @returns Array of network names
 */
export function getAvailableSuiNetworks(): string[] {
  const networks: string[] = [];

  // Check for network configs in both dist (runtime) and src (development) directories
  const distPath = path.join(__dirname, '../../templates/chains/sui');
  const srcPath = path.join(__dirname, '../../../src/templates/chains/sui');

  const searchPaths = [distPath, srcPath];

  for (const searchPath of searchPaths) {
    try {
      if (fse.existsSync(searchPath)) {
        const files = fse.readdirSync(searchPath);
        for (const file of files) {
          if (file.endsWith('.yml') || file.endsWith('.yaml')) {
            const networkName = file.replace(/\.(yml|yaml)$/, '');
            if (!networks.includes(networkName)) {
              networks.push(networkName);
            }
          }
        }
      }
    } catch (error) {
      logger.debug(`Could not read Sui networks from ${searchPath}: ${error.message}`);
    }
  }

  // Default to mainnet if no networks found
  if (networks.length === 0) {
    logger.warn('No Sui network configurations found, defaulting to mainnet');
    networks.push('mainnet');
  }

  return networks;
}

/**
 * Convert SUI amount from MIST (smallest unit) to SUI
 * @param mist Amount in MIST (1 SUI = 1e9 MIST)
 * @returns Amount in SUI
 */
export function mistToSui(mist: bigint | number | string): number {
  const mistValue = BigInt(mist);
  return Number(mistValue) / 1e9;
}

/**
 * Convert SUI amount to MIST (smallest unit)
 * @param sui Amount in SUI
 * @returns Amount in MIST (1 SUI = 1e9 MIST)
 */
export function suiToMist(sui: number | string): bigint {
  const suiValue = typeof sui === 'string' ? parseFloat(sui) : sui;
  return BigInt(Math.floor(suiValue * 1e9));
}

/**
 * Validate Sui address format
 * Sui addresses are 64 hex characters prefixed with 0x (total 66 chars)
 * @param address Address to validate
 * @returns True if valid Sui address format
 */
export function isValidSuiAddress(address: string): boolean {
  if (!address) return false;

  // Sui addresses are 0x followed by 64 hex characters
  const suiAddressRegex = /^0x[a-fA-F0-9]{64}$/;
  return suiAddressRegex.test(address);
}

/**
 * Normalize Sui address to standard format
 * Ensures 0x prefix and lowercase hex
 * @param address Address to normalize
 * @returns Normalized address
 */
export function normalizeSuiAddress(address: string): string {
  let normalized = address.toLowerCase();

  // Add 0x prefix if missing
  if (!normalized.startsWith('0x')) {
    normalized = '0x' + normalized;
  }

  // Pad with zeros if necessary (some addresses may be shortened)
  if (normalized.length < 66) {
    const paddingNeeded = 66 - normalized.length;
    normalized = '0x' + '0'.repeat(paddingNeeded) + normalized.slice(2);
  }

  return normalized;
}

/**
 * Format transaction digest for display
 * @param digest Transaction digest
 * @returns Shortened digest for display
 */
export function formatDigest(digest: string): string {
  if (digest.length <= 16) return digest;
  return `${digest.slice(0, 8)}...${digest.slice(-8)}`;
}
