// Maintainer check: every default RPC endpoint must answer eth_chainId
// with the chain ID it claims. Exits non-zero if any endpoint is dead or
// answering for the wrong chain, so CI can flag it before users hit it.
import { CHAINS } from "../src/chains.js";

let failures = 0;
for (const chain of CHAINS) {
  const started = Date.now();
  try {
    const res = await fetch(chain.rpc, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_chainId", params: [] }),
      signal: AbortSignal.timeout(15_000),
    });
    const body = await res.json();
    const reported = Number.parseInt(body.result, 16);
    if (reported !== chain.id) {
      failures++;
      console.log(`FAIL ${chain.slug}: reports chain ID ${reported}, expected ${chain.id}`);
    } else {
      console.log(`ok   ${chain.slug} (${Date.now() - started} ms)`);
    }
  } catch (err) {
    failures++;
    console.log(`FAIL ${chain.slug}: ${err.message}`);
  }
}

if (failures > 0) {
  console.log(`\n${failures} of ${CHAINS.length} endpoints unhealthy.`);
  process.exit(1);
}
console.log(`\nAll ${CHAINS.length} endpoints healthy.`);
