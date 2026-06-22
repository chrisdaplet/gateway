/**
 * Aerodrome Slipstream Open Position Route
 * Based on Uniswap V3 architecture
 */

import { Contract, BigNumber, utils } from 'ethers';
import { CurrencyAmount, Percent } from '@uniswap/sdk-core';
import { Position, NonfungiblePositionManager, MintOptions, nearestUsableTick, Pool, TickMath } from '@uniswap/v3-sdk';
import { FastifyPluginAsync } from 'fastify';
import JSBI from 'jsbi';

// Default gas limit for CLMM open position operations
const CLMM_OPEN_POSITION_GAS_LIMIT = 600000;

import { Ethereum } from '../../../chains/ethereum/ethereum';
import {
  OpenPositionRequestType,
  OpenPositionRequest,
  OpenPositionResponseType,
  OpenPositionResponse,
} from '../../../schemas/clmm-schema';
import { httpErrors } from '../../../services/error-handler';
import { logger } from '../../../services/logger';
import { Aerodrome } from '../aerodrome';
import { AerodromeConfig } from '../aerodrome.config';
import { AERODROME_CONTRACTS, POOL_ABI } from '../aerodrome.contracts';

function formatTokenAmount(amount: string, decimals: number): number {
  return Number(amount) / Math.pow(10, decimals);
}

export async function openPosition(
  network: string,
  walletAddress: string,
  lowerPrice: number,
  upperPrice: number,
  poolAddress: string,
  baseTokenAmount?: number,
  quoteTokenAmount?: number,
  slippagePct: number = 2,
): Promise<OpenPositionResponseType> {
  // Validate essential parameters
  if (!lowerPrice || !upperPrice || !poolAddress || (baseTokenAmount === undefined && quoteTokenAmount === undefined)) {
    throw httpErrors.badRequest('Missing required parameters');
  }

  // Get Aerodrome and Ethereum instances
  const aerodrome = await Aerodrome.getInstance(network);
  const ethereum = aerodrome.getEthereum();

  // Get pool information
  const poolInfo = await aerodrome.getPoolInfo(poolAddress);
  if (!poolInfo) {
    throw httpErrors.notFound(`Pool not found: ${poolAddress}`);
  }

  logger.info(`Pool info: ${JSON.stringify(poolInfo)}`);

  // Get tokens in their actual pool ordering (token0, token1)
  const token0Obj = await aerodrome.getToken(poolInfo.token0);
  const token1Obj = await aerodrome.getToken(poolInfo.token1);

  if (!token0Obj || !token1Obj) {
    throw httpErrors.badRequest('Token information not found for pool');
  }

  // Determine which is base (WETH/ETH) and which is quote
  // Following same logic as poolInfo route
  const isToken0Base = token0Obj.symbol === 'WETH' || token0Obj.symbol === 'ETH';
  const baseTokenObj = isToken0Base ? token0Obj : token1Obj;
  const quoteTokenObj = isToken0Base ? token1Obj : token0Obj;

  logger.info(`Token ordering: base=${baseTokenObj.symbol} (isToken0Base: ${isToken0Base}), quote=${quoteTokenObj.symbol}`);

  // Get the wallet
  const wallet = await ethereum.getWallet(walletAddress);
  if (!wallet) {
    throw httpErrors.badRequest('Wallet not found');
  }

  // Calculate slippage tolerance
  const slippageTolerance = new Percent(Math.floor(slippagePct * 100), 10000);

  // Get pool contract for current state
  const poolContract = new Contract(poolAddress, POOL_ABI, ethereum.provider);
  const [slot0, liquidity, tickSpacingFromContract] = await Promise.all([
    poolContract.slot0(),
    poolContract.liquidity(),
    poolContract.tickSpacing(),
  ]);
  const tickSpacing = tickSpacingFromContract;

  logger.info(`Current pool tick: ${slot0.tick}, sqrtPriceX96: ${slot0.sqrtPriceX96.toString()}, tickSpacing: ${tickSpacing}`);

  // Map tick spacing to Uniswap V3 SDK compatible fee tiers
  // tickSpacing 1 → fee 100, 10 → fee 500, 60 → fee 3000, 200 → fee 10000
  const tickSpacingToFee: { [key: number]: number } = {
    1: 100,
    10: 500,
    50: 500,    // closest match
    60: 3000,
    100: 3000,  // closest match
    200: 10000,
  };
  const sdkFee = tickSpacingToFee[tickSpacing] || 10000;

  // Create pool object with standard fee for SDK compatibility
  // Note: Pool expects tokens in order token0, token1 (by address comparison)
  const pool = new Pool(
    token0Obj,
    token1Obj,
    sdkFee,
    slot0.sqrtPriceX96.toString(),
    liquidity.toString(),
    slot0.tick,
    [],
  );

  // Convert prices to ticks
  // Note: User provides price as "quote per base" (e.g., 3000 VIRTUAL per 1 WETH)
  // Pool internally uses token1/token0 where token0/token1 is determined by address ordering

  // Pool price is token1/token0
  // If WETH is token0: poolPrice = VIRTUAL/WETH, same as user price
  // If WETH is token1: poolPrice = WETH/VIRTUAL = 1/userPrice
  const priceToTickWithDecimals = (humanPrice: number): number => {
    // If WETH (base) is token0, then user's price (quote/base) matches pool price (token1/token0)
    // If WETH (base) is token1, then pool price is inverse of user's price
    const poolPrice = isToken0Base ? humanPrice : (1 / humanPrice);
    const rawPrice = poolPrice * Math.pow(10, token1Obj.decimals - token0Obj.decimals);
    return Math.floor(Math.log(rawPrice) / Math.log(1.0001));
  };

  let lowerTick = priceToTickWithDecimals(lowerPrice);
  let upperTick = priceToTickWithDecimals(upperPrice);

  // If base is token1 (not token0), the tick relationship to price is inverted
  // So we swap lower and upper ticks
  if (!isToken0Base) {
    [lowerTick, upperTick] = [upperTick, lowerTick];
  }

  logger.info(`Current tick: ${slot0.tick}, Calculated ticks - Lower: ${lowerTick}, Upper: ${upperTick}`);

  // Ensure ticks are on valid tick spacing boundaries
  lowerTick = nearestUsableTick(lowerTick, tickSpacing);
  upperTick = nearestUsableTick(upperTick, tickSpacing);

  // Ensure lower < upper
  if (lowerTick >= upperTick) {
    throw httpErrors.badRequest('Lower price must be less than upper price');
  }

  // Calculate token amounts for the position
  // Map user's base/quote amounts to pool's token0/token1 amounts
  let token0Amount = CurrencyAmount.fromRawAmount(token0Obj, 0);
  let token1Amount = CurrencyAmount.fromRawAmount(token1Obj, 0);

  // baseTokenAmount goes to the base token, quoteTokenAmount goes to the quote token
  // Map these to token0/token1 based on which is which
  if (baseTokenAmount !== undefined) {
    const baseAmountRaw = Math.floor(baseTokenAmount * Math.pow(10, baseTokenObj.decimals));
    if (isToken0Base) {
      token0Amount = CurrencyAmount.fromRawAmount(token0Obj, JSBI.BigInt(baseAmountRaw.toString()));
    } else {
      token1Amount = CurrencyAmount.fromRawAmount(token1Obj, JSBI.BigInt(baseAmountRaw.toString()));
    }
  }

  if (quoteTokenAmount !== undefined) {
    const quoteAmountRaw = Math.floor(quoteTokenAmount * Math.pow(10, quoteTokenObj.decimals));
    if (isToken0Base) {
      token1Amount = CurrencyAmount.fromRawAmount(token1Obj, JSBI.BigInt(quoteAmountRaw.toString()));
    } else {
      token0Amount = CurrencyAmount.fromRawAmount(token0Obj, JSBI.BigInt(quoteAmountRaw.toString()));
    }
  }

  // Create the position
  const position = Position.fromAmounts({
    pool,
    tickLower: lowerTick,
    tickUpper: upperTick,
    amount0: token0Amount.quotient,
    amount1: token1Amount.quotient,
    useFullPrecision: true,
  });

  // Get the mintOptions for creating the position
  const mintOptions: MintOptions = {
    recipient: walletAddress,
    deadline: Math.floor(Date.now() / 1000) + 60 * 20,
    slippageTolerance,
  };

  logger.info('Creating position with parameters:');
  logger.info(`  Token0: ${token0Obj.symbol} (${token0Obj.address})`);
  logger.info(`  Token1: ${token1Obj.symbol} (${token1Obj.address})`);
  logger.info(`  Fee: ${pool.fee}`);
  logger.info(`  Tick Lower: ${lowerTick}`);
  logger.info(`  Tick Upper: ${upperTick}`);
  logger.info(`  Amount0: ${position.amount0.toSignificant(18)}`);
  logger.info(`  Amount1: ${position.amount1.toSignificant(18)}`);
  logger.info(`  Liquidity: ${position.liquidity.toString()}`);

  const { calldata, value } = NonfungiblePositionManager.addCallParameters(position, mintOptions);

  logger.info(`  Value (ETH): ${value}`);
  logger.info(`  Recipient: ${walletAddress}`);
  logger.info(`  Deadline: ${mintOptions.deadline}`);

  // Get position manager address
  const positionManagerAddress = aerodrome.getPositionManagerAddress();

  // Check token0 allowance if needed
  if (!token0Amount.equalTo(0)) {
    const token0Contract = ethereum.getContract(token0Obj.address, wallet);
    const allowance0 = await ethereum.getERC20Allowance(
      token0Contract,
      wallet,
      positionManagerAddress,
      token0Obj.decimals,
    );

    const currentAllowance0 = BigNumber.from(allowance0.value);
    const requiredAmount0 = BigNumber.from(token0Amount.quotient.toString());

    logger.info(`${token0Obj.symbol} allowance: ${formatTokenAmount(currentAllowance0.toString(), token0Obj.decimals)}`);
    logger.info(`${token0Obj.symbol} required: ${formatTokenAmount(requiredAmount0.toString(), token0Obj.decimals)}`);

    if (currentAllowance0.lt(requiredAmount0)) {
      throw httpErrors.badRequest(
        `Insufficient ${token0Obj.symbol} allowance. Please approve at least ${formatTokenAmount(requiredAmount0.toString(), token0Obj.decimals)} ${token0Obj.symbol} (${token0Obj.address}) for the Position Manager (${positionManagerAddress})`,
      );
    }
  }

  // Check token1 allowance if needed
  if (!token1Amount.equalTo(0)) {
    const token1Contract = ethereum.getContract(token1Obj.address, wallet);
    const allowance1 = await ethereum.getERC20Allowance(
      token1Contract,
      wallet,
      positionManagerAddress,
      token1Obj.decimals,
    );

    const currentAllowance1 = BigNumber.from(allowance1.value);
    const requiredAmount1 = BigNumber.from(token1Amount.quotient.toString());

    logger.info(`${token1Obj.symbol} allowance: ${formatTokenAmount(currentAllowance1.toString(), token1Obj.decimals)}`);
    logger.info(`${token1Obj.symbol} required: ${formatTokenAmount(requiredAmount1.toString(), token1Obj.decimals)}`);

    if (currentAllowance1.lt(requiredAmount1)) {
      throw httpErrors.badRequest(
        `Insufficient ${token1Obj.symbol} allowance. Please approve at least ${formatTokenAmount(requiredAmount1.toString(), token1Obj.decimals)} ${token1Obj.symbol} (${token1Obj.address}) for the Position Manager (${positionManagerAddress})`,
      );
    }
  }

  // Create position manager contract with multicall interface
  const positionManager = new Contract(
    positionManagerAddress,
    [
      {
        inputs: [{ internalType: 'bytes[]', name: 'data', type: 'bytes[]' }],
        name: 'multicall',
        outputs: [{ internalType: 'bytes[]', name: 'results', type: 'bytes[]' }],
        stateMutability: 'payable',
        type: 'function',
      },
    ],
    wallet,
  );

  // Create the position
  logger.info('Sending transaction to create position...');
  logger.info(`Calldata length: ${calldata.length}`);
  logger.info(`Value: ${value.toString()}`);

  let tx;
  try {
    const txParams = await ethereum.prepareGasOptions(undefined, CLMM_OPEN_POSITION_GAS_LIMIT);
    txParams.value = BigNumber.from(value.toString());
    tx = await positionManager.multicall([calldata], txParams);
  } catch (txError: any) {
    logger.error('Transaction failed:', txError);
    throw txError;
  }

  // Wait for transaction confirmation
  const receipt = await ethereum.handleTransactionExecution(tx);

  // Find the NFT ID from the transaction logs
  let positionId = '';
  for (const log of receipt.logs) {
    if (
      log.address.toLowerCase() === positionManagerAddress.toLowerCase() &&
      log.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef' &&
      log.topics[1] === '0x0000000000000000000000000000000000000000000000000000000000000000'
    ) {
      positionId = BigNumber.from(log.topics[3]).toString();
      break;
    }
  }

  // Calculate gas fee
  const gasFee = formatTokenAmount(receipt.gasUsed.mul(receipt.effectiveGasPrice).toString(), 18);

  // Calculate actual token amounts added (token0 and token1 amounts from position)
  const actualToken0Amount = formatTokenAmount(position.amount0.quotient.toString(), token0Obj.decimals);
  const actualToken1Amount = formatTokenAmount(position.amount1.quotient.toString(), token1Obj.decimals);

  // Map token0/token1 amounts to base/quote amounts based on which is base
  const baseAmountAdded = isToken0Base ? actualToken0Amount : actualToken1Amount;
  const quoteAmountAdded = isToken0Base ? actualToken1Amount : actualToken0Amount;

  return {
    signature: receipt.transactionHash,
    status: receipt.status,
    data: {
      fee: gasFee,
      positionAddress: positionId,
      positionRent: 0,
      baseTokenAmountAdded: baseAmountAdded,
      quoteTokenAmountAdded: quoteAmountAdded,
    },
  };
}

export const openPositionRoute: FastifyPluginAsync = async (fastify) => {
  await fastify.register(require('@fastify/sensible'));

  const walletAddressExample = await Ethereum.getWalletAddressExample();

  fastify.post<{
    Body: OpenPositionRequestType;
    Reply: OpenPositionResponseType;
  }>(
    '/open-position',
    {
      schema: {
        description: 'Open a new liquidity position in an Aerodrome Slipstream pool',
        tags: ['/connector/aerodrome'],
        body: {
          ...OpenPositionRequest,
          properties: {
            ...OpenPositionRequest.properties,
            network: { type: 'string', default: 'base' },
            walletAddress: { type: 'string', examples: [walletAddressExample] },
            lowerPrice: { type: 'number', examples: [0.01] },
            upperPrice: { type: 'number', examples: [0.02] },
            poolAddress: { type: 'string', examples: ['0x86a7cD65b0a674C36Ed6a6E68bC9dF5e11e88e6C'] },
            baseTokenAmount: { type: 'number', examples: [0.01] },
            quoteTokenAmount: { type: 'number', examples: [10] },
            slippagePct: { type: 'number', examples: [2] },
          },
        },
        response: {
          200: OpenPositionResponse,
        },
      },
    },
    async (request) => {
      try {
        const {
          network,
          walletAddress: requestedWalletAddress,
          lowerPrice,
          upperPrice,
          poolAddress,
          baseTokenAmount,
          quoteTokenAmount,
          slippagePct,
        } = request.body;

        // Get wallet address
        let walletAddress = requestedWalletAddress;
        if (!walletAddress) {
          walletAddress = await Ethereum.getFirstWalletAddress();
          if (!walletAddress) {
            throw httpErrors.badRequest('No wallet address provided and no default wallet found');
          }
          logger.info(`Using first available wallet address: ${walletAddress}`);
        }

        return await openPosition(
          network,
          walletAddress,
          lowerPrice,
          upperPrice,
          poolAddress,
          baseTokenAmount,
          quoteTokenAmount,
          slippagePct,
        );
      } catch (e: any) {
        logger.error('Failed to open position:', e);

        if (e.statusCode) {
          throw e;
        }

        if (e.code === 'CALL_EXCEPTION') {
          throw httpErrors.badRequest(
            'Transaction failed. Please check token balances, approvals, and position parameters.',
          );
        }

        if (e.code === 'INSUFFICIENT_FUNDS' || (e.message && e.message.includes('insufficient funds'))) {
          throw httpErrors.badRequest('Insufficient funds to complete the transaction');
        }

        throw httpErrors.internalServerError(`Failed to open position: ${e.message}`);
      }
    },
  );
};

export default openPositionRoute;
