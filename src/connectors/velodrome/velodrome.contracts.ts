/**
 * Velodrome Slipstream Contract Addresses and ABIs
 * Optimism chain concentrated liquidity
 */

export interface VelodromeContractAddresses {
  nonfungiblePositionManager: string;
  poolFactory: string;
  swapRouter: string;
  quoterV2: string;
}

// Velodrome Slipstream contract addresses on Optimism
export const VELODROME_CONTRACTS: { [network: string]: VelodromeContractAddresses } = {
  mainnet: {
    nonfungiblePositionManager: '0x416b433906b1B72FA758e166e239c43d68dC6F29',
    poolFactory: '0xCc0bDDB707055e04e497aB22a59c2aF4391cd12F',
    swapRouter: '0xF132bdb9573867cD72f2585C338B923F973EB817',
    quoterV2: '0xA2DEcF05c16537C702779083Fe067e308463CE8c',
  },
  optimism: {
    nonfungiblePositionManager: '0x416b433906b1B72FA758e166e239c43d68dC6F29',
    poolFactory: '0xCc0bDDB707055e04e497aB22a59c2aF4391cd12F',
    swapRouter: '0xF132bdb9573867cD72f2585C338B923F973EB817',
    quoterV2: '0xA2DEcF05c16537C702779083Fe067e308463CE8c',
  },
};

// NonfungiblePositionManager ABI (Uniswap V3 compatible)
export const POSITION_MANAGER_ABI = [
  // Read functions
  'function balanceOf(address owner) external view returns (uint256)',
  'function tokenOfOwnerByIndex(address owner, uint256 index) external view returns (uint256)',
  'function positions(uint256 tokenId) external view returns (uint96 nonce, address operator, address token0, address token1, int24 tickSpacing, int24 tickLower, int24 tickUpper, uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
  'function ownerOf(uint256 tokenId) external view returns (address)',
  'function getApproved(uint256 tokenId) external view returns (address)',
  'function isApprovedForAll(address owner, address operator) external view returns (bool)',
  'function factory() external view returns (address)',

  // Write functions
  'function mint(tuple(address token0, address token1, int24 tickSpacing, int24 tickLower, int24 tickUpper, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, address recipient, uint256 deadline, uint160 sqrtPriceX96) params) external payable returns (uint256 tokenId, uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function increaseLiquidity(tuple(uint256 tokenId, uint256 amount0Desired, uint256 amount1Desired, uint256 amount0Min, uint256 amount1Min, uint256 deadline) params) external payable returns (uint128 liquidity, uint256 amount0, uint256 amount1)',
  'function decreaseLiquidity(tuple(uint256 tokenId, uint128 liquidity, uint256 amount0Min, uint256 amount1Min, uint256 deadline) params) external payable returns (uint256 amount0, uint256 amount1)',
  'function collect(tuple(uint256 tokenId, address recipient, uint128 amount0Max, uint128 amount1Max) params) external payable returns (uint256 amount0, uint256 amount1)',
  'function burn(uint256 tokenId) external payable',
  'function approve(address to, uint256 tokenId) external',
  'function setApprovalForAll(address operator, bool approved) external',
  'function multicall(bytes[] calldata data) external payable returns (bytes[] memory results)',
];

// Pool Factory ABI
export const POOL_FACTORY_ABI = [
  'function getPool(address tokenA, address tokenB, int24 tickSpacing) external view returns (address pool)',
  'function allPools(uint256 index) external view returns (address)',
  'function allPoolsLength() external view returns (uint256)',
  'function tickSpacingToFee(int24 tickSpacing) external view returns (uint24)',
  'function tickSpacings(uint256 index) external view returns (int24)',
  'event PoolCreated(address indexed token0, address indexed token1, int24 indexed tickSpacing, address pool)',
];

// Pool ABI (Slipstream CL Pool)
export const POOL_ABI = [
  'function token0() external view returns (address)',
  'function token1() external view returns (address)',
  'function tickSpacing() external view returns (int24)',
  'function fee() external view returns (uint24)',
  'function liquidity() external view returns (uint128)',
  'function slot0() external view returns (uint160 sqrtPriceX96, int24 tick, uint16 observationIndex, uint16 observationCardinality, uint16 observationCardinalityNext, bool unlocked)',
  'function ticks(int24 tick) external view returns (uint128 liquidityGross, int128 liquidityNet, uint256 feeGrowthOutside0X128, uint256 feeGrowthOutside1X128, int56 tickCumulativeOutside, uint160 secondsPerLiquidityOutsideX128, uint32 secondsOutside, bool initialized)',
  'function positions(bytes32 key) external view returns (uint128 liquidity, uint256 feeGrowthInside0LastX128, uint256 feeGrowthInside1LastX128, uint128 tokensOwed0, uint128 tokensOwed1)',
  'function observe(uint32[] calldata secondsAgos) external view returns (int56[] memory tickCumulatives, uint160[] memory secondsPerLiquidityCumulativeX128s)',
  'function stakedLiquidity() external view returns (uint128)',
  'function gauge() external view returns (address)',
];

// QuoterV2 ABI
export const QUOTER_ABI = [
  'function quoteExactInputSingle(tuple(address tokenIn, address tokenOut, uint256 amountIn, int24 tickSpacing, uint160 sqrtPriceLimitX96) params) external returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
  'function quoteExactOutputSingle(tuple(address tokenIn, address tokenOut, uint256 amount, int24 tickSpacing, uint160 sqrtPriceLimitX96) params) external returns (uint256 amountIn, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)',
];

// ERC20 ABI for token operations
export const ERC20_ABI = [
  'function name() external view returns (string)',
  'function symbol() external view returns (string)',
  'function decimals() external view returns (uint8)',
  'function balanceOf(address owner) external view returns (uint256)',
  'function allowance(address owner, address spender) external view returns (uint256)',
  'function approve(address spender, uint256 amount) external returns (bool)',
  'function transfer(address to, uint256 amount) external returns (bool)',
];

// Gas limits
export const GAS_LIMITS = {
  OPEN_POSITION: 600000,
  ADD_LIQUIDITY: 500000,
  REMOVE_LIQUIDITY: 400000,
  COLLECT_FEES: 200000,
  CLOSE_POSITION: 500000,
};

// Default tick spacings for Velodrome Slipstream
export const TICK_SPACINGS = [1, 50, 100, 200];
