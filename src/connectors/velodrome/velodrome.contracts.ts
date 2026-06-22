/**
 * Velodrome Slipstream Contract Addresses and ABIs for Optimism
 *
 * Velodrome Slipstream is the V3-style concentrated liquidity implementation
 *
 * Sources:
 * - https://optimistic.etherscan.io/address/0x416b433906b1B72FA758e166e239c43d68dC6F29 (NFT Position Manager)
 * - https://optimistic.etherscan.io/address/0xCc0bDDB707055e04e497aB22a59c2aF4391cd12F (Factory)
 * - https://optimistic.etherscan.io/address/0x09236cff45047dbee6b921e00704bed6d6b8cf7e (Voter)
 */

// Velodrome Slipstream Contract Addresses on Optimism (chainId: 10)
export const VELODROME_CONTRACTS: Record<
  string,
  {
    nftPositionManager: string;
    factory: string;
    swapRouter: string;
    quoter: string;
    voter: string;
    veloToken: string;
  }
> = {
  optimism: {
    nftPositionManager: '0x416b433906b1B72FA758e166e239c43d68dC6F29',
    factory: '0xCc0bDDB707055e04e497aB22a59c2aF4391cd12F',
    swapRouter: '0x0792a633F0c19c351081CF4B211F68F79bCc9676',
    quoter: '0x89D8218ed5fF1e46d8dcd33fb0bbeE3be1621466',
    voter: '0x09236cfF45047DBee6B921e00704bed6D6B8Cf7e',
    veloToken: '0x9560e827aF36c94D2Ac33a39bCE1Fe78631088Db',
  },
};

// Helper functions to get addresses
export function getNftPositionManagerAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.nftPositionManager;
}

export function getFactoryAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.factory;
}

export function getSwapRouterAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.swapRouter;
}

export function getQuoterAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.quoter;
}

export function getVoterAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.voter;
}

export function getVeloTokenAddress(network: string): string {
  const contracts = VELODROME_CONTRACTS[network];
  if (!contracts) {
    throw new Error(`Velodrome not supported on network: ${network}`);
  }
  return contracts.veloToken;
}

// NFT Position Manager ABI (minimal required functions)
export const NFT_POSITION_MANAGER_ABI = [
  // View functions
  'function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, int24 tickSpacing, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)',
  'function ownerOf(uint256 tokenId) external view returns (address)',

  // State-changing functions
  'function mint((address token0, address token1, int24 tickSpacing, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline, uint160 sqrtPriceX96)) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function increaseLiquidity((uint256 tokenId, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function decreaseLiquidity((uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline)) external payable returns (uint256 amount0, uint256 amount1)',
  'function collect((uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max)) external payable returns (uint256 amount0, uint256 amount1)',
  'function burn(uint256 tokenId) external payable',

  // Events
  'event IncreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'event DecreaseLiquidity(uint256 indexed tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'event Collect(uint256 indexed tokenId, address recipient, uint256 amount0, uint256 amount1)',
  'event Transfer(address indexed from, address indexed to, uint256 indexed tokenId)',
];

// Factory ABI
export const FACTORY_ABI = [
  'function getPool(address tokenA, address tokenB, int24 tickSpacing) external view returns (address pool)',
  'function allPoolsLength() external view returns (uint256)',
  'function allPools(uint256) external view returns (address)',
  'function tickSpacingToFee(int24 tickSpacing) external view returns (uint24)',
];

// Pool ABI
export const POOL_ABI = [
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function tickSpacing() external view returns (int24)',
  'function fee() external view returns (uint24)',
  'function liquidity() external view returns (uint128)',
  'function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, bool unlocked)',
  'function ticks(int24 tick) external view returns (uint128 liquidityGross, int128 liquidityNet, uint256 feeGrowthOutside0X128, uint256 feeGrowthOutside1X128, int56 tickCumulativeOutside, uint160 secondsPerLiquidityOutsideX128, uint32 secondsOutside, bool initialized)',
];

// Swap Router ABI
export const SWAP_ROUTER_ABI = [
  'function exactInputSingle((address tokenIn, address tokenOut, int24 tickSpacing, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) external payable returns (uint256 amountOut)',
  'function exactInput((bytes path, address recipient, uint256 deadline, uint256 amountIn, uint256 amountOutMinimum)) external payable returns (uint256 amountOut)',
  'function exactOutputSingle((address tokenIn, address tokenOut, int24 tickSpacing, address recipient, uint256 deadline, uint256 amountOut, uint256 amountInMaximum, uint160 sqrtPriceLimitX96)) external payable returns (uint256 amountIn)',
  'function exactOutput((bytes path, address recipient, uint256 deadline, uint256 amountOut, uint256 amountInMaximum)) external payable returns (uint256 amountIn)',
];

// Quoter V2 ABI
export const QUOTER_ABI = [
  'function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, int24 tickSpacing, uint160 sqrtPriceLimitX96)) external returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
  'function quoteExactInput(bytes memory path, uint256 amountIn) external returns (uint256 amountOut, uint160[] memory sqrtPriceX96AfterList, uint32[] memory initializedTicksCrossedList, uint256 gasEstimate)',
  'function quoteExactOutputSingle((address tokenIn, address tokenOut, uint256 amount, int24 tickSpacing, uint160 sqrtPriceLimitX96)) external returns (uint256 amountIn, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
  'function quoteExactOutput(bytes memory path, uint256 amountOut) external returns (uint256 amountIn, uint160[] memory sqrtPriceX96AfterList, uint32[] memory initializedTicksCrossedList, uint256 gasEstimate)',
];

// ERC20 ABI (minimal)
export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function balanceOf(address owner) view returns (uint256)',
  'function allowance(address owner, address spender) view returns (uint256)',
  'function approve(address spender, uint256 value) returns (bool)',
  'function transfer(address to, uint256 value) returns (bool)',
];

// Standard tick spacings for Velodrome Slipstream
export const TICK_SPACINGS = {
  VERY_LOW: 1, // 0.01% fee
  LOW: 50, // 0.05% fee
  MEDIUM: 100, // 0.30% fee
  HIGH: 200, // 1.00% fee
};

/**
 * Velodrome Voter ABI - for looking up gauges for pools
 */
export const VOTER_ABI = [
  'function gauges(address pool) external view returns (address gauge)',
  'function isGauge(address gauge) external view returns (bool)',
  'function isAlive(address gauge) external view returns (bool)',
];

/**
 * Velodrome CLGauge ABI - for staking/unstaking NFT positions
 * CLGauge is used for Slipstream (concentrated liquidity) positions
 *
 * CRITICAL STAKING FLOW:
 * 1. Approve gauge for tokenId: nft.approve(gaugeAddress, tokenId)
 * 2. Call gauge.deposit(tokenId) - ONLY correct way to stake
 *
 * WARNING: NEVER use safeTransferFrom() directly to transfer NFTs to gauges!
 * This bypasses deposit registration and results in PERMANENTLY STUCK FUNDS.
 *
 * The gauge.deposit() method internally:
 *   - Verifies caller owns the NFT
 *   - Transfers NFT to gauge via safeTransferFrom
 *   - Registers caller in _stakes mapping (CRITICAL!)
 *   - Emits Deposit event
 *
 * Without proper registration, withdraw() will revert with "NA" (Not Authorized)
 * and there is NO recovery mechanism - funds are lost forever.
 */
export const CL_GAUGE_ABI = [
  'function deposit(uint256 tokenId) external',
  'function withdraw(uint256 tokenId) external',
  'function getReward(uint256 tokenId) external',
  'function earned(uint256 tokenId) external view returns (uint256)',
  'function rewardToken() external view returns (address)',
  'function pool() external view returns (address)',
  'function nft() external view returns (address)',
  'function stakedContains(address owner, uint256 tokenId) external view returns (bool)',
  'function stakedLength(address owner) external view returns (uint256)',
  'function stakedValues(address owner, uint256 index) external view returns (uint256)',
];

/**
 * ERC721 ABI - for NFT approvals and ownership checks
 */
export const ERC721_ABI = [
  'function approve(address to, uint256 tokenId) external',
  'function getApproved(uint256 tokenId) external view returns (address)',
  'function isApprovedForAll(address owner, address operator) external view returns (bool)',
  'function setApprovalForAll(address operator, bool approved) external',
  'function ownerOf(uint256 tokenId) external view returns (address)',
];
