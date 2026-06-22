"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.openPositionRoute = void 0;
exports.openPosition = openPosition;
const ethers_1 = require("ethers");
const chain_schema_1 = require("../../../schemas/chain-schema");
const clmm_schema_1 = require("../../../schemas/clmm-schema");
const error_handler_1 = require("../../../services/error-handler");
const logger_1 = require("../../../services/logger");
const aerodrome_1 = require("../aerodrome");
const aerodrome_contracts_1 = require("../aerodrome.contracts");
const schemas_1 = require("../schemas");
async function openPosition(network, walletAddress, lowerPrice, upperPrice, poolAddress, baseTokenAmount, quoteTokenAmount, slippagePct = 2, baseTokenAddress, _quoteTokenAddress) {
    const aerodrome = await aerodrome_1.Aerodrome.getInstance(network);
    const wallet = await aerodrome.getWallet(walletAddress);
    const nftManager = aerodrome.getNftPositionManagerWithSigner(wallet);
    const poolInfo = await aerodrome.getPoolInfo(poolAddress);
    const token0 = await aerodrome.getToken(poolInfo.token0);
    const token1 = await aerodrome.getToken(poolInfo.token1);
    let baseIsToken0 = true;
    if (baseTokenAddress) {
        baseIsToken0 = poolInfo.token0.toLowerCase() === baseTokenAddress.toLowerCase();
    }
    logger_1.logger.info(`OpenPosition: base=${baseTokenAddress}, token0=${poolInfo.token0}, baseIsToken0=${baseIsToken0}`);
    let rawLowerPrice = lowerPrice;
    let rawUpperPrice = upperPrice;
    const decimalDiff = token0.decimals - token1.decimals;
    if (decimalDiff < 0) {
        const adjustment = Math.pow(10, -decimalDiff);
        rawLowerPrice = lowerPrice * adjustment;
        rawUpperPrice = upperPrice * adjustment;
        logger_1.logger.info(`OpenPosition: decimal adjustment applied (x${adjustment})`);
    }
    else if (decimalDiff > 0) {
        const adjustment = Math.pow(10, decimalDiff);
        rawLowerPrice = lowerPrice / adjustment;
        rawUpperPrice = upperPrice / adjustment;
        logger_1.logger.info(`OpenPosition: decimal adjustment applied (/${adjustment})`);
    }
    logger_1.logger.info(`OpenPosition: decimals0=${token0.decimals}, decimals1=${token1.decimals}`);
    logger_1.logger.info(`OpenPosition: userPrices=[${lowerPrice}, ${upperPrice}], rawPrices=[${rawLowerPrice}, ${rawUpperPrice}]`);
    let tickLower = aerodrome.priceToTick(rawLowerPrice);
    let tickUpper = aerodrome.priceToTick(rawUpperPrice);
    logger_1.logger.info(`OpenPosition: calculated ticks=[${tickLower}, ${tickUpper}]`);
    const tickSpacing = poolInfo.tickSpacing;
    tickLower = Math.floor(tickLower / tickSpacing) * tickSpacing;
    tickUpper = Math.ceil(tickUpper / tickSpacing) * tickSpacing;
    if (tickLower >= tickUpper) {
        throw error_handler_1.httpErrors.badRequest('Lower price must be less than upper price');
    }
    let amount0Desired = ethers_1.BigNumber.from(0);
    let amount1Desired = ethers_1.BigNumber.from(0);
    if (baseIsToken0) {
        if (baseTokenAmount !== undefined) {
            const amount0Str = baseTokenAmount.toFixed(token0.decimals);
            amount0Desired = ethers_1.ethers.utils.parseUnits(amount0Str, token0.decimals);
        }
        if (quoteTokenAmount !== undefined) {
            const amount1Str = quoteTokenAmount.toFixed(token1.decimals);
            amount1Desired = ethers_1.ethers.utils.parseUnits(amount1Str, token1.decimals);
        }
    }
    else {
        if (baseTokenAmount !== undefined) {
            const amount1Str = baseTokenAmount.toFixed(token1.decimals);
            amount1Desired = ethers_1.ethers.utils.parseUnits(amount1Str, token1.decimals);
        }
        if (quoteTokenAmount !== undefined) {
            const amount0Str = quoteTokenAmount.toFixed(token0.decimals);
            amount0Desired = ethers_1.ethers.utils.parseUnits(amount0Str, token0.decimals);
        }
    }
    logger_1.logger.info(`OpenPosition amounts: amount0=${amount0Desired.toString()}, amount1=${amount1Desired.toString()}`);
    if (amount0Desired.isZero() && amount1Desired.isZero()) {
        throw error_handler_1.httpErrors.badRequest('At least one token amount must be provided');
    }
    const slippageMultiplier = ethers_1.BigNumber.from(Math.floor((100 - slippagePct) * 100)).div(10000);
    const amount0Min = amount0Desired.mul(slippageMultiplier);
    const amount1Min = amount1Desired.mul(slippageMultiplier);
    const deadline = Math.floor(Date.now() / 1000) + 60 * 20;
    const token0Contract = new ethers_1.ethers.Contract(poolInfo.token0, aerodrome_contracts_1.ERC20_ABI, wallet);
    const token1Contract = new ethers_1.ethers.Contract(poolInfo.token1, aerodrome_contracts_1.ERC20_ABI, wallet);
    const nftManagerAddress = nftManager.address;
    if (amount0Desired.gt(0)) {
        const allowance0 = await token0Contract.allowance(walletAddress, nftManagerAddress);
        if (allowance0.lt(amount0Desired)) {
            const approveTx = await token0Contract.approve(nftManagerAddress, ethers_1.ethers.constants.MaxUint256);
            await approveTx.wait();
        }
    }
    if (amount1Desired.gt(0)) {
        const allowance1 = await token1Contract.allowance(walletAddress, nftManagerAddress);
        if (allowance1.lt(amount1Desired)) {
            const approveTx = await token1Contract.approve(nftManagerAddress, ethers_1.ethers.constants.MaxUint256);
            await approveTx.wait();
        }
    }
    const mintParams = {
        token0: poolInfo.token0,
        token1: poolInfo.token1,
        tickSpacing: tickSpacing,
        tickLower: tickLower,
        tickUpper: tickUpper,
        amount0Desired: amount0Desired,
        amount1Desired: amount1Desired,
        amount0Min: amount0Min,
        amount1Min: amount1Min,
        recipient: walletAddress,
        deadline: deadline,
        sqrtPriceX96: 0,
    };
    const tx = await nftManager.mint(mintParams);
    const receipt = await tx.wait();
    let tokenId = '0';
    let actualAmount0 = 0;
    let actualAmount1 = 0;
    for (const log of receipt.logs) {
        try {
            const parsed = nftManager.interface.parseLog(log);
            if (parsed.name === 'IncreaseLiquidity' || parsed.name === 'Transfer') {
                if (parsed.args.tokenId) {
                    tokenId = parsed.args.tokenId.toString();
                }
                if (parsed.args.amount0) {
                    actualAmount0 = parseFloat(ethers_1.ethers.utils.formatUnits(parsed.args.amount0, token0.decimals));
                }
                if (parsed.args.amount1) {
                    actualAmount1 = parseFloat(ethers_1.ethers.utils.formatUnits(parsed.args.amount1, token1.decimals));
                }
            }
        }
        catch {
        }
    }
    const gasUsed = receipt.gasUsed;
    const effectiveGasPrice = receipt.effectiveGasPrice || tx.gasPrice;
    const gasFee = parseFloat(ethers_1.ethers.utils.formatEther(gasUsed.mul(effectiveGasPrice)));
    return {
        signature: receipt.transactionHash,
        status: chain_schema_1.TransactionStatus.CONFIRMED,
        data: {
            fee: gasFee,
            positionAddress: tokenId,
            positionRent: 0,
            baseTokenAmountAdded: actualAmount0 || parseFloat(ethers_1.ethers.utils.formatUnits(amount0Desired, token0.decimals)),
            quoteTokenAmountAdded: actualAmount1 || parseFloat(ethers_1.ethers.utils.formatUnits(amount1Desired, token1.decimals)),
        },
    };
}
const openPositionRoute = async (fastify) => {
    fastify.post('/open-position', {
        schema: {
            description: 'Open a new Aerodrome CLMM position',
            tags: ['/connector/aerodrome'],
            body: schemas_1.AerodromeClmmOpenPositionRequest,
            response: {
                200: clmm_schema_1.OpenPositionResponse,
            },
        },
    }, async (request) => {
        try {
            const { network, poolAddress, lowerPrice, upperPrice, baseTokenAmount, quoteTokenAmount, baseTokenAddress, quoteTokenAddress, slippagePct } = request.body;
            const walletAddress = request.headers['x-wallet-address'];
            if (!walletAddress) {
                throw error_handler_1.httpErrors.badRequest('Wallet address required in x-wallet-address header');
            }
            return await openPosition(network, walletAddress, parseFloat(lowerPrice), parseFloat(upperPrice), poolAddress, baseTokenAmount ? parseFloat(baseTokenAmount) : undefined, quoteTokenAmount ? parseFloat(quoteTokenAmount) : undefined, slippagePct, baseTokenAddress, undefined);
        }
        catch (e) {
            logger_1.logger.error(e);
            if (e.statusCode) {
                throw e;
            }
            throw error_handler_1.httpErrors.internalServerError('Failed to open position');
        }
    });
};
exports.openPositionRoute = openPositionRoute;
exports.default = exports.openPositionRoute;
//# sourceMappingURL=openPosition.js.map