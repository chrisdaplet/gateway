"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeSwapRoute = void 0;
exports.executeSwap = executeSwap;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_config_1 = require("../aerodrome.config");
const aerodrome_contracts_1 = require("../aerodrome.contracts");
const schemas_1 = require("../schemas");
const quoteSwap_1 = require("./quoteSwap");
const SWAP_GAS_LIMIT = 350000;
function formatTokenAmount(rawAmount, decimals) {
    return parseFloat(ethers_1.ethers.utils.formatUnits(rawAmount, decimals));
}
async function executeSwap(network, walletAddress, baseToken, quoteToken, amount, side, poolAddress, slippagePct = aerodrome_config_1.AerodromeConfig.config.slippagePct) {
    if (!poolAddress) {
        throw error_handler_1.httpErrors.badRequest('Pool address is required for Aerodrome swaps');
    }
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const ethereum = aerodrome.chain;
    const wallet = await aerodrome.getWallet(walletAddress);
    const poolInfo = await aerodrome.getPoolInfo(poolAddress);
    const quote = await (0, quoteSwap_1.quoteSwap)(network, poolAddress, baseToken, quoteToken, amount, side, slippagePct);
    const tokenInContract = new ethers_1.Contract(quote.tokenIn, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
    const tokenOutContract = new ethers_1.Contract(quote.tokenOut, aerodrome_contracts_1.ERC20_ABI, ethereum.provider);
    const [tokenInDecimals, tokenInSymbol, tokenOutDecimals, tokenOutSymbol] = await Promise.all([
        tokenInContract.decimals(),
        tokenInContract.symbol(),
        tokenOutContract.decimals(),
        tokenOutContract.symbol(),
    ]);
    const routerAddress = (0, aerodrome_contracts_1.getSwapRouterAddress)(network);
    const allowance = await tokenInContract.allowance(walletAddress, routerAddress);
    const amountInStr = quote.amountIn.toFixed(tokenInDecimals);
    const amountInRaw = ethers_1.ethers.utils.parseUnits(amountInStr, tokenInDecimals);
    if (ethers_1.BigNumber.from(allowance).lt(amountInRaw)) {
        const currentFormatted = formatTokenAmount(allowance.toString(), tokenInDecimals);
        throw error_handler_1.httpErrors.badRequest(`Insufficient allowance for ${tokenInSymbol}. ` +
            `Current: ${currentFormatted} ${tokenInSymbol}, Required: ${quote.amountIn} ${tokenInSymbol}. ` +
            `Please approve the Aerodrome Swap Router (${routerAddress}) to spend your tokens.`);
    }
    const swapRouter = new ethers_1.Contract(routerAddress, aerodrome_contracts_1.SWAP_ROUTER_ABI, wallet);
    const deadline = Math.floor(Date.now() / 1000) + 60 * 20;
    const minAmountOutStr = quote.minAmountOut.toFixed(tokenOutDecimals);
    const minAmountOut = ethers_1.ethers.utils.parseUnits(minAmountOutStr, tokenOutDecimals);
    const swapParams = {
        tokenIn: quote.tokenIn,
        tokenOut: quote.tokenOut,
        tickSpacing: poolInfo.tickSpacing,
        recipient: walletAddress,
        deadline,
        amountIn: amountInRaw,
        amountOutMinimum: minAmountOut,
        sqrtPriceLimitX96: 0,
    };
    logger_1.logger.info(`Executing Aerodrome swap:`);
    logger_1.logger.info(`  Token In: ${quote.tokenIn} (${tokenInSymbol})`);
    logger_1.logger.info(`  Token Out: ${quote.tokenOut} (${tokenOutSymbol})`);
    logger_1.logger.info(`  Amount In: ${quote.amountIn} ${tokenInSymbol}`);
    logger_1.logger.info(`  Expected Out: ${quote.amountOut} ${tokenOutSymbol}`);
    logger_1.logger.info(`  Min Out: ${quote.minAmountOut} ${tokenOutSymbol}`);
    logger_1.logger.info(`  Tick Spacing: ${poolInfo.tickSpacing}`);
    try {
        const gasPrice = await ethereum.provider.getGasPrice();
        const txOptions = {
            gasLimit: SWAP_GAS_LIMIT,
            gasPrice,
        };
        const tx = await swapRouter.exactInputSingle(swapParams, txOptions);
        logger_1.logger.info(`Transaction sent: ${tx.hash}`);
        const receipt = await tx.wait();
        if (receipt.status === 0) {
            logger_1.logger.error(`Transaction failed on-chain. Receipt: ${JSON.stringify(receipt)}`);
            throw error_handler_1.httpErrors.internalServerError('Transaction reverted on-chain. This could be due to slippage, insufficient funds, or other blockchain issues.');
        }
        logger_1.logger.info(`Transaction confirmed: ${receipt.transactionHash}`);
        logger_1.logger.info(`Gas used: ${receipt.gasUsed.toString()}`);
        let actualAmountIn = quote.amountIn;
        let actualAmountOut = quote.amountOut;
        for (const log of receipt.logs) {
            try {
                if (log.topics[0] === '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef') {
                    const from = '0x' + log.topics[1].slice(26);
                    const to = '0x' + log.topics[2].slice(26);
                    const value = ethers_1.BigNumber.from(log.data);
                    if (from.toLowerCase() === walletAddress.toLowerCase()) {
                        actualAmountIn = formatTokenAmount(value.toString(), tokenInDecimals);
                    }
                    else if (to.toLowerCase() === walletAddress.toLowerCase()) {
                        actualAmountOut = formatTokenAmount(value.toString(), tokenOutDecimals);
                    }
                }
            }
            catch {
            }
        }
        const baseTokenLower = baseToken.toLowerCase();
        const isBaseTokenIn = quote.tokenIn.toLowerCase().includes(baseTokenLower) || tokenInSymbol.toLowerCase() === baseTokenLower;
        const baseTokenBalanceChange = isBaseTokenIn ? -actualAmountIn : actualAmountOut;
        const quoteTokenBalanceChange = isBaseTokenIn ? actualAmountOut : -actualAmountIn;
        const gasUsed = receipt.gasUsed;
        const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
        const gasFee = formatTokenAmount(gasUsed.mul(effectiveGasPrice).toString(), 18);
        return {
            signature: receipt.transactionHash,
            status: chain_schema_1.TransactionStatus.CONFIRMED,
            data: {
                tokenIn: quote.tokenIn,
                tokenOut: quote.tokenOut,
                amountIn: actualAmountIn,
                amountOut: actualAmountOut,
                fee: gasFee,
                baseTokenBalanceChange,
                quoteTokenBalanceChange,
            },
        };
    }
    catch (error) {
        logger_1.logger.error(`Swap execution error: ${error.message}`);
        if (error.statusCode) {
            throw error;
        }
        if (error.message && error.message.includes('insufficient funds')) {
            throw error_handler_1.httpErrors.badRequest('Insufficient funds for transaction. Please ensure you have enough ETH to cover gas costs.');
        }
        throw error_handler_1.httpErrors.internalServerError(`Failed to execute swap: ${error.message}`);
    }
}
const executeSwapRoute = async (fastify) => {
    fastify.post('/execute-swap', {
        schema: {
            description: 'Execute a swap on Aerodrome CLMM',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeClmmExecuteSwapRequest,
            response: {
                200: clmm_schema_1.ExecuteSwapResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress, baseToken, quoteToken, amount, side, slippagePct } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await executeSwap(network, walletAddress, baseToken, quoteToken || '', amount, side, poolAddress, slippagePct);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to execute swap');
        }
    });
};
exports.executeSwapRoute = executeSwapRoute;
exports.default = exports.executeSwapRoute;
//# sourceMappingURL=executeSwap.js.map