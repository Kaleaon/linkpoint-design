# Linkpoint Design Language Specification

## 1. Overview & Common Reference Frame

**Linkpoint Design** is the universal design language and reference system for the Linkpoint ecosystem, supporting Second Life and OpenSimulator viewers across Mobile, Web PWA, Desktop (Tauri/Electron), and native platforms.

By establishing a single, coherent reference frame, all client implementations share:

- **Identical Information Architecture (IA)** and screen hierarchies (Chat, Friends, Radar, Map, 3D View, Inventory, Profile, Groups, Notices, Teleport, Settings, Diagnostics, Login, Outfits, Objects, Parcel, Transactions, Mute List, Search, Cache, Offline Grid, Grid Console, and More — 23 canonical routes, plus 14 registered Android full screens and 22 overlays mapped across 4 reusable overlay archetypes; see `screen-inventory.md`, `screen-catalog.json`, and `navigation-taxonomy.v1.json`).
- **A semantic token framework** (§2) mapped to Material Design 3 and app-neutral **Ktheme** schemas: colour tokens (§2.1) and geometry/shape tokens (§2.2). Typography and motion are drafted as design tokens in the K19 standard, settled through K23 — the type-scale and motion token tables in the Ktheme contract (`typeScale` / `motion` in `layouts.v1.json`, Ktheme main `0046c2d48`); the per-layout values still live in `layout-variations.json` (`font` / `displayFont` / `motionProfile`); see §2.3.
- **Interchangeable layout variations** — 14 named variations (§4) over 4 navigation models (TABS, RAIL, SWEEP, TILES) — allowing decoupled navigation paradigms without altering the application state tree or component contract. Colour is orthogonal: any of the 45 palettes (§3–§3.1) applies over any variation (14 × 45 = 630 combinations).
- **Dynamic Device Scale & Window Chrome Adaptation** across phones, tablets, foldables, and desktop window managers.

---

## 2. Token Architecture & Ktheme Schema Alignment

Linkpoint Design utilizes a semantic token hierarchy that maps directly to the app-neutral **Ktheme** specification (`https://github.com/Kaleaon/Ktheme`).

### 2.1 Core Color Token Mapping

| Linkpoint Token | Ktheme / M3 Token                        | Description                                 |
| --------------- | ---------------------------------------- | ------------------------------------------- |
| `V.bg`          | `colorScheme.background`                 | App background ground surface               |
| `V.surf`        | `colorScheme.surface`                    | Primary container / card surface            |
| `V.surf2`       | `colorScheme.surfaceVariant`             | Secondary / elevated panel surface          |
| `V.ink`         | `colorScheme.onBackground` / `onSurface` | High-contrast primary text and icons        |
| `V.ink2`        | `colorScheme.onSurfaceVariant`           | Subdued secondary labels / metadata         |
| `V.pri`         | `colorScheme.primary`                    | Primary brand accent / active highlights    |
| `V.onpri`       | `colorScheme.onPrimary`                  | Text / icons placed on primary accent fills |
| `V.priC`        | `colorScheme.primaryContainer`           | Container fill for primary grouped controls |
| `V.onpriC`      | `colorScheme.onPrimaryContainer`         | Text on primary container fills             |
| `V.sec`         | `colorScheme.secondary`                  | Secondary action fill / badge accent        |
| `V.onsec`       | `colorScheme.onSecondary`                | Text / icons on secondary fills             |
| `V.outv`        | `colorScheme.outlineVariant`             | Hairlines, borders, and divider rules       |
| `V.ok`          | `colorScheme.tertiary` / custom          | Success status indicators (green/cyan)      |
| `V.err`         | `colorScheme.error`                      | Destructive / error states                  |
| `V.warn`        | custom `warning`                         | Warning / alert highlights                  |

**Note — `V.outv` is a decorative hairline, not a text token (D211, 2026-12-04).** It is never a text
colour in either renderer (0 `color:` uses; its sites are 1px borders, 1px divider rules, the
0.35-opacity background grid, SVG logo strokes, and the idle fill of the React voice-wave bars — whose
meaningful speaking state is the mode colour plus animation). It is therefore judged under WCAG 2.1
§1.4.11's identification test, not the 4.5:1 text bar: no bordered control depends on its `outv` border
alone — every one carries a text label or an icon, selection rides `pri`/`onpriC` (D57), speaking rides
the mode colour. Measured across all 45 palettes, vanilla == React with 0 drift: `outv`/`surf2` below 4.5
on 44/45 and below 3:1 on 44/45 (min 1.21, LCARS Amber / Royal Bronze); `outv`/`surf` and `outv`/`bg`
below 3:1 on 42/45; only `lcars_tng` clears either bar (6.81). The band stays as designed — lifting it
would re-tint every hairline in the system into a visible stroke, against a tonal language whose
`surf2`/`surf` step is itself below 3:1 on 45/45 (min 1.12). The React `computeTheme` outline-vs-surface
audit still applies a 4.5 bar to this non-text pair and is read by no consumer (test-only shape
assertion) — its threshold is a follow-up, not a live failure.

### 2.2 Geometry & Shape Tokens

| Token    | Description                                   | Examples                                                        |
| -------- | --------------------------------------------- | --------------------------------------------------------------- |
| `V.rs`   | Control radius (buttons, chips, inputs)       | `0px` (Metro), `4px` (Terminal), `12px` (Aero), `999px` (LCARS) |
| `V.rp`   | Panel radius (cards, floaters, bottom sheets) | `0px` (Metro), `4px` (Terminal), `16px` (Aero), `22px` (LCARS)  |
| `V.rl`   | Large radius (modals, hero containers)        | `0px` (Metro), `8px` (Terminal), `18px` (Aero), `28px` (LCARS)  |
| `V.navr` | Navigation item border radius                 | Custom per layout pack                                          |
| `V.pad`  | Content padding module                        | `10px` – `14px` standard baseline grid                          |
| `V.tls`  | Title letter spacing (tracking)               | `.0em` (Metro) – `.35em` (Art Deco)                             |

**Spacing scale — minted D218 (2026-12-04).** The live system runs on a
de-facto 2px grid, measured by re-running the D68 audit at this head:
559 vanilla / 1,187 React spacing values (gap/padding/margin only);
86.2% / 91.7% even; the 0–16 step-2 core covers 81.9% / 89.0% of them.
The scale below records that grid as named tokens — it documents what
exists, it does not re-space the UI. Base unit 2px, not the 4px default
the spacing skill prescribes: the house's own `V.pad` baseline (10–14px)
already breaks a 4px grid, so 4px was never the house base (D68). New
work should land on a rung; an off-grid value needs a per-pack or
micro-chrome reason, recorded where it lives.

| Token      | Value | Live use                                                                    |
| ---------- | ----- | --------------------------------------------------------------------------- |
| `space.0`  | 0px   | Flush / no gap (Press, Rules packs)                                         |
| `space.1`  | 2px   | Tiles pack gap; form-field micro gaps                                       |
| `space.2`  | 4px   | Cyberpunk pack gap                                                          |
| `space.3`  | 6px   | Near-modal gap (65 vanilla / 180 React, second only to 8px); Sweep pack gap |
| `space.4`  | 8px   | The modal value in both renderers (81 vanilla / 186 React)                  |
| `space.5`  | 10px  | `V.pad` low end; Material 3 pack gap                                        |
| `space.6`  | 12px  | Modern Glass pack gap                                                       |
| `space.7`  | 14px  | `V.pad` high end                                                            |
| `space.8`  | 16px  | Utility `.gap16`                                                            |
| `space.9`  | 20px  | Extended rung, attested in both renderers                                   |
| `space.10` | 24px  | Extended rung, attested vanilla; utility `.gap24`                           |
| `space.11` | 32px  | Extended rung, attested React                                               |

Named exceptions — live, deliberate, not rungs, and not to be "fixed"
into the scale without touching their component: the shell pair 26px /
34px (`StateBlock` padding `34px 26px`, both renderers; 26px is also the
ConsoleFrame / floater margin); the per-pack gaps 9px (Terminal) and
11px (Liquid Glass); micro-chrome 0.5px / 1.5px (StatusBar 1.5px
signal/battery gaps; the single 0.5px is a vanilla `support.js`
margin); tail values with few homes — 18 / 22 / 30 / 38 / 40 / 44px
(e.g. 38px is one dialog padding at `index.html:3619`, 44px the
demo-shell turn padding). The vanilla utility classes
(`support.js:1403`: `.gap8/10/12/16/24`, `.mt/.mb 8/12/16`) are all
on-scale but have no React equivalent — a follow-up, not a mint.
Machine-readable mirror: `layout-variations.json` carries no `spacing`
key yet — its schema (v2, `additionalProperties: false`) treats a new
top-level key as a format change, so the JSON mirror needs a schema-v3
file and version bump; queued, not done here.

### 2.3 Typography & motion — the K19 token standard (v1), settled through K23

Typography and motion are now drafted as design tokens in the Ktheme
contract: top-level `typeScale` and `motion` in
`src/standards/layouts.v1.json` (Ktheme main `0046c2d48`, K23,
2026-11-30; contract version stays 1 — the additions are additive),
written up in Ktheme `docs/universal-layout-standards.md`. The draft
opened at K19; the K21 renderer adoption, the K22 label-floor
re-layout and the K23 press/reflow settlement are recorded below.
CleverFerret's mirror of the contract re-mirrored to the same head
(D19). What follows is the downstream reading of that standard; the
contract is the authority.

**Type scale — settled.** Four size rungs — `small`, `medium`,
`large`, `xlarge` — and four weight rungs — `light`, `regular`,
`medium`, `bold`. These are not invented: they are the exact rung
names all 17 typography-carrying canonical themes already use in
their `typography.fontSize` / `typography.fontWeight` blocks. Two
platform precedents, verbatim from their canonical theme files:
Material Design 3 — 12 / 14 / 16 / 22, line height 1.5 (Google design
tokens v0.192); Apple Liquid Glass — 12 / 15 / 17 / 22, line height
1.29 (HIG, June 9, 2025). These are precedents, not a single mandated
scale: the two platforms disagree at `medium` / `large`, so the
contract records both rather than minting a false consensus. The
floor: metadata and label text renders at no less than the layout's
`typography.minimumMetadata` — 20 logical units (WP7 UI Design &
Interaction Guide v2.0, p. 40: avoid type smaller than 15 pt; 15 pt =
20 px at the guide's 96-dpi logical scale; K12), restated as
`typeScale.floor`.

**Motion — settled.** Three settled tokens. Settle, 280 ms ease-out
`cubic-bezier(0.1, 0.9, 0.2, 1)`, ~200 ms on a fast flick — implemented
in the React pivot renderer (`PivotHeader.jsx`, `PIVOT_SETTLE_MS`),
which cites `motion.tokens.settle` (D61); the vanilla mockup has no
pivot renderer and cites no settle token, and the `themes/examples/
iconic-previews.html` vanilla port this paragraph used to name is not
in this repo (no such file, never in its git history). No bounce or
fade on settle. Press settled as the 80–150 ms ease range (K23) — the
range is the token: the press durations in code (100/120/150 ms — no 80 ms duration exists in
either renderer, D132) are all legitimate per-control feedback, no single
value is the consensus and no published source gives one, so every duration
in the range is in-token; the React console frame cites
`motion.tokens.press` (`ConsoleFrame.jsx`, D61) and the vanilla rail
durations sit at 150 ms (D61) but cite no token. The toggle slide runs at
180 ms in both renderers (vanilla `knobStyle`, React `FormSwitch.jsx`) — a
state-transition slide, not per-control press feedback, so the press range
does not govern it; 180 ms is an observed value, not a contract rung (D132); the knob slides on `transform` (translateX 18 px), not `left` (D136). Reflow settled as the single 200 ms ease value
(K23) — the one observed reflow duration — but it is implemented in
neither renderer and cited nowhere: no 200 ms reflow transition exists
in vanilla or React (the only `.2s` durations are meter-fill width
transitions), so wiring reflow is open work, not a K23 fact. Profiles:
`STANDARD` / `EXPRESSIVE` — the two motion profiles named per layout
variation in `layout-variations.json`. Reduced motion: respect-system
(the system setting disables or shortens motion).

**Motion — downstream record (D135).** The React registry also carries a
`motion` object (`computeTheme`,
`docs/react/src/theme/computeTheme.js:128–135`): `duration` 300 ms,
`durationFast` 150 ms, `durationSlow` 500 ms, `durationReduced` 0 ms,
`easing` cubic-bezier(0.25, 0.1, 0.25, 1.0), `easingReduced` linear —
three of them pinned by `splitTheme.test.js:74–77` (duration,
durationFast, easing). These are observed values, not contract rungs:
the contract's `motion` table names settle/press/reflow only, and
whether it adopts this object is open. What is live:
`duration`/`easing` feed the console nav transition as the fallbacks of
`--ktheme-motion-duration-fast` / `--ktheme-motion-easing`
(`ConsoleFrame.jsx:694–703`, via `motion.transition`), and reduced motion
disables transitions outright (`none`, D69); `durationFast` 150 ms is the
top of the settled press range, though the 150 ms in the `ConsoleFrame`
comment is the undefined-fallback — the live nav duration is 300 ms,
since `motion.duration` is defined. What is dormant: `durationSlow` has
no consumer anywhere, and `durationReduced`/`easingReduced` are read by
nothing — the fallback's `transition()` short-circuits to `none` before
touching its local 0 ms / linear copies — and
`--ktheme-motion-duration` is set nowhere in this repo, so the 300 ms
fallback is the live general value. Against the motion-principles bands
for a productivity shell, 150 ms fast feedback sits inside the press
range, 300 ms general sits at the top edge of the under-300 ms band, and
500 ms slow sits at the top edge of the 200–500 ms polish band — and
vanilla carries no motion object at all; its durations are literals.

**Motion — not minted.** Screen transitions: do not mint — built-in
screen transitions are system-reserved (WP7 Guide v2.0, p. 64), so the
standard defines no screen-transition duration token.

**What the K21 adoption audit settled.** The preview renderers'
hardcoded 10–13 px labels: scale does NOT exempt them — the preview
renders at 1:1 device width, so the four sample surfaces and the vanilla
port chrome were re-laid out at ≥ 20 px metadata at K22 (eyebrows,
section titles, table headers, KPI labels, nav lists, mail times,
button/chip/pill labels, panel headlines); body/display text stays at
its theme rung. Full-size pivot chrome (appTitle, lede, meta, step nav)
is 20 px at K22; the `zune-pivot.html` reference keeps its original
13/17/16 values as the historical Zune record — the renderer diverges by
design. Scaled miniatures (pivot compact/mini, docs-slot samples) are
exempt — they are thumbnails, not readable surfaces. The LCARS
three-tier display scale in §4.3 (Antonio 24–36px titles, telemetry
strip, micro status codes) stays a sweep-layout precedent, not a shared
rung; its micro codes carry no published size there, so none is minted —
they are display/readout text and the metadata floor does not govern
them.

**What is NOT settled.** Theme `fontSize.small` (12–13 across the
canonical themes) sits below the 20-unit floor: the small rung is a
theme-scale rung for body and display text from each theme's published
source, and it does not satisfy the metadata floor — a renderer must
not render metadata or labels from it. The K21 audit verified no
renderer reads the small rung (only exporters emit it as a token). One
open item the adoption audit did not resolve:
`adaptation.desktopAdaptation.menuBar.fontSize` in
`layout-variations.json` is 11, below the floor — desktop chrome, not
layout typography, noted at D17. Two further rungs are minted downstream
in the React registry only (`computeTheme` `typography`, D63): `base` 15 —
the Liquid Glass body precedent — and `h1` 28 — the Apple title precedent;
both were already live as BlockKeypad fallbacks, so the minting registers
the names and changes no size. They are not in the contract's four-rung
`typeScale`, and whether the contract adopts them is open. The floor itself
is recorded downstream in `layout-variations.json` via `metadata.tags`
(`"minimum-metadata:20"`, D64, moved out of top-level `typography.minimumMetadata`
for `ktheme-schema` v2 compatibility) — a downstream record of the §2.3
value, not a contract rung; no layout carries a per-layout typography block,
and no renderer reads the key yet. The D17 menuBar item closes with it: the
floor does not govern desktop chrome — the 28px menu bar cannot hold
20-unit type, 11px uppercase letterspaced is OS-chrome scale, and no
renderer reads `menuBar.fontSize` (zero references in vanilla or React,
D64) — so 11 stands as a dormant spec value on all 25 JSONs, not a floor
violation.

**Per-variation values — checked against the draft (D17, re-checked at
D20 against the K23 contract — values unchanged, no
`layout-variations.json` change owed).** All 9
`motionProfile` values in `layout-variations.json` are draft profiles
(7 STANDARD, 2 EXPRESSIVE — Modern Glass and Cyberpunk), and all 9
`font` / `displayFont` pairs match the draft's per-layout body stacks
(Segoe-first for Metro, Nunito Sans / Antonio for LCARS, Nunito Sans
for Frutiger Aero, Jost for Art Deco, JetBrains Mono for Terminal,
Roboto for Material3, Source Serif 4 / Jost for Press). Two
documented exceptions, both deliberate: Modern Glass leads with SF Pro
per the Liquid Glass platform precedent (D12), and Cyberpunk has no
canonical counterpart. No `layout-variations.json` change was owed by
this item, and the §4 table matches the JSON. An earlier revision
called this a "4-Token" framework without ever defining the four
groups; the framework now covers colour (§2.1), geometry (§2.2), and
the drafted type/motion tables here.

---

## 3. Palette Families (64 Ktheme Presets)

The 64 colour packs are the Ktheme JSON files in `docs/*.json` — one
file per preset (`layout-variations.json`, `layout-schema.v2.json`,
`layout-schema.v3.json`, `layout-schema.v4.json`, `palette-schema.v2.json`,
and `palette-schema.v3.json` in the same directory are layout/schema files, not
palettes). Every palette conforms to `palette-schema.v3.json` (`schemaVersion: 3`)
and declares `adaptation.wearableAdaptation` (pure-black `#000000` OLED canvas,
bounded surface elevation luminance, explicit `darkCounterpartId` or hue-faithful
`derivedDarkTokens` for all 17 light palettes with zero fallback to `cobalt`, and
low-bit Always-On Display (AOD) luminance/contrast guardrails). Companion layout
bounds for Wear OS round/rectangular displays and Apple widgets/Live Activities
are defined in `docs/layout-variations.json` (`layout-schema.v4.json`,
`schemaVersion: 4`), AGSL wearable shader-disable policies and AOD burn-in caps
are defined in `docs/skin-contracts.v1.json`, and active/ambient AOD HUD declutter
rules are defined in `docs/declutter-contracts.v1.json`. They are organised into
five aesthetic families declared explicitly via `metadata.family` in each palette
JSON, listed identically in `DESIGN_SYSTEM_GUIDELINES.md` §1; that file is the
file-grounded authority and this section mirrors it. Any colour pack can be
applied over any layout variation (21 × 64 = 1,344 combinations across the
live palette set, §3.1).

Each file maps 1-to-1 to one mockup palette key (`PALETTES` in
`docs/shared/palettes.js`, re-exported by `docs/react/src/theme/palettes.js`)
by its `metadata.id`, which equals the file slug and the first comma-part
of the palette's `mkPal` note; the key follows the file id in each
entry below. `docs/shared/palettes.js` (both `PALETTES` and `FAMILIES`) is
generated from these 64 canonical `docs/*.json` files via
`scripts/generate-theme-catalog.mjs`.

1. **TERMINAL & NEON** (12): `ink-terminal-modern` → `ink` (Ink Terminal Modern), `pipboy` → `pipboy` (Pip-Boy Phosphor), `pipboy-amber` → `pipboy_amber` (Pip-Boy Amber), `vaporwave` → `vaporwave` (Vaporwave), `neo-noir-neon` → `noir` (Neo-Noir Neon), `cyber-violet` → `cyberv` (Cyber Violet), `phosphor-matrix` → `phosphor` (Phosphor Matrix), `pipboy-blue` → `pipboy_blue` (Pip-Boy Vault Blue), `pipboy-white` → `pipboy_white` (Pip-Boy Monochrome), `synthwave` → `synthwave` (Synthwave Arcade), `cyber-ice` → `cyber_ice` (Cyber Ice), `winamp-classic` → `winamp_classic` (Winamp Classic LED).
2. **MODERN DARK** (8): `windows-phone-metro` → `metro` (Windows Phone Metro), `metro-cyan` → `metro_cyan` (Metro Cyan), `metro-zune` → `metro_zune` (Metro Zune Orange), `metro-magenta` → `metro_magenta` (Metro Magenta), `material-design-dark` → `material_design_dark` (Material Design 3 Dark), `liquid-glass-dark` → `liquid_glass_dark` (Liquid Glass Dark), `aurora-glass-night` → `aurora` (Aurora Glass Night), `aero-aurora` → `aero_aurora` (Aero Aurora Glass).
3. **CONSOLE & AMBER** (10): `lcars` → `lcars` (LCARS — mockup "LCARS Amber"), `lcars-blue` → `lcars_blue` (LCARS Okuda Blue), `lcars-tng` → `lcars_tng` (LCARS — TNG), `stargate-atlantis` → `stargate_atlantis` (Stargate Atlantis), `stargate-sg1` → `stargate_sg1` (Stargate SG-1), `vault-tec` → `vaulttec` (Vault-Tec), `obsidian-copper` → `obsidian_copper` (Obsidian Copper), `lcars-picard` → `lcars_picard` (LCARS — Picard), `stargate-destiny` → `stargate_destiny` (Stargate Destiny), `xmb-wave` → `xmb_wave` (XMB Midnight Wave).
4. **METAL & JEWEL** (17): `navy-gold` → `navy` (Navy Gold), `linkpoint-cobalt` → `cobalt` (Linkpoint Cobalt), `linkpoint-gold` → `gold` (Linkpoint Gold), `art-deco` → `deco` (Art Deco), `emerald-silver` → `emerald` (Emerald Silver), `royal-silver` → `royals` (Royal Silver), `deep-purple-platinum` → `deep` (Deep Purple Platinum), `charcoal-champagne` → `charcoal` (Charcoal Champagne), `slate-gunmetal` → `slateg` (Slate Gunmetal), `rose-gold` → `rose` (Rose Gold), `burgundy-rose-gold` → `burgundy` (Burgundy Rose Gold), `midnight-amber` → `amber` (Midnight Amber), `royal-bronze` → `royalb` (Royal Bronze), `forest-copper` → `forest` (Forest Copper), `obsidian-crimson` → `crimson` (Obsidian Crimson), `slate-cyan` → `slatec` (Slate Cyan), `celestial-sapphire` → `celestial` (Celestial Sapphire).
5. **DAYLIGHT** (17): `frutiger-aero` → `aero` (Frutiger Aero), `paper-ink` → `paper` (Paper & Ink — hueless accessibility/sunlight mode), `art-nouveau` → `nouveau` (Art Nouveau), `calm-clinical` → `calm` (Calm Clinical), `solarpunk-civic` → `solarpunk` (Solarpunk Civic), `material-design` → `material_design` (Material Design 3), `liquid-glass` → `liquid_glass` (Liquid Glass), `bauhaus` → `bauhaus` (Bauhaus), `mid-century` → `midcentury` (Mid-Century), `retro-os` → `retro_os` (Retro OS), `cassette-futurism` → `cassette` (Cassette Futurism), `nordic-frost` → `frost` (Nordic Frost), `parchment-warm` → `parchment` (Parchment Warm), `pipboy-manual` → `pipboy_manual` (Pip-Boy Field Manual), `liquid-sky` → `liquid_sky` (Liquid Sky Daylight), `win95-classic` → `win95_classic` (Windows 95 Classic), `aqua-pinstripe` → `aqua_pinstripe` (Mac OS Aqua Pinstripe).

### 3.1 The React mockup's live palette set (45 entries)

The React mockup's live palette set (`docs/react/src/theme/palettes.js`,
`PALETTES`) has 45 entries, each backed by a standalone canonical Ktheme
JSON file in `docs/*.json`:

- `lcars_blue` — "LCARS Okuda Blue" (`lcars-blue.json`; placed in **CONSOLE & AMBER** alongside `lcars`), minted following
  the D220 rules below so Okuda ice blue, pale purple, and gold export as
  a first-class Ktheme preset.
- `metro_magenta` — "Metro Magenta" (`metro-magenta.json`; placed in **TERMINAL & NEON** alongside `metro`), minted
  following the D220 rules below so Windows Phone magenta on pitch black
  exports as a first-class Ktheme preset.
- `metro_zune` — "Metro Zune Orange", minted as its own Ktheme file,
  `metro-zune.json` ("Metro Zune") — a full-Zune refinement (black field,
  Segoe light lowercase pivot headers, single orange accent), specified in
  `Ktheme/docs/metro-zune-study.md`. The mockup palette entry maps to
  that file rather than sharing `windows-phone-metro`. (Joe's direction,
  2026-11-28.) The file landed in `docs/` at D220, with the other ten
  packs below.
- `cobalt` — "Linkpoint Cobalt" (`linkpoint-cobalt.json`), `gold` —
  "Linkpoint Gold" (`linkpoint-gold.json`), `lcars_tng` — "LCARS — TNG"
  (`lcars-tng.json`), `metro_cyan` — "Metro Cyan" (`metro-cyan.json`),
  `stargate_atlantis` — "Stargate Atlantis" (`stargate-atlantis.json`),
  `stargate_sg1` — "Stargate SG-1" (`stargate-sg1.json`): six canonical
  Ktheme themes added to the mockup's palette set 2026-11-29 (queue D3),
  synced from Ktheme's PALETTES table. The four promoted at K13
  (`lcars-tng`, `metro-cyan`, `stargate-atlantis`, `stargate-sg1`) and
  the two app themes (`cobalt`, `gold`) are canonical files in
  `Ktheme/themes/examples/`; they were mirrored into `docs/` here at
  D220, so §3 above now counts all 43 `docs/*.json` files.

- `material_design` — "Material Design 3" (`material-design.json`),
  `material_design_dark` — "Material Design 3 Dark"
  (`material-design-dark.json`), `liquid_glass` — "Liquid Glass"
  (`liquid-glass.json`), `liquid_glass_dark` — "Liquid Glass Dark"
  (`liquid-glass-dark.json`): four canonical Ktheme themes added to the
  mockup's palette set 2026-11-29 (queue D13), synced from Ktheme's
  PALETTES table. The M3 pair was minted at K11 from the published
  Google design tokens v0.192 (seed #6750A4); the Liquid Glass pair at
  K12 from Apple's published HIG system colours (June 9, 2025). All
  four were mirrored into `docs/` here at D220.

- `pipboy_amber` — "Pip-Boy Amber" (`pipboy-amber.json`), `vaporwave` —
  "Vaporwave" (`vaporwave.json`), `retro_os` — "Retro OS"
  (`retro-os.json`), `cassette` — "Cassette Futurism"
  (`cassette-futurism.json`), `vaulttec` — "Vault-Tec"
  (`vault-tec.json`), `bauhaus` — "Bauhaus" (`bauhaus.json`),
  `midcentury` — "Mid-Century" (`mid-century.json`): seven classic
  design languages added 2026-12-03 at Joe's direction, each a full
  Ktheme preset in `docs/` plus a mockup entry in both renderers, all
  text pairs pre-verified at 4.5:1 or better before landing.

`lcars_blue` (`lcars-blue.json`) and `metro_magenta` (`metro-magenta.json`)
are now first-class Ktheme presets in `docs/`. In the mockup tables'
FAMILIES they sit in CONSOLE & AMBER (`lcars_blue`) and TERMINAL & NEON
(`metro_magenta`).

Family placements for the eleven packs above follow the mockup tables'
FAMILIES (React `palettes.js` and vanilla `index.html`, identical):
TERMINAL & NEON takes `metro_cyan`, `metro_zune`,
`material_design_dark`, `liquid_glass_dark`; CONSOLE & AMBER takes
`lcars_tng`, `stargate_atlantis`, `stargate_sg1`; METAL & JEWEL takes
`cobalt`, `gold`; DAYLIGHT takes `material_design`, `liquid_glass`.
The seven packs added 2026-12-03 place as: TERMINAL & NEON takes
`pipboy_amber`, `vaporwave`, `retro_os`; CONSOLE & AMBER takes
`cassette`, `vaulttec`; DAYLIGHT takes `bauhaus`, `midcentury`.

**W11 minting rules (D220).** The eleven files minted at D220 share one
uniform derivation from the mockup `mkPal` values, so vanilla, React and
JSON agree exactly where the renderers can check. Fifteen `colorScheme`
keys copy the `mkPal` token verbatim (background, surface,
surfaceVariant, onSurface, onSurfaceVariant, onBackground, primary,
onPrimary, primaryContainer, onPrimaryContainer, secondary, onSecondary,
tertiary, error, onError). The other thirteen are derived: scrim is
always `#000000`; inverseSurface is ink; outlineVariant is `outv`;
inverseOnSurface is bg on dark themes and surf on light ones;
inversePrimary is primaryContainer, except `lcars_tng`, whose
primaryContainer `#FFCC99` collides exactly with its inverseSurface —
it takes `#8A5F28`, the value `lcars.json` already ships for the same
primary `#FF9900`; errorContainer/onErrorContainer are the M3 baseline
pair per mode (dark `#93000A`/`#FFDAD6`, light `#FFDAD6`/`#410002`);
secondaryContainer/tertiaryContainer keep the sec/sec2 hue and
saturation with lightness fitted to the 32 pre-D220 files (dark: ×0.40
/ ×0.65; light: lifted to L=80 / L=82, or +10 when achromatic); outline
shifts `outv` lightness by ±25 (dark +, light −); the three on-\*
container keys pick the highest-WCAG-contrast value among onsec, ink,
onpri, onpriC, `#FFFFFF` and `#1F1F1F`. Effects carry shadows only
(`{enabled: true, elevation: 3, blur: 6, color: "#00000055"}`) and
adaptation carries the default desktop builder (sharp corners for the
two Metro packs, pill + rail for `lcars_tng`, rounded + tabs otherwise).
The derived values are mint-time approximations fitted to the house
files — `mkPal` carries no container values, so no live renderer can
drift against them — and a future Ktheme sync may refine them. The
mint script and its fit are `hidden_files/check.py` in the design-check
goal workspace (not in this repo).

---

## 4. Navigation & Layout Variations

Linkpoint Design defines 14 named layout variations
(`layout-variations.json`; the same table is in
`DESIGN_SYSTEM_GUIDELINES.md` §2 and in `docs/react/README.md`
"Feature coverage"). A variation is a complete look — navigation
model, corner profile, density, motion, fonts, card/head/segment
looks — providing full adaptability across mobile screens, tablets,
foldables, and desktop displays. Colour is orthogonal (§3): any
palette applies over any variation.

The 14 variations sit on 4 navigation models — TABS (9 variations),
RAIL (3), SWEEP (1), TILES (1). Do not confuse the two axes: the
nav model is _how you move_ (tabs / rail / sweep / tiles); the
variation is the _named look_ (Terminal, LCARS, Metro, …). An
earlier revision of this section listed 9 items that mixed the two
axes, lumped Frutiger Aero and Modern Glass into one "Aero Glass"
item, and counted Floaters Desktop as a variation — it is not one
(see §4.5).

**Density profile thresholds (enforced in CI via `tools/ci-runner.mjs --schema`).**
Each variation's `densityProfile` in `layout-variations.json` is derived
deterministically from its rendered `pad` and `gap` pixel tokens in
`docs/react/src/theme/layouts.js` and the 14 vanilla `docs/*.js` files so
spacing scales monotonically (`COMPACT` < `STANDARD` < `COMFORTABLE`):

- **`COMPACT`**: `pad + gap <= 18px` (`pad <= 11px` or `gap <= 6px`) — Art Deco (`11px`/`0px`), Brutalist (`8px`/`4px`), Cyberpunk (`10px`/`4px`), Press (`14px`/`0px`), LCARS (`10px`/`6px`), Metro (`14px`/`2px`).
- **`STANDARD`**: `19px <= pad + gap <= 23px` (`12px <= pad <= 13px` and `7px <= gap <= 10px`) — Retro OS (`12px`/`8px`), Skeuomorph (`12px`/`8px`), Terminal (`12px`/`9px`), Pip-Boy (`12px`/`10px`).
- **`COMFORTABLE`**: `pad + gap >= 24px` (`pad >= 14px` and `gap >= 10px`) — Material3 (`14px`/`10px`), Frutiger Aero (`14px`/`11px`), Modern Glass (`14px`/`12px`), Swiss Grid (`16px`/`16px`).

| Variation                           | Nav model | Corner              | Density     | Motion     | Font / display font                                               | Card / head / segment    |
| ----------------------------------- | --------- | ------------------- | ----------- | ---------- | ----------------------------------------------------------------- | ------------------------ |
| **Terminal** (`terminal`)           | TABS      | SHARP (`4px`)       | STANDARD    | STANDARD   | JetBrains Mono / JetBrains Mono                                   | box / stack / fill       |
| **Pip-Boy** (`pipboy`)              | TABS      | SHARP (`2px`)       | STANDARD    | STANDARD   | Share Tech Mono, JetBrains Mono / Share Tech Mono, JetBrains Mono | box / stack / fill       |
| **Retro OS** (`retro_os`)           | TABS      | SHARP (`0px`)       | STANDARD    | STANDARD   | Tahoma, Segoe UI / Tahoma, Segoe UI                               | box / stack / fill       |
| **Press** (`press`)                 | TABS      | SHARP (`2px`)       | COMPACT     | STANDARD   | Source Serif 4 / Jost                                             | quiet / editorial / text |
| **Material3** (`material3`)         | TABS      | ROUNDED (`12–24px`) | COMFORTABLE | STANDARD   | Roboto / Roboto                                                   | tonal / stack / fill     |
| **Frutiger Aero** (`frutiger_aero`) | TABS      | ROUNDED (`12–18px`) | COMFORTABLE | STANDARD   | Nunito Sans / Nunito Sans                                         | gloss / stack / fill     |
| **Modern Glass** (`modern_glass`)   | TABS      | ROUNDED (`14–22px`) | COMFORTABLE | EXPRESSIVE | SF Pro / SF Pro                                                   | frosted / stack / fill   |
| **Brutalist** (`brutalist`)         | TABS      | SHARP (`0px`)       | COMPACT     | STANDARD   | Arial / Courier New                                               | box / stack / text       |
| **Skeuomorph** (`skeuomorph`)       | TABS      | ROUNDED (`10–18px`) | STANDARD    | STANDARD   | Helvetica Neue / Helvetica Neue                                   | bevel / stack / fill     |
| **Art Deco** (`art_deco`)           | RAIL      | SHARP (`0px`)       | COMPACT     | STANDARD   | Jost / Jost                                                       | rule / rule / text       |
| **Cyberpunk** (`cyberpunk`)         | RAIL      | SHARP (`0px`)       | COMPACT     | EXPRESSIVE | JetBrains Mono / JetBrains Mono                                   | chamfer / sweep / fill   |
| **Swiss Grid** (`swiss`)            | RAIL      | SHARP (`0px`)       | COMFORTABLE | STANDARD   | Helvetica Neue / Helvetica Neue                                   | rule / stack / text      |
| **LCARS** (`lcars`)                 | SWEEP     | PILLED (`999px`)    | COMPACT     | STANDARD   | Nunito Sans / Antonio                                             | cap / sweep / fill       |
| **Metro** (`metro`)                 | TILES     | SHARP (`0px`)       | COMPACT     | STANDARD   | Segoe UI, Open Sans / Segoe UI, Open Sans                         | flat / pivot / pivot     |
| **Polished / Glass** (`polished`)   | TABS      | ROUNDED (`10–22px`) | COMFORTABLE | STANDARD   | Inter / Inter                                                     | soft / stack / fill      |
| **Orbital HUD** (`orbital`)         | TABS      | PILLED (`14–999px`) | STANDARD    | EXPRESSIVE | Inter / Inter                                                     | soft / stack / fill      |
| **Compact Dock** (`compact`)        | RAIL      | ROUNDED (`6–14px`)  | COMPACT     | STANDARD   | Inter / Inter                                                     | box / stack / fill       |
| **Stargate Command** (`stargate`)   | SWEEP     | SHARP (`4–10px`)    | COMPACT     | EXPRESSIVE | Inter / Inter                                                     | chamfer / sweep / fill   |
| **Winamp Classic** (`winamp`)       | TABS      | SHARP (`0–2px`)     | COMPACT     | STANDARD   | JetBrains Mono / JetBrains Mono                                   | box / stack / fill       |
| **PSP XMB** (`psp_xmb`)             | TILES     | ROUNDED (`8–16px`)  | STANDARD    | EXPRESSIVE | Inter / Inter                                                     | soft / pivot / text      |
| **Mac OS Aqua** (`mac_aqua`)        | TABS      | ROUNDED (`8–16px`)  | STANDARD    | STANDARD   | Lucida Grande, SF Pro / Lucida Grande, SF Pro                     | soft / stack / fill      |

### 4.1 TABS variations — Terminal, Pip-Boy, Retro OS, Press, Material3, Frutiger Aero, Modern Glass, Brutalist, Skeuomorph

Bottom navigation bar with top app header. High versatility across
compact handheld viewports. Terminal uses monospaced telemetry
(JetBrains Mono, dense, prompt indicators); **Pip-Boy** (`pipboy`, paired
with `pipboy` or `pipboy-amber` palettes, or decoupled with any palette) is
the wrist-terminal sibling — establishing clear visual separation between
the outer olive metal hardware bezel/casing (corner screws, side tuning knob)
and the recessed CRT viewport, a tuned subtle scanline/vignette overlay
(`rgba(0,0,0,0.08)` 1px/4px scanlines, soft edge vignette) and subtle heading
phosphor glow that never degrade text readability below ≥ 4.5:1 WCAG contrast
(disabled under `prefers-reduced-motion: reduce`), chunky raised bottom
selector keys with a top bevel highlight, 3px drop ledge, and unmistakable
lit active lamp strip, consistent `2px` corner radii (`rs`/`rl`/`rp`/`navr`
and desktop chrome), and monospaced typography (`Share Tech Mono`,
`JetBrains Mono`, `IBM Plex Mono`) throughout; **Retro OS** (`retro_os`,
paired with `retro-os` palette or decoupled with any palette) is the Windows
98 / 1995 desktop layout — enforcing authentic directional 3D bevels (light
top/left, dark bottom/right when raised; inverted inset when active/pressed),
classic navy title bars (`#000080` / `V.pri` with `#FFFFFF` / `V.onpri` at
16.01:1 contrast), sharp `0px` corners, modernized interactive hit targets
(≥ 44px mobile controls, 28px bevelled window controls in a 32px desktop
title bar) without breaking the Win98 aesthetic, crisp high-contrast `2px`
dotted keyboard focus rings (`[data-layout="retro_os"] :focus-visible`),
≥ 4.5:1 WCAG contrast on secondary (`onSurfaceVariant: #2B2B2B`) and
disabled-adjacent (`muted: #2E2E2E`) labels, and ≥ 3.0:1 UI chrome contrast
(`outline: #4A4A4A`, `outlineVariant: #606060`); Press uses editorial
serif body typography (`Source Serif 4`), 2px micro-radii, 1px column
and headline rules, and generous leading for bright daylight;
Material3 uses rounded pill containers (`12–24px`), tonal surface
elevation, floating action buttons, and dynamic colour integration;
Frutiger Aero uses translucent, blurred glass panels with soft
rounded corners (`12–18px`), specular inset highlights, and sunlit
sky/grass horizon rendering in 3D; Modern Glass is the deeper-curvature
(`14–22px`), expressive-motion sibling of Frutiger Aero, with
frosted glass, subtle glowing borders, and fluid animations.
Brutalist strips all of it back out — hard 1px boxes, no rounding,
no shadows, system type with a mono display face; the structure is
the decoration. Skeuomorph goes the other way, back to pre-flat
mobile chrome: deep rounded corners (`10–18px`), filled segmented
controls, and soft physical surfaces that look like things you
press. When
Modern Glass pairs with a Liquid Glass colour pack (`liquid_glass` /
`liquid_glass_dark`), the bottom tab bar renders as an inset floating
capsule instead of the flat top-ruled bar — pill ends, 12px insets,
20px blur per the theme — because the HIG puts the tab bar in the
functional layer, floating above content. The capsule is a renderer
treatment in both the React (`BottomTabs.jsx`) and vanilla
(`docs/index.html`, `tabBarStyle`) tab bars, not a layout token:
`navr` stays rail-only.

### 4.2 RAIL variations — Art Deco, Cyberpunk, Swiss Grid

Vertical navigation rail docked to the left edge. Optimal for tablet
and landscape mobile viewports. Art Deco uses gold hairlines and
stepped architectural styling with wide letter-spacing (`.35em`);
Cyberpunk uses wireframe borders, 45-degree chamfered cuts,
high-contrast neon accents, and HUD telemetry rails. Swiss Grid is
the International Typographic Style: a strict column grid, grotesque
type, hairline rules, one accent colour, and zero rounding — content
ordered by the grid, nothing decorative.

### 4.3 SWEEP variation — LCARS

Full-bleed console frame on a pure-black (`#000000`) void background following authentic Michael Okuda LCARS
design rules, elevating beyond base Ktheme's flat rail treatment:

- **True Elliptical Elbow & Concentric Inner Curve**: Frame thickness never repeats at the next turn; the upper horizontal bar (`cfBar`) sweeps with a true quarter-ellipse outer curve (`borderRadius: C.rail px 0 0 0 / C.bar px 0 0 0`, `rx ≠ ry`), while the inner elbow (`cfCurveFill` + `cfCurveCut`) forms a concentric quarter-circle (`r = C.cur`) paired with the inner content frame (`r = C.cur - C.gap`) so the uniform 4px gap holds around the turn.
- **Flat Opaque Structural Bars & Outer-End-Cap-Only Pill Rounding**: All structural bars (`cfBar`, `cfBarEnd`, `cfBarGap`, `cfCurveFill`, `cfCurveCut`, `cfRailCol`, footer bar) render flat (`boxShadow: "none"`) and opaque (`opacity: 1`, `zIndex: 2`) above any background glow or scene layer. Pill rounding (`999px`) applies strictly to outer end caps (`cfBarEnd`, telemetry strip ends, dock ends, footer right cap, `SweepHead` outer caps) — never to inner elbow joints or flush bar seams (`0px`).
- **Dedicated Elbow Arm (`cfArm`) & Meaningful Labels**: Displays the uppercase application identifier (`LINKPOINT`, replacing filler codes) in condensed `Antonio` typography alongside real screen/function labels across rail segments, sub-nav, and headers.
- **Flush Rail Sub-Segments**: Buttons are bars whose thickness varies at every turn with rounded caps only at bar terminations.
- **Adaptive Rail Fit** (Nov 30, 2026): the rail must fit its column at every device size. The natural wide pattern totals ~904px against a ~690px tablet column — L$, MUTED and MORE rendered off-device and unreachable. `fitRail`/`fitRailHeights` now scale the pattern's heights together into the column budget (`cf().availH`), preserving the _relative_ thickness variation; gaps shrink 4→2px and the arm 42→28px only if scaling alone is not enough, and the terminator absorbs slack with `minHeight: 0` instead of adding a fixed 26px. Floors: 36px per segment (30px last resort), 24px per sub-segment (22px last resort) — below the 44px touch ideal, a deliberate trade: a slightly shorter segment you can reach beats a 44px segment rendered off-screen. Where the pattern fits naturally (phones), it renders untouched.
- **Fixed Registry Plate**: the plate (`4471-00`) is a fixed identifier in condensed uppercase `Antonio`, vertically centred in its `999px` right end cap and layered above the scene (`zIndex: 3`). It was previously derived from the telemetry tick (renumbering every second) and bottom-anchored (digits half-clipped by the scene panel).
- **Okuda Three-Tier Typography Scale**: Bold uppercase Main Title (`Antonio` condensed 24-36px), Normal supporting telemetry strip (`PING`, `SPEED`, `LAG` or `LOC`, `HEIGHT`, `RESPONSE`), and micro alphanumeric status codes (`01-4471`, `02-4488`) at ≥85% opacity — at 55% they washed out on light segments.
- **Bounded Parallax 3D Viewport**: two hill layers move at two rates (0.45× far, 1× near) from a heading wrapped to [-180, 180) and scaled to ±40px (`parShift`), so the scene starts near centre and can never slide past the layers' overhang. The previous `-cHdg × 0.9` formula started the scene ~193px off-centre and accumulated without bound. In-world interactive Firestorm dock buttons with long-press edit mode and movement pad, honoring `prefers-reduced-motion`.
- **Light-Palette Overlay Rule**: in-scene controls (region chip, move pad, dock) must survive light palettes (Paper & Ink, Solarpunk Civic) whose sky/ground sit a shade off `surf2`. The region chip inverts (`ink` ground, `bg` text) and pad/dock bases take the saturated frame tints (`sec`/`sec2`) when the palette is light-flagged.
- **Desktop Floater Integration (`isSweepDesk`)**: Window headers feature the asymmetric LCARS cap badge (`LCARS` / `SYS`, flush square inner seam), `22px 22px 14px 14px` corner radii, `999px` pill controls, and flat zero-shadow chrome (`boxShadow: "none"`).
- **28-Role Contrast & Status Hue Hygiene**: Both `lcars` and `lcars-tng` ship complete 28-role `colorScheme` definitions on `#000000` with ≥4.5:1 text/accent contrast, ≥3.0:1 UI chrome contrast, and distinct status hues (`ok`, `warn`, `err`).

### 4.4 TILES variation — Metro

Flat, zero-radius tile navigation grid (`rs: 0px`, `rp: 0px`, `rl: 0px`, `navr: 0px`) on a pure-black (`#000000`) void background with flat zero-shadow surfaces (no faux bevels, blur, or drop-shadow depth), single-accent color discipline (`metro` and `metro-cyan` cyan `#00AEEF` + neutral greys; `metro-zune` Zune orange `#F09609` + neutral greys), live tile unread badges (≥4.5:1 text contrast, ≥3.0:1 UI chrome contrast), lowercase pivot headers with horizontal next-screen peeking (`opacity: 0.75` unselected contrast floor), `prefers-reduced-motion` support, and spacious typography. (Windows Phone Metro / Zune.)

- **Top Bar in 3D** (Nov 30, 2026): the pivot header is how you tab through screens, so 3D View keeps it in pivot layouts instead of going bare/immersive — previously 3D had no pivot title, no next-screen peek, and no tab-through (only the hamburger drawer). The next-screen title is tappable and advances to that screen. Other packs keep the bare immersive 3D; Sweep keeps its console top bar. The 3D scene's region is Heliotrope <128,64,42> everywhere (console, desktop menu, World3D chip) — the chip previously named a different region (Da Boom) for the same position.
- **Desktop Adaptation**: Flat zero-shadow window chrome, camera HUD, and dropdowns (`shadow: "none"`), `0px` sharp corners across all controls and containers, and lowercase menu bar labels.

### 4.5 Floaters Desktop is a desktop mode, not a variation

Floaters Desktop is the window-manager paradigm for desktop: N
draggable/resizable floater windows, menu bar, taskbar/dock, and
camera HUD, dynamically inheriting the active variation's corner
styles and title-bar grammar. It has no entry in
`layout-variations.json` and is not counted among the 14 variations;
its chrome rules live in §5 (`adaptation.desktopAdaptation`).

Card data and card rendering are deliberately split, and the split is
load-bearing (D173, D195): a select row's `right` value is dead in the
main flow — React renders Settings and Cache through custom screens
while `CARD_SCREENS` is empty, so `Card.jsx` never renders there, and
vanilla nulls `right` on select rows in the card map only — but both
renderers' desktop floaters read the raw card data for their value
column (vanilla `FBODY` reads raw `CARDS`; React `buildFBody` reads
`cardsByScreen`), so `right` must stay in the data. Deleting a select
row's `right` would blank its floater row. The one asymmetry the split
used to carry is closed (D196): React's `buildFBody` now has the
`Cache` key in vanilla's exact shape (`.filter(c => !c.sect)` over
`cardsByScreen.Cache`), so the React Cache floater shows the Cache card
list like vanilla's.

### 4.6 Devices & form factors — flip phone (D213, 2026-12-04)

The device set is six entries (DEVICES in both renderers, picked on the
page from the device picker): iPhone 15 Pro 393×852, Pixel 8 412×892,
Tablet 12.9" landscape 1194×834, Foldable unfolded 840×880, Desktop
1440×900, and Schok SC3218 (flip phone) 320×533 dp. The flip sizing is
Joe's TeleFlip spec — 480×800 physical px at 240dpi, a 1.5× density, so
320×533 dp — the narrowest width in the set. The flip device carries
`keypad: true`: D-pad + soft keys are its whole input model (no touch
gestures); lists page/step by key focus. The keypad nav model itself
(focus movement, Back-key and soft-key semantics) is a later F1 piece;
this cycle lands the device + breakpoint row only, and the device is
selectable in the page's device picker with all 14 packs × 45 palettes
behind it (Joe's page-sampling rule, Dec 4, 2026).

### 4.7 Persistent radar/map pane (D221, 2026-12-04 — W12 piece 1)

On split devices (Foldable open 600–839dp, Tablet landscape ≥840dp, and
Desktop in non-floater mode — i.e. `d.split && !isFloat`), the 56/44
split's right-hand 44% pane is persistent: it shows on every screen
except Login, which has no grid session yet and so no region to show.
The pane has two contents, picked by screen:

- **Detail pane** — the detail-capable screens (Inventory, Radar, Outfits,
  Objects, Parcel, Transactions, Mute List) keep their existing detail rows,
  header and footer unchanged. **Chat** is an exception: on split devices the
  Chat side pane is **opt-in and collapsed by default** (`sidePaneVisible:
false`) so the primary conversation fills the viewport beside a compact
  48dp keyboard-accessible toggle rail. When expanded, the 44% Chat pane
  renders a **Chat Thread Context** panel (thread status, participants,
  region metadata, and quick actions) with an explicit collapse control — it
  never repeats the active message transcript or reply composer echo.
- **Radar/map pane** — every other screen gets spatial awareness beside
  it: the header reads `RADAR · MAP` with the live count (`6 avatars ·
2 in chat range`), then the Radar scope itself (rings, blips, range
  note — the same scope component the Radar screen renders, shared not
  copied: `RadarScope.jsx` in React, the `rScope`/`rRings`/`rBlips`
  template values in vanilla), then the Map MINI position readout
  (REGION / POSITION / HEADING / DRAW), and a footer caption
  (`minimap · north up · draw distance …`).

**Pane scope switch (D222, 2026-12-04 — W12 piece 2).** The radar/map
pane's scope is switchable, in both renderers, by one state key
(`paneMode`: `both` | `radar` | `map`, default `both`): the header
carries a `⌘K` chip (44px hit area, `role=button`, Enter/Space) and the
`⌘K` / `Ctrl+K` shortcut cycles the same three modes — `both` shows
scope + MINI rows + caption, `radar` shows the scope alone, `map`
shows the MINI rows + caption alone. The header title follows the mode
(`RADAR · MAP` / `RADAR` / `MAP`); the live count line stays in all
three modes. The shortcut fires only while the radar/map pane is
visible (split device, non-detail screen, not Login), never while
typing in a field, and never while a dialog is open — the keyboard
rule (keyboard-navigation): a global shortcut must not hijack text
entry, and the switch control itself stays keyboard-operable with a
visible focus ring (the global `:focus-visible` rule covers
`[role=button]`).

The split-layout rule behind it (split-layout-technical): the two panels
have distinct roles — the main screen is the informational panel, the
pane is the spatial/atmospheric one — separated by the 1px `outv` frame
line, with mono metadata throughout. On phones and the flip phone
(`split: false`) there is no pane; on Desktop the floaters mode replaces
the split entirely, so the pane never renders there. The scope's blips
stay interactive in the pane (tap opens the same radar actions); the
pane does not steal the Radar screen's list — `rOpen`/`rMenu` state is
shared, so opening a blip in the pane opens its row when you return to
Radar.

### 4.8 Per-Layout Structural Invariants & Cross-Cutting Compliance

Every layout variation in `layout-variations.json` (`docs/react/src/theme/layouts.js`, vanilla `docs/*.js`) is governed by a testable structural contract and a cross-cutting accessibility/token baseline (detailed in `DESIGN_SYSTEM_GUIDELINES.md` §2.1 & §3):

- **Palette Decoupling**: Layout packs declare only structural tokens (`nav`, `font`, `dfont`, `s.{rs,rl,rp,navr,pad,tls}`, `look.{card,head,seg,chips,gap,measure}`, `motionProfile`) and zero hardcoded color literals. Card borders, action-button borders, header rules, and focus rings read exclusively from semantic `V.*` tokens. In `look.js`, borderless flat buttons are gated on `cardKind === "flat"` (Metro) rather than `rs === "0px"`, so sharp-cornered structural layouts (`art_deco`, `cyberpunk`, `swiss`, `brutalist`) retain crisp `1px` token-driven borders.
- **Per-Layout Invariants (Non-Metro/LCARS/Pip-Boy/Retro-OS)**:
  - `frutiger_aero`: `TABS`, `12/16/18/12px` radii, `14px` pad / `11px` gap, `soft` blurred glass cards (`backdropFilter: blur(12px)` + inset specular highlight), `stack` head, `fill` seg, `Nunito Sans`.
  - `art_deco`: `RAIL`, `0px` radii, `11px` pad / `0px` gap, top-hairline `rule` cards, double-ruled centered `rule` head (`44×44px` sharp icon buttons), `text` seg, `Jost` at `.35em` title tracking.
  - `terminal`: `TABS`, `4/4/8/4px` radii, `12px` pad / `9px` gap, `1px` `box` cards, `stack` head, `fill` seg, `JetBrains Mono` at `.26em` tracking.
  - `modern_glass`: `TABS`, `14/18/22/14px` radii, `14px` pad / `12px` gap, `soft` cards, `stack` head, `fill` seg, `EXPRESSIVE` motion, `SF Pro` at `.04em` tracking.
  - `material3`: `TABS`, `12/16/24/999px` radii (`navr: 999px`), `14px` pad / `10px` gap, borderless `tonal` cards (`surf2` elevation) with centralized tonal border suppression in normal contrast (`shouldSuppressTonalSurfaceBorder` / `Modifier.themedBorder(..., allowOnTonal = false)`; borders remain visible when `highContrast` is enabled or `allowOnTonal` is explicitly set), `stack` head, `fill` seg, `Roboto` at `0em` tracking. Baseline M3 palettes harmonize `ok` to distinct green hues (`material-design`: `#196B37` / `onok: #FFFFFF`; `material-design-dark`: `#6CE094` / `onok: #1F1F1F`).
  - `cyberpunk`: `RAIL`, `0px` radii, `10px` pad / `4px` gap, `45°` 8px `chamfer` cards with `1px` primary wireframe borders (`2px`/`2dp` minimum stroke floor in High Contrast via `resolveHighContrastHairlineWidth` across chrome frames, minimap radar crosshairs, and 2D HUD snap-grid deflection overlays), dual-zone tactical frame color resolution (`resolveCyberpunkTacticalFrameColors` contrasting top corner ticks and top-edge wireframe ticks against `topSurfaceColor` and bottom ticks against `containerColor`), `sweep` telemetry head (`44×44px` icon buttons), `fill` seg, segmented meters, `EXPRESSIVE` motion, `JetBrains Mono` at `.2em` tracking.
  - `press`: `TABS`, `2/3/6/2px` radii, `14px` pad / `0px` gap, bottom-ruled `quiet` cards, `2px` ink-ruled `editorial` head (`44×44px` icon buttons), `text` seg, `Source Serif 4` / `Jost`, `58ch` measure.
  - `swiss`: `RAIL`, `0px` radii, `16px` pad / `16px` gap, hairline `rule` cards, `stack` head, `text` seg, `chips: false`, `Helvetica Neue` at `.02em` tracking.
  - `brutalist`: `TABS`, `0px` radii, `8px` pad / `4px` gap, hard `1px` `box` cards and bordered action buttons with zero shadows, explicit borderless opt-out (`useDefaultBorder: false` requires `allowBorderlessInBrutalist: true` or a verified explicit border via `resolveBrutalistBorderPolicy`), opaque-fill guard on tinted surface/badge helpers (`resolveTintedSurfaceColors(..., { brutalist: true })` forcing opaque `effectiveBackground` fills and canonical `SurfacePanel`/`ThemedSurface` rendering for `BlockedTypeBadge`), `stack` head, `text` seg, `chips: false`, `Arial` / `Courier New`.
  - `skeuomorph`: `TABS`, `10/12/18/8px` radii, `12px` pad / `8px` gap, elevated `soft` physical cards with specular top highlight, `stack` head, `fill` seg, `Helvetica Neue` at `.01em` tracking.
- **Cross-Cutting Standards**:
  - **28-Role `colorScheme`**: Complete 28-role coverage in `layout-variations.json` and every preset JSON.
  - **WCAG 2.2 AA Contrast**: `>= 4.5:1` for all text/container foreground pairs and semantic status tokens (`ok`, `err`, `warn`, `info`) against `bg`/`surf`; `>= 3.0:1` for non-text UI chrome (`primary`, `error`, `outline`, `inversePrimary`, focus rings).
  - **Reduced Motion**: Global `@media (prefers-reduced-motion: reduce)` disables all animations, transitions, and ambient effects in both React (`docs/react/src/index.css`) and vanilla (`docs/index.html`).
  - **Keyboard Focus & Target Size**: Global `:focus-visible` ring covers all interactive roles (`button`, `switch`, `group`, `region`, `tab`, `tabpanel`, `input`, `select`, `a`) in both renderers; mobile/touch interactive targets (`Header` icons across all head looks, `SegmentedTabs` `fill`/`text` tabs, `Card` actions, `BottomTabs`) enforce the `44×44px` floor (`>= 24×24px` in compact desktop floaters).

---

## 5. Desktop Window Chrome Adaptation

For desktop window-manager mode, themes specify `adaptation.desktopAdaptation` in their JSON definition:

```json
"adaptation": {
  "desktopAdaptation": {
    "windowChrome": {
      "titleBarHeight": 26,
      "headerStyle": "terminal-bar | glass | lcars-elbow | flat | standard",
      "cornerStyle": "sharp | rounded | pill | quiet",
      "panelRadius": 4,
      "controlRadius": 4,
      "borderWidth": 1,
      "shadow": "0 12px 32px rgba(0, 0, 0, 0.6)"
    },
    "menuBar": {
      "height": 28,
      "fontSize": 11,
      "letterSpacing": "0.1em",
      "textTransform": "uppercase | lowercase | none",
      "dropdownRadius": 4,
      "dropdownShadow": "0 12px 30px rgba(0, 0, 0, 0.6)"
    },
    "taskbar": {
      "height": 40,
      "buttonRadius": 4,
      "dockAlignment": "left",
      "quickChatBorderRadius": 4
    },
    "cameraHud": {
      "panelRadius": 4,
      "buttonRadius": 4,
      "shadow": "0 8px 20px rgba(0, 0, 0, 0.5)"
    }
  }
}
```

---

## 6. Upstream Ktheme Contribution Standard

All theme files created or updated in the Linkpoint ecosystem are app-neutral **Ktheme** JSON files:

- Placed in `docs/*.json` and `ktheme-pr/themes/community/` (or `themes/examples/`).
- Validated via `update_json_themes.py` against contrast guardrails (WCAG AA compliant).
- Ready to be contributed directly upstream to `github.com/Kaleaon/Ktheme`.

---

## Appendix A — Apple form notes (iOS / iPadOS / macOS)

Added 2026-11-25 by the Linkpoint-Apple continual loop. Pack-level
guidance for the Apple shell; it constrains _form_ (where chrome sits,
what the OS owns, how input works), never colour or tokens — Ktheme
palettes stay platform-neutral, and the Ktheme → SwiftUI exporter
(`toSwiftUI`) is the token path into the Apple shell. Nothing here has
been verified against a running Apple build: the Apple stack pick is
still Joe's open decision, and all Apple-side behaviour is
UNVERIFIED-ON-APPLE until it runs on real Apple tooling.

Canonical screen inventory: 22 screens — see `screen-inventory.md`.
Resident-facing v1 set is 20; Offline Grid and Grid Console are
tooling screens (macOS-first diagnostics surfaces).

### A.1 iOS safe areas vs the cockpit rule

- The cockpit rule (§7 of the new-version design: ≥ 85% of the mobile
  3D viewport unobstructed) is measured against the **safe-area inset**
  viewport, not the physical screen. On iPhone the notch / Dynamic
  Island (top), Home indicator (bottom), and the side insets in
  landscape all eat into the viewport before the 85% is computed.
- The world view, thumbstick, thumb-zone dock, and HUD hit targets
  must live inside `safeAreaInsets` on every device: the dock sits
  above the Home indicator, never under it, and the top telemetry
  strip clears the Dynamic Island. The mockup's fake OS status bar is
  presentation only and is never imported by a real client.
- In landscape, the Dynamic Island / sensor housing intrudes from one
  side: the cockpit's horizontal thumb zones mirror to the clear side,
  and no primary control is placed in the housing's shadow.
- HUD attachments (Pass-2, scripted HUDs in slots 31–38) are
  hit-tested inside the safe area; a HUD element that would fall under
  the Home indicator or Dynamic Island is clamped into the safe area
  rather than clipped.

### A.2 iOS navigation idioms vs the layout packs

- **Tabs pack** maps to the native iOS tab bar: bottom tabs, five or
  fewer primary destinations, badge counts carried by the pack's live
  unread badges. The design-system header stays (pack identity), but
  the tab bar itself follows the OS: it is the system tab bar, not a
  redrawn one.
- **Large titles are a per-pack choice, not a default.** The
  design-system headers (stack / sweep / pivot / rule / editorial
  looks in `Header.jsx`) keep their identity on Apple; where a pack's
  header is a large display title (Press editorial, Metro pivot),
  iOS large-title behaviour (collapsing on scroll) is the native
  analogue and may be used. Do not force large titles onto packs
  whose headers are telemetry strips (Terminal, LCARS).
- **Rail pack** on iPhone is a bottom tab bar or a compact rail in
  landscape only; the full left rail is an iPad/macOS form (see A.3).
- **LCARS** keeps its full-bleed console frame and
  elbow geometry on iOS; the frame's outer edge is inset by the safe
  area rather than drawn under the notch. The 44px minimum touch
  target in the rail sub-segments already satisfies iOS guidance.
- **Metro** uses the pivot-header peeking pattern natively:
  horizontal paging between tile groups matches iOS page-control
  conventions; keep the lowercase pivot headers.
- System navigation (back chevron, swipe-to-go-back, navigation
  stacks) is owned by the OS on iOS: the design's in-app back controls
  yield to the system back gesture where both would exist.

### A.3 iPad multitasking, sidebar, and split view

- **Rail pack is the iPad home form.** On iPad the left rail becomes
  a sidebar (iPadOS sidebar idiom): collapsible, with the same
  destinations as the iPhone tab bar, and the content area beside it.
  The sidebar is the pack's rail, restyled by the OS chrome — the
  destinations and badges do not change.
- **Tabs pack on iPad** uses the sidebar instead of the bottom tab bar
  in regular width; in compact width (Slide Over, narrow Split View)
  it falls back to the iPhone tab-bar form. The pack must therefore
  define both forms; the state tree is identical.
- **Multitasking sizes are layout breakpoints, not new packs.** Slide
  Over (≈ 320–400pt), 1/3, 1/2, and 2/3 Split View widths each map
  onto the existing compact/regular width classes; the 9-variation geometry
  adapts by width class, and no screen is ever laid out assuming
  full-screen width on iPad.
- **Floaters Desktop on iPad** is Stage Manager-shaped: floater
  windows are resizable windows in the Stage Manager model, not
  free-floating desktop windows. The menu bar and taskbar/dock of the
  desktop pack become the iPad status area and app switcher — the
  pack's own menu bar is not drawn on iPad.
- **Pointer/trackpad on iPad** (see A.5): hover states exist on
  iPadOS with a trackpad or mouse; touch targets stay 44pt minimum
  regardless.

### A.4 macOS window chrome vs Floaters Desktop

- **Floaters Desktop is the macOS pack.** Its N draggable/resizable
  floater windows map directly onto macOS windows; its menu bar maps
  onto the system menu bar (the app's menus live there, not in a
  drawn bar), and its taskbar/dock maps onto the Dock (badges and
  progress live there).
- **Traffic lights are OS chrome, never redrawn.** Close / minimize /
  zoom buttons are the system controls in the title bar; no pack
  re-skins them, and no pack draws its own window controls. The title
  bar itself may carry the pack's title-bar grammar (Terminal bar,
  glass, LCARS elbow, flat — per `adaptation.desktopAdaptation`)
  _below_ the traffic-light row, in a unified toolbar, but the
  traffic lights stay system-drawn and system-placed.
- **Toolbar, not header.** On macOS the in-app header becomes a
  toolbar (with toolbar items, search field, and sidebar toggle where
  the pack has one). The design-system header looks survive as
  toolbar styling, not as a second header row beneath the toolbar.
- **Sidebar is the macOS navigation home.** Rail pack and Tabs pack
  both resolve to a sidebar on macOS (source-list style, collapsible,
  with sections); the bottom tab bar does not exist on macOS.
- **Window sizing:** floater windows remember size/position per
  screen (the pack's floater state); the main window restores its
  last frame. Minimum window size is set so the cockpit's 85%
  viewport rule still holds at the smallest allowed frame.
- **Full-screen and Spaces:** the world view supports native
  full-screen; entering full-screen hides the toolbar and sidebar per
  the OS convention, and the 1-tap Zen 3D mode is the in-app analogue
  on iPhone, not a separate macOS mode.

### A.5 Pointer and keyboard-first interaction (macOS, iPad trackpad)

- **Touch targets are a floor, not a ceiling.** The 48dp / 44pt
  minimums stay as minimums on Apple, but macOS is pointer-first:
  hover states, tooltips, right-click contextual menus, and
  double-click actions are first-class on macOS and iPad-with-trackpad.
  Every long-press action in the design (e.g. LCARS dock-button edit
  mode) needs a pointer equivalent on macOS (right-click or
  double-click); no action may be reachable _only_ by long-press on a
  pointer platform.
- **Keyboard:** macOS navigation is keyboard-navigable throughout
  (Tab order follows the visual order; arrow keys move in lists and
  the radar; Return activates; Escape dismisses floaters and dialogs).
  Chat/IM text entry, search, and the teleport bar are keyboard-first
  surfaces. Keyboard shortcuts follow macOS conventions (⌘W closes a
  floater, ⌘, opens Settings, ⌘F focuses search).
- **Scroll and zoom:** trackpad two-finger scroll is the scroll
  gesture; pinch zooms the map and the world camera where the design
  allows it. Scrollbars are the system overlay scrollbars.
- **Drag and drop:** inventory drag-and-drop (the design's inventory
  interactions) maps onto native drag-and-drop on macOS; floaters are
  dragged by their title bars.

### A.6 visionOS — noted now so v1 does not foreclose it

Post-v1 scope (decision paper: no Kotlin/Native visionOS target exists,
so visionOS needs its own Swift path). The design note belongs here now:

- **Panels, not full-screen.** The 2D cockpit and the screen set map
  onto visionOS windows (panels): the world view is a window, floaters
  are windows, and the layout packs are window arrangements. Nothing
  in v1 may assume the world view owns the whole display.
- **Volumes are the XR step.** A fully immersive world view is a
  visionOS volume, entered from the windowed world view; the
  Pass-2 HUD/cockpit model maps onto XR panels in the volume.
- **Input is gaze + pinch.** Touch targets become gaze targets with
  the same 44pt-equivalent minimum angular size; hover is gaze hover.
  Long-press has no visionOS analogue — every long-press action needs
  the pointer-equivalent rule from A.5 applied to gaze+pinch as well.
- **No v1 screen may hardcode a 2D-only layout** that cannot be
  hosted in a window: window chrome, safe areas, and the pack geometry
  all carry over.

### A.7 System dialogs and HIG naming vs the design dictionary

- The design dictionary's state contract (screen → session-state
  mapping) is unchanged on Apple. What changes is _presentation_:
  where the design specifies a system dialog (permissions, teleport
  lures, pay, group notices), the Apple shell uses the OS dialog for
  that kind, with the design's copy inside it:
  - **Permissions** (camera, microphone, notifications, local
    network for the Offline Grid): the OS permission prompt, shown
    once, with the design's rationale copy in the usage description.
    The in-app permission screen explains; it never re-prompts.
  - **Teleport lures, inventory offers, group invites/notices,
    friend requests:** the design's SystemDialog content presented as
    a native alert / sheet on iOS and a native alert / popover on
    macOS — same buttons, same copy, OS chrome.
  - **Pay (L$):** presented as a native confirmation sheet; the
    payment itself never goes through Apple in-app purchase (L$ is a
    Second Life currency, not an app digital good) — the sheet is
    confirmation only, and the design must not imply an App Store
    transaction.
  - **Destructive actions** (mute, block, leave group, delete):
    native destructive-style buttons, with the design's confirmation
    copy.
- **Sheets vs alerts:** on iOS, multi-field or multi-action dialogs
  are sheets; single-decision confirmations are alerts. On macOS the
  same content is a sheet attached to its window or a modal alert.
  The design's SystemDialog component is the single source for the
  content in both cases.
- **Toasts** stay in-app (the design's Toast component); they are
  never re-expressed as system notifications except where the user
  has explicitly enabled background notifications (IM, group notices,
  teleport lures while backgrounded).

---

## Appendix B — Per-screen Apple-form notes (screens 1–22)

Added 2026-11-25 by the Linkpoint-Apple continual loop, Sessions 9–16.
Applies Appendix A's pack-level rules to individual screens, grounded
in the React port (`docs/react/src/screens/` — the live authority per
`screen-inventory.md`). Same status as Appendix A: form only, never
colour or tokens; UNVERIFIED-ON-APPLE throughout. Order follows the
work queue: cockpit/world first, then Chat (IM mode), then Login,
then the navigation + presence surfaces (Friends, Radar, Map),
then the identity + social surfaces (Inventory, Profile, Groups),
then the system surfaces + avatar dressing (Notices, Teleport,
Outfits), then the world-object + land + money surfaces (Objects,
Parcel, Transactions), then the moderation + app-settings + cache
surfaces (Mute List, Settings, Cache), then the tooling
surfaces (Diagnostics, Offline Grid, Grid Console), then Search.
Appendix B is complete: all 22 screens have Apple-form notes.

### B.1 3D View (`World3D.jsx`, 1791 lines) — the cockpit

- **The cockpit rule is measured on the safe-area viewport (A.1).**
  The world view is full-bleed inside the safe area; the mockup's
  fake OS status bar is never imported. Every overlay below is
  positioned against `safeAreaInsets`, not the physical screen.
- **Virtual joystick** (`VirtualJoystick`, absolute `left: 14px`,
  `bottom: 72px`, 112×112 in the port): on iOS its bottom edge is
  `safeAreaInsets.bottom + 16pt` minimum — the port's 72px clears a
  Home indicator only by accident of the mockup canvas. In landscape
  the Dynamic Island / sensor housing intrudes from one side: the
  joystick mirrors to the clear side and no primary control sits in
  the housing's shadow (A.1).
- **HUD panels** (`HUDS` in `theme/constants.js:477` — AO, Combat
  Meter, Bento Hands, Dance HUD, Vehicle Control) carry absolute
  mockup-canvas positions (e.g. meter `x: 12, y: 96` top-left;
  vehicle `x: 176, y: 214` bottom-right). On Apple those become
  fractions of the safe-area viewport: top HUDs clear the Dynamic
  Island, bottom HUDs clear the Home indicator, and the A.1 clamp
  applies — a HUD that would fall under an inset is clamped into
  the safe area, never clipped. HUD positions are stored as
  safe-area fractions, not device pixels, so they survive rotation
  and multitasking resizes.
- **HUD hit-testing before camera drag** (design §5/§6) is preserved
  exactly on Apple: a touch/pointer-down on a HUD panel hits the
  HUD first and never also starts a camera orbit. On macOS, pointer
  hover over a HUD shows its tooltip; right-click on a HUD opens
  its contextual menu (A.5). HUD drag (`hudDrag`, by title bar in
  the port) stays title-bar drag on all Apple forms, clamped to
  the safe area while dragging.
- **Telemetry strip and camera/GFX pill:** the port places telemetry
  at `top: 12px` and the CAM/GFX sub-view pill at `bottom: 196px`.
  On iOS the strip clears the Dynamic Island (inset, not overlaid);
  the pill clears the Home indicator plus the thumb-zone dock
  height. On macOS both are pointer-hover surfaces with tooltips.
- **Zen 3D mode** (1-tap, design §7): on iPhone it hides the tab
  bar and dock; on macOS it is native full-screen (toolbar and
  sidebar hidden per A.4), not a separate mode. Escape exits Zen
  on macOS.
- **macOS pointer-first:** camera orbit is pointer drag, scroll
  wheel zooms the camera, and the movement pad's keys
  (`World3D.jsx:1156`, CAM/GFX + move keys) get keyboard
  equivalents — arrow keys / WASD move, matching the design's
  keyboard-first rule (A.5). No action is reachable only by
  long-press on macOS.
- **iPad:** in Split View / Slide Over the cockpit rule is measured
  against the actual window width; in compact width the joystick
  and dock stack vertically and the telemetry strip collapses to
  its compact form. The world view never assumes full-screen width
  on iPad (A.3).
- **visionOS:** the world view is a window (A.6); the immersive
  volume is entered from this windowed view, and the Pass-2 HUD /
  cockpit model maps onto XR panels in the volume. Nothing in the
  3D View layout may assume it owns the whole display.

### B.2 Chat (`Chat.jsx`, 1113 lines) — Local / IM / Group tabs

- **IM is a mode, not a screen** (`screen-inventory.md`): the Chat
  screen's tab state (`state.tabs.Chat` — LOCAL / IM / GROUP) is
  the whole of IM. No separate IM screen is invented on Apple.
- **Tabs are a segmented control, not a tab bar.** The LOCAL / IM /
  GROUP switch is a native segmented control at the top of the
  screen on every Apple form — the app tab bar (A.2) is a different
  level of navigation and the Chat tabs never become tab-bar items.
  Unread badges ride on the segmented tabs and on the app tab bar
  (A.2).
- **IM threads** (`IM_THREADS`, keyed by `IM_CHIPS`): on iPhone the
  thread list pushes to a conversation (system back gesture owns
  the return, A.2); on iPad and macOS the screen is a split view —
  thread list in the sidebar/source list, conversation beside it —
  using the port's existing `SplitDetail` pattern. The state tree
  is identical in both forms (A.3).
- **Composer** (`Chat.jsx:1077`): **the text box is ALWAYS above
  the keyboard** (Joe's rule, 2026-12-03) — on every platform with
  an on-screen keyboard and for every text-entry surface, not just
  this composer: chat/IM entry, search fields, the SLURL bar,
  login and rename fields. When the keyboard opens, the field
  being edited and its send/commit controls stay fully visible
  above the keyboard at all times; the layout reflows around the
  keyboard (keyboard-inset / visual-viewport tracking), it never
  lets the keyboard cover the field — a user must always be able
  to see what they are typing. On iOS the composer sits above the
  keyboard with keyboard avoidance and the send control keeps a
  44pt hit area (the port's 19px send icon is the glyph, not the
  target). On-screen-keyboard Return inserts a newline; sending is
  by the send button. On macOS the composer is keyboard-first
  (A.5): Return sends, Shift+Return inserts a newline, and ⌘F
  focuses search from the chat screen. Status (2026-12-03): the
  React port does not yet implement keyboard avoidance (no
  visual-viewport/inset handling anywhere in `docs/react/src`),
  and the vanilla mockup has no keyboard-open state — both are
  queued in the design-check log; the rule above is the contract
  they must land against.
- **Group roster panel** (`rosterOpen`, `GROUP_PARTICIPANTS`): on
  iPhone it is a sheet; on iPad/macOS a side panel next to the
  conversation. Group moderation actions in the port
  (`GROUP_MODERATION_ACTION`) are destructive-style native
  buttons with the design's confirmation copy (A.7).
- **Backgrounded IM / group notices / teleport lures** become
  system notifications only where the user has explicitly enabled
  them; otherwise they stay in-app toasts (A.7).

### B.3 Login (`Login.jsx`, 633 lines)

- **Two modes, one screen:** grid login (grid picker + first/last
  name + password) and saved-account select
  (`storedAccounts`, `selectAccountProfile`, `removeAccountProfile`).
  On iOS the saved-account list is a picker; on macOS a source-list
  style list in the login window's sidebar area.
- **Credential storage is the OS store.** The Android design's
  Keystore AES-GCM `SecretStore` pattern (design §5) maps onto the
  Apple Keychain on iOS/macOS, with Face ID / Touch ID unlocking
  the stored hash where the device offers it. The login screen
  never handles raw credentials beyond the Keychain handoff, and
  the "save account profile" toggle (`saveAccountProfile`) is the
  explicit consent for storing the hash — per TPV policy (design
  §1.6), no credential handling through third-party proxies.
- **Password field:** iOS password autofill / Keychain is the
  entry path where the user has a saved credential; the field
  itself keeps the design's show/hide behaviour. The design's
  password rules (none stated beyond the field) are unchanged.
- **MFA challenge is a dialog, not a field on this screen.** The
  port's `Login.jsx` contains no MFA field; the design (§8 v1)
  requires an MFA challenge step. On Apple it is presented as a
  native sheet (iOS) / sheet attached to the login window (macOS)
  with the design's copy, per A.7 — the login screen itself never
  embeds the challenge code field. This is a known gap between the
  port and the design doc, recorded here rather than silently
  filled.
- **Add-custom-grid form** (name + host fields, `openAddGrid` /
  `saveCustomGrid`): multi-field, so it is a sheet on iOS and a
  popover on macOS (A.7), with the same fields and copy. The
  local-network permission prompt for the Offline Grid
  (`127.0.0.1:9000`) is the one-time OS prompt with the design's
  rationale copy (A.7).
- **macOS form:** the login window is a centered, fixed-size
  window — not full-screen. Tab order follows the visual order
  (grid → name → password → login), Return submits, Escape
  dismisses the add-grid sheet. The traffic lights stay
  system-drawn (A.4).
- **iPad form:** regular width shows the login as a centered card
  with the saved-account picker beside the form; compact width
  (Slide Over / narrow Split View) is the full-bleed iPhone form.
  No layout assumes full-screen width (A.3).

### B.4 Friends (`Friends.jsx`, 634 lines) — the contact directory

- **The list is a native list, not cards in a scroll view.** The
  port renders friend cards in a column (`friends-results-list`);
  on Apple this is a native list (`List` / `UITableView`) with
  one row per friend: avatar glyph + presence dot, name, status
  line, location line when online ("Seen X ago in Y" when
  offline). Rows keep a 44pt minimum height; the port's 36px
  avatar is the glyph, not the target. VoiceOver reads presence
  ("online, in Da Boom") as part of the row, and Dynamic Type
  grows the status/location lines rather than truncating them.
- **The subview is a filter, not navigation.** `curSub` is ALL
  (the port's only subview; the ONLINE filter is the same list
  filtered, `displayFriends`) — on Apple this is a segmented
  control (ALL / ONLINE) under the header or a toolbar filter
  menu, never a separate screen. The header's "N online · M total
  contacts" count stays as the list header, not a banner.
- **Rights toggles stay inline, with real targets.** The ONLINE /
  MAP / EDIT permission badges (`toggleRight`, one per friend)
  are the SL friend-rights matrix (see-online, see-on-map,
  modify-objects) — they stay on the row on all Apple forms,
  because they are the screen's core action, but each becomes a
  44pt hit area (the port's 10px-labelled chips are glyphs, not
  targets). On macOS hover shows a tooltip with the design's
  explanation of each right (A.5); on iOS the toggle's state is
  announced by VoiceOver. A rights change is a protocol action
  (`GrantUserRights`); the row shows the pending state until the
  grid confirms it — the port's optimistic toggle is not carried
  over silently.
- **Row actions are a disclosure, not a crowded button row.** The
  port's action row (IM / OFFER TELEPORT / PROFILE / PAY L$...)
  becomes, on iPhone, a tap on the row pushing a friend-detail
  view carrying the same four actions (IM and OFFER TELEPORT
  only when the friend is online, as in the port); on iPad and
  macOS the screen is a split view — friends list in the
  sidebar/source list, the selected friend's detail beside it —
  using the port's existing `SplitDetail` pattern (A.3). Swipe
  actions on the row offer IM and OFFER TELEPORT as the two
  quick actions; nothing is swipe-only.
- **IM goes to Chat, as in the port** (`startIM` sets the Chat
  tab to IM and the chip to the friend's name): on iPhone the
  Chat screen pushes over Friends; on iPad/macOS it opens in
  the detail pane beside the list (B.2). PROFILE pushes the
  Profile screen the same way.
- **PAY L$ is a dialog, not a row action.** The port's PAY
  RESIDENT dialog (L$ 50 / L$ 100 / CANCEL) becomes a native
  alert/sheet with the design's copy and the current L$ balance
  shown before confirming (A.7); on macOS it is a sheet attached
  to the window. The amount buttons are destructive-style only
  where the design says so — the payment itself is confirmed,
  never fired from a bare row tap.
- **Friend request banner** (ACCEPT / DECLINE, dismissible):
  on iPhone it stays an inline banner at the top of the list;
  on macOS it is a banner in the list area, not a modal — the
  request is not blocking. Decline is a plain button, not
  destructive; accepting adds the friend to the list in place.
- **ADD FRIEND** opens Search with the FRIENDS tab selected, as
  in the port: a push on iPhone, a detail-pane switch on
  iPad/macOS (A.3). The search field itself is the native
  searchable field (`.searchable` / `UISearchController`) with
  the port's "Filter friends by name..." placeholder and clear
  button; the empty state keeps the port's copy ("No friends
  found matching your criteria.").

### B.5 Radar (`Radar.jsx`, 517 lines) — the sensor scope

- **The scope is a custom view; the list is the accessible
  form.** The port's scope is a fixed 172px-high panel with
  range rings (WHISPER 10m / CHAT 20m / SHOUT 100m, sqrt scale
  `rPix`) and blips positioned by bearing and distance. On
  Apple the rings and blips are drawn in a vector custom view
  that scales with its container — never a fixed-pixel panel —
  and the sorted list below it is the VoiceOver form: every row
  announces name, compass bearing, distance band, and
  elevation. The scope itself is hidden from VoiceOver (its
  information is fully duplicated by the list).
- **Blips are glyphs, not targets.** Port blips are 9–13px; on
  iOS a blip tap needs a 44pt hit area, so the hit region is
  expanded around the drawn blip and the row is the reliable
  target. Tapping a blip or its row opens the same expanded
  action row (avatar: PROFILE / IM / TRACK / TELEPORT TO /
  OFFER TELEPORT; object: INSPECT / TOUCH / DERENDER / TRACK),
  exactly as in the port.
- **Long-press is never the only path to moderation.** The port
  opens the moderator menu (`MUTE / DERENDER / FREEZE / EJECT /
BAN / REPORT` for avatars; `RETURN / MUTE OWNER / BLOCK /
REPORT` for objects) only from a long press
  (`radarHold`/`radarRelease`, labelled "MODERATOR — LONG
  PRESS"). On Apple the same menu is reachable three ways: the
  iOS/macOS context menu (long-press on iOS, right-click or
  Control-click on macOS, A.5), a disclosure control on the
  expanded row, and — on macOS — the row's hover menu. The
  long-press gesture stays as a shortcut on iOS; it is never
  the sole route, and no moderation action is reachable only
  by it. Moderation actions keep the port's destructive styling
  and the design's confirmation copy (A.7) — EJECT and BAN
  confirm before firing.
- **Mode switch is a segmented control.** The AVATAR / OBJ mode
  (`state.rMode`) is a native segmented control above the scope
  (A.2), with the port's header count ("N avatars · M in chat
  range" / "N objects") beside it. The scope's legend (ring
  labels, nearest-distance readout) stays as a caption under
  the scope, inside the safe area.
- **Reduced motion is already in the port — carry it over.**
  `Radar.jsx` disables the centre ping animation under
  `usePrefersReducedMotion`; on Apple that maps to
  `UIAccessibility.isReduceMotion` (and `NSWorkspace`
  accessibility on macOS) — the ping is off, blips do not
  animate in, and the scope updates without motion. No other
  animation is added to the scope.
- **Elevation badges stay, with explanation.** `ElevationBadge`
  (`zDelta`) renders above a blip when the target is above or
  below the avatar, and on the row; on macOS hover over a badge
  shows the exact height difference as a tooltip (A.5). The
  badge is a glyph: the row's distance pill (e.g. "24m") is the
  text form.
- **iPad / macOS form:** in regular width the scope and the list
  sit side by side — scope in the leading pane, sorted list
  beside it — instead of the port's stacked layout; in compact
  width (Slide Over / narrow Split View) the port's stacked
  form returns (A.3). On macOS the scope supports scroll-wheel
  zoom of the range rings and keyboard navigation of the list
  (arrow keys move selection, Return opens the action row).
- **visionOS:** the scope is a window (A.6); the list beside it
  is the same list. A 3D sensor volume is out of v1 scope and
  is not foreclosed — the scope's ring data (distance, bearing,
  elevation) is already the volume's input.

### B.6 Map (`Map.jsx`, 663 lines) — regions, tiles, teleport

- **Tiles are a network fetch with a designed fallback.** The
  port loads the live SL map tile
  (`secondlife-maps-cdn.akamaized.net/map-1-1000-1000-objects.jpg`)
  and falls back to a themed vector grid when the tile fails
  (`tileOk`). On Apple the tile fetch is a normal HTTPS fetch
  (no App Transport Security exception needed); the fallback
  grid is the offline state, shown with the port's caption
  ("tile CDN unreachable — themed vector grid fallback"), never
  a blank map. Tile requests are cancellable when the region
  changes; no tile is cached beyond the session without the
  design's cache policy.
- **Pan and zoom are native gestures, with the port's values
  kept.** The port's zoom is 0.5x–3.0x in 0.25x steps with
  drag pan (`handleZoomIn/Out`, `handleMouseDown/TouchStart`).
  On iOS that is pinch-to-zoom and one-finger pan on the map
  view, with the stepped zoom levels as the design's snap
  points; on macOS it is scroll-wheel zoom and drag pan, plus
  keyboard zoom (+/−) and arrow-key pan (A.5). The floating
  zoom controls (+ / − / recenter) keep their 44pt size — the
  port already sizes them 44px — and sit inside the safe area
  (A.1), top-trailing on iOS, top-trailing in the window on
  macOS.
- **Search floats over the map, inside the safe area.** The
  port's floating search field (top-left, suggestions dropdown
  below it) becomes, on iOS, a search field pinned to the top
  of the map inside `safeAreaInsets` (clearing the Dynamic
  Island, A.1) with suggestions in a native list/popover
  beneath it; on macOS the search lives in the window toolbar
  with suggestions in a popover (A.4). The search behaviour is
  unchanged: region-name match, and the coordinate parser for
  `<x, y, z>` / `x,y,z` / `x/y/z` forms with "Jump to
  coordinates ..." as the first suggestion, defaulting z to 20
  when omitted. Return picks the first suggestion, as in the
  port.
- **MINI is a compact overlay, not a second map.** The `MINI`
  subview (region grid hidden, readout card showing REGION /
  POSITION / HEADING / DRAW) stays a compact overlay card over
  the map, inset from the safe area, with the port's caption
  ("minimap · north up · draw 128m"). On Apple the MINI form is
  also the map's picture-in-picture form inside the 3D View —
  that placement is a design decision for a later session, not
  settled here; nothing in the Map notes assumes it.
- **TELEPORT is a footer action with a confirmation dialog.**
  The port's footer (TELEPORT primary + landmark bookmark)
  sits above the Home indicator on iPhone
  (`safeAreaInsets.bottom + 16pt`, A.1) and in the window's
  bottom bar on macOS. Tapping TELEPORT opens the design's
  teleport confirmation dialog for the selected region /
  coordinates (A.7) — the teleport itself is never fired from
  a bare footer tap — and the bookmark star saves the landmark
  with the port's confirmation. The attribution caption ("live
  SL map tile · zoom 1.00x") stays as small text at the map's
  bottom edge, inside the safe area.
- **iPad / macOS form:** in regular width a region list sits
  beside the map (the port's `REGIONS` grid becomes a source
  list; selecting a region pans the map to its offset, as in
  the port); in compact width the port's full-bleed map
  returns (A.3). On macOS the map window supports the standard
  window sizes and the region list is collapsible.
- **visionOS:** the map is a window (A.6). A 3D region volume
  is out of v1 scope; the map's data (region offsets, tile
  URLs, coordinates) is already the volume's input, so nothing
  here forecloses it.

### B.7 Inventory (`Inventory.jsx`, 668 lines) — the folder tree

- **The tree is a native outline, not a web list.** The port's
  folder tree (folders with chevron open/closed state, items
  indented by `depth`, 1,284 items across 42 folders per the
  loading state) becomes a native outline list on iOS/iPadOS
  (`List` with `DisclosureGroup`, or `OutlineGroup`) and a
  source-list outline on macOS — the port's collapse state
  (`invOpen[name]`) maps to the native expanded-state binding,
  so expand/collapse survives rotation and window resize
  without re-fetching. The port's depth-indented rows keep
  their indentation; folder rows show the item count in the
  trailing caption, as the port's `> 640 / 1 284 items` loading
  copy already implies. Rows are 44pt minimum; the tree
  scrolls vertically only, inside the safe area (A.1).
- **Filter is a native search field with a live result count.**
  The port's `SearchCombobox` ("filter inventory…", clear-X
  button, `resultCount` announced) becomes `searchable` with
  the result count as the search field's prompt or as a small
  caption under it ("N of 1,284 match"), announced to
  VoiceOver on change — the port already exposes the count
  for assistive tech, and the native form keeps that. The
  filter is name-substring, case-insensitive, as in the port;
  filtering never collapses folders the user had open — the
  port's rule (a query filters the already-visible node set)
  is kept, and clearing the query restores the tree exactly.
  The empty state is the port's own copy: "NO MATCHES — Try a
  shorter filter or a different folder", with CLEAR FILTER as
  the action (A.7).
- **Sub-views ALL / RECENT / WORN are a segmented control.**
  The port's `subView` tabs (`constants.js:354`) map to a
  native segmented control under the search field. RECENT and
  WORN flatten the tree (the port re-renders matching nodes
  at depth 0 with a dot chevron) — on Apple that is a plain
  list, not an outline, with the same flattening. RECENT is
  tag-filtered by the port's `tags` field, not by recency
  timestamp: the design notes that as a port behaviour, and
  the native form keeps it until the design repo gives RECENT
  a real recency rule.
- **Recents strip is a horizontal thumbnail row.** The port's
  `INVENTORY_RECENTS` strip (62px tiles with truncated
  captions, horizontally scrolling) becomes a native
  horizontal scroll row of 62pt thumbnails above the tree —
  the same size, the same truncation — with the thumbnail
  fetched from the asset pipeline (cached texture; the
  port's striped placeholder is the offline state, not the
  loaded state). Tapping a recent opens the item, as in the
  port; the strip never overlaps the tree's first row.
- **Long-press is never the only path to item actions.** The
  port arms item actions on a 450ms long-press
  (`handlePointerDown`/`invLongPressItem`) and a tap opens
  the item. On Apple, the 450ms long-press maps to a native
  context menu (long-press on iOS, right-click / Control-click
  on macOS, A.5) — and the same actions are reachable from a
  row disclosure / detail view and from the selection-mode
  batch bar, so no action is long-press-only (the B.5 Radar
  rule, applied here). The context menu carries the port's
  item actions (Wear, Rename, Delete, Move, Properties, Give
  — the actions the batch bar and `invLongPressItem` imply);
  destructive actions confirm with a native dialog (A.7).
- **Selection mode is native multi-select with a batch bar.**
  The port's 44pt check-square toggle enters select mode;
  tapping rows toggles selection; the batch bar shows
  "N SELECTED" with WEAR / MOVE TO… / DELETE. On Apple that
  is the native multi-select pattern (`EditMode.active` on
  iOS, Command-click / Shift-click ranges on macOS) with the
  same batch bar docked above the Home indicator / window
  bottom bar (A.1, A.4). MOVE TO… opens a native folder
  picker (the port's move modal listing `INVENTORY_FOLDERS`
  minus "Inventory"); DELETE confirms before acting and
  reports the count. The port's grid-view toggle (the
  `layout-grid` 44pt button, which has no handler in the port)
  is recorded as an open design decision — grid view is not
  spec'd here; the button does not ship until it is.
- **iPad / macOS form:** in regular width the folder tree is
  the sidebar and the selected item's properties are a detail
  pane beside it (the port's item-open action becomes the
  detail selection); in compact width the port's single-column
  tree returns (A.3). On macOS the tree supports type-ahead
  (typing jumps to the next matching row) in addition to the
  filter field, and the batch bar is a toolbar, not a footer.
- **visionOS:** inventory is a window (A.6); the tree's
  depth indentation maps to the window's sidebar, and the
  recents strip becomes a horizontal row of volumetric
  thumbnails in a later pass — v1 keeps the flat strip.

### B.8 Profile (`Profile.jsx`, 192 lines) — the identity card

- **The header is a native profile header, not a web hero.**
  The port's 158px striped banner ("profile banner — drop
  2nd Life picture") with the 76px avatar overlapping it by
  36px becomes, on Apple, a native header: banner image at
  the top (the resident's 2nd Life picture when set, the
  striped placeholder while unset — the placeholder is the
  design's own stand-in, kept), avatar as a 76pt rounded
  image overlapping the banner's bottom edge by the same
  36pt, name in 17pt semibold with the `name · online ·
region` caption beneath. The overlap is preserved exactly
  because it is the design's signature; the banner respects
  the top safe area and never runs under the Dynamic Island
  (A.1). Avatar and banner are fetched through the asset
  pipeline with the port's placeholder as the loading state;
  a failed fetch keeps the placeholder and never shows a
  broken-image glyph.
- **IM / OFFER TP / More are 44pt native buttons.** The
  port's three-button row (IM primary, OFFER TP secondary,
  44pt More "…" button) keeps its order and its targets: IM
  starts an IM thread with the resident (the port's
  `startIm` — a mode inside Chat, B.2, not a new screen);
  OFFER TP sends a teleport offer and confirms with the
  port's notification ("Nyx Vaher — TELEPORT OFFER SENT" —
  a toast in the port, a native confirmation on Apple, A.7);
  More opens a native action sheet / context menu carrying
  the port's "MORE OPTIONS" actions (Add Friend, Mute, Block,
  Report, Pay — the actions the Friends B.4 notes and the
  design dictionary imply for a profile; the port's More
  button currently only notifies, so the sheet's contents
  are a design decision recorded here, not a port behaviour).
  On macOS the same three are toolbar buttons with tooltips;
  More is a menu, not a sheet.
- **Sub-views 2ND LIFE / PICKS are a segmented control.**
  The port's two sub-views (`constants.js:359`) map to a
  native segmented control under the button row. 2ND LIFE is
  the profile blocks (2ND LIFE bio, GROUPS list, REZZED
  date/age/payment-info line — the port's `PROFILE_BLOCKS`);
  PICKS is the three pick cards, each with a location
  (`<x, y, z>`) that taps through to the Map (B.6) and
  offers teleport — the port's pick bodies already carry
  coordinates, so the tap target is the whole card. Blocks
  are native grouped sections with the port's 11pt
  letter-spaced headings; body text is 12pt/1.65 as in the
  port. The REZZED line's "payment info on file" is display
  copy only — it never links to billing.
- **Own profile vs other resident is a mode, not a second
  screen.** The port renders one profile shape (the example
  resident Nyx Vaher). On Apple, viewing your own profile
  swaps the action row: IM / OFFER TP / More become EDIT
  PROFILE / SHARE — the edit form is the same blocks, edited
  in place with native text fields, and saving writes back
  through the profile caps (the port has no edit UI; the edit
  form is a design decision recorded here). The header,
  blocks, and sub-views are identical in both modes, so the
  screen never forks.
- **iPad / macOS form:** in regular width the profile is a
  centred column (max ~600pt) with the header full-width;
  in compact width the port's full-bleed column returns
  (A.3). On macOS the picks' coordinates are also keyboard-
  navigable and Return opens the Map. The profile window
  supports the standard window sizes; the banner scales,
  the avatar does not.
- **visionOS:** profile is a window (A.6). The banner/avatar
  overlap is kept; picks' locations are the input to a later
  spatial form, not v1.

### B.9 Groups (`Groups.jsx`, 436 lines) — membership + roles

- **The list is native rows with a live active-tag header.**
  The port's GROUPS sub-view is a scrolling column: an
  "ACTIVE GROUP TITLE TAG" header card (40pt shield icon,
  the active group's `title · name`, e.g. "Chief Surveyor ·
  Bay City Builders", or "None (No Tag Displayed)") above a
  CREATE GROUP (L$ 100) button and one card per group
  (name, charter, member count, own role + title, unread
  notice count, NOTICES ON/MUTED state). On Apple the header
  card is a native section header pinned at the top of the
  list, the group cards are native list rows with the shield
  as the leading icon, and the member count / role / title
  are the row's trailing captions — the same facts, in
  native order. The header updates the moment the active
  tag changes; it is never stale.
- **Per-group actions are row actions, not hidden buttons.**
  The port's per-group row carries GROUP CHAT, SET ACTIVE
  TAG (labelled "Activate group title tag"), and the
  NOTICES ON/MUTED toggle. On Apple these are the row's
  trailing actions: GROUP CHAT opens the group's chat in
  Chat (the port's `openGroupChat` — set tab GROUP, set chip
  to the group name, go to Chat, B.2); SET ACTIVE TAG sets
  the one active tag (the port enforces exactly one active
  tag across all groups) and announces the change; NOTICES
  toggles that group's notices with the state visible in the
  row. On iOS the actions live in a swipe-actions row and in
  the row's context menu; on macOS they are trailing buttons
  on hover plus a right-click menu (A.5). No group action is
  swipe-only or long-press-only.
- **Timed per-group chat snooze suppresses alerts without
  dropping history.** Each group chat exposes a Snooze menu
  defaulting to **15 minutes** alongside **30 minutes**,
  **1 hour**, **8 hours**, and **Until turned off** presets
  (or **Turn snooze off** while active). While snoozed,
  incoming group messages remain visible in the group's chat
  log, but unread counters, badges, and notification alerts
  are suppressed until the snooze timer expires or is
  cleared manually.
- **CREATE GROUP (L$ 100) is a native dialog with the fee
  shown.** The port's button only notifies ("Opened Create
  Group dialog") — the dialog itself is not in the port. On
  Apple it opens a native form (group name, charter, fee
  L$ 100 shown up front with the current balance, per the
  B.4 Friends PAY L$ rule) and creates the group only on
  confirmation; the fee is charged by the grid, never
  assumed paid. The 42-slot limit from the port's empty
  state ("You can hold up to 42 slots on this account") is
  shown in the dialog when the resident is at the limit, and
  creation is disabled there.
- **ROLES is a detail view, not a second tab's content.**
  The port's ROLES sub-view (selected group's roles, each
  with assigned count and power chips — "Group Chat",
  "Receive Notices", "All Abilities") becomes, on Apple, a
  pushed detail view from the group row (iPhone) / a split
  view beside the list (iPad + macOS, via the existing
  `SplitDetail` pattern, B.2), with a BACK TO GROUPS button
  in compact width. Role rows are read-only in v1 — the
  port has no role editing, and the admin floater
  (`GroupAdminFloater.jsx`) is a separate surface; editing
  powers is a design decision for a later session, not
  assumed here. Power chips are native tags with a checkmark;
  the assigned count is the row's trailing caption.
- **Gaps found in the port, recorded not filled:** there is
  no LEAVE GROUP action anywhere in `Groups.jsx` (the live
  port's `LiveScreens.jsx` `GroupsScreen` handles
  `group_left` events, so leaving is possible from the
  session layer, but the design screen offers no path to
  it); there is no group search UI despite the empty state's
  "SEARCH GROUPS" button — the empty state ("NO GROUPS — You
  are not in any groups", 0 of 42 slots) promises a search
  the screen does not contain. Both are open design
  decisions: the Apple form adds a LEAVE action (destructive,
  confirming dialog, A.7) and a search field in the group
  list, but neither is claimed as port behaviour.
- **iPad / macOS form:** in regular width the group list is
  the sidebar and the selected group's detail (charter,
  roles, notices) is the detail pane (A.3); in compact
  width the port's single-column list returns. On macOS the
  active-tag header is a toolbar item and group search is a
  toolbar search field.
- **visionOS:** groups is a window (A.6); the active-tag
  header is the window's title area in a later pass — v1
  keeps it as the list's first section.

### B.10 Notices (`Notices.jsx`, 548 lines) — the inbox for offers + system alerts

- **IM / SYSTEM are a native segmented control, not two screens.**
  The port's sub-views (`theme/constants.js:367` — IM · 01, SYSTEM · 02) become the native segmented control at the top of the list,
  same pattern as Friends ALL/ONLINE and Profile 2ND LIFE/PICKS
  (B.4, B.8). IM carries the incoming session offers — group
  notices, teleport offers, inventory offers — SYSTEM carries grid
  and region alerts (rolling restarts, region restart warnings,
  LindeX payment notices). The two kinds are never mixed in one
  list: an offer needs an action, an alert needs reading.
- **The header banner is a native summary row with MARK ALL READ.**
  The port's "Notifications Hub" banner (bell icon, "N unread
  incoming notices · M total alerts", MARK ALL READ button) becomes
  the list's first section header on Apple: unread count as the
  header's trailing caption, MARK ALL READ as a header action with
  a 44pt target. Marking all read clears the NEW badge on every
  notice and the app-icon badge count in the same pass; the count
  is session state, not local state — a notice read on another
  device does not reappear unread here.
- **Each notice is a native list row with its action as the row's
  primary button.** The port gives every notice a type icon
  (megaphone / zap / package), a NEW badge while unread, source +
  time, body text, an optional attachment card, and a row of
  actions ending in DISMISS. On Apple the row keeps exactly that
  order — title, source · time, body, attachment — and the
  type-specific action is the row's primary button: TELEPORT NOW
  for a landmark attachment (opens Map at the landmark's
  `<x, y, z>`, B.6), OPEN GROUP CHAT for a group notice (Chat,
  GROUP tab, chip set to the group name, B.2), ACCEPT TELEPORT
  for a teleport offer, ACCEPT ITEM for an inventory offer
  (the item lands in Inventory and the notice is dismissed).
  DISMISS is the secondary action, always present, never
  destructive — dismissing a notice never declines the
  underlying offer; declining is a separate, explicit action
  (see the gap below).
- **Teleport and inventory offers are time-bound; the row says so.**
  A teleport offer and an inventory offer expire on the grid
  whether or not the resident answers. The Apple row shows the
  offer's remaining life where the port shows only the received
  time, and an expired offer's primary button becomes disabled
  with "EXPIRED" in place of the action — the port's buttons stay
  live forever, which over-promises. Accepting a teleport offer
  teleports immediately (the port's `notify` + go-to-Map is a
  placeholder for the real teleport sequence); accepting an
  inventory item is the one action that dismisses its own notice,
  matching the port.
- **System alerts are read-only rows with severity as the accent.**
  The port's SYSTEM rows carry a left accent (info / warning
  amber / success green) and no actions. On Apple the severity is
  the row's leading icon colour and the accent strip, never colour
  alone — VoiceOver announces the severity ("warning: region
  restart scheduled"). A region-restart warning is the one system
  alert with a follow-on: tapping it offers SAVE BUILD / GO TO
  REGION as actions, since the port's body text ("Please save
  in-world builds") implies work the screen does not offer.
- **The empty state is the port's, kept verbatim.** When the IM
  list is empty the port shows "No incoming messages or group
  notices." (`theme/constants.js:654` adds the fuller form:
  "INBOX CLEAR — No unread group notices or offline IMs.
  Autoresponse stays on while you are away.", with a
  NOTIFICATION SETTINGS button.) On Apple the empty state is a
  native centred empty view with that copy and the settings
  button, which opens the notification preferences (the
  autoresponse itself is a session setting, not a local toggle).
- **Presence & multi-mode IM autoresponse (`BUSY_AUTO_RESPONSE`,
  dialog 20).** Online, Away, and Busy states synchronize with
  the simulator via `AgentControl.AWAY` (set for Away and Busy,
  cleared for Online) alongside posture animations. Automatic
  inactivity and optional background auto-away restore Online
  when the user returns, while manually selected Away or Busy
  states are never auto-cleared. Incoming 1:1 IMs evaluate
  multi-mode autoresponse in precedence order (**Muted > Busy >
  Away > Online > Non-Friend**) and reply using protocol
  `ImDialog.BUSY_AUTO_RESPONSE` (dialog 20) with a 10-minute
  per-sender cooldown, never replying to dialog-20 autoresponses,
  offline IMs, group IMs, object IMs, or self messages.
- **Gap found in the port, recorded not filled:** there is no
  DECLINE action for teleport or inventory offers — DISMISS is
  the only negative path, and dismissing an inventory offer in
  the port also accepts it (the ACCEPT ITEM handler dismisses
  the notice; there is no way to refuse the item from this
  screen). The Apple form adds an explicit DECLINE for both
  offer types (declining a teleport offer notifies the sender;
  declining an inventory offer returns the item), as a
  secondary action beside DISMISS. Also missing: no per-notice
  detail view and no bulk selection — both are open design
  decisions, not port behaviour.
- **iPad / macOS form:** in regular width the IM/SYSTEM segmented
  control sits in the toolbar and the notice list is the primary
  pane with the selected notice's full body + attachment in a
  detail pane (A.3); in compact width the port's single-column
  list returns. On macOS the actions are trailing buttons on
  hover plus a right-click menu (A.5); MARK ALL READ is a
  toolbar item. Notifications also surface outside the app via
  the system notification centre — the in-app list is the
  durable record, the banner is the alert.
- **visionOS:** notices is a window (A.6); an incoming teleport
  offer arrives as a system-level alert with ACCEPT / DECLINE
  inline, and the window holds the full list.

### B.11 Teleport (`Teleport.jsx`, 715 lines) — places, landmarks, history

- **The SLURL bar is the screen's header, and it is native text
  input.** The port's resolver bar ("Teleport & Places", current
  region "Da Boom <128, 128, 26>", TELEPORT HOME / SET HOME HERE,
  a SLURL text field with a clear button, KEYPAD COORDS, RESOLVE &
  TELEPORT) becomes, on Apple, a native search-style field pinned
  at the top of the list: the field accepts a SLURL
  (`secondlife://Region/x/y/z`), a bare region name, or a
  `<x, y, z>` vector (the Map screen's parser, B.6, is shared
  here, not duplicated). On iOS a SLURL pasted from another app
  resolves on paste; a SLURL tapped in Safari/Messages opens
  here via Universal Links, landing on this screen with the
  destination pre-filled. TELEPORT HOME and SET HOME HERE are
  44pt buttons beside the field; SET HOME HERE writes the home
  position to the grid (the port's notify is a placeholder) and
  confirms with the new home shown.
- **Coordinate entry is three native numeric fields, not one
  keypad.** The port's BlockKeypad (`openCoordKeypad`) takes a
  single vector value with presets 64 / 128 / 192 / 256 and a
  max of 512, then appends it to a half-built SLURL — a design
  quirk, not a spec. On Apple the keypad becomes a native
  numeric entry with three fields, X / Y / Z, with the real
  per-axis ranges (X and Y 0–255, Z 0–4096 — the region-local
  coordinate space), the same presets as quick chips, and the
  fields pre-filled from the current position. The KEYPAD
  COORDS button on iOS opens this as a sheet; on macOS it is
  an inline popover. An out-of-range value is clamped with
  the clamped value shown, never silently accepted.
- **Landmarks are native rows with a pin and three actions.**
  The port's LANDMARK sub-view lists landmarks (name, region +
  `<x, y, z>`, notes, maturity chip, "N in region" avatar count,
  pinned state) under category pills (ALL / Favorites / Build
  Sites / Social / Nature / Clubs) with TELEPORT / SHOW ON MAP /
  COPY SLURL per row and a pin toggle. On Apple the category
  pills are a horizontally scrolling chip row (a native
  segmented control does not fit six categories); the landmark
  rows are native list rows with the pin as the leading icon,
  the maturity chip and avatar count as trailing captions, and
  TELEPORT as the primary row action with SHOW ON MAP and COPY
  SLURL in the row's context menu (iOS) / hover buttons
  (macOS, A.5). COPY SLURL writes the `secondlife://` URL to
  the clipboard and confirms; SHOW ON MAP opens Map centred
  on the landmark (B.6). Pinned landmarks sort first, as in
  the port; pinning is a row action, never long-press-only.
- **Teleport is a confirmed action, not a tap.** The port's
  `triggerTeleport` notifies and goes to Map. On Apple tapping
  TELEPORT (landmark, history row, or SLURL resolve) opens the
  teleport confirmation — destination name, region, `<x, y, z>`,
  maturity, avatar count — and teleports on confirm, matching
  the Map screen's TELEPORT footer rule (B.6). The one
  exception is TELEPORT HOME, which teleports without a dialog
  (home is a known-safe destination); a failed teleport
  reports the grid's reason on this screen and leaves the
  resident where they are.
- **HISTORY is a native list with the current region pinned.**
  The port's HISTORY sub-view lists recent teleports (region,
  coords, timestamp, stay duration) with the current region
  first ("Current Region", accent) and a CLEAR HISTORY button.
  On Apple the current region is the list's first section
  header, not a row; each history row teleports on tap (with
  the same confirmation as above) and offers REMOVE in its
  context menu. CLEAR HISTORY is a destructive action — on
  Apple it confirms (A.7), where the port clears immediately
  with no confirm. History is session state kept on device;
  it is never synced to the grid.
- **The empty state is the port's, kept verbatim.** With no
  landmarks the port's empty state reads "NO LANDMARKS — You
  have not saved any landmarks yet. Star a place from the map
  to keep it here." (`theme/constants.js`) — on Apple this is
  the native empty view with a SHOW MAP button that opens Map
  (B.6), where starring a place creates the landmark. The
  history empty state ("Teleport history is empty.") is the
  same centred empty view, no action.
- **iPad / macOS form:** in regular width the landmark list is
  the sidebar and the selected landmark's detail (notes,
  maturity, avatar count, SLURL) is the detail pane (A.3);
  the SLURL bar is a toolbar item on macOS. In compact width
  the port's single-column list returns. On macOS the SLURL
  field supports Return-to-teleport and the coordinate fields
  support tab-between-fields.
- **visionOS:** teleport is a window (A.6); the landmark list
  is the window's content and the SLURL bar is its title-area
  search field in a later pass — v1 keeps it as the list's
  first section.

### B.12 Outfits (`Outfits.jsx`, 638 lines) — worn items + saved looks

- **WORN / SAVED are a native segmented control, not two screens.**
  The port's sub-views (`theme/constants.js:387` — WORN · 01,
  SAVED · 02) become the native segmented control at the top,
  same pattern as Notices IM/SYSTEM (B.10). WORN is the current
  avatar: BODY & SHAPE, CLOTHING & LAYERS, ATTACHMENTS & WORN
  HUDS. SAVED is the outfit library. The active outfit's name
  stays visible in both sub-views — the header card (below)
  does not disappear when switching to SAVED.
- **The active-outfit header is a native summary card, pinned.**
  The port's header (active outfit name, "Active Outfit · N
  worn items · 4 HUD attachments", ACTIVE badge, SAVE AS NEW /
  DETACH ALL / RESET SKELETON) becomes a section header pinned
  at the top of the list on Apple: outfit name + worn count as
  the header, the three actions as 44pt header buttons. The
  worn count is live — taking off an item decrements it in the
  same pass. SAVE AS NEW prompts for the outfit name in a
  native dialog and saves the current worn set; the port's
  notify-only save is a placeholder for that dialog.
- **Worn items are native sectioned rows, grouped by body part.**
  The port's three sections (BODY & SHAPE: Shape, Skin, Eyes,
  Hair, Physics; CLOTHING & LAYERS: Jacket, Shirt, Pants,
  Shoes, Underwear; ATTACHMENTS & WORN HUDS: Nose, R Wrist,
  Center 2 / Top Right / Bottom Left HUDs) become native
  list sections with the port's section titles as headers and
  the item's slot + meta ("Body geometry", "Bakes-on-Mesh
  layer", "Attachment point: Nose", "Screen HUD · 14
  animations") as the row's subtitle. Each row's leading icon
  is the port's item icon; HUD rows carry the HUD badge and
  are visually distinct from worn-body rows, because a HUD is
  a screen attachment, not a body part — the port mixes them
  in one section and the Apple form keeps the section but
  separates HUD rows with a divider and the badge.
- **TAKE OFF / DETACH is the row action; TOUCH is the HUD's
  primary action.** Every worn row offers TAKE OFF (DETACH for
  attachments and HUDs) as its trailing action, with a 44pt
  target — the port's per-row buttons, kept. HUD rows add a
  TOUCH button, which opens the HUD's panel in the 3D View
  (Pass-2 HUD, B.1) — the port's notify-only touch is a
  placeholder for that navigation. Taking off a body item
  (shape, skin, eyes) is a real avatar change: the row action
  confirms when the item is a body part the avatar cannot be
  without (shape, skin), and never when it is clothing or an
  attachment. Detaching a HUD never touches the avatar.
- **DETACH ALL and RESET SKELETON confirm; the port does not.**
  The port's DETACH ALL detaches every attachment and HUD
  immediately and RESET SKELETON resets the skeleton and mesh
  morphs immediately, both with only a notify. On Apple both
  are destructive actions under A.7: DETACH ALL confirms with
  the count of items to be detached, and RESET SKELETON
  confirms with what it resets (skeleton pose + mesh morphs,
  not the worn items — the reset does not undress the avatar).
  Neither action is reachable by an accidental tap: both sit
  in the pinned header, not in a swipe row.
- **SAVED outfits are native rows with WEAR (REPLACE) as the
  primary action.** The port's saved-outfit cards (name, item
  count, summary, last-updated, WEAR (REPLACE) / ADD TO LOOK /
  RENAME, ACTIVE state) become native list rows: name + summary
  as title/subtitle, item count + updated date as trailing
  captions, the active outfit marked with the ACTIVE badge and
  the accent border from the port. WEAR (REPLACE) swaps the
  whole worn set; ADD TO LOOK layers the outfit's items onto
  the current look without removing what is worn; RENAME opens
  a native rename dialog. WEAR (REPLACE) is the one action
  that destroys the current look — on Apple it confirms when
  the current worn set is not saved as an outfit, offering
  SAVE CURRENT FIRST as the dialog's secondary action; the
  port replaces with no warning.
- **Gaps found in the port, recorded not filled:** there is no
  DELETE action for a saved outfit — RENAME is the only
  management action, so an outfit can never be removed from
  this screen; the Apple form adds DELETE (destructive,
  confirming dialog, A.7; deleting the active outfit is
  disabled while it is worn). There is no CREATE path other
  than SAVE AS NEW from the current look, and no way to edit
  an outfit's contents except by wearing it, changing the
  look, and saving again — both are open design decisions,
  not port behaviour. The port's "4 HUD attachments" header
  count is hardcoded text; on Apple it is the live HUD count.
- **iPad / macOS form:** in regular width the worn list (or
  the saved-outfit list) is the sidebar and the selected item's
  detail — full meta, attachment point, HUD controls — is the
  detail pane (A.3); in compact width the port's single-column
  list returns. On macOS the row actions are trailing buttons
  on hover plus a right-click menu (A.5); TOUCH on a HUD row
  opens the HUD panel in the 3D View window. Drag-and-drop
  from Inventory (B.7) onto a worn section wears the item —
  the same gesture the desktop viewers offer, and the one
  place drag-and-drop belongs in this app.
- **visionOS:** outfits is a window (A.6); the worn sections
  are the window's content and the active-outfit header is
  its title area in a later pass — v1 keeps it as the list's
  first section.

### B.13 Objects (`Objects.jsx`, 1222 lines) — nearby objects + inspect

- **NEARBY / INSPECT are a native segmented control, not two
  screens.** The port's sub-views (`theme/constants.js:390` —
  NEARBY · 01, INSPECT · 02) become the native segmented
  control at the top, same pattern as Outfits WORN/SAVED
  (B.12). INSPECT is reached by tapping INSPECT on a row and
  returns with BACK TO NEARBY; the segmented control stays
  visible in both sub-views so the mode is never a mystery.
- **The nearby list is native rows with a search field and
  filter chips.** The port's header card ("Nearby Objects", "N
  objects in draw distance (96m) · N total prims", search box,
  ALL / SCRIPTED / MINE / PHYSICAL / PHANTOM / TEMP chips)
  becomes a native search field above a native list; the
  filter chips become a horizontally scrolling chip row (the
  port's 36px chips grow to 44pt targets on Apple). The
  summary line stays verbatim — object count, draw distance,
  total prims — but the "96m" draw distance is the port's
  hardcoded value; on Apple it is the live draw distance from
  the 3D View (B.1). Each row keeps the port's content: name,
  owner + prims/LI, distance/bearing/Δz chip, scripted CPU
  badge, TEMP and PHANTOM badges, and the trailing distance
  pill. The row's leading icon is the port's item icon; a
  scripted object keeps the accent icon colour.
- **Row actions are a detail view, not a button strip.** The
  port puts five or six buttons on every row (TOUCH, SIT,
  INSPECT, TRACK, TAKE, plus DEREZ for own objects). On
  Apple the row itself is the INSPECT action and the rest
  live in the inspect detail (below); the row keeps one
  trailing action only — TRACK, which toggles to TRACKING
  with the accent state the port already shows. The tracked
  object is the same object Radar (B.5) and Map (B.6) show
  as tracked: tracking is one shared state, not a per-screen
  flag. TOUCH, SIT and TAKE are notify-only placeholders in
  the port; on Apple they are real world actions reached
  from the inspect detail, never from a crowded row.
- **DEREZ is destructive and confirms; the port does not.**
  The port shows DEREZ only on objects owned by "Ruth
  Resident" and derezzes immediately with a notify. On Apple
  DEREZ confirms under A.7 (object name + that it returns
  the object to inventory — it is not a delete), and the
  ownership test is against the logged-in agent, not a
  hardcoded name. The port's MINE filter has the same
  hardcoded identity: `obj.owner === "Ruth Resident"` is
  the demo resident's name, appearing in 8 places across
  the port's screens; on Apple MINE means "owned by me",
  bound to the session's agent name.
- **INSPECT is a native detail with four grouped cards.**
  The port's inspect view (header card with name + UUID,
  TOUCH OBJECT / PAY L$... / RESET SCRIPTS / DERENDER;
  OWNERSHIP & CREATION, TRANSFORM & GEOMETRY, PERMISSIONS
  MATRIX, SCRIPT ENGINE & RUNTIME cards) becomes native
  sections in the same order: header with name + UUID (the
  UUID is a copyable value — tap/long-press to copy on iOS,
  click-to-copy on macOS), then the four groups. Position /
  rotation / scale stay in the port's `<x, y, z>` mono form
  and are copyable; prims / land impact stay as the row's
  trailing caption. The permissions matrix keeps the port's
  MOD / COPY / TRANS × (yours / next owner) layout, with
  granted rights in the accent colour and denied rights
  dimmed — the same visual language as Friends' rights
  toggles (B.4), read-only here. The script card keeps the
  CPU frame-time segmented meter (16 segments, 0–250 ms
  scale) and the listen channel; "None" stays "None", never
  blank.
- **PAY L$... is a native dialog with a real amount field.**
  The port's PAY OBJECT dialog offers only fixed L$ 10 /
  L$ 50 buttons. On Apple it is the same native amount
  dialog as Friends' PAY L$ (B.4): balance shown, amount
  entry, confirm — the fixed amounts become presets, not
  the only choice. RESET SCRIPTS confirms (it stops running
  scripts on the object — a real world effect the port
  performs with a notify only); DERENDER confirms too on
  first use per session and is reversible from the same
  row. Neither sits in a swipe row.
- **iPad / macOS form:** in regular width the nearby list is
  the sidebar and the inspect detail is the detail pane
  (A.3); in compact width the port's single-column list
  returns and INSPECT pushes. On macOS the row actions are
  trailing buttons on hover plus a right-click menu (A.5);
  the UUID and the `<x, y, z>` values copy on click. The
  search field is a toolbar item on macOS.
- **visionOS:** objects is a window (A.6); the nearby list
  is the window's content and INSPECT is a second window
  beside it in a later pass — v1 keeps it as a push inside
  the same window.

### B.14 Parcel (`Parcel.jsx`, 696 lines) — about land + media

- **GENERAL / MEDIA are a native segmented control, not two
  screens.** The port's sub-views (`theme/constants.js:394` —
  GENERAL · 01, MEDIA · 02) become the native segmented
  control at the top, same pattern as Objects (B.13). The
  hero card (parcel name, region + coordinates + area,
  description, TELEPORT HERE / LANDMARK / ABOUT REGION)
  stays above the control on every form — the parcel's
  identity is the screen's header, not a sub-view. The
  hero's "GENERAL" badge is hardcoded text in the port; on
  Apple the badge shows the parcel's access state (public /
  group / private) instead of echoing the sub-view name.
- **Prim capacity is a native progress view with a live
  readout.** The port's capacity card (1,240 / 1,875 prims,
  66%, 24-segment meter, owner/group/others/temp breakdown,
  "635 prims available") becomes a native progress view
  with the same numbers: used / cap + percent as the
  header, the breakdown as four stat tiles. The values are
  the port's hardcoded demo numbers; on Apple they are the
  live parcel prim counts from the sim. VoiceOver reads the
  capacity as "1,240 of 1,875 prims used, 66 percent" — the
  segmented meter is decorative, the text is the value.
- **RETURN OTHERS' PRIMS is destructive and confirms; the
  port does not.** The port returns 80 unassociated prims
  to inventory immediately, with a notify. On Apple it
  confirms under A.7 with the count of prims to be returned
  and that the return is to their owners' inventories, not
  to yours — returning someone else's prims is a real world
  effect and the only destructive action on this screen. It
  is disabled (not hidden) when there are no others' prims
  to return, with the reason in its subtitle.
- **Ownership and flags are read-only sections for a
  visitor.** The port's OWNERSHIP & ACCESS card (owner,
  group deed, sale status, snapshot access) and PARCEL
  FLAGS grid (Voice, Run Scripts, Fly, Push Restricted,
  Safe Area, Create Objects, Edit Terrain — check or x)
  become native read-only sections: values as title/subtitle
  rows, flags as rows with a check / x trailing mark. The
  flags are never toggles on this screen — parcel management
  is owner-gated, and whether an owner edits flags here or
  in a separate parcel-management flow is an open design
  decision, not port behaviour. A non-owner sees exactly
  what the port shows; an owner sees the same rows with an
  "edit in parcel management" affordance only once that
  flow exists.
- **MEDIA is the parcel's audio + shared-media surface.**
  The port's audio card (stream URL field, STREAMING LIVE /
  STOPPED badge, PLAY/STOP STREAM, volume as five discrete
  buttons — Muted / 25% / 50% / 70% / 100%) becomes a native
  audio section: the URL stays an editable text field, the
  play state stays a badge + primary button, and the five
  volume buttons become a native volume slider with the
  port's five steps kept as the slider's accessibility
  values. The MOAP card (media URL field, "Dimensions:
  512 × 512 · Texture face 2 · HTML5 WebGL", RELOAD MEDIA)
  stays a URL field + reload button; the dimensions line is
  the live media size when known, the port's text when not.
  Open platform question, recorded not decided: parcel
  audio is an HTTP stream (native playback) and MOAP is web
  content on a prim face — the iOS surface for each is a
  later verification, not a v1 assumption.
- **iPad / macOS form:** in regular width the hero card is
  the sidebar header and GENERAL / MEDIA are the detail
  pane (A.3); in compact width the port's single-column
  layout returns. On macOS the stream URL and media URL
  fields are toolbar-adjacent text fields with Return to
  apply; volume is a slider in the toolbar. TELEPORT HERE
  confirms under the Teleport rules (B.11) except TELEPORT
  HOME; LANDMARK saves to the landmark list.
- **visionOS:** parcel is a window (A.6); the hero card is
  the window's title area in a later pass — v1 keeps it as
  the list's first section. The audio stream plays in the
  window's audio session, not in a volume.

### B.15 Transactions (`Transactions.jsx`, 771 lines) — the L$ ledger

- **ALL / PAYMENTS / RECEIPTS are a native segmented
  control.** The port's sub-view table (`theme/constants.js:398`)
  lists only ALL · 01 and PAYMENTS · 02, but the screen
  filters on a third value, RECEIPTS, which `subView` can
  never return — the RECEIPTS filter is dead code in the
  port. The Apple form adds RECEIPTS to the segmented
  control (ALL / PAYMENTS / RECEIPTS), so the filter the
  screen already implements becomes reachable. This is a
  port bug recorded here, not a design change.
- **The balance hero is a native summary card, pinned.**
  The port's hero (L$ 4,250 balance, ≈ $17.10 USD at the
  benchmark ~248.5 L$/USD, BUY L$... / SEND L$... /
  EXPORT CSV, 30-day strip: earned +L$ 3,700, spent −L$ 989,
  net +L$ 2,711, 6 records) becomes a pinned summary card:
  balance in large type, USD equivalent beneath it, the
  three actions as 44pt buttons, the 30-day strip as four
  stat tiles. The L$/USD rate is the port's hardcoded
  benchmark; on Apple it is the live LindeX rate when the
  session has one, the benchmark otherwise, labelled as
  such — the conversion is never presented as a live rate
  when it is the benchmark. All six demo transactions are
  "Settled"; on Apple the status is the protocol's real
  status per record.
- **BUY L$... is a native dialog; the money path is an open
  platform question.** The port's LINDEX EXCHANGE dialog
  offers L$ 1,000 ($4.02) / L$ 2,500 ($10.06) packages plus
  a custom-amount keypad (presets 500 / 1,000 / 2,500 /
  5,000), and names the billing method ("Visa (...4412)").
  On Apple the packages and the custom amount become a
  native dialog with a numeric amount field and the port's
  presets as chips; the billing method is shown only when
  the session has one on file. Recorded, not decided:
  buying L$ is a real-money purchase of virtual currency —
  how it is offered on iOS (App Store purchase rules vs the
  desktop viewers' web-billing route) is a platform
  question for Joe, and the screen must not promise a
  purchase flow until that is settled.
- **SEND L$... needs a recipient picker; the port has none.**
  The port's TRANSFER FUNDS dialog offers only two hardcoded
  recipients (PAY NYX VAHER L$ 100, PAY KIT SANDALWOOD
  L$ 250) plus a custom-amount keypad whose recipient is
  never named — the keypad's "send to recipient" has no
  recipient. On Apple SEND L$... opens a native dialog with
  a recipient field first (search residents, or pick from
  Friends / nearby), then the amount with the port's presets
  (50 / 100 / 250 / 500) and the live balance as the max —
  the port's max=balance rule is kept. Sending confirms
  under A.7 with recipient + amount + balance after, and
  the insufficient-balance case is a disabled confirm with
  the reason, not a notify after the fact.
- **Transaction rows are native rows; the receipt is a
  native dialog.** The port's rows (Received/Paid L$ N,
  From/To counterpart + description, category + timestamp
  chips, amount badge with USD equivalent, VIEW RECEIPT /
  PROFILE actions) become native list rows: amount as the
  trailing value in the port's mono form, credit in the
  earned colour and debit in the spent colour, category and
  timestamp as the subtitle. VIEW RECEIPT opens the port's
  itemized receipt dialog (transaction ID, counterpart,
  date, rate, status) with VIEW PROFILE as its secondary
  action — the profile navigation is kept. The search field
  ("Search by counterpart, description, or TX ID...") is a
  native search field; the empty state ("No transaction
  records match your criteria.") is kept verbatim.
- **EXPORT CSV is the native share sheet.** The port's
  export notifies "Transaction history exported to CSV". On
  Apple it opens the native share sheet (iOS share sheet /
  macOS sharing picker) with the CSV as the shared item —
  the file is offered to the user, never silently written.
  The export respects the current filter and search: what
  is exported is what is listed.
- **iPad / macOS form:** in regular width the balance hero
  is the sidebar header and the transaction list is the
  detail pane (A.3); in compact width the port's
  single-column layout returns. On macOS the search field
  is a toolbar item and the receipt dialog is a sheet; the
  amount fields support keyboard entry with Return to
  confirm. The BlockKeypad component the port uses for
  custom amounts is never used on Apple — native numeric
  fields replace it everywhere (same rule as Teleport's
  coordinate entry, B.11).
- **visionOS:** transactions is a window (A.6); the balance
  hero is the window's title area in a later pass — v1
  keeps it as the list's first section.

### B.16 Mute List (`MuteList.jsx`, 669 lines) — the block & mute manager

- **AVATARS / OBJECTS / SOUNDS are a native segmented
  control; the port's SOUNDS filter is dead code.** The
  port's sub-view table (`theme/constants.js:403`) lists
  only AVATARS · 01 and OBJECTS · 02 for "Mute List", but
  the screen filters on a third value, SOUNDS, which
  `subView` can never return — the SOUNDS list the screen
  implements is unreachable in the port. The Apple form
  adds SOUNDS to the segmented control (AVATARS / OBJECTS /
  SOUNDS), so the filter the screen already implements
  becomes reachable. This is a port bug recorded here, not
  a design change — the same class as Transactions'
  RECEIPTS (B.15).
- **The header banner is a pinned summary card with live
  counts.** The port's banner ("Block & Mute Manager",
  "N total entries · X residents · Y objects · Z sounds",
  BLOCK RESIDENT... / BLOCK OBJECT... / BLOCK SOUND...
  following the current sub-view) becomes a pinned summary
  card: the counts are the session mute store's real
  counts, not the port's local-state arithmetic. The BLOCK
  button label follows the selected segment, as in the
  port.
- **Gap: the port's list is local state only; the design
  requires a grid-synced mute list.** The port keeps all
  three lists in component `useState` (`INITIAL_MUTED_
AVATARS` / `OBJECTS` / `SOUNDS`, with demo entries such
  as "Griefing Spambot 9000" and "Noisy Emitter Prim") and
  every edit is a local filter plus a notify — nothing
  reaches the session. NEW-VERSION-DESIGN §8 v1 lists the
  mute list as grid-synced. On Apple the screen binds to
  the session's mute store: rows show the confirmed state,
  edits show a pending state until the session confirms,
  never optimistic (same pattern as Friends' `GrantUserRights`
  note, B.4). The demo entries are replaced by the
  session's real entries.
- **Avatar rows are native rows; the per-avatar flags are
  native toggles.** The port's rows (name, UUID in mono,
  "Blocked on: <date>", UNMUTE button, and the four
  granular flags — Text Chat / Voice / Particles /
  Inventory Offers — as checkboxes) become native list
  rows: name as the title, UUID as the copyable mono
  subtitle, blocked date beneath, UNMUTE as the row action.
  The four flags become native toggles in the row's detail,
  each bound to the entry's real mute flags with the
  session confirm — the port's `toggleFlag` only flips
  local state. An entry with all four flags off is
  effectively unmuted while still occupying the list; the
  Apple form says so on the row ("all muted channels off —
  equivalent to unmuted") rather than leaving a silent
  entry. UNMUTE is reversible and non-destructive, so it
  acts immediately, with the pending state shown until
  the session confirms.
- **Object and sound rows are native rows with copyable
  UUIDs.** The port's object rows (name, "UUID: <uuid>",
  "Owner: <owner> · <reason>", UNBLOCK) and sound rows
  (name, "UUID: <uuid>", UNMUTE) become native rows with
  the same fields; the UUID is copyable in both. The
  object owner's name and the mute reason are kept — the
  reason is the only place the list records _why_ an
  object was muted.
- **BLOCK BY NAME... never adds an entry in the port.**
  The add dialog ("BLOCK ENTITY", "Enter resident name or
  target UUID to immediately suppress all communications:",
  meta "Type: <type> · Privacy Policy: Client-Side Block
  List", BLOCK BY NAME... / CANCEL) has a pick handler
  that only notifies "Added new block rule" — it never
  appends to any list. On Apple the add flow is a native
  dialog with a name field backed by resident search (name
  → UUID resolution) or a UUID paste, and the created entry
  appears in the list with the session confirm. The
  dialog's "Client-Side Block List" meta is dropped: the
  list is grid-synced, not client-side, and the Apple form
  must not claim otherwise. The "immediately suppress all
  communications" copy is kept only if the new entry
  really does suppress all four channels on creation;
  otherwise the dialog names the channels the new entry
  mutes.
- **Search is a native search field; empty states are kept
  verbatim.** The port's search ("Search blocked entities
  by name or UUID...") filters by name or UUID substring
  and becomes a native search field. The three empty
  states are kept word for word: "No residents are
  currently blocked.", "No objects are currently blocked.",
  "No audio sounds are currently muted."
- **iPad / macOS form:** in regular width the summary card
  is the sidebar header and the entry list is the detail
  pane (A.3); in compact width the port's single-column
  layout returns. On macOS the search field is a toolbar
  item, UNMUTE / UNBLOCK are available from the row
  context menu as well as the row button, and the UUID
  copies with a keyboard shortcut. The segmented control
  is the same native control on all three platforms.
- **visionOS:** mute list is a window (A.6); the summary
  card is the window's title area in a later pass — v1
  keeps it as the list's first section.

### B.17 Settings (`Settings.jsx`, 752 lines) — viewer preferences

- **The five categories are native grouped sections, not
  pills.** The port's category pills (GRAPHICS / AUDIO &
  VOICE / NETWORK / GENERAL / UI & DENSITY) are
  in-component local state (`useState("GRAPHICS")`), not
  sub-views — `theme/constants.js` notes "Preferences and
  Cache are two screens, not two tabs", and Settings has
  no sub-view entry at all. On Apple the categories become
  grouped form sections: on iOS a single scrolling grouped
  list with the five section headers in the port's order;
  on iPad and macOS a sidebar with the five categories
  (A.3) and a detail pane. The pills disappear — the
  sidebar _is_ the category picker on regular width.
- **There is no SAVE CHANGES button on Apple.** The port
  applies every preference immediately on change
  (`actions.setPref` / `toggleSetting`) and its SAVE
  CHANGES button only notifies "Preferences saved to local
  storage" — it promises a save that already happened.
  On Apple changes apply immediately and persist, matching
  the port's actual behaviour, and the button is dropped.
  The header keeps the port's title and subtitle
  ("Viewer Preferences" / "Configure rendering quality,
  audio mixing, network limits, and privacy controls") as
  the screen's header text.
- **GRAPHICS: the four pickers are native pickers; the
  values are the port's.** Draw Distance 64 / 96 / 128 /
  256 / 512 m (with the port's parentheticals — "Indoor /
  Low Lag", "Standard Mainland", "High Vista", "Ultra
  Scenic", "Full Sim"), Quality Preset Low / Balanced
  (Recommended) / High / Ultra, Target Framerate 30 / 60 /
  120 fps / Uncapped, Max Avatar Complexity (ARC) 35,000 /
  80,000 / 150,000 / No Limit (with the port's
  parentheticals — "Jellydoll Crowds", "Standard",
  "High", "Render All"). On Apple these are native menu
  pickers (iOS) / pop-up buttons (macOS). The framerate
  options are capability-gated: 120 fps is offered only
  where the display supports it (ProMotion on iOS; the
  display's refresh on macOS), and Uncapped is labelled as
  a benchmark mode. The two toggles — Real-Time
  Atmospheric Shadows, Battery & Thermal Throttle
  Protection — become native switches. These values are
  renderer settings (Filament quality, draw distance, ARC
  cap), not design tokens; the settings screen owns their
  labels, the renderer owns their effect.
- **AUDIO & VOICE: volume is a native slider; the voice
  label is corrected.** The port's Master Volume select
  (Muted / 25% / 50% / 70% Default / 100%) becomes a
  native slider with the port's five steps as
  accessibility values (same pattern as Parcel's MEDIA
  volume, B.14). The voice toggle's port label reads
  "Enable Spatial 3D Voice Audio (Vivox)" — that is
  stale: NEW-VERSION-DESIGN §8 drops Vivox entirely and
  voice is WebRTC. The Apple form labels the toggle
  "Enable Spatial 3D Voice Audio (WebRTC)". The Autoplay
  Parcel Music & Shared Media (MOAP) toggle is kept; it
  ties to the open parcel-audio / MOAP platform question
  from B.14, and the toggle must reflect whether media
  playback is actually available on the device, not just
  the preference.
- **NETWORK: bandwidth and cache capacity are native
  pickers; the cache capacity is shared state with Cache
  (B.18).** Maximum Bandwidth 500 kbps / 1,500 / 3,000 /
  10,000 kbps (with the port's parentheticals — "Mobile
  Hotspot", "Standard Cable", "Broadband Fiber",
  "Uncapped LAN") and Disk Cache Capacity 256 / 512
  (Default) / 1,024 / 2,048 MB become native pickers. The
  capacity value is the same preference the Cache screen
  reads (`useAppState.js:157`, default 512) — Settings and
  Cache must agree, and on Apple the capacity is the cache
  store's real limit, enforced by the store. OPEN ADVANCED
  CACHE MANAGER... is kept as a navigation row that opens
  the Cache screen.
- **GENERAL: maturity is the viewer's content filter; RLV
  is a session capability, not just a flag.** Maturity
  Rating Access (General / General & Moderate / General,
  Moderate & Adult) becomes a native picker. It is the
  viewer's content filter and must not claim account-level
  access it does not control — the picker reflects what
  the session will show, and the account's own maturity
  access is the session's, not the picker's, to state.
  The RLV toggle ("Enable RLV Script API Extensions") is
  kept, but it is a session-level capability: it must
  reflect whether the core's RLVa controller is actually
  active (NEW-VERSION-DESIGN §8 v1, Firestorm-sourced),
  not merely a stored flag — a toggle that reads "on"
  while no controller is running over-promises.
- **UI & DENSITY: density stays in-app; large type defers
  to the OS.** Compact Density Mode stays an in-app
  switch. Large Type Display does not: on Apple the text
  size is the OS setting (iOS Dynamic Type / macOS system
  text size), and the Apple form respects it instead of
  offering a second, competing in-app toggle — the
  Settings row becomes a link to the system text-size
  setting where the OS provides one. **Gap: the port has
  no layout-pack picker and no theme/palette picker in
  Settings.** NEW-VERSION-DESIGN §7 makes packs and
  palettes runtime-switchable; the Apple form adds both
  pickers here, in the UI & DENSITY section, so appearance
  is chosen where the user already looks for it.
- **iPad / macOS form:** the category sidebar is the
  primary navigation (A.3); on macOS the preferences open
  as a standard settings window with the sidebar, and
  every picker and switch supports keyboard navigation
  with Return to confirm. The port's horizontal-scroll
  pill row has no macOS analogue and is not carried over.
- **visionOS:** settings is a window (A.6); the five
  categories are the window's sidebar in a later pass — v1
  keeps the single scrolling grouped list.

### B.18 Cache (`Cache.jsx`, 321 lines) — local cache & storage

- **The hero card is a native summary card with measured
  values.** The port's hero ("[SYS-04-5100] NON-VOLATILE
  VFS CACHE STORE" / "Local Cache & Storage" /
  "Location: <cacheLoc> · Max limit: <cacheLimit> MB",
  PURGE ENTIRE CACHE) becomes a pinned summary card. The
  location is the real cache directory, shown in shortened
  form and copyable: the app's `Library/Caches` on iOS,
  `~/Library/Caches` (app container) on macOS — the port's
  fallback "Internal flash storage" (`useAppState.js:158`,
  default `cacheLoc: "Internal storage"`) is replaced with
  the actual path. The limit is the Settings NETWORK Disk
  Cache Capacity preference (`useAppState.js:157`, default
  512 MB), shown read-only here and edited only in
  Settings (B.17). The used/free figures are measured
  bytes from the real cache store, never the port's
  hardcoded demo figures (textures 112 + inventory 42 +
  audio 18 + vfs 12 = 184 MB used of 512).
- **iOS may evict the cache; the screen must say so.**
  On iOS the system can purge `Library/Caches` contents
  under storage pressure, and on macOS the cache is the
  app's to manage. The viewer must treat the cache as
  rebuildable — the port's purge notice already promises
  "Will rebuild on relog", and the Apple form keeps that
  promise explicit on the hero card, so a user who finds
  the cache empty after the OS reclaimed space is not
  surprised.
- **The capacity meter is a native progress view with a
  live readout.** The port's `SegmentedMeter` (24
  segments, "184 MB used / 328 MB free") becomes a native
  progress view with the used and free figures as a live
  readout (same pattern as Parcel's prim capacity, B.14).
  The segmented look is a pack expression, not a native
  control, and is not carried over as a meter.
- **The four sections are native rows with measured
  per-section usage.** Texture & Mesh Asset Cache
  (SYS-04-TXTR — "Cached diffuse, normal, and specular
  maps for in-world 3D rendering"), Inventory Hierarchy &
  Skeleton (SYS-04-INVT — "Local cache of personal
  inventory folder hierarchy and item metadata"), Sound
  Effects & Audio Cache (SYS-04-AUD0 — "Cached spatial
  sound loops, gesture audio clips, and UI chimes"),
  Virtual File System (VFS) Temp Data (SYS-04-VFST —
  "Temporary client buffers, region terrain tiles, and
  object geometry indices"). Names, code tags, and
  descriptions are kept from the port. The per-section
  meter in the port is hardcoded to max 200 (`max={200}`,
  10 segments) against a 512 MB limit — a section can
  exceed its own meter — so the Apple form scales each
  section's meter to its measured size against the limit,
  not to a fixed 200.
- **Per-section CLEAR acts immediately; PURGE ENTIRE
  CACHE confirms.** Clearing one section is recoverable
  (the cache rebuilds), so CLEAR acts immediately and the
  result notice reports the measured freed bytes — the
  port's "Cleared <name> (N MB freed)" figure is its
  local-state number, not a measurement. PURGE ENTIRE
  CACHE is the screen's only destructive action and
  confirms under A.7 (same pattern as Parcel's RETURN
  OTHERS' PRIMS, B.14), with the measured freed total in
  the result.
- **Port bug: PURGE ENTIRE CACHE calls an action that does
  not exist.** `Cache.jsx:33` calls
  `actions.purgeDiskCache()`, but no `purgeDiskCache` is
  defined anywhere in the port's `src/` — the only
  reference to `purge` in the whole port is that call
  site. Clicking PURGE in the port zeroes the local state
  and then throws, so the notify never fires and nothing
  is actually purged. On Apple the purge is a real
  cache-store operation (evict all four sections,
  measured), confirmed under A.7, with the measured freed
  total in the result — not a call to a missing action.
- **iPad / macOS form:** in regular width the hero card is
  the sidebar header and the four sections are the detail
  list (A.3); in compact width the port's single-column
  layout returns. On macOS the cache path is shown in the
  footer and copies with a keyboard shortcut; the
  per-section CLEAR and the purge are available from row
  context menus as well as their buttons.
- **visionOS:** cache is a window (A.6); the hero card is
  the window's title area in a later pass — v1 keeps it as
  the list's first section.

### B.19 Diagnostics (`Diagnostics.jsx`, 536 lines) — simulator telemetry

- **The tooling set, not primary navigation.** Diagnostics is
  one of the three tooling screens (with Offline Grid and
  Grid Console, `screen-inventory.md`); on iOS it is a
  secondary surface, reached from Settings (B.17) or from a
  developer section — never a primary tab. On macOS it sits
  in the same diagnostics area as Offline Grid and Grid
  Console.
- **The port's telemetry is fabricated; the Apple form binds
  to the live session.** The four KPI values — simulator FPS
  44.8, time dilation 0.998, packet loss 0.02%, ping 48 ms
  (`Diagnostics.jsx:16-19`) — are `useState` seeds, and a
  2.5 s interval re-rolls them at random
  (`Diagnostics.jsx:21-32`, "Slight live telemetry drift
  for authentic feel"). On Apple every figure comes from the
  live circuit: sim FPS and time dilation from the SimStats
  message, ping and packet loss from the circuit's own
  round-trip measurement. The random drift is never carried
  over — presenting it as telemetry would be a lie the
  screen's own purpose forbids.
- **The port's thresholds are kept; its meters become
  native.** FPS is green at ≥ 40, dilation green at ≥ 0.95
  (red below), ping green below 80 ms, loss green below
  0.1% — the port's own cutoffs, kept verbatim. The
  `SegmentedMeter` (15 segments, per KPI) becomes a native
  progress view / gauge with the value and the target as a
  live readout (same pattern as Parcel's prim capacity,
  B.14, and Cache, B.18): FPS "44.8 / 45.0 — Target 45 Hz
  physics loop", dilation "0.998 — 1.000 = Real-time
  sync", ping in ms against a 150 ms scale, loss in %
  against the port's ×10-to-5 scale. Threshold state is
  announced to VoiceOver ("Time dilation 0.998, normal"),
  not carried by colour alone.
- **Every hardcoded mock value in the detail cards is
  replaced with a live one.** The physics card's "Havok
  2026.1 Sub-step", "14 280 / 15 000 (95.2%)" prims,
  "1 204 running" scripts, and "0.82 ms / 22.2 ms" script
  frame time are literals in the port, as are the network
  card's host `sim10428.agni.lindenlab.com`, "128.4 /
  18.2 kbps" UDP bandwidth, and "Second Life Server
  2026-09-28". On Apple the host is the current sim's
  hostname from the circuit, the server version comes from
  the login response / SimStatus, prim and script counts
  come from the live region, and bandwidth is measured —
  none of the four literals survives. The hero banner's
  region "Da Boom" is likewise the live region name, and
  the grid label (AGNI "Production Main Grid" / beta
  "Beta Test Grid", `subView(state, "Diagnostics")`) is
  the session's actual grid.
- **COPY TELEMETRY actually copies.** The port's button only
  notifies "Diagnostics snapshot dumped to log file"
  (`Diagnostics.jsx:132-138`) — no file is written and
  nothing reaches the clipboard. On Apple the action copies
  a formatted snapshot to the pasteboard
  (`UIPasteboard` / `NSPasteboard`) — timestamp, grid,
  region, sim host and server version, all four KPIs with
  their thresholds — and offers a share / save-to-file
  path alongside it (Files on iOS, a save panel on
  macOS). The snapshot is also written to the log store
  the Grid Console reads (B.21), so the dump the port
  promises is a real entry, not a notification.
- **iPad / macOS form:** in regular width the four KPI cards
  are a 2×2 grid and the two detail cards sit side by side
  (A.3); in compact width the port's single column returns.
  On macOS the figures are monospace, COPY TELEMETRY has a
  keyboard shortcut, and each KPI card's row is a hover
  surface with a tooltip naming the source message
  (SimStats / circuit measurement). The header banner stays
  pinned at the top of the scroll on all forms, as in the
  port.
- **visionOS:** telemetry is a window (A.6); the KPI cards
  are the window's top row, the detail cards below — v1
  keeps the port's single-column order inside the window.

### B.20 Offline Grid (`OfflineGrid.jsx`, 767 lines) — local OpenSim control

- **macOS-first; on iOS this screen is remote-only or
  absent.** A local OpenSim server on `127.0.0.1:9000` is a
  desktop-class capability: the app spawns and supervises
  a server process. iOS cannot run that server inside the
  app sandbox, and cannot keep it alive in the background.
  The Apple form is therefore split by platform. On macOS
  the screen is the full local-grid control the port
  describes. On iOS it is a remote-management surface only
  — connect to, monitor, and stop a grid already running
  on the user's Mac or PC — and where no remote grid is
  configured it shows a plain "not available on this
  device" state with the macOS route named, never a dead
  START GRID button. This is the largest platform split
  in the tooling set; the iOS remote form is a v1 scope
  decision, recorded here, not silently dropped.
- **START / STOP GRID is a real server lifecycle on
  macOS.** The port's toggle (`OfflineGrid.jsx:62-96`,
  `actions.toggleOfflineGrid`) flips a boolean and
  notifies "Local OpenSim Grid STARTED (127.0.0.1:9000)"
  (`useAppState.js:1474-1482`) — no process is started.
  On Apple START launches the bundled OpenSim process,
  waits for the listener on `127.0.0.1:9000`, and only
  then shows ONLINE; STOP terminates it and confirms the
  listener is down. The status pill ("ONLINE ·
  127.0.0.1:9000" / "OFFLINE · Server stopped") is the
  measured listener state, and the button is disabled
  while a start or stop is in flight — the port's instant
  flip is never carried over. Starting the grid while a
  session is connected to a remote grid warns first (the
  local grid takes over the loopback port, not the live
  session).
- **The account setup stores its password in the
  Keychain.** The port's FIRST-TIME ACCOUNT SETUP modal
  (first name / last name / local password, SAVE ACCOUNT /
  CANCEL) keeps the password in plain app state
  (`state.offlineAccountPassword`) and defaults the names
  to "Jane" / "Doe" (`OfflineGrid.jsx:302-320`,
  `useAppState.js:1486-1497`). On Apple the password goes
  to the Keychain on both platforms — the same pattern as
  Login (B.3) — never to plain state, a plist, or a log,
  and the name fields start empty: "Jane Doe" is mock
  data, not a default. The modal is a native sheet on
  iPhone and a popover / centred dialog on iPad and
  macOS (A.7); SAVE ACCOUNT creates the local account on
  the running grid, it does not only set local state.
- **The recovery card is the port's state machine, made
  native.** States are idle / detecting / reconnecting /
  recovered / failed (`useAppState.js:330`), with up to 5
  attempts and exponential backoff (`getBackoffDelay`,
  `attemptReconnection`, `useAppState.js:459-520`): the
  card shows "RECONNECTING · ATTEMPT #n", "Next retry in
  Ns", and a progress bar at (attempts / 5) × 100%. On
  Apple the bar is a native progress view with the attempt
  count and next-retry countdown as a live readout;
  RETRY RECONNECTION NOW is a native button and CANCEL
  appears only while a recovery is active, as in the port.
  On success the card shows RECONNECTED and settles back
  to idle after 2 s, as the port does; on failure it shows
  "RECOVERY FAILED — Exponential backoff limit reached.
  Server unreachable. Manual reconnection required."
  Recovery events are written to the log store the Grid
  Console reads (B.21), so a failed recovery leaves a
  trace the user can inspect and copy.
- **OAR import is a real import, with the file's own
  metadata.** The port's OAR REGION BACKUP IMPORTER shows
  a dashed drop zone with a default file
  ("A1_Grid_Region_v2.oar", region "Welcome Island", loc
  <1000, 1000>, 1420 prims) and an IMPORT OAR BACKUP
  button that only notifies "Importing OAR backup ..."
  (`useAppState.js:1500-1502`). On Apple the zone accepts
  a real file — drag-and-drop plus `NSOpenPanel` on
  macOS, a document picker for `.oar` from Files on iOS —
  and the region name, coordinates, and prim count are
  read from the archive's own metadata, never the port's
  defaults. Import runs against the running local grid
  with progress and a measured result; importing with the
  grid stopped offers to start it first.
- **The asset centre uploads for real; its rows are
  measured.** The port's LOCAL ASSET & SL UPLOAD CENTER
  takes a title and a free-text type (default "Texture"),
  and ADD fabricates an asset with a random UUID and a
  fixed "1.4 MB" size (`useAppState.js:1504-1520`); UPLOAD
  TO SL only notifies "Uploading ... to SL Grid...". On
  Apple the type is a picker (Texture / Sound / Animation
  / ...), not a free-text field; ADD registers a real
  picked file, and the row's UUID and size are measured
  from that file and its upload — a fabricated UUID must
  never be shown as an asset identity. UPLOAD TO SL is a
  real asset upload through the session's capabilities,
  with progress and the returned UUID in the result.
- **Cache sizing shares state with Cache (B.18).** The
  STORAGE & CACHE SIZING MANAGER slider (256–100,000 MB,
  default 1024) drives the same offline cache the Cache
  screen measures, and its CLEAR OFFLINE CACHE
  (`useAppState.js:1522-1525`) only resets the slider to
  256 in the port — it clears nothing. On Apple the slider
  keeps the port's range but its gauge is scaled to the
  allocation against the Settings limit (the port's gauge
  divides by 100,000, so a 1024 MB allocation reads ~1%
  and barely moves), and CLEAR is a real cache-store
  eviction that confirms under A.7 and reports the
  measured freed bytes — the same rule as Cache's purge
  (B.18), since this cache is the same store.
- **iPad / macOS form:** in regular width the hero card and
  the recovery card are the sidebar header and the
  importer / asset / storage cards are the detail list
  (A.3); in compact width the port's single column
  returns. On macOS every card action is also in the row
  context menu, and START/STOP GRID, RETRY, and CLEAR
  have keyboard shortcuts. The iOS remote-only form keeps
  the status pill, recovery card, and console link, and
  omits the OAR importer, asset centre, and cache sizing
  — those need the local server.
- **visionOS:** the tooling set is a window (A.6); the
  local-grid controls are macOS-only, so on visionOS the
  screen is the iOS remote-only form inside a window.

### B.21 Grid Console (`GridConsole.jsx`, 203 lines) — the console-log viewer

- **The console is the log store the other tooling screens
  write to.** The port's five seed entries
  (`useAppState.js:285-310`) are mock data — "User Jane
  Doe authenticated via XML-RPC", "Region Welcome Island
  loaded 1420 prims from OAR archive", a WARN about a
  texture fetch, an ERROR about a Hypergrid link, "Grid
  listener active on 127.0.0.1:9000" — with timestamps in
  `HH:MM:SS,mmm` form. On Apple the entries are the real
  log stream: the local grid's output on macOS, the
  recovery service's events, and the Diagnostics snapshot
  dumps (B.19) and Offline Grid actions (B.20) that the
  port promises but never writes. The seed entries are
  mock data and do not ship.
- **Rows are native list rows with a level badge.** The
  port's row is `[ts] LEVEL tag msg` — a fixed 52px level
  column, the tag in the accent colour, the message
  filling the rest, coloured by level (INFO = primary,
  WARN = warning, ERROR / FATAL = error, anything else =
  secondary ink) with a divider per row
  (`GridConsole.jsx:150-195`). On Apple the timestamp
  stays a fixed-width secondary column, the level becomes
  a native badge (INFO / WARN / ERROR / FATAL), the tag
  stays in the accent colour, and the message wraps — the
  port's single-line rows would clip real log lines. Rows
  are selectable: tapping one shows the full entry (the
  port truncates nothing, but real log lines are long).
  Monospace is kept for the timestamp and message, as in
  the port.
- **The header keeps the port's counts and adds level
  filtering.** ENTRIES / WARN / ERRORS (ERROR + FATAL)
  counts stay as live pills at the top, as in the port.
  The port's only filter is a text field matching message
  or tag, case-insensitive (`GridConsole.jsx:10-18`) —
  there is no way to show only errors. The Apple form
  keeps that search (native search field: navigation-bar
  search on iOS, toolbar search on macOS) and adds level
  filter chips — ALL / INFO / WARN / ERROR — since a
  console without level filtering is unusable once the
  stream is real. Both filters combine.
- **COPY and DOWNLOAD actually produce the file; CLEAR
  confirms.** In the port all three buttons only notify:
  `copyConsoleLogs` ("Console Logs copied to
  clipboard."), `downloadConsoleLogs` ("Downloading
  opensim-grid-log.txt..."), `clearConsoleLogs` (empties
  local state, `useAppState.js:1527-1541`). On Apple COPY
  writes the currently filtered set to the pasteboard
  (`UIPasteboard` / `NSPasteboard`); DOWNLOAD / EXPORT
  writes the same filtered set to a timestamped
  `opensim-grid-log-YYYYMMDD-HHMMSS.txt` via the share
  sheet / Files on iOS and a save panel on macOS — the
  port's filename is kept, with the timestamp added so
  repeated exports do not collide. CLEAR empties the
  in-memory buffer and confirms under A.7 first — it is
  destructive and, unlike the cache, not rebuildable from
  the session; the on-disk log file, where one exists, is
  left alone and the confirmation says so.
- **Live tail with a retained buffer.** The port renders
  the whole filtered list from state with no cap and no
  tail behaviour. On Apple the list auto-scrolls to the
  newest entry while the user is at the bottom and pauses
  auto-scroll when the user scrolls up — standard console
  behaviour — and the retained buffer is capped (oldest
  entries age out of memory while the on-disk log keeps
  them), so a long-running local grid cannot grow the
  list without bound. New ERROR / FATAL entries announce
  to VoiceOver only when the user is following the tail,
  never while they are reading history.
- **The port has no empty state; the Apple form adds
  one.** An empty filtered list renders as a blank pane
  in the port. On Apple it shows "No log entries match
  this filter" (with a clear-filter action) when a filter
  is active, and "No log entries yet" when the buffer is
  genuinely empty.
- **iPad / macOS form:** in regular width the header
  (counts + search + actions) is a toolbar above the log
  list (A.3); the list itself is full-width. On macOS
  the search has the ⌘F shortcut, COPY has ⌘C when the
  list is focused, and each row's context menu offers
  Copy Entry / Copy Filtered / Reveal in Files. The
  console is the detail view beside Offline Grid in a
  split view on iPad and macOS.
- **visionOS:** the console is a window (A.6); the level
  chips and search sit in the window's toolbar, the log
  list below — v1 keeps the port's order inside the
  window.

### B.22 Search (`Search.jsx`, 537 lines) — the people picker

_Correction (Session 72, 2026-11-26): this section was rewritten. The
version written in Sessions 9–16 described a grid-directory Search (six
tabs, `search.ts`, `sl-bridge.ts`, DirFindQuery, pagination) that the live
port does not contain — every one of its `Search.jsx` line citations above
537 was dead, and `search.ts` / `sl-bridge.ts` do not exist under
`docs/react/src/`. The port's Search is a local people picker; the grid
directory is unbuilt. The still-valid directory rules are kept at the end
of this section as future-surface rules, marked as such._

- **The screen is a people picker: three tabs, all local.** The port's
  `TABS` (`Search.jsx:13-17`) lists FRIENDS, NEARBY, SEARCH — friends
  list, who's nearby, and a name search over local lists — not the grid
  directory. The header keeps the port's copy verbatim: "PEOPLE" with
  the subhead "> friends, who's nearby, or search the grid". Back
  returns to `state.searchFrom` or Friends (`Search.jsx:303-307`), as
  in the port.
- **Three tabs fit a native segmented control on iPhone.** The port
  renders the three tabs as equal-width pill buttons, 38px tall
  (`Search.jsx:355-379`). On Apple they are a native segmented control
  on every form (toolbar on iPad/macOS, A.3); the tab icons (users,
  radar, search) become SF Symbols. Unknown tab values fall back to
  FRIENDS, as the port already does (`Search.jsx:28-30`).
- **The search field is a combobox with result announcements, and it
  filters — it does not query the grid.** The port's field is a 44px
  box with a `SearchCombobox` (`Search.jsx:399-414`,
  `components/SearchCombobox.jsx`): aria-label "Filter or search
  residents by name", `resultCount` announced, placeholder "filter by
  name" on FRIENDS/NEARBY and "resident name (min 2 chars)" on
  SEARCH. On Apple it is a native search field (navigation-bar search
  on iOS, toolbar search on macOS, ⌘F focuses it, Escape clears it)
  keeping the combobox's result-count announcement. The query is
  lowercased and trimmed (`Search.jsx:31`); FRIENDS and NEARBY filter
  live on every keystroke with no minimum, while SEARCH returns
  nothing under 2 characters (`Search.jsx:186-189`).
- **FRIENDS and NEARBY rows are local session state — IM is one tap,
  and the pill is below the minimum.** Tapping a row starts an IM
  (`Search.jsx:55-104` friends, `Search.jsx:105-183` nearby); NEARBY
  sorts by distance ascending and shows a "{n}m" badge. Presence is a
  dot alone (filled = online) — on Apple it is announced to VoiceOver
  ("Friend (Online)"), the dot alone is not enough. The port's IM pill
  is 30px tall (`imPillStyle`, `Search.jsx:36-53`) — below the 44pt
  minimum; on Apple both the row and its IM action are 44pt targets.
  Empty states keep the port's copy verbatim ("> no friends match "…"
  / "> no friends yet"; "> nobody nearby matches "…" / "> nobody in
  range right now").
- **SEARCH matches names against local lists only — and its "id" is a
  display slug, not an identity.** The SEARCH tab matches the query
  against friend names plus `SEARCH_STRANGERS` (`Search.jsx:184-202`);
  each row shows "resident · {slug}" where the slug is the lowercased
  name with spaces as hyphens, truncated to 8 characters
  (`Search.jsx:203`). That slug must never be treated as an agent UUID
  or a stable identity — it collides by construction. The pill is ADD
  for a stranger, FRIEND for a friend, "…" while sending, OFFERED once
  sent (`Search.jsx:190-201`, `actions.searchAdd(n)`,
  `state.searchState[n]`); on Apple the ADD action is a real 44pt
  button with the same states. Empty states keep the port's copy (">
  type a name to search the grid" under 2 characters, "> no residents
  match" otherwise, `Search.jsx:277-280`).
- **Loading and timeout are the port's own states, kept verbatim — but
  the retry is a stub.** While loading the list shows `SkeletonCardList`
  (`Search.jsx:432-433`); on timeout/error it shows "SEARCH QUERY
  TIMEOUT / High grid server load prevented search query from
  completing. Centralized recovery injected." with a RETRY SEARCH
  button (`Search.jsx:434-526`). The port's retry re-runs a 300 ms stub
  promise — on Apple the retry re-issues the real query, and never
  fires while offline (offline shows "Connect to a grid to search"
  with a path back to Login, per A.7, instead of retrying a request
  that cannot succeed).
- **The grid directory is not in the port — these rules are for when it
  lands, not descriptions of it.** No events, classifieds, groups, or
  places search exists in the port, and no `search.ts` /
  `search-retry.ts` / `sl-bridge.ts`. When the directory is built (the
  search-cap vectors in the Apple work, Sessions 60–65, are the wire
  spec), the Apple form keeps: five tabs (People, Events, Classifieds,
  Groups, Places) with resident-name search inside People; query flags
  built from the viewer's maturity filter, never unfiltered; results
  deduped by agent UUID, name match only as fallback; teleport by the
  result's region/SLURL where the grid returns one, name only as
  fallback, confirming under A.7 across regions; the grid's 20-per-page
  contract with native Prev/Next plus scroll-to-bottom loading on iOS;
  and the port's empty-state copy per tab. None of that is claimed as
  port behaviour today.
- **iPad / macOS form:** in regular width the search field and tab bar
  sit in the toolbar (A.3) and the results fill the window; on iPad
  the result row's Profile action opens a detail pane beside the list
  (the SplitDetail pattern from B.2) instead of pushing away from the
  results. On macOS, Return in the search field runs the search
  immediately, ⌘F focuses the field, and each result row's context
  menu offers Profile / IM. The three tabs keep the port's icons
  (users, radar, search) as SF Symbols.
- **visionOS:** Search is a window (A.6); the search field and tab bar
  are in the window's toolbar, the results list below — v1 keeps the
  port's order inside the window, with Profile opening as a second
  window beside it.

---

## Overlay Archetypes & Cross-Platform Responsive Rules

To avoid duplicating bespoke modal/drawer shells across 22 Android overlays
while keeping `docs/index.html` lightweight, Linkpoint standardizes interactive
overlays into **four reusable archetypes** declared in
`docs/screen-catalog.json` and demonstrated by interactive reference components
under `docs/react/src/components/`. Every archetype consumes semantic Ktheme
tokens (`V.bg`, `V.surf`, `V.surf2`, `V.ink`, `V.ink2`, `V.pri`, `V.onpri`,
`V.outv`, `V.rl`, `V.rp`, `V.rs`) and preserves `>= 44px` touch targets on
compact viewports (`>= 48dp` on Android).

### 1. World HUD Drawer (`world-hud-drawer`)

- **Reference component:** `docs/react/src/components/WorldHudDrawerShell.jsx`
- **Mapped Android overlays (5):** `PhototoolsDrawer.kt`, `PlacesDrawer.kt`,
  `PoserDrawer.kt`, `QuickPrefsDrawer.kt`, `WorldAoDrawer.kt`.
- **Slots:** `header-title`, `live-viewport-peek`, `control-strip`,
  `preset-footer`.
- **Dismissal:** Non-blocking; dismisses on backdrop tap, `Escape` key, close
  button, or downward swipe on phone. No explicit confirmation required.
- **Responsive breakpoints:**
  - **Phone (`< 600px`):** Half-height bottom sheet (`maxHeight: 55vh`,
    `width: 100%`) with top drag handle and `scrim: false` so the live 3D
    viewport remains visible above the drawer.
  - **Tablet (`600px – 1024px`):** Docked trailing side drawer (`width: 340px`,
    `maxHeight: 100%`, `scrim: false`) alongside the 3D scene.
  - **Desktop (`> 1024px`):** Floating non-modal HUD panel (`width: 360px`,
    `maxHeight: 78vh`, `scrim: false`) anchored over the viewport corner.

### 2. Creative Studio Sheet (`creative-studio-sheet`)

- **Reference component:** `docs/react/src/components/CreativeStudioSheet.jsx`
- **Mapped Android overlays (6):** `BuildStudioSheet.kt`, `BodyShapeStudio.kt`,
  `BomLayerManagerTab.kt`, `LslScriptEditorDialog.kt`, `EepEditorDialog.kt`,
  `CustomThemeStudioSection.kt`.
- **Slots:** `studio-header`, `mode-tabs`, `inspector-body`, `preview-canvas`,
  `commit-toolbar`.
- **Dismissal:** Explicit close or save/apply action required (`backdropTap: false`,
  `swipeDownOnPhone: false`) to protect unsaved edits; `Escape` triggers close
  with dirty-state guard.
- **Responsive breakpoints:**
  - **Phone (`< 600px`):** Full-height modal sheet (`width: 100%`,
    `maxHeight: 94vh`, `scrim: true`) with sticky commit toolbar.
  - **Tablet (`600px – 1024px`):** Wide two-column studio sheet
    (`width: min(720px, 92vw)`, `maxHeight: 88vh`, `scrim: true`).
  - **Desktop (`> 1024px`):** Resizable floater studio window
    (`width: min(860px, 90vw)`, `maxHeight: 84vh`, `scrim: false`).

### 3. Commerce Confirmation Modal (`commerce-confirmation-modal`)

- **Reference component:** `docs/react/src/components/CommerceConfirmationModal.jsx`
- **Mapped Android overlays (4):** `BuyLandModal.kt`, `SellLandModal.kt`,
  `LindenPaymentModal.kt`, `ObjectBuySheet.kt`.
- **Slots:** `risk-header`, `item-summary`, `ledger-breakdown`,
  `confirmation-actions`.
- **Dismissal:** Strict explicit action (`Cancel` or `Confirm`, `backdropTap: false`,
  `swipeDownOnPhone: false`); `Escape` cancels without charging L$.
- **Responsive breakpoints:**
  - **Phone (`< 600px`):** Bottom-anchored or centered modal dialog
    (`width: calc(100% - 24px)`, `maxHeight: 85vh`, `scrim: true`).
  - **Tablet (`600px – 1024px`):** Centered confirmation dialog
    (`width: 440px`, `maxHeight: 80vh`, `scrim: true`).
  - **Desktop (`> 1024px`):** Centered modal dialog with focus trap
    (`width: 460px`, `maxHeight: 76vh`, `scrim: true`).

### 4. Content Reader Sheet (`content-reader-sheet`)

- **Reference component:** `docs/react/src/components/ContentReaderSheet.jsx`
- **Mapped Android overlays (7):** `NotecardViewerSheet.kt`,
  `TexturePreviewSheet.kt`, `LandmarkDetailSheet.kt`, `ScriptOutputSheet.kt`,
  `ObjectInspectSheet.kt`, `GroupNoticeReaderSheet.kt`, `ParcelInfoSheet.kt`.
- **Slots:** `reader-header`, `metadata-bar`, `scrollable-content`,
  `utility-actions`.
- **Dismissal:** Backdrop tap, `Escape` key, close button, or phone swipe-down.
- **Responsive breakpoints:**
  - **Phone (`< 600px`):** Expandable bottom sheet (`width: 100%`,
    `maxHeight: 88vh`, `scrim: true`).
  - **Tablet (`600px – 1024px`):** Trailing detail sheet (`width: 480px`,
    `maxHeight: 90vh`, `scrim: true`).
  - **Desktop (`> 1024px`):** Centered reader modal or inspector floater
    (`width: 560px`, `maxHeight: 82vh`, `scrim: true`).
