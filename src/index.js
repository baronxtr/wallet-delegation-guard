import { CHAINS, findChain } from "./chains.js";

export { CHAINS, findChain };

// EIP-7702 delegation designator: 0xef0100 followed by a 20-byte address.
const DELEGATION_PREFIX = "0xef0100";
const DELEGATION_LENGTH = 2 + 3 * 2 + 20 * 2; // "0x" + 23 bytes as hex

export function normalizeAddress(address) {
  if (typeof address !== "string" || !/^0x[0-9a-fA-F]{40}$/.test(address.trim())) {
    throw new TypeError(
      `Invalid EVM address: ${JSON.stringify(address)}. Expected 0x followed by 40 hex characters.`
    );
  }
  return address.trim().toLowerCase();
}

/**
 * Classify the result of eth_getCode for an address.
 * - "eoa": no code. A plain externally owned account on this chain.
 * - "delegation": EIP-7702 designator pointing at `delegate`.
 * - "contract": other bytecode (smart contract / smart account).
 * - "malformed-delegation": starts with the designator prefix but is not
 *   exactly 23 bytes. Treat as needing review, never as clean.
 */
export function classifyCode(code) {
  if (typeof code !== "string" || !/^0x([0-9a-fA-F]{2})*$/.test(code)) {
    throw new TypeError(`Invalid eth_getCode result: ${JSON.stringify(code)}`);
  }
  const hex = code.toLowerCase();
  if (hex === "0x") return { kind: "eoa", delegate: null, codeBytes: 0 };
  const codeBytes = (hex.length - 2) / 2;
  if (hex.startsWith(DELEGATION_PREFIX)) {
    if (hex.length === DELEGATION_LENGTH) {
      return { kind: "delegation", delegate: "0x" + hex.slice(DELEGATION_PREFIX.length), codeBytes };
    }
    return { kind: "malformed-delegation", delegate: null, codeBytes };
  }
  return { kind: "contract", delegate: null, codeBytes };
}

async function rpcCall(fetchImpl, url, method, params, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status} from RPC endpoint`);
    const body = await res.json();
    if (body.error) throw new Error(`RPC error: ${body.error.message ?? JSON.stringify(body.error)}`);
    if (!("result" in body)) throw new Error("RPC response has no result field");
    return body.result;
  } finally {
    clearTimeout(timer);
  }
}

async function checkChain(fetchImpl, chain, address, rpcUrl, timeoutMs) {
  const started = Date.now();
  const base = {
    chainId: chain.id,
    slug: chain.slug,
    name: chain.name,
    rpc: rpcUrl,
  };
  try {
    const reported = await rpcCall(fetchImpl, rpcUrl, "eth_chainId", [], timeoutMs);
    // Strict hex-quantity check: Number.parseInt("0x2105garbage", 16) is
    // 8453, so a malformed eth_chainId must not pass the trust check.
    const reportedId =
      typeof reported === "string" && /^0x[0-9a-fA-F]+$/.test(reported)
        ? Number.parseInt(reported, 16)
        : NaN;
    if (reportedId !== chain.id) {
      return {
        ...base,
        status: "error",
        kind: null,
        delegate: null,
        codeBytes: null,
        latencyMs: Date.now() - started,
        error: `RPC endpoint reports chain ID ${Number.isNaN(reportedId) ? JSON.stringify(reported) : reportedId}, expected ${chain.id}; response not trusted`,
      };
    }
    const code = await rpcCall(fetchImpl, rpcUrl, "eth_getCode", [address, "latest"], timeoutMs);
    const { kind, delegate, codeBytes } = classifyCode(code);
    return {
      ...base,
      status: "ok",
      kind,
      delegate,
      codeBytes,
      latencyMs: Date.now() - started,
      error: null,
    };
  } catch (err) {
    return {
      ...base,
      status: "error",
      kind: null,
      delegate: null,
      codeBytes: null,
      latencyMs: Date.now() - started,
      // An unreachable chain is "unknown", never "clean".
      error: err.name === "AbortError" ? `Timed out after ${timeoutMs} ms` : err.message,
    };
  }
}

/**
 * Check one address across chains. Read-only: sends eth_chainId and
 * eth_getCode only. Never signs, never needs a key.
 *
 * @param {string} address EVM address (0x + 40 hex chars)
 * @param {object} [options]
 * @param {string[]} [options.chains] chain slugs or IDs; default: all
 * @param {Object<string,string>} [options.rpcOverrides] slug -> RPC URL
 * @param {number} [options.timeoutMs] per-request timeout, default 10000
 * @param {Function} [options.fetchImpl] injectable fetch (tests)
 * @returns {Promise<{address: string, checkedAt: string, results: object[], summary: object}>}
 */
export async function checkAddress(address, options = {}) {
  const normalized = normalizeAddress(address);
  const timeoutMs = options.timeoutMs ?? 10_000;
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchImpl !== "function") {
    throw new TypeError("No fetch implementation available; use Node.js >= 18 or pass fetchImpl.");
  }

  let selected = CHAINS;
  if (options.chains?.length) {
    // Dedupe: "--chain base,base" (or "base,8453") must not double-count
    // one chain in the summary.
    const seen = new Set();
    selected = [];
    for (const key of options.chains) {
      const chain = findChain(key);
      if (!chain) {
        throw new TypeError(
          `Unknown chain: ${JSON.stringify(key)}. Known chains: ${CHAINS.map((c) => c.slug).join(", ")}`
        );
      }
      if (!seen.has(chain.slug)) {
        seen.add(chain.slug);
        selected.push(chain);
      }
    }
  }

  const overrides = options.rpcOverrides ?? {};
  for (const [slug, url] of Object.entries(overrides)) {
    // A mistyped override slug must fail loudly. Silently ignoring it would
    // send the checked address to the default public RPC even though the
    // user asked for their own endpoint.
    if (!CHAINS.some((c) => c.slug === slug)) {
      throw new TypeError(
        `Unknown RPC override chain: ${JSON.stringify(slug)}. Known chains: ${CHAINS.map((c) => c.slug).join(", ")}`
      );
    }
    if (typeof url !== "string" || url.trim() === "") {
      throw new TypeError(`RPC override for ${slug} must be a non-empty URL string.`);
    }
  }
  const results = await Promise.all(
    selected.map((chain) =>
      checkChain(fetchImpl, chain, normalized, overrides[chain.slug] ?? chain.rpc, timeoutMs)
    )
  );

  const summary = {
    chainsChecked: results.length,
    delegations: results.filter((r) => r.kind === "delegation").length,
    malformedDelegations: results.filter((r) => r.kind === "malformed-delegation").length,
    contracts: results.filter((r) => r.kind === "contract").length,
    eoas: results.filter((r) => r.kind === "eoa").length,
    errors: results.filter((r) => r.status === "error").length,
  };
  summary.needsReview = summary.delegations + summary.malformedDelegations > 0;
  summary.allChainsAnswered = summary.errors === 0;

  return { address: normalized, checkedAt: new Date().toISOString(), results, summary };
}
