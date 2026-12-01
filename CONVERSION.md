# Conversion playbook

How Novelle is being built, what has been decided, and where the work stands. Read this after `CLAUDE.md` and `THEME-BRIEF.md`, before touching any file. Update the progress section at the end of every work session.

## The owner's rule

Novelle is an exact copy of the owner's own earlier, unpublished design: same sections in the same order, same section names, same content, same design, same animations. Change nothing unless a Shopify rule forces it, and explain each forced change to the owner before making it. Anything else needs the owner's approval first.

Never mention the earlier platform anywhere in the theme, the repository, commits, or docs.

## Where things are

| What | Where |
| - | - |
| Source design, running | `http://localhost:10004/` (the owner starts the local site when needed) |
| Source design, files | Path in `SOURCE.local.md` at the repository root. That file is not committed |
| Dev store | `lumea-dev.myshopify.com`, named "Novelle Dev" in the admin. A dev store's myshopify address cannot change |
| Our theme on the store | **Novelle**, ID `209008623902`, published as the live theme on 2026-12-01 at the owner's request so they can test. `shopify.theme.toml` holds it as the `development` environment |
| Theme "Lumea" (ID `205494092062`) | The owner's earlier, rushed conversion that was not built on Skeleton. Live until 2026-12-01, now unpublished and intact in the theme library. Leave it untouched and never reuse its code |
| Repository | `https://github.com/shivduttkarwa/Novelle-shopify` |
| Rules | The `shopify-theme-store` skill, loaded before any work |

## Changes Shopify forces (agreed with the owner on 2026-11-30)

1. Section names in the theme editor follow R14: sentence case, "slideshow" not "slider", no "&", no "CTA". The mapping is in `THEME-BRIEF.md` section 8. Headings and copy shoppers see stay exactly as in the source.
2. No wishlist: remove the heart icons and the wishlist page (R8.8).
3. No discount code field in the cart (R8.8).
4. Checkout and customer account pages are Shopify's own and are not part of the theme.
5. Images do not install with the theme: the home template carries the source text, and images show placeholders until the merchant adds their own (R14.25). The demo store gets the real photos.

## Technical decisions

These change how the code is packaged, not how anything looks or moves.

1. **No name prefix.** Source classes and custom properties start with the old name followed by a hyphen. Drop that prefix everywhere: `.container`, `--accent`, `--space-24`. Known clashes to resolve when porting: the classes `page`, `stars`, `cart-empty`, `comment-text`, and the property `--accent` (also used locally in one source component).
2. **CSS size.** Theme Check `AssetSizeCSS` fails any linked stylesheet over 100,000 bytes. The source's main stylesheet is 615 KB, so each section carries its own rules in `{% stylesheet %}` (Shopify loads only what a page renders), and `assets/base.css` holds only what every page needs. The source's Bootstrap stylesheet (232 KB) is dropped; port in plain CSS only the grid and utility rules the source actually uses.
3. **JavaScript size.** Theme Check `AssetSizeJavaScript` fails any script loaded by a `<script>` tag over 10,000 bytes. Split the source scripts into small ES modules per feature, loaded through an import map and dynamic `import()`. GSAP 3.15.0 (core, ScrollTrigger, SplitText) and Swiper 12.2.0 are kept as unmodified vendor files and loaded the same way; their UMD builds attach to `window` when imported as modules. Use custom elements so sections re-initialize in the theme editor (R14.11).
4. **Reveal animations.** The source hides headings and hero text with `visibility: hidden` until GSAP reveals them. Scope every pre-hide to `html.js` (a class set by an inline script in `<head>`), so content is visible with JavaScript off. Never hide or delay the largest image on a page. Keep the source's `prefers-reduced-motion` handling.
5. **Colors.** Global `color` settings mapped one to one to the source's tokens, not color schemes, because the source uses fixed light and dark sections. Emit RGB tokens comma-separated (`{{ c.red }}, {{ c.green }}, {{ c.blue }}`), so source rules such as `rgba(var(--ink-rgb), 0.08)` port unchanged.
6. **Fonts.** Headings: Bricolage Grotesque (`bricolage_grotesque_n4`). Body: Inter (`inter_n4`). Both from Shopify's font library through `font_picker`. Output `font_face` for every weight the source uses (200, 300, 400, 500, 600, 700) with `font_modify`, guarding variants that do not exist. Keep the source's `html` font-size breakpoints.
7. **Theme name** appears only in `theme_info` and the preset name, so it can still change before the ZIP upload.

### Token mapping

| Source token (prefix dropped) | Setting | Default |
| - | - | - |
| `--cream-rgb`, `--bg` | `color_background` | `#FFFAF7` |
| `--surface` | `color_surface` | `#FFFFFF` |
| `--ink-rgb`, `--text` | `color_text` | `#241816` |
| `--muted-rgb`, `--muted` | `color_muted` | `#7D6B66` |
| `--accent-rgb`, `--accent` | `color_accent` | `#A65E55` |
| text on accent buttons | `color_on_accent` | `#FFFFFF` |
| `--accent-soft-rgb` | `color_accent_soft` | `#C98578` (fails 3:1 on cream: decoration only on light backgrounds) |
| `--accent-dark-rgb` | `color_accent_dark` | `#743D35` |
| `--accent-hover-rgb`, sale badge | `color_accent_hover` | `#8F4D43` |
| `--surface-dark` | `color_dark_background` | `#241816` |
| `--white-rgb`, `--on-dark-*` | `color_dark_text` | `#FFFFFF` |
| `--badge-sale-bg`, `--badge-sale-color` | `color_sale_badge_background`, `color_sale_badge_text` | `#8F4D43`, `#FFFFFF` |

Static tokens (spacing, radii, containers, type scale, motion) stay as fixed custom properties in `assets/base.css`, copied from the source's token file.

## Build order

1. Global layer: settings, tokens, base stylesheet, layout, animation runtime
2. Header group (mega menu, sale ticker, search, account, cart), footer group (liquid brand mark, newsletter, menus, social media icons, payment icons), cart drawer
3. Home sections in the source's order: Hero slideshow, Shop by category, Editorial slideshow, Curated glow, Shop bestsellers, End of season sale, Full-screen call to action, Latest products, The ritual, Shop by concern, Testimonials, Product spotlight, Before and after, Manifest
4. Product, collection, cart, search, blog and article, and the pages (About, Services, Ingredients, FAQ, Shipping, Contact, Bundle), then 404, password, and gift card

Compare every section side by side with the running source before calling it done.

## How to check and preview

```bash
node "C:/Users/shivd/.claude/skills/shopify-theme-store/scripts/audit.mjs" .
shopify theme check --fail-level info
shopify theme dev -e development
shopify theme push -e development
```

Commit and push only when the owner asks. No AI attribution in commits or pull requests.

## Progress

Last updated 2026-12-01.

**Done**

- Skeleton `a4f32d3` scaffolded with the guardrails; the six Skeleton audit failures fixed
- Theme brief drafted; the owner approved the exact-copy direction and the forced changes
- Dev store connected; theme pushed and named Novelle
- First commit `f431b12` pushed to GitHub

- Global layer, step 1 (2026-12-01, not committed yet): color, typography, and favicon settings with the `Novelle` preset; `snippets/css-variables.liquid` (all font weights from Shopify's library, color tokens from settings); `assets/base.css` (19 KB: Bootstrap 5.3.8 reset and the 24 grid and utility classes the source uses, extracted with MIT notice; the source's tokens, `html` font-size breakpoints, body, links, focus styles, containers, `.rte` headings, buttons, and animation base with pre-hides scoped to `html.js`); `layout/theme.liquid` and `layout/password.liquid` (meta tags first, `html.js` switch, favicon, font preloads, base stylesheet above `content_for_header`, skip link, `main#MainContent`); Skeleton's `critical.css` removed. Audit FAIL 0, MISSING 54; Theme Check 0 offenses; pushed to the dev store and verified in the browser (cream and ink colors, Inter body, Bricolage 200 to 700 available, `html.js`, skip link)
- Naming in ported code: `.screen-reader-text` became `.visually-hidden`; the source's content wrapper headings became `.rte`; the source's product-page add-to-cart selectors were left out of `.btn` and return with the product page
- Global layer, step 2, and the header (2026-12-01, a session that did not log itself; reviewed in the next session, not committed): GSAP 3.15.0 core, ScrollTrigger, and SplitText as unmodified vendor files loaded by `motion.js` (`loadGsap`), `animations.js` (skips GSAP under reduced motion and in the theme editor), `intro.js` (header and hero entrance), `preloader.js` with `snippets/preloader.liquid` (off by default, as in the source); `global.js` (scroll lock, panel coordination, focus return); `sections/header.liquid` (logo, mega menu, search overlay with predictive search through `sections/predictive-search.liquid`, `<shopify-account>` in place of the source's account dropdown, cart link, mobile drill-down navigation, no wishlist) with `header.js`, `mobile-nav.js`, `search-overlay.js`; `snippets/price.liquid`
- The sale ticker is part of the End of season sale section in the source, not the header
- Preloader hidden when JavaScript is off (it would otherwise cover the page)
- Footer group (2026-12-01, not committed): `sections/footer.liquid` ports the source footer: floating shapes, newsletter band (`{% form 'customer' %}`, source success copy), menu, collections (merchant picks up to five, or the five largest collections when empty, as the source did), Connect (social media icons, email), Visit (address, local time), the brand mark (video or image through the letters, WebGL liquid effect in `footer-liquid.js`, GSAP parallax), bottom bar (copyright, payment icons, policy links, back-to-top ring). `footer.js` is a `<site-footer>` custom element. Instagram, TikTok, and Pinterest links are global theme settings under Social media (used again by the password page). Footer colors are section settings defaulting to the source's `#111111` and cream
- Packaging changes in the footer that change nothing on screen: the brand image is an `<img>` with `image_tag` instead of a CSS background; social links announce that they open a new window; the newsletter posts natively (Shopify's customer form and its bot protection) instead of the source's inline request, so the success message appears after a reload
- Footer contrast measured on `#111111`: column headings 3.72:1, copyright and local time label 3.15:1, legal links 2.43:1, email underline 2.62:1, placeholder 3.15:1, all failing R12.6
- Owner decisions, 2026-12-01 (forced changes, approved before they were made):
  - Footer contrast raised to the minimum: those text styles to 50% opacity (about 5:1), the email underline to 35% (3.1:1)
  - Country and language selectors (R4.8, R4.9) at the start of the footer's bottom bar: a `<localization-form>` popover in the footer's link style, submitted by JavaScript, with a native select and Update button in `<noscript>`; shown only when the store has more than one country or language
  - Follow on Shop (R4.21) under the social media icons in the Connect column, behind a "Show Follow on Shop" setting (on by default); renders only with the Shop channel and Shopify Payments
  - Social media networks: the source's Instagram, TikTok, and Pinterest plus Facebook, X, and YouTube (Simple Icons glyphs, CC0), rendered by `snippets/social-icons.liquid` for reuse on the password page
- Pushed to the dev store on 2026-12-01 with the owner's go-ahead (`--nodelete`; the editor-managed JSON on the store was compared first and had no editor changes). Not yet checked in a browser: the Chrome extension was disconnected and the dev store's password blocks a plain fetch

**Next**

1. Compare the header and footer with the running source at desktop and phone widths (needs the Chrome extension connected and the source site running); measure the header's contrast the way the footer's was measured
2. Cart drawer (the source's cart drawer component; `SOURCE.local.md` locates it), then the home sections in order
3. Every push needs the owner's go-ahead
