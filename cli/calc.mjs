#!/usr/bin/env node
// Hostlinku Monthly Workload & USD Budget Simulator CLI (zero dependencies, Node >= 18).
// Fetches live data from:
//   - https://api.hostlinku.com/api/public/models?pageSize=200
//   - https://api.hostlinku.com/api/public/pricing
// Zero hardcoded prices. Active tiers: performance, dedicated.

import fs from "node:fs";

const BASE = (process.env.HOSTLINKU_BASE_URL ?? "https://api.hostlinku.com").replace(/\/+$/, "");
const MODELS_URL = `${BASE}/api/public/models?pageSize=200`;
const PRICING_URL = `${BASE}/api/public/pricing`;

export const WORKLOAD_PRESETS = {
  "coding-agent": {
    label: "Coding agent loop",
    promptTokens: 40000,
    outputTokens: 2000,
    cacheHitRate: 80,
    cacheWriteRate: 10,
    requestsPerDay: 300,
    days: 30,
  },
  "rag-support": {
    label: "RAG support bot",
    promptTokens: 12000,
    outputTokens: 600,
    cacheHitRate: 45,
    cacheWriteRate: 5,
    requestsPerDay: 2000,
    days: 30,
  },
  "batch-summary": {
    label: "Batch summarizer",
    promptTokens: 8000,
    outputTokens: 1200,
    cacheHitRate: 0,
    cacheWriteRate: 0,
    requestsPerDay: 500,
    days: 30,
  },
  "json-extract": {
    label: "High-volume extraction",
    promptTokens: 1500,
    outputTokens: 250,
    cacheHitRate: 20,
    cacheWriteRate: 0,
    requestsPerDay: 10000,
    days: 30,
  },
};

function parseArgs(argv) {
  const opts = {
    mode: "all",
    model: "",
    vendor: "",
    preset: "",
    promptTokens: 20000,
    outputTokens: 1000,
    cacheHitRate: 50,
    cacheWriteRate: 0,
    requestsPerDay: 1000,
    days: 30,
    format: "table",
    exportPath: "",
    bundlePath: "",
    help: false,
  };
  const explicit = new Set();

  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === "--help" || a === "-h") opts.help = true;
    else if (a === "--json") opts.format = "json";
    else if (a === "--csv") opts.format = "csv";
    else if (a === "--format") opts.format = String(next() ?? "table").toLowerCase();
    else if (a === "--mode") opts.mode = String(next() ?? "all").toLowerCase();
    else if (a === "--model") opts.model = String(next() ?? "").toLowerCase();
    else if (a === "--vendor") opts.vendor = String(next() ?? "").toLowerCase();
    else if (a === "--preset") opts.preset = String(next() ?? "").toLowerCase();
    else if (a === "--prompt-tokens") { opts.promptTokens = Math.max(0, Number(next()) || 0); explicit.add("promptTokens"); }
    else if (a === "--output-tokens") { opts.outputTokens = Math.max(0, Number(next()) || 0); explicit.add("outputTokens"); }
    else if (a === "--cache-hit-rate") { opts.cacheHitRate = Math.min(100, Math.max(0, Number(next()) || 0)); explicit.add("cacheHitRate"); }
    else if (a === "--cache-write-rate") { opts.cacheWriteRate = Math.min(100, Math.max(0, Number(next()) || 0)); explicit.add("cacheWriteRate"); }
    else if (a === "--requests-per-day") { opts.requestsPerDay = Math.max(1, Number(next()) || 1); explicit.add("requestsPerDay"); }
    else if (a === "--days") { opts.days = Math.max(1, Number(next()) || 30); explicit.add("days"); }
    else if (a === "--export") opts.exportPath = String(next() ?? "");
    else if (a === "--bundle") opts.bundlePath = String(next() ?? "");
  }

  if (opts.preset) {
    const preset = WORKLOAD_PRESETS[opts.preset];
    if (!preset) {
      throw new Error(`Unknown preset "${opts.preset}". Valid presets: ${Object.keys(WORKLOAD_PRESETS).join(", ")}`);
    }
    for (const [k, v] of Object.entries(preset)) {
      if (k !== "label" && !explicit.has(k)) opts[k] = v;
    }
  }
  if (!["all", "performance", "dedicated"].includes(opts.mode)) {
    throw new Error(`Invalid --mode "${opts.mode}". Valid values: all, performance, dedicated`);
  }
  if (!["table", "json", "csv"].includes(opts.format)) {
    throw new Error(`Invalid --format "${opts.format}". Valid values: table, json, csv`);
  }
  if (opts.cacheHitRate + opts.cacheWriteRate > 100) {
    opts.cacheWriteRate = 100 - opts.cacheHitRate;
  }
  return opts;
}

function selectRates(basePrices, tiers, totalPromptTokens) {
  if (!basePrices || basePrices.input == null || basePrices.output == null) return null;
  const out = {
    input: Number(basePrices.input),
    output: Number(basePrices.output),
    cacheRead: basePrices.cacheRead != null ? Number(basePrices.cacheRead) : null,
    cacheWrite5m: basePrices.cacheWrite5m != null ? Number(basePrices.cacheWrite5m) : null,
  };
  const sorted = [...(tiers ?? [])].sort((a, b) => (a.minTokens ?? 0) - (b.minTokens ?? 0));
  for (const tier of sorted) {
    if (totalPromptTokens < (tier.minTokens ?? 0)) break;
    if (tier.input != null) out.input = Number(tier.input);
    if (tier.output != null) out.output = Number(tier.output);
    if (tier.cacheRead != null) out.cacheRead = Number(tier.cacheRead);
    if (tier.cacheWrite5m != null) out.cacheWrite5m = Number(tier.cacheWrite5m);
  }
  return out;
}

function computeWorkloadCost(rates, opts) {
  if (!rates) return null;
  const cacheReadTokens = opts.promptTokens * (opts.cacheHitRate / 100);
  const cacheWriteTokens = opts.promptTokens * (opts.cacheWriteRate / 100);
  const uncachedInputTokens = Math.max(0, opts.promptTokens - cacheReadTokens - cacheWriteTokens);
  const cacheReadRate = rates.cacheRead ?? rates.input;
  const cacheWriteRate = rates.cacheWrite5m ?? rates.input;

  const perRequest =
    (uncachedInputTokens / 1e6) * rates.input +
    (cacheReadTokens / 1e6) * cacheReadRate +
    (cacheWriteTokens / 1e6) * cacheWriteRate +
    (opts.outputTokens / 1e6) * rates.output;

  const daily = perRequest * opts.requestsPerDay;
  const monthly = daily * opts.days;
  return { perRequest, daily, monthly, annual: monthly * 12 };
}

function fmtUsd(value) {
  if (value == null || !Number.isFinite(value)) return "-";
  if (value === 0) return "$0.00";
  if (value < 0.01) return `$${value.toFixed(6)}`;
  if (value < 10) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(2)}`;
}

function csvCell(value) {
  const s = value == null ? "" : String(value);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
}

function normalizeBundle(raw) {
  const models = raw?.models?.data?.items ?? raw?.models?.items ?? [];
  const pricing = raw?.pricing?.data?.items ?? raw?.pricing?.items ?? raw?.data?.items ?? [];
  return { models, pricing };
}

async function loadData(opts) {
  if (opts.bundlePath) {
    const raw = JSON.parse(fs.readFileSync(opts.bundlePath, "utf8"));
    return { raw, ...normalizeBundle(raw) };
  }
  const headers = { "User-Agent": "hostlinku-cost-calculator/0.2.0" };
  const [modelsRes, pricingRes] = await Promise.all([
    fetch(MODELS_URL, { headers }),
    fetch(PRICING_URL, { headers }),
  ]);
  if (!modelsRes.ok) throw new Error(`Failed to fetch ${MODELS_URL}: HTTP ${modelsRes.status}`);
  if (!pricingRes.ok) throw new Error(`Failed to fetch ${PRICING_URL}: HTTP ${pricingRes.status}`);
  const modelsJson = await modelsRes.json();
  const pricingJson = await pricingRes.json();
  const raw = {
    generatedAt: new Date().toISOString(),
    source: { modelsUrl: MODELS_URL, pricingUrl: PRICING_URL },
    models: modelsJson,
    pricing: pricingJson,
  };
  return { raw, ...normalizeBundle(raw) };
}

const opts = parseArgs(process.argv.slice(2));
if (opts.help) {
  console.log(`Hostlinku Monthly Workload & USD Budget Simulator v0.2.0

Usage: node cli/calc.mjs [options]
  --preset <name>              coding-agent | rag-support | batch-summary | json-extract
  --mode <all|performance|dedicated>  Active tier filter (default: all)
  --model <substring>          Filter model ID
  --vendor <substring>         Filter vendor name
  --prompt-tokens <n>          Total prompt tokens per request (default: 20000)
  --output-tokens <n>          Output tokens per request (default: 1000)
  --cache-hit-rate <0-100>     Percent of prompt served from cache read (default: 50)
  --cache-write-rate <0-100>   Percent of prompt billed as 5m cache write (default: 0)
  --requests-per-day <n>       Daily request volume (default: 1000)
  --days <n>                   Days per billing window (default: 30)
  --format <table|json|csv>    Output format (default: table)
  --json                       Shortcut for --format json
  --csv                        Shortcut for --format csv
  --export <path>              Save combined live models+pricing JSON bundle for index.html
  --bundle <path>              Read an exported bundle (or /api/public/pricing JSON) offline`);
  process.exit(0);
}

const { raw, models, pricing } = await loadData(opts);

if (opts.exportPath) {
  fs.writeFileSync(opts.exportPath, JSON.stringify(raw, null, 2));
  console.log(`Exported bundle (${models.length} models, ${pricing.length} pricing rows) to ${opts.exportPath}`);
  process.exit(0);
}

const modelMeta = new Map(models.map((m) => [m.id, m]));
const modesToCheck = opts.mode === "all" ? ["dedicated", "performance"] : [opts.mode];
const rows = [];

for (const item of pricing) {
  const id = item.modelId;
  if (!id) continue;
  const meta = modelMeta.get(id);
  const vendor = meta?.vendor ?? "";
  if (opts.model && !id.toLowerCase().includes(opts.model)) continue;
  if (opts.vendor && !vendor.toLowerCase().includes(opts.vendor)) continue;

  const officialRates = selectRates(item.official, item.originalTiers, opts.promptTokens);
  const officialCost = computeWorkloadCost(officialRates, opts);

  for (const mode of modesToCheck) {
    const modeData = item.modes?.[mode];
    if (!modeData?.prices) continue;
    const rates = selectRates(modeData.prices, modeData.tiers, opts.promptTokens);
    const cost = computeWorkloadCost(rates, opts);
    if (!cost) continue;
    const monthlySavingsUsd = officialCost ? officialCost.monthly - cost.monthly : null;
    const monthlySavingsPct =
      officialCost && officialCost.monthly > 0 ? (monthlySavingsUsd / officialCost.monthly) * 100 : null;

    rows.push({
      modelId: id,
      vendor,
      mode,
      contextWindowTokens: meta?.limits?.contextWindowTokens ?? null,
      inputPer1M: rates.input,
      outputPer1M: rates.output,
      cacheReadPer1M: rates.cacheRead,
      perRequestUsd: cost.perRequest,
      dailyUsd: cost.daily,
      monthlyUsd: cost.monthly,
      annualUsd: cost.annual,
      officialMonthlyUsd: officialCost?.monthly ?? null,
      monthlySavingsUsd,
      monthlySavingsPct,
    });
  }
}

rows.sort((a, b) => a.monthlyUsd - b.monthlyUsd);

if (opts.format === "json") {
  console.log(
    JSON.stringify(
      {
        currency: "USD",
        source: opts.bundlePath ? { bundle: opts.bundlePath } : raw.source,
        workload: opts,
        rows,
      },
      null,
      2
    )
  );
  process.exit(0);
}

if (opts.format === "csv") {
  const cols = [
    "modelId",
    "vendor",
    "mode",
    "inputPer1M",
    "outputPer1M",
    "cacheReadPer1M",
    "perRequestUsd",
    "dailyUsd",
    "monthlyUsd",
    "officialMonthlyUsd",
    "monthlySavingsUsd",
    "monthlySavingsPct",
  ];
  console.log(cols.join(","));
  for (const row of rows) {
    console.log(cols.map((c) => csvCell(row[c] ?? "")).join(","));
  }
  process.exit(0);
}

const label = opts.preset ? `${opts.preset} — ` : "";
console.log(
  `Hostlinku Workload Budget (${label}${rows.length} models | prompt=${opts.promptTokens}, out=${opts.outputTokens}, cache_hit=${opts.cacheHitRate}%, req/day=${opts.requestsPerDay}, days=${opts.days})\n`
);
const header = [
  "Model".padEnd(28),
  "Tier".padEnd(11),
  "Per Req".padStart(11),
  "Daily".padStart(10),
  `${opts.days}d Budget`.padStart(12),
  "vs Official".padStart(12),
].join("  ");
console.log(header);
console.log("-".repeat(header.length));
for (const row of rows) {
  const delta =
    row.monthlySavingsPct == null
      ? "-"
      : row.monthlySavingsPct >= 0.1
        ? `-${row.monthlySavingsPct.toFixed(1)}%`
        : `+${Math.abs(row.monthlySavingsPct).toFixed(1)}%`;
  console.log(
    [
      row.modelId.padEnd(28),
      row.mode.padEnd(11),
      fmtUsd(row.perRequestUsd).padStart(11),
      fmtUsd(row.dailyUsd).padStart(10),
      fmtUsd(row.monthlyUsd).padStart(12),
      delta.padStart(12),
    ].join("  ")
  );
}
