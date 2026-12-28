# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/).

## [Unreleased]

### Fixed

- An RPC override with an unknown chain slug (for example a typo in
  `--rpc bas=<url>`) now fails with an error instead of being silently
  ignored, which previously sent the checked address to the default public
  RPC even though the user asked for their own endpoint. Empty override
  URLs are rejected too.
- Selecting the same chain twice (`--chain base,8453`) now checks it once
  instead of double-counting it in the summary.
- A malformed `eth_chainId` result (for example `0x2105garbage`, a decimal
  string, or a JSON number) no longer passes the RPC trust check. The loose
  `parseInt` previously read `0x2105garbage` as Base's chain ID and trusted
  the endpoint; such chains are now reported unknown, never clean.

## [0.1.0] - 2026-12-15

### Added

- CLI and library that check an EVM address for EIP-7702 delegations across
  nine chains: Ethereum, Base, BNB Smart Chain, Arbitrum One, Optimism,
  Polygon, Avalanche C-Chain, Linea, and Scroll.
- Per-chain classification: plain EOA, delegation (with delegate address),
  malformed designator, contract, or unknown.
- RPC trust check: an endpoint whose `eth_chainId` does not match the chain
  is discarded, and unreachable chains are reported as unknown, never clean.
- `--chain`, `--rpc`, `--timeout`, and `--json` options; exit codes 0, 2, 3,
  and 64 for scripting and CI.
- Test suite using injected fetch (no network), GitHub Actions CI on Node
  18/20/22, contributor and security documentation, and a Bahasa Indonesia
  README.
