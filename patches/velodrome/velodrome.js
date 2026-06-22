"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Velodrome = void 0;
const sdk_core_1 = require("@uniswap/sdk-core");
const ethers_1 = require("ethers");
const ethereum_1 = require("../../chains/ethereum/ethereum");
const logger_1 = require("../../services/logger");
const velodrome_contracts_1 = require("./velodrome.contracts");
class Velodrome {
    static _instances = {};
    _chain;
    _network;
    _nftPositionManager;
    _factory;
    _ready = false;
    constructor(network) {
        this._network = network;
    }
    static async getInstance(network) {
        if (!Velodrome._instances[network]) {
            const instance = new Velodrome(network);
            await instance.init();
            Velodrome._instances[network] = instance;
        }
        return Velodrome._instances[network];
    }
    async init() {
        this._chain = await ethereum_1.Ethereum.getInstance(this._network);
        const nftManagerAddress = (0, velodrome_contracts_1.getNftPositionManagerAddress)(this._network);
        const factoryAddress = (0, velodrome_contracts_1.getFactoryAddress)(this._network);
        this._nftPositionManager = new ethers_1.Contract(nftManagerAddress, velodrome_contracts_1.NFT_POSITION_MANAGER_ABI, this._chain.provider);
        this._factory = new ethers_1.Contract(factoryAddress, velodrome_contracts_1.FACTORY_ABI, this._chain.provider);
        this._ready = true;
        logger_1.logger.info(`Velodrome connector initialized for network: ${this._network}`);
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
    get ready() {
        return this._ready;
    }
    async getWallet(address) {
        return this._chain.getWallet(address);
    }
    async getToken(address) {
        const tokenContract = new ethers_1.Contract(address, velodrome_contracts_1.ERC20_ABI, this._chain.provider);
        const [name, symbol, decimals] = await Promise.all([
            tokenContract.name(),
            tokenContract.symbol(),
            tokenContract.decimals(),
        ]);
        return new sdk_core_1.Token(this._chain.chainId, address, decimals, symbol, name);
    }
    async getPoolInfo(poolAddress) {
        const poolContract = new ethers_1.Contract(poolAddress, velodrome_contracts_1.POOL_ABI, this._chain.provider);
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
    async getPool(token0, token1, tickSpacing) {
        return this._factory.getPool(token0, token1, tickSpacing);
    }
    async getPositionsOwned(ownerAddress) {
        const balance = await this._nftPositionManager.balanceOf(ownerAddress);
        const positions = [];
        for (let i = 0; i < balance.toNumber(); i++) {
            const tokenId = await this._nftPositionManager.tokenOfOwnerByIndex(ownerAddress, i);
            const position = await this.getPosition(tokenId);
            positions.push(position);
        }
        return positions;
    }
    async getPosition(tokenId) {
        const position = await this._nftPositionManager.positions(tokenId);
        return {
            tokenId: ethers_1.BigNumber.from(tokenId),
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
    getNftPositionManagerWithSigner(wallet) {
        return new ethers_1.Contract((0, velodrome_contracts_1.getNftPositionManagerAddress)(this._network), velodrome_contracts_1.NFT_POSITION_MANAGER_ABI, wallet);
    }
    getSwapRouterWithSigner(wallet) {
        return new ethers_1.Contract((0, velodrome_contracts_1.getSwapRouterAddress)(this._network), velodrome_contracts_1.SWAP_ROUTER_ABI, wallet);
    }
    getQuoter() {
        return new ethers_1.Contract((0, velodrome_contracts_1.getQuoterAddress)(this._network), velodrome_contracts_1.QUOTER_ABI, this._chain.provider);
    }
    priceToTick(price) {
        return Math.floor(Math.log(price) / Math.log(1.0001));
    }
    tickToPrice(tick) {
        return Math.pow(1.0001, tick);
    }
    sqrtPriceX96ToPrice(sqrtPriceX96, decimals0, decimals1) {
        const sqrtPrice = parseFloat(sqrtPriceX96.toString()) / Math.pow(2, 96);
        const price = sqrtPrice * sqrtPrice;
        const adjustedPrice = price * Math.pow(10, decimals0 - decimals1);
        return adjustedPrice;
    }
    static disconnectAll() {
        Velodrome._instances = {};
    }
    async getGaugeForPool(poolAddress) {
        const voterContract = new ethers_1.Contract((0, velodrome_contracts_1.getVoterAddress)(this._network), velodrome_contracts_1.VOTER_ABI, this._chain.provider);
        return voterContract.gauges(poolAddress);
    }
    async isGaugeAlive(gaugeAddress) {
        const voterContract = new ethers_1.Contract((0, velodrome_contracts_1.getVoterAddress)(this._network), velodrome_contracts_1.VOTER_ABI, this._chain.provider);
        const [isGauge, isAlive] = await Promise.all([
            voterContract.isGauge(gaugeAddress),
            voterContract.isAlive(gaugeAddress),
        ]);
        return isGauge && isAlive;
    }
    async getStakedPositions(gaugeAddress, walletAddress) {
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        const stakedLength = await gaugeContract.stakedLength(walletAddress);
        const positions = [];
        for (let i = 0; i < stakedLength.toNumber(); i++) {
            const tokenId = await gaugeContract.stakedValues(walletAddress, i);
            positions.push(tokenId);
        }
        return positions;
    }
    async isPositionStaked(gaugeAddress, walletAddress, tokenId) {
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        return gaugeContract.stakedContains(walletAddress, tokenId);
    }
    async getEarnedRewards(gaugeAddress, tokenId) {
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        return gaugeContract.earned(tokenId);
    }
    async getRewardToken(gaugeAddress) {
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, this._chain.provider);
        return gaugeContract.rewardToken();
    }
    async stakePosition(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Velodrome] Staking position ${tokenId.toString()} in gauge ${gaugeAddress}`);
        const nftManager = this.getNftPositionManagerWithSigner(signer);
        const currentOwner = await nftManager.ownerOf(tokenId);
        if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
            throw new Error(`Wallet ${signer.address} does not own NFT ${tokenId.toString()}. ` +
                `Current owner: ${currentOwner}. Cannot stake NFT you don't own.`);
        }
        logger_1.logger.info(`[Velodrome] Verified wallet owns NFT ${tokenId.toString()}`);
        if (currentOwner.toLowerCase() === gaugeAddress.toLowerCase()) {
            throw new Error(`NFT ${tokenId.toString()} is already in gauge ${gaugeAddress}. ` +
                `If you cannot withdraw it, the deposit may not have been registered correctly.`);
        }
        const nftForApproval = new ethers_1.Contract((0, velodrome_contracts_1.getNftPositionManagerAddress)(this._network), velodrome_contracts_1.ERC721_ABI, signer);
        const approvedAddress = await nftForApproval.getApproved(tokenId);
        if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
            logger_1.logger.info(`[Velodrome] Approving gauge ${gaugeAddress} for tokenId ${tokenId.toString()}`);
            const approveTx = await nftForApproval.approve(gaugeAddress, tokenId);
            await approveTx.wait();
            logger_1.logger.info(`[Velodrome] Approval confirmed: ${approveTx.hash}`);
        }
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.deposit(tokenId);
        logger_1.logger.info(`[Velodrome] Stake transaction submitted: ${tx.hash}`);
        return tx;
    }
    async unstakePosition(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Velodrome] Unstaking position ${tokenId.toString()} from gauge ${gaugeAddress}`);
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.withdraw(tokenId);
        logger_1.logger.info(`[Velodrome] Unstake transaction submitted: ${tx.hash}`);
        return tx;
    }
    async claimRewards(signer, gaugeAddress, tokenId) {
        logger_1.logger.info(`[Velodrome] Claiming rewards for position ${tokenId.toString()} from gauge ${gaugeAddress}`);
        const gaugeContract = new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, signer);
        const tx = await gaugeContract.getReward(tokenId);
        logger_1.logger.info(`[Velodrome] Claim transaction submitted: ${tx.hash}`);
        return tx;
    }
    getVeloTokenAddress() {
        return (0, velodrome_contracts_1.getVeloTokenAddress)(this._network);
    }
    getGaugeWithSigner(gaugeAddress, signer) {
        return new ethers_1.Contract(gaugeAddress, velodrome_contracts_1.CL_GAUGE_ABI, signer);
    }
}
exports.Velodrome = Velodrome;
//# sourceMappingURL=velodrome.js.map