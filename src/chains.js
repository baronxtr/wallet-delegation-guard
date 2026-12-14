// Default public RPC endpoints. Every endpoint is verified at runtime:
// the tool calls eth_chainId and refuses to trust a response whose chain ID
// does not match the chain it claims to be. Override any endpoint with
// --rpc <chain>=<url> (CLI) or the `rpcOverrides` option (library).
export const CHAINS = [
  { id: 1, slug: "ethereum", name: "Ethereum", rpc: "https://ethereum-rpc.publicnode.com" },
  { id: 8453, slug: "base", name: "Base", rpc: "https://base-rpc.publicnode.com" },
  { id: 56, slug: "bsc", name: "BNB Smart Chain", rpc: "https://bsc-rpc.publicnode.com" },
  { id: 42161, slug: "arbitrum", name: "Arbitrum One", rpc: "https://arbitrum-one-rpc.publicnode.com" },
  { id: 10, slug: "optimism", name: "Optimism", rpc: "https://optimism-rpc.publicnode.com" },
  { id: 137, slug: "polygon", name: "Polygon", rpc: "https://polygon-bor-rpc.publicnode.com" },
  { id: 43114, slug: "avalanche", name: "Avalanche C-Chain", rpc: "https://avalanche-c-chain-rpc.publicnode.com" },
  { id: 59144, slug: "linea", name: "Linea", rpc: "https://linea-rpc.publicnode.com" },
  { id: 534352, slug: "scroll", name: "Scroll", rpc: "https://scroll-rpc.publicnode.com" },
];

export function findChain(slugOrId) {
  const key = String(slugOrId).toLowerCase();
  return CHAINS.find((c) => c.slug === key || String(c.id) === key) ?? null;
}
