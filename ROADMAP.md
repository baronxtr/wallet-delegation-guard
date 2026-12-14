# Roadmap

Direction, not promises. Items move when users ask and when the data source
can be verified; nothing ships that labels an address or delegate without a
primary source.

## Now (0.1.x)

- Keep the nine default chains' public endpoints healthy; replace dead ones.
- Triage issues weekly and answer chain-addition requests with the
  verification steps in `docs/adding-a-chain.md`.

## Next

- **Known-delegate registry** with sourced entries for widely deployed
  smart-account delegates, so a recognized delegate reads differently from an
  unknown one. Every entry needs a primary source link and a review date.
- **More chains** where a keyless public RPC answers reliably, prioritized by
  user requests.
- **Watch mode**: re-check an address on an interval and print only changes,
  for monitoring an address you are about to receive funds on.

## Later, if demand is real

- Approval-risk companion checks (ERC-20 allowances, `setApprovalForAll`)
  as a separate, clearly scoped command, since they need log indexing rather
  than a single `eth_getCode`.
- A static web version that runs the same checks in the browser with the
  user's own RPC endpoints, keeping the no-key, read-only rule.

## Explicitly out of scope

- Signing, revoking delegations, rescuing funds, or any transaction sending.
- Scoring addresses as "safe". This tool reports facts per chain; the verdict
  belongs to the address owner.
