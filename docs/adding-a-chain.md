# Adding a chain

1. Confirm the chain supports `eth_getCode` and note its numeric chain ID
   from an authoritative source (the chain's own documentation or
   chainlist.org).
2. Pick a public RPC endpoint that answers without an API key. Prefer the
   chain's official public endpoint or a well-known public provider.
3. Verify the endpoint yourself before opening a pull request:

   ```bash
   curl -s -X POST <rpc-url> -H 'content-type: application/json' \
     -d '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'
   ```

   The hex result must equal the chain ID you are adding.
4. Add one entry to `CHAINS` in `src/chains.js` with `id`, `slug` (lowercase,
   hyphenated), `name`, and `rpc`.
5. Update the chain list in `README.md` and add a `CHANGELOG.md` entry under
   "Unreleased".
6. Run `npm test`, then check a known address on the new chain only:

   ```bash
   node bin/cli.js 0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045 --chain <slug>
   ```

Chains whose public endpoints require keys, or that answer for the wrong
chain ID, will not be merged — the runtime check would discard them anyway.
