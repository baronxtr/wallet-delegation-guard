#!/usr/bin/env node
import { checkAddress, CHAINS } from "../src/index.js";

const HELP = `wallet-delegation-guard - read-only EIP-7702 delegation checker

Usage:
  wallet-delegation-guard <address> [options]

Options:
  --chain <slug,slug>   Only check these chains (default: all ${CHAINS.length})
  --rpc <slug>=<url>    Override the RPC endpoint for one chain (repeatable)
  --timeout <ms>        Per-request timeout (default: 10000)
  --json                Print machine-readable JSON
  --help                Show this help

Chains: ${CHAINS.map((c) => c.slug).join(", ")}

Exit codes:
  0  No delegation found on any chain that answered
  2  At least one delegation (or malformed delegation) found: review needed
  3  No chain could be checked (all RPC requests failed)
  64 Usage error

This tool only sends eth_chainId and eth_getCode. It never asks for a
private key or seed phrase, and it never signs anything. A delegation is
not proof of compromise - smart accounts delegate legitimately - but a
delegation you do not recognize must be reviewed before you fund or use
the address. An unreachable chain is reported as unknown, never as clean.`;

function parseArgs(argv) {
  const opts = { chains: null, rpcOverrides: {}, timeoutMs: 10_000, json: false };
  let address = null;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") return { help: true };
    else if (arg === "--json") opts.json = true;
    else if (arg === "--chain") opts.chains = (argv[++i] ?? "").split(",").filter(Boolean);
    else if (arg === "--timeout") opts.timeoutMs = Number(argv[++i]);
    else if (arg === "--rpc") {
      const pair = argv[++i] ?? "";
      const eq = pair.indexOf("=");
      if (eq < 1) throw new Error(`--rpc expects <slug>=<url>, got: ${pair}`);
      opts.rpcOverrides[pair.slice(0, eq)] = pair.slice(eq + 1);
    } else if (arg.startsWith("-")) throw new Error(`Unknown option: ${arg}`);
    else if (address === null) address = arg;
    else throw new Error(`Unexpected extra argument: ${arg}`);
  }
  if (!address) throw new Error("Missing address. Run with --help for usage.");
  if (!Number.isFinite(opts.timeoutMs) || opts.timeoutMs <= 0) {
    throw new Error("--timeout must be a positive number of milliseconds.");
  }
  return { address, opts };
}

function printReport(report) {
  console.log(`Address: ${report.address}`);
  console.log(`Checked: ${report.checkedAt}\n`);
  for (const r of report.results) {
    if (r.status === "error") {
      console.log(`  ?  ${r.name.padEnd(18)} unknown - ${r.error}`);
    } else if (r.kind === "delegation") {
      console.log(`  !  ${r.name.padEnd(18)} DELEGATED to ${r.delegate}`);
    } else if (r.kind === "malformed-delegation") {
      console.log(`  !  ${r.name.padEnd(18)} MALFORMED delegation designator (${r.codeBytes} bytes)`);
    } else if (r.kind === "contract") {
      console.log(`  #  ${r.name.padEnd(18)} contract code (${r.codeBytes} bytes)`);
    } else {
      console.log(`  .  ${r.name.padEnd(18)} plain EOA, no delegation`);
    }
  }
  const s = report.summary;
  console.log(
    `\nSummary: ${s.delegations} delegation(s), ${s.malformedDelegations} malformed, ` +
      `${s.contracts} contract(s), ${s.eoas} plain EOA(s), ${s.errors} unknown ` +
      `of ${s.chainsChecked} chain(s).`
  );
  if (s.needsReview) {
    console.log(
      "Review needed: a delegation lets the delegate contract act with this\n" +
        "address's authority on that chain. Legitimate smart accounts do this;\n" +
        "a delegate you do not recognize means do not fund or use this address\n" +
        "until you understand it. See docs/how-it-works.md."
    );
  }
  if (!s.allChainsAnswered) {
    console.log("Note: unknown chains were NOT verified clean. Re-run or pass --rpc.");
  }
}

try {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log(HELP);
    process.exit(0);
  }
  const report = await checkAddress(parsed.address, parsed.opts);
  if (parsed.opts.json) console.log(JSON.stringify(report, null, 2));
  else printReport(report);
  if (report.summary.needsReview) process.exit(2);
  if (report.summary.errors === report.summary.chainsChecked) process.exit(3);
  process.exit(0);
} catch (err) {
  console.error(`Error: ${err.message}`);
  process.exit(64);
}
