# EVM CLMM Gauge Staking - Critical Safety Guide

## CRITICAL WARNING

**NEVER use `safeTransferFrom()` directly to transfer NFT positions to gauge contracts!**

This will result in **PERMANENTLY LOST FUNDS** with no recovery mechanism.

## The Problem

When you transfer an NFT position to a gauge using `safeTransferFrom()` directly:

```solidity
// WRONG - DO NOT DO THIS
nft.safeTransferFrom(wallet, gauge, tokenId);
```

The gauge's `onERC721Received()` callback accepts the NFT, but **does NOT register the depositor** in its internal `_stakes` mapping. Without this registration, `withdraw()` will always fail with "NA" (Not Authorized).

## The Correct Flow

Always use the gauge's `deposit()` function:

```solidity
// CORRECT - Always do this
nft.approve(gauge, tokenId);      // Step 1: Approve
gauge.deposit(tokenId);            // Step 2: Deposit (handles registration)
```

The `deposit()` function internally:
1. Verifies caller owns the NFT
2. Calls `safeTransferFrom(caller, gauge, tokenId)`
3. Adds caller to `_stakes[msg.sender]` mapping
4. Emits proper events

## Affected Protocols

This applies to **all Uniswap V3-style CLMM gauge systems**:

| Protocol | Chain | Has Gauges | Risk Level |
|----------|-------|------------|------------|
| Aerodrome | Base | Yes | HIGH |
| Velodrome | Optimism | Yes | HIGH |
| Ramses | Arbitrum | Yes | HIGH |
| Thena | BSC | Yes | HIGH |
| Equalizer | Fantom/Sonic | Yes | HIGH |
| Uniswap V3 | Multi | No native gauges | N/A |

## Implementation Checklist for New Connectors

When adding gauge/staking functionality to any connector:

- [ ] **Never call `safeTransferFrom()` directly** to transfer to gauge
- [ ] **Always use `approve()` + `gauge.deposit()`** pattern
- [ ] **Add ownership verification** before staking
- [ ] **Add already-staked check** to prevent duplicate attempts
- [ ] **Log all staking operations** for debugging
- [ ] **Add warning comments** in code

## Code Template

```typescript
/**
 * Stake an NFT position in the gauge
 *
 * CRITICAL: Uses approve() + deposit() pattern.
 * NEVER use safeTransferFrom() directly!
 */
public async stakePosition(
  signer: Wallet,
  gaugeAddress: string,
  tokenId: BigNumber,
): Promise<ContractTransaction> {
  const nftManager = this.getNftPositionManagerWithSigner(signer);

  // SAFETY CHECK 1: Verify wallet owns the NFT
  const currentOwner = await nftManager.ownerOf(tokenId);
  if (currentOwner.toLowerCase() !== signer.address.toLowerCase()) {
    throw new Error(
      `Wallet ${signer.address} does not own NFT ${tokenId}. ` +
      `Current owner: ${currentOwner}. Cannot stake NFT you don't own.`
    );
  }

  // SAFETY CHECK 2: Verify NFT not already in gauge
  if (currentOwner.toLowerCase() === gaugeAddress.toLowerCase()) {
    throw new Error(
      `NFT ${tokenId} is already in gauge ${gaugeAddress}. ` +
      `If you cannot withdraw it, the deposit may not have been registered correctly.`
    );
  }

  // Step 1: Approve gauge (if needed)
  const approvedAddress = await nftManager.getApproved(tokenId);
  if (approvedAddress.toLowerCase() !== gaugeAddress.toLowerCase()) {
    const approveTx = await nftManager.approve(gaugeAddress, tokenId);
    await approveTx.wait();
  }

  // Step 2: Call gauge.deposit() - ONLY correct way
  const gaugeContract = new Contract(gaugeAddress, GAUGE_ABI, signer);
  return gaugeContract.deposit(tokenId);
}
```

## Recovery Options (If Funds Are Stuck)

If NFTs were transferred incorrectly via `safeTransferFrom()`:

1. **Self-recovery**: Not possible - no public function to register depositor
2. **Protocol admin**: Usually cannot help (permissionless design)
3. **Emergency Council**: Multisig exists but typically won't intervene
4. **Contract upgrade**: Not possible for minimal proxy clones

**Prevention is the ONLY solution.**

## Audit History

| Date | Connector | Issue | Resolution |
|------|-----------|-------|------------|
| 2025-03-16 | Aerodrome | Funds stuck via safeTransferFrom | Added safety checks |

## References

- [Aerodrome CLGauge Source](https://github.com/aerodrome-finance/contracts)
- [EIP-1167 Minimal Proxy](https://eips.ethereum.org/EIPS/eip-1167)
- [Uniswap V3 NFT Positions](https://docs.uniswap.org/contracts/v3/guides/providing-liquidity/mint-a-position)
