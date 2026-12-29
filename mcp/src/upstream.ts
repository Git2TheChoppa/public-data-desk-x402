import { Endpoint } from "./catalog.js";
import type { FetchLike } from "./call.js";

/**
 * Direct public-upstream fallbacks used only when a catalogued *.onrender.com host is unavailable
 * (HTTP 503 / suspended, gateway error, or network failure) AND the caller supplied a payment_signature.
 * Unpaid calls never receive data here; they get catalog-derived payment requirements instead.
 *
 * Every payload is a simplified snapshot built from public APIs (DefiLlama, mempool.space, SEC EDGAR,
 * Polymarket Gamma, DexScreener, Hyperliquid, CoinGecko, alternative.me, public RPCs). It is not the
 * paid service's own computed output, and it is labelled as such.
 */

export interface UpstreamResult {
  ok: boolean;
  data?: unknown;
  sources: string[];
  error?: string;
}

const UA = "public-data-desk-x402-mcp/1.0 (+https://github.com/Git2TheChoppa/public-data-desk-x402)";
/** SEC EDGAR requires a declared User-Agent with contact info (brand contact only). */
const SEC_UA = "Public Data Desk research hello@publicdatadesk.com";
const UPSTREAM_TIMEOUT_MS = 20_000;

/** Catalog chain slug -> names used by DefiLlama chains / yields / stablecoins. */
const CHAINS: Record<string, { chains: string; yields: string; stables: string }> = {};
for (const slug of [
  "algorand", "aptos", "arbitrum", "avalanche", "base", "berachain", "blast", "cardano", "celo", "cronos", "fantom",
  "flare", "gnosis", "hedera", "injective", "ink", "kaia", "linea", "mantle", "mode", "monad", "scroll", "sei", "solana",
  "soneium", "sonic", "starknet", "stellar", "sui", "tron", "unichain",
]) {
  const name = slug[0].toUpperCase() + slug.slice(1);
  CHAINS[slug] = { chains: name, yields: name, stables: name };
}
CHAINS.bsc = { chains: "BSC", yields: "BSC", stables: "BSC" };
CHAINS.ethereum = { chains: "Ethereum", yields: "Ethereum", stables: "Ethereum" };
CHAINS.near = { chains: "Near", yields: "Near", stables: "Near" };
CHAINS.ton = { chains: "TON", yields: "TON", stables: "TON" };
CHAINS.hyperliquid = { chains: "Hyperliquid L1", yields: "Hyperliquid L1", stables: "Hyperliquid L1" };
CHAINS.optimism = { chains: "Optimism", yields: "OP Mainnet", stables: "OP Mainnet" };
CHAINS.polygon = { chains: "Polygon", yields: "Polygon", stables: "Polygon" };
CHAINS.worldchain = { chains: "World Chain", yields: "World Chain", stables: "World Chain" };
CHAINS.zksync = { chains: "ZKsync Era", yields: "ZKsync Era", stables: "ZKsync Era" };

type Query = Record<string, string | number | boolean>;

async function getJson(fetchImpl: FetchLike, url: string, init?: RequestInit): Promise<any> {
  const resp = await fetchImpl(url, {
    ...init,
    headers: { Accept: "application/json", "User-Agent": UA, ...(init?.headers as Record<string, string> | undefined) },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!resp.ok) throw new Error(`${new URL(url).hostname} returned HTTP ${resp.status}`);
  return resp.json();
}

async function getText(fetchImpl: FetchLike, url: string, accept = "*/*", ua = UA): Promise<string> {
  const resp = await fetchImpl(url, {
    headers: { Accept: accept, "User-Agent": ua },
    signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
  });
  if (!resp.ok) throw new Error(`${new URL(url).hostname} returned HTTP ${resp.status}`);
  return resp.text();
}

const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const round = (v: unknown, d = 2): number | null => {
  const n = num(v);
  return n === null ? null : Math.round(n * 10 ** d) / 10 ** d;
};
function clampInt(v: unknown, def: number, min: number, max: number): number {
  const n = Number(v);
  if (!Number.isFinite(n)) return def;
  return Math.max(min, Math.min(max, Math.floor(n)));
}
const truthy = (v: unknown) => v === true || v === "true" || v === 1 || v === "1";
const nowIso = () => new Date().toISOString();

// ---------- DefiLlama chain packs ----------

async function chainTvlProtocols(fetchImpl: FetchLike, slug: string, limit: number) {
  const names = CHAINS[slug];
  const [chains, protocols] = await Promise.all([
    getJson(fetchImpl, "https://api.llama.fi/v2/chains"),
    getJson(fetchImpl, "https://api.llama.fi/protocols"),
  ]);
  const sorted = [...(chains as any[])].filter((c) => num(c.tvl) !== null).sort((a, b) => b.tvl - a.tvl);
  const idx = sorted.findIndex((c) => c.name === names.chains);
  const total = sorted.reduce((s, c) => s + (c.tvl > 0 ? c.tvl : 0), 0);
  const onChain = (protocols as any[])
    .filter((p) => p.category !== "CEX" && p.chainTvls && num(p.chainTvls[names.chains]) !== null && p.chainTvls[names.chains] > 0)
    .map((p) => ({
      protocol: p.name,
      category: p.category ?? null,
      chain_tvl_usd: round(p.chainTvls[names.chains]),
      tvl_change_1d_pct: round(p.change_1d),
      tvl_change_7d_pct: round(p.change_7d),
    }))
    .sort((a, b) => (b.chain_tvl_usd ?? 0) - (a.chain_tvl_usd ?? 0));
  const sum = onChain.reduce((s, p) => s + (p.chain_tvl_usd ?? 0), 0);
  const top = onChain.slice(0, limit).map((p, i) => ({ rank: i + 1, ...p, share_pct: sum > 0 ? round(((p.chain_tvl_usd ?? 0) / sum) * 100) : null }));
  const top3 = onChain.slice(0, 3).reduce((s, p) => s + (p.chain_tvl_usd ?? 0), 0);
  return {
    chain: names.chains,
    chain_tvl_usd: idx >= 0 ? round(sorted[idx].tvl) : null,
    chain_tvl_rank: idx >= 0 ? idx + 1 : null,
    chains_ranked: sorted.length,
    share_of_all_chain_tvl_pct: idx >= 0 && total > 0 ? round((sorted[idx].tvl / total) * 100, 3) : null,
    protocols_on_chain: onChain.length,
    top3_share_pct: sum > 0 ? round((top3 / sum) * 100) : null,
    top_protocols: top,
    change_note: "DefiLlama change_1d/change_7d are protocol-wide (% across all chains).",
  };
}

async function chainYieldsStablecoins(fetchImpl: FetchLike, slug: string, limit: number) {
  const names = CHAINS[slug];
  const [poolsResp, stables] = await Promise.all([
    getJson(fetchImpl, "https://yields.llama.fi/pools"),
    getJson(fetchImpl, "https://stablecoins.llama.fi/stablecoinchains"),
  ]);
  const pools = ((poolsResp?.data ?? []) as any[])
    .filter((p) => p.chain === names.yields && (num(p.tvlUsd) ?? 0) >= 100_000)
    .sort((a, b) => (b.tvlUsd ?? 0) - (a.tvlUsd ?? 0));
  const stablePools = pools.filter((p) => p.stablecoin);
  const st = (stables as any[]).find((s) => s.name === names.stables);
  const circ = st?.totalCirculatingUSD ?? null;
  const prevDay = st?.totalCirculatingUSDDayBefore ?? null;
  const usd = circ ? num(circ.peggedUSD) : null;
  const usdPrev = prevDay ? num(prevDay.peggedUSD) : null;
  return {
    chain: names.chains,
    stablecoin_supply_usd: round(usd),
    stablecoin_supply_change_1d_pct: usd !== null && usdPrev ? round(((usd - usdPrev) / usdPrev) * 100) : null,
    pools_over_100k_tvl: pools.length,
    top_pools_by_tvl: pools.slice(0, limit).map((p, i) => ({
      rank: i + 1,
      project: p.project,
      symbol: p.symbol,
      tvl_usd: round(p.tvlUsd),
      apy_pct: round(p.apy),
      apy_base_pct: round(p.apyBase),
      apy_reward_pct: round(p.apyReward),
      stablecoin: Boolean(p.stablecoin),
      il_risk: p.ilRisk ?? null,
    })),
    top_stablecoin_pools_by_apy: [...stablePools]
      .filter((p) => (p.tvlUsd ?? 0) >= 1_000_000 && num(p.apy) !== null)
      .sort((a, b) => b.apy - a.apy)
      .slice(0, limit)
      .map((p, i) => ({ rank: i + 1, project: p.project, symbol: p.symbol, tvl_usd: round(p.tvlUsd), apy_pct: round(p.apy) })),
  };
}

// ---------- other public snapshots ----------

async function mempoolFees(fetchImpl: FetchLike) {
  const fees = await getJson(fetchImpl, "https://mempool.space/api/v1/fees/recommended");
  return { source_api: "https://mempool.space/api/v1/fees/recommended", unit: "sat/vB", recommended_fees: fees };
}

async function difficultyHashrate(fetchImpl: FetchLike) {
  const [adj, height, hr] = await Promise.all([
    getJson(fetchImpl, "https://mempool.space/api/v1/difficulty-adjustment"),
    getJson(fetchImpl, "https://mempool.space/api/blocks/tip/height"),
    getJson(fetchImpl, "https://mempool.space/api/v1/mining/hashrate/3d").catch(() => null),
  ]);
  return {
    tip_height: height,
    difficulty_adjustment: adj,
    current_hashrate_hs: hr ? num(hr.currentHashrate) : null,
    current_difficulty: hr ? num(hr.currentDifficulty) : null,
  };
}

async function secForm4(fetchImpl: FetchLike, q: Query) {
  const limit = clampInt(q.limit, 15, 1, 100);
  const xml = await getText(
    fetchImpl,
    "https://www.sec.gov/cgi-bin/browse-edgar?action=getcurrent&type=4&owner=include&count=100&output=atom",
    "application/atom+xml",
    SEC_UA,
  );
  const entries: Record<string, unknown>[] = [];
  const seen = new Set<string>();
  for (const m of xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)) {
    const e = m[1];
    const title = /<title>([^<]*)<\/title>/.exec(e)?.[1] ?? "";
    const href = /<link[^>]*href="([^"]+)"/.exec(e)?.[1] ?? null;
    const updated = /<updated>([^<]*)<\/updated>/.exec(e)?.[1] ?? null;
    const accession = /accession-number=([0-9-]+)/.exec(e)?.[1] ?? null;
    const tm = /^(\S+)\s+-\s+(.*)\s+\((\d+)\)\s+\(([^)]+)\)\s*$/.exec(title.trim());
    const key = `${accession}|${tm?.[3] ?? title}`;
    if (seen.has(key)) continue;
    seen.add(key);
    entries.push({
      form: tm?.[1] ?? "4",
      filer: tm?.[2] ?? title,
      cik: tm?.[3] ?? null,
      role: tm?.[4] ?? null,
      accession_number: accession,
      filed_at: updated,
      filing_index_url: href,
    });
    if (entries.length >= limit) break;
  }
  return {
    source_api: "SEC EDGAR current Form 4 filings (Atom feed)",
    note: "Latest Form 4 filings from the EDGAR current-filings feed. Transaction-level buy/sell parsing and dollar values are computed by the paid FilingPulse service and are not included here.",
    count: entries.length,
    filings: entries,
  };
}

async function polymarketMovers(fetchImpl: FetchLike, limit: number) {
  const base = "https://gamma-api.polymarket.com/markets?active=true&closed=false&limit=200";
  const [byMove, byVol] = await Promise.all([
    getJson(fetchImpl, `${base}&order=oneDayPriceChange&ascending=false`),
    getJson(fetchImpl, `${base}&order=volume24hr&ascending=false`),
  ]);
  const fmt = (m: any) => {
    let outcomes: unknown = m.outcomes;
    let prices: unknown = m.outcomePrices;
    try { outcomes = JSON.parse(m.outcomes); } catch { /* keep */ }
    try { prices = Array.isArray(prices) ? prices : JSON.parse(m.outcomePrices); } catch { /* keep */ }
    return {
      question: m.question,
      slug: m.slug,
      url: m.slug ? `https://polymarket.com/market/${m.slug}` : null,
      outcomes,
      outcome_prices: prices,
      one_day_price_change: round(m.oneDayPriceChange, 4),
      one_hour_price_change: round(m.oneHourPriceChange, 4),
      volume_24h_usd: round(m.volume24hr),
      liquidity_usd: round(m.liquidityNum ?? m.liquidity),
      end_date: m.endDate ?? null,
    };
  };
  const movers = (byMove as any[])
    .filter((m) => num(m.oneDayPriceChange) !== null)
    .sort((a, b) => Math.abs(b.oneDayPriceChange) - Math.abs(a.oneDayPriceChange))
    .slice(0, limit)
    .map(fmt);
  return {
    source_api: "https://gamma-api.polymarket.com/markets",
    biggest_24h_movers: movers,
    volume_leaders_24h: (byVol as any[]).slice(0, limit).map(fmt),
  };
}

async function trendingBoosts(fetchImpl: FetchLike, limit: number) {
  const d = await getJson(fetchImpl, "https://api.dexscreener.com/token-boosts/top/v1");
  return {
    source_api: "https://api.dexscreener.com/token-boosts/top/v1",
    tokens: (d as any[]).slice(0, limit).map((t, i) => ({
      rank: i + 1,
      chain: t.chainId,
      token_address: t.tokenAddress,
      description: typeof t.description === "string" ? t.description.slice(0, 280) : null,
      total_boost_amount: t.totalAmount ?? null,
      url: t.url ?? null,
    })),
  };
}

async function dexPairs(fetchImpl: FetchLike, chain: string, address: string) {
  const d = await getJson(fetchImpl, `https://api.dexscreener.com/token-pairs/v1/${encodeURIComponent(chain)}/${encodeURIComponent(address)}`);
  const pairs = (Array.isArray(d) ? d : d?.pairs ?? []) as any[];
  return {
    source_api: "https://api.dexscreener.com/token-pairs/v1",
    chain,
    address,
    note: "DexScreener pair snapshot (liquidity, volume, price change). Contract security checks (honeypot, taxes, ownership) are computed by the paid service and are not included here.",
    pairs: pairs
      .sort((a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0))
      .slice(0, 10)
      .map((p) => ({
        dex: p.dexId,
        pair_address: p.pairAddress,
        base_token: p.baseToken,
        quote_token: p.quoteToken?.symbol ?? null,
        price_usd: p.priceUsd ?? null,
        liquidity_usd: round(p.liquidity?.usd),
        volume_24h_usd: round(p.volume?.h24),
        price_change_pct: p.priceChange ?? null,
        txns_24h: p.txns?.h24 ?? null,
        fdv_usd: round(p.fdv),
        pair_created_at: p.pairCreatedAt ? new Date(p.pairCreatedAt).toISOString() : null,
      })),
  };
}

async function hyperliquidMarkets(fetchImpl: FetchLike) {
  const d = await getJson(fetchImpl, "https://api.hyperliquid.xyz/info", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ type: "metaAndAssetCtxs" }),
  });
  const universe = d?.[0]?.universe ?? [];
  const ctxs = d?.[1] ?? [];
  return universe.map((u: any, i: number) => {
    const c = ctxs[i] ?? {};
    const mark = Number(c.markPx);
    const prev = Number(c.prevDayPx);
    return {
      symbol: u.name,
      mark_price: num(mark),
      funding_rate_hourly: num(Number(c.funding)),
      funding_rate_annualized_pct: Number.isFinite(Number(c.funding)) ? round(Number(c.funding) * 24 * 365 * 100) : null,
      open_interest_usd: Number.isFinite(Number(c.openInterest)) && Number.isFinite(mark) ? round(Number(c.openInterest) * mark) : null,
      day_volume_usd: round(Number(c.dayNtlVlm)),
      change_24h_pct: prev > 0 && Number.isFinite(mark) ? round(((mark - prev) / prev) * 100) : null,
    };
  });
}

async function llamaOverview(fetchImpl: FetchLike, kind: "dexs" | "fees", dataType?: string) {
  const dt = dataType ? `&dataType=${dataType}` : "";
  const d = await getJson(fetchImpl, `https://api.llama.fi/overview/${kind}?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true${dt}`);
  return ((d?.protocols ?? []) as any[])
    .map((p) => ({
      name: p.displayName ?? p.name,
      category: p.category ?? null,
      chains: Array.isArray(p.chains) ? p.chains.slice(0, 8) : null,
      total_24h_usd: round(p.total24h),
      total_7d_usd: round(p.total7d),
      change_1d_pct: round(p.change_1d),
    }))
    .sort((a, b) => (b.total_24h_usd ?? 0) - (a.total_24h_usd ?? 0));
}

async function stablecoinPegs(fetchImpl: FetchLike, limit: number, minMcap: number) {
  const d = await getJson(fetchImpl, "https://stablecoins.llama.fi/stablecoins?includePrices=true");
  const rows = ((d?.peggedAssets ?? []) as any[])
    .map((s) => ({
      name: s.name,
      symbol: s.symbol,
      peg_type: s.pegType,
      circulating_usd: round(s.circulating?.peggedUSD),
      price_usd: round(s.price, 4),
      deviation_from_peg_pct: s.pegType === "peggedUSD" && num(s.price) !== null ? round((s.price - 1) * 100, 3) : null,
    }))
    .filter((s) => (s.circulating_usd ?? 0) >= minMcap);
  return {
    source_api: "https://stablecoins.llama.fi/stablecoins?includePrices=true",
    largest_by_supply: [...rows].sort((a, b) => (b.circulating_usd ?? 0) - (a.circulating_usd ?? 0)).slice(0, limit),
    largest_usd_peg_deviations: rows
      .filter((s) => s.deviation_from_peg_pct !== null && (s.circulating_usd ?? 0) >= Math.max(minMcap, 50_000_000))
      .sort((a, b) => Math.abs(b.deviation_from_peg_pct!) - Math.abs(a.deviation_from_peg_pct!))
      .slice(0, limit),
  };
}

async function yieldsScreen(fetchImpl: FetchLike, q: Query) {
  const limit = clampInt(q.limit, 20, 1, 100);
  const minTvl = Number(q.min_tvl ?? 1_000_000) || 0;
  const chain = typeof q.chain === "string" ? q.chain.toLowerCase() : undefined;
  const d = await getJson(fetchImpl, "https://yields.llama.fi/pools");
  let pools = ((d?.data ?? []) as any[]).filter((p) => (p.tvlUsd ?? 0) >= minTvl && num(p.apy) !== null);
  if (chain) pools = pools.filter((p) => String(p.chain).toLowerCase().replace(/\s+/g, "") === chain.replace(/\s+/g, ""));
  if (truthy(q.stablecoin_only)) pools = pools.filter((p) => p.stablecoin);
  pools.sort((a, b) => b.apy - a.apy);
  return {
    source_api: "https://yields.llama.fi/pools",
    filters: { chain: q.chain ?? null, min_tvl: minTvl, stablecoin_only: truthy(q.stablecoin_only) },
    pools: pools.slice(0, limit).map((p, i) => ({
      rank: i + 1, chain: p.chain, project: p.project, symbol: p.symbol, tvl_usd: round(p.tvlUsd), apy_pct: round(p.apy), stablecoin: Boolean(p.stablecoin),
    })),
  };
}

async function sentiment(fetchImpl: FetchLike) {
  const [g, fng] = await Promise.all([
    getJson(fetchImpl, "https://api.coingecko.com/api/v3/global").catch(() => null),
    getJson(fetchImpl, "https://api.alternative.me/fng/?limit=2").catch(() => null),
  ]);
  if (!g && !fng) throw new Error("CoinGecko and alternative.me both unavailable");
  return {
    fear_greed_index: fng?.data?.[0] ? { value: Number(fng.data[0].value), classification: fng.data[0].value_classification } : null,
    total_market_cap_usd: round(g?.data?.total_market_cap?.usd),
    market_cap_change_24h_pct: round(g?.data?.market_cap_change_percentage_24h_usd),
    btc_dominance_pct: round(g?.data?.market_cap_percentage?.btc),
    eth_dominance_pct: round(g?.data?.market_cap_percentage?.eth),
  };
}

async function ethGas(fetchImpl: FetchLike) {
  const rpc = "https://ethereum-rpc.publicnode.com";
  const call = (method: string, params: unknown[]) =>
    getJson(fetchImpl, rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) });
  const [gas, latest] = await Promise.all([call("eth_gasPrice", []), call("eth_getBlockByNumber", ["latest", false])]);
  const gwei = (hex: unknown) => (typeof hex === "string" ? round(Number(BigInt(hex)) / 1e9, 3) : null);
  return {
    source_api: rpc,
    gas_price_gwei: gwei(gas?.result),
    latest_block: typeof latest?.result?.number === "string" ? Number(BigInt(latest.result.number)) : null,
    base_fee_gwei: gwei(latest?.result?.baseFeePerGas),
    blob_gas_used: typeof latest?.result?.blobGasUsed === "string" ? Number(BigInt(latest.result.blobGasUsed)) : null,
    excess_blob_gas: typeof latest?.result?.excessBlobGas === "string" ? Number(BigInt(latest.result.excessBlobGas)) : null,
  };
}

async function solanaEpoch(fetchImpl: FetchLike) {
  const rpc = "https://api.mainnet-beta.solana.com";
  const post = (method: string) =>
    getJson(fetchImpl, rpc, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method }) });
  const [epoch, perf] = await Promise.all([post("getEpochInfo"), post("getRecentPerformanceSamples").catch(() => null)]);
  const s = perf?.result?.[0];
  return {
    source_api: rpc,
    epoch: epoch?.result ?? null,
    recent_tps: s && s.samplePeriodSecs ? round(s.numTransactions / s.samplePeriodSecs) : null,
    recent_non_vote_tps: s && s.samplePeriodSecs && s.numNonVoteTransactions !== undefined ? round(s.numNonVoteTransactions / s.samplePeriodSecs) : null,
  };
}

// ---------- dispatcher ----------

export function hasUpstreamFallback(endpoint: Endpoint): boolean {
  return describeFallback(endpoint) !== null;
}

function describeFallback(endpoint: Endpoint): string | null {
  const p = endpoint.path;
  const m = /^\/v1\/(.+)-(tvl-protocols|yields-stablecoins|ecosystem-brief)$/.exec(p);
  if (m && CHAINS[m[1]]) return "defillama-chain";
  const known = new Set([
    "/v1/mempool-fees", "/v1/difficulty-hashrate", "/v1/btc-network-brief",
    "/v1/insider/recent", "/v1/movers", "/v1/high-conviction-movers",
    "/v1/trending-boosts", "/v1/token-security", "/v1/pair-due-diligence",
    "/v1/oi-leaderboard", "/v1/market-microstructure",
    "/v1/dex-volume-leaders", "/v1/protocol-revenue",
    "/v1/stablecoin-peg-risk", "/v1/defi-yields",
    "/v1/sentiment-dominance", "/v1/market-regime-brief",
    "/v1/l1-gas-blobs", "/v1/epoch-tps-health",
  ]);
  return known.has(p) ? p : null;
}

export async function fetchUpstreamFallback(endpoint: Endpoint, query: Query, fetchImpl: FetchLike = fetch): Promise<UpstreamResult> {
  const kind = describeFallback(endpoint);
  if (!kind) return { ok: false, sources: [], error: "No direct public-upstream fallback is defined for this endpoint." };
  const p = endpoint.path;
  try {
    const m = /^\/v1\/(.+)-(tvl-protocols|yields-stablecoins|ecosystem-brief)$/.exec(p);
    let data: unknown;
    let sources: string[] = [];
    if (m && CHAINS[m[1]]) {
      const slug = m[1];
      if (m[2] === "tvl-protocols") {
        data = await chainTvlProtocols(fetchImpl, slug, 15);
        sources = ["https://api.llama.fi/v2/chains", "https://api.llama.fi/protocols"];
      } else if (m[2] === "yields-stablecoins") {
        data = await chainYieldsStablecoins(fetchImpl, slug, 10);
        sources = ["https://yields.llama.fi/pools", "https://stablecoins.llama.fi/stablecoinchains"];
      } else {
        const [tvl, ys] = await Promise.all([chainTvlProtocols(fetchImpl, slug, 10), chainYieldsStablecoins(fetchImpl, slug, 5)]);
        data = { ...tvl, yields_and_stablecoins: ys };
        sources = ["https://api.llama.fi/v2/chains", "https://api.llama.fi/protocols", "https://yields.llama.fi/pools", "https://stablecoins.llama.fi/stablecoinchains"];
      }
    } else if (p === "/v1/mempool-fees") {
      data = await mempoolFees(fetchImpl); sources = ["https://mempool.space/api/v1/fees/recommended"];
    } else if (p === "/v1/difficulty-hashrate") {
      data = await difficultyHashrate(fetchImpl); sources = ["https://mempool.space/api/v1/difficulty-adjustment"];
    } else if (p === "/v1/btc-network-brief") {
      const [fees, diff] = await Promise.all([mempoolFees(fetchImpl), difficultyHashrate(fetchImpl)]);
      data = { fees, difficulty_and_hashrate: diff }; sources = ["https://mempool.space"];
    } else if (p === "/v1/insider/recent") {
      data = await secForm4(fetchImpl, query); sources = ["https://www.sec.gov/cgi-bin/browse-edgar"];
    } else if (p === "/v1/movers" || p === "/v1/high-conviction-movers") {
      data = await polymarketMovers(fetchImpl, clampInt(query.limit, 25, 1, 100)); sources = ["https://gamma-api.polymarket.com/markets"];
    } else if (p === "/v1/trending-boosts") {
      data = await trendingBoosts(fetchImpl, clampInt(query.limit, 15, 1, 50)); sources = ["https://api.dexscreener.com/token-boosts/top/v1"];
    } else if (p === "/v1/token-security" || p === "/v1/pair-due-diligence") {
      const address = typeof query.address === "string" ? query.address : typeof query.pair === "string" ? query.pair : undefined;
      if (!address) return { ok: false, sources: [], error: "This fallback needs an 'address' query parameter (token or pair contract address)." };
      const chain = typeof query.chain === "string" ? query.chain : "base";
      data = await dexPairs(fetchImpl, chain, address); sources = ["https://api.dexscreener.com/token-pairs/v1"];
    } else if (p === "/v1/oi-leaderboard" || p === "/v1/market-microstructure") {
      let rows = await hyperliquidMarkets(fetchImpl);
      if (p === "/v1/market-microstructure") {
        const sym = String(query.symbol ?? "BTC").toUpperCase();
        rows = rows.filter((r: any) => r.symbol.toUpperCase() === sym);
      } else {
        rows = rows.sort((a: any, b: any) => (b.open_interest_usd ?? 0) - (a.open_interest_usd ?? 0)).slice(0, clampInt(query.limit, 25, 1, 100));
      }
      data = { source_api: "https://api.hyperliquid.xyz/info (metaAndAssetCtxs)", markets: rows }; sources = ["https://api.hyperliquid.xyz/info"];
    } else if (p === "/v1/dex-volume-leaders") {
      data = { source_api: "https://api.llama.fi/overview/dexs", dexes: (await llamaOverview(fetchImpl, "dexs")).slice(0, clampInt(query.limit, 30, 1, 100)) };
      sources = ["https://api.llama.fi/overview/dexs"];
    } else if (p === "/v1/protocol-revenue") {
      data = { source_api: "https://api.llama.fi/overview/fees", protocols: (await llamaOverview(fetchImpl, "fees", "dailyRevenue")).slice(0, clampInt(query.limit, 30, 1, 100)) };
      sources = ["https://api.llama.fi/overview/fees"];
    } else if (p === "/v1/stablecoin-peg-risk") {
      data = await stablecoinPegs(fetchImpl, clampInt(query.limit, 30, 1, 100), Number(query.min_mcap_usd ?? 10_000_000) || 0);
      sources = ["https://stablecoins.llama.fi/stablecoins"];
    } else if (p === "/v1/defi-yields") {
      data = await yieldsScreen(fetchImpl, query); sources = ["https://yields.llama.fi/pools"];
    } else if (p === "/v1/sentiment-dominance" || p === "/v1/market-regime-brief") {
      data = await sentiment(fetchImpl); sources = ["https://api.coingecko.com/api/v3/global", "https://api.alternative.me/fng/"];
    } else if (p === "/v1/l1-gas-blobs") {
      data = await ethGas(fetchImpl); sources = ["https://ethereum-rpc.publicnode.com"];
    } else if (p === "/v1/epoch-tps-health") {
      data = await solanaEpoch(fetchImpl); sources = ["https://api.mainnet-beta.solana.com"];
    } else {
      return { ok: false, sources: [], error: "No direct public-upstream fallback is defined for this endpoint." };
    }
    return { ok: true, data: { as_of: nowIso(), ...(data as object) }, sources };
  } catch (err) {
    return { ok: false, sources: [], error: `Upstream fallback failed: ${(err as Error).message}` };
  }
}
