# Simulator Anggaran Workload Hostlinku

[![CI](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) | **Bahasa Indonesia** | [日本語](README.ja.md) | [简体中文](README.zh-CN.md)

Proyeksikan **biaya harian, bulanan, dan tahunan dalam USD** untuk workload AI nyata pada tier **Dedicated** (direct GPU) dan **Performance** Hostlinku. Membaca data langsung dari `/api/public/models` dan `/api/public/pricing` tanpa harga hardcode dan tanpa dependensi.

> Untuk sekadar menjelajah katalog/spesifikasi model, lihat [hostlinku/hostlinku-model-catalog](https://github.com/hostlinku/hostlinku-model-catalog). Repo ini berfokus pada **simulasi anggaran workload**, **rasio cache hit**, **selisih terhadap harga resmi**, dan **ekspor CSV**.

## Mulai cepat CLI (Node.js ≥ 18)

```bash
node cli/calc.mjs --preset coding-agent
node cli/calc.mjs --preset rag-support --mode dedicated --csv > budget.csv
node cli/calc.mjs --export bundle.json
```

Buka `index.html` bersama `bundle.json` jika browser memblokir CORS ke `api.hostlinku.com`, atau tempel hasil `curl -s https://api.hostlinku.com/api/public/pricing`.

## Lisensi

[MIT](LICENSE)
