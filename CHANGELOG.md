# Changelog

## 0.2.0 - 2026-12-25

- Repositioned as a **Monthly Workload & USD Budget Simulator** (distinct from `hostlinku/hostlinku-model-catalog`): added workload presets (`coding-agent`, `rag-support`, `batch-summary`, `json-extract`), cache hit/write sliders, daily/monthly/annual projections, official-price savings delta, and CSV export.
- Migrated from the removed legacy `/api/public/models?limit=100` shape to the live four-layer endpoints: `/api/public/models?pageSize=200` + `/api/public/pricing`.
- Removed retired Economy mode across CLI, web UI, and documentation.
- Added `--bundle <path>` offline mode, `--format csv|json|table`, and `--export bundle.json` for seamless CORS-free browser usage.
- Restyled `index.html` to a clean monochrome architectural layout with zero hardcoded prices.

## 0.1.0 - 2026-11-18

- Initial release.
- Interactive single-file HTML/CSS/JS USD cost calculator (`index.html`) supporting Performance, Economy, and Dedicated Service Modes, prompt cache read/write tokens, and tiered context pricing (`minTokens`).
- Zero-dependency Node.js CLI (`cli/calc.mjs`) fetching live pricing from `GET https://api.hostlinku.com/api/public/models?limit=100` with table, JSON, and `--export` modes.
- Zero hardcoded prices: all rates come directly from the public Hostlinku catalog API.
- Multilingual README (`en`, `id`, `ja`, `zh-CN`) and CI validation workflow.
