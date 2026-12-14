# Contributing

Thanks for helping keep this tool accurate. It is small on purpose: zero
dependencies, read-only, and honest about what it cannot verify.

## Ground rules

- **Never add signing, key handling, or transaction sending.** This tool only
  reads. A pull request that asks users for a private key or seed phrase will
  be closed.
- **Unknown is never clean.** Any change that turns an RPC failure, a timeout,
  or a wrong-chain-ID answer into a passing result will not be merged.
- **No unverified labels.** Do not mark a delegate contract as safe or
  malicious without a primary source linked in the pull request.
- **Zero runtime dependencies.** Node.js built-ins only, Node >= 18.

## Workflow

1. Open an issue first for anything larger than a chain addition or a typo,
   so we can agree on scope.
2. Fork, branch, and make the change with tests. `npm test` must pass without
   network access — inject `fetchImpl` instead of calling live endpoints.
3. Update `CHANGELOG.md` under "Unreleased".
4. Open the pull request and describe how you verified the change, including
   any live checks you ran manually.

## Adding a chain

See [docs/adding-a-chain.md](docs/adding-a-chain.md).

## Reporting a security issue

See [SECURITY.md](SECURITY.md). Please do not open a public issue for a
vulnerability in this tool itself.
