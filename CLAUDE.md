# Theme Store project

This theme is being built for the Shopify Theme Store. Every change must keep it eligible for approval.

**Before any work in this folder, load the `shopify-theme-store` skill and follow its gates.** That covers planning, writing or editing Liquid, schema, locales, CSS, JavaScript, and JSON templates, and reviewing or packaging.

- Read `THEME-BRIEF.md` first. It holds the theme's identity, target merchant, name checks, presets, and decisions.
- Then read `CONVERSION.md`: the owner's exact-copy rule, the technical decisions, the build order, and where the work stopped. Read `SOURCE.local.md` too when it exists; it locates the source design. Update the progress section of `CONVERSION.md` before ending a session.
- Never mention the earlier platform of the source design anywhere in the theme, the repository, commits, or docs.
- Before implementing a Shopify feature, fetch its doc and read it (add `.md` to the shopify.dev URL). Never code a feature from memory.
- After every change, run both and fix every FAIL before moving on:
  - `node "C:/Users/shivd/.claude/skills/shopify-theme-store/scripts/audit.mjs" .`
  - `shopify theme check --fail-level info`
- Never silence a check: no `theme-check-disable` comments, no overrides in `.theme-check.yml`, and no entry in `.theme-store-audit.json` without the owner's explicit approval.
- Never copy code from Dawn, Horizon, or any other theme.
- Report results as they are. If a check fails or was not run, say so.
- Do not commit, push, publish, or deploy to a store unless asked.
- The owner is the only author. Commits and pull requests carry no AI attribution: no `Co-Authored-By` line and no "Generated with" line.
