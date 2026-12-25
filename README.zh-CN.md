# Hostlinku 负载预算模拟器

[![CI](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml/badge.svg)](https://github.com/dyocodes/hostlinku-cost-calculator/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[English](README.md) | [Bahasa Indonesia](README.id.md) | [日本語](README.ja.md) | **简体中文**

基于 Hostlinku 实时的 `/api/public/models` 与 `/api/public/pricing` 接口，预测 **Dedicated**（直连 GPU）和 **Performance** 层级的**日度、月度与年度 USD 预算**。零硬编码价格，零外部依赖。

## CLI 快速开始（Node.js ≥ 18）

```bash
node cli/calc.mjs --preset coding-agent
node cli/calc.mjs --preset rag-support --mode dedicated --csv > budget.csv
node cli/calc.mjs --export bundle.json
```

如浏览器受 CORS 限制，可先执行 `--export bundle.json` 再于 `index.html` 中导入。

## 许可证

[MIT](LICENSE)
