"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Aerodrome = void 0;
const sdk_core_1 = require("@uniswap/sdk-core");
const ethers_1 = require("ethers");
const ethereum_1 = require("../../chains/ethereum/ethereum");
const logger_1 = require("../../services/logger");
const aerodrome_config_1 = require("./aerodrome.config");
const aerodrome_contracts_1 = require("./aerodrome.contracts");
class Aerodrome {
    static _instances = {};
    _chain;
    _network;
    _nftPositionManager;
    _factory;
    _voter;
    _ready = false;
    constructor(network) {
        this._network = network;
    }
    static async getInstance(network) {
        if (!Aerodrome._instances[network]) {
            const instance = new Aerodrome(network);
            await instance.init();
            Aerodrome._instances[network] = instance;
        }
        return Aerodrome._instances[network];
    }
    async init() {
        this._chain = await ethereum_1.Ethereum.getInstance(this._network);
        const nftManagerAddress = (0, aerodrome_contracts_1.getNftPositionManagerAddress)(this._network);
        const factoryAddress = (0, aerodrome_contracts_1.getFactoryAddress)(this._network);
        const voterAddress = (0, aerodrome_contracts_1.getVoterAddress)(this._network);
        this._nftPositionManager = new ethers_1.Contract(nftManagerAddress, aerodrome_contracts_1.NFT_POSITION_MANAGER_ABI, this._chain.provider);
        this._factory = new ethers_1.Contract(factoryAddress, aerodrome_contracts_1.FACTORY_ABI, this._chain.provider);
        this._voter = new ethers_1.Contract(voterAddress, aerodrome_contracts_1.VOTER_ABI, this._chain.provider);
        this._ready = true;
        logger_1.logger.info(`Aerodrome connector initialized for network: ${this._network}`);
    }
    get chain() {
        return this._chain;
    }
    get network() {
        return this._network;
    }
    get nftPositionManager() {
        return this._nftPositionManager;
    }
    get factory() {
        return this._factory;
    }
    get voter() {
        return this._voter;
    }
    get ready() {
        return this._ready;
    }
    async getToken(tokenAddress) {
        const tokenContract = new ethers_1.Contract(tokenAddress, aerodrome_contracts_1.ERC20_ABI, this._chain.provider);
        const [decimals, symbol, name] = await Promise.all([
            tokenContract.decimals(),
            tokenContract.symbol(),
            tokenContract.name(),
        ]);
        return new sdk_core_1.Token(this._chain.chainId, tokenAddress, decimals, symbol, name);
    }
    async getPoolInfo(poolAddress) {
        const poolContract = new ethers_1.Contract(poolAddress, aerodrome_contracts_1.POOL_ABI, this._chain.provider);
        const [token0, token1, tickSpacing, fee, liquidity, slot0] = await Promise.all([
            poolContract.token0(),
            poolContract.token1(),
            poolContract.tickSpacing(),
            poolContract.fee(),
            poolContract.liquidity(),
            poolContract.slot0(),
        ]);
        return {
            address: poolAddress,
            token0,
            token1,
            tickSpacing,
            fee,
            liquidity,
            sqrtPriceX96: slot0.sqrtPriceX96,
            tick: slot0.tick,
        };
    }
    async getPoolAddress(tokenA, tokenB, tickSpacing) {
        const poolAddress = await this._factory.getPool(tokenA, tokenB, tickSpacing);
        return poolAddress;
    }
    async getPositionsOwnedByWallet(walletAddress) {
        const normalizedAddress = ethers_1.ethers.utils.getAddress(walletAddress);
        logger_1.logger.info(`[Aerodrome] Getting positions for wallet: ${normalizedAddress}`);
        const balance = await this._nftPositionManager.balanceOf(normalizedAddress);
        logger_1.logger.info(`[Aerodrome] Wallet ${normalizedAddress} has ${balance.toString()} position NFTs`);
        const positions = [];
        for (let i = 0; i < balance.toNumber(); i++) {
            const tokenId = await this._nftPositionManager.tokenOfOwnerByIndex(normalizedAddress, i);
            logger_1.logger.info(`[Aerodrome] Found position NFT tokenId: ${tokenId.toString()}`);
            const position = await this._nftPositionManager.positions(tokenId);
            if (position.liquidity.gt(0)) {
                positions.push({
                    tokenId,
                    token0: position.token0,
                    token1: position.token1,
                    tickSpacing: position.tickSpacing,
                    tickLower: position.tickLower,
                    tickUpper: position.tickUpper,
                    liquidity: position.liquidity,
                    feeGrowthInside0LastX128: position.feeGrowthInside0LastX128,
                    feeGrowthInside1LastX128: position.feeGrowthInside1LastX128,
                    tokensOwed0: position.tokensOwed0,
                    tokensOwed1: position.tokensOwed1,
                });
            }
        }
        return positions;
    }
    async getPositionsForPool(walletAddress, poolAddress) {
        const poolInfo = await this.getPoolInfo(poolAddress);
        const allPositions = await this.getPositionsOwnedByWallet(walletAddress);
        return allPositions.filter((pos) => ((pos.token0.toLowerCase() === poolInfo.token0.toLowerCase() &&
            pos.token1.toLowerCase() === poolInfo.token1.toLowerCase()) ||
            (pos.token0.toLowerCase() === poolInfo.token1.toLowerCase() &&
                pos.token1.toLowerCase() === poolInfo.token0.toLowerCase())) &&
            pos.tickSpacing === poolInfo.tickSpacing);
    }
    async getPositionByTokenId(tokenId) {
        try {
            const position = await this._nftPositionManager.positions(tokenId);
            if (position.liquidity.eq(0)) {
                return null;
            }
            return {
                tokenId,
                token0: position.token0,
                token1: position.token1,
                tickSpacing: position.tickSpacing,
                tickLower: position.tickLower,
                tickUpper: position.tickUpper,
                liquidity: position.liquidity,
                feeGrowthInside0LastX128: position.feeGrowthInside0LastX128,
                feeGrowthInside1LastX128: position.feeGrowthInside1LastX128,
                tokensOwed0: position.tokensOwed0,
                tokensOwed1: position.tokensOwed1,
            };
        }
        catch (error) {
            logger_1.logger.error(`Error getting position ${tokenId}: ${error}`);
            return null;
        }
    }
    sqrtPriceX96ToPrice(sqrtPriceX96, token0Decimals, token1Decimals) {
        const sqrtPrice = parseFloat(sqrtPriceX96.toString()) / Math.pow(2, 96);
        const price = sqrtPrice * sqrtPrice;
        const decimalAdjustment = Math.pow(10, token0Decimals - token1Decimals);
        return price * decimalAdjustment;
    }
    priceToTick(price) {
        return Math.floor(Math.log(price) / Math.log(1.0001));
    }
    tickToPrice(tick) {
        return Math.pow(1.0001, tick);
    }
    async getWallet(address) {
        return this._chain.getWallet(address);
    }
    getQuoter() {
        return new ethers_1.Contract((0, aerodrome_contracts_1.getQuoterAddress)(this._network), aerodrome_contracts_1.QUOTER_ABI, this._chain.provider);
    }
    getSwapRouter(signer) {
        return new ethers_1.Contract((0, aerodrome_contracts_1.getSwapRouterAddress)(this._network), aerodrome_contracts_1.SWAP_ROUTER_ABI, signer);
    }
    getNftPositionManagerWithSigner(signer) {
        return new ethers_1.Contract((0, aerodrome_contracts_1.getNftPositionManagerAddress)(this._network), aerodrome_contracts_1.NFT_POSITION_MANAGER_ABI, signer);
    }
    get tradingTypes() {
        return aerodrome_config_1.AerodromeConfig.tradingTypes;
    }
    static get config() {
        return aerodrome_config_1.AerodromeConfig.config;
    }
    async getGaugeForPool(poolAddress) {
        const gaugeAddress = await this._voter.gauges(poolAddress);
        return gaugeAddress;
    }
    async isGaugeAlive(gaugeAddress) {
        return await this._voter.isAlive(gaugeAddress);
    }
    async getGaugeInfo(poolAddress) {
        try {
            const gaugeAddress = await this.getGaugeForPool(poolAddress);
            if (gaugeAddress === ethers_1.ethers.constants.AddressZero) {
                logger_1.logger.info(`[Aerodrome] No gauge found for pool ${poolAddress}`);
                return null;
            }
            const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
            const isAlive = await this.isGaugeAlive(gaugeAddress);
            const rewardToken = await gaugeContract.rewardToken();
            return {
                gaugeAddress,
                poolAddress,
                rewardToken,
                isAlive,
            };
        }
        catch (error) {
            logger_1.logger.error(`[Aerodrome] Error getting gauge info for pool ${poolAddress}: ${error}`);
            return null;
        }
    }
    async getStakedPositions(walletAddress, gaugeAddress) {
        const normalizedAddress = ethers_1.ethers.utils.getAddress(walletAddress);
        const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        try {
            const stakedTokenIds = await gaugeContract.stakedValues(normalizedAddress);
            const poolAddress = await gaugeContract.pool();
            const positions = [];
            for (const tokenId of stakedTokenIds) {
                const earnedRewards = await gaugeContract.earned(tokenId);
                positions.push({
                    tokenId,
                    gaugeAddress,
                    poolAddress,
                    earnedRewards,
                });
            }
            return positions;
        }
        catch (error) {
            logger_1.logger.error(`[Aerodrome] Error getting staked positions from gauge ${gaugeAddress}: ${error}`);
            return [];
        }
    }
    async getEarnedRewards(gaugeAddress, tokenId) {
        const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        return await gaugeContract.earned(tokenId);
    }
    async stakePosition(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Aerodrome] Staking position ${tokenId.toString()} in gauge ${gaugeAddress}`);
        const nftManager = this.getNftPositionManagerWithSigner(signer);
        const approvedAddress = await nftManager.getApproved(tokenId);
        if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
            logger_1.logger.info(`[Aerodrome] Approving gauge ${gaugeAddress} for tokenId ${tokenId.toString()}`);
            const approveTx = await nftManager.approve(gaugeAddress, tokenId);
            await approveTx.wait();
            logger_1.logger.info(`[Aerodrome] Approval confirmed: ${approveTx.hash}`);
        }
        const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.deposit(tokenId);
        logger_1.logger.info(`[Aerodrome] Stake transaction submitted: ${tx.hash}`);
        return tx;
    }
    async unstakePosition(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Aerodrome] Unstaking position ${tokenId.toString()} from gauge ${gaugeAddress}`);
        const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.withdraw(tokenId);
        logger_1.logger.info(`[Aerodrome] Unstake transaction submitted: ${tx.hash}`);
        return tx;
    }
    async claimRewards(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Aerodrome] Claiming rewards for position ${tokenId.toString()} from gauge ${gaugeAddress}`);
        const gaugeContract = new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.getReward(tokenId);
        logger_1.logger.info(`[Aerodrome] Claim transaction submitted: ${tx.hash}`);
        return tx;
    }
    getAeroTokenAddress() {
        return (0, aerodrome_contracts_1.getAeroTokenAddress)(this._network);
    }
    getGaugeWithSigner(gaugeAddress, signer) {
        return new ethers_1.Contract(gaugeAddress, aerodrome_contracts_1.CL_GAUGE_ABI, signer);
    }
}
exports.Aerodrome = Aerodrome;
exports.default = Aerodrome;
//# sourceMappingURL=aerodrome.js.map