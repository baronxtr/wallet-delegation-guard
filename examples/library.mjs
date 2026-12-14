// Library example: check one address on two chains, with your own Base RPC.
// Run from the repository root: node examples/library.mjs
import { checkAddress } from "../src/index.js";

const report = await checkAddress("0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045", {
  chains: ["ethereum", "base"],
  // rpcOverrides: { base: "https://my-own-node.example" },
});

for (const r of report.results) {
  console.log(r.slug, r.status, r.kind, r.delegate ?? r.error ?? "");
}
console.log("needsReview:", report.summary.needsReview);
console.log("allChainsAnswered:", report.summary.allChainsAnswered);
