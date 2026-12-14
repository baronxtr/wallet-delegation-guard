# How it works

## EIP-7702 in one paragraph

EIP-7702 lets an externally owned account (EOA) — a plain wallet address —
temporarily or permanently delegate its execution to a smart contract. When a
delegation is installed, `eth_getCode(address)` returns a 23-byte *delegation
designator*: the prefix `0xef0100` followed by the 20-byte address of the
delegate contract. Calls to the EOA then execute the delegate's code with the
EOA's authority: its balance, its approvals, its identity.

Delegation is per chain. An address can be a plain EOA on Ethereum and
delegated on Base at the same time, which is why this tool checks each chain
separately and reports each one on its own line.

## What this tool does

For every selected chain it sends exactly two JSON-RPC reads:

1. `eth_chainId` — the endpoint must report the expected chain ID, otherwise
   the answer is discarded as untrusted. This guards against a misconfigured
   or malicious endpoint answering for the wrong network.
2. `eth_getCode(address, "latest")` — the returned bytecode is classified as
   `eoa`, `delegation`, `malformed-delegation`, or `contract`.

Nothing is signed, nothing is sent on-chain, and no key material is ever
requested. The address you check is sent to the RPC endpoints, so treat the
check itself as visible to those operators; use `--rpc` with your own node
for privacy.

## What a delegation does and does not mean

A delegation is a mechanism, not a verdict:

- **Legitimate:** smart-account wallets install delegations so a plain address
  gains batching, session keys, gas sponsorship, and recovery features.
- **Hostile:** an attacker who obtains a private key can install a delegation
  to a sweeper contract. After that, incoming funds can be moved by the
  delegate without any new signature from the victim. Removing the delegation
  requires a transaction signed by the address; if the attacker still holds
  the key, they can reinstall it, so a key-compromised address stays burned
  even after a revoke.

The safe question is never "is there a delegation?" but "do I recognize this
delegate, on this chain, and did I install it?" This tool gives you the facts
to answer that; it does not label unknown delegates as malicious.

## Limits

- A clean result is a point-in-time read. A delegation can be installed one
  block later.
- Token approvals (`approve` / `setApprovalForAll`), leaked keys, and phishing
  signatures are invisible to `eth_getCode`. This tool complements an approval
  checker; it does not replace one.
- Public RPC endpoints can rate-limit or go down. Those chains are reported
  as `unknown`, and the summary says so. Unknown is never counted as clean.
