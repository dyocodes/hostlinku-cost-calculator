# Hostlinku Workload Budget Simulator

[![CI](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**English** | [Bahasa Indonesia](README.id.md) | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

Project **daily, monthly, and annual USD spend** for real AI workloads across Hostlinku's **Dedicated** (direct GPU) and **Performance** tiers. Powered live by `/api/public/models` and `/api/public/pricing` with **zero hardcoded prices** and **zero dependencies**.

> Looking for a simple model/capability browser? See [hostlinku/hostlinku-model-catalog](https://github.com/hostlinku/hostlinku-model-catalog). This repo focuses on **workload budget projection**, **cache hit-rate simulation**, **official-rate savings**, and **CSV export**.

## CLI quick start (Node.js ≥ 18)

```bash
# Simulate a coding agent loop (40k prompt, 2k output, 80% cache hit, 300 req/day)
node cli/calc.mjs --preset coding-agent

# Filter Dedicated models and export CSV
node cli/calc.mjs --preset rag-support --mode dedicated --csv > budget.csv

# Custom workload with JSON output
node cli/calc.mjs --prompt-tokens 15000 --output-tokens 800 --cache-hit-rate 60 --requests-per-day 1500 --days 30 --json

# Export a combined offline bundle for the web UI
node cli/calc.mjs --export bundle.json
```

### Presets

| Preset | Prompt | Output | Cache Hit | Cache Write | Req / Day |
|---|---:|---:|---:|---:|---:|
| `coding-agent` | 40,000 | 2,000 | 80% | 10% | 300 |
| `rag-support` | 12,000 | 600 | 45% | 5% | 2,000 |
| `batch-summary` | 8,000 | 1,200 | 0% | 0% | 500 |
| `json-extract` | 1,500 | 250 | 20% | 0% | 10,000 |

## Web UI (`index.html`)

Open `index.html` over a local server (or serve `bundle.json` beside it if browser CORS blocks direct fetches from `api.hostlinku.com`):

```bash
node cli/calc.mjs --export bundle.json
npx serve .
```

You can also upload `bundle.json` or paste raw JSON from `curl -s https://api.hostlinku.com/api/public/pricing` directly in the UI. Tiered context pricing (`tiers[].minTokens`) is applied automatically when prompt tokens cross a model threshold.

## License

[MIT](LICENSE)
