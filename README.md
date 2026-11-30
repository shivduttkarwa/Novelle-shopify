# Novelle

A Shopify theme for beauty and skincare brands, being built for the Shopify Theme Store.

## Base

Started from Shopify's official [Skeleton theme](https://github.com/Shopify/skeleton-theme) at commit `a4f32d3` (26 February 2026), the last commit that uses sections and JSON templates. The MIT license notice is in [LICENSE.md](LICENSE.md).

## Working on it

```bash
shopify theme dev --store <your-dev-store>
shopify theme check --fail-level info
node "C:/Users/shivd/.claude/skills/shopify-theme-store/scripts/audit.mjs" .
```

Both checks must be clean before a change is called done. The rules and the reasons behind them are in [CLAUDE.md](CLAUDE.md) and [THEME-BRIEF.md](THEME-BRIEF.md).
