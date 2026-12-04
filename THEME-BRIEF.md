# Theme brief

Created 2026-11-30. Fill in sections 1 to 4 **before any code is written**. Keep the rest current as the theme grows. Rule IDs refer to the `shopify-theme-store` skill's `references/requirements.md`.

**Status: sections 1 to 4 drafted by Claude on 2026-11-30 from the owner's existing design. The owner directed on 2026-11-30 that the theme be a faithful copy of that design (section 8). Catalog size and primary industry still to confirm.** The design is the owner's own earlier, unpublished build. It has never been sold or listed anywhere. It is converted to Shopify in full, keeping its design, behavior, and motion, with no trace of the earlier platform in the theme.

## 1. Name (R18)

The name is locked the moment the ZIP is uploaded.

- Theme name: **Novelle** (chosen by the owner on 2026-11-30). Earlier names dropped the same day: the design's original working name (one letter from the existing Theme Store names Luma, Lumen, and Lumia, plus a Philips trademark for a beauty device) and Lucette (the owner did not like it).
- 1 to 2 words, fewer than 30 characters, no special characters: yes (1 word, 7 characters)
- Not a Shopify product, event, or brand: yes
- Does not contain the company or Partner account name: yes (author is Saturday Themes)
- Not a platform, benefit, or SEO word, and not an industry or Theme Store collection: yes
- Searched themes.shopify.com for the name and near-spellings on 2026-11-30, result: not among the 1,397 names in the Theme Store's English sitemap and no near-spelling there; `themes.shopify.com/themes/novelle`, `/novella`, and `/nouvelle` return 404; a web search limited to themes.shopify.com found no theme or preset called Novelle (nearest: Nova, Noble, Noblesse, Noire). The sitemap is known to be incomplete (it misses the Solea preset of Supreme), so the URL and site searches are the stronger evidence. Re-check just before submission.
- Not the name of a theme on another platform (checked where): web search on 2026-11-30 across ThemeForest, Squarespace, Wix, Webflow, Framer, and Shopify found no theme called Novelle. Not an exhaustive check.
- Trademark: no exact "Novelle" mark found in a web search. Sound-alike cosmetics marks exist: NOUVELLE PLUS (US, anti-aging and brightening creams) and NUVELLE (US, Class 3, registered 1996, status unknown). Those cover cosmetics, not software. **Before the ZIP upload: ask Shopify Partner Support to confirm the name, and run a formal USPTO and EUIPO search in Classes 9 and 42.**

## 2. Who it is for (R3.1)

- Merchant type: beauty, skincare, cosmetics, and personal care brands that sell a considered routine rather than single impulse buys: a small range of hero products, sets, and refills, with ingredient and results stories to tell.
- Primary industry (one from Shopify's list in `references/submission.md` section 8): Beauty
- Catalog size: Some (11-100+) (to confirm with the owner)
- What this merchant needs that existing themes handle badly: showing the routine as an ordered ritual of steps rather than a product grid; ingredient transparency as a page and a story, not a tab; shopping by skin concern; honest proof of results (a before and after comparison); selling a regimen as a set with its saving shown; and a clear dispatch promise (order by a cut-off hour, arrives between two dates).

## 3. Uniqueness (R2)

Judged in review stage 4, and it cannot be fixed late. Cosmetic differences do not count.

- Three to five existing Theme Store themes closest to this idea (from the Theme Store's beauty and skincare listings on 2026-11-30): Be Yours, Flawless (Routine preset), Elixira (Ovelia preset), Awaken, Beautify. Others in the space: Allure, Sleek, Purity, Agnes (Seoul preset). **Status: home pages of the five demo stores compared in a browser on 2026-12-02. Their product and collection pages are not compared yet. The owner's own themes (R2.1 counts them too): none; the owner confirmed on 2026-12-02 that Novelle is Saturday Themes' first Theme Store theme.**

| Theme (preset), demo store | Art direction seen | Overlap with Novelle | Structurally different here |
| - | - | - | - |
| Be Yours (beauty), `beyours-theme-beauty` | Black and neon lime, heavy uppercase type, centered logo with the menu below, countdown announcement bar, side social rail, newsletter popup | Build your set, shop the look, testimonials | Promotion-led grid with spec-row product cards, skin quiz, color fan, comparison table. No editorial motion systems |
| Flawless (Routine), `flawless-demo-store-routine-dgbmxhaj` | Neutral beige minimal, rounded light cards, two-row header with announcement | Shop by concern, shoppable images, testimonials | Concern is a tabbed product carousel there; here it is concern tiles linking to collections. Lookbook, shoppable feed, quiz |
| Elixira (Ovelia), `ovelia-demo` | Cream background, royal blue buttons, boxed rounded hero, marquee banners, giant scrolling text | Cream palette, collection cards with label and arrow, before and after, product bundle | Countdown banner, sticky products, multi-scroll gallery. Cards stay flat (here they tilt and straighten); no ritual, spotlight, or WebGL surfaces |
| Awaken, `awaken-store-newdemo` | Warm beige editorial, oversized serif wordmark, menu as a top-right grid, video hero | Oversized display word, large statement text, hotspot banner | Fragrance-led editorial with a short home page; no product systems beyond a collection scroll |
| Beautify, `beautify-theme-cosmetics` | Cool grey-blue, floating collage hero that scrolls into a framed image, centered logo with left menu | Before and after slider, shoppable image and carousel, get the look | Collage hero, parallax and video banners, scrolling text; no ritual, spotlight, or WebGL surfaces |

- Systems none of the five has: the ritual (ordered steps, scroll-pinned peel deck, set price with saving), Curated glow (mosaic into WebGL product surfaces), Product spotlight (flying figure stack, benefits, rating ring), the hero's canvas wave transition with the display word and the three-label category rail, the editorial slider with the oversized index number, the sale section's sticker ring and product ticker, the testimonial bubble field, the footer's liquid brand mark, the numbered full-screen menu, the story pages (Services photo that changes per step, Ingredients bloom and seal).
- Shared ideas, own execution only: before and after (Elixira, Beautify), hotspots and shoppable images (Flawless, Awaken, Beautify, Be Yours), shop by concern (Flawless), bundles (Be Yours, Elixira), oversized display type (Awaken), a cream palette (Elixira). These do not count toward uniqueness.
- Risk: R2.5 says effects, blurs, and animation tweaks are not uniqueness. The case must rest on structure (the ritual as a priced sequence, the spotlight, concern tiles, the three-column product page with its buy box, the story pages), with motion as a bonus. Without motion, the home page reads as hero, category cards, carousels, sale banner, and testimonials, which is the common beauty pattern.
- The systems below come from the existing design's code and a first look at its home page running locally on 2026-11-30.

| System | What makes this theme's version its own |
| - | - |
| Header and navigation | A transparent header over the hero that turns into a translucent cream bar on scroll; centered uppercase menu; full-bleed mega menu panels that open from the viewport edge; a sale ticker; an intro sequence in which the logo, menu items, and actions enter in order. The hero pairs a slideshow with an oversized display word and a three-label category rail whose progress line marks the active slide |
| Product cards | Product shot on a cream texture swatch, an optional merchant badge (for example "Award winner"), title, price, and a square quick-add cart button. Category cards are tilted portrait photos that straighten as they enter, each with a label pill and arrow |
| Media treatment | Headings rise into view behind a mask; Curated glow assembles from a tile-grid mosaic into two product panels whose image surfaces are rendered in WebGL and ripple, drift, and split color under the pointer; an editorial slider with an oversized index number and an info card overlapping the image; a before and after wipe that follows the pointer or finger; ritual cards that peel in like paper; hotspot cards that open over full-screen imagery |
| Page structure | Editorial, story-led pages: the ritual as an ordered sequence of steps, an ingredients page with a blooming hero and a seal, a services page whose photo changes as each step scrolls into place, a manifesto section with split-text reveals |
| Signature sections none of the five compared themes has | The ritual (peel-card sequence with set price), Curated glow (WebGL product surface), Product spotlight, Manifesto, the liquid brand mark in the footer. Before and after, shop by concern, and hotspots exist elsewhere (see the table above) |

- Could a merchant restyle another theme to look like this one? No, judging by the five compared on 2026-12-02: the ritual sequence, the WebGL product surfaces, the spotlight, the hero's category rail, and the scroll-linked story pages are systems in code that no setting in those themes produces. A merchant could get close on palette and the shared sections (Elixira is nearest in color and section list) but not on these systems.

Rules these systems must respect: nothing depends on an app or an API (R8.7, R8.8); stock and delivery messages use real data only (R8.9); every WebGL and canvas effect has a plain image fallback and works without JavaScript (R9); motion stops under `prefers-reduced-motion`.

## 4. Art direction (R3)

Taken from the existing design's tokens. Approval pending.

- Typography (how many font pickers, default fonts, scale): two font pickers. Headings: Bricolage Grotesque. Body: Inter. Both are in Shopify's font library (checked 2026-11-30 against the skill's copy), so the design's look is kept with `font_picker`, `font_face`, and `font_modify` instead of bundled font files. Weights in use: 200 to 600 for headings, 400 for body. Type scale (rebuilt 2026-12-02 on the owner's reference type system, values kept to the design): every font size comes from named roles in `assets/base.css`. Phone to desktop: `--fs-display-1` 48 to 96, `--fs-display-2` 42 to 80, `--fs-heading-1` 36 to 64, `--fs-heading-2` 32 to 48, `--fs-heading-3` 24 to 32, `--fs-heading-4` 22 to 24, `--fs-lead` 20, `--fs-body-lg` 18, `--fs-body` 16, `--fs-small` 14, `--fs-caption` 12 (never smaller), plus 14 `--fs-art-*` sizes for the oversized decorative words. The root is 100% on phones and tablets (respects the visitor's browser setting) and one fluid curve on desktop: 15px at 992 to 18px at 1920, then to 23px at 2560. `h1` to `h6` and `.rte` headings map to the roles, each a distinct size. Form fields use `max(var(--fs-control-min), …)`, 16px on touch screens so iOS does not zoom.
- Color system (schemes or palette, default colors, contrast checked): warm cream and ink with a rose-terracotta accent. Background cream `#FFFAF7`, surface white `#FFFFFF`, text ink `#241816`, muted `#7D6B66`, accent `#A65E55`, accent soft `#C98578`, accent dark `#743D35`, accent hover and sale badge `#8F4D43`, dark sections on ink. Contrast measured 2026-11-30: ink on cream 16.65:1; muted on cream 4.86:1; accent on cream 4.66:1; white on accent 4.82:1; white on the sale badge 6.34:1; accent dark on cream 8.23:1. **Accent soft on cream is 2.85:1**: decoration only on light backgrounds (fails 3:1 for icons and borders); on ink it reaches 5.84:1. Whether this becomes color schemes or a color palette is decided in section 7.
- Grid, spacing, and rhythm: containers of 48rem, 75rem, and 90rem plus full width, a fluid gutter from 1rem to 2.5rem, a spacing scale from 4px to 192px, radii of 4px and 7px plus pill.
- Imagery and icon style: editorial beauty photography, close crops of texture and skin. Line icons from the Lucide set (ISC license), inlined as SVG.
- Motion: GSAP with ScrollTrigger and SplitText for reveals and split-text headings, Swiper for carousels, WebGL for the Curated glow surface and the footer brand mark, and a preloader that opens the page. One easing, `cubic-bezier(0.7, 0, 0.3, 1)`, at 0.15s to 0.8s. Everything stops under `prefers-reduced-motion`. Constraint for the conversion: the largest image on each page is never hidden or delayed by the preloader or a reveal, so Lighthouse can pass (R6). Measure early.

## 5. Presets (R18, R20)

Up to five. Each needs its own demo store and listing. One preset carries the theme's exact name.

| Preset name | Industry | Catalog size | Demo store URL | Listing folder |
| - | - | - | - | - |
| Novelle | Beauty | Some (11-100+) | not built yet; must be a client transfer store | none (single preset) |

## 6. Foundation (R2.8)

- Started from: Skeleton theme, commit `a4f32d393b9eadf6c4403318ca39116832e5d1df` (2026-02-26), checked out 2026-11-30. The last commit with sections and JSON templates; Skeleton `main` is the starter for the Liquid July 2026 developer preview, which the requirements do not allow.
- Design source: the owner's own earlier, unpublished build. Only the owner's own CSS, JavaScript, and design move across, rewritten in Liquid. Nothing derived from another theme, platform template, or plugin is carried.
- R1.1 (exclusivity), resolved: the source design's package names another theme marketplace (an author profile on that marketplace in its theme header, and a marketplace-named archive beside it, dated 2026-08-27). The owner confirmed on 2026-12-02 that the design has never been listed or sold on any marketplace and never will be: the earlier plan to sell it elsewhere was dropped, and Novelle is distributed through the Shopify Theme Store only.
- Code originality checked 2026-12-02 against Dawn (main), Horizon (main), and Skeleton `a4f32d3`: no copied runs of four or more lines from Dawn or Horizon in any JavaScript, CSS, or section markup. The few matching lines are Shopify's documented interfaces (the language selector markup from the multiple currencies and languages doc, the gift card recipient property names, the app block loop) and Shopify's auto-generated JSON template header. Skeleton code kept: `snippets/meta-tags.liquid`, `blocks/group.liquid`, `blocks/text.liquid`, `sections/custom-section.liquid`, some schema locale keys, and `LICENSE.md`
- Vendor files checked 2026-12-02 against the official npm builds: GSAP 3.15.0 core, ScrollTrigger, SplitText, and the Swiper 12.2.0 stylesheet are byte-identical apart from line endings; the Swiper script is identical apart from its removed source map comment
- Demo images: AI-generated originals made by the owner, rights held by the owner (R20.10). Product shots print the source design's brand name, Luméa. The demo store's brand does not have to match the theme name, so the demo store can be branded Luméa and keep every image. First ask Shopify Partner Support whether that name is acceptable, since Philips holds Lumea for beauty devices; if it is not, edit only the shots whose labels show it
- Confirmed with Shopify which Skeleton version reviewers expect (date, answer): not asked; optional.
- No code from Dawn, Horizon, or any other theme: confirmed by Claude on 2026-11-30 (only the Skeleton commit above has been used)

## 7. Decisions

| Decision | Choice | Why |
| - | - | - |
| Legacy customer account templates | Not shipped (proposed) | Deprecated; `<shopify-account>` in the header covers sign-in (R4.22) |
| Cart type | Page and drawer (proposed) | The design has a cart drawer; the cart page is mandatory and carries most cart requirements |
| Color system | Open: color schemes or a color palette | Shopify recommends palettes for new themes; schemes are optional |
| CSS approach | Native CSS in `assets/`, tokens as custom properties from settings. Open: keep or drop the Bootstrap stylesheet | Bootstrap is allowed as a licensed library but is heavy; decide on Lighthouse numbers |
| JavaScript approach | ES modules and custom elements; GSAP, ScrollTrigger, SplitText, and Swiper as unmodified vendor files in `assets/` (proposed) | Custom elements re-initialize in the theme editor (R14.11) |
| Build step | None (proposed) | No minified theme code to ship (R10.2) |
| Removed by Shopify's rules | Wishlist (R8.8), discount code field in the cart (R8.8) | App-like features. Checkout and customer account pages are hosted by Shopify and are not part of a theme |
| Added by Shopify's rules (owner approved 2026-12-01) | Country and language selectors in the footer's bottom bar (R4.8, R4.9); Follow on Shop in the footer's Connect column (R4.21); Facebook, X, and YouTube beside the source's three social media networks (R13.1); footer text contrast raised to 4.5:1 and the email underline to 3:1 (R12.6) | Required features and contrast. None shows on a single-market store without the Shop channel, except the slightly brighter footer text |

## 8. Section inventory

Owner's directive, 2026-11-30: the theme is a faithful copy of the source design. Same sections in the same order, same content, same design, same animations. Section names stay the source's names; the only changes are the ones R14 forces on what the merchant reads in the theme editor (sentence case, "slideshow" not "slider", no "&", no "CTA"). What shoppers see (headings, copy, layout) is unchanged: the home template's install state carries the source's text, and images show placeholders until the merchant adds their own (R14.25).

| Section (theme editor name) | Source name | Purpose | Templates | Preset name |
| - | - | - | - | - |
| Header (group) | Header | Logo, mega menu, search, account, cart, sale ticker | all | |
| Footer (group) | Footer | Liquid brand mark, newsletter, menus, social links, payment icons | all | |
| Cart drawer | Cart drawer | Cart preview with real totals | all | |
| Hero slideshow | Hero Slider | Slides with heading, subtitle, two buttons | index | Hero slideshow |
| Shop by category | Shop by Category | Collection tiles | index | Shop by category |
| Editorial slideshow | Editorial Slider | Story slides | index | Editorial slideshow |
| Curated glow | Curated Glow | WebGL product surface | index | Curated glow |
| Shop bestsellers | Shop Bestsellers | Product carousel | index | Shop bestsellers |
| End of season sale | End of Season Sale | Sale banner | index | End of season sale |
| Fullscreen call to action | Full-Screen CTA | Full-screen image with shoppable hotspots | index | Fullscreen call to action ("Full-screen call to action" is 26 characters; Theme Check allows 25) |
| Latest products | Latest Products | Product grid | index | Latest products |
| The ritual | The Ritual | Ordered routine of steps with products | index | The ritual |
| Shop by concern | Shop by Concern | Concern tiles linking to collections | index | Shop by concern |
| Testimonials | Testimonials | Quotes in a bubble field | index, page | Testimonials |
| Product spotlight | Product Spotlight | One product, large | index, product | Product spotlight |
| Before and after | Before & After | Comparison wipe | index, product, page | Before and after |
| Manifest | Manifest Section | Split-text statement over images | index, page | Manifest |
| Video banner | None: the owner's addition, 2026-12-04 | Full-width looping video (or image) with heading, text, and two buttons; grows to full width on scroll | index, page | Video banner |
| Main product | Gallery, buy box, dispatch cut-off, real stock line | product | |
| Main collection | Filters, sorting, product grid | collection, search | |
| Bundles and gifts | Bundle sets with prices and savings from products, and gifting cards | page (alternate template `page.bundle`) | |
| About, Services, Ingredients, FAQ, Shipping, Contact | Story and information pages | page (alternate templates) | |
| Blog and article | Blog with tag filter, article with comments | blog, article | |
| Password | Coming soon page | password | |
| Custom Liquid | Required insertion point (R5.3) | all | Custom Liquid |

## 9. Third-party code and assets (R8.6)

| Item | Where used | License | Proof |
| - | - | - | - |
| GSAP 3.15.0 (core, ScrollTrigger, SplitText) | Reveals, split text, scroll motion | GSAP Standard License | Re-read the license terms for Theme Store distribution before submission |
| Swiper 12.2.0 | Carousels | MIT | License file shipped beside the vendor file |
| Lucide icons | Inline SVG icons | ISC | License text to keep with the icon snippet |
| Simple Icons (Facebook, X, YouTube glyphs; the source's TikTok and Pinterest glyphs match its older paths) | `snippets/social-icons.liquid` | CC0 1.0 | Public domain dedication; brand marks remain their owners' trademarks and are used only to link to the merchant's profiles |
| Bootstrap 5.3.8 (stylesheet only) | Pending the CSS decision | MIT | |
| Demo store videos, Pexels 6810355 (cream), 7191150 (clay mask), 6666369 (golden eye patches), 6443859 (white eye patches) | Demo store only, not in the theme: footer brand video, sale banner video, Purifying Clay Mask and Peptide Eye Concentrate product media. Since 2026-12-04, the video banner uses a cut of 6810355, and the footer uses a cut of 7191150 instead | Pexels License (free commercial use, no attribution required) | File names follow Pexels' download pattern; the owner to keep the Pexels page links with the source files |
| Novelle logo and favicon | Demo store header and favicon | Owner's own artwork | Supplied by the owner, 2026-12-03 |

Fonts are not bundled: Bricolage Grotesque and Inter come from Shopify's font library.

## 10. Stores

| Purpose | Store | Notes |
| - | - | - |
| Development and review testing | `lumea-dev.myshopify.com`, named "Novelle Dev" in the admin on 2026-11-30 (a dev store's myshopify.com address cannot be changed) | Theme **Novelle**, ID `209008623902`, unpublished, pushed and renamed 2026-11-30 and set in `shopify.theme.toml` as the `development` environment. The live theme on this store is an earlier, discarded conversion and is not part of this project. Shopify's review CSV and performance CSV not imported yet |
| Lighthouse benchmark | | Performance CSV only |
| Unit pricing test | | EU or Swiss address |
| Shop Pay Installments test | | US address |
| Demo store(s) | | Client transfer store, one per preset, same password |

## 11. Documentation and support (R21, R22)

- Documentation URL:
- Support contact form URL:
- Who answers support within two business days:

## 12. Evidence log

Record every gate run. A claim without an entry here is not verified.

| Date | Check | Result |
| - | - | - |
| 2026-11-30 | `check-drift.mjs` | No drift after the skill was updated for Shopify's November changes |
| 2026-11-30 | `audit.mjs` (baseline after setup and the six Skeleton fixes) | FAIL 0, MISSING 57, WARN 2, NOTE 1 |
| 2026-11-30 | `shopify theme check --fail-level info` | 38 files, no offenses |
| 2026-12-01 | `audit.mjs` after the header and footer groups, selectors, and Follow on Shop | FAIL 0, MISSING 46, WARN 5 (three GSAP vendor files under R10.2, two in Skeleton's `blocks/text.liquid`) |
| 2026-12-01 | `shopify theme check --fail-level info` | 42 files, no offenses |
| 2026-12-01 | `audit.mjs` after all 14 home sections | FAIL 0, MISSING 45, WARN 7 (five GSAP and Swiper vendor files under R10.2, two in Skeleton's `blocks/text.liquid`) |
| 2026-12-01 | `shopify theme check --fail-level info` after all 14 home sections | 69 files, no offenses |
| 2026-12-01 | `audit.mjs` after the collection page | FAIL 0, MISSING 38, WARN 7 |
| 2026-12-01 | `shopify theme check --fail-level info` after the collection page | 73 files, no offenses |
| 2026-12-01 | `audit.mjs` after all remaining pages | FAIL 0, MISSING 4, WARN 12 (four R8.9 stock lines in `product.liquid`, five vendor minified files, three settings-copy WARNs) |
| 2026-12-01 | `shopify theme check --fail-level info` after all remaining pages | 133 files, no offenses |
| 2026-12-02 | `check-drift.mjs` | No drift |
| 2026-12-02 | `audit.mjs` before the pre-submission review | FAIL 0, MISSING 4, WARN 12 |
| 2026-12-02 | `audit.mjs` after the review fixes | FAIL 0, MISSING 1 (R21.1 URLs), WARN 9 (four R8.9 stock lines, five vendor minified files; acknowledgements await the owner) |
| 2026-12-02 | `shopify theme check --fail-level info` after the review fixes | 152 files, no offenses |
| 2026-12-02 | `check-drift.mjs` before the strict review | No drift |
| 2026-12-02 | `audit.mjs` and `--strict`, strict review | FAIL 0, MISSING 1 (R21.1), ACKNOWLEDGED 9; strict: NOT CLEAN |
| 2026-12-02 | `shopify theme check --fail-level info`, strict review | 153 files, no offenses |
| 2026-12-02 | Live storefront pass, desktop only (owner's Chrome) | 6 defects: translation missing on 404 and collections list, long store name and long menu overlap, long titles overflow, images without `alt`, duplicate IDs; misleading defaults. Details in `CONVERSION.md` progress item 8 |
| 2026-12-02 | `audit.mjs` after the review fixes | FAIL 0, MISSING 1 (R21.1), ACKNOWLEDGED 9 |
| 2026-12-02 | `shopify theme check --fail-level info` after the review fixes | 153 files, no offenses |
| 2026-12-02 | Live storefront pass after the fixes, desktop only | All six defects verified fixed on 24 page types; normal header and mega menu unchanged; no console errors |
| 2026-12-02 | Code similarity against Dawn, Horizon, and Skeleton `a4f32d3` (normalized lines, runs of 4+) | Dawn 3 runs, Horizon 21 runs, all Skeleton code, Shopify-documented interfaces, or the auto-generated JSON header; no copied JavaScript or CSS |
| 2026-12-02 | Vendor files against official npm builds | All five identical apart from line endings and the removed Swiper source map comment |
| 2026-12-02 | Uniqueness, home pages of the five closest themes' demo stores | Distinct systems confirmed (table in section 3); shared ideas listed; product and collection pages not compared |
| 2026-12-02 | Lighthouse mobile: home / product / collection, demo store content, local proxy (not the benchmark catalog) | Performance 47 / 53 / 43, average 47.7, fails 60. Accessibility 97 / 97 / 99, average 97.7. Details in `CONVERSION.md` progress item 13 |
| 2026-12-02 | Lighthouse desktop: home / product / collection, same setup | Performance 82 / 82 / 91, average 85. Accessibility 97 / 97 / 100, average 98 |
| 2026-12-03 | Lighthouse mobile: home / product / collection, demo store content, live storefront over Shopify's CDN (not the benchmark catalog) | Performance 64 / 71 / 63, average 66.0 (home unstable: 37 to 82 over five runs). Accessibility 97 / 97 / 99, average 97.7. Details in `CONVERSION.md` progress item 15 |
| 2026-12-03 | Lighthouse desktop: home / product / collection, same setup | Performance 89 / 98 / 98, average 95.0. Accessibility 97 / 97 / 100, average 98 |
| 2026-12-03 | `check-drift.mjs`, `audit.mjs --strict`, Theme Check, strict review | No drift; audit NOT CLEAN (MISSING R21.1, ACKNOWLEDGED 9); Theme Check 153 files, no offenses |
| 2026-12-03 | Strict reviewer pass: 32 live pages (server HTML), headless Chrome with axe-core at 360 / 768 / 1280px, code review | Verdict reject: R21.1 and R20.1 open; contrast (sale ticker compare-at price 2.66:1, unbranded Buy it now 3.59:1); truncated titles in the cart drawer, predictive search, and hotspot cards; heading order on collection and search grids; label in name on badge links, contact select, search article images. No Liquid errors, translations missing, duplicate IDs, missing `alt`, sideways scroll, or theme JavaScript errors. Details in `CONVERSION.md` progress item 16 |
| 2026-12-03 | Fixes for item 16 (contrast, untruncated titles, heading order, label in name) and performance (offscreen animations paused, hero canvas and ritual deck redraw only when needed), checked on the development theme in headless Chrome with axe-core, then pushed live | Every check passed; axe clean apart from Shopify's preview bar; no JavaScript errors. Home long frames per slide cycle 65 to 70 before, 1 to 4 after. Live files match the repository. Audit FAIL 0 (MISSING R21.1), Theme Check no offenses. Details in `CONVERSION.md` progress item 17 |
| 2026-12-03 | Lighthouse mobile after the push: home / product / collection, live storefront, same method as item 15 | Performance 48 / 58 / 55, average 53.7 (below 60; no same-time comparison with the old code). Accessibility 100 / 100 / 100. Details in `CONVERSION.md` progress item 17 |
| 2026-12-03 | Lighthouse mobile after the video work: home / product / product with video, live storefront, same method | Performance 67 / 67 / 70, average 68.0. Accessibility 100 / 100 / 100. No video bytes at load. Details in `CONVERSION.md` progress item 19 |
| 2026-12-03 | Video behavior on live: home and product suites in headless Chrome, desktop and phone, normal and reduced motion | Home 20 of 20, product 11 of 11, axe clean after scrolling. Details in `CONVERSION.md` progress item 19 |
| 2026-12-04 | Video banner on the development theme: headless Chrome, desktop and phone, normal and reduced motion, plus three banners on one page (empty, centered with video, image only) | All passed: no video at load; framed while entering, full width when centered; plays near the screen; Space pauses; contrast over the brightest frames: desktop heading 9.86, text 8.7, eyebrow 8.32; phone heading 7.44, text 10.71; reduced motion has no expansion and loads no video; axe clean; no duplicate IDs. Details in `CONVERSION.md` progress item 20 |
| 2026-12-04 | `audit.mjs` and `shopify theme check --fail-level info` after the video banner | FAIL 0, MISSING 1 (R21.1), ACKNOWLEDGED 9; 157 files, no offenses |
| 2026-12-04 | Video banner and home video suites on live after the push | Banner 17 of 17, home videos 20 of 20 (footer on the 480p clay clip, no video at load); pushed files match the repository |
| 2026-12-04 | Ritual handover, development theme, 1x and 2x, all three card changes | Last WebGL frame against the real card, image side: 67 to 69 before, about 3 after; same line breaks. Details in `CONVERSION.md` progress item 21 |
| 2026-12-04 | Cart responsiveness: simulated cart in headless Chrome, and a real product page add on the development theme | Old code failed 7 of 14; real product page 6 of 6. Real burst test cut short by Shopify's bot protection (429). Details in `CONVERSION.md` progress item 21 |
| 2026-12-04 | Cart count timed to the fly landing, development and live themes | Simulated cart 15 of 15 on both: the count changes with the bag's bump, three quick adds count up as each image lands, a refused add never shows, reduced motion updates at once |
| 2026-12-04 | `audit.mjs` and `shopify theme check --fail-level info` after the ritual and cart fixes | FAIL 0, MISSING 1 (R21.1), ACKNOWLEDGED 9; 157 files, no offenses |
| | `audit.mjs --strict` | |
| | Lighthouse mobile: home / product / collection (performance, accessibility), benchmark catalog | |
| | Lighthouse desktop: home / product / collection (performance, accessibility), benchmark catalog | |
| | Shopify review test checklist, theme editor | |
| | Shopify review test checklist, storefront | |
| | Browser and webview pass (R9) | |
| | JavaScript-disabled pass | |

## 13. Accepted audit warnings

Every entry in `.theme-store-audit.json` must be listed here with the owner's approval.

| Rule | File | Reason | Approved by, date |
| - | - | - | - |
| R8.9 | `sections/product.liquid` (4 lines) | Low stock line prints `variant.inventory_quantity` only when tracked by Shopify, overselling is denied, and the real quantity is above zero and at or under the threshold | Owner, 2026-12-02 |
| R10.2 | `assets/gsap.min.js` | Unmodified GSAP 3.15.0 core, official minified build with license header | Owner, 2026-12-02 |
| R10.2 | `assets/gsap-scrolltrigger.min.js` | Unmodified GSAP 3.15.0 ScrollTrigger, official minified build with license header | Owner, 2026-12-02 |
| R10.2 | `assets/gsap-splittext.min.js` | Unmodified GSAP 3.15.0 SplitText, official minified build with license header | Owner, 2026-12-02 |
| R10.2 | `assets/swiper-bundle.min.js` | Unmodified Swiper 12.2.0 (MIT), official minified build with license header | Owner, 2026-12-02 |
| R10.2 | `assets/swiper-bundle.min.css` | Unmodified Swiper 12.2.0 (MIT) stylesheet, official minified build with license header | Owner, 2026-12-02 |
