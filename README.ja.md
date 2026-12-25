# Hostlinku ワークロード予算シミュレーター

[![CI](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) | [Bahasa Indonesia](README.id.md) | **日本語** | [简体中文](README.zh-CN.md)

Hostlinku の **Dedicated**（直接 GPU）および **Performance** ティアで、実際の AI ワークロードにおける**日次・月次・年次の USD 費用**を試算します。`/api/public/models` と `/api/public/pricing` から最新料金を取得し、ハードコード価格は一切ありません。

## CLI クイックスタート（Node.js ≥ 18）

```bash
node cli/calc.mjs --preset coding-agent
node cli/calc.mjs --preset rag-support --mode dedicated --csv > budget.csv
node cli/calc.mjs --export bundle.json
```

CORS 制限のある環境では `--export bundle.json` で出力したファイルを `index.html` に読み込んで利用できます。

## ライセンス

[MIT](LICENSE)
