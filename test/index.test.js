import { test } from "node:test";
import assert from "node:assert/strict";
import { checkAddress, classifyCode, normalizeAddress, CHAINS } from "../src/index.js";

const ADDRESS = "0xd8da6bf26964af9d7eed9e03e53415d37aa96045";
const DELEGATE = "0x1234567890abcdef1234567890abcdef12345678";

test("normalizeAddress accepts mixed case and lowercases", () => {
  assert.equal(normalizeAddress("0xd8dA6BF26964aF9D7eed9e03E53415D37aA96045"), ADDRESS);
});

test("normalizeAddress rejects malformed input", () => {
  for (const bad of ["", "0x123", ADDRESS.slice(2), "0x" + "g".repeat(40), null, 42]) {
    assert.throws(() => normalizeAddress(bad), TypeError);
  }
});

test("classifyCode: empty code is a plain EOA", () => {
  assert.deepEqual(classifyCode("0x"), { kind: "eoa", delegate: null, codeBytes: 0 });
});

test("classifyCode: EIP-7702 designator extracts the delegate", () => {
  const code = "0xef0100" + DELEGATE.slice(2);
  assert.deepEqual(classifyCode(code), { kind: "delegation", delegate: DELEGATE, codeBytes: 23 });
});

test("classifyCode: truncated designator is malformed, not clean", () => {
  assert.equal(classifyCode("0xef0100" + "ab".repeat(10)).kind, "malformed-delegation");
  assert.equal(classifyCode("0xef0100" + "ab".repeat(21)).kind, "malformed-delegation");
});

test("classifyCode: other bytecode is a contract", () => {
  assert.equal(classifyCode("0x6080604052").kind, "contract");
});

test("classifyCode rejects non-hex results", () => {
  assert.throws(() => classifyCode("0xzz"), TypeError);
  assert.throws(() => classifyCode(null), TypeError);
});

function fakeFetch(codeBySlug, { wrongChainId = false, failSlugs = [] } = {}) {
  return async (url, init) => {
    const chain = CHAINS.find((c) => c.rpc === url);
    const { method } = JSON.parse(init.body);
    if (chain && failSlugs.includes(chain.slug)) throw new Error("connection refused");
    const result =
      method === "eth_chainId"
        ? "0x" + (wrongChainId ? 999999 : chain.id).toString(16)
        : (codeBySlug[chain.slug] ?? "0x");
    return { ok: true, status: 200, json: async () => ({ jsonrpc: "2.0", id: 1, result }) };
  };
}

test("checkAddress reports delegation per chain and summarizes", async () => {
  const fetchImpl = fakeFetch({ base: "0xef0100" + DELEGATE.slice(2) });
  const report = await checkAddress(ADDRESS, { fetchImpl });
  assert.equal(report.summary.chainsChecked, CHAINS.length);
  assert.equal(report.summary.delegations, 1);
  assert.equal(report.summary.needsReview, true);
  const base = report.results.find((r) => r.slug === "base");
  assert.equal(base.delegate, DELEGATE);
});

test("checkAddress: unreachable chain is unknown, never clean", async () => {
  const fetchImpl = fakeFetch({}, { failSlugs: ["ethereum"] });
  const report = await checkAddress(ADDRESS, { fetchImpl });
  assert.equal(report.summary.errors, 1);
  assert.equal(report.summary.allChainsAnswered, false);
  assert.equal(report.results.find((r) => r.slug === "ethereum").kind, null);
});

test("checkAddress: RPC reporting the wrong chain ID is not trusted", async () => {
  const fetchImpl = fakeFetch({}, { wrongChainId: true });
  const report = await checkAddress(ADDRESS, { fetchImpl, chains: ["base"] });
  assert.equal(report.results[0].status, "error");
  assert.match(report.results[0].error, /not trusted/);
});

test("checkAddress: chain selection and unknown chain error", async () => {
  const fetchImpl = fakeFetch({});
  const report = await checkAddress(ADDRESS, { fetchImpl, chains: ["8453"] });
  assert.equal(report.results.length, 1);
  assert.equal(report.results[0].slug, "base");
  await assert.rejects(() => checkAddress(ADDRESS, { fetchImpl, chains: ["nope"] }), TypeError);
});

test("checkAddress: RPC override URL is used", async () => {
  const seen = [];
  const fetchImpl = async (url, init) => {
    seen.push(url);
    const { method } = JSON.parse(init.body);
    const result = method === "eth_chainId" ? "0x2105" : "0x";
    return { ok: true, status: 200, json: async () => ({ result }) };
  };
  await checkAddress(ADDRESS, {
    fetchImpl,
    chains: ["base"],
    rpcOverrides: { base: "https://my-own-node.example" },
  });
  assert.ok(seen.every((u) => u === "https://my-own-node.example"));
});

test("checkAddress: unknown RPC override slug fails instead of using the public RPC", async () => {
  const fetchImpl = fakeFetch({});
  await assert.rejects(
    () =>
      checkAddress(ADDRESS, {
        fetchImpl,
        chains: ["base"],
        rpcOverrides: { bas: "https://my-own-node.example" },
      }),
    TypeError
  );
  await assert.rejects(
    () => checkAddress(ADDRESS, { fetchImpl, rpcOverrides: { base: "" } }),
    TypeError
  );
});

test("checkAddress: duplicate chain selection is checked once", async () => {
  const fetchImpl = fakeFetch({});
  const report = await checkAddress(ADDRESS, {
    fetchImpl,
    chains: ["base", "8453", "base"],
  });
  assert.equal(report.summary.chainsChecked, 1);
  assert.equal(report.results[0].slug, "base");
});

test("checkAddress: malformed eth_chainId is not trusted", async () => {
  // Number.parseInt("0x2105garbage", 16) === 8453 (Base), so a loose parse
  // would trust an endpoint that answered nonsense.
  for (const reported of ["0x2105garbage", "8453", 8453, "0x", null]) {
    const fetchImpl = async (url, init) => {
      const { method } = JSON.parse(init.body);
      const result = method === "eth_chainId" ? reported : "0x";
      return { ok: true, status: 200, json: async () => ({ result }) };
    };
    const report = await checkAddress(ADDRESS, { fetchImpl, chains: ["base"] });
    assert.equal(report.results[0].status, "error", `reported=${JSON.stringify(reported)}`);
    assert.match(report.results[0].error, /not trusted/);
    assert.equal(report.summary.allChainsAnswered, false);
  }
});
