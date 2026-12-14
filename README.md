# wallet-delegation-guard

Read-only CLI and library that checks whether an EVM address carries an
**EIP-7702 delegation** on each chain — before you fund it, mint from it, or
trust it with a claim.

Since EIP-7702 shipped, an ordinary wallet address can silently point at a
contract that acts with the address's full authority on that chain. Smart
accounts use this legitimately. Attackers who obtain a key also use it: the
delegation stays installed, and any funds that later arrive at the address can
be swept by the delegate. Checking one chain in one explorer is easy to forget;
this tool checks nine chains in one command and refuses to call an unreachable
chain "clean".

**It never asks for a private key or seed phrase, never signs, and sends only
`eth_chainId` and `eth_getCode`.** The only thing that leaves your machine is
the address you type, sent to the RPC endpoints listed in
[`src/chains.js`](src/chains.js) — or to your own node if you pass `--rpc`.

## Quick start

Requires Node.js 18 or newer. No dependencies.

```bash
git clone https://github.com/baronxtr/wallet-delegation-guard.git
cd wallet-delegation-guard
node bin/cli.js 0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045
```

Real output for that address (2026-12-14; delegations change over time):

```text
Address: 0xd8da6bf26964af9d7eed9e03e53415d37aa96045

  !  Ethereum           DELEGATED to 0x5a7fc11397e9a8ad41bf10bf13f22b0a63f96f6d
  !  Base               DELEGATED to 0x5a7fc11397e9a8ad41bf10bf13f22b0a63f96f6d
  !  BNB Smart Chain    DELEGATED to 0x5a7fc11397e9a8ad41bf10bf13f22b0a63f96f6d
  .  Arbitrum One       plain EOA, no delegation
  !  Optimism           DELEGATED to 0x5a7fc11397e9a8ad41bf10bf13f22b0a63f96f6d
  .  Polygon            plain EOA, no delegation
  .  Avalanche C-Chain  plain EOA, no delegation
  .  Linea              plain EOA, no delegation
  .  Scroll             plain EOA, no delegation

Summary: 4 delegation(s), 0 malformed, 0 contract(s), 5 plain EOA(s), 0 unknown of 9 chain(s).
```

## Usage

```bash
node bin/cli.js <address> [options]

  --chain <slug,slug>   Only check these chains (default: all)
  --rpc <slug>=<url>    Override the RPC endpoint for one chain (repeatable)
  --timeout <ms>        Per-request timeout (default: 10000)
  --json                Print machine-readable JSON
  --help                Show help
```

Chains: `ethereum`, `base`, `bsc`, `arbitrum`, `optimism`, `polygon`,
`avalanche`, `linea`, `scroll`.

Exit codes, designed for scripts and CI:

| Code | Meaning |
| ---- | ------- |
| 0 | No delegation found on any chain that answered |
| 2 | At least one delegation (or malformed designator) found — review needed |
| 3 | No chain could be checked at all |
| 64 | Usage error |

## Library use

```js
import { checkAddress } from "wallet-delegation-guard";

const report = await checkAddress("0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045", {
  chains: ["ethereum", "base"],
  rpcOverrides: { base: "https://my-own-node.example" },
});

if (report.summary.needsReview) {
  for (const r of report.results.filter((r) => r.kind === "delegation")) {
    console.log(`${r.name}: delegated to ${r.delegate}`);
  }
}
if (!report.summary.allChainsAnswered) {
  console.log("Some chains are unknown, not verified clean.");
}
```

## How to read the result

- **plain EOA** — no code on that chain. No delegation there right now.
- **DELEGATED to 0x…** — an EIP-7702 designator points at that contract,
  which can act with this address's authority on that chain. This is **not
  proof of compromise**: legitimate smart accounts delegate on purpose. But if
  you do not recognize the delegate, do not fund or use the address until you
  understand it. Revoking a delegation is a signed transaction from the
  address itself; if an attacker also holds the key, they can reinstall it —
  treat the address as burned and move to a fresh one.
- **contract** — the address holds other bytecode (a smart contract or smart
  account), not a 7702 designator.
- **unknown** — the RPC endpoint did not answer, or answered for the wrong
  chain ID. Unknown is never reported as clean. Re-run, or pass `--rpc` with
  an endpoint you trust.

More background: [docs/how-it-works.md](docs/how-it-works.md).

## Trust and privacy

- Every RPC response is checked: the endpoint must report the expected
  `eth_chainId`, or its answer is discarded.
- Public RPC operators can see the address you check and your IP address.
  Use `--rpc` with your own node if that matters to you.
- A clean result is a point-in-time read of `eth_getCode`. It does not prove
  an address is safe: token approvals, a leaked key, and future delegations
  are outside what this tool can see.

## Development

```bash
npm test   # node:test suite, no network needed (fetch is injected)
```

Contributions welcome — especially new chains with a reliable public RPC, and
sourced entries for a known-delegate registry. See
[CONTRIBUTING.md](CONTRIBUTING.md) and [ROADMAP.md](ROADMAP.md).

## Bahasa Indonesia

Penjelasan singkat dalam Bahasa Indonesia: [README.id.md](README.id.md).

## License

[MIT](LICENSE)
