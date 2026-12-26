# Linkpoint Design Language Specification

## 1. Overview & Common Reference Frame

**Linkpoint Design** is the universal design language and reference system for the Linkpoint ecosystem, supporting Second Life and OpenSimulator viewers across Mobile, Web PWA, Desktop (Tauri/Electron), and native platforms.

By establishing a single, coherent reference frame, all client implementations share:

- **Identical Information Architecture (IA)** and screen hierarchies (Chat, Friends, Radar, Map, 3D View, Inventory, Profile, Groups, Notices, Teleport, Settings, Diagnostics, Login, Outfits, Objects, Parcel, Transactions, Mute List, Search, Cache, Offline Grid, Grid Console — 22 screens; see `screen-inventory.md`).
- **A semantic token framework** (§2) mapped to Material Design 3 and app-neutral **Ktheme** schemas: colour tokens (§2.1) and geometry/shape tokens (§2.2). Typography and motion are drafted as design tokens in the K19 standard, settled through K23 — the type-scale and motion token tables in the Ktheme contract (`typeScale` / `motion` in `layouts.v1.json`, Ktheme main `0046c2d48`); the per-layout values still live in `layout-variations.json` (`font` / `displayFont` / `motionProfile`); see §2.3.
- **Interchangeable layout variations** — 13 named variations (§4) over 4 navigation models (TABS, RAIL, SWEEP, TILES) — allowing decoupled navigation paradigms without altering the application state tree or component contract. Colour is orthogonal: any of the 51 palettes (§3–§3.1) applies over any variation (13 × 51 = 663 combinations).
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

| Token      | Value | Live use                                                                 |
| ---------- | ----- | ------------------------------------------------------------------------ |
| `space.0`  | 0px   | Flush / no gap (Press, Rules packs)                                      |
| `space.1`  | 2px   | Tiles pack gap; form-field micro gaps                                    |
| `space.2`  | 4px   | Cyberpunk pack gap                                                       |
| `space.3`  | 6px   | Near-modal gap (65 vanilla / 180 React, second only to 8px); Sweep pack gap |
| `space.4`  | 8px   | The modal value in both renderers (81 vanilla / 186 React)               |
| `space.5`  | 10px  | `V.pad` low end; Material 3 pack gap                                     |
| `space.6`  | 12px  | Modern Glass pack gap                                                    |
| `space.7`  | 14px  | `V.pad` high end                                                         |
| `space.8`  | 16px  | Utility `.gap16`                                                         |
| `space.9`  | 20px  | Extended rung, attested in both renderers                                |
| `space.10` | 24px  | Extended rung, attested vanilla; utility `.gap24`                        |
| `space.11` | 32px  | Extended rung, attested React                                            |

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

**Disabled-state dims — minted D231 (2026-12-05, W19).** The three deliberate
dims from the D155 React opacity census, now named tokens — values unchanged.
Inactive controls are exempt from WCAG's 4.5:1 text bar, and lifting the dims
would change the disabled look, so they stay as designed (D155 measured
dock-disabled 11/37, chat-offline 26/37, officer 36/37 palettes below 4.5 at
the dim — expected, not a defect).

| Token | Value | Consumers |
| ----- | ----- | --------- |
| `V.disabledDock` | 0.72 | Console-frame dock buttons when disabled (`dis`), both renderers |
| `V.disabledChatOffline` | 0.7 | Chat TELEPORT / ACCEPT LURE buttons while offline, React only |
| `V.disabledOfficer` | 0.5 | Group moderation Mute / Kick buttons when the viewer is not an officer, React only |

The 0.7 and 0.5 tokens have no vanilla consumer yet: vanilla's Chat lure
buttons carry no offline dim and vanilla has no officer moderation menu —
that drift is queued, not wired here, because wiring it would add a dim
where none exists. The tokens are global constants, not per-palette, so they
do not belong in the custom-theme editor token list.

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
is now minted downstream in `layout-variations.json` as top-level
`typography.minimumMetadata: 20` (D64) — a downstream record of the §2.3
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

## 3. Palette Families (49 Ktheme Presets)

The 49 colour packs are the Ktheme JSON files in `docs/*.json` — one
file per preset (`layout-variations.json` in the same directory is a
layout file, not a palette). They are organised into four aesthetic
families, listed identically in `DESIGN_SYSTEM_GUIDELINES.md` §1;
that file is the file-grounded authority and this section mirrors it.
Any colour pack can be applied over any layout variation
(13 × 51 = 663 combinations across the live palette set, §3.1).

Each file maps to one mockup palette key (`PALETTES` in
`docs/react/src/theme/palettes.js` and vanilla `docs/index.html`) by
its `metadata.id`, which equals the file slug and the first comma-part
of the palette's `mkPal` note; the key follows the file id in each
entry below. Two slugs are shared by a sibling variant with no JSON of
its own — `lcars` (`lcars` + `lcars_blue`) and `windows-phone-metro`
(`metro` + `metro_magenta`) — and resolve to the canonical key; the
two mockup-only variants with no JSON are listed in §3.1.

1. **TERMINAL & NEON** (15): `ink-terminal-modern` → `ink` (Ink Terminal Modern), `pipboy` → `pipboy` (Pip-Boy Phosphor), `pipboy-amber` → `pipboy_amber` (Pip-Boy Amber), `vaporwave` → `vaporwave` (Vaporwave), `retro-os` → `retro_os` (Retro OS), `neo-noir-neon` → `noir` (Neo-Noir Neon), `windows-phone-metro` → `metro` (Windows Phone Metro), `aurora-glass-night` → `aurora` (Aurora Glass Night), `slate-cyan` → `slatec` (Slate Cyan), `metro-cyan` → `metro_cyan` (Metro Cyan), `metro-zune` → `metro_zune` (Metro Zune Orange), `material-design-dark` → `material_design_dark` (Material Design 3 Dark), `liquid-glass-dark` → `liquid_glass_dark` (Liquid Glass Dark), `cyber-violet` → `cyberv` (Cyber Violet), `phosphor-matrix` → `phosphor` (Phosphor Matrix).
2. **CONSOLE & AMBER** (11): `lcars` → `lcars` (LCARS — mockup "LCARS Amber"), `midnight-amber` → `amber` (Midnight Amber), `royal-bronze` → `royalb` (Royal Bronze), `forest-copper` → `forest` (Forest Copper), `obsidian-crimson` → `crimson` (Obsidian Crimson), `cassette-futurism` → `cassette` (Cassette Futurism), `vault-tec` → `vaulttec` (Vault-Tec), `lcars-tng` → `lcars_tng` (LCARS — TNG), `stargate-atlantis` → `stargate_atlantis` (Stargate Atlantis), `stargate-sg1` → `stargate_sg1` (Stargate SG-1), `obsidian-copper` → `obsidian_copper` (Obsidian Copper).
3. **METAL & JEWEL** (12): `navy-gold` → `navy` (Navy Gold), `art-deco` → `deco` (Art Deco), `emerald-silver` → `emerald` (Emerald Silver), `royal-silver` → `royals` (Royal Silver), `deep-purple-platinum` → `deep` (Deep Purple Platinum), `charcoal-champagne` → `charcoal` (Charcoal Champagne), `slate-gunmetal` → `slateg` (Slate Gunmetal), `rose-gold` → `rose` (Rose Gold), `burgundy-rose-gold` → `burgundy` (Burgundy Rose Gold), `linkpoint-cobalt` → `cobalt` (Linkpoint Cobalt), `linkpoint-gold` → `gold` (Linkpoint Gold), `celestial-sapphire` → `celestial` (Celestial Sapphire).
4. **DAYLIGHT** (11): `frutiger-aero` → `aero` (Frutiger Aero), `paper-ink` → `paper` (Paper & Ink — hueless accessibility/sunlight mode), `art-nouveau` → `nouveau` (Art Nouveau), `calm-clinical` → `calm` (Calm Clinical), `solarpunk-civic` → `solarpunk` (Solarpunk Civic), `bauhaus` → `bauhaus` (Bauhaus), `mid-century` → `midcentury` (Mid-Century), `material-design` → `material_design` (Material Design 3), `liquid-glass` → `liquid_glass` (Liquid Glass), `nordic-frost` → `frost` (Nordic Frost), `parchment-warm` → `parchment` (Parchment Warm).

### 3.1 The React mockup's live palette set (51 entries)

The React mockup's live palette set (`docs/react/src/theme/palettes.js`,
`PALETTES`) has 51 entries — the 49 above, plus two mockup-only variants
that share a Ktheme file id and have no standalone Ktheme JSON:

- `lcars_blue` — "LCARS Okuda Blue" (shares id `lcars`).
- `metro_magenta` — "Metro Magenta" (shares id `windows-phone-metro`).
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
- `cyberv` — "Cyber Violet" (`cyber-violet.json`), `phosphor` —
  "Phosphor Matrix" (`phosphor-matrix.json`), `obsidian_copper` —
  "Obsidian Copper" (`obsidian-copper.json`), `celestial` — "Celestial
  Sapphire" (`celestial-sapphire.json`), `frost` — "Nordic Frost"
  (`nordic-frost.json`), `parchment` — "Parchment Warm"
  (`parchment-warm.json`): six Android-only colour packs ported at
  D243 (A2, Joe's Dec 4 Android → design intake) from
  Linkpoint-Android `Palettes.kt` at `3616dcf`, values verbatim from
  the Kotlin maps except the two lifts below. Family placements follow
  the mockup tables' FAMILIES: TERMINAL & NEON takes `cyberv`,
  `phosphor`; CONSOLE & AMBER takes `obsidian_copper`; METAL & JEWEL
  takes `celestial`; DAYLIGHT takes `frost`, `parchment` (both light).

**A2 minting rules (D243).** `muted` is the D207 solver (ink2 hue/sat,
lightness moved until muted-on-bg lands 4.60–4.66); `onok`/`onerr`
take the W-programme house values (`#1F1F1F` on dark packs, `#FFFFFF`
on light packs — whichever clears 4.5 on the status colour) and
`onwarn` takes `#000000` / `#FFFFFF` on the same rule (the D52/D85
standard, not the tinted Dec-3 lineage). Two same-hue lightness
lifts, both minimal darkening on light packs: frost `sec2` `#4C7C9E`
→ `#426C8A` (sec2/surf 4.36 → 5.46, sec2/surf2 3.61 → 4.52) and
parchment `sec2` `#8C6A32` → `#7E5F2D` (sec2/surf2 3.83 → 4.55);
the design `sec2` values now differ from Android's `Palettes.kt`
by those lifts — design is the truth, Android is the stale snapshot
(C2). React's seven M3 surface keys are minted from the fitted
mean-offset rule, not copied from anywhere: dark packs take
surfaceDim = bg, lowest = bg +2.2 L, low = surf, container = surf
+3.6 L, high = surf2, highest = surf2 +4.2 L, bright = surf2 +7.2 L;
light packs take dim = surf2 −3.7 L, lowest = surf2 +10.7 L (capped
at white), low = surf, container = surf2 +3.3 L, high = surf2,
highest = surf2 −3.5 L, bright = surf2 +8.4 L (offsets are lightness
points fitted to the 45 shipped entries; the keys are consumed only
via `look.js` with surf/surf2 fallbacks and are inert in the provider
bridge, so these are mint-time approximations like the W11 containers
— the ±1-LSB rounding note there applies here too). The six JSONs are
minted by the W11 rules above; counts are now 49 Ktheme presets / 51
live palettes / 13 × 51 = 663 combinations.

`lcars_blue` and `metro_magenta` remain mockup-only and open; do not
count them as Ktheme presets. In the mockup tables' FAMILIES they sit in
CONSOLE & AMBER (`lcars_blue`) and TERMINAL & NEON (`metro_magenta`).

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
shifts `outv` lightness by ±25 (dark +, light −); the three on-*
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

**Palette → provider sync (D232, W20).** The React port's picker drives
the `@ktheme/react` provider as well as the local tokens: on every
palette/layout/custom-theme change, `ThemeProvider`
(`docs/react/src/context/ThemeContext.jsx`) pushes the picked palette
into the provider via `docs/react/src/theme/kthemeBridge.js`. The
registry `themeId` follows the picker where the registry holds the theme
— 7 of 51 (`ink` → `ink-terminal-modern`, `lcars` → `lcars`, `metro` →
`windows-phone-metro`, `aero` → `frutiger-aero`, `navy` → `navy-gold`,
`paper` → `paper-ink`, `deco` → `art-deco`; each mapping is the palette
note's own leading id). The other 44 palettes have no registry themeId,
so they are carried by a full token push (`setTokens` with the computed
`V` translated into the provider's token shape, long MD3 names first so
a stale registry base cannot shadow the local values) — every
`var(--ktheme-*)` site then renders the picked palette exactly, and the
registry's own staleness (e.g. its `lcars` err predates the D24 lift)
cannot leak through. The first-paint pin in `main.jsx` is the default
palette's id (`ink-terminal-modern`), not `navy-gold`. Minting registry
themes for the remaining 44 belongs to the Ktheme repo (a vendor bump),
not this repo. Rendered proof of the sync is queued for Joe's PC run;
the code-level verification runs the provider's own `tokensToCssVars`
against all 51 palettes (`kthemeBridge.test.js` + the design-check
harness).

---

## 4. Navigation & Layout Variations

Linkpoint Design defines 13 named layout variations
(`layout-variations.json`; the same table is in
`DESIGN_SYSTEM_GUIDELINES.md` §2 and in `docs/react/README.md`
"Feature coverage"). A variation is a complete look — navigation
model, corner profile, density, motion, fonts, card/head/segment
looks — providing full adaptability across mobile screens, tablets,
foldables, and desktop displays. Colour is orthogonal (§3): any
palette applies over any variation.

The 13 variations sit on 4 navigation models — TABS (8 variations),
RAIL (3), SWEEP (1), TILES (1). Do not confuse the two axes: the
nav model is *how you move* (tabs / rail / sweep / tiles); the
variation is the *named look* (Terminal, LCARS, Metro, …). An
earlier revision of this section listed 9 items that mixed the two
axes, lumped Frutiger Aero and Modern Glass into one "Aero Glass"
item, and counted Floaters Desktop as a variation — it is not one
(see §4.5).

| Variation | Nav model | Corner | Density | Motion | Font / display font | Card / head / segment |
| --- | --- | --- | --- | --- | --- | --- |
| **Terminal** (`terminal`) | TABS | SHARP (`4px`) | COMPACT | STANDARD | JetBrains Mono / JetBrains Mono | box / stack / fill |
| **Pip-Boy** (`pipboy`) | TABS | SHARP (`2px`) | COMFORTABLE | STANDARD | Share Tech Mono / Share Tech Mono | box / stack / fill |
| **Press** (`press`) | TABS | SHARP (`2px`) | COMFORTABLE | STANDARD | Source Serif 4 / Jost | quiet / editorial / text |
| **Material3** (`material3`) | TABS | ROUNDED (`12–24px`) | STANDARD | STANDARD | Roboto / Roboto | tonal / stack / fill |
| **Frutiger Aero** (`frutiger_aero`) | TABS | ROUNDED (`12–18px`) | COMFORTABLE | STANDARD | Nunito Sans / Nunito Sans | soft / stack / fill |
| **Modern Glass** (`modern_glass`) | TABS | ROUNDED (`14–22px`) | STANDARD | EXPRESSIVE | SF Pro / SF Pro | soft / stack / fill |
| **Brutalist** (`brutalist`) | TABS | SHARP (`0px`) | COMPACT | STANDARD | Arial / Courier New | box / stack / text |
| **Skeuomorph** (`skeuomorph`) | TABS | ROUNDED (`10–18px`) | COMFORTABLE | STANDARD | Helvetica Neue / Helvetica Neue | soft / stack / fill |
| **Art Deco** (`art_deco`) | RAIL | SHARP (`0px`) | COMPACT | STANDARD | Jost / Jost | rule / rule / text |
| **Cyberpunk** (`cyberpunk`) | RAIL | SHARP (`0px`) | COMPACT | EXPRESSIVE | JetBrains Mono / JetBrains Mono | chamfer / sweep / fill |
| **Swiss Grid** (`swiss`) | RAIL | SHARP (`0px`) | STANDARD | STANDARD | Helvetica Neue / Helvetica Neue | rule / stack / text |
| **LCARS** (`lcars`) | SWEEP | PILLED (`999px`) | COMPACT | STANDARD | Nunito Sans / Antonio | cap / sweep / fill |
| **Metro** (`metro`) | TILES | SHARP (`0px`) | COMFORTABLE | STANDARD | Segoe UI, Open Sans / Segoe UI, Open Sans | flat / pivot / pivot |

### 4.1 TABS variations — Terminal, Pip-Boy, Press, Material3, Frutiger Aero, Modern Glass, Brutalist, Skeuomorph

Bottom navigation bar with top app header. High versatility across
compact handheld viewports. Terminal uses monospaced telemetry
(JetBrains Mono, dense, prompt indicators); Pip-Boy is the
wrist-terminal sibling — the same mono/box grammar loosened for a
small worn screen: chunky segmented bottom tabs in the
STAT / INV / DATA / MAP / RADIO manner, 2px corners, deep 14px
bezel padding, .18em tracking, built for one-thumb use and paired
with the Pip-Boy Phosphor colour pack (§3); Press uses editorial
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

Full-bleed console frame following authentic Michael Okuda LCARS
design rules, elevating beyond base Ktheme's flat rail treatment:
   - **Upper Swoop & Tangent Elbow**: Frame thickness never repeats at the next turn; the upper horizontal bar (`cfBar`) swoops with a top-left pill curvature, bridges across a uniform 4px gap (`cfBarGap`) into a dedicated end cap pill (`cfBarEnd`) with registry plate (`cfPlate`).
   - **Concentric Arc Tangency**: The inner elbow curve (`cfCurveFill` + `cfCurveCut`) and the inner content frame share a mathematically exact center with uniform 4px spacing (`C.cur - C.rad = C.gap`).
   - **Dedicated Elbow Arm (`cfArm`)**: Displays the primary console registry code (`LCARS 4701`).
   - **Flush Rail Sub-Segments**: Buttons are bars whose thickness varies at every turn with rounded caps only at bar terminations.
   - **Adaptive Rail Fit** (Nov 30, 2026): the rail must fit its column at every device size. The natural wide pattern totals ~904px against a ~690px tablet column — L$, MUTED and MORE rendered off-device and unreachable. `fitRail`/`fitRailHeights` now scale the pattern's heights together into the column budget (`cf().availH`), preserving the *relative* thickness variation; gaps shrink 4→2px and the arm 42→28px only if scaling alone is not enough, and the terminator absorbs slack with `minHeight: 0` instead of adding a fixed 26px. Floors: 36px per segment (30px last resort), 24px per sub-segment (22px last resort) — below the 44px touch ideal, a deliberate trade: a slightly shorter segment you can reach beats a 44px segment rendered off-screen. Where the pattern fits naturally (phones), it renders untouched.
   - **Fixed Registry Plate**: the plate (`4471-00`) is a fixed identifier, vertically centred in its end cap and layered above the scene. It was previously derived from the telemetry tick (renumbering every second) and bottom-anchored (digits half-clipped by the scene panel).
   - **Okuda Three-Tier Typography Scale**: Bold Main Title (`Antonio` condensed 24-36px), Normal supporting telemetry strip (`PING`, `SPEED`, `LAG` or `LOC`, `HEIGHT`, `RESPONSE`), and micro alphanumeric status codes (`01-4471`, `02-4488`) at ≥85% opacity — at 55% they washed out on light segments.
   - **Bounded Parallax 3D Viewport**: two hill layers move at two rates (0.45× far, 1× near) from a heading wrapped to [-180, 180) and scaled to ±40px (`parShift`), so the scene starts near centre and can never slide past the layers' overhang. The previous `-cHdg × 0.9` formula started the scene ~193px off-centre and accumulated without bound. In-world interactive Firestorm dock buttons with long-press edit mode and movement pad.
   - **Light-Palette Overlay Rule**: in-scene controls (region chip, move pad, dock) must survive light palettes (Paper & Ink, Solarpunk Civic) whose sky/ground sit a shade off `surf2`. The region chip inverts (`ink` ground, `bg` text) and pad/dock bases take the saturated frame tints (`sec`/`sec2`) when the palette is light-flagged.
   - **Desktop Floater Integration (`isSweepDesk`)**: Window headers feature the asymmetric LCARS cap badge (`LCARS` / `SYS`) and `22px 22px 14px 14px` corner radii.

### 4.4 TILES variation — Metro

Flat, zero-radius tile navigation grid (`rs: 0px`) with live tile
unread badges, lowercase pivot headers with horizontal next-screen
peeking, and spacious typography. (Windows Phone Metro / Zune.)

   - **Top Bar in 3D** (Nov 30, 2026): the pivot header is how you tab through screens, so 3D View keeps it in pivot layouts instead of going bare/immersive — previously 3D had no pivot title, no next-screen peek, and no tab-through (only the hamburger drawer). The next-screen title is tappable and advances to that screen. Other packs keep the bare immersive 3D; Sweep keeps its console top bar. The 3D scene's region is Heliotrope <128,64,42> everywhere (console, desktop menu, World3D chip) — the chip previously named a different region (Da Boom) for the same position.

   - **Tile strip scrolls; pivot next-title ellipsizes** (D228, W16): the strip holds all 12 screens in a phone-width row (559px of min-content at 393px), so it scrolls horizontally and the active tile scrolls into view on screen/nav change (instant, nearest — the D224 seg-strip idiom); the partial tile peeking past the right edge at rest is the scroll affordance, no extra chrome. The strip is a flex sibling of the content, not an overlay — the content's last row stays clear of it. The pivot next-screen title ellipsizes when the title + next pair exceeds the row (Transactions: "l$ transactions" + "mute list" clipped 52px before the fix) instead of hard-clipping mid-glyph; the title itself never clips. The React pivot header needs no equivalent — its next label peeks by the Ktheme contract, and the selected label is always translated fully into view.

### 4.5 Floaters Desktop is a desktop mode, not a variation

Floaters Desktop is the window-manager paradigm for desktop: N
draggable/resizable floater windows, menu bar, taskbar/dock, and
camera HUD, dynamically inheriting the active variation's corner
styles and title-bar grammar. It has no entry in
`layout-variations.json` and is not counted among the 13 variations;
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
gestures); lists page/step by key focus. The device is selectable in the
page's device picker with all 13 packs × 51 palettes behind it (Joe's
page-sampling rule, Dec 4, 2026).

### Keypad nav model (D235, 2026-12-05 — F1 piece 2)

The model follows TeleFlip's established keypad map (flip-phone skill):
the 5-way D-pad, LSK = options/menu, RSK = back, `1`–`9` quick actions,
`*` symbols/mode, `#` text mode, `0` space, Call key = voice. Nothing
here invents a second map — a flip Linkpoint build reuses that
vocabulary, and the mockup's existing keyboard contract (interactive
elements carry a keyboard path — `role=button` + `tabindex=0` with an
Enter/Space `*KeyDown` handler, or a native input/select) is what the
Center key activates against.

**Key map.** Up/Down move focus one row within the current list or
column; at the last visible row Down pages the list by one screenful
(lists page, never trap — a long list never strands the D-pad).
Left/Right move across a row of sibling controls: the 6 bottom tabs, a
segment-tab strip, a pill row, the composer action row. Center (OK)
activates the focused control. LSK opens the screen's context menu
(OPTIONS); RSK is BACK everywhere (see below). `1`–`9` are reserved for
per-screen quick actions and are unassigned in the mockup — a screen
that claims one records it in its own section. Call starts voice input
(record / push-to-talk on Chat — voice over typing; the flip minimum set
is chat, groups, voice, nearby-object sit lookup, Joe's Dec 3 flip
spec). End is handset behaviour (exit to the phone's home screen),
outside the app.

**Back (RSK) — the stack the mockup does not have yet.** Neither
renderer has a back stack today: navigation sets the screen and closes
any dialog (vanilla `goScreen`, React `screenPick`), and switching
screens is tab-driven, so RSK semantics are specified here as the
contract the flip build implements (mockup implementation is F1 piece
3): 1. a dialog/modal is open → close it, focus returns to the control
that opened it; 2. a sub-view or detail is open (a segment's detail,
Objects INSPECT, the split-detail pane) → back to the parent list,
focus on the row that opened it; 3. otherwise → the previous screen in
the session's screen stack, bottoming out at Chat, the home screen; 4.
Back on Chat with an empty stack → the handset's app-exit behaviour
(the app never traps the user on a screen with no way back). After
every Back, focus lands on a visible, labelled control — never nowhere.

**Soft-key bar.** The flip build renders a persistent soft-key strip
above the tab bar, 32px, labels 12px letterspaced: LSK label on the
left, RSK label on the right, Center hint in the middle where a screen
uses one. Labels by state: on a screen, LSK `OPTIONS` / RSK `BACK`; on
a list row, LSK opens that row's menu (IM / OFFER TP / PROFILE …); in a
dialog, LSK is the primary action's label (`SEND`, `SAVE`) and RSK is
`CANCEL`; in text entry, LSK is `OPTIONS` (T9 mode / symbols) and RSK
cancels the edit without committing — Center commits. The bar is a key
legend, not a touch target; it is never the only way to do anything
(every LSK action is also reachable by D-pad focus).

**Focus.** Focus order is DOM order; every actionable element is
reachable by D-pad alone in that order. Focus is the ONLY indication on
flip — no hover, no press state — so the global `:focus-visible` rule
(2px outline + offset + shadow, `--k-focus-ring`, both renderers, D26)
is load-bearing here. **Per-palette ring treatment (F2, D240):** the ring
is a derived token, not a palette value — `pri` first, falling back to
`sec2` then `ink`, whichever first clears 3:1 (WCAG 2.4.11) on **all
three** surfaces a focused control can sit on (`bg`, `surf`, `surf2`),
computed identically in vanilla `T()` and React `computeTheme`. Measured
at D240: `pri` already clears all three on all 45 palettes (worst
4.55, liquid_glass on `surf2`), so no palette's ring moved — the fix is
the vanilla half, which had no ring token at all and fell back to
`currentColor`: invisible (1.06:1) on filled primary buttons (onpri
text on surf; CONNECT on Login was the measured case). The treatment is
per-palette, not per-pack — no layout pack needs a separate ring. The
ring is derived, so it stays out of the custom-theme editor token list
(same reasoning as the D231 disabled tokens).
New controls must ship with the `*KeyDown` Enter/Space handler the
mockup already uses everywhere — a control with `onClick` and no key
handler does not exist for Joe.

**Text entry.** T9 multi-tap via the TeleFlip `KeypadInputEngine`
(500 ms commit timeout, D-pad commits, `#` cycles Abc/abc/ABC/123, `*`
symbols, `0` space, `1` punctuation) — the design repo records the
engine, it never re-specs it. The mockup's text fields take plain
keyboard input and are the stand-in; the flip build swaps in the engine.

**Per-pack nav on flip (measured from `navMode()`, identical in both
renderers).** The flip device is 320dp, `split: false`, not desktop, so
it resolves to tabs under TABS and RAIL packs (RAIL needs `d.w > 700`),
to sweep under the SWEEP pack (LCARS), and to tiles under the TILES
pack (Metro). Rail never renders on flip; floaters never render on flip.
The 6-tab bar (Chat, Friends, Radar, Map, 3D View, MORE→Settings) is
the screen switcher under tabs; the other 6 destinations (Inventory,
Outfits, Objects, Parcel, Transactions, Mute List) have NO in-app path
on flip today except one vanilla-only control: the pivot header's
focusable "Next screen" title, which cycles all 22 screens in order —
and only Metro carries a pivot head, so even that exists on 1 of 13
packs, in one renderer only (React's pivot head is the Metro section
stepper: it cycles sections *within* the current screen, never screens).
Everywhere else the only in-app routes to those 6 are in-screen actions
(e.g. Parcel → Map). The dev panel's screen picker is not an in-app
path and does not count. That gap is why the LSK destination menu is
specified, not optional: LSK on the tab bar / home opens one list of
all 12 destinations. It is designed here and built in F1 piece 3.
Sweep's console frame and the tiles grid on flip are measured in the
visual pass, not assumed here.

**3D View on flip.** Joe's minimum set has no full 3D graphics: on flip
the 3D View screen is the static scene with its HUD overlay (HUD panels
stay, camera drag does not ship — camera movement is a later piece if
Joe wants it). All 22 screens still render in the mockup on the flip
device for sampling; the flip *build* ships the minimum set first.

**What stays queued (F1 piece 3):** nothing — the bar, the stack, the
menu (piece 3a, D237), the D-pad focus walk with list paging, Back rule
2, and the RSK text-entry cancel (piece 3b, D239) are all implemented in
both renderers, with the rendered flip probe proving each reachable. F2
(per-palette focus indication) landed as D240, below.

**Mockup implementation (D239, 2026-12-05 — F1 piece 3b).** The D-pad
focus walk, list paging, Back rule 2, and the RSK text-entry cancel are
implemented in both renderers. CORRECTION to the D237 note above, caught
by re-measuring before landing (D163b rule 1): a drill-down sub-view
DOES exist — Objects INSPECT, entered from a NEARBY row action and
returned by the "Back to nearby" card, in both renderers — so Back rule
2 has something to pop to after all. The walk: Arrow keys move DOM
focus spatially (Up/Down one row, Left/Right across a sibling row —
tabs, segment pills, pill rows, composer actions), gated on the keypad
device, bubble-phase so element handlers that own arrows run first
(HUD-panel nudge, floater move/resize, React TabGroup roving and the
pie-menu slices); text fields keep native arrow behaviour; Center
activates through the control's own Enter/Space handler. At the last
visible row Down pages the list by one screenful (and Up pages back);
a page that lands on no focusable control is undone, so focus is never
stranded off-screen. Back rule 2 consults the `SUBVIEW_PARENT` map
(Objects INSPECT → NEARBY — the only drill-down; every other segment
strip is peer navigation, and the split-detail pane never renders on
flip); focus lands on the NEARBY segment pill — returning focus to the
exact opener row needs opener tracking, queued. RSK in text entry
cancels the edit without committing: focus leaves the field for the
nearest control below it (the tab bar under a composer), else above it,
instead of popping the screen. Queued follow-ups: opener-row focus
return for rule 2; the picker-sheet row-click bubble (D217) still
stands. F1 is now complete.

**Mockup implementation (D240, 2026-12-05 — F2).** The per-palette
focus ring is now explicit in both renderers: vanilla `T()` computes
`focusRing`/`focusRingShadow` with the same guarded rule React
`computeTheme` already had (`pri` → `sec2` → `ink`, first clearing 3:1
on `bg` + `surf` + `surf2`), spread into `v` so `themeVars` emits
`--k-focus-ring`/`--k-focus-ring-shadow`; the React guard is extended
from bg-only to all three surfaces (no palette's ring moved — `pri`
already cleared all three everywhere, worst 4.55), and the
`focusRing.test.jsx` assertion now covers all three surfaces. Rendered
flip probe: `--k-focus-ring` is set on `:root` (it was unset before,
falling back to `currentColor`), and the CONNECT button's ring measures
≥3:1 against its adjacent surface on all 45 palettes (it was 1.06:1 on
ink before the fix). F2 is now complete.

### 4.7 Persistent radar/map pane (D221, 2026-12-04 — W12 piece 1)

On split devices (Foldable open 600–839dp, Tablet landscape ≥840dp, and
Desktop in non-floater mode — i.e. `d.split && !isFloat`), the 56/44
split's right-hand 44% pane is persistent: it shows on every screen
except Login, which has no grid session yet and so no region to show.
The pane has two contents, picked by screen:

- **Detail pane** — the eight screens with detail data (Chat, Inventory,
  Radar, Outfits, Objects, Parcel, Transactions, Mute List) keep their
  existing detail rows, header and composer-echo footer, unchanged.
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

### 4.8 Tab strip keeps the active pill in view (D224, 2026-12-05 — W14)

The segmented tab strip scrolls horizontally (D201: `overflow-x: auto`
on the fill branch, like the text/pivot branches) — but a scrollable
strip rests at `scrollLeft 0`, so a non-leading active pill can sit out
of view when its screen opens: Offline Grid's CACHE under LCARS measures
295px of pills against a 271px strip, leaving CACHE 33/56px visible.
On every screen change — and on tab selection — the active pill is
scrolled into view in both renderers (vanilla: `scrollActiveTab()` in
`componentDidUpdate`, guarded by screen + sub-view so the 1s tick never
re-scrolls; React: an effect on `[scr, curSub]` in `SegmentedTabs`).
The scroll is instant and minimal (`scrollIntoView` with
`behavior: "auto"`, `inline: "nearest"`, `block: "nearest"`): no
animation, so reduced-motion needs no special case, and the strip moves
only far enough to reveal the pill — it never hijacks the user's own
scrolling (scroll-experience). The active pill is found by
`data-active="true"` in vanilla and `aria-selected="true"` in React.

### 4.9 Android layout reconciliation — O1 geometry + O5 switch (A1, D242, 2026-12-05)

Android ships its own layout model, ported from the linkpoint-pc
bridge model — not from this repo — and the two systems had drifted
apart under the same pack names (delta audit, Dec 4, 2026: C1). This
section reconciles them. **Design stays canonical** for the five
shared concepts: the names, nav models and looks in the §4 table
above are the truth, and Android's keys are aliases where they
differ. Android's geometry numbers are recorded here as the
Android-side geometry — they describe the Android shell's docked
panels, not this repo's mockup, and they do not change the 13
variations or the 13 × 51 = 663 count.

Sources, read at Linkpoint-Android `3616dcf` ("feat(layout): O1
layout model + O5 layout-pack switcher", the commit that landed
them): `app/.../layout/LpLayoutModel.kt` (1,005 lines, the O1 core),
`app/.../layout/LpLayoutPackSwitcher.kt` (the O5 model half),
`app/.../theme/LayoutPacks.kt` (the 8-pack set). O1 is the Windows
bridge model at linkpoint-pc main `67d11c48` (mirror cycle 122
spec); O5 is the Windows switcher spec (mirror cycle 131). The
cross-platform rule (cross-platform-design): translate idiom, not
pixels — a pack that exists on one side keeps its own geometry
there; a shared name must mean the same navigation idiom on both.

**The mapping (design 13 ↔ Android 8).** Five concepts overlap;
three packs are Android-only; eight variations are design-only.

| Design variation (canonical key) | Android pack | Nav model (design / Android chrome) | Status |
| --- | --- | --- | --- |
| **Terminal** (`terminal`) | `terminal` | TABS / BOTTOM_TERMINAL | Shared — design canonical |
| **LCARS** (`lcars`) | `lcars` | SWEEP / LCARS_SPLIT_FRAME | Shared — design canonical |
| **Metro** (`metro`) | `metro` | TILES / TOP_PIVOT | Shared — design canonical |
| **Art Deco** (`art_deco`) | `rule_rail` | RAIL / LEFT_RAIL | Shared — design canonical; Android's `rule_rail` key is an alias of `art_deco` (the D219 canonical-name precedent: JSON/React form wins) |
| **Press** (`press`) | `press` | TABS / BOTTOM_EDITORIAL | Shared — design canonical |
| — | `polished` | — / BOTTOM_DOCK | Android-only platform variant — Android's default pack |
| — | `orbital` | — / ORBITAL_CANOPY | Android-only platform variant — no geometry record, resolves to `polished` |
| — | `compact` | — / COMPACT_DOCK | Android-only platform variant — no geometry record, resolves to `polished` |
| **Frutiger Aero** (`frutiger_aero`) | — | TABS | Design-only |
| **Modern Glass** (`modern_glass`) | — | TABS | Design-only |
| **Material3** (`material3`) | — | TABS | Design-only |
| **Cyberpunk** (`cyberpunk`) | — | RAIL | Design-only |
| **Pip-Boy** (`pipboy`) | — | TABS | Design-only |
| **Swiss Grid** (`swiss`) | — | RAIL | Design-only |
| **Brutalist** (`brutalist`) | — | TABS | Design-only |
| **Skeuomorph** (`skeuomorph`) | — | TABS | Design-only |

`polished` / `orbital` / `compact` are recorded as platform
variants, not minted as design entries — the bounded decision this
cycle. `polished` (rounded glass dock, soft surfaces, airy spacing)
is the idiom `modern_glass` / `frutiger_aero` already cover in this
repo, so a 14th pack would duplicate a look design already has.
`orbital` (floating translucent canopy for 3D cockpit immersion)
and `compact` (ultra-slim dock maximising the world area) have no
visual treatment here — and no geometry record even in Android's
own model, where both resolve to `polished` until design supplies
their numbers (O1 D-O1-10/D-O1-11 — do not invent). Minting them
here would invent a look with no design behind it; if Joe wants
either as a design variation later, it lands as its own item with
its own geometry.

**O1 per-pack geometry** (`LpPackGeometry`, dp; verbatim from
`LpLayoutModel.kt` GEOMETRY). Only the LCARS rail (76) and gap (4)
are a standards contract [S]; the rest are reasoned defaults
awaiting Joe's eye (O2 visual proof), verbatim from the Windows O1
implementation (linkpoint-pc `c755625`).

| Android pack | Dock rail | Dock bar | Chat bar | Toolbar | Minimap | Panel gap | Floating default | Side dock min–max | Zen hides chrome | Min metadata |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `polished` | 320 | 56 | 120 | 56 | 192 | 8 | 480 × 360 | 240–480 | yes | 0 |
| `terminal` | 300 | 48 | 140 | 48 | 192 | 8 | 480 × 360 | 240–480 | yes | 12 |
| `lcars` | 76 | 48 | 120 | 48 | 192 | 4 | 480 × 360 | 240–480 | yes | 0 |
| `metro` | 320 | 64 | 120 | 64 | 192 | 8 | 480 × 360 | 240–480 | yes | 0 |
| `rule_rail` | 280 | 56 | 110 | 56 | 192 | 6 | 480 × 360 | 240–480 | yes | 0 |
| `press` | 300 | 56 | 110 | 56 | 192 | 8 | 480 × 360 | 240–480 | yes | 0 |

Two readings of that table, recorded so neither is misread later.
First, the rail is not the dock width: `sideDockWidth()` clamps
the pack's rail into [sideDockMinWidthDp, sideDockMaxWidthDp], so
LCARS's 76-dp frame rail clamps *up* to 240 for an actual side
dock — the 76 is the frame's elbow-rail width, not a 76-dp panel.
Second, the Android bottom-dock rect is OWED (G-A-O5-1): Android's
bottom bar is content-sized with no fixed dp height, so no number
is invented here; the render layer owns that measurement.

**O1 model constants and rules** (same source):

- **Unobstructed budget 0.85** (`MIN_UNOBSTRUCTED_FRACTION`,
  D-O1-1): the default layout must leave ≥85% of the world
  unobstructed — and the spec records its own correction (O1 §9):
  the default-open set + geometry does *not* meet it. Toolbar +
  chat bar alone cover 16.3% of the Windows-viewport measurement,
  and Friends + Radar at 320 dp each bring the default to 44.2%
  covered (fraction 0.558). The shortfall is open as G-O1-2; the
  85% number is mobile-stated and Joe/design own the Android
  number. Nothing fudges the geometry to hit the threshold.
- **Header strip 48 dp** (`HEADER_STRIP_DP`): the minimum
  interaction target, and the height a minimised panel collapses to.
- **Narrow breakpoint 720 dp** (`NARROW_BREAKPOINT_DP`): WIDE ≥
  720 dp, NARROW below — and Android is phone-first, so the narrow
  rule is the *default* Android path, not an edge case. This is a
  real divergence from this repo's breakpoints (§4.6: Phone <600 dp,
  Foldable 600–839 dp, Tablet ≥840 dp): an Android NARROW viewport
  (e.g. 700 dp) is a design-repo Foldable, and Android WIDE starts
  mid-foldable-band. The O1 model is a port of the PC bridge, not of
  this repo's breakpoints — the two breakpoint systems are recorded
  side by side here, not merged.
- **Minimum world width 240 dp** (`MIN_WORLD_WIDTH_DP`): when the
  two side-dock minima plus 240 exceed the viewport width, the
  RIGHT dock's panels move to FLOATING rather than clipping content;
  floating rects created by that rule cascade by **24 dp**
  (`FLOAT_CASCADE_DP`) so they do not land exactly on top of each
  other.
- **Default-open set** (the only four open at first layout):
  `world_3d` (BASE), `radar` (RIGHT), `chat` (BOTTOM), `friends`
  (LEFT). A closed panel's slot is HIDDEN and it carries no float
  rect; `prevSlot` / `prevFloatRectDp` remember where it lived so
  reopening restores it.
- **Registry: 32 entries on every platform** (A-O1-10) — 21 of this
  repo's 22 screens plus 11 bridge extras. LOGIN is not registered
  (D-O1-4; it has no grid session yet, §4.7) and NEARBY is an alias
  view of RADAR, not a panel (O1 §4.3). The extras — `area_search`,
  `blacklist`, `animation_override`, `poser`, `photo_tools`,
  `material_editor`, `automation`, `text_mode`, `camera`, `voice`,
  `offers` — have no design screen, carry a null code, default to
  FLOATING, closed. They are recorded here as the M10 panel-registry
  item; designing them as HUD surfaces is porting-plan step 11, one
  per cycle.

**O5 switch rules** (`LpLayoutPackSwitcher.kt`, decisions D-O5-1
through D-O5-13 as carried from the Windows spec):

- **Resolve, never throw** (D-O5-6): an unknown pack key resolves
  to `polished`; switching to the already-current pack is a no-op.
- **Per-pack stored state** (D-O5-3): a switch loads the *target*
  pack's stored state. **First use is defaults, never a copy** of
  the current pack (D-O5-4).
- **Palette is orthogonal** (D-O5-7): a switch never changes the
  palette, and an unknown palette key leaves the current palette
  unchanged — the loader never clobbers it.
- **Zen composes** (D-O5-9): switching while Zen is on changes the
  stored geometry under Zen; the visible window stays Zen until Zen
  toggles off.
- **Fail-open, geometry first, theme second** (D-O5-10): the model
  step cannot fail the window; the theme half runs after, and a
  theme failure leaves the persisted geometry valid.
- **Persist is a merge, never an overwrite** (C-O5-7): the store
  holds one namespaced state per pack (`layout.pack.<key>.*`); the
  switching pack's stale keys are dropped first (a panel that
  stopped floating leaves no `floatXdp` behind), every other pack's
  keys survive untouched. A plain overwrite would destroy every
  other pack's stored state on the first switch.
- **Chrome placement is keyed by navChrome NAME, never by pack key**
  (C-O5-5 / V-O5-11), so a future pack lands in the table by
  construction: `BOTTOM_DOCK` → bottom dock, `BOTTOM_TERMINAL` →
  bottom terminal bar, `LCARS_SPLIT_FRAME` → split frame,
  `TOP_PIVOT` → top pivot strip, `LEFT_RAIL` → left rail,
  `BOTTOM_EDITORIAL` → bottom editorial bar, `ORBITAL_HUD` →
  orbital canopy, `COMPACT_DOCK` → compact dock; unknown names fall
  open to the bottom dock. (Android has no movable toolbar component
  to re-parent today, so placement is data the render layer
  consumes, not a move.)
- The switcher is the **model half only** — pure Kotlin, no Compose,
  no Android framework imports, so its vectors run as plain JVM unit
  tests. The UI halves live in the render layer:
  `ViewerHost.setLayout` (persists the layout key) + theme
  recomposition, the header quick-switcher + Settings appearance
  picker calling `switchPack`, and Prefs applying `mergeSave`'s map.
  Android parameters differ from the PC source by the different-
  parameters rule: single-window phone/tablet form factor, touch
  input, safe areas. The status-line note for a switch is
  `Layout: <key>` (with a fallback note when an unknown key fell
  back to `polished`, and a "applies when Zen is off" note while Zen
  is on).

What this section does **not** do: it mints no design packs, changes
no renderer, and touches no palette values. Android's palette maps
are a pre-W1 snapshot missing the `onok` / `onerr` / `onwarn` trio
(C2) — that resync is porting-plan step 13, a separate doc-only
item, and the values fix itself is a design→Android job for the
Android loop, not this repo.

### 4.10 O1 panel registry — the 32 entries (A-list item 11, D260, 2026-12-05)

§4.9 records the O1 geometry and the switch rules; this section
records the other half of the model — the registry itself, the
single source of which panels exist. Source, read fresh this cycle:
`LpLayoutModel.kt` at Linkpoint-Android main
`e59864f6e06c4b12ba9ba0e190a0b72460f01e3e` (1,005 lines, saved at
`hidden_files/android-lplayoutmodel.kt` in the design-check goal) —
the same line count and the same 32 entries as the D242 read, so
§4.9's summary stands and this section is the full record, not a
correction. **Design stays canonical** for the screen set: the
registry is the Android-side panel model, recorded here so the
design side names the same panels with the same ids, codes and
default slots — it mints no panel UI and changes no renderer.

**The entry shape** (`LpPanelDef`, O1 spec §4.1): `id` (the stable
key), `code` (a numeric string, or null — the extras carry none),
`title` (the display name), `defaultSlot` (BASE / LEFT / RIGHT /
BOTTOM / FLOATING / HIDDEN — HIDDEN is a real slot, not an absence),
`allowedSlots`, `defaultOpen`, `minWidthDp` / `minHeightDp` (0
throughout — no panel in the registry carries a minimum size),
`canFloat` / `canClose` / `canMinimise`, `bridgeExtra` (true only
for the 11 extras). State rules that govern every entry: a closed
panel's slot is HIDDEN and it carries no float rect;
`prevSlot` / `prevFloatRectDp` remember where it lived so reopening
restores it (A-O1-3); minimised collapses the panel to its slot's
48-dp header strip (`HEADER_STRIP_DP`, §4.9).

**The 21 registered design screens** (all `bridgeExtra = false`;
every `sideDef` entry floats, closes and minimises unless noted).
The four open at first layout are `world_3d`, `radar`, `chat`,
`friends` — the §4.9 default-open set.

| id | code | title | default slot | open | Design screen |
| --- | --- | --- | --- | --- | --- |
| `world_3d` | 1010 | 3D VIEW | BASE | open | 3D View (B.1) — the only BASE entry; cannot float, close or minimise |
| `radar` | 1020 | RADAR | RIGHT | open | Radar (B.5) |
| `map` | 1030 | MAP | RIGHT | closed | Map (B.6) |
| `teleport` | 1040 | TELEPORT | FLOATING | closed | Teleport (B.11) |
| `parcel` | 1050 | PARCEL | FLOATING | closed | Parcel (B.14) |
| `objects` | 1060 | OBJECTS | RIGHT | closed | Objects (B.13) |
| `chat` | 2010 | CHAT | BOTTOM | open | Chat (B.2) — cannot close |
| `friends` | 2020 | FRIENDS | LEFT | open | Friends (B.4) |
| `groups` | 2030 | GROUPS | LEFT | closed | Groups (B.9) |
| `notices` | 2040 | NOTICES | LEFT | closed | Notices (B.10) |
| `mute_list` | 2050 | MUTE LIST | HIDDEN | closed | Mute List (B.16) |
| `inventory` | 3010 | INVENTORY | RIGHT | closed | Inventory (B.7) |
| `outfits` | 3020 | OUTFITS | RIGHT | closed | Outfits (B.12) |
| `profile` | 3030 | PROFILE | FLOATING | closed | Profile (B.8) |
| `transactions` | 3040 | TRANSACTIONS | FLOATING | closed | Transactions (B.15) |
| `search` | 4020 | SEARCH | FLOATING | closed | Search (B.22) |
| `settings` | 4030 | SETTINGS | FLOATING | closed | Settings (B.17) |
| `cache` | 5010 | CACHE | HIDDEN | closed | Cache (B.18) |
| `diagnostics` | 5020 | DIAGNOSTICS | HIDDEN | closed | Diagnostics (B.19) |
| `offline_grid` | 5030 | OFFLINE GRID | HIDDEN | closed | Offline Grid (B.20) |
| `grid_console` | 5040 | GRID CONSOLE | HIDDEN | closed | Grid Console (B.21) |

The 22nd design screen, **Login, is not registered** (D-O1-4 — it
has no grid session yet, §4.7), and **NEARBY is an alias view of
RADAR, not a panel** (O1 §4.3). The codes read as families by their
hundreds digit — 1xxx world/map, 2xxx comms, 3xxx
inventory/identity, 4xxx find/settings, 5xxx system — and **4010
is unassigned in the source** (the numbering jumps from 3040 to
4020): recorded as observed, not invented, and no design panel
claims it.

**The 11 bridge extras** (`bridgeExtra = true`; every one: code
null, default slot FLOATING, closed, allowed LEFT / RIGHT /
FLOATING / HIDDEN, floats, closes and minimises). They have no
design screen — that is the M10 item. Designing them as HUD
surfaces is porting-plan step 11, one per cycle, in this order:
the four the plan names first, then the rest in registry order.

| id | title | Design status |
| --- | --- | --- |
| `animation_override` | ANIMATION OVERRIDE (AO) | Designed — D261 (first) |
| `poser` | POSER | Designed — D262 (second) |
| `photo_tools` | PHOTO TOOLS | Designed — D263 (third) |
| `material_editor` | MATERIAL EDITOR | Designed — D264 (fourth) |
| `area_search` | AREA SEARCH | Designed — D266 (fifth) |
| `blacklist` | BLACKLIST | Designed — D267 (sixth) |
| `automation` | AUTOMATION | Designed — D268 (seventh) |
| `text_mode` | TEXT MODE | Designed — D269 (eighth) |
| `camera` | CAMERA | Designed — D270 (ninth) |
| `voice` | VOICE | Designed — D271 (tenth) |
| `offers` | OFFERS | Not designed yet — eleventh |

**How the extras are designed when their cycle comes** (the
`hud-system` discipline: one HUD layer above the world, overlays
above the HUD). The extras default to FLOATING in the model, which
is why step 11 designs them as HUD surfaces in this repo — but
they are docked-model panels that float, not in-world attachments,
and the two must not be confused: the mockup's five HUDs (ZHAO II
· AO, Combat Meter, Bento Hands, Dance HUD v4, Vehicle Control) are
worn attachments rendered over the 3D view, with their own picker
and their own defaults (AO + meter on at first layout); no O1
panel is one of them, and the registry's `animation_override` is a
separate panel from the mockup's AO attachment sample — its design
will say how the two relate rather than silently merging them.
What the extras take from the mockup's HUD chrome, once designed:
drag-by-title-bar with the whole-panel clamp (D216), the unified
24×24 min/close chrome (D212), the 44px touch floor, and the
focus-visible ring — the same chrome every floating panel in this
repo already carries. Their default position, size, and contents
are each cycle's own design, recorded in that cycle's section, not
decided here.

#### The AO panel (D261)

The registry's `animation_override` is the **editor** for the
override set the ZHAO II · AO attachment applies — the two are
related, not merged. The attachment stays the compact in-world
control: its first cell is pri while the AO is on, surf2 while off,
so the attachment always shows the live state the panel edits.
Opening the panel does not hide the attachment; both can be open,
and the defaults below are measured so the panel covers no other
panel's close × (the D115 rule).

- **Contents.** One override set, `ZHAO II · Default`, with nine
  slots — Stand (`ZHAO Stand 3`), Walk (`ZHAO Walk 2`), Run
  (`ZHAO Run 1`), Sit (`ZHAO Sit 2`), Ground sit
  (`ZHAO Ground Sit 1`), Fly (`ZHAO Fly 1`), Hover
  (`ZHAO Hover 1`), Fall (`ZHAO Fall 1`), Typing
  (`ZHAO Typing 1`). The set row carries the set name and the AO
  enable switch; each slot row carries its label, its animation
  name, and a 44×44 play button. Playing a slot notifies
  (`Playing <anim>`, the Gestures-sheet precedent — the mockup has
  no avatar to animate) and marks that slot active (pri). The
  enable switch off dims the rows, disables play, and flips the
  attachment's first cell to surf2.
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×156: bar + set row
  + a scrolling slot list (~1.7 rows visible — the scroll is the
  design, the panel stays compact).
- **Default position.** Phone/tablet/desktop `(181, 414)` —
  zero-overlap against all five rendered HUD boxes (dance renders
  to y=412 in vanilla, the fly column starts at y=576). Flip
  `(12, 180)` — the flip scene is 320×404 (measured, not the
  436 the first draft assumed) and holds no 200×156 free
  rectangle with all five HUDs on. Worse, zero-cover is
  impossible at this size: the two default closes sit 154px
  apart (Combat 107, ZHAO 261), 2px short of the 156px panel,
  so every in-scene position covers at least one close ×
  (proven by measurement, D261 recovery). `(12, 180)` sits
  inside the scene (bottom 336) and covers exactly one close,
  the ZHAO attachment's own — the panel edits that attachment,
  so it is the most forgivable one to cover; the other four
  stay reachable, and the panel drags/nudges per D216/D88 to
  reveal it. One more flip close is covered for a different,
  pre-existing reason: Dance HUD v4's close × sits under the
  D250 Gestures chip's count badge on the 320-wide scene,
  whether or not the AO panel is open (proven by the first
  draft's `(12, 276)` run, where the AO panel did not reach
  it) — a D250 follow-up, queued, not fixed here. The first draft's `(12, 276)` was wrong on both
  counts: it overflowed the 404 scene bottom by 28px and
  covered Dance HUD v4's close ×.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the ANIMATION OVERRIDE row is a navigation, not a
  toggle — it opens the panel and closes the picker explicitly in
  both renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239).
- **No Android ground truth.** No AnimationOverride/AO UI exists
  in Linkpoint-Android (checked at the D261 cycle — the android
  seed holds no such surface), so this panel is designed from the
  registry entry + the SL AO convention, not ported.

#### The POSER panel (D262)

The registry's `poser` is the **pose editor** for the avatar — the
panel that holds the avatar in a preset pose. It has no worn
counterpart: there is no poser attachment in the mockup, and the
panel edits nothing another surface shows, so unlike the AO panel
there is no attachment cell to flip. The pose set follows Joe's
Avatar Poser app's convention (poses as data, in the Neutral /
Emote / Action / Combat categories) and the SL poser convention
(a posed avatar holds the pose while frozen, and resumes its AO
animations when released) — not a port of either; no Poser UI
exists in Linkpoint-Android (checked at the D262 cycle — the
android seed holds no such surface).

- **Contents.** One pose set, `Poser · Default`, with eight poses
  — Stand Neutral, Relaxed Lean, Seated Crossed (Neutral), Wave
  Hello, Bow (Emote), Point, Dance Spin (Action), Combat Ready
  (Combat). The set row carries the set name and the FREEZE switch;
  each pose row carries its category, its pose name, and a 44×44
  apply button. Applying a pose notifies (`Posing <pose>`, the
  Gestures-sheet precedent — the mockup has no avatar to pose) and
  marks that pose active (pri). The freeze switch off dims the
  rows, disables apply, and the avatar resumes its AO animations.
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×156: bar + set row
  + a scrolling pose list (~1.7 rows visible — the scroll is the
  design, the panel stays compact).
- **Default position.** Phone/tablet/desktop `(128, 572)` — the
  ONLY free 200×156 pocket on the phone scene with all five HUDs
  on and the AO panel open at its default (181, 414): 2px below
  the AO panel, 2px right of the joystick, 3px left of the fly
  column, covering no close (measured by the D262 probe, not
  guessed). Flip `(0, 116)` — the flip scene is 320×404 and holds
  no free 200×156 rectangle at all, so it covers exactly one
  close, the ZHAO attachment's own — the same single cover the AO
  panel itself takes on flip (D261) — with a 9px margin above the
  Combat/Bento close centres; the panel drags/nudges per D216/D88
  to reveal it. The flip measurement also caught a probe artifact
  worth recording: a close-reachability read taken while the
  device frame sits half off-viewport returns null hits (the
  points are outside the viewport, not covered) — the D262 probe
  scrolls the frame into view before asserting reachability.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the POSER row is a navigation, not a toggle — it
  opens the panel and closes the picker explicitly in both
  renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239).
- **No Android ground truth.** No Poser UI exists in
  Linkpoint-Android (checked at the D262 cycle), so this panel is
  designed from the registry entry + the SL poser convention +
  the Avatar Poser app's pose categories, not ported. Joint-level
  posing (drag-bones / sliders, the Avatar Poser app's other half)
  does not fit a 200×156 floating panel and is not designed here —
  a follow-up, not this cycle.

#### The PHOTO TOOLS panel (D263)

The registry's `photo_tools` is the **photo-setup editor** — the
panel that switches the six post-processing effects on and off. It
has no worn counterpart: there is no photo attachment in the
mockup, and the panel edits the rendered view itself, not a surface
another panel shows. The effect set comes from the linkpoint-base
core model (`PhotoTools.kt` — `PhotoSettings`: depth of field, lens
flare, vignette, black & white, motion blur, shadow distance), not
from a port: no Phototools UI exists in Linkpoint-Android (checked
at the D263 cycle — the android seed holds no such surface), and
the Android drawer the audit traces (`PhototoolsDrawer.kt`,
`cb2c91d2`) was not re-read line by line. The core's
`PhotoSettings.DEFAULT` is everything off / unset — null means the
shell leaves its own default alone, and nothing in the core invents
a Filament value — so the panel starts with all six effects off and
the summaries name the parameters without inventing values. Motion
blur has no Filament 1.81.0 built-in (core survey F293.3); the
setting is carried so a shell can implement it with a custom
post-process material, and the row summary says so rather than
pretending the effect exists.

- **Contents.** One setup, `Photo Tools · Default`, with six
  effects — Depth of Field (focus · aperture · rings · CoC), Lens
  Flare (starburst · ghosts · halo), Vignette (midpoint · roundness
  · feather), Black & White (saturation 0 · colour grade), Motion
  Blur (strength · custom material only), Shadow Distance (shadow
  far · 3 cascades). The set row carries the set name and a RESET
  button; each effect row carries its name, its parameter summary,
  and a switch. Toggling is silent — the switch + the row name
  turning pri is the feedback (the AO enable / POSER freeze
  precedent) — and RESET restores the core `PhotoSettings.DEFAULT`
  (all six off) and notifies (`Photo setup reset`, the apply
  precedent — the mockup has no renderer to retune).
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×156: bar + set row
  + a scrolling effect list (~1.7 rows visible — the scroll is the
  design, the panel stays compact).
- **Chrome fix (D263 probe finding).** The rendered probe caught the
  D76 close-x halo (`[aria-label="Close panel"]::after`, inset -4px 0
  -28px -32px) misbehaving on the registry panels: the halo assumes
  its span is `position:relative` — the worn HUDs carry it inline,
  but the AO / POSER / PHOTO panels' close spans did not, so the
  halo's containing block was the panel itself and the invisible hit
  area was nearly panel-sized, swallowing the next panel's close ×
  (the photo panel's halo covered the POSER close). All three
  panels' min/close chrome now carries `position:relative` in both
  renderers, and RESET is positioned too — its centre sits inside the
  halo's 28px downward spill, so without that a RESET click would
  close the panel instead of resetting.
- **Default position.** Phone/tablet/desktop `(128, 412)` — the
  LAST free 200×156 pocket on the phone scene with all five HUDs
  on and the AO + POSER panels closed: 2px right of the joystick,
  directly below Dance (which ends at y=412), 4px above POSER's
  default, 3px left of the fly column (measured by the D263 probe,
  not guessed). With the AO panel open the photo panel overlaps
  the AO panel's body — the phone scene holds no free 200×156
  rectangle at all with AO + POSER open — but it covers no close:
  the AO close sits at x 352+, the photo panel ends at x 328, and
  the POSER close sits 4px below the photo panel's bottom edge, so
  every close stays reachable and both panels drag/nudge per
  D216/D88 to separate. Flip `(0, 0)` — the top-left corner
  pocket: the 320×404 flip scene holds no free 200×156 rectangle
  at all, so it covers exactly one close, Combat Meter's (a
  display meter with no editor behind it — the least-used close on
  the flip scene); ZHAO, Bento, Dance and Vehicle closes stay
  reachable, and the panel drags/nudges per D216/D88 to reveal it.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the PHOTO TOOLS row is a navigation, not a toggle —
  it opens the panel and closes the picker explicitly in both
  renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239).
- **No Android ground truth.** No Phototools UI exists in
  Linkpoint-Android (checked at the D263 cycle), so this panel is
  designed from the registry entry + the base core `PhotoTools`
  model, not ported. Per-effect parameter editing (sliders for
  focus distance, aperture, halo radius and the rest) does not fit
  a 200×156 floating panel and is not designed here — the summaries
  name the parameters; numeric editing is a follow-up, not this
  cycle. The snapshot/readback seam for taking the photo itself has
  no core contract yet (per `PhotoTools.kt`) — the panel edits the
  setup, it does not take the photo.

#### The MATERIAL EDITOR panel (D264)

The registry's `material_editor` is the **material editor** — the
panel that edits the PBR material of the selected face. It has no
worn counterpart: there is no material attachment in the mockup,
and the panel edits the rendered surface itself, not a surface
another panel shows. The factor set comes from the linkpoint-base
core model (`GltfMaterial.kt` — `GltfMaterial`: baseColorFactor,
metallicFactor, roughnessFactor, emissiveFactor, alphaMode,
alphaCutoff, doubleSided, the five `TextureSlot`s), not from a
port: no Material Editor UI exists in Linkpoint-Android (checked
at the D264 cycle — the android seed holds no such surface), and
the base holds the model only. The panel edits the mockup's only
standalone material asset, the Brass PBR from the upload studio
(`brass-pbr.json`: baseColor 0.72 / 0.55 / 0.26 / 1.00, metallic
1.00, roughness 0.35, OPAQUE) — the mockup has no live selection
wiring to a renderer, so a live shell would bind the panel to the
selected face's resolved material (base asset → override →
sDefault, `ResolvedPbr`) and the per-face override path (0x4175)
is not modelled here.

- **Contents.** One material, `Brass · PBR`, with eight rows —
  Metallic (stepped select 0.00–1.00 in 0.05 steps, starting
  1.00), Roughness (same steps, starting 0.35), Base Color
  (display: swatch + `#B88C42`, the 0.72 / 0.55 / 0.26 factors),
  Emissive (display: none · 0, 0, 0), Alpha Mode (select
  OPAQUE / MASK / BLEND, starting OPAQUE), Alpha Cutoff (stepped
  select 0.00–1.00 in 0.05 steps, starting 0.50 — offered only
  while the mode is MASK, the A6 shadow-scale gate precedent),
  Double-Sided (switch, starting off), Textures (display: 5
  slots · none set — base, normal, metallic-roughness, emissive,
  occlusion). The 0.05 factor steps exist so the Brass roughness
  0.35 is representable exactly; a 0.25 grid could not hold it.
  Metallic is binary in practice (0 dielectric, 1 metal) but the
  core clamps [0, 1] and transition pixels use in-betweens, so the
  full range is offered and the row summary steers to the ends.
  Factor changes are silent — the select shows the value (the
  AO/POSER set-row precedent). The set row carries the material
  name and a RESET button; RESET restores the glTF spec defaults
  (the `GltfMaterial()` defaults — baseColor white 1, 1, 1, 1,
  metallic 1.00, roughness 1.00, emissive black, OPAQUE, cutoff
  0.50, single-sided, no textures — which round-trip to the empty
  glTF object) and notifies (`Material reset to defaults`). RESET
  touches only the five editable factors; base colour, emissive
  and textures are display-only and are not reset by it. Base
  colour, emissive colour and texture assignment are not editable
  in this panel — a colour picker surface is a follow-up, not
  this cycle (the POSER joint-level-posing precedent).
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×156: bar + set row
  + a scrolling factor list (~1.7 rows visible — the scroll is the
  design, the panel stays compact). The min/close chrome carries
  `position:relative` (the D263 halo fix), and RESET is positioned
  too, for the same reason.
- **Default position.** Phone/tablet/desktop `(0, 312)` — the
  best zero-close pocket on the phone scene with all five HUDs on
  and the AO + POSER + PHOTO panels open (measured by the D264
  probes, not guessed): it covers ZERO closes (the D115 rule) and
  is completely free at first layout (only ZHAO + Combat on),
  stacking exactly under ZHAO, which ends at y=312. The cost is
  body overlap — Dance HUD v4's body (65%), the AO panel's left
  edge, the PHOTO panel's left edge, and Vehicle Control's bottom
  edge (288 px²) — 13,986 px² in all — because the phone scene
  holds no free 200×156 rectangle at all with AO + POSER + PHOTO
  open; every close stays reachable and the panels drag/nudge per
  D216/D88 to separate. Flip `(120, 0)` — the
  top-right corner pocket: the lowest-overlap flip position
  (8028 px²); it covers exactly the Combat + Bento closes on the
  320×404 flip scene. The two
  single-close flip positions coincide with PHOTO's (0, 0) and
  POSER's (0, 116) defaults, which would bury those panels, so
  the corner is the least-bad seat; both covered closes belong to
  worn HUDs, and the panel drags/nudges per D216/D88 to reveal
  them.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the MATERIAL EDITOR row is a navigation, not a
  toggle — it opens the panel and closes the picker explicitly in
  both renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239).
- **No Android ground truth.** No Material Editor UI exists in
  Linkpoint-Android (checked at the D264 cycle), so this panel is
  designed from the registry entry + the base core `GltfMaterial`
  model, not ported.

#### The AREA SEARCH panel (D266)

The registry's `area_search` is the **area search** — the panel
that finds things in the region around the avatar, the Firestorm
Area Search convention: a name filter, an Objects/Avatars filter,
and results by distance with a teleport action per result. It is
not the Search screen (`search`, code 4020, B.22): that screen
searches the whole grid (people, places, groups); this panel
searches the region the avatar stands in, by name and distance.
It has no worn counterpart — no area-search attachment exists —
and it edits nothing; it is a finder, and its only action is
teleport. The sample set is the mockup's own nearby entities
(the TARGETS picker entries, the inventory tile names, Ruth
Resident the chat sender): 8 results, 3 avatars + 5 objects,
sorted nearest first (Brass texture 5 m … Roof Access Door
26 m) — distances are sample values, and the list keeps the
SL distance order.

- **Contents.** A search row (search icon + text field,
  placeholder "Search nearby…", substring match on the name,
  case-insensitive), a filter row (three segmented buttons —
  ALL / OBJECTS / AVATARS, 44px, the active one pri), and a
  scrolling results list. Each result row carries a kind icon
  (box for an object, user for an avatar), the name, the distance
  ("12 m"), and a 44×44 TP button (tonal sec2, pri once the row
  is selected). Tapping a row selects it — its name turns pri and
  its TP button turns pri; tapping TP notifies (`Teleporting to
  <name>`, the Gestures-sheet precedent — the mockup has no
  avatar to move). The filter and the query compose: the list
  shows only results matching both, and a selection that falls
  out of the filtered list clears itself. An empty result shows
  "No matches nearby" (display-only, 44px). The panel is the
  first one with a text field, so its drag/nudge handlers stand
  down when the event starts in the search field: `hudDrag`'s
  `preventDefault` would steal input focus, and `hudNudge`'s
  would steal the caret arrows. The guard lives in the panel's
  own handlers, not in the shared `hudDrag`/`hudNudge` — the
  other panels have no fields to protect. Focus in the field sets
  the global `textEntry` state (the `focusin` sync), so on flip
  RSK cancels the edit first (the D239 rule) instead of popping
  the screen.
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×232 — taller than
  the 200×156 panels, because a search panel needs a search row +
  filter row + a visible results list: bar + search row + filter
  row + a scrolling list 86px tall — one full 44px row with a 42px
  peek of the second (measured; the two-full-rows sketch was wrong).
  The min/close chrome carries
  `position:relative` (the D263 halo fix).
- **Default position.** Phone/tablet/desktop `(0, 512)` — the
  best zero-close pocket on the phone scene with all five HUDs on
  and the AO + POSER + PHOTO + MATERIAL panels open (measured by
  the D266 probe, not guessed): it covers ZERO closes (the D115
  rule) and ends exactly at the scene bottom (744). The cost is
  body overlap only — POSER 11,232 + joystick 12,544 + PHOTO
  4,032 + AO 1,102 px² (28,910 px² in all) — because the phone
  scene holds no free 200×232 rectangle at all with four panels
  open; every close stays reachable and the panels drag/nudge per
  D216/D88 to separate. Flip `(0, 0)` — the top-left corner: the
  320×404 scene holds no zero-close 200×232 rect at all, so it
  covers exactly one close, Combat Meter's (the PHOTO panel's own
  flip cover), at the lowest overlap of any single-cover position
  (11,972 px²). Both covered closes belong to worn HUDs, and the
  panel drags/nudges per D216/D88 to reveal them.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the AREA SEARCH row is a navigation, not a
  toggle — it opens the panel and closes the picker explicitly in
  both renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239).
- **No Android ground truth.** No Area Search UI exists in
  Linkpoint-Android (checked at the D266 cycle — the android seed
  holds no such surface), so this panel is designed from the
  registry entry + the SL Area Search convention, not ported.

#### The BLACKLIST panel (D267)

The registry's `blacklist` is the **mute / block list** — the
panel that edits the list of residents and objects whose text,
voice, particles and sounds the viewer suppresses, the SL
mute/blacklist convention. It is the floating HUD form of the
Mute List screen (`mute_list`, code 3040): that screen is the
static record — six blocked entries, three residents and three
objects, with their mute scope and date — and this panel edits
the session's working copy of the same six. It has no worn
counterpart — no blacklist attachment exists. The sample set is
the screen's own data, verbatim: Griefing Spambot 9000
("Muted text, voice & gestures · Sep 14"), Rezday Confetti Bot
("Muted text & particles · Sep 09"), Marrow Ashdown ("Muted
voice only · Aug 28"), Noisy Emitter Prim ("Muted object
sounds · Sep 11"), Annoying Vendor Script ("Muted chat spam ·
Sep 02"), Roadside Ad Board ("Muted chat spam · Aug 30").

- **Contents.** A count line (the Mute List screen's own header
  copy, recomputed from what is left — "6 blocked · 3 residents
  / 3 objects", falling to "Nobody blocked" when the last entry
  is unmuted), a filter row (three segmented buttons — ALL /
  RESIDENTS / OBJECTS, 44px, the active one pri), and a
  scrolling entries list. Each row carries a kind icon
  (volume-x for a resident, box for an object), the name, the
  mute scope + date ("Muted text, voice & gestures · Sep 14"),
  and a 44px UNMUTE button (tonal sec2). Rows are inert —
  UNMUTE is the only action: tapping it removes the row from
  the panel's working copy and notifies (`Unmuted <name>`, the
  Mute List screen's exact copy — the mockup has no grid mute
  to actually clear). The filter applies to what is left, so
  unmuting the last resident under RESIDENTS shows "No blocked
  residents", and unmuting all six shows "Nobody blocked"
  (display-only, 44px). The panel has no text field, so no
  D266 drag/nudge guard is needed — the shared `hudDrag` /
  `hudNudge` run unguarded here, as on the other panels.
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×244 — bar ~32 +
  set row 28 + filter row 52 + a scrolling list 132px tall,
  exactly 3 full 44px rows; the count line carries the "more
  below" signal, since the AREA SEARCH peek (a 42px second row)
  does not fit at this size. The min/close chrome carries
  `position:relative` (the D263 halo fix).
- **Default position.** Phone/tablet/desktop `(0, 0)` and flip
  `(0, 0)` — the top-left corner, the same seat on both: it
  covers exactly one close, Combat Meter's, at the lowest
  overlap of any single-cover position at this size (10,916 px²
  phone — Combat Meter 5,796 + Bento Hands 4,400 + Vehicle
  Control 720 — and 13,604 px² flip, the same three plus the
  joystick 2,688). The tablet leg covers the same single close,
  Combat Meter's, at the same 10,916 px² — the tablet scene lays
  the three worn HUDs out at the same offsets (measured live by
  the D267 probe; the D267 measure did not cover tablet). The
  phone scene holds no zero-close 200×244
  rect at all with all five sibling panels open; the (0, 0)
  corner wins outright — every neighbouring position covers the
  same close at a higher overlap (measured by the D267 probe,
  not guessed). The covered close belongs to a worn HUD, and the
  panel drags/nudges per D216/D88 to reveal it.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the BLACKLIST row is a navigation, not a
  toggle — it opens the panel and closes the picker explicitly in
  both renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239). Back/RSK does not close it
  either — the registry panels are not in the `goBack` chain,
  the same as its five siblings; the close × is the dismiss path.
- **Divergence, recorded not hidden.** The panel edits the
  session's working copy; the Mute List screen (vanilla cards)
  and the React Block & Mute Manager (local state, with UUIDs,
  per-channel flags and a SOUNDS category the panel does not
  carry) are separate records and do not yet reflect panel
  unmutes. Unifying the three surfaces into one store is a
  queued follow-up, not decided here — the panel, the screen
  and the manager agree on the six names, scopes and dates, and
  that agreement is the contract this cycle asserts.
- **No Android ground truth.** No mute / blacklist UI exists in
  Linkpoint-Android (checked at the D267 cycle — the android
  seed holds no such surface; the only "mute" hits are a Mutex
  name and an HTTP error string), so this panel is designed from
  the registry entry + the mockup's own Mute List sample data +
  the SL mute/blacklist convention, not ported.

#### The AUTOMATION panel (D268)

The registry's `automation` is the **rule set that answers offers
and presence on the avatar's behalf** while the avatar is away or
busy — the SL auto-accept / auto-away convention (Firestorm's
auto-accept teleport, inventory, group and friend offers, its
auto-reply while away, and its auto-away on idle). The core
already accepts offers manually (`ViewerSession.acceptOffer` for
Lure / Friendship / Inventory `PendingOffer`s) — this panel is
the automatic half of that same surface, one rule per offer kind.
It has no worn counterpart — no automation attachment exists —
and it edits session rules, not a list: there is nothing to
unmute, unlist, or reset per rule, only on and off.

- **Contents.** A set row (`Automation · Default`) carrying the
  master enable switch, a count line, and a scrolling rules list
  of six toggles. The rules, in panel order:
  TELEPORT OFFERS ("friends' lures accept themselves"),
  INVENTORY OFFERS ("items from friends accept themselves"),
  GROUP INVITATIONS ("group invites accept themselves"), FRIEND
  REQUESTS ("friend requests accept themselves"), AWAY REPLY
  ("IMs get your away reply while away" — the autoresponse the
  Notices empty state already names: "Autoresponse stays on
  while you are away"), AUTO-AWAY ("away after 10 minutes
  idle"). The count line reads "N of 6 rules on" while the master
  is on and "Automation off" while it is off. The master is the
  validation gate (the workflow-automation lens: one gate for the
  whole rule set) — a rule toggle is a no-op while the master is
  off, in the action and (React) via the switch's disabled state,
  and master off dims the rows to 0.55 (the AO enable precedent).
  Toggling a rule is silent (the PHOTO TOOLS precedent): the
  switch + the row name turning pri is the feedback. Rules start
  OFF under a master that starts ON — auto-accept is opt-in,
  because silently accepting offers is a griefing vector; the
  count reads "0 of 6 rules on" at first layout.
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×232 — bar ~32 +
  set row 56 (44 min-height + 12 padding) + count line 28 + a
  scrolling list 112px tall, ~2.5 rows visible; the count line
  carries the "more below" signal (the BLACKLIST precedent). The
  min/close chrome carries
  `position:relative` (the D263 halo fix). The panel has no text
  field, so no D266 drag/nudge guard is needed — the shared
  `hudDrag` / `hudNudge` run unguarded here, as on the other
  panels.
- **Default position.** Phone/tablet/desktop `(192, 108)` and flip
  `(0, 0)` — measured by the D268 probe, not guessed. The phone
  scene holds no zero-close 200×232 rect at all with all six
  sibling panels open; (192, 108) covers exactly one close,
  Vehicle Control's, at the lowest overlap of any single-cover
  position (20,364 px² — Bento Hands 8,624 + Vehicle Control
  9,900 + Dance HUD v4 528 + MATERIAL EDITOR 224 + BLACKLIST
  1,088). At first layout, with only ZHAO II · AO and Combat
  Meter on, the same seat is completely free and covers zero
  closes (ZHAO ends at x=160, Combat at x=138; the panel starts
  at x=192). With all six siblings open, Combat Meter's close is
  already covered by the BLACKLIST panel at (0, 0) before
  AUTOMATION opens — Vehicle Control's is the single NEW cover
  the panel adds, measured against that baseline. Flip (0, 0)
  covers exactly one close, Combat
  Meter's, at 11,972 px² (Combat 5,796 + Bento Hands 4,400 +
  Vehicle Control 432 + joystick 1,344). The tablet leg covers
  the same single new close, Vehicle Control's, at the same 20,364
  px² — the tablet scene lays the worn HUDs and the sibling
  panels out at the same offsets, and Combat Meter's close is
  already covered by BLACKLIST there too (measured live by the D268
  probe). The covered close belongs to a worn HUD, and the panel
  drags/nudges per D216/D88 to reveal it.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the AUTOMATION row is a navigation, not a
  toggle — it opens the panel and closes the picker explicitly in
  both renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239). Back/RSK does not close it
  either — the registry panels are not in the `goBack` chain,
  the same as its six siblings; the close × is the dismiss path.
- **Divergence, recorded not hidden.** The away reply's message
  text has no editor here — the rule only switches the reply on
  and off; where the message itself is composed is a follow-up
  (the Notices / profile surface owns it). The AUTO-AWAY idle
  threshold (10 minutes) is fixed in this panel, not a stepped
  select — a threshold control is a follow-up, not this cycle.
- **No Android ground truth.** No automation UI exists in
  Linkpoint-Android (checked at the D268 cycle — the android
  seed holds no such surface; the only "auto" hits are
  `AutoMirrored` icons, and `acceptOffer` is a manual session
  call with no auto setting), so this panel is designed from the
  registry entry + the SL auto-accept / auto-away convention, not
  ported.

#### The TEXT MODE panel (D269)

The registry's `text_mode` is the **U-60 Radegast text-only mode
surface** — the client that never fetches what it cannot show.
Its ground truth is real, not conventional: the core
`TextModeSettings.noAssetFetch` (linkpoint-base
`core/mode/TextModeSettings.kt`) is the one session option that
gates the downloads, and the PC shell's `TextModePanel`
(linkpoint-pc `TextMode.kt`) is the verb UI over the live session.
The panel ports that surface into the design repo's floating-panel
chrome; it mints no new session semantics. It has no worn
counterpart — no text-mode attachment exists — and it edits a
session gate + issues verbs, not a list: there is nothing to
unmute, unlist, or reset, only the gate and the verbs.

- **Contents.** A set row (`Text Mode · Default`) carrying the
  no-asset-fetch gate switch, a status line, and a scrolling body
  of three sections. The gate is the core's `noAssetFetch`: ON
  skips every scene-asset download (textures, meshes, materials,
  animations, sounds, gestures). It starts OFF — fail-safe, the
  core's parse fails safe to false, so a corrupt settings file
  can never silently blind the client. The gate gates DOWNLOADS
  only (D60.4): ObjectUpdate still flows into the SceneStore, so
  the nearby list stays live with the gate on, and the status
  line says so when the gate flips ("No asset fetch on — nearby
  list stays live."). NEARBY OBJECTS: the three non-avatar
  objects from the scene store (the PC panel's `refreshObjects`
  filters `!isAvatar`), each row its name + `object <localId> —
  (x, y, z)` (the PC `formatObjectRow` shape; the name is what
  the ObjectName cap supplies), selectable, the first selected
  at first layout so the verbs work immediately (the PC panel
  has no default selection — a mockup choice, recorded). The
  verb row is TOUCH / GRAB / RELEASE and the nudge row is −X /
  +X / −Y / +Y in 0.5 m steps. Touch is tap (grab + de-grab,
  the libomv ClickObject shape); Grab holds one object at a time
  (a second Grab is refused, never stacked — "Already holding
  object N — release it first."); the held row carries a HELD
  tag; nudge without a hold reports "Grab an object first —
  there is nothing to move." and the buttons stay enabled, the
  PC panel's shape. The surface is always ZERO — text mode has
  no pick, so it never invents UV data. Object-sit has NO verb
  (spec §13 gap G7) and is not offered. LANDMARKS: the two
  sample landmarks (Home — Da Boom; Bay City — Hollywood
  <112, 44, 51>), a name field + CREATE (the PC rule: the
  Landmarks folder must be known and the name non-blank — the
  mockup's folder is known, so an empty name reports "Give the
  landmark a name first."), and TELEPORT TO LANDMARK for the
  selected landmark. Creating appends the landmark (ids
  created1, created2…) and selects it. GESTURES + ANIMATIONS: a
  gesture-item UUID field + PLAY, an animation UUID field +
  START / STOP, and STOP ALL ANIMATIONS (the Radegast pulse).
  A malformed UUID reports "That is not an inventory item
  UUID." / "That is not an animation UUID." (the PC panel's
  `parseUuidOrNull` contract). Every verb result lands in the
  status line (the PC panel's `onStatus` / ViewerNotice
  contract — the panel never invents its own error text for a
  failed verb), so the status line is `role="status"`
  `aria-live="polite"` (the screen-reader lens: results are
  announced in DOM order, every control named, no reordering
  via CSS).
- **Chrome.** The HUD contract from §4.10 above: drag-by-title-bar
  with the whole-panel clamp (D216), keyboard nudge (D88),
  24×24 minimise + close (D212), 44px rows, focus-visible ring.
  Minimise collapses to the bar alone (the registry's 48-dp header
  strip, rendered as the bar). The panel is 200×360 — bar ~32 +
  set row 56 (44 min-height + 12 padding) + status line 28 + a
  244px scrolling body that shows exactly the whole NEARBY
  OBJECTS section at rest (label 24 + 3 rows 132 + verb row 44 +
  nudge row 44); landmarks + gestures scroll below (the
  BLACKLIST / AUTOMATION precedent). The min/close chrome carries
  `position:relative` (the D263 halo fix). The panel HAS text
  fields (landmark name, two UUIDs), so the D266 drag/nudge
  guard applies — drag and nudge stand down when the event
  starts in an input.
- **Default position.** Phone/tablet/desktop `(0, 384)` and flip
  `(0, 0)` — measured by the D269 probe, not guessed. The phone
  scene holds no zero-close 200×360 rect at all with all seven
  sibling panels open; (0, 384) covers exactly one close, AREA
  SEARCH's, at the lowest overlap of any single-cover position
  (104,196 px² — Dance HUD v4 3,024 + ANIMATION OVERRIDE 2,964 +
  POSER 11,232 + PHOTO TOOLS 11,232 + MATERIAL EDITOR 16,800 +
  AREA SEARCH 46,400 + joystick 12,544). At first layout, with
  only ZHAO II · AO and Combat Meter on, the same seat covers
  zero closes (ZHAO ends at y=312, Combat at y=142; the panel
  starts at y=384) — it does overlap the joystick body (12,544
  px²), a scene control reachable by dragging/nudging the panel.
  Flip (0, 0) covers two closes, ZHAO's + Combat Meter's, at
  37,580 px² — the measured minimum for a 360-tall panel on the
  404-tall flip scene; no one-cover position exists. The covered
  closes belong to worn HUDs, and the panel drags/nudges per
  D216/D88 to reveal them.
- **Open path.** The HUD picker's LAYOUT PANELS section (below
  WORN HUDS): the TEXT MODE row is a navigation, not a toggle —
  it opens the panel and closes the picker explicitly in both
  renderers. It does not join `hudOn`/`HUDS`, and it does not
  count in the picker button's HUD badge. Escape does not close
  it (it is a persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the close ×
  is D-pad reachable on flip (D239). Back/RSK does not close it
  either — the registry panels are not in the `goBack` chain,
  the same as its seven siblings; the close × is the dismiss path.
- **Divergence, recorded not hidden.** The landmark create form
  has a name field only — the PC panel also takes a description,
  which this panel omits; a description field is a follow-up,
  not this cycle. The PC panel's object list refreshes from the
  live scene snapshot; the mockup's three rows are sample data
  (localIds + positions), and REFRESH is not a button here — the
  list is the scene store's current content as the mockup
  renders it. The full text shell (six Radegast tabs, two menus,
  the WinUI text-mode window) is the U-60 follow-up, not this
  panel — this panel is the floating verb surface, not the shell.
- **Android ground truth.** No text-mode UI exists in
  Linkpoint-Android (checked at the D269 cycle — the android
  seed holds no such surface; the registry entry is the only
  trace), so the panel is ported from the base core setting +
  the PC shell panel, not from Android. The base core setting
  and the PC panel agree on the shape (one gate + three verb
  families + the status-line contract), so no contradiction
  needed resolving.

#### The CAMERA panel (D270)

The registry's `camera` is the **editor** for the camera the
CAM HUD drives — the two are related, not merged. The CAM HUD
stays the compact in-world control: the 24×24 orbit grid
(▲ ▼ ◄ ►, pitch ±10 clamped −70..+70, heading ±15) plus the
ORB/LOOK mode button in the floater taskbar (desktop only,
D119). The panel edits the same state with full readouts; it
does not hide the HUD, and both can be open — the HUD's mode
button and the panel's pills always agree, because they write
the same `cCam`.

- **Contents.** One set, `Camera · Default`, with four rows.
  The set row carries the set name and a RESET button, which
  restores the full default framing (ORBIT / 214° / 0°) and
  notifies `Camera Reset` — the HUD's ↺ restores heading +
  pitch only, and keeps that behaviour. The mode row carries
  two segmented pills, ORBIT and MOUSELOOK (44px, active =
  pri). The heading row reads the live heading, normalised
  0–359 with the region readout's three-digit format
  (`214°`), with −15 / +15 nudge buttons (the HUD's exact
  steps; heading accumulates without bound, like the HUD).
  The pitch row reads the live pitch with the region
  readout's tag (`0° · LVL`, DN above +2, UP below −2), with
  −10 / +10 nudge buttons clamped −70..+70 (the HUD's exact
  steps and clamp). All four rows are 44px; the body is fixed
  height, no scroll.
- **Target.** The avatar — the mockup's camera orbits the
  avatar, and no other target exists in the mockup, so there
  is no target picker. This is the skill's one authoritative
  target (build-game-camera-controls), not a choice the panel
  offers. Reduced motion is inherited: the parallax already
  zeroes under `prefers-reduced-motion`, and the panel adds
  no motion of its own.
- **Not designed.** There is no zoom control: no
  zoom/distance state exists in either renderer, so a zoom
  slider would be dead — the skill's zoom-range item is
  unimplementable against the mockup's camera, which moves
  by orbit steps and drag-to-look only. A zoom needs a
  camera-distance state first, which is a follow-up, not
  this panel.
- **Chrome.** The HUD contract from §4.10 above:
  drag-by-title-bar with the whole-panel clamp (D216),
  keyboard nudge (D88), 24×24 minimise + close (D212, with
  the D263 `position:relative` halo fix), 44px rows,
  focus-visible ring. Minimise collapses to the bar alone
  (the registry's 48-dp header strip, rendered here as the
  bar alone). The panel is 200×232.
- **Defaults, measured (d270-measure.cjs).**
  Phone/tablet/desktop (192, 512): covers exactly one
  close, POSER's, at the lowest overlap (51,090 px²) of any
  single-cover 200×232 seat with all eight sibling panels
  open — the phone scene holds no zero-close rect; at first
  layout (only ZHAO + Combat on) the same seat is free.
  Flip (0, 0): covers exactly one close, Combat Meter's
  (11,972 px², the D268/D269 flip seat).
- **Open path** (below the HUD picker's LAYOUT PANELS section,
  after TEXT MODE): the CAMERA row is a navigation, not a
  toggle — it opens the panel and closes the picker
  explicitly in both renderers. It does not join
  `hudOn`/`HUDS`, and it does not count in the picker
  button's HUD badge. Escape does not close it (it is a
  persistent panel, not a modal); the close ×, the minimise
  button, and the picker row close it, and the close × is
  D-pad reachable on flip (D239). Back/RSK does not close it
  either — the registry panels are not in the `goBack` chain,
  the same as its eight siblings; the close × is the dismiss
  path.
- **Android ground truth.** No camera panel UI exists in
  Linkpoint-Android (checked at the D270 cycle — the android
  seed's WorldRenderer holds no orbit/mouselook/flycam
  strings, and no camera panel UI), so the panel is designed
  from the mockup's own camera model + the SL
  orbit/mouselook convention + the
  build-game-camera-controls skill, not ported.
- **Follow-up, queued not fixed.** The movement pad's cam
  button reads MOUSE in vanilla and FREE in React for the
  same MOUSELOOK mode — a naming drift in the shared mode
  label, noticed while wiring the panel's mode pills to the
  same state; the panel itself reads ORBIT / MOUSELOOK in
  both renderers.

#### The VOICE panel (D271)

The registry's `voice` is the **editor** for the voice state the
VoiceChatBar drives — the two are related, not merged. The bar stays
the compact control: the mode chip (MUTED / SPEAKING / PTT READY),
the channel name, the five wave bars, and the PTT hold button (or the
quick MUTE/UNMUTE switch outside PTT). The panel edits the same state
with full readouts; it does not hide the bar, and both can be open —
the bar's chip and the panel's pills always agree, because they write
the same `voiceMode` / `voicePttHeld` (React) and `cVoiceMode` /
`cVoicePtt` (vanilla). The bar's local mode state was lifted into
useAppState this cycle so the sharing is real, not assumed. Vanilla
has no bar — the panel is its only voice editor there; porting the bar
to vanilla is a follow-up, queued not fixed.

- **Contents.** One set, `Voice · Default`, with four rows. The set
  row carries the set name and a RESET button, which restores the
  default mic state (MUTED, hold cleared) and notifies
  `Microphone muted` — the bar's exact mute words. The mode row
  carries three segmented pills, MUTED / OPEN MIC / PTT (44px,
  active = pri); picking a mode clears a stale hold. The channel row
  carries the live channel name — `Spatial Voice · Heliotrope` on
  Local, `Direct Voice · <name>` on IM, `Group Voice · <name>` on
  Group — following the Chat tab through the shared
  `voiceChannelName`, plus the state label (SPEAKING / PTT READY /
  MUTED, in ok / warn / err) and the bar's five wave bars
  ([8, 14, 11, 16, 7], silent bars at 3px). The PTT row carries a
  full-width HOLD TO TALK button (44px); it is disabled outside PTT
  mode, and while held it marks the mic speaking (pointer / keyboard
  hold — pointer events, because the panel's own drag listens on
  pointerdown and its preventDefault would swallow the compatibility
  mouse events). All four
  rows are 44px; the body is fixed height, no scroll.
- **Channel.** The channel is the Chat tab's voice channel — the Chat
  tab owns it, so there is no channel picker in the panel. The
  speaking label is the bar's derived state (open mic, or PTT while
  held); there is no live speech detection in the mockup.
- **Not designed.** There is no mic-level slider: no AudioEnergy
  state exists in either renderer, so a slider would be dead — the
  bars are the bar's fixed-height visual, driven by speaking state
  only (the D270 zoom lesson). There is no speaker-volume control:
  no per-channel volume state exists, and master volume lives in
  Settings › Sound & voice, shared. There is no participant speech
  list: the Chat roster's `voice` flags mean "has voice", not
  "speaking now". Mic permission is a platform concern, not a panel
  control: Android needs RECORD_AUDIO and iOS needs
  NSMicrophoneUsageDescription before joining an audio channel (the
  skill's step 7); the mockup assumes granted.
- **Chrome.** The HUD contract from §4.10 above:
  drag-by-title-bar with the whole-panel clamp (D216),
  keyboard nudge (D88), 24×24 minimise + close (D212, with
  the D263 `position:relative` halo fix), 44px rows,
  focus-visible ring. Minimise collapses to the bar alone
  (the registry's 48-dp header strip, rendered here as the
  bar alone). The panel is 200×232.
- **Defaults, measured (d271-measure.cjs).**
  Phone/tablet/desktop (0, 28): covers exactly one
  close, Combat Meter's, at the lowest overlap (57,196 px²)
  of any single-cover 200×232 seat with all nine sibling
  panels open — the phone scene holds no zero-close rect;
  ZHAO's close at y=261 clears the panel bottom (260) by
  1px. Overlap bodies: BLACKLIST 43,200 + Combat Meter
  5,796 + Bento Hands 4,400 + ZHAO II · AO 1,480 +
  AUTOMATION 1,216 + Vehicle Control 1,104. At first
  layout (only ZHAO + Combat on) the same seat is free.
  Flip (0, 0): covers exactly one close, Combat Meter's
  (11,972 px², the D268/D269/D270 flip seat).
- **Open path** (below the HUD picker's LAYOUT PANELS section,
  after CAMERA): the VOICE row is a navigation, not a
  toggle — it opens the panel and closes the picker
  explicitly in both renderers. It does not join
  `hudOn`/`HUDS`, and it does not count in the picker
  button's HUD badge. Escape does not close it (it is a
  persistent panel, not a modal); the close ×, the
  minimise button, and the picker row close it, and the
  close × is D-pad reachable on flip (D239). Back/RSK does not close it
  either — the registry panels are not in the `goBack` chain,
  the same as its nine siblings; the close × is the dismiss
  path.
- **Android ground truth.** No voice panel UI exists in
  Linkpoint-Android (checked at the D271 cycle — the android
  seed holds only the voice caps, ParcelVoiceInfoRequest /
  ProvisionVoiceAccountRequest in Caps.kt, plus a
  voice-config login flag; no Vivox/WebRTC UI, no voice
  panel), so the panel is designed from the mockup's own
  voice model + the SL voice convention (Vivox
  spatial/group/direct channels, PTT/open-mic) + the
  setup-vivox-voice-chat skill, not ported.
- **Follow-up, queued not fixed.** Vanilla has no VoiceChatBar
  (React-only) — porting the bar to vanilla so both renderers
  carry the compact voice control is the next voice item, not
  this panel.

### 4.11 Button system — taxonomy, floors, rows, and the Block rework (B1, D275, 2026-12-06)

Joe's Dec 6 button-overhaul order ("Review ALL the buttons in
Linkpoint Android and design a better UI for them") worked
design-first: the Android inventory is
`button-audit.md` in the design-check goal (571 extracted call
sites over 59 UI files at Linkpoint-Android main
`e59864f6`, independent grep 607 — the extractor missed
`FilledTonalIconButton` and some multi-line forms), and this
section is the design it lands as. The design side had no button
taxonomy before it: React's only shared primitive is
`KInteractive` — keyboard Enter/Space handling, disabled state,
`aria-label`, `role` — a behaviour wrapper with no variant and no
size, `KButton` is a re-export of it, and vanilla has no named
button classes at all, so every button in both renderers is an
ad-hoc inline style. The taxonomy below is canonical for both
renderers; the renderers adopt it one component at a time, which
is the follow-up, not this section. The skill lens is
`component-library-patterns`: tokens as the single source of
truth, composition over prop explosion, one variant taxonomy with
an accessibility contract (keyboard nav + ARIA + contrast), and
its anti-patterns — token-less hardcoded values, prop explosion —
are what this section is written against.

**The classes** (one size, six variants; danger is a treatment,
not a class). A button is `KButton` + variant + an optional icon
slot; no per-variant props beyond variant / icon / disabled —
the skill's composition rule, not a ten-prop component. There is
no sm/md/lg: the design has one floor and one visual language,
and a small visual gets the halo treatment instead of a smaller
hit area (the D36 switch precedent).

| Design class | Android class (sites) | Use — the one job it does |
| --- | --- | --- |
| `primary` | `Button` (132) | The one commit action per surface — CONNECT, SAVE, SEND in its filled form. pri bg, onpri text. |
| `tonal` | `FilledTonalButton` (18) | The secondary commit — a real action that is not the surface's one commit. sec2 bg, onsec2 text. |
| `outline` | `OutlinedButton` (101) | The alternative action — CANCEL, BACK, a second choice that must stay visible. Transparent bg, pri border + text. |
| `ghost` | `TextButton` (76) | The quiet action — header and inline actions, dismissals, "Full Chat". No bg, no border, pri text. |
| `icon` | `IconButton` (93) + `FilledTonalIconButton` (12) | The single-glyph action — send, close, back, profile. 44×44, glyph 18–24px, never a bare glyph with no target. |
| `chip` | `FilterChip` (47) / `AssistChip` (9) / `ThemedHudChip` (119) | The selectable / toggleable label — filters, modes, HUD cockpit actions. See the chip rules below. |
| `danger` (treatment) | — | err bg or err text on `primary` / `ghost` — DELETE, Block-as-destructive. Never a sixth class: a destructive primary is still a primary, and its onerr/err pair must clear 4.5 (D24). |

**The floor question — decided.** The design floor stays 44px
and the Android floor stays 48dp; neither side moves and the two
are not unified. The design floor is the token
`touchTargetMinMobile` — `var(--ktheme-touch-target-min-mobile,
44px)` (`react/src/theme/computeTheme.js:65`) — in force since
the D23–D59 program; 44px is the iOS HIG minimum and the
design's long-standing floor. The Android floor is
`MIN_CONTROL_ROW_HEIGHT = 48.dp`
(`AccessibleControls.kt`), Material's floor. Both exceed WCAG
2.2 §2.5.8's 24px minimum, so the 4px difference is comfort,
not compliance. The port rule: a control designed at 44 in the
design renders at 48 on Android — the platform absorbs the 4px,
and a control that needs 48 on Android never forces the design
above 44. The one place the floors visibly differ today is
chips: Android `FilterChip`/`AssistChip` render 32dp (the M3
default, 47 + 9 sites) while the design's chips carry the 44px
hit area — the design rule is that a chip's *visual* may be
32–36px but its *hit area* is 44px, the invisible expansion, the
visual unchanged (the D36 precedent). Android's 10 sub-floor
controls (audit §14 — one 36dp hard-sized login delete-grid,
nine 40dp) are ported to the 44px design floor when they land
here.

**Chip rules.** A chip's label is single-line with ellipsis; no
chip grows without bound — `ThemedHudChip` has no max width and
its label-driven growth (the voice pill, the range toggle's
WHISPER) is the pattern to avoid: a state-changing label lives
in a fixed-width slot, or the row carries a flexible sibling
that absorbs the growth and the field shrinks, never the chip.
Chips in a row scroll (`horizontalScroll`) or wrap
(`FlowRow` / `flex-wrap`); a chip row never relies on the row
shrinking a label. A chip is always a button (`role=button`,
Enter/Space, focus-visible ring) — never a bare styled span.

**Right-edge rules — the row-arrangement law (Complaint 1).**
Joe's first complaint is a row-arrangement problem, not a
button-size problem: the app has a 48dp floor almost everywhere,
but several rows put fixed controls at the right edge with no
scroll, wrap, or flexible sibling. Every row that places fixed
controls at its right edge must carry at least one of: (1) a
scrolling container, (2) a wrapping container, (3) a flexible
sibling (`flex:1` / `weight(1f)`) that absorbs overflow. Plus:
no label without ellipsis or max width at the right edge (the
balance-pill lesson — `maxLines = 1` with no ellipsis); and the
test width is the flip scene, 320dp — the narrowest device, where
the top bar is the first thing to break. A row that can carry
none of the three must collapse its trailing actions into one
44×44 ⋯ menu (the overflow rule below) instead of dropping them
or clipping them. The 15 candidates from audit §15 are the B2
worklist, worst four first — the top bar (`Root.kt:534–601`, M3
TopAppBar actions do not scroll, up to 5 × 48dp + the balance
pill), friend rows (`PeopleScreens.kt:352–387`, 6 IconButtons +
Block in a ListItem trailing slot), offer rows
(`InfoScreens.kt:1957–1974`, Accept + Decline + Block in a plain
Row, Accept's label growing to "Pay L$X & Join"), and the voice
noise-suppression row (`VoiceUi.kt:317–328`, 5 FilterChips, no
scroll, ~340dp — over on 320dp) — and B2 fixes them one row at a
time against this law; this section states the law, it fixes no
row. The AO / HUD half of the complaint is the same law inside
panels: the panels themselves are safe (`ThemedToolPanel`, 48dp
close), the clipping is in their content rows, and the one panel
row that can clip is the noise-suppression row above.

**The Block rework — decided (Complaint 2).** The Block control
leaves the per-message transcript row entirely. Evidence: Android
`ChatScreen.kt:592` puts a Block/Unblock `TextButton` at the
right edge of *every* incoming message row (48dp min height,
next to the sender profile IconButton `:577`) — that is the
crowding Joe named. The send rows themselves are clean in both
Android surfaces (`WorldChatBar.kt:~30–95`: history 48 + range
toggle + field `weight(1f)` + send 48; `ChatScreen.kt:663`:
field `weight(1f)` + send 48) and in the design (field + 48×44
send, D34) — no Block was ever in a send row, so the rework
belongs to the transcript and header rows, not the composer.
Decision, three parts:

1. **Message rows carry exactly one trailing control** — a
   44×44 ⋯ overflow — opening a menu with **View profile** and
   **Block** (or **Unblock** when blocked). It replaces both the
   per-message profile button and the per-message Block button:
   2 controls → 1, and the variable-width text button ("Block"
   → "Unblock", 7 chars) becomes a fixed 44px icon button.
   Row tap still opens the profile (the Android `:178`
   precedent — the row itself stays the profile affordance).
2. **Block stays in the per-conversation header.** The IM header
   Block/Unblock (Android `:205`) is one control per screen,
   not one per message, so it never crowds; the design adds it
   to its Chat IM header. Group headers keep Notices / Leave —
   they are not Block, and their crowding is a B2
   row-arrangement item, not a removal.
3. **Block stays in the Mute List screen** (B.16) — the manager
   surface, unchanged.

What the design must ADD (queued, B1 piece 2): the ⋯ overflow
menu to Chat message rows in both renderers, plus the IM-header
Block. The design has no per-message Block today, so there is
nothing to remove here — the rework is a port of the decision,
not a deletion. The other six Block locations (friend row
`:387`, radar chip `:880`, radar row `:941`, offer `:1974`,
action sheets `:276` / `:479`) are not per-message rows; they
stay where they are, subject to B2's row-arrangement fixes —
the friend row and the offer row are both in the B2 worst four.

**Overflow (⋯) rule — the general form.** Any row that cannot
fit its actions under the row-arrangement law collapses its
trailing actions into one 44×44 ⋯ menu instead of dropping them
or clipping them. The menu is keyboard- and D-pad-reachable (a
focusable button, Enter/Space opens — the `KInteractive`
contract, and the flip keypad nav model of §4.6) and lists
actions in order: primary action first, destructive last.

**Landed — D276 (B1 piece 2).** The ⋯ overflow and the IM-header
Block are in, in both renderers. Incoming message rows carry one
44×44 ⋯ (lucide `more-horizontal`, the Profile "More options"
pattern) beside the bubble; own and system rows carry none.
The menu is an inline card under the row — no scrim — with two
44px rows, View profile first, Block / Unblock <sender> last in
the err treatment; the label flips off a session `blockedSenders`
set (`msgMenu` holds the open message id). Row tap opens the
sender's profile; the landmark and lure cards stop propagation
so their buttons never do. The IM-header Block is a ghost/danger
text button in the split detail pane's Chat header ("Nyx Vaher ·
IM", partner carried explicitly on the detail entry); on phone
the detail pane does not render, so the ⋯ menu is the Block path
there. Close contract: toggling the same ⋯, opening another ⋯,
picking an action, Escape, RSK/Back, or navigation — all close
the menu. The bubble carries `minWidth: 0` in both renderers so
the ⋯ fits at flip width: the landmark card's nowrap region name
sets a min-content wider than the row at 320dp, and without the
shrink the ⋯ rode 28px out of the frame (probe-caught, fixed in
this cycle — the card already clips and the name ellipsizes). Still queued, not papered over: the Mute List screen
keeps its own six sample entries — the three Block surfaces do
not yet share one store (the D267 divergence, unification
queued).

**Landed — D277 (B2 piece 1).** The first B2 row is fixed: the
stack-header title. The four worst §15 rows were measured in the
rendered DOM at flip width before anything was changed — the top
bar (item 1) is the only one that reproduces in the design. The
stack title is a single unbreakable word in a `flex:1` box, and at
320dp it overflowed its box by 57px on Friends and 49px on
Notices, painting over the trailing controls (the ADD FRIEND icon
on Friends, the balance pill on Notices — the text paints above
them, confirmed by `elementFromPoint`). The fix is the
row-arrangement law applied to the title itself: `overflow:hidden;
white-space:nowrap; text-overflow:ellipsis` on the title in both
renderers, so a long screen name truncates with an ellipsis
instead of colliding (the same treatment the grid-tile names
already carry). Friend rows (item 2) do not reproduce — the
design's friend rows carry one PAY L$ action plus an IM label,
not Android's six IconButtons + Block — and the offer row
(item 3) does not either: the Notices cards carry two `flex:1`
buttons and the Inventory-offer dialog three `flex:"1 1 40%"`
buttons in a wrapping row, all inside the frame at flip width
with zero label overflow. The noise-suppression row (item 9) has
no design-side equivalent at all — no suppression chips exist in
either renderer — so there is nothing to fix there. Still queued:
the same no-ellipsis shape on the sweep-head and rule-head
subtitle rows (unmeasured), and the remaining §15 candidates.

**Landed — D278 (B2 piece 2).** The next four §15 rows were
measured in the rendered DOM at phone (393dp), flip (320dp), and
foldable (840dp, the narrowest split device) widths before
anything was changed — three do not reproduce, one does, and
only in the React port. The IM header (item 4) does not
reproduce: the split detail pane's title (`flex:1`, wraps) +
BLOCK/UNBLOCK (`flex:none`, 44px) sits inside the 44% pane at
foldable width with the title painting nowhere near the button,
in both label states — BLOCK and the longer UNBLOCK both measured
inside the pane with zero tail-paint. The Radar rows (item 7) do
not reproduce: the four vanilla action chips and six moderator
chips all sit inside the frame on phone and flip, wrapping
2+2 / 4+2, with zero label overflow — the chips wrap by
construction in both renderers. The Area Search rows (item 8) do
not reproduce: all eight rows sit inside the 200px panel on phone
and flip, the name ellipsizes, and the TP button holds 44×44
inside the panel — the name column is the flexible sibling, as
the law requires. The group header (item 5) has no vanilla
counterpart at all — no Back + name + Notices + Leave row exists
in either renderer, and vanilla has no VoiceChatBar and no roster
drawer (React-only, the D271 note) — so the GROUP screen's only
horizontal strip is the chips strip, which scrolls by design
(the ALL (8) chip lands fully visible at max scroll, the peeking
chip is the scroll affordance, D257 class). But the React GROUP
top row — VoiceChatBar (`flex:1`) + ROSTER (`flex:none`) — DOES
reproduce at narrow widths, measured with the real font metrics,
not estimated: beside the 103px ROSTER button the bar gets 185px
at flip width (258px at phone), while its fixed chrome totals
211px muted, 219px speaking, and 297px in PTT — overflowing by
26px, 34px, and 112px at flip, and by 39px at phone in PTT
alone. The fix is the bar's existing `compact` prop, now wired
from Chat's `isMobile` (below 600dp, phone + flip): compact
drops the mode-toggle label — the icon + its colour carry the
mode and the aria-label carries the full wording — and shortens
HOLD TO TALK to HOLD, so all three modes fit with room for the
channel name to ellipsize (compact totals 159px muted, 146px
speaking, 158px PTT at flip, against 185px available).
Tablet/desktop keep the full labels. Two drifts noted, not fixed
here: vanilla's Radar actions lack React's OFFER TELEPORT, and
the ROSTER toggle is 36px tall in React (below the 44px floor)
with no vanilla counterpart — both queued.

**Landed — D280 (B2 piece 3).** The remaining §15 rows (items 12–15)
were measured in the rendered DOM at phone (393dp) and flip (320dp)
widths before anything was changed — one reproduces, three do not.
The bug-report card footer (item 13) DOES reproduce, at flip width
only: Details + the flex:1 spacer + four 50px icons need 301px in a
232px card, so Share (right 508) and Delete (right 562) paint past
the card and past the 320dp frame, unreachable; at phone width the
row fits and the spacer absorbs the slack. The fix is the
row-arrangement law applied as a scrollable strip (the D201 tab-strip
/ D257 chip-row precedent): `overflow-x:auto` on the footer row in
both renderers, so the icons stay reachable by scrolling at flip
width and nothing changes where the row already fits — shrinking the
icons cannot fix it, four 44px icons + Details still need ~250px.
The other three do not reproduce. The login bottom row (item 12) is
not a row in the design at all: CONNECT + SETTINGS are full-width
stacked buttons in both renderers, both inside the frame at both
widths with zero horizontal overflow. The WorldChatBar range toggle
(item 14) has no design-side equivalent: the composer is a field +
48×44 send in both renderers (React `Chat.jsx` carries zero
range/WHISPER/SHOUT hits), and the composer row fits at both widths.
The payment modal rows (item 15) are `flex-wrap:wrap` in both
renderers: CANCEL + Review L$ 20 sit on one row at flip width and
BACK + Confirm Pay L$ 20 on one row after Review, all inside the
sheet with zero row overflow — the growing Review label wraps
instead of clipping. Still queued: the sweep-head and rule-head
subtitle ellipsis follow-up from D277 (unmeasured); the D278 drifts
(vanilla Radar actions lack React's OFFER TELEPORT; ROSTER toggle
36px tall in React); items 10 (bottom nav, 6 tabs — the known D20
divergence) and 11 (cockpit toolbar — scrolls by design in Android,
no design-side equivalent row) were not re-measured here.

**What this section does not do.** It mints no renderer code
(`KButton` gains variant/size props in the adoption follow-up,
not here); it fixes no B2 row beyond the stack-header title of
D277 (the remaining §15 candidates stay queued);
it does not change the 44px floor anywhere; the live site is
unaffected (docs-only).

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
guidance for the Apple shell; it constrains *form* (where chrome sits,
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
  *below* the traffic-light row, in a unified toolbar, but the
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
  double-click); no action may be reachable *only* by long-press on a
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
  mapping) is unchanged on Apple. What changes is *presentation*:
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
  the housing's shadow (A.1). On the flip keypad device the joystick
  is hidden entirely (D307): on the 320×404 flip scene it overlapped
  the AO panel by 6,944px², and its drag surface is dead weight
  without touch — flip movement stays on the move pad / pad grid,
  whose direction buttons take the chevrons' Enter/Space handling so
  the D-pad can hold a direction.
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
- **Gestures sheet** (D250, A5 — Android `WorldGesturesSheet.kt` at
  `f1b4c402`): a picker-sheet over the 3D View, opened from the
  sparkles chip right of the fly/snapshot column (`right: 72px`,
  `bottom: 14px`, active-count badge, `aria-label="Open gestures"`).
  Two sections — **Active Gestures** (trigger line: `Trigger: /x`
  + `→` replacement + `N steps` or `loading asset…`) and
  **Inventory Gestures** (assetType 21, sorted by name; sub-line
  `Active` in `pri`, else the description, else `Inactive gesture`).
  Each row carries a 44×44 tonal play button (`sec2`, `play` icon)
  and a 44×44 power toggle (activate/deactivate, `pri` when active);
  play and toggle both notify (`Playing X` / `Activated X` /
  `Deactivated X` — the toast is the play acknowledgement, the
  mockup has no avatar to animate), and toggling moves the row
  between sections on the next render. The sheet is a picker-sheet
  (`data-picker-sheet="gestures"`, scrim + DONE close, Back/RSK
  closes it via the `goBack` chain like the HUD/target pickers) but
  its inner sheet stops propagation, so playing or toggling does NOT
  close it — several gestures are played in one visit. All colours
  come from the palette tokens; the sheet renders under every pack.
  The full Gestures Manager (`GesturesScreen.kt`) is not ported —
  the sheet is the in-world quick-play surface only. Verified
  deviations from Android (recorded, not defects): the chip is the
  mockup's icon-only sparkles button with an active-count badge at
  right:72px (Android's is a labeled WavingHand chip in the cockpit
  row, no badge); the Active-section toggle is the power icon in both
  sections (Android uses a Close icon to deactivate from Active, power
  only in Inventory); both sections' play buttons are tonal sec2
  (Android's Inventory play is a plain IconButton); the trigger line
  singularizes "1 step" where Android always writes "N steps" (no
  loaded 1-step gesture in the sample data, so it never renders).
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
  focuses search from the chat screen. Status (2026-12-05): the
  React Chat composer now implements keyboard avoidance (D225:
  `useKeyboardInset` tracks `visualViewport` and lifts the composer
  by the measured keyboard height while a text field is focused);
  the vanilla mockup implements the same rule as a simulated
  keyboard-open state (D226, W15 piece 2 — the DEVICE panel's
  KEYBOARD toggle opens a 300px keyboard strip at the bottom of the
  device frame on software-keyboard devices only, and the frame's
  flex-column reflow lifts the Chat composer above it, verified
  rendered); the Login screen's CONNECT button stays visible too
  (D227, W15 piece 3 — when the keyboard opens on Login, the form
  scrolls CONNECT into view, instant + minimal, in both renderers:
  the vanilla mockup scrolls it in componentDidUpdate and grows the
  column's bottom padding by the strip height so the scroll has room,
  verified rendered; the React port uses `useKeyboardInset` + the same
  scroll-into-view effect, code-level only; `data-keyboard-open`
  on the frame and the composer marks the state for the visual QA).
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
- **Terms of Service gate (D245, A3/M3 — Android 41e8d244):** the
  grid's Terms of Service are presented and explicitly accepted
  before login may assert `agree_to_tos` — per TPV policy, never
  asserted on the user's behalf. Each grid carries its `termsUrl`
  (Agni/Aditi: Linden Lab's Second Life terms,
  `https://lindenlab.com/legal/second-life-terms-and-conditions`;
  OSgrid/Kitely/custom: none, so the screen shows the "read the
  Terms of Service published by [grid] on its website" line instead
  of a link). The acceptance checkbox — "I agree to the Terms of
  Service of the grid I'm logging into" — is stored per grid, and
  switching grids shows that grid's own stored acceptance. CONNECT
  stays gated (dimmed + `aria-disabled`) until the current grid is
  accepted, and the login itself refuses with "Please read and
  accept [grid]'s Terms of Service on the login screen before
  logging in." Offline mode has no grid and no gate.
- **Version line + disclosure (D245, A3/C4 — Android 41e8d244):**
  the login foot carries "Linkpoint · v[version]" — the
  `VIEWER_VERSION` the mockup stands for (verified live against the
  Android latest release at landing time); the app substitutes its
  real CI-stamped build version at runtime
  (`BuildConfig.VERSION_NAME`), which is also the version sent in
  the login request. Below it, the not-affiliated disclosure, in
  Android's exact wording: "Linkpoint is an open-source
  third-party viewer. It is not made by, affiliated with, or
  endorsed by Linden Lab. Second Life is a trademark of Linden Lab."
  The same wording is the Settings/About header disclosure in the
  app.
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
  The port's sub-views (`theme/constants.js:367` — IM · 01, SYSTEM ·
  02) become the native segmented control at the top of the list,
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
- **Sending confirms under A.7 with recipient + amount + balance after, and
  the insufficient-balance case is a disabled confirm with the reason, not a notify after the fact.
  (D252, P5 — the payment modal contract, Android LindenPaymentModal.kt at
  f1b4c402): sending L$ is a two-step ENTRY → CONFIRM modal, never a
  single tap — MoneyTransferRequest is never sent from a one-shot button.
  ENTRY shows the recipient (or object + owner) and the live balance with a
  Refresh, the vendor's preset buttons (default 1 / 5 / 10 / 20, hidden
  slots dropped, PAY_DEFAULT slots taking the default at the same index),
  a digits-only custom amount (max 9 digits), and — residents only — a
  payment note capped at 254 bytes. CONFIRM shows the exact summary
  (recipient/object, owner, exact amount emphasized, balance after, note)
  under "Please confirm exact payment details". Review / Confirm stay
  disabled (aria-disabled, 0.5 opacity) until validation passes, with the
  reason shown inline: "Enter a whole-number amount of at least L$ 1.",
  "Waiting for your L$ balance from the grid. Tap Refresh to retry.",
  "Insufficient balance: L$ {requested} exceeds your available L$ {available}.",
  "You cannot send L$ to yourself.", "This vendor only accepts its preset
  L$ buttons.", "This object has disabled all L$ payment options." The
  destructive Confirm is never the default / LSK / Enter target — data-primary
  sits on Review in ENTRY and on Back in CONFIRM; Escape, CLOSE, Cancel and
  RSK all close. The object flow simulates the PayPriceReply fetch (loading,
  load-failed with Retry, not-payable), resolved per object (D289, D252
  piece 2d — the live PayPrice fetch): the Sunset Lamp v3 loads with its
  own vendor amounts (450 default, 50 / 100 / 250 / 450); the Roof Access
  Door reports not-payable (its reply disables every option — auto-open
  script, no pay script); the Lounge Chair Deluxe fails its first fetch
  (a transient region hiccup) and its RETRY loads its own amounts (100
  default, 25 / 50 / 100 / 200). The failed / not-payable branches are
  now exercised in the rendered probe, not code-only; the chair fails
  once per session, so a later open loads straight away. The Temp Build
  Platform carries no PAY L$ action — a temporary object has no pay
  surface. The four one-shot paths the mockup had — Friends PAY
  L$..., the pie PAY in FloatersDesktop / World3D, Transactions PAY NYX
  VAHER / PAY KIT SANDALWOOD, and the Objects detail PAY L$... — now
  open the modal instead (the pie's preset is not preselected;
  Transactions preselects 100 / 250; Objects carries the selected
  object's real owner). D273 (D252 piece 2a) landed the vanilla
  openers: a PAY L$ action on every Friends row, a Send Linden Dollars
  card on Transactions with the same two resident picks and presets,
  and a PAY L$ action on the Sunset Lamp v3 Objects row; openPay takes
  the same optional preset React's openPayment takes, and a passed
  preset survives the PayPriceReply fetch. The pie has no vanilla
  counterpart — vanilla has no pie menu. The
  mockup's old static "Pay L$" system dialog is gone: it was a one-shot
  confirm whose primary button sent nothing and whose balance-after math
  was wrong (L$ 3,120 against a L$ 4,250 balance after L$ 450). D274
  (D252 piece 2b) landed the tappable balance pill → Balance & Payments
  dialog in both renderers — Android `BalanceAndPaymentsDialog`
  (LindenPaymentModal.kt at f1b4c402), opened by the top-bar `L$` pill
  (Root.kt `HeaderActionIcons`, testTag `topbar_balance_pill`). The pill
  is fully rounded with the live balance text ("L$ 4,250"), pri on surf
  (the LINK pill's pair — Android's primaryContainer has no token here),
  44px min-height, aria-label "L$ balance … — refresh balance and view
  payments"; it lives in all five header looks (stack title cluster;
  sweep / pivot / rule subtitle row; press title cluster), which covers
  all 13 packs in the header band. The dialog is the same sheet shape
  as the payment modal (role=dialog, aria-modal, focus trap, Escape,
  LSK → data-primary, RSK/Back → close, focus return to the pill):
  title "L$ Balance & Payments", subtitle "Live Region Balance &
  Session Transfers", a balance card (Current Balance + big amount +
  44px Refresh, the pay modal's "Balance synced" acknowledgement) and
  the session PaymentNotice log under "Session Payment Notices (N)".
  CLOSE is data-primary — no destructive action lives in this dialog,
  so Close is the safe default. Each notice row carries the target +
  signed amount (−L$ / +L$), the status (Sent / Confirmed / Received /
  Failed — ok colour for Confirmed/Received, info for Sent, err for
  Failed) with owner and balance-after, the HH:mm:ss time, and the
  detail (payment note, or the receipt's description) as a single-line
  ellipsis — Android allows two lines. The log is seeded with the
  session's latest receipt (+L$ 1,200 from Marlowe Quill for "Roof
  Kit", Confirmed, Bal: L$ 4,250, 14:32:07 — the receipt the
  Transactions screen asserts, TX-84920412, Today 14:32 SLT, Settled);
  a confirmed payment appends its own notice with its balance-after.
  D288 (D252 piece 2c) landed the SEND keypad's recipient picker: the
  picker is its own sheet, not a dialog — both renderers' dialog
  buttons are toast-only by design (D237: SystemDialog dispatches
  DIALOG_ACTION and never calls `b.pick`; the shared intentReducer
  only toasts + closes), so a dialog cannot carry the per-resident
  picks. The sheet lists the 6 friends in Friends order (Nyx +
  Kit first — the recent recipients), each labelled with its
  online/offline meta, 44px rows, D-pad / keyboard navigable, Escape /
  RSK / CLOSE closes, LSK picks the focused row (vanilla) — the
  recognition-pickers-and-palettes ladder (6 options = a visible list,
  no filter, no free text). Picking a resident opens the amount step:
  React's BlockKeypad, titled "SEND TO <name>" with the available
  balance and presets 50 / 100 / 250 / 500 capped at the balance;
  vanilla's confirmed modal directly, whose digits-only custom-amount
  input is the amount step (vanilla has no BlockKeypad; T9 text entry
  on flip). The keypad's confirm routes through the confirmed payment
  modal (openPayment with the amount as preset) — the old keypad
  confirm deducted the balance directly and notified "Sent L$ … to
  recipient" with no recipient named and no confirmation step, a
  one-tap send against the D252 rule; cancel returns to the picker.
  Found in the same pass: React's sendLindenDollars dialog is REMOVED
  — its PAY NYX / PAY KIT / CUSTOM AMOUNT picks never ran (same
  toast-only cause), so the hero SEND L$ button led to a dead-end
  dialog and the send keypad was unreachable; the picker sheet is now
  the live entry point. The buyLindenDollars dialog carries the same
  dead-pick defect (its BUY / CUSTOM AMOUNT picks never run, so the
  buy keypad is unreachable too). D300 (D252 piece 2c follow-up) fixed
  it the same way: the dead setDialog is gone, replaced by a BUY picker
  sheet (React BuyPicker.jsx — the two LindeX packages L$ 1,000 ($4.02)
  / L$ 2,500 ($10.06) as real rows plus CUSTOM AMOUNT (KEYPAD)...
  opening the working keypad, 44px rows, Escape / RSK / CLOSE closes
  via the portal). The picks were doubly dead: toast-only dispatch AND
  an undefined setBalance (the live setter is actions.setLindenBalance).
  A package pick credits the shared balance directly — the mockup's
  simulated purchase; the D252 confirm step governs sends, not this
  simulated buy. D309 (D252 piece 2c follow-up) ports the picker to
  vanilla: a Buy Linden Dollars card on the Transactions screen opens
  the same sheet (same rows, rate line and card; role=dialog, Escape /
  RSK / CLOSE, focus trap, first-row focus + return focus), and its
  package picks credit the shared payBalance the same way. The custom
  row differs deliberately: React opens its BlockKeypad, which vanilla
  does not have, so vanilla opens the pay modal's digits-only
  custom-amount input inline in the sheet (44px, BUY disabled until a
  positive integer) instead. The same cycle
  closed the LSK destination menu's Escape gap in vanilla (dialogKeyDown
  had no softKeyMenu branch — RSK / CLOSE worked, Escape did nothing,
  though the Tab trap already covered the menu); React's menu already
  gets Escape from its portal. D289 (D252 piece 2d) landed the live
  PayPrice fetch (per-object payPrice, above).
  D290 (D252 piece 2e) unified the vanilla balance: the Transactions HEAD
  subtitle and the split-detail title now read the shared session balance
  (s.payBalance) instead of the frozen 4,250 literals, and React's
  DETAIL.Transactions title is live the same way — DETAIL is now a
  function of (lindenBalance, exchangeRate), following the HEAD precedent
  — so a confirmed payment moves every balance surface together (pill,
  dialog, modal, subtitle, detail title). The vanilla subtitle keeps its
  space-thousands form (4 150 after a L$ 100 payment); the USD
  conversion React's subtitle carries stays a separate queued drift
  (D281). D252 piece 2 is now CLOSED — the remainder list is empty.
  The console frame (sweep nav) has no 44px home for the pill — its
  telemetry segments are 16–22px — so the pill is not in the console
  chrome; that placement is a layout decision, not invented here.
  The pie PAY on a parcel (FloatersDesktop, "Heliotrope Land") opens the
  modal as a generic vendor object — parcels have no Android payment
  surface, so that mapping is a mockup stand-in, not a ported behaviour.**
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
  reason is the only place the list records *why* an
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

### B.17 Settings (`Settings.jsx`, 1019 lines) — viewer preferences

- **The six categories are native grouped sections, not
  pills.** The port's category pills (GRAPHICS / CONTROLS /
  AUDIO & VOICE / NETWORK / GENERAL / UI & DENSITY) are
  in-component local state (`useState("GRAPHICS")`), not
  sub-views — `theme/constants.js` notes "Preferences and
  Cache are two screens, not two tabs", and Settings has
  no sub-view entry at all. On Apple the categories become
  grouped form sections: on iOS a single scrolling grouped
  list with the six section headers in the port's order;
  on iPad and macOS a sidebar with the six categories
  (A.3) and a detail pane. The pills disappear — the
  sidebar *is* the category picker on regular width.
- **There is no SAVE CHANGES button on Apple.** The port
  applies every preference immediately on change
  (`actions.setPref` / `toggleSetting`) and its SAVE
  CHANGES button only notifies "Preferences saved to local
  storage" — it promises a save that already happened.
  On Apple changes apply immediately and persist, matching
  the port's actual behaviour, and the button is dropped.
  The header keeps the port's title and subtitle
  ("Viewer Preferences" / "Configure rendering quality,
  input controls, audio mixing, network limits, and
  privacy controls") as the screen's header text.
- **APPEARANCE — Colour presets (D258, P2): the port of Android's
  `AppearancePicker.kt` (`c3c5a6e0`), `AppearanceColourPackSection`.**
  The flat 51-option palette select is gone: the presets live in
  four collapsible family groups in Android's `PRESET_GROUP_ORDER`
  — TERMINAL & NEON (16), CONSOLE & AMBER (12), METAL & JEWEL (12),
  DAYLIGHT (11) — all starting minimized, each header carrying the
  family label, the preset count, a preview strip, and the active
  preset's name when the group holds it. The header row reads
  "Colour Presets (51)" with an EXPAND ALL / MINIMIZE ALL button
  that flips the visible set together; the active-preset summary
  (five swatches — bg / surf / pri / sec / sec2 — plus "Active:
  \<name\>" and "\<family\> · Tap any preset group below to expand")
  stays visible even when every group is minimized; the All + four
  family chips filter which groups render. An expanded group shows
  one row per preset: the same five-token swatch strip, the name,
  the palette note, and a sun / moon glyph for its light / dark
  flag; the selected row carries a 2px group-accent border. The
  group accent is Android's `SettingsThemeStyle.presetGroupAccent`
  — TERMINAL & NEON reads info, CONSOLE & AMBER pri, METAL &
  JEWEL tertiary, DAYLIGHT secondary — with tertiary mapped to
  sec2, the third accent in the repo's pri / sec / sec2 trio, and
  secondary to sec. The quick paths stay: BROWSE PACKS still cycles
  all 51 and SYSTEM MATCH still jumps to Ink; the DEVICE-panel
  picker stays flat (a different surface — the quick picker, not the
  Settings section). On Apple the groups are native disclosure
  sections with the same semantics — all collapsed at first open,
  the active preset always named at the top.
- **CONTROLS (D246, A4 piece 1): the Settings half of
  Android's ControlsSettingsScreen (M1, `738b1860` /
  `cb2c91d2`).** The port of the `InputConfig` defaults,
  verbatim from `WorldInput.kt`: hardware keyboard on and
  game controller on; controller preset SL Standard
  ("Twin-stick movement & camera rotation, A Jump, B
  Crouch, X Interact, Y Fly, LT/RT Zoom, D-Pad Move");
  left-stick mode Twin-Stick / Move & Strafe ("Left stick
  moves & strafes; Right stick rotates camera"); stick
  deadzone 15% (Android slider range 4–40%); camera look
  sensitivity 1.00× (0.25×–2.50×); keyboard / stick turn
  speed 2.1 rad/s (0.8–4.0); invert look X and Y off. The
  second preset is SL Camera & Flycam ("Left stick Move &
  Turn, D-Pad Camera Orbit, LT/RT Zoom, LB Sit/Stand, RB
  Mouselook, R3 Reset Camera") with left-stick mode SL
  Classic / Move & Turn ("Left stick moves & turns like
  W/A/S/D; Right stick orbits camera"). The design uses
  stepped selects where Android uses sliders — same
  defaults and endpoints, five steps each (deadzone 4 /
  10 / 15 / 25 / 40%, look 0.25 / 0.50 / 1.00 / 1.50 /
  2.50×, turn 0.8 / 1.5 / 2.1 / 3.0 / 4.0 rad/s) — because
  the repo has no slider component; the values are
  renderer settings, not design tokens. On Apple the
  toggles are native switches and the selects are native
  pickers, in the port's order. The visual controller
  diagram is D247 (A4 piece 2), below. The 24-row action
  list (4 categories, key + gamepad chips, bind dialog)
  is D248 (A4 piece 3), below the diagram.
- **Action list (D248, A4 piece 3): the keybindings surface of
  Android's ControlsSettingsScreen (M1, `738b1860`).** The 24
  WorldActions in their 4 categories (Movement 10, Camera 8,
  Interaction 3, Interface 3), one row per action: the label on its own
  line, then three 44px chips — primary key, secondary key ("+ Alt"
  when unbound), gamepad button ("Pad —" when unbound). The key
  defaults are Android's DEFAULT_SL_KEYS verbatim (W / Up, S / Down,
  A / Left, D / Right, Shift+A / Shift+Left, Shift+D / Shift+Right,
  E / PgUp, C / PgDn, F / Home, Ctrl+R, M, Esc, Ctrl+=, Ctrl+-,
  Alt+arrows for orbit, Space, Ctrl+Shift+S, Alt+V, Enter, Ctrl+Alt+H,
  Ctrl+F); the gamepad defaults are the SL Standard preset (A Jump, B
  Crouch, X Interact, Y Fly, LB Voice Mic, RB Mouselook, LT Zoom Out,
  RT Zoom In, L3 Always Run, R3 Reset Camera, D-pad Move / Turn, Start
  Quick Menu, Select Hide HUD — strafe, orbit, sit and chat are
  unbound on the pad). A bound chip carries the pri border + surf2
  fill; an unbound chip stays outv + ink2. Tapping a chip opens the
  bind dialog: a keyboard slot listens for the next hardware key or
  modifier chord (Esc cancels, Tab moves between the dialog's buttons,
  Bind Esc / Bind Tab bind those two keys explicitly, Clear Binding
  empties the slot, Cancel closes); a gamepad slot shows the 16-button
  picker grid (Android's VisualGamepadButtonPickerGrid) with each
  button labelled by its current action. A chord or button another
  action already holds opens the Binding Conflict dialog ("{input} is
  already assigned to “{action}”. Reassign it?") with Overwrite
  (reassigns, Android's replaceConflict) / Cancel (back to the bind
  dialog). The reset bar above the list reads "Tap any key or
  controller button chip to rebind" with a Reset SL Defaults button
  that restores the whole InputConfig.DEFAULT — keys, gamepad bindings,
  preset, left-stick mode, deadzone, look, turn speed, inverts,
  keyboard / gamepad on — not just the list. Mockup adaptations,
  recorded not hidden: there is no live hardware, so the keyboard
  capture listens to the browser's keydown events (a real key press
  while the dialog is open binds it); the dialog is a real modal sheet
  (role=dialog, aria-modal, focus trap, Escape, return focus to the
  chip) in both renderers, not Android's AlertDialog. On Apple the list
  is native rows with the same three chips per row, and the bind dialog
  is a native sheet with the same capture / conflict flow.
- **Controller diagram (D247, A4 piece 2): the visual
  mapping surface of Android's ControllerMappingDiagram
  (M1, `738b1860`).** Panel title "Visual Controller
  Mapping"; subtitle names the state — no controller
  connected, or controller disabled above. Preset strip:
  the two preset chips (SL Standard / SL Camera & Flycam)
  plus Clear Pad, then the summary line — the matching
  preset's summary verbatim, or "Custom mapping — tap any
  controller button on the diagram to edit or swap." when
  no preset matches. Shoulder row LT LB RB RT; contoured
  deck with the twin-grip silhouette (Android's Canvas
  path, same fractions, as an SVG) holding the top deck —
  D-Pad left, centre View / Menu, face diamond Y / X / B /
  A right — a divider, then the lower deck: twin analog
  stick cards (44px socket, puck radius 0.42r, max travel
  0.48r, deadzone 0.04) with the L3 / R3 click hotspots
  inside. Left-stick mode radios below the deck. The 16
  buttons carry Android's glyphs, full names and SL hints
  and the SL Standard bindings verbatim (A Jump, B Crouch,
  X Interact, Y Fly, LB Voice Mic, RB Mouselook, LT Zoom
  Out, RT Zoom In, L3 Always Run, R3 Reset Camera, D-pad
  Move / Turn, Start Quick Menu, Select Hide HUD); a
  preset switch applies its bindings AND its left-stick
  mode together; the matching preset is recomputed from
  the live bindings, so a manual rebind drops the panel
  to Custom; binding an action moves it off any other
  button; Unbind clears it; SL Default restores the
  matching preset's binding for that button. Mockup
  adaptations, recorded not hidden: there is no live
  hardware, so the pucks rest centred and a tap on a
  stick previews its travel for 800ms; the assign panel
  renders in-flow under the diagram (the D230 idiom)
  instead of Android's AlertDialog, with the same
  content — title "Bind {full name}", "SL Default:
  {hint} · Current: {label}", category filter chips
  (All + Movement / Camera / Interaction / Interface),
  the 24 actions with their current-binding notes, and
  Unbind / SL Default / Cancel. The picker grid
  (Android's VisualGamepadButtonPickerGrid) is D248 (A4 piece 3) — the
  piece-3 bind dialog, not this panel. On Apple the
  diagram is the same surface with native buttons; the
  puck preview is a tap, not a drag.
- **GRAPHICS: the pickers are native pickers; the
  values are the port's.** Draw Distance 64 / 96 / 128 /
  256 / 512 m (with the port's parentheticals — "Indoor /
  Low Lag", "Standard Mainland", "High Vista", "Ultra
  Scenic", "Full Sim"), Quality Preset Low / Low-Mid / Mid
  (Recommended) / Mid-High / High / High-Ultra / Ultra
  (D251, A6 — the Android 7-tier ladder, summaries verbatim
  under the picker), Target Framerate 30 / 60 /
  120 fps / Uncapped, Max Avatar Complexity (ARC) 35,000 /
  80,000 / 150,000 / No Limit (with the port's
  parentheticals — "Jellydoll Crowds", "Standard",
  "High", "Render All"), Max Rendered Objects 300 / 500 /
  1,000 (Default) / 1,600 / 2,500, Object & Mesh Detail
  (LOD Factor) 0.50 / 0.75 / 1.25 (Default) / 2.00 / 4.00×,
  GPU Texture Memory (VRAM Budget) 64 / 128 / 256 (Default) /
  512 / 1,024 MB, Shadow Map Resolution Scale 0.50 / 0.75 /
  1.00 (Default) / 1.25 / 1.50× (offered only while shadows
  are on — Android's `if (shadowDetail >= 1)` gate). On Apple
  these are native menu pickers (iOS) / pop-up buttons
  (macOS). The framerate options are capability-gated: 120 fps
  is offered only where the display supports it (ProMotion on
  iOS; the display's refresh on macOS), and Uncapped is
  labelled as a benchmark mode. The seven toggles — Real-Time
  Atmospheric Shadows, Battery & Thermal Throttle
  Protection, Dynamic Resolution Scaling, Predictive Texture
  Preloading, Hardware Bone Skinning (GPU), Atmospheric /
  Dynamic Sky Lighting, Glow / Bloom — become native
  switches. These values are renderer settings (Filament
  quality, draw distance, ARC cap), not design tokens; the
  settings screen owns their labels, the renderer owns their
  effect.
- **Graphics completion (D251, A6 / P3): the rest of Android's
  GraphicsSettingsSection (`6bb511b5`, +625;
  `WorldRenderOptimization`, `AdaptiveVSyncController`).**
  The 7-tier Quality Preset ladder replaces the old 4-option
  list (Low / Balanced / High / Ultra) in both renderers and
  on the 3D View GFX strip, which cycles the same values so
  the two surfaces can never drift apart; "Balanced" maps to
  Mid per `GraphicsPreset.byKey`, and each tier carries
  Android's summary verbatim (Low "64m draw · 500 objects ·
  0.75x LOD · no shadows · max battery" through Ultra "512m
  draw · 2500 objects · 4.0x LOD · max shadows, VRAM &
  avatars"). The nine further controls land at the Android
  defaults and endpoints, as stepped selects where Android
  uses sliders — the repo has no slider component (D246
  idiom): Max Rendered Objects 300–2,500 (default 1,000);
  Dynamic Resolution Scaling on; Predictive Texture
  Preloading on; LOD Factor 0.50–4.00× (default 1.25×);
  Hardware Bone Skinning on; Atmospheric / Dynamic Sky
  Lighting on; Shadow Map Resolution Scale 0.50–1.50×
  (default 1.00×, gated on shadows); Glow / Bloom on; VRAM
  Budget 64–1,024 MB (default 256 MB). Recorded
  divergences, not hidden: the delta's eleventh item, "Keep
  3D World Ready in Background", exists nowhere in the
  Android source (no "World Ready" string in the repo at
  `3616dcf`) — it was not ported and stays queued as a
  design question, not an Android control. Shadows stays the
  design's on/off toggle (default off); Android's 3-way
  radio (None / Sun-Moon / Sun-Moon+Projectors, default 2)
  is not ported, and the toggle does not distinguish the two
  on-levels — a queued refinement. The existing design
  defaults are kept, not re-based to Android: draw 96 m
  (Android 128 m), ARC 80,000 (Android 120,000). Out of
  scope by the delta's own note: the XR rows (OpenXR stereo
  preview, IPD 55–74 mm, IMU head tracking). Not in this
  landing, queued: the V-Sync policy chips (Adaptive /
  Strict / Low Latency — the design's frame-rate cap row is
  their counterpart) and the saved named graphics presets
  (Save / Load / Delete / Reset to Mid, max 12). The
  `content.js` `buildCards` Settings rows are untouched, per
  the D246 precedent — `CARD_SCREENS` is empty, so the React
  render surface is the bespoke `Settings.jsx` panel, not the
  card data.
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
- **visionOS:** settings is a window (A.6); the six
  categories are the window's sidebar in a later pass — v1
  keeps the single scrolling grouped list.
- **App updates (D253, M4, item 8): the self-update popup —
  Android's UpdateChecker / UpdateController / UpdateGate /
  UpdateInfo.kt (`93fcd098`).** A "Check for updates" row
  sits in the ABOUT section (GENERAL in the React port),
  with a status line that follows the update state: idle
  ("Automatic checks run once per launch, at most every 6
  hours — or check now."), checking ("Checking for
  updates…"), up to date ("You're on the latest version —
  v{version}"), available ("Update available — Linkpoint
  {tag}"), downloading ("Downloading Linkpoint {tag} —
  {percent}%"), permission ("Downloaded — waiting for the
  install permission"), failed (the check error). The
  **auto-check** runs once per launch, throttled to at
  most once per 6 hours, and is fully silent on failure
  (offline / rate-limited / skipped change nothing on
  screen). The **manual check** (the row's CHECK FOR
  UPDATES button) ignores the throttle and the skip list
  and reports "up to date" as a state. An update is
  **offered** when the release run is strictly newer than
  the installed run (parsed from the `2.0.0.<run>` tag),
  the release carries an APK, and the user has not
  skipped exactly this tag — a newer release has a
  different tag, so a skip never hides a future release.
  The **Available** dialog's copy is Android's verbatim:
  title "Update available"; body "Linkpoint {tag} is ready
  to install." + the release name when it differs from the
  tag + "You're on v{current}. The new build downloads
  from the project's GitHub releases and installs over this
  one — your settings are kept." Buttons: "Update now"
  (primary), "Skip this version", "Later". **Downloading**
  shows a progress bar + "{percent}% of Linkpoint {tag}",
  is **not dismissible** (Escape / LSK / CLOSE are no-ops
  in flight, and the only button is the disabled "Please
  wait"); the real download verifies byte count vs the API
  size and the SHA-256 digest, deleting a partial file on
  mismatch. At 100% the flow lands on the
  **install-permission** detour: title "Allow Linkpoint to
  install updates"; body "The update is downloaded, but
  Android needs your OK before Linkpoint can install it.
  Open Settings, turn on \"Allow from this source\" for
  Linkpoint, then come back here and tap Install." Buttons:
  "Open Settings" (primary), "Install" (retry), "Later".
  **Failed** shows the check error in the error colour —
  "Couldn't check for updates — GitHub didn't answer.
  Check your connection and try again." — with "Retry"
  (primary) and "Dismiss". The modal is a stateful flow
  modal like the D252 pay modal, **not** a DIALOGS entry:
  the DIALOGS map is SL system moments only, and this is
  app-level. Focus lands on the step's data-primary button
  on open and on every step change, is trapped inside while
  open, and returns to the trigger on close (the
  modal-accessibility rules). **Mockup note:** the flow is
  a simulation against a sample release, tag "v2.0.0.97"
  ("Linkpoint 2.0.0.97", 18.4 MB) — v2.0.0.97 genuinely
  never shipped, it is the run after the mockup's installed
  2.0.0.96, and the tag keeps the `2.0.0.<run>` form
  because a "v2.0.1"-style tag would parse to run 1 and
  never offer. The manual check fails with Android's exact
  message when the mockup is in offline mode (the OFFLINE login
  tab — the check is a network call; offline mode is the mockup's
  honest offline). The simulated install bumps the displayed
  version to 2.0.0.97, so a later manual check honestly
  reports up to date; the real installer hand-off is
  outside the mockup. On Apple the row is a grouped
  section with a native button and the dialogs are native
  alerts/sheets with the same copy and button order.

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
- **Manual bug report (M5 piece 1, D254).** Android's
  Diagnostics screen hosts the "Report a Bug" panel
  (`BugReportUi.kt` at main, 1,771 lines); the design
  ports the manual form as a stateful flow modal in both
  renderers (vanilla `bugReport` computed object +
  `data-bugreport-modal` sheet; React `BugReportModal.jsx`
  + `data/bugreport.js`), NOT a DIALOGS entry. Fields are
  Android verbatim: Short summary (120 chars), Steps to
  reproduce & what happened (1500 chars), Attach Full 3D
  Scene Report (on), Attach Viewport / Photo Snapshot (on). The
  transport is EMAIL — `tinker-ai@muse.ai` — per Joe's
  Dec 4, 2026 ruling (C3: "Use email for Linkpoint bug
  reports too"); the flow presents the report as going to
  Tinker's collection either way, never to GitHub. The
  mockup composes a `mailto:` link (subject "Linkpoint bug
  report: \<summary\>", body = steps + a diagnostics
  block with version, grid, layout pack and palette, the
  scene line "1,204 objects, 812 drawn" from the mockup's
  sample scene when the scene toggle is on, an
  attach-a-screenshot line when the snapshot toggle is on,
  and Android's redacted-item list verbatim (tense adapted:
  Android's post-crash sentence says "were redacted
  automatically"; the compose-time form says "are redacted
  automatically"); the user's mail
  app sends it, and the sent view shows the composed
  email with the mailto anchor. SEND VIA EMAIL is the
  data-primary action (sending mail is not destructive)
  and is gated on the report having words — a summary or
  steps — the attach toggles alone do not satisfy the
  gate, because the mockup cannot attach files. Entry
  points, all opening the same modal: Help > Report Bug,
  the Settings ABOUT card's REPORT A BUG, and a REPORT A
  BUG card on this screen (both AGNI/ADITI sub-views) in
  vanilla plus a REPORT A BUG button beside COPY TELEMETRY
  in React. Escape / RSK close it, Tab stays inside, focus
  starts on the primary and returns to the trigger; the
  sheet caps at 82% height with its own scroll so the form
  fits the 320×533 flip frame. The post-crash dialog +
  login banner landed as M5 piece 3 (below).
- **Captured reports (M5 piece 2, D255).** Android's
  Diagnostics screen is also the reports store
  (`BugReportUi.kt`): an "Automatic Bug Reporting" panel
  and a "Captured Reports (N)" list under it, both ported
  in both renderers (vanilla `bugReports` computed object +
  `data-bugreports` block; React `Diagnostics.jsx` +
  `BugReportCard.jsx`, sharing `data/bugreport.js`). The
  panel carries Android's three switches verbatim —
  "Automatic Crash, ANR & Error Capture", "Auto-Save
  Reports to Downloads", "Auto-Upload to Logging /
  Reporting Endpoint" — with Android's summaries, the
  counts subtitle ("N captured · P pending · S sent · F
  failed"), and the ingest-key line ("Ingest key: not
  configured in this build — reports stay queued safely on
  device", the mockup holds no key). The endpoint field
  takes Android's placeholder (the live default,
  `https://bug-report-endpoint.kalaeon.workers.dev/report`)
  and Android's validation rule verbatim (trim; empty or
  any whitespace fails; no user-info; `https` needs a host
  with a dot or `localhost`; `http` needs `127.0.0.1` or
  `localhost`) with Android's error copy; Save Endpoint,
  Test Capture (which captures a sanitized test report with
  Android's exact message) and Send Pending Reports Now
  (only with a valid endpoint saved, disabled while
  uploading or with nothing pending) are all 48 px. The
  list header has Save All / Clear All (48 px), severity
  filter chips (All + one per severity present, with
  counts, 48 px, tapping the active chip clears it), and
  the empty state ("No bug reports captured yet. Any
  crash, ANR, shader error, or network failure will appear
  here automatically."). Each card shows Android's
  subtitle ("severity · status · xN · time", labels from
  `BugReportModels.kt` — "Fatal Crash", "Native / ANR",
  "Renderer / Shader", "Network / Grid", "Non-Fatal
  Error", "User Report"; "Pending", "Sent", "Send Failed",
  "Dismissed" — with the severity accent on the left
  edge), the message clamped to ~3 lines, the Includes
  line, the last upload error, and an expandable block
  (device / region / theme line, notes, snapshot
  dimensions, stack trace capped at 180 px, scene preview
  capped at 220 px, breadcrumbs). The card's primary
  action is "Send bug report" by email (C3 — never
  GitHub); the icon row is Upload (only with a valid
  endpoint and an unsent report), Save to Downloads,
  Copy, Share, Delete, all 48 px. SAVE SNAPSHOT is the
  modal's second action and Android's manual-panel submit:
  it captures the composed report into the list under
  Android's rule (a title, or the scene toggle, or a
  snapshot — notes alone do not count), with the
  "Scene Snapshot (N objs)" title fallback, then closes
  and clears the form. The list caps at 50 reports
  (Android's `MAX_STORED_REPORTS`). Honest-simulation
  notes: the mockup has no endpoint to POST to, so the
  upload flips the report to Sent after a 1.2 s beat and
  records the summary line; no bitmap exists, so the
  snapshot is a dimensions line; the Downloads export
  names the file Android would write; timestamps render
  in UTC (Android uses the system zone) so both renderers
  agree exactly. The mockup seeds three sample reports —
  the previous session's fatal crash (pending), a sent
  test capture, and the live event-queue HTTP 500 failure
  (failed, ×3).
- **Post-crash dialog + login banner (M5 piece 3, D256).**
  Android's `CrashDetectedDialog` + `PostCrashLoginBanner`
  (`BugReportUi.kt`, driven by `AutoBugReporter`
  `pendingCrashPrompt`), ported in both renderers (vanilla
  `crash` / `crashBanner` computed objects +
  `data-crash-modal` sheet + `data-crash-banner`; React
  `CrashDialog.jsx` + the banner in `Login.jsx`, sharing
  `data/bugreport.js`). The pending crash is the first
  report with a crash severity (Fatal Crash or Native /
  ANR) whose status is still pending — the seeded fatal
  crash is the dialog's report. The dialog opens
  automatically the first time Login is shown with a
  pending crash (Android auto-displays it at startup),
  once per session; the banner stays on Login while the
  crash is pending. The dialog carries Android's copy
  verbatim: title \"Previous Crash Detected\", subtitle
  \"severity · time\", the report title, the past-tense
  redaction sentence (\"Linkpoint crashed during your
  previous session. Passwords, auth tokens, session IDs,
  capability URLs, and public IPs were redacted
  automatically.\"), the optional \"What were you doing?\"
  notes field (1000 chars), the \"Inspect Sanitized Stack
  Trace\" toggle (monospace, capped at 160 px, falling back
  to the message when the trace is blank), and the
  \"Included diagnostics: Full 3D Scene (812/1204 objs) ·
  Snapshot (393×852)\" line. The primary is SEND BUG
  REPORT in the err pair (Android's error-container
  button) and opens the composed-email view — the
  transport is EMAIL (C3), never GitHub, so Android's
  GitHub truncation notice has no counterpart here; OPEN
  IN EMAIL APP is the send (it marks the report SENT,
  like Android's send, and dismisses the prompt), while
  DONE only closes (the mail app may never have opened).
  Save to Downloads names the file Android would write
  and changes no status; Share / Copy / Upload save the
  notes into the report first, like Android (Upload only
  with a valid endpoint saved, and flips the report to
  Sent). Closing by any path — Not now, CLOSE, Escape /
  RSK — dismisses the prompt per Android: the report
  flips PENDING to DISMISSED and stays in the list, and
  a dismissed crash report carries REOPEN on its
  Diagnostics card (Android's `reopenCrashPrompt` flips
  it back to pending and reopens the dialog). The
  banner's one-tap send opens the dialog in its sent
  view; Save and Details do what they say. Focus starts
  on the primary and returns to the trigger; Tab stays
  inside; the sheet caps at 82% height with its own
  scroll. M5 is complete with this piece.

### B.20 Offline Grid (`OfflineGrid.jsx`, 819 lines) — local OpenSim control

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
- **The asset centre opens the Local Asset Upload Studio
  (D259, P4); its rows are measured.** The port's LOCAL
  ASSET & SL UPLOAD CENTER takes a title and a free-text
  type (default "Texture"); ADD opens the Upload Studio
  prefilled from those fields, and each row's UPLOAD TO
  SL opens it prefilled from the row — the studio is the
  port of Android's AssetUploadScreen
  (AssetUploadLogic.kt + AssetUploadPreviewCards.kt +
  MeshUploadDialog.kt, commit 6bb511b5), recorded in the
  next bullet. On Apple the type is a picker (Texture /
  Sound / Animation / ...), not a free-text field; ADD
  registers a real picked file, and the row's UUID and
  size are measured from that file and its upload — a
  fabricated UUID must never be shown as an asset
  identity. UPLOAD TO SL is a real asset upload through
  the session's capabilities, with progress and the
  returned UUID in the result.
- **The Local Asset Upload Studio is Android's upload
  workflow, ported whole (D259, P4).** Six asset kinds,
  each with its own cost, inventory folder, and
  inspection card: 3D Mesh (.dae → glTF 2.0 / .glb, L$10,
  Objects / Meshes), Image (.png/.jpg/.webp/.tga/.j2k,
  L$10, Textures), Avatar Animation (.anim/.bvh, L$10,
  Animations), Audio Clip (.wav/.ogg, L$10, Sounds), PBR
  Material (.gltf/.json, free, Materials), Notecard / LSL
  (.txt/.lsl, free, Notecards / Scripts). The sheet runs
  three panes — 1. Select Asset Category, 2. Choose Local
  File, 3. Inventory Details & Permissions — and the mesh
  kind adds the Collada → glTF 2.0 pipeline: Idle, Needs
  glTF Convert, Converting…, glTF 2.0 Ready / glTF Ready,
  Error, with the two conversion toggles (Z-Up/X-Up →
  Y-Up and unit-scale normalisation, both on by default),
  Convert .dae → glTF 2.0 / Re-convert to glTF and Save
  .glb, telemetry rows (source axis/unit, glTF binary,
  geometry, LLMesh payload — raw ints, no thousands
  separators), the 3D pre-flight diagnostics banner, and
  the glTF JSON inspector. Non-mesh kinds show their own
  pre-flight card: image format/dimensions with the
  power-of-two note, animation joints/frames/priority/
  duration, sound channels/sample rate/bit depth/duration
  with the 30-second limit warning, material base-color
  swatch with Metallic/Roughness and alpha mode, text
  detected type with lines/characters and an 8-line
  snippet. Kind detection is extension first, then magic
  bytes — never the extension alone. Name caps at 63
  characters, description at 127 (default "Uploaded from
  Linkpoint"); next-owner Modify / Copy / Transfer chips
  default on, with the Copy/Transfer interlock (Second
  Life enforces at least Copy or Transfer, falling back
  to Transfer). The capability pill reads the local grid:
  running, "Grid Ready · NewFileAgentInventory active ·
  Target: <folder>"; stopped, "Not connected to a grid —
  you can still convert .dae → glTF 2.0 and save .glb
  locally" — conversion and Save .glb work offline, the
  upload needs the grid running. Submit labels follow the
  state (Convert .dae to glTF Before Upload while a
  Collada source waits, Upload Converted Mesh to Grid
  (L$10) once converted, Upload <kind> to Grid
  (L$10|Free) otherwise); a successful upload prepends a
  receipt (max 10, newest first) with the returned UUID
  and a copy-UUID button, and the asset appears in the
  centre with its measured size and real UUID. Mockup
  adaptations, recorded so Apple does not copy them: the
  file rows are samples standing in for the device
  picker; conversion (600 ms) and upload (900 ms) are
  simulated on one timer each; receipt UUIDs are
  mockup-generated where Android returns the session
  UUID; the image preview is a stand-in swatch where
  Android shows the decoded bitmap; the grid-off-mid-
  upload failure wording is the mockup's own, prefixed
  with Android's "Asset upload failed" fallback; the
  middle capability branch — connected without
  NewFileAgentInventory — has no mockup counterpart,
  since the local grid either runs or doesn't.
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

*Correction (Session 72, 2026-11-26): this section was rewritten. The
version written in Sessions 9–16 described a grid-directory Search (six
tabs, `search.ts`, `sl-bridge.ts`, DirFindQuery, pagination) that the live
port does not contain — every one of its `Search.jsx` line citations above
537 was dead, and `search.ts` / `sl-bridge.ts` do not exist under
`docs/react/src/`. The port's Search is a local people picker; the grid
directory is unbuilt. The still-valid directory rules are kept at the end
of this section as future-surface rules, marked as such.*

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

## Appendix C — App→design sync intake

Joe's two-way sync order (Dec 13, 2026): app surfaces the design does
not yet represent are brought in here as concept/layout material and
improved, not copied flat; every landed design change records a named
app follow-up for the mirror loop to pick up and later verify.

### C.1 Notifications + Connection & Background panels (D614)

Source: Linkpoint-Android PR #383 ("Split Notifications and Connection
panels with drawer shortcut", ancestor `e6185205` of Android head
`aaf71c41`, shipped in v2.0.0.433), mirrored to the other shells in
mirror cycles 545–546. Before D614 the design carried one master
"Push notifications" switch and no connection panel at all, so the
split-out panels were unrepresented.

What the design now specifies, in both renderers' Settings:

- **NOTIFICATIONS** is a top-level section, not a Graphics row. Master
  push switch first, then a live **Channels active** count row
  ("N of 4" — the app carries this as the panel subtitle; the design
  promotes it to a row so the count reads at rest and updates as the
  switches move), then the four per-channel switches the app ships:
  Private IM, Group Chat, Local Chat, World Alerts. Each channel row
  notes the app's per-channel Android system-settings shortcut rather
  than pretending the in-app switch is the only control.
- **CONNECTION & BACKGROUND** is its own section: Auto-reconnect after
  network change, Keep Wi-Fi awake while connected, and a Battery
  optimization row whose status ("Optimized") and action (open Android
  settings) are separate — status is text, never colour alone.
  "Keep 3D world ready in background" stays with Graphics in the app
  and is deliberately not duplicated here.
- **Drawer gear deep link:** the app's Notification Center drawer
  carries a 48dp gear that closes the drawer, opens Settings, and
  scrolls to the Notifications panel. Design rule: scroll by panel
  key, never by hardcoded list index (the mirror legs found hardcoded
  scroll indices and a plural bug in the app code; neither is copied),
  and the active-channel count is pluralized ("1 of 4 channels
  active", never "1 channels").
- **Section accents:** the app gives Notifications and Connectivity
  distinct semantic section roles with WCAG-AA accents per palette
  family. Design rule: the accent may tint the section header, but
  section identity must survive with colour stripped — the header
  text carries it, per the glow/accent rule.
- **Form factors:** rows are the standard Settings row grammar, so
  they inherit every pack, density, and the flip keypad focus walk
  unchanged; switch hit areas stay at the house 44px floor (the app's
  drawer gear is 48dp, above the floor).

App follow-up recorded for the mirror loop: verify the shipped panels
match this record — live count row vs subtitle, scroll-by-key deep
link, pluralized count, battery status as text — and re-queue any
drift. Status at D614: app panels shipped (Android) and mirrored at
policy level (Windows local, iOS/macOS/Linux remote); live wiring
still owed on the shells, so adoption is **unverified in-app**.

### C.2 Reconnecting state — ICE-restart ladder, grid-aware (D615)

Source: Linkpoint-Android PR #371 ("WebRTC ICE-restart renegotiation +
grid-aware reconnect", merge `28352ca3`, shipped v2.0.0.414), crossed to
the other shells at policy level in mirror cycles 545–546. Before D615
the design showed a generic "session held 60s / retry 1 of 3 in 8s"
error card (vanilla) and an exponential-backoff recovery card (React) —
neither matched the shipped ladder, and neither said what survives.

What the design now specifies:

- **One ladder, named in the copy:** voice ICE restart at **150ms**,
  then grid-circuit retries at **5s** and **15s**. The reconnecting
  surface states the ladder and the next retry; it never promises a
  session-hold duration the app does not guarantee. Manual
  RECONNECT NOW stays available throughout; cancelling stops the
  ladder, it does not log out.
- **Grid-aware preserve/clear, said before it happens:** reconnecting
  to the **same grid** preserves the session, drafts and queued
  messages (queued chat delivers on reconnect). Switching to a
  **different grid** clears stale region and voice state — and the
  queued-message queue — rather than delivering anything to the wrong
  place. A blank/unknown grid identity never wipes state (the mirror
  legs found a blank-grid wipe in app code; it is not copied).
- **Cache-first surface (offline-first skill):** while reconnecting,
  the last known screen stays visible behind the reconnecting card —
  cached content first, live state replaces it on success; the card
  is a status layer, not a blank takeover. Failure copy names the
  exhausted ladder and the manual next step, and reassures that
  nothing was sent elsewhere.
- **Form factors:** the card is the standard state-block / recovery
  card grammar, so every pack, density and the flip keypad focus walk
  inherit it; RECONNECT NOW keeps the 44px floor and is the first
  focusable action on keypad devices.

App follow-up recorded for the mirror loop: verify shipped shells show
the 150ms/5s/15s ladder and same-grid preserve vs different-grid clear
copy (not a generic backoff/hold promise), and that a blank grid
identity cannot wipe state; re-queue any drift. Status at D615:
Android shipped, other shells mirrored at policy level (Windows local,
iOS/macOS/Linux remote), live wiring still owed — adoption is
**unverified in-app**.

### C.3 Inventory multi-select + bulk actions (D616)

Source: Linkpoint-Android PR #356 ("inventory multi-select + bulk
actions", merge `b281bbdf`, shipped v2.0.0.414, current v2.0.0.433),
mirrored at contract level to the other shells in mirror cycle 547.
The design already carried a select mode and a WEAR / MOVE TO… /
DELETE bulk bar, but it disagreed with the shipped surface in four
places, all fixed in D616 in both renderers:

- **Capability intersection, not a fixed bar:** a bulk action is
  offered only when it applies to *every* selected item. WEAR is
  enabled only when the whole selection is wearable (Clothing /
  Body Parts); with a landmark or texture mixed in it renders
  disabled (surf2, 0.72 dock-dim token, `aria-disabled`) and tapping
  it explains — "WEAR needs clothing / body parts only" — keeping
  the selection intact. The full app set is Move / Trash /
  Wear-Add / Detach / Share; the design bar now carries WEAR,
  SHARE, MOVE TO… and TRASH.
- **TRASH, not DELETE:** the action moves items to Trash and is
  recoverable, so the label says TRASH. A destructive-sounding
  label on a reversible move trains people to fear the wrong thing.
- **Protected folders are never destinations:** the move picker no
  longer offers Trash (it did, in both renderers); root, system
  folders, Trash and Lost & Found are protected from bulk move,
  and eligible destinations exclude the selected items' own
  subtrees. Trashing stays its own explicit action.
- **CANCEL clears the touch floor:** the bulk-bar and move-picker
  CANCEL labels were ~10px text with no hit area; both are now
  44px-min-height targets in both renderers.

Rules recorded from the app contract, improved not copied:
selection is immutable state (toggling never mutates the previous
set); select-all means *visible* items only, never an off-screen
union; bulk operations run sequentially, folders before items,
throttled, and on partial failure the failed ids stay selected so
the person sees exactly what did not move — success is never
reported for the whole batch when part of it failed. Entry to
select mode is the explicit check-square toggle (long-press may
also enter it, but must not repurpose an existing gesture);
ancestor + descendant double-selection collapses to the ancestor.
Form factors: the bar is the standard 44px action grammar, so
packs, densities and the flip keypad focus walk inherit it; on the
flip device the bar's actions are reached by D-pad in bar order,
CANCEL last.

App follow-up recorded for the mirror loop: verify shipped shells
show the capability-intersected bar (WEAR disabled with reason on
mixed selections), TRASH labelling, Trash/Lost & Found absent from
move destinations, select-all-visible only, and partial-failure
selection retention; re-queue any drift. Status at D616: Android
shipped, other shells mirrored at contract level (Windows local,
iOS/macOS/Linux remote), live wiring still owed — adoption is
**unverified in-app**.

### C.4 Split-cockpit routing, badges, reopen chip, voice header (D618)

Source: Linkpoint-Android PR #353 ("split cockpit routing/badges/
header voice status/shell chrome", merge `685a4ab4`, shipped
v2.0.0.414/.433), mirrored at contract level to the other shells in
mirror cycle 548. Before D618 the design carried an unread badge on
CHAT only, and only on the tab bar (React also on tiles); the rail
showed no badge at all, and no count was clamped.

What the design now specifies, in both renderers:

- **CHAT and PEOPLE badges, every nav form:** both destinations carry
  unread badges on tabs, tiles, rail, the sweep console rail
  (D620 — D618's three sites missed the console's separate markup),
  the flip soft-key destination menu and the 3D View nav-peek menu
  (D622 — both render the full destination list, so both are nav
  forms; on the keypad the focused row's exact-count label is what
  gets read aloud) alike — a badge that exists
  on one form factor and vanishes on another reads as "nothing
  unread" on the second. Counts clamp at **99+** so a three-digit
  count cannot widen the pill into its neighbour; the exact count
  stays in the aria-label ("CHAT, 3 unread"). Zero renders no pill.
- **Docked-pane routing is named, not inferred:** in the split
  cockpit, SEARCH routes to grid search and OBJECTS to area search;
  the docked chip returns to OBJECTS. A destination label must land
  on the surface its name promises, on every shell.
- **Cockpit reopen chip:** at ≥840dp, when the cockpit pane is
  closed, a themed reopen chip (44px floor, palette tokens, never a
  hardcoded colour) is the way back; below 840dp there is no docked
  pane to reopen and no chip. The chip's presence is keyed to the
  same width rule that docks the pane — the mirror legs found a
  docked-flag/width mismatch in app code; it is not copied.
- **Header voice status precedence:** mute outranks call state. The
  header reads "in call · muted" when both hold — a call label must
  never mask mute (the mirror-found defect). Order: muted > in call
  > speaking > idle, and status is text, never colour alone.

App follow-up recorded for the mirror loop: verify shipped shells
show CHAT/PEOPLE badges clamped at 99+ on every nav form with exact
counts in accessibility labels, SEARCH/OBJECTS routing as named, the
≥840dp themed reopen chip keyed to the docking width, and header
voice status where mute is never masked by the call label; re-queue
any drift. Status at D618: Android shipped, other shells mirrored at
contract level (Windows local, iOS/macOS/Linux remote), live wiring
still owed — adoption is **unverified in-app**.

### C.5 Sit camera — temporary layer, saved return (D621)

Source: Linkpoint-Android PR #403 ("sit camera clears on
mode/preset/custom-angle/bookmark transitions", merge `dfc728a0`, on
Android main, **not yet in a shipped release** at intake), mirrored at
contract level to the other shells in mirror cycles 549–550. Before
D621 the design camera was mode + heading + pitch only — no sit state
existed in either renderer, so a seated framing could neither be shown
nor cleared.

What the design now specifies, in both renderers' CAMERA panel:

- **Sit camera is a temporary layer over the base camera**
  (build-game-camera-controls: lock-on/scripted framing layers over the
  base, never replaces it). The panel gains a fifth 44px row,
  `SIT CAM · OFF / ACTIVE / SAVED`, with one action — SIT, STAND, or
  RETURN. Status is text, never colour alone; the action's aria-label
  says what it does to the framing.
- **Every real transition clears first, atomically, through one
  path:** mode change, custom-angle nudge, reset — and in the app,
  preset and bookmark transitions — clear the active sit framing
  before applying, all sit fields together. There is no direct
  mode setter bypass: the CAM HUD toggle and the movement-pad cam
  button route through the same transition as the panel pills (the
  mirror legs found a direct-setter bypass in app code; it is not
  copied).
- **Validate before clearing:** a no-op transition clears nothing —
  re-picking the active mode, nudging pitch against its clamp, or
  resetting an already-default framing leaves the sit layer intact
  (the app clears before validating; not copied).
- **Restore, not irreversible discard** — the explicit design
  question from the intake note, decided here: clearing while seated
  **saves** the sit framing (heading + pitch) and the row offers
  RETURN, which restores it in ORBIT. Standing (STAND) discards it.
  A person who glances away with MOUSELOOK while seated gets their
  seated framing back in one action instead of re-framing from
  scratch; the saved snapshot is session-scoped and never survives
  standing, teleport, or logout.
- **Form factors:** the row is the standard 44px panel grammar, so
  packs, densities and the flip keypad focus walk inherit it; the
  panel grows 232→276px tall, still inside the flip scene.

App follow-up recorded for the mirror loop: verify shipped shells
clear sit framing on all nine transitions through one path with no
direct-setter bypass, that no-op transitions clear nothing, and adopt
the saved-RETURN behaviour (or record why a shell keeps irreversible
discard); re-queue any drift. Status at D621: Android on main
unshipped, other shells mirrored at contract level (Windows local,
iOS/macOS/Linux remote), live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains queued for
Joe's PC/Android run.

### C.6 Prim geometry — sculpt seam, winding, taper/shear (D623)

Source: Linkpoint-Android PR #545 (sculpt seam duplication with
monotonic UVs, mirror/invert winding, centred linear shear + taperScale
path math; merge `dbd057fc`, on Android main, **not yet in a shipped
release** at intake), mirrored at contract level to the other shells in
mirror cycle 551. Before D623 no geometry surface existed in either
renderer — sculpt/prim state could neither be shown nor edited in the
design.

What the design now specifies, in both renderers' new PRIM GEOMETRY
panel (picker LAYOUT PANELS, same floating-panel chrome as MATERIAL
EDITOR: drag, keyboard nudge, whole-panel clamp, 24px close, 44px
rows, minimise, RESET):

- **The sculpt seam is a derived, read-only state**, shown as
  `SCULPT SEAM · sealed`: pre-duplicated iff every opposite-edge pair
  is within 0.02, otherwise a duplicated closing column/row with
  monotonic expanded UVs. It is never a user toggle — a seam switch
  could desync from the mesh it describes (build-game-map-editor:
  the inspector exposes only settings with a clear contract, and
  source-owned state stays read-only without a validated write-back).
- **Winding is derived, never stored:** `MIRROR` (sculpt flag 0x80)
  and `INVERT` (0x40) are switches; the `WINDING` row reads
  forward/reversed from mirror XOR invert, and both switch summaries
  state that sampling stays forward — reversing winding does not
  reverse sampling.
- **Taper, shear and path scale are stepped, validated selects:**
  only finite values on the row's step list can be entered, enforced
  in the setter in both renderers. The mirror legs recorded
  non-finite/unvalidated inputs (and all-or-nothing seam handling,
  unknown-type wrap) as app defects; none are copied. Shear is
  centred — `shear × (t − 0.5)` — and scale follows the linear
  `taperScale` path; both formulas are named in the row summaries so
  the panel teaches the math it applies.
- **Reversible draft:** RESET restores neutral geometry (flags off,
  taper/shear/path 0) and notifies; edits touch only the five
  editable fields, never the derived seam/winding rows.
- **Form factors:** the standard 44px panel grammar, so packs,
  densities and the flip keypad focus walk inherit it; default seat
  (192,340), flip seat (120,156), closed by default.

App follow-up recorded for the mirror loop: verify shipped shells
show seam as derived state (not a toggle), winding as mirror-XOR-invert
with forward sampling, centred shear and the linear taperScale path,
and reject non-finite/out-of-range geometry input at the boundary;
re-queue any drift. Status at D623: Android on main unshipped, other
shells mirrored at contract level (Windows local, iOS/macOS/Linux
remote), live wiring still owed — adoption is **unverified in-app**,
and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.7 Planet hold pads — named, announced, total release (D625)

Source: Linkpoint-Android PR #574 (planet hold-pad themed/a11y
guardrails; merge `1f95026f`, on Android main, **not yet in a shipped
release** at intake), mirrored at contract level in mirror cycle 552
(Windows local, iOS/macOS remote; Linux judged the substance already
present from an earlier cycle and took PR #568 spatial audio instead —
that surface is the next intake item, not folded in here). Before D625
no planet movement surface existed in either renderer.

What the design now specifies, in both renderers' new PLANET HOLD PADS
panel (picker LAYOUT PANELS, same floating-panel chrome as PRIM
GEOMETRY: drag, keyboard nudge, whole-panel clamp, 24px close,
minimise, closed by default; seat (192,340), flip seat (120,60)):

- **The app's pads and values, unchanged:** eight hold pads in a
  two-column grid — yaw ±0.03, pitch ±0.02, strafe ±1, forward ±1
  (BACK/FORWARD) — each pad showing its value, then LEAVE and FLY
  outlined with JUMP filled (primary/on-primary tokens), all at the
  44px floor and fully themed (no hardcoded colour anywhere).
- **Held is a named, announced state, not a pulse:** every pad carries
  an accessibility label ("Hold yaw left"), `aria-pressed`, and a
  visible sublabel that flips `hold · −0.03` → `HELD · −0.03` with the
  fill. The panel status line is a polite, atomic live region that
  exists before it changes (live-region-controller) and announces the
  short form — "Held: Yaw left", "Released: Yaw left" — never
  assertive for routine state. The app's 180ms assistive pulse may
  ride along as feedback but is never the only signal, and it is
  suppressed under reduced-motion. Pad labels live in one table so
  they localise as a set; the mirror legs' hardcoded-English and
  blank-name/focus-loss defects are not copied — holding never moves
  or drops focus.
- **Release is total:** pointer up, pointer leave, pointer cancel,
  key up (Space/Enter hold, key repeat ignored), blur, minimise,
  close, and any of LEAVE/FLY/JUMP all release — a pad can never
  stick held behind a hidden panel or after a cancelled gesture (the
  mirror legs' pulse finally-cancel race and no-dispose-release
  defects are not copied). Multiple pads may be held at once; the
  status line reports the most recent transition.
- **Drag stands down on pads:** pressing a pad or action never starts
  a panel drag, and arrow-key nudge stands down while a pad has focus.
- **Form factors:** the standard 44px panel grammar, so packs,
  densities and the flip keypad focus walk inherit it; on the flip
  device the pads are D-pad reachable in grid order.

App follow-up recorded for the mirror loop: verify shipped shells show
spoken Held/Released per pad with the values above, Leave/Fly outlined
and Jump filled in theme tokens, release on cancel/blur/dispose (no
stuck hold), and localised labels from one table; re-queue any drift.
Status at D625: Android on main unshipped, other shells mirrored at
contract level, live wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for Joe's
PC/Android run. PR #568 head-tracked spatial audio status surface is
queued as the next sync intake.

### C.8 Head-tracked spatial audio — derived status, object sounds only (D627)

Source: Linkpoint-Android PR #568 (merge `44ab1157`, on Android main,
**not yet in a shipped release** at intake), mirrored at contract
level in mirror cycle 553 (all five shells; live wiring owed). The
app surface is one switch in Sound settings whose summary line is the
whole status readout; before D627 the design had no head-tracked
surface at all (the React "Spatial 3D Voice Audio" checkbox is the
separate voice path and stays separate).

What the design now specifies, in Settings › Sound & voice (vanilla)
and Audio & Voice (React), identical in both renderers:

- **The switch, on by default** (the app preference default), named
  "Head-Tracked Spatial Audio", with a route chip beside it —
  `5.1 SPATIALIZER` when active, `STEREO FALLBACK` otherwise — so the
  current route is readable without parsing the summary sentence.
- **Active is derived, never stored:** six gates ANDed — OS support
  (Android 13+), user preference, spatializer available, system
  spatial audio enabled, head tracker present, multichannel
  spatializable. No surface may show "Active" from the preference
  alone. The mockup's sample gates model a ready device; shells feed
  real gate values into the same function.
- **Summary precedence is the app's exact order:** unsupported OS →
  off with earbuds ready → off → active → system spatial audio off →
  waiting for head-tracking earbuds. Every non-active summary names
  the stereo fallback, so silence is never mistaken for a fault. The
  summary is a polite atomic live region in React; vanilla carries it
  as the row body under the switch, the app's own placement.
- **Object sounds only:** the summary always ends "Object sounds
  only — voice is not rerouted." Voice keeps its own spatial path
  (secondlife-voice-webrtc: gate on SimulatorFeatures/VoiceServerType,
  never initialise both stacks); this switch must never be presented
  as a voice control. Routing under the hood (spatial under 8 voices,
  then binaural, long, pool; 5.1 constant-power VBAP ring FL−30/FC0/
  FR+30/BL−120/BR+120, LFE silent, sub-1 m omni blend) is engine
  contract, not settings copy.
- **Defects not copied:** the mirror legs recorded API-32 never
  activating (floor is 13), restart-not-crossfade hot-swap,
  post-pan attenuation, ignored elevation, no gain smoothing/hard
  clip, NaN propagation and hardcoded English — the design records
  crossfade-on-reroute and localised summaries as the follow-up bar.

App follow-up recorded for the mirror loop: verify shipped shells
show the six-gate derived status with this precedence, the route chip
or equivalent, object-only scope copy, and crossfade (not restart)
when the route hot-swaps; re-queue any drift. Status at D627:
Android on main unshipped, other shells mirrored at contract level,
live wiring still owed — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's PC/Android run.

### C.9 Lit-shader normal ordering + exposure-independent emissive (D629)

Source: Linkpoint-Android PR #546 (merge `7fc0b2a0`, on Android main,
**not yet in a shipped release** at intake; latest shipped
v2.0.0.433), mirrored in mirror cycle 554 (all five shells; iOS and
Linux fixed real shader sources, live wiring owed). Before D629 the
design's MATERIAL EDITOR said emissive was "no glow" and said nothing
about normal maps or glow — the opposite of the shipped contract.

What the design now specifies, in the MATERIAL EDITOR panel,
identical in both renderers (display rows; the state is derived from
the resolved material, never a toggle that can desync):

- **EMISSIVE — exposure-independent, reaches bloom.** Emissive is
  written with exposure weight 0.0, so glTF emissive and TE glow are
  not dimmed by scene exposure and can reach the bloom pass. The row
  states this in words; glow is never the only cue for the state
  (beam-glow-states: a glow accent must stay understandable through
  text when the effect is absent).
- **NORMAL MAP — applied before lighting, gated.** The gated
  (> 0.5) linear normal `normalize(rgb*2-1)`, sampled through the TE
  UV transform, is assigned strictly before `prepareMaterial`, so
  directional and IBL lighting actually see it; assigning it after
  (the pre-#546 order) silently ignored it.
- **GLOW — additive by alpha mode, static mask none.** Glow adds
  per alpha mode; a static mask contributes no TE glow additive.

Defects not copied: the mirror legs recorded a comment-fakeable
substring contract test, unguarded `normalize` (NaN on a flat texel),
no `normalTexture.scale` / Y-flip handling, an all-or-nothing
exposure weight against differing bloom calibration, and stale
`.filamat` being undetectable — the design records guarded
normalisation, scale/Y-flip support and a detectable shader-bundle
version as the follow-up bar.

App follow-up recorded for the mirror loop: verify shipped shells
show emissive/glow reading exposure-independent, the normal map
applied before lighting on every lit path, and no TE glow additive
on a static mask; re-queue any drift. Status at D629: Android on
main unshipped, other shells mirrored at contract level, live wiring
still owed — adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.10 Viewport lifetime: FOV survives resize, one skybox owner (D631)

Source: Linkpoint-Android PR #549 (merge `0a17ce48`, substantive
`cd7f3883`, on Android main, **not yet in a shipped release** at
intake; latest shipped v2.0.0.434 predates it), mirrored in mirror
cycle 557 (Windows local, iOS/macOS pushed, Linux flag-blocked, live
wiring owed). Before D631 the design said nothing about field of
view, skybox ownership or surface lifetime at all.

What the design now specifies:

- **FIELD OF VIEW — a user setting, never a resize side-effect.**
  Settings › Graphics & Performance carries a stepped Field of view
  select (45°/60°/75°/90°, 60° default) in both renderers. The chosen
  angle is clamped to range and re-applied unchanged when the
  surface resizes, rotates or folds/unfolds — a viewport change must
  never silently reset framing the user picked (the viewport skill's
  snapshot-and-restore rule, applied to the app: FOV persists, so
  only the user changes it).
- **SKY — one owner at a time.** Exactly one skybox is attached to
  the scene; a Studio Backdrop and the region sky never both own
  the background. The Atmospheric / dynamic sky lighting toggle
  decides which, and switching detaches the old owner before the
  new one attaches — no frame shows two skies or none by accident.
- **SURFACE TEARDOWN — detach before destroy, swap before free.**
  Refraction render targets detach from the view before they are
  destroyed; water surfaces swap the new allocation in before
  freeing the old, and a partial allocation cleans up after itself.
  The user-visible contract: resizing or toggling water/refraction
  never flashes a stale frame, a black surface, or a crash.

Defects not copied: the mirror legs recorded source-text-only
contract tests, a catch-Throwable destroy-bound risk, stale
instance-0 positions, and unconditional detach — the design records
behaviour-level tests and conditional, ownership-checked detach as
the follow-up bar.

App follow-up recorded for the mirror loop: verify shipped shells
keep the clamped FOV across resize/rotation/fold, show a single
skybox owner against the Studio Backdrop, and detach/swap render
targets without a stale or black frame; re-queue any drift. Status
at D631: Android on main unshipped, other shells mirrored at
contract level (Linux flag-blocked), live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.11 Sky discs, fullbright and render-path recovery (D633)

Source: Linkpoint-Android PR #554 (merge `32e5b083`, substantive
`ce2f72d6`, on Android main, **not yet in a shipped release** at
intake; latest shipped v2.0.0.434 predates it), mirrored in mirror
cycle 558 (Windows local, iOS/macOS/Linux pushed, live wiring owed).
Before D633 the design's only sky sentence was the Atmospheric /
dynamic sky lighting toggle copy; it said nothing about horizon
behaviour, tone mapping, fullbright, or what happens when the GPU
context dies. The 3d-sky-background skill's rules are the lens:
visible sky, environment lighting and direct sun are three
responsibilities, tone mapping happens once at the final stage, and
the horizon never shows a hard edge.

What the design now specifies:

- **HORIZON — discs fade, never clip.** Sun and moon discs (and
  their halos) are gated by a smooth horizon mask: as a disc sinks
  to the horizon it fades into the haze instead of slicing through
  terrain or water with a hard edge. The disc the user sees and
  the directional light that lights the scene share one sun
  direction — shadows never disagree with the visible sun.
- **TONE MAPPING — exactly once.** The sky is rendered raw-linear
  into the offscreen HDR path and tone-mapped a single time with
  the rest of the scene at the final stage; on the direct path it
  arrives already tone-mapped. No path double-maps the sky (the
  washed-out / double-exposed look), and exposure changes move sky
  and scene together.
- **FULLBRIGHT — stays fullbright.** A face the creator marked
  fullbright (PBR, emissive or KHR) renders at its authored colour
  regardless of sun, shadow or exposure — emissive is added after
  the lighting mix, not dimmed by it. Turning atmospheric lighting
  off must never make a fullbright sign go dark.
- **RENDER PATH — probe, degrade, recover quietly.** Offscreen
  precision is probed per device (HDR float, then packed float,
  then plain 8-bit; depth likewise) and the best working format is
  used — the user sees the same scene, never a format error. If
  the GPU context is lost, handles are dropped without deleting
  into the dead context, recreated and reattached, and rendering
  resumes in place: no restart, no lost session, no black screen
  left behind. Each view (main, reflection, preview) carries its
  own camera pose; one view's camera never leaks into another.

Defects not copied: the mirror legs recorded source-text-only
contract tests, error classification that can collapse distinct
failures or stall silently, and unbounded context-loss recreation
— the design records behaviour-level tests, a surfaced status when
recovery gives up, and a bounded retry with backoff as the
follow-up bar.

App follow-up recorded for the mirror loop: verify shipped shells
fade sun/moon discs at the horizon with shadows agreeing, tone-map
the sky exactly once on both paths, keep fullbright faces at
authored colour under every exposure, degrade offscreen precision
without a visible error, and recover from context loss in place
within a bounded retry; re-queue any drift. Status at D633:
Android on main unshipped, other shells mirrored at contract level
(Windows local-only), live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.12 Software binaural HRTF for world sounds (D635)

Source: Linkpoint-Android PR #542 (merge `302396f0`, on Android main,
**not yet in a shipped release** at intake; latest shipped
v2.0.0.434 predates it), mirrored in mirror cycles 559–560
(Windows local, iOS/macOS pushed, Linux catch-up in flight, live
wiring owed). Before D635 the design's only audio-route story was
C.8's: head-tracked spatial audio or a "STEREO FALLBACK" chip —
which now misdescribes the app. PR #542 replaces plain stereo
panning for 3D world sounds with a software binaural HRTF mixer
that works on all headphones regardless of OS Spatializer support,
so the fallback is not flat and must never be labelled as if it
were. The secondlife-voice-webrtc skill's separations are the lens:
voice, object sounds, parcel media and UI cues are separate gain
buses, and HUD-attachment sounds play non-spatially for the wearer.

What the design now specifies, in Settings › Sound & voice
(vanilla) and Audio & Voice (React), identical in both renderers:

- **ROUTE — binaural by default, head tracking is the upgrade.**
  The route chip reads `BINAURAL HRTF` in every non-active C.8
  branch and `5.1 SPATIALIZER` only when the six gates pass. The
  switch therefore promises head-turn following, not 3D itself:
  turning it off, lacking Android 13+, or waiting for earbuds never
  drops world sounds to flat stereo, and the summary says so in
  each branch instead of naming a stereo fallback.
- **PLACEMENT — direction, distance and height.** Each world
  source is placed from its listener-relative azimuth and
  elevation with distance attenuation (near sources blend toward
  omni inside a metre; distant ones fade at the audible edge), so
  a sound behind, above or far away reads that way — interaural
  time and level differences, head shadow, and front/back spectral
  cues, not a left/right pan knob. Up to 16 sources mix at once;
  beyond that the quietest non-looping source yields first, so
  looped ambience is not evicted by a transient.
- **LIMITS — loud never clips, quiet never pumps.** Per-block gain
  ramps and a soft limiter keep summed sources from hard-clipping;
  if the binaural path cannot run, playback falls back to the
  platform player rather than going silent.
- **SCOPE — world sounds only.** Voice keeps its own spatial path
  and gain bus (C.8), parcel music/media keep theirs, and
  HUD-attachment sounds stay non-spatial for the wearer; muting or
  rerouting one bus never silences another. Head-tracker rotation,
  when present, rotates the binaural scene in ear space and resets
  cleanly; without a tracker the scene is head-locked, not broken.

Defects not copied: the mirror legs recorded NaN gain/pose passing
clamps into the mixer, negative-distance near-field inversion,
unbounded render blocks, steal-quietest evicting looped ambience,
and silent sample-rate retuning — the design records finite-input
rejection, bounded blocks, non-loop-first stealing, and a surfaced
route change as the follow-up bar. A mono / single-ear listening
option is not in the app yet and is recorded here as an open
accessibility follow-up, not claimed.

App follow-up recorded for the mirror loop: verify shipped shells
label the non-spatializer route as binaural HRTF (never stereo
fallback), keep world sounds 3D with the head-tracking switch off,
place sources by azimuth/elevation/distance with the 16-source and
non-loop-first rules, soft-limit without clipping, and keep voice,
media and HUD sounds on their own buses; re-queue any drift.
Status at D635: Android on main unshipped, other shells mirrored
at contract level (Windows local-only, Linux catch-up in flight),
live wiring still owed — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android run.

### C.13 Handheld gyro camera — a modifier, never the only way to look (D637)

Source: Linkpoint-Android PR #487 (merge `4d6b86a5`, on Android main,
**not yet in a shipped release** at intake), mirrored in mirror
cycle 561 (Windows local, iOS/Linux pushed, macOS flag-blocked, live
wiring owed). Before D637 the design's camera story was touch, stick
and keyboard only. The build-game-camera-controls skill's rule is the
lens: one authoritative base camera, temporary modifiers layered over
it, clamped pitch/yaw, reduced-motion behaviour, and reset framing
always reachable.

What the design now specifies, in Settings › Controls, identical in
both renderers:

- **OPT-IN, OFF BY DEFAULT.** "Gyro camera (tilt to look)" starts off.
  Motion input is never assumed welcome; turning it on is the user's
  call, and reduced-motion preferences keep it off.
- **A MODIFIER, NOT A REPLACEMENT.** Gyro delta layers over the base
  camera; touch drag, right stick and keyboard look keep working at
  the same time, and turning gyro off mid-look leaves the camera
  exactly where it is. One gyro path owns the sensor — no second
  tracker (photo-tools or otherwise) may also drive the camera.
- **RECENTER MEANS REFERENCE POSE.** The HUD Recenter chip sets how
  the device is being held now as straight ahead. It does not snap
  the camera back to a stored heading, and its label/copy must never
  promise a snap-back. It stays reachable while gyro is on, at a
  44px touch target, clear of movement controls.
- **SENSITIVITY IS THE USER'S.** A stepped Gyro sensitivity select
  (0.25×–2.50×, 1.00× default, same ladder as look sensitivity).
  Slow, deliberate pans still register — no deadzone may eat them —
  and integration is time-normalised so frame rate never changes
  how far a tilt turns.
- **ABSENT OR PAUSED SAYS SO.** No gyroscope: the row reads
  unavailable and nothing else changes — never fake a sensor.
  Stereo/VR: gyro pauses and says paused, resuming without a jump.
  Non-finite sensor samples are rejected, never integrated.

Defects not copied: the mirror legs recorded double-tracking against
the photo-tools gyro (chip hidden only), no sensitivity preference, a
deadzone that eats slow pans, non-time-normalised integration, NaN
poisoning, and clearing the sit camera on every gyro delta — the
design records single-owner tracking, the sensitivity select above,
finite-input rejection, and sit-camera state surviving gyro look
(C.6 transitions still clear it) as the follow-up bar.

App follow-up recorded for the mirror loop: verify shipped shells
ship gyro off by default with the sensitivity select, keep
touch/stick look live alongside it, label recenter as a
reference-pose reset (never snap-back) at a reachable 44px HUD chip,
show unavailable/paused states honestly, and reject non-finite
samples; re-queue any drift. Status at D637: Android on main
unshipped, other shells mirrored at contract level (Windows
local-only, macOS blocked), live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.14 Inventory give — one entry, a real recipient picker (D639)

Source: Linkpoint-Android PR #508 "Consolidate inventory sheet
actions and ViewerSession give paths" (merge `e00c5c5b`, on Android
main, **not yet in a shipped release** at intake), mirrored in mirror
cycle 562 (Windows local, iOS/macOS/Linux pushed, live wiring owed).
The PR body claimed a Directory-search / UUID-fallback share UI that
is absent at Android head — an origin gap, so the picker below is
designed here properly rather than copied. Before D639 the design's
bulk SHARE button only toasted "choose a recipient"; no picker
existed in either renderer. The modal-accessibility skill is the
lens, adapted to this sheet's shape: it is an inline region, not a
focus-trapping modal, so it carries `role="region"` with an
accessible name (the D230 precedent — `aria-modal` stays off),
Escape and CANCEL both close it, and closing without choosing keeps
the selection intact.

What the design now specifies, identical in both renderers:

- **ONE GIVE ENTRY.** SHARE on the selection bar is the only way in;
  it opens the "GIVE TO…" recipient sheet. No second give path may
  grow beside it — the app consolidated to one canonical sender
  (`shareInventoryItem`, fresh transaction UUID per offer, never the
  item id) and the design mirrors that singularity.
- **DIRECTORY FIRST, UUID AS FALLBACK.** A Directory search field
  filters resident rows (friends first, labelled as such; Directory
  results labelled Directory). A search with no match says so and
  points at the UUID field below — never a silent empty sheet. The
  UUID fallback validates the full 8-4-4-4-12 form before sending;
  an incomplete UUID is refused in place, sheet and selection
  untouched, with copy that says what to fix.
- **PENDING-OFFER SEMANTICS, STATED BEFORE SENDING.** The sheet says
  plainly: no-copy items leave your inventory when the offer is
  accepted; a declined or expired offer returns them. That answers
  the removal-on-send vs pending-offer-restore question in favour of
  restore — the sender is never left guessing whether a refused
  gift still exists. The sent confirmation repeats the pending
  state and the return rule.
- **PROPERTIES UUID-COPY STATES.** Properties › Copy item UUID
  confirms as "Item UUID copied" (localised, per #508) — a
  confirmation, not a silent clipboard write; a failed copy says it
  failed and leaves the UUID selectable. The give sheet carries the
  reminder line so the two UUID surfaces never read as one.
- **44px EVERYWHERE.** Search field, resident rows, UUID field and
  GIVE BY UUID all sit at the house floor; CANCEL keeps its 44px
  hit area. Keyboard: rows and actions are focusable buttons,
  Enter/Space picks, Escape closes.

Defects not copied: the absent Directory/UUID share UI (designed
here instead), and any label drift between sheet and picker — the
sheet owns the labels ("GIVE TO…", "GIVE BY UUID"), the picker rows
carry only name + source meta.

App follow-up recorded for the mirror loop: verify shipped shells
show the single give entry opening this picker, Directory search
with friends-first labelling and an honest no-match state, UUID
fallback refusing incomplete input in place, pending-offer copy
(no-copy leaves on accept, declined/expired returns), and the
localised "Item UUID copied" confirmation; re-queue any drift.
Status at D639: Android on main unshipped, other shells mirrored at
contract level (Windows local-only), live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.15 Map search and teleport lookup run side by side (D641)

Source: Linkpoint-Android PR #579 (head `38d0bdcf`, on Android main,
**not yet in a shipped release** at intake), mirrored in mirror
cycle 563 (Windows local, iOS/macOS/Linux pushed, live wiring owed).
One MapBlockReply stream serves two intents — the region search the
user is typing in, and a teleport destination lookup — and before
the demux a reply meant for one could land on the other. The
focus-management skill is the lens: a background reply never moves
focus, never traps it, and the surface the user is in keeps it.

What the design now specifies, identical in both renderers:

- **SEARCH-ACTIVE IS A VISIBLE STATE.** While the map search field
  holds a query, a non-interactive status line under it says a
  teleport lookup can run alongside and its reply won't clear the
  search or steal focus. It is `role="status"`, pointer-transparent,
  and disappears with the query — no banner to dismiss.
- **REPLIES ARE DEMUXED BY INTENT.** A search-active sentinel/empty
  reply suppresses only the concurrent teleport lookup's noise: no
  error toast, no cleared results, no focus change, query and
  selection untouched. Suppression is scoped to that overlap — a
  teleport failure with no search active still surfaces as a
  teleport failure, in teleport copy.
- **EMPTY IS NOT "NOT FOUND".** An empty/suppressed reply never
  reads as the searched region not existing; the search keeps its
  own honest no-match state, reached only by a real search reply.
- **DIAGNOSTICS ARE INVARIANT.** Coordinates, distances and counts
  in map/teleport diagnostics format the same in every locale
  (Locale.ROOT in the app) — no decimal-comma drift in a readout
  the user may copy into a teleport target.

Defects not copied: suppression swallowing a genuine teleport error
outside the search-active overlap, and any reply path that moves
focus to announce itself — announcements go through the status
line / live region, focus stays where the user put it.

App follow-up recorded for the mirror loop: verify shipped shells
show the search-active state, keep query/results/focus intact when
a teleport reply lands mid-search, surface teleport failures
normally when no search is active, and keep diagnostic formatting
locale-invariant; re-queue any drift. Status at D641: Android on
main unshipped, other shells mirrored at contract level (Windows
local-only), live wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.16 My Environments picker — search, filters, honest empty states (D643)

Source: Linkpoint-Android PR #538 (unified EEP Settings fetcher + My
Environments picker + inventory actions), mirrored at contract level
in mirror cycle 564 (Windows local, iOS/macOS/Linux pushed, live
wiring owed). Before D643 the design had the EEP sky-lighting toggle
and no environment picker at all. The search-ux skill is the lens:
the placeholder names what is searchable, filters carry counts, and
the zero-results state confirms what was searched and offers a way
back instead of a blank list.

What the design now specifies, identical in both renderers' Settings
(Graphics, beside the sky-lighting toggle):

- **Filters with counts, search by name.** All / Sky / Water /
  Day Cycle chips each show their count, so an empty filter is
  predictable before it is tapped; the search field's placeholder
  says "Search environments by name". A status line states folders
  loaded, total, and showing count.
- **Three empty states, never conflated.** (1) Folders still loading
  reads as loading, not as zero environments. (2) A genuinely empty
  inventory says so and points at where environments come from.
  (3) Filter/search no-match confirms the query and filter ("No
  environments match … in Sky — your inventory is not empty") and
  offers CLEAR SEARCH + FILTER. A fetch error is its own state with
  retry; it never masquerades as empty.
- **Unknown subtype is unknown.** An asset whose subtype is not
  reported is labelled "Unknown type — subtype not reported, not
  assumed Sky", appears under All only, and is never silently
  bucketed as Sky (the mirror legs flagged that assumption).
- **Active is a badge plus words.** The active environment carries
  an ACTIVE pill; USE SHARED (REGION) ENVIRONMENT returns to the
  shared environment and then reads SHARED ENVIRONMENT ACTIVE.
- **RLVA gates parcel/grid, not local.** A banner states the lock;
  per-row PARCEL apply renders dimmed with `aria-disabled` and
  explains on tap, while APPLY LOCAL stays fully available.
  Settings inventory actions follow the same split: apply local
  freely, parcel apply only with permission and confirmation,
  open-in-editor distinct from apply.

App follow-up recorded for the mirror loop: verify shipped shells
show counted filters, the three distinct empty states, unknown
subtype never labelled Sky, Active + Use Shared, and RLVA gating
parcel/grid apply while local apply stays open; re-queue any drift.
Status at D643: Android PR #538 mirrored at contract level (Windows
local-only), live wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.17 SimStats freshness — stale never reads as live (D645)

Source: Linkpoint-Android PR #540 (shared state kit / SimStats /
transactions / offline-grid / routes), mirrored at contract level in
mirror cycles 565 and 567 (Windows local-only, iOS/macOS/Linux
pushed, live wiring owed). The ux-designer lens is Nielsen
visibility of system status: a number without its age is a claim
the screen cannot back. Before D645 the React Diagnostics screen
had the four SimStats KPI tiles (sim FPS, time dilation, ping,
packet loss) with no freshness at all, and vanilla Diagnostics
had no SimStats surface — only the connectivity probe cards.

What the design now specifies:

- **Both renderers carry SimStats.** Vanilla gains a SIMSTATS card
  beside SIM CIRCUIT with the same four figures and thresholds
  React already used (B.19); the source is named on the card
  (SimStats message + circuit round-trip), never implied.
- **Freshness rides with the figures.** The live grid reads
  "LIVE — SimStats updated 2s ago" (role=status in React); age is
  part of the reading, so a frozen feed ages visibly instead of
  holding a green pose.
- **Stale is a shape, not just a colour.** A grid with no live
  circuit reads "STALE — no live circuit on this grid; figures
  are last known, not current telemetry", carries the last-update
  date, and loses the ok/green treatment entirely — stale values
  are history. The same rule binds the shared state-block /
  skeleton kit from the same PR: loading, empty, error and stale
  are four distinct states, and none may borrow another's copy
  or colour.

App follow-up recorded for the mirror loop: verify shipped shells
show SimStats tiles with age + source, stale marking with date and
no ok colour when the circuit drops, and the state-block kit's
loading/empty/error/stale distinction; re-queue any drift.
Status at D645: Android PR #540 mirrored at contract level
(Windows local-only), live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.18 Wearable save — acknowledged pipeline, no blind retry (D647)

Source: Linkpoint-Android PR #537 (wearable UDP persistence; six
save flows unified into one acknowledged pipeline — create →
upload → inventory update → confirmation, checked current-outfit
before wear/bake), mirrored at contract level in mirror cycle 566
(Windows local-only, iOS/macOS/Linux pushed, live wiring owed).
The retries-idempotency lens: a mutating operation may only be
retried under a stable operation reference — retrying a create
blind mints a second asset. Before D647 the design's outfit save
was a one-tap toast in React and absent in vanilla: no progress,
no partial state, no orphan warning.

What the design now specifies:

- **Save is a pipeline with named steps.** Both renderers carry a
  wearable-save card on Outfits showing each acknowledged step
  (Created ✓ · Uploaded ✓ · Inventory update unconfirmed), so
  progress is the grid's confirmation, not a spinner's promise.
- **Partial failure says what may exist.** An unconfirmed update
  reads PARTIAL and warns the new wearable may exist without
  being worn — an orphan is named, never silently evicted or
  presented as saved. Confirmation timeout is its own state,
  distinct from failure (C.17's state distinction).
- **Retry reuses the same save.** RETRY SAME SAVE resumes the
  existing operation reference; it never re-creates. KEEP DRAFT
  parks the work without wearing anything. Both actions meet
  the 44px floor in React; vanilla carries the same card/actions.

App follow-up recorded for the mirror loop: verify shipped shells
show per-step acknowledgement, PARTIAL/orphan copy on unconfirmed
updates, retry bound to the original save (no duplicate asset),
and no synthetic ids or unknown-type defaults reaching the UI;
re-queue any drift. Status at D647: Android PR #537 mirrored at
contract level (Windows local-only), live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.19 Login language pill + picker — autonyms, declared coverage (D649)

Source: Linkpoint-Android PR #569 (login language pill / searchable
picker), mirrored at contract level in mirror cycle 568 (Windows
local-only, iOS/macOS/Linux pushed, live wiring owed; the legs'
unknown-locale and zh-Hant defects recorded as not copied). The
localization-design lens: a reader finds their language in its own
script, layouts survive text expansion, and RTL mirrors flow —
not numerals, logos, or clocks. Before D649 neither renderer had
any interface-language surface on Login; the only language control
was chat translation in Settings.

What the design now specifies, identical in both renderers:

- **Pill on Login, picker behind it.** A 44px LANGUAGE pill under
  SETTINGS names the current choice by autonym (System default,
  Deutsch, 日本語, 繁體中文, العربية…); it opens a searchable
  listbox (search by autonym, English name, or code), rows are
  44px radio-style options with a visible selected mark, Escape
  closes, and selection updates the pill immediately.
- **System default is honest about unknowns.** The system row
  follows the device, and an unknown/unsupported system locale
  falls back to English — stated on the row, never a blank or
  raw locale tag. zh-Hant is its own row (繁體中文), never
  silently mapped to a different script.
- **Coverage is declared, not implied.** Each row carries its
  interface coverage; untranslated strings fall back to English.
  A partial language is labelled partial before it is chosen,
  not discovered string by string after.
- **RTL is a layout rule, not a row decoration.** The Arabic row
  renders RTL; choosing an RTL language mirrors content flow,
  navigation, and directional icons, while numerals, the logo,
  and clocks stay as they are. Containers stay flexible for
  expansion (German/Finnish-length labels wrap, never clip).

App follow-up recorded for the mirror loop: verify shipped shells
show the login pill + searchable picker with autonyms, system-
default unknown-locale fallback to English, zh-Hant distinct,
declared per-language coverage with English fallback, and RTL
mirroring that leaves numerals unmirrored; re-queue any drift.
Status at D649: Android PR #569 mirrored at contract level
(Windows local-only), live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.20 Docked detent host — AO is a viewport tool, not a modal (D651)

Source: Android PR #531 (docked-viewport detent host), mirrored at
contract level in mirror cycle 569, with AO's classification
reconciled as docked on every shell by mirror cycles 570–573
(Windows/macOS modal→docked, iOS two-stage Escape collapse). The
touch-ui lens: the handle is a real touch target (44px floor), and
nothing about the detent state may depend on hover. Before D651 the
design's AO surface was a floating panel only, and the picker row
called it FLOATING — the legs' divergence, preserved in the design.

What the design now specifies, identical in both renderers:

- **Three detents, one host.** The AO dock sits at the bottom of the
  3D viewport: **peek** (handle alone, 52px), **compact** (first
  three slots), **expanded** (all nine slots + the live-preview
  note). Tapping the handle cycles peek→compact→expanded→peek;
  ArrowUp/ArrowDown step one detent.
- **Handle, dots and chevron never disagree.** The grip, the three
  detent dots (active dot in pri) and the chevron (⌃ while more can
  be revealed, ⌄ at expanded) are all derived from the same detent
  value — the peek chevron cannot point the wrong way because it is
  not stored separately. The handle row is a full 44px target with
  `aria-expanded` and a label naming the current detent.
- **Non-modal live preview.** The dock is a viewport tool: no scrim,
  the scene and its controls stay live behind it, and slot changes
  preview in place (including at peek). Modal sheets remain for
  decisions that must finish; tools that tune the world dock.
- **Layered Escape, focus return.** Escape collapses one detent
  (expanded→compact→peek) and never dismisses the dock as a modal;
  at peek it is a no-op. Closing returns focus to the control that
  opened the tool. The picker row now reads DOCKED · <detent>.

App follow-up recorded for the mirror loop: verify shipped shells
host AO (and peer viewport tools) in the detent host at
peek/compact/expanded with handle+dots+chevron derived from one
detent value, live preview at every detent including peek, layered
Escape collapse-then-close with focus return, and no modal sheet
standing in for a docked tool; re-queue any drift. Status at D651:
Android PR #531 mirrored at contract level (Windows local-only),
live wiring still owed — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's PC/Android run.

### C.21 Unified PBR material — static/skinned, glowing mask, lit blend (D653)

Source: Android PR #527 (PBR material unify), mirrored at contract
level in mirror cycle 570 (Windows local-only, iOS/macOS/Linux
pushed, live wiring owed). The blender-pbr-materials lens: metallic
is binary in practice, base colour and emissive are sRGB while
metallic-roughness / normal / occlusion are Non-Color data, and
glTF normals are OpenGL (Y+). Before D653 the MATERIAL EDITOR
already carried emissive, normal-map and glow rows (D629), but
nothing said the static and skinned paths share one material, that
a glowing mask gates glow rather than the base, or that lit
blending is energy-conserving.

What the design now specifies, identical in both renderers:

- **One material, two vertex paths.** A RENDER PATH row reads
  "static · skinned · one material / unified": skinning changes
  how vertices move, never which factors, textures or alpha rules
  apply. There is no separate skinned material to drift.
- **Glowing mask is lit, and gates glow only.** The GLOW row now
  reads "lit · mask gates glow only / off · no mask": a mask
  selects where glow/emissive blooms; unmasked texels keep their
  lit base colour — the mask never darkens or replaces the base.
- **Lit blend conserves.** A LIT BLEND row reads "conserve gate ·
  no double light / on": blended lit surfaces pass the conserve
  gate, so diffuse + specular + glow cannot sum past the light
  that arrived; fullbright/emissive stay exposure-independent
  (C.13/D629) and are not a way around the gate.
- **Colour spaces are part of the contract.** Base colour and
  emissive textures are sRGB; metallic-roughness, normal and
  occlusion are Non-Color data, normals OpenGL Y+. A washed-out
  normal or wrong roughness is a colour-space defect, named as
  such rather than re-tuned by eye.

App follow-up recorded for the mirror loop: verify shipped shells
render static and skinned faces from the one unified PBR material,
glowing-mask texels lit with glow gated to the mask only, and
lit-blend passing the conserve gate with no double-lighting;
re-queue any drift. Status at D653: Android PR #527 mirrored at
contract level (Windows local-only), live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.22 Async load state — Idle is not Empty, failure is not Empty (D655)

Source: Android PR #523 (shared async state/feedback), mirrored at
contract level in mirror cycle 571 (Windows local-only,
iOS/macOS/Linux pushed, live wiring owed). The live-region-controller
lens: a state change a sighted user sees must be announced, politely,
from a region that already exists in the DOM — never created and
filled in the same breath, and never assertive for routine progress.
Before D655 the React Search screen had loading/timeout/error
branches but rendered timeout and error with one "SEARCH QUERY
TIMEOUT" card, and the vanilla Search screen had no named async
state at all: its empty text conflated "not searched yet" with
"searched, nothing found".

What the design now specifies, identical in both renderers:

- **One named state machine.** Every async surface carries
  AsyncLoadState — Idle / Loading / Loaded / Empty / TimedOut /
  Error — and the Search screen names it in a status line. Idle
  (fewer than 2 characters, nothing asked yet) is distinct from
  Empty (the search finished and matched nobody); Empty copy says
  so explicitly: "not a failure".
- **Failure never renders as Empty.** TimedOut and Error get their
  own cards and copy ("SEARCH TIMED OUT" vs "SEARCH FAILED", each
  stating it is not an empty result) with a 44px RETRY SEARCH
  affordance. Grid search times out at 8s.
- **Stale results are flagged, not masked.** While a refresh runs,
  and after it times out or errors, prior results stay visible and
  the status line says they are stale; a successful load clears
  the flag. AsyncActionFeedback follows the same rule: pending,
  succeeded and failed are distinct, and a failed action stays
  retryable rather than reading as done or as nothing.
- **Announced politely.** The status line is a permanent
  `role="status"` / `aria-live="polite"` / `aria-atomic="true"`
  region in both renderers, updated in place; loading, loaded
  counts, empty, timeout and error all pass through it.

App follow-up recorded for the mirror loop: verify shipped shells
carry AsyncLoadState with Idle distinct from Empty, TimedOut/Error
never rendered as Empty, the 8s grid-search timeout, stale results
flagged through refresh/failure, a polite live region, and a
Retry affordance; re-queue any drift. Status at D655: Android
PR #523 mirrored at contract level (Windows local-only), live
wiring still owed — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's PC/Android run.

### C.23 COF / Trash protected folders — present-but-disabled, spoken reason (D657)

Source: Android PR #609 (COF/Trash inventory guards), mirrored at
contract level in mirror cycle 579 (Windows local-only,
iOS/macOS/Linux pushed, live wiring owed). The ui-a11y lens: a
guarded action must not vanish or rely on colour alone — it stays
present, focusable, `aria-disabled`, and explains itself. Before
D657 neither renderer had a Current Outfit or Lost & Found folder
at all, and TRASH / MOVE TO… acted on any selection unchecked.

What the design now specifies, identical in both renderers:

- **Protected folders exist in the tree.** Current Outfit (with a
  worn link leaf), Lost & Found and Trash (with a link leaf) render
  as system folders; none of the three is ever a move destination.
- **Present-but-disabled with a spoken reason.** Selecting a COF
  link disables WEAR / MOVE TO… / TRASH (0.72 dock-dim, surf2,
  `aria-disabled`, still focusable at 44px); a `role="status"` line
  in the bulk bar reads "PROTECTED · Current Outfit is protected —
  Properties / Take Off stay available", and tapping a disabled
  action repeats that reason instead of acting. Properties and
  Take Off are never guarded away.
- **Trash loses use actions; restore wins.** A resolved link in
  Trash is not wearable/movable/trashable again — the reason says
  restore first. An item in both Current Outfit and Trash resolves
  to the Trash/restore state, never to COF use actions.
- **Unknown fails closed.** A selected item that does not resolve
  blocks the guarded actions with its own reason until it resolves;
  it is never treated as an ordinary item.

App follow-up recorded for the mirror loop: verify shipped shells
show COF/Trash guards present-but-disabled with spoken reason,
Properties/Take Off kept, resolved-link-in-Trash without use
actions, restore winning COF∩Trash, and fail-closed unknown items;
re-queue any drift. Status at D657: Android PR #609 mirrored at
contract level (Windows local-only), live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.24 HUD overlay scale + edge padding (D658)

Source: Android 764e98e0 (HUD overlay layout/padding), mirrored at
contract level in mirror cycle 583 (Windows/iOS/macOS/Linux
contract-level, live wiring owed; origin unshipped). The safe-area
lens: padding is a per-edge inset applied once — a safe-inset pad
never stacks on a second safe-area pad, and immersive (none) stays a
real choice, not a missing value.

What the design now specifies, identical in both renderers, in the
WORN HUDS picker (the sheet now stops propagation like its sibling
pickers, so adjusting a control cannot dismiss it):

- **Global scale 0.50–1.75.** One slider scales every worn HUD;
  the value is always shown as a multiplier (1.00× default) and the
  range is clamped at both ends, never wrapping or resetting.
- **Edge-padding presets + Custom.** None (0) / Compact (12,
  default — today's seats unchanged) / Comfortable (20) / Safe
  inset (28 in the mockup; in the app this is the platform inset —
  notch, home indicator — applied once). Hand-setting the padding
  slider switches the named state to Custom; picking a preset
  restores its exact value. The current preset and pixel value are
  always named in text, not colour alone.
- **One seat calculation.** Fit and pick share `hudSeat`: an
  edge-anchored HUD moves inward by the padding delta, but its
  centre never crosses the scene centre, so large padding on a
  narrow (flip) scene cannot push a left HUD into the right half.
  A centre-anchored HUD recentres on its own centre —
  (bottom − top) / 2 vertically, likewise horizontally — so scale
  and padding grow it symmetrically instead of drifting it.
  Bottom-anchored HUDs keep their bottom edge; top-anchored keep
  their top offset plus padding.
- **Targets stay honest.** Preset chips and both sliders are 44px;
  the status line (`role="status"`) announces scale and padding
  after every change.

App follow-up recorded for the mirror loop: verify shipped shells
carry global scale 0.50–1.75 with the value shown, the four presets
plus a Custom state, safe-inset from the platform inset applied
once, edge HUDs never centre-crossing under padding, centre HUDs
recentring by (bottom − top) / 2, and fit/pick sharing one padding
calculation; re-queue any drift. Status at D658: contract-level
mirrors only, live wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.25 Grounded-avatar terrain snap (D660)

Source: Android PR #588 "Snap grounded avatars to terrain surface in
LocalWorldSession" (merge 507f9c0c), mirrored at contract level in
mirror cycle 580 (Windows local-only, iOS/macOS/Linux pushed, live
wiring owed; origin unshipped). The character-input lens: actions, not
keys — Jump is an edge-triggered press (`wasPressed`, auto-repeat
ignored), never a held level, so holding Jump cannot bunny-hop.

What the design now specifies, identical in both renderers, on the
PLANET HOLD PADS panel (C.7/D625):

- **Grounding is a named state.** The status line always leads with
  GROUNDED, AIRBORNE or FLYING in text — never colour or fill alone —
  and stays a polite atomic live region.
- **Jump is gated on wasGrounded.** A press while grounded jumps
  (gravity applies the same tick); a press while airborne or flying
  stays present and explains itself ("Jump needs ground contact" /
  "Ground jump unavailable while flying") instead of silently
  no-oping, and its accessible name says so.
- **Landing is descent contact.** Only while descending and not
  flying does the avatar snap onto the terrain radius with radial
  velocity zeroed; underground positions clamp back to the surface.
  The mockup's 44px LAND control stands in for that contact and
  appears only while airborne. The snap is bounded — a cliff edge
  does not teleport the avatar down an unbounded drop — and
  non-finite position/velocity input is rejected, never propagated.
- **Fly turns the snap off.** FLY is a pressed-state toggle
  (`aria-pressed`, Fly on/Fly off names); Fly off falls, then the
  descent-contact landing above applies. Leave resets to grounded,
  as does closing the panel.

App follow-up recorded for the mirror loop: verify shipped shells
jump only from wasGrounded with edge-triggered input (no bunny-hop),
land only descending-and-not-flying with snap + zeroed radial
velocity, bound the cliff snap, clamp underground, reject non-finite
input, and resolve the fly-descend contradiction queued from PR #597;
re-queue any drift. Status at D660: contract-level mirrors only, live
wiring still owed — adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.26 Progress-track shape tokens (D662)

Source: Android PR #640 "progress-track tokens + ThemedCard
migration", mirrored at contract level in mirror cycle 581 (Windows
local-only, iOS/macOS/Linux pushed, live wiring owed; origin
unshipped). The design-system-tokens lens: component tokens derive
from the alias tier — a progress track is a component token of the
pack's card kind, never a hard-coded radius pasted per surface.

What the design now specifies, identical in both renderers
(`progressTrack`/`progressFill` in vanilla, `progressTrackLook`/
`progressFillLook` in React `theme/look.js`), on every progress bar
(update download, Collada conversion, asset upload):

- **Shape follows the card kind.** flat/rule/quiet packs get a
  square rect track; cap/tonal a full pill; chamfer a cut-corner
  track (3px clip, the card's 8px chamfer scaled to track height);
  soft a radius capped at the half-height threshold (3px on the 6px
  track); box the card radius token itself. The fill carries the
  same shape family as its track.
- **Borders are conditional.** Only bordered packs (box, soft,
  chamfer) draw a 1px track border; borderless packs stay
  borderless — a track must not invent chrome its cards refuse.
- **Height is invariant.** The track is 6px including any border
  (`border-box`), so adopting a bordered pack never shifts layout.
- **Semantics unchanged.** `role="progressbar"` with value/label as
  before; shape is presentation, the spoken percent is the state.

App follow-up recorded for the mirror loop: verify shipped shells
derive every progress track's shape from the themed card style
(flat rect, cap/tonal pill, chamfer cut, soft threshold), draw
track borders only on bordered packs, and route state/async/
destination cards through the themed card/badge/tile shapes;
re-queue any drift. Status at D662: contract-level mirrors only,
live wiring still owed — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android run.

### C.27 Modal-vs-docked input gate (D664)

Source: Android PR #645 (modal-vs-docked overlay gating), mirrored at
contract level in mirror cycle 582 (Windows local-only, iOS/macOS/
Linux pushed, live wiring owed; origin unshipped). The
modal-accessibility lens: a modal traps focus, closes on Escape and
returns focus to its trigger — and only a modal may block the world
behind it. Before D664 the design classified surfaces (C.20 docked
AO) but never said which class gates locomotion, so a docked tool
could silently inherit modal behaviour.

What the design now specifies, identical in both renderers (derived
`inputGate` in vanilla, the same derivation in React `World3D.jsx`,
rendered as a `role="status"` readout on the 3D view):

- **Only MODAL_SHEET blocks.** `anyOverlayOpen` gates world tools
  only on modal sheets (dialog, payment, balance, update, bug,
  crash, upload studio, bind, pickers, offline-account, soft-key
  menu). Camera-controls expansion is not an overlay and never
  gates.
- **Docked stays live.** A docked viewport panel (AO dock past
  peek, camera controls) with viewport focus keeps WASD/gamepad
  locomotion live; panel focus clears axes and passes navigation
  keys to the panel instead.
- **Text entry suppresses.** While a text field holds focus,
  keyboard and gamepad locomotion are both off — typing never
  walks the avatar.
- **Derived, announced, fail-closed.** The gate is computed from
  the open surfaces, never stored, and its readout announces
  changes via `role="status"`. An unclassified surface counts as
  modal until classified — unknown tools fail closed, never open.

App follow-up recorded for the mirror loop: verify shipped shells
gate tools only on modal sheets, keep locomotion live with a docked
panel open and viewport focused, clear axes on panel focus, suppress
locomotion under text entry, and classify unknown tools fail-closed;
re-queue any drift. Status at D664: contract-level mirrors only, live
wiring still owed — adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.28 RLVa run + sit locks (D666)

Source: Android PR #796 (RLVa run+sit locks: `@alwaysrun`,
`@temprun`, `@sitground`, `@sittp`), mirrored at contract level in
mirror cycle 591 (Windows local-only, iOS/macOS/Linux pushed, live
wiring owed; origin unshipped). The permission-UX lens: a denial
must explain itself in context, the recovery path stays
discoverable, and a denied user can still use the rest of the app.
Before D666 the design's only RLVa surface was the EEP parcel-apply
banner; run/sit locks had no audit surface at all.

What the design now specifies, identical in both renderers (lock
audit readout on the 3D view below the Combat Meter default seat,
`role="status"` title, sample lock set in the mockup):

- **Every lock named in text.** ALWAYS RUN, TEMP RUN, GROUND SIT
  and the sit-distance limit (`SIT ≤1.5m`) are listed by name with
  an active count — never colour, icon or absence alone. No locks
  reads `RLVA LOCKS · NONE` with run/sit stated unrestricted.
- **Locked controls present-but-disabled with a reason.** RUN and
  ground-sit stay visible and focusable; activating one explains
  the lock and points at the audit instead of acting or silently
  no-oping. Clearing a lock never destroys the user's own run
  preference underneath it.
- **Sit distance is a minimum across sources.** A bare `@sittp`
  means 1.5 m; several limits resolve to the smallest, and the
  audit shows that resolved metre value. Non-finite or malformed
  limits (`Infinity`, unparseable) are rejected, never treated as
  unlimited, and an unknown avatar position fails closed — a sit
  is never allowed on a position the viewer cannot verify.
- **Emergency clear is always enabled.** No lock may lock away
  the way out: EMERGENCY CLEAR (44px) stays enabled with locks
  active, with none, and under any other restriction; owner-say
  clearing is an additional path, never the only one. Clearing
  announces the new state via the status readout.

App follow-up recorded for the mirror loop: verify shipped shells
show run/sprint/ground-sit locks plus the resolved sit-distance
limit in an audit surface, locked controls present-but-disabled
with a spoken reason, emergency clear/disable always enabled,
unknown-position sit failing closed, and non-finite/malformed
`@sittp` rejected rather than fail-open; re-queue any drift.
Status at D666: contract-level mirrors only, live wiring still
owed — adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.29 SurfaceInfo touch surface (D668)

Source: Android PR #815 (SurfaceInfo Low117/118/119 template order
UV/ST/FaceIndex/Position/Normal/Binormal, 64B), mirrored at
contract level in mirror cycle 592 (all five shells, live wiring
owed; origin unshipped). The uv-mapping lens: UV is a transformed
mapping — texture-entry repeat/offset/rotation applied to the raw
surface coordinate — not the raw coordinate itself. Before D668 the
design had no touch-surface readout at all, so nothing stopped a
shell from presenting one value as the other.

What the design now specifies, identical in both renderers
(touch-surface readout on the 3D view, right seat below the RLVa
lock audit, clear of the AO HUD and Combat Meter defaults,
`role="status"` detail, sample surface in the mockup):

- **Raw ST and TE-transformed UV are separate, labelled values.**
  `ST RAW` is the untransformed surface coordinate; `UV TE` is the
  mapping after the texture entry's repeat/offset/rotation. UV may
  legitimately sit outside 0–1 and is shown unclamped — neither
  value is ever silently clamped, rounded into, or presented as
  the other, and a clamped display copy never replaces the raw
  barycentric/ST value underneath.
- **Face index is named.** The readout titles the touched face
  (`TOUCH SURFACE · FACE 3`); a synthetic centre or slab guess is
  never presented as a measured hit point.
- **Normal/binormal provenance is honest.** Each carries its
  status in text — measured, fallback, or unknown. An unknown or
  fallback binormal says so (`BINORMAL UNKNOWN — NOT FABRICATED`);
  a fabricated frame is never dressed as measured, and sign/frame
  conventions agree between HUD and world surfaces (one frame,
  named the same way in both).
- **Grab frame is stored; degrab only after grab.** Grab stores
  the touch frame, update moves within it, and degrab is offered
  only while grabbed/updated — never unconditionally, and never
  against a frame that was not stored. Inverse-scale handling is
  guarded: a degenerate scale fails closed to unknown rather than
  producing a plausible-looking coordinate.

App follow-up recorded for the mirror loop: verify shipped shells
distinguish raw ST from TE-transformed UV in touch/HUD surfaces
(unclamped, separately labelled), name the face, flag
normal/binormal fallback/unknown honestly with HUD/world frame
consistency, store the grab frame, gate degrab on an active grab,
and guard inverse-scale; re-queue any drift. Status at D668:
contract-level mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.30 Notecard embedded items (D670)

Source: Android PR #806 (LLEmbeddedItems preservation), mirrored at
contract level in mirror cycle 593 (all five shells, live wiring
owed). The form-state lens: an invalid form state must say so in
place (`role="alert"`, `aria-invalid`, described-by note) and the
submit control must show its blocked state rather than silently
doing a different, destructive thing. Before D670 the design had
no notecard editor surface at all, so nothing stopped a shell
from stripping embedded items on save without a word.

What the design now specifies, identical in both renderers
(editor strip at the foot of Inventory, sample notecard in the
mockup, three states cyclable for review):

- **Embedded count is explicit, before save.** Editing shows
  `EDIT NOTECARD · N EMBEDDED ITEMS` and states they will be
  preserved on save. The count is never hidden by coercion to
  zero, a null asset, or an unparsed block.
- **Malformed embedded block fails closed.** If the block cannot
  be read, the strip switches to `EMBEDDED BLOCK UNREADABLE`
  with `role="alert"` / `aria-invalid`, SAVE stays present but
  disabled-looking and explains itself when activated ("nothing
  was stripped"), and the note says save stays blocked until
  the block reads cleanly or the edit is discarded. A save that
  would silently strip embedded items is never offered.
- **Create is distinct from edit.** A new notecard reads
  `NEW NOTECARD · 0 EMBEDDED ITEMS` with a CREATE action —
  zero here means none exist yet, not "unknown", and no
  preservation promise is made or needed.

App follow-up recorded for the mirror loop: verify shipped
shells show the embedded-item count and preserved-on-save
notice in the notecard editor, fail closed (save blocked,
explained) on a malformed/null embedded block instead of
silently stripping, and keep create-vs-edit distinct; re-queue
any drift. Status at D670: contract-level mirrors only, live
wiring still owed — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's PC/Android run.

### C.31 Scaled-scene render scale (D671)

Source: Android PR #662 (offscreen scaled-scene FBO), mirrored at
contract level in mirror cycle 594 (all five shells, live
scaled-target wiring owed). The game-UI lens: a settings toggle
that changes image quality must show its applied state where the
user set it, in stable dimensions that do not shift layout as
values change. Before D671 the design had only a bare Dynamic
resolution toggle — nothing showed the applied scale, the
capability gate, or a degraded path.

What the design now specifies, identical in both renderers
(readout strip under Dynamic resolution scaling in Settings,
four states cyclable for review):

- **Applied scale is measured, never overstated.** At 1.00× the
  readout says `RENDER SCALE 1.00× · NATIVE` and that scaling is
  armed but not scaling; telemetry and copy never call 1.00×
  "active". A failed or non-finite reading shows as unknown,
  never as a guessed 0.50×.
- **Scaled state names the ladder and its damping.** Steps
  0.50 / 0.65 / 0.72 / 0.80 / 0.90 / 1.00 held by 0.03
  hysteresis and a 500 ms cooldown, so the image does not pump;
  HUD and text composite at native resolution — only the 3D
  scene scales. The frame-rate governor never drops draw
  distance below its 64 m floor.
- **Capability gate explains itself.** With no GLES 3 offscreen
  target the readout says so (`NEEDS GLES 3`) and that the scene
  renders direct at native resolution — the setting never
  silently does nothing.
- **Bloom failure degrades, never breaks or latches.** If the
  bloom target cannot allocate, bloom turns off, the scene
  keeps rendering, the state reads `BLOOM DEGRADED`, and it
  retries when conditions change — no permanent broken flag.

App follow-up recorded for the mirror loop: verify shipped
shells show applied render scale honestly (not "active" at
1.00×), ladder/hysteresis/cooldown behaviour, HUD/text at native
resolution over a scaled scene, the GLES 3 capability state,
bloom-degraded-not-broken recovery, and the 64 m draw-distance
floor; re-queue any drift. Status at D671: contract-level
mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.32 Unified HUD — authored seat, named states (D673)

Source: Android PR #842 (unified HUD presentation, native SL
root transforms), mirrored at contract level in mirror cycle
595 (all five shells, live wiring owed; unshipped — the
v2.0.0.575 build predates it). The interface-design lens: the
signature of a worn HUD is its authored seat — where its maker
put it, at the size its maker chose. A viewer that silently
auto-fits or recentres it has redesigned someone else's
interface without saying so. Before D673 the design's HUD
panels had seats and drag, but no stated native-scale rule and
no named offscreen, snapshot, or stereo states.

What the design now specifies, identical in both renderers
(readout on the 3D view below TOUCH SURFACE, four states
cyclable for review):

- **Native scale, authored transform preserved.** 1 m equals
  the full viewport height; `llSetPos` / `llSetScale` values
  are honoured without bounds-normalisation, and the only
  scaling is the user's own (0.05–10, shown as a value). One
  transform serves render, picking, accessibility and
  hovertext, so what is announced is what is touched.
  Animated HUD textures are isolated per prim; hovertext is
  projected and front-most only.
- **Offscreen is a recoverable state, not a correction.** A
  HUD authored partly or wholly off-viewport keeps its seat;
  the surface names the state and offers pan, edit, and
  user-scale as the way back. Nothing recentres it silently.
- **Snapshot suppression is named and atomic.** Hiding HUDs
  from a snapshot is one stated state, never a silent no-op;
  restoring returns only HUDs that were active — it never
  invents an active HUD or resurrects a detached one, and
  edit mode survives the round trip.
- **Stereo preview guards input.** In stereo preview, HUD
  tap/grab is guarded so a preview eye cannot steal input;
  the state says to exit stereo to interact. A non-finite
  transform is rejected outright, never collapsed to origin.

App follow-up recorded for the mirror loop: verify shipped
shells keep native-scale authored size/position with no
auto-fit, offscreen recovery via pan/edit/user-scale,
animated HUD textures, projected front-most hovertext,
named snapshot suppression with faithful restore, and the
stereo-preview input guard; re-queue any drift. Status at
D673: contract-level mirrors only, live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.33 Per-grid web-storage isolation (D675)

Source: Android PR #848 (per-grid WebView storage isolation),
mirrored at contract level in mirror cycle 596 (all five shells,
live wiring owed). The privacy-by-design lens: isolation is the
default, erasure is scoped and stated before it happens, and a
platform that cannot isolate says so instead of failing open.
Before D675 the design had no web-storage surface at all — the
Cache screen cleared asset caches but never said whose cookies
media-on-a-prim and web panels were using.

What the design now specifies, identical in both renderers
(readout on the Cache screen, four states cyclable for review):

- **The store in use is named, with counts.** `WEB STORAGE ·
  PER-GRID STORE` names the grid and its cookie/storage size;
  another grid's sessions never ride along, and switching grids
  never silently purges either store.
- **Clear-this-grid is scoped and non-destructive to the grid.**
  It removes that grid's cookies/storage only; other grids keep
  theirs and the grid stays in the grid list.
- **Clear-all ≠ delete-grid.** Clear-all empties every grid's
  web store (grid/cookie/size counts stated first) and keeps the
  grids; deleting a grid is a separate named action that also
  removes its saved login. The two are never one button.
- **No per-grid store is a visible fallback, not a silent
  shared profile.** The state reads `SHARED FALLBACK` and warns
  cookies set on one grid may be visible on another until
  cleared. A store that cannot be read shows as unknown, never
  as empty.

App follow-up recorded for the mirror loop: verify shipped
shells name the active grid's web store with counts, keep
clear-this / clear-all / delete-grid distinct with scope stated
before clearing, show the shared-fallback state where no
per-grid store exists, and never purge silently on a grid
switch; re-queue any drift. Status at D675: contract-level
mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.34 Planet render budgets (D677)

Source: Android PR #798 (PlanetRenderer budgets), mirrored at
contract level in mirror cycle 597 (all five shells, live wiring
owed). The performance-budget lens: a budget is a measurable,
applied constraint — what tier, what cap, what scale, and why —
not a preset label. Before D677 the design showed a generic
graphics-quality preset and the D671 render scale, but never the
planet renderer's applied budget or why a 30 FPS cap was on.

What the design now specifies, identical in both renderers
(readout on the Settings graphics section, six states cyclable
for review):

- **The applied budget is shown as measured.** Mesh tier, any
  30 FPS cap, dynamic-resolution scale and AA/dither reductions
  read as one applied state (`PLANET BUDGET · STANDARD APPLIED`
  and its capped siblings). A missing or non-finite reading
  shows as unknown — it never fails open to a guessed STANDARD.
- **Cap reasons stay distinct.** Constrained device, battery,
  thermal and picture-in-picture occlusion are four named
  reasons with their own scales; none is folded into a generic
  low preset, and a thermal/PiP cap lifts when its cause clears
  rather than becoming a permanent preset change.
- **Unsupported is shown, not claimed.** Where trim/pre-flight
  cannot run, the notice appears on this surface. Leave planet
  stays enabled in every budget state; post-processing controls
  are disabled with the reason instead of sitting dead; the
  trim registry lists every renderer, so one slot never hides
  another.

App follow-up recorded for the mirror loop: verify shipped
shells show the applied planet budget (mesh tier, 30 FPS cap
with its distinct reason, dynamic-resolution scale, reduced
AA/dither), show the trim/pre-flight unsupported notice with
Leave always enabled, and render unknown/non-finite readings
as unknown; re-queue any drift. Status at D677: contract-level
mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.35 Single viewport host (D679)

Source: Apple PR #208 (single viewport host / Filament 1.81 live
pipeline), mirrored at contract level in mirror cycle 604
(Windows/macOS/Linux + iOS origin; Android LOD histogram
flag-blocked, live wiring owed). The viewport lens: host state
is a snapshot/restore contract — camera, FOV and exposure
persist across recreation, so they are read back as preserved,
never silently reset. Before D679 the design showed graphics
quality, render scale and planet budgets, but never which host
owned the 3D view or what a backend switch preserved.

What the design now specifies, identical in both renderers
(readout on the Settings graphics section, five states
cyclable for review):

- **One host, backend-keyed, settings in place.** A single
  viewport host owns the 3D view, keyed to the active backend;
  graphics settings apply in place — changing quality never
  spawns a second host or restarts the session.
- **Recreation preserves the view.** A backend switch recreates
  the host in place after snapshotting camera, FOV, exposure
  and selection, and restores them after; the readout names
  the preservation instead of presenting a reset as normal.
- **Budgets and LOD as measured.** Texture/cache budgets show
  used-vs-cap with eviction state named (oldest unused first,
  never a silent flush-all; a failed allocation degrades one
  feature, not the scene), and the LOD histogram is a measured
  distribution whose unknown buckets stay unknown.
- **Degradation is named.** Dropped uploads and stale terrain
  appear on this surface with retry; no placeholder identity
  or eye position is invented while real data reloads.

App follow-up recorded for the mirror loop: verify shipped
shells show one backend-keyed viewport host with in-place
settings, recreation preserving camera/FOV/selection,
texture/cache budgets with named eviction, an LOD
histogram/readout, and named drop/stale states; re-queue any
drift. Status at D679: contract-level mirrors only, Android
LOD histogram flag-blocked and live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.36 Platform build slices (D681)

Source: Apple PR #211 (unified macOS Metal / visionOS), mirrored
at contract level in mirror cycle 605 (Windows/macOS/Linux +
iOS origin, Android verified; live wiring owed). The parity
lens: the same capability on every platform, with each
platform's slice named explicitly — an absent capability is a
labelled cell in the matrix, never a silent blank. Before D681
the design showed the viewport host and its budgets, but never
which platform slice was running or what a missing slice meant.

What the design now specifies, identical in both renderers
(readout on the Settings graphics section, five states
cyclable for review):

- **Per-SDK slices, fail-closed.** macOS Metal, iOS and
  visionOS each ship as their own named slice from one
  codebase; no platform rides inside another's build, and a
  missing slice fails the build closed and is named on this
  surface instead of being silently skipped.
- **Live vs fallback viewport, labelled.** When the live
  Metal viewport is unavailable on a slice, the fallback
  viewport runs and says so; a fabricated empty scene is
  never presented as the live view.
- **Immersive prim binding is per-prim.** Each prim binds its
  own callback slot in the immersive slice, so selecting one
  prim never overwrites another's handler; binding state
  shows per prim, not as one shared slot.
- **Absence is labelled, access is ungated.** A voice slice
  that is not in this build is named here with its reason
  instead of leaving a dead button, and accessibility and
  movement are never gated behind slice or immersive
  availability — focus, labels and locomotion stay reachable
  on whatever slice is running.

App follow-up recorded for the mirror loop: verify shipped
shells show per-SDK slice and CI fail-closed state, live-vs-
fallback viewport labelled (never a fabricated scene),
immersive per-prim binding, voice-slice absence labelled with
reason, and accessibility/movement ungated; re-queue any
drift. Status at D681: contract-level mirrors only, live
wiring still owed — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android
run.

### C.37 Focus provenance — one shared wrapper (D683)

Source: Apple PR #195 (shared focus wrappers with CI
guardrail, merge 9506d7cf), mirrored at contract level in
mirror cycle 606 (Windows/Linux + macOS a39adc95 closed it
all-five contract-level in cycle 607; live wiring owed).
Before D683 the design had a global `:focus-visible` rule
(D26) and a derived ring token (D240), but never said where
focus comes from: which component owns it, what a drawn
surface does, or what stops a new control shipping with no
visible focus at all. The readout sits in Settings →
CONTROLS in both renderers, five states cyclable for review.

What the design now specifies, identical in both renderers:

- **One shared wrapper.** Every custom control — chips, rail
  and tab buttons, panel triggers, filter pills — takes
  focus through one wrapper that owns the focus state and
  the ring. No control hand-rolls its own focusable, and the
  system focus effect is suppressed only where the custom
  ring replaces it, never bare (WCAG 2.4.7 / F78).
- **Two-colour ring.** Ring plus halo, contrast-verified
  against the surface it sits on (1.4.11 / 2.4.13), so focus
  stays visible on every palette and background.
- **Canvas surfaces are focusable.** Radar scope, minimap
  canvas and inventory texture preview take keyboard and
  accessibility focus through the same wrapper, keeping
  their labels and gestures; a canvas is never a keyboard
  dead end.
- **Header focus + restore.** A tool panel's header takes
  accessibility focus when the panel appears; closing the
  panel returns focus to the control that opened it, never
  to nowhere.
- **CI guardrail.** A static check rejects a bare focusable,
  or a suppressed system effect with no custom ring, before
  it ships — provenance enforced, not remembered.

App follow-up recorded for the mirror loop: verify shipped
shells route every custom control and canvas surface through
the shared wrapper, ring+halo clears contrast on every
palette/surface pair, panel headers take focus on appear and
restore to the trigger on close, and the guardrail runs in
CI; re-queue any drift. Status at D683: contract-level
mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.38 Localization ratchet + capability-gated world tools (D685)

Source: mirror cycles 607–610 — Apple #187 (daily-driver
localization ratchet) and #167 (capability-gated world
tools), contract-level on iOS/macOS/Linux/Windows(local),
Android spec-only with a named delta; the iOS origin defects
(invalid saleType read as for-sale, area-kind reverse
substring, derender defaulting on) closed at origin in cycle
610 and are folded into the world-tools states. Both readouts
sit in Settings → CONTROLS in both renderers, five states
each, cyclable for review.

Localization (#187), identical in both renderers:

- **Per-surface coverage.** Coverage is shown per surface
  across the 13 registered surfaces, never as one app-wide
  percentage; each surface names its state (translated /
  needs review / stale / unmigrated), and plural forms and
  right-to-left layout count as coverage, not just strings.
- **Offenders named.** Hardcoded strings are listed by
  surface against the ceiling; a marker inside a literal or
  comment earns no credit — the scan reads code.
- **Ratchet only moves down.** The ceiling can only fall;
  regenerating the baseline to green a red check, or
  re-baselining upward, is rejected.
- **Claimed ≠ migrated.** A claimed surface with hardcoded
  strings shows partial with the unmigrated count named.
- **Checker absent = unknown.** No checker, no pass: the
  state fails closed as unknown, and a duplicate key is an
  error, not a silent overwrite.

World tools (#167), identical in both renderers:

- **All capabilities, not any.** A tool enables only when
  every capability it needs is granted, and the granted set
  is named on the tool.
- **Read-only with reason.** Missing a write capability, the
  tool stays visible and read-only, missing capability
  named — never hidden, never partial-credit enabled.
- **Pending is not granted.** An in-flight request shows
  pending and stays disabled; denial returns to read-only
  with the denial stated.
- **Destructive confirms scope.** Scope and object count are
  named, with irreversibility, before anything runs.
- **Invalid fails closed.** An unrecognised sale type is
  never for-sale, an unknown area kind stays unknown, and
  derender defaults off.

App follow-up recorded for the mirror loop: verify shipped
shells show per-surface localization state with a down-only
ceiling and unknown-on-absent-checker, and world tools
all-capability gated with read-only reasons, pending,
destructive scope confirmation and fail-closed invalid
values; Android's #167/#187 clean-tree landing closes the
split; re-queue any drift. Status at D685: contract-level
mirrors only, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.39 Teleport failure classification (D687)

Source: mirror cycle 612 — Android #851 teleport failure
classification, contract-level on all five shells (Windows
local, Android origin), no all-five live parity yet. The
readout sits in Settings → CONTROLS in both renderers, five
states, cyclable for review. Error-message rule applied
(skill: error-messages): clarity first, a fix suggestion with
every failure, technical detail machine-readable in the
report rather than in the headline.

- **Expected rejection.** A known refusal (full region, ban,
  no landing point) shows the friendly localized reason and
  what to try next, and is not auto-reported as a bug.
- **Unexpected failure.** Auto-reported with a quotable
  reference and a retry offered; the report carries the
  technical detail.
- **Invalid target.** Retry once, then log out and back in;
  the raw server token is never the explanation shown.
- **Unknown prose.** Unrecognised server wording never leaks
  raw into the headline: a plain teleport-failed message
  plus retry, original wording kept in diagnostics only.
- **Provenance named.** Server-evidenced reasons and
  defensive fallbacks are labelled as what they are;
  prefixed tokens are normalised before matching so a known
  reason is not missed, and a fallback is never presented
  as server evidence.

App follow-up recorded for the mirror loop: verify shipped
shells show the friendly localized reason with next-step
guidance, expected refusals not auto-reported while
unexpected failures are, retry/logout guidance on the
invalid-target state, no raw-token or unknown-prose leak,
and classification provenance labelled; re-queue any drift.
Status at D687: contract-level mirrors only, live
TeleportFailed feed + auto-report sink still owed on
several shells — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.40 Unified profile, contacts and text box (D689)

Source: mirror cycle 613 — Apple #207 social/profile/contacts/
llTextBox, contract-level on Windows (local), macOS and Linux
with iOS as origin and Android verified-already except the
contacts merger; no all-five live parity yet. The readout sits
in Settings → CONTROLS in both renderers, five states, cyclable
for review. Form rule applied (skill: building-forms): every
field labelled, its limit and error state tied to the field for
assistive tech, never colour or placeholder alone.

- **Honest profile states.** Loading, loaded, unavailable and
  pending each read as themselves; no fabricated bio or UUID
  fills a gap. Unknown presence stays unknown, never Offline,
  and groups list only groups that are actually theirs — never
  inferred from chat, never a nil identity.
- **Contacts order.** Friends before local contacts, online
  before offline within each; local notes ride with the
  person. A location link is offered only for a real Second
  Life URL — any http(s) link does not qualify.
- **Ambiguous names.** Nothing merges on a name alone; an
  unconfirmed match stays visibly ambiguous, and a corrupt
  contacts store is named as corrupt, never rendered as an
  empty list.
- **Text box bytes.** The reply field counts UTF-8 bytes
  against the 254-byte limit as the user types, the count
  programmatically tied to the field. A refused reply stays
  queued with its text intact and dequeues only when sent.
- **Pending verbs.** Friend, teleport and mute actions show
  pending until the grid confirms: dispatched is not
  acknowledged, and no optimistic mutation presents itself
  as success. Labels are localized, never hardcoded English.

App follow-up recorded for the mirror loop: verify shipped
shells show honest profile states with unknown presence not
Offline and only real groups, friends-first/online-first
contacts with local notes and real-SLurl gating, ambiguous
names unmerged and corrupt stores named, the byte counter
with refused-stays-queued, and pending verbs that never read
as done; re-queue any drift. Status at D689: contract-level
mirrors only, live profile/friend/mute/teleport feeds and the
Android contacts merger still owed — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.41 Staged viewport engine (D691)

Source: mirror cycle 614 — Apple #216 staged Filament
migration delta, contract-level on Windows (local), macOS and
Linux with iOS as origin and Android on the LOD-histogram
catch-up; no all-five live parity yet. The readout sits in
Settings → CONTROLS in both renderers, five states, cyclable
for review. Engine-settings rule applied (skill:
engine-settings): a setting names whether it applies now or
needs a remount/restart, and read-only or dead configure paths
are never presented as working switches; its Unreal cvar
machinery is set aside.

- **Stable by default.** The shipped renderer stays the
  default; the experimental engine is a persisted opt-in,
  never silently promoted. If it cannot start, the fallback
  renderer is named, not hidden behind a black frame.
- **Opt-in that reaches.** The toggle is reachable from
  settings and names its effect before it is flipped — the
  viewport remounts, the scene reloads. An unreachable opt-in
  or a dead configure API is a defect, not a feature.
- **One typed effects control.** SSAO, anti-aliasing and
  screen-space reflections move together as one typed control
  so a preset cannot half-apply; changing it preserves
  fine-tuned parameters instead of discarding them silently.
- **Honest LOD buckets.** The level-of-detail histogram
  counts world geometry only — avatars and HUD attachments
  are excluded and say so. Unclassifiable entries land in a
  named invalid/unknown bucket, never folded into a real
  level.
- **No invented eye.** Invalid engine values are rejected or
  their coercion is named; the camera eye is measured, never
  fabricated to make a frame render.

App follow-up recorded for the mirror loop: verify shipped
shells show stable-default with a reachable persisted opt-in
naming its remount and its fallback, the combined
SSAO/AA/SSR control preserving fine parameters, and the LOD
histogram excluding avatar+HUD with a named invalid/unknown
bucket; re-queue any drift. Status at D691: contract-level
mirrors only, Android LOD catch-up and live engine switching
still owed — adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.42 State observation (D693)

Source: mirror cycles 615/616 — Apple #192 @Observable
migration and its follow-through, contract-level on iOS
(origin), macOS and Linux with Windows local and Android on
the lifecycle-collection catch-up (926 collectAsState sites,
0 lifecycle-aware at last count, dependency present); no
all-five live parity yet. The readout sits in
Settings → CONTROLS in both renderers, five states, cyclable
for review. State-management rule applied (skill:
state-management-patterns): one owner for a piece of state
with versioned, checked claims about it; its file-locking and
JSON-persistence machinery is set aside.

- **One owner.** Every piece of UI state has one writable
  owner; other surfaces reflect it. A duplicated snapshot
  store is a second truth waiting to disagree, not a cache.
- **Derived, not stored.** Derived values are projections
  from their source. Invalidation is per-property, equal
  values do not rebuild, and claimed migration counts are
  verified against actual counts, not marker greps.
- **Ignored means unread.** A field may be ignored only when
  nothing on screen reads it; ignored-but-UI-read is stale
  UI by construction.
- **Lifecycle-gated collection.** Stopped means silent,
  restart replays the latest value only, and one-shot events
  fired while stopped can be lost — named, not hidden.
  Busy/error are observed state, reset on success and logout.
- **No stale masks.** A coarse login snapshot never outlives
  logout, presentation state is observed rather than masked
  by imperative focus, thread isolation is even, and
  type-keyed lookup traps are defects.

App follow-up recorded for the mirror loop: verify shipped
shells show single-owner state with derived projections,
ignored fields genuinely unread, lifecycle-gated collection
with named one-shot loss, and busy/error resetting on
success/logout; re-queue any drift. Status at D693:
contract-level mirrors only, Android lifecycle collection
and live wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for
Joe's PC/Android run.

Adoption verified at D699 against mirror cycle 620, which
took this contract as its target: iOS landed and pushed
(equal-value guards, logout reset of the auto-reconnect
triple), macOS landed and pushed (@Observable batch 6,
account now tracked, ~73 stores remain), Linux landed and
pushed (controller-owned busy/login-error with an attempt
generation, so a late completion cannot resurrect state
after logout), Windows landed locally only (busy/error,
logout, lifecycle and focus-presentation; not pushed, not
verified on Windows), and Android is catch-up spec only —
login busy/error reset and no ignored-but-read field
verified, but lifecycle collection (926 collectAsState, 0
lifecycle-aware), 21 unnamed replay=0 one-shot losses, and
identity held in three stores not cleared on logout remain
the named gaps. Source-of-truth classification: this
appendix is the canonical contract, the shells above are
its adapters at different depths, and Android's three
identity stores are the competing copies to retire — the
illegal state is a second writable copy disagreeing with
the owner, and prose here does not enforce it; each
shell's guards and tests do. No all-five live parity, no
build shipped with this verification, adoption remains
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.43 Voice reconnect cue and identity refresh (D695)

Source: mirror cycles 617/618 — queued parity landed on
iOS/macOS/Linux with Windows local and Android on the
lifecycle-spec catch-up (Batch A 255/926, Batch B 288/926);
the Apple commits themselves were test-compile/naming fixes
with no behaviour. The readout sits in Settings → CONTROLS
in both renderers, five states, cyclable for review.
Signifier rule applied (skill: affordance-signifiers):
signifier strength matches whether the action can work —
a strong, filled, labelled cue only when pressing it helps,
and no cue at all when it cannot.

- **Derived cue.** The voice reconnect affordance is a
  projection — connected, no ICE restart running, scene
  active — never a stored flag that can disagree with the
  channel. When shown it is a 48pt/dp target.
- **Announce narrowly.** A restart is announced only while
  it runs in the active scene, once, naming the restart.
  Idle voice is silent: no cue, no chatter, no badge.
- **Identity by agent and session.** Switching to a
  same-name different agent refreshes every bound pane even
  when content matches; session renewal refreshes again,
  and an A-B-A return is a new session, not a resume.
- **One owner, honest selection.** Toggles and opt-ins have
  one writable copy, others reflect; a selection result is
  never discarded behind invented detail text, and
  presentation state is observed, not masked by imperative
  focus (C.42).
- **Defects, not patterns.** A stale account header from an
  untracked account field and a silent session replacement
  leaving bound UI stale are defects to re-queue on sight.

App follow-up recorded for the mirror loop: verify shipped
shells show the reconnect cue only as the derived
projection above at 48pt/dp, announce restart only in the
active scene with idle silent, and refresh bound UI on
same-name agent switch and session renewal without ABA;
re-queue any drift. Status at D695: contract-level mirrors
only, Android lifecycle work and live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.44 Unpack rez distance and done summary (D697)

Source: mirror cycle 619 — Apple 4c632414 (test-only
WorldTools unpack) set the contract: rez carries item,
measured distance, and a completion callback; done carries
item name and summary, with summary counts verified.
Windows landed it locally, Linux pushed rez-distance and
unpack-count fixes, Android verified the done contract with
a SafeUnpack / summary-policy gap queued. The readout sits
in Settings → CONTROLS in both renderers, five states,
cyclable for review. Feedback rule applied (skill:
feedback-loop-states-and-latency): every state is visible,
pending past a few seconds carries count and status text,
success stays put to be read, error is in place and
actionable.

- **Distance travels.** Item, measured rez distance, and
  completion travel together; the distance shown is the
  distance used — never dropped, guessed, or defaulted
  when the real value is missing.
- **Pending says how far.** While items rez, count and
  status text replace a bare spinner, and the trigger
  stays disabled against a duplicate unpack.
- **Done is verified.** Completion names the item and a
  summary counted from what actually rezzed, held in place
  to be read — not a blink, not copied from the request.
- **Partial is not success.** Missed items are counted and
  named in place with a next step; a partial never wears
  the success state or a generic error.
- **Defects, not patterns.** A dropped rez distance, a
  count that disagrees with the objects in world, and a
  silent partial are defects to re-queue on sight.

App follow-up recorded for the mirror loop: verify shipped
shells carry rez distance through the request, show
count-and-status pending with a disabled trigger, and
finish with item name plus verified-count summary (partial
named, never success-styled); re-queue any drift. Status
at D697: contract parity Windows-local / Linux, Android
summary-policy gap queued, live wiring still owed —
adoption is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.

### C.45 Session end and retranslation (D700)

Source: mirror cycle 621 — Linux landed a logout trigger
plus session-state reset on epoch change and retranslation
preserving input; iOS duplicate-blacklist no-change means
no publish; Android contacts-merger spec (UUID-only merge,
unknown presence distinct from offline, corrupt store
named not empty); mac @Observable batch 7; Windows
catch-up flag-blocked. The readout sits in Settings →
CONTROLS in both renderers, five states, cyclable for
review. Localization rule applied (skill:
i18n-localization): strings come from translation keys,
missing strings fall back rather than blank, and text
expansion plus RTL mirroring are layout inputs.

- **Logout is a transition.** The control fires the real
  session-end path — epoch change, session-state reset,
  signed-out surface. Disabling the dock while session
  data stays live is a dead logout, not a state.
- **Cleared vs kept is named.** Session-owned state
  (identity, presence, bound UI) clears; install-owned
  state (language, device prefs) survives; the surface
  states the split instead of leaving it to guesswork.
- **Retranslate in place.** A language switch relabels
  from keys and preserves entered text, selection, and
  cursor; the user's own words are never collateral.
- **Merge by UUID only.** Contacts never merge on display
  name; unknown presence is not offline; a corrupt store
  is named, not emptied; a duplicate add changes and
  publishes nothing.
- **Defects, not patterns.** Dead logout, retained
  session data, input lost to retranslation, name-based
  merge, corrupt-as-empty, and duplicate republishing
  are defects to re-queue on sight.

App follow-up recorded for the mirror loop: verify shipped
shells end the session on the logout trigger with epoch
reset, state the cleared/kept split, retranslate without
losing input, and merge contacts by UUID with honest
unknown/corrupt states; re-queue any drift. Status at
D700: Linux landed, Android spec-only, Windows
flag-blocked, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.46 Capability-gated hosts and the settings hub (D702)

Source: mirror cycle 622 — Apple capability-gated docked
hosts (unavailable / pendingBase / available, never
fabricate), a settings hub, and localization at 100%
catalog with typed strings plus a hardcoded-string
ratchet; mac gateway and the Linux notification-category
split (private / group / world, legacy fallback,
provenance) landed; Android six-literal delta spec'd;
Windows flag catch-up. The readout sits in Settings →
CONTROLS in both renderers, five states, cyclable for
review. Information-architecture rule applied (skill:
information-architecture): labels predict their contents,
category names stay consistent across navigation,
headings, and empty states, and the hierarchy stays
shallow with no orphaned paths.

- **Availability is reported, not invented.** A docked
  tool host is unavailable, pending-base, or available.
  Pending contents are unknown — never rendered as
  empty, never backfilled with a fabricated panel.
- **The hub's labels carry scent.** One shallow settings
  hub, user-word category names, identical wording in
  navigation, headings, and empty states; findability
  in a few steps, no dead ends.
- **Notifications split by provenance.** Private, group,
  and world categories each own their switch; a legacy
  setting migrates through a named fallback that shows
  which category inherited it.
- **Coverage is measured, with a ratchet.** Strings come
  from the typed catalog; the hardcoded count only moves
  down; missing translations fall back visibly.
- **Defects, not patterns.** Pending-as-empty, a
  fabricated available panel, one platform's renderer
  removal treated as universal, brittle audit needles,
  and rewriting an unchanged set are defects.

App follow-up recorded for the mirror loop: verify
shipped shells report host availability in the three
states without fabricating contents, keep hub labels
predictive and consistent, split notification categories
with named legacy migration, and hold the localization
ratchet; re-queue any drift. Status at D702: Apple/mac/
Linux landed at contract level, Android spec-only,
Windows flag-blocked, live wiring still owed — adoption
is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.47 Chat-log export as real plain text (D704)

Source: mirror cycle 623 — Apple 9984e75e ChatLog
plain-text export (UTF-8 data representation ahead of the
string proxy; proxy-only throws), now Linux landed,
Android verified-already, Windows delta queued
flag-blocked; mac commerce/task gateways and iOS
localized-header audit needles landed. The readout sits
in Settings → CONTROLS in both renderers, five states,
cyclable for review. Data-export rule applied (skill:
data-export): every export states its scope, record
count, and suggested filename before it leaves.

- **The bytes are the export.** The log leaves as UTF-8
  plain text — file, clipboard, or drag payload — from
  the data representation, never through a string proxy
  that throws when only the proxy is registered.
- **Empty is said, not exported.** An empty log states
  itself in place and offers no export; a load failure
  is a different state and names itself.
- **Pending contents are not proven-empty.** Commerce
  and task hosts report pending/unavailable honestly;
  a pending [] means unknown, with no fabricated rows
  and no action offered until available.
- **Headers audited by meaning.** Localized headers are
  checked by key, role, and fallback, not by pinning
  one language's exact string.
- **Defects, not patterns.** Proxy-only export failure,
  a stale proxy comment, per-closure reformatting, and
  brittle exact-count pins are defects.

App follow-up recorded for the mirror loop: verify
shipped shells export chat logs as real UTF-8 plain
text with scope/count/filename stated, keep the
empty-log state distinct from load failure, hold
commerce/task hosts pending-honest, and audit localized
headers by meaning; re-queue any drift. Status at D704:
Apple/Linux landed at contract level, Android
verified-already, Windows flag-blocked, live wiring
still owed — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's
PC/Android run.

### C.48 Configured deadlines and orphan reconcile (D706)

Source: mirror cycle 624 — Apple 2883ba3e unpack
verify deadline from timing config (not hardcoded
8000) and GridWeb orphan reconcile without a
pending-delete gate, now mac/Linux landed, Android
verified-already (startup orphan sweep gap spec'd),
Windows delta queued flag-blocked; iOS next Appetize
layer landed. The readout sits in Settings →
CONTROLS in both renderers, five states, cyclable
for review. Timeout rule applied (skill:
create-timeout): deadlines are per-operation config
with a named fallback state, never one global
hardcoded wait; its PHP machinery was set aside.

- **The deadline is config, not a constant.** Unpack
  verification waits against the timing
  configuration for that operation; a hardcoded 8000
  in the tracker is a defect, and the working state
  names what it is waiting on.
- **Timeout clears by name.** At the deadline the
  working state ends in an honest timeout naming
  the operation and its limit — never success-styled,
  never spinning forever; what verified stays
  counted, only the wait ended.
- **Orphans reconcile without a gate.** Known,
  non-live GridWeb stores are cleared by reconcile
  without waiting on a pending-delete gate, and
  cleanup reports what it removed.
- **Live and foreign stay.** A store a live web
  view uses is deferred; a store the registry does
  not know is untouched. Reconcile owns only what
  it can name and prove non-live.
- **Defects, not patterns.** Hardcoded waits,
  deadline-free working states, timeout-as-success,
  gated sweeps, and deleting live or foreign stores
  are defects.

App follow-up recorded for the mirror loop: verify
shipped shells read the unpack deadline from timing
config, clear working states into a named timeout,
reconcile known non-live GridWeb orphans without a
pending-delete gate, and defer live / leave foreign
stores; re-queue any drift. Status at D706:
mac/Linux landed at contract level, Android
verified-already, Windows flag-blocked, live wiring
still owed — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.49 Profile open and SLurl confirmation (D708)

Source: mirror cycle 625 — Apple 87da9e78 test-only
modal expectations (uncached own-profile = loading,
localized SLurl title), now a Linux contract with a
Windows delta queued and Android verified-already;
iOS Appetize tile-fetcher token fix and mac
@Observable batch 8 landed as fallback legs. The
readout sits in Settings → CONTROLS in both
renderers, five states, cyclable for review.
Modal-accessibility rule applied (skill:
modal-accessibility): one modal at a time, the
dialog labelled by its title, Escape closes, focus
lands inside and returns to the invoker.

- **Loading from the first frame.** Opening an
  uncached own profile while connected shows
  loading immediately; pending or unavailable is
  never flashed for a fetch that is simply still
  running. (Disconnected is a different state —
  mirror 626 refines it next.)
- **The hub steps aside.** The hub dismisses before
  the profile presents; modal surfaces never stack.
- **A SLurl asks first.** The confirmation title is
  localized and names the destination; following a
  link never teleports without an explicit yes, and
  cancelling changes nothing.
- **Cached means ready.** A cached profile opens
  without spinner theatre; a background refresh is
  named as refreshing and never blanks the details
  already in hand.
- **Defects, not patterns.** A pending/unavailable
  flash over a running fetch, a hub stacked under
  its profile, an unlocalized confirm title, and
  auto-teleport on link follow are defects.

App follow-up recorded for the mirror loop: verify
shipped shells show loading from the first frame
for a connected uncached own profile, dismiss the
hub before presenting, localize the SLurl confirm
title, and never auto-teleport; re-queue any drift.
Status at D708: Apple expectations are test-only,
Linux contract landed, Android verified-already,
Windows delta queued, live wiring still owed —
adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android
run.


### C.50 Disconnected own profile (D710)

Source: mirror cycle 626 — Apple 5afa436e made a
disconnected own profile unavailable with its reason
(refining c625's connected-uncached = loading), now a
Linux contract, an Android gap spec'd (loading flash
plus a misleading grid-timeout), and a Windows delta
queued flag-blocked; iOS HttpResponseCap header-time
cap and mac @Observable batch 9 landed as fallback
legs. The readout sits in Settings → CONTROLS in both
renderers, five states, cyclable for review.
UX-design rule applied (skill: ux-design — interaction
patterns and accessibility notes): every state names
what is true and what the person can do next; no state
borrows another state's costume.

- **Unavailable, with the reason.** Disconnected, the
  own profile says unavailable and why, localized, at
  once. No spinner, no fetch attempted — nothing is
  loading, so nothing claims to be.
- **Retained, flagged.** Cached details stay readable
  but flagged as retained; the unavailable verdict
  beats cached-ready, so old data never poses as
  current, and honesty is carried by the flag, not by
  blanking the page.
- **Loading keeps its meaning.** Connected and
  uncached still shows loading from the first frame
  (C.49); the three states — unavailable, retained,
  loading — are distinct and never flash through each
  other.
- **Retry is reconnect.** No retry control spins
  against a dead connection; reconnecting re-enables
  the fetch, and only a fetch actually made can end
  in a grid-timeout message.
- **Defects, not patterns.** An offline loading flash,
  a spinner over no fetch, "grid did not answer" for
  a request never sent, retained details dressed as
  fresh, and an offline retry loop are defects.

App follow-up recorded for the mirror loop: verify
shipped shells show disconnected own profile as
unavailable with the localized reason and no fetch,
retain cached details flagged, keep connected-uncached
loading, and gate retry on reconnect; re-queue any
drift. Status at D710: Apple + Linux landed, Android
gap spec'd, Windows delta queued flag-blocked, live
wiring still owed — adoption is **unverified in-app**,
and the live HUD/AO session remains queued for Joe's
PC/Android run.


### C.51 Bounded download cap and forwarding (D712)

Source: mirror cycle 627 — Apple 49b22629 was a
trivial optional-call syntax fix in the bounded-data
collector; Linux landed the forwarding contract
(task over session precedence, presence is not
implementation, completion to both, headers-alone
declared-length reject, exactly-once), iOS landed
the declared-length header fallback (identity-only;
encoded keeps the streaming cap), mac @Observable
batch 10 landed as fallback, Android's
disconnected-profile delta was spec'd, and the
Windows forwarding audit queued flag-blocked. The
readout sits in Settings → CONTROLS in both
renderers, five states, cyclable for review.
State-holder rule applied (skill:
compose-state-holder-ui-split — plain immutable UI
state plus callbacks): the surface renders one
named state at a time; cap, forwarding and cancel
verdicts arrive as state, never inferred in layout.

- **Declared decides early.** A declared length is
  judged from the headers alone; over-cap is refused
  up front and named too large, never half-fetched.
- **Unknown streams, never hangs.** No declared
  length (the -1 case) counts streamed bytes against
  the same cap and stops the moment it is crossed;
  progress is shown against the cap, not a fabricated
  total. Encoded bodies keep the streaming cap — a
  compressed length never governs the decoded cap.
- **Forwarding is explicit.** A per-task handler
  outranks the session handler; handler presence is
  not implementation, so unimplemented callbacks take
  the default action; completion reaches both sides
  exactly once.
- **Cancel is named.** A user cancel reads as
  cancelled; a cap refusal never borrows that word,
  and a cancel never reads as a failure.
- **Defects, not patterns.** Declared-length-only
  checks hanging on -1, presence-as-implements,
  one-sided or double completion, and cap-as-cancel
  are defects.

App follow-up recorded for the mirror loop: verify
shipped shells refuse over-cap declared lengths from
headers alone, stream unknown/encoded bodies against
the cap without hanging, forward task-over-session
with default action for unimplemented callbacks and
exactly-once completion to both, and name cancel
versus cap refusal distinctly; re-queue any drift.
Status at D712: Linux + iOS landed, mac fallback
landed, Android delta spec'd, Windows audit queued
flag-blocked, live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.52 GridWeb startup orphan sweep (D714)

Source: mirror cycle 628 — Android's GridWeb
startup orphan sweep was spec'd apply-ready
(ViewerHost init wiring after the custom-grids
load, alias sanitization, an unsupported backend
must not purge the default), Windows' disconnected-
profile delta queued flag-blocked, iOS landed the
declaredLength identity-only rule, mac @Observable
batch 11 and the Linux Filament handle lifecycle
landed as fallback. The readout sits in Settings
→ CONTROLS in both renderers, five states, cyclable
for review. Accessibility rule applied (skill:
ui-a11y — semantics before ARIA, 44px+ targets,
nothing by colour alone): the state is a named
status region, the cycle control is a real 48px
button with a visible label, and every verdict is
carried in words.

- **Load before sweeping.** The custom-grid list
  loads first; no store is judged an orphan against
  an empty or half-read list.
- **Only known orphans go.** Known non-live stores
  are removed and named; live views defer and
  foreign stores stay untouched.
- **Aliases cleaned first.** Sanitized aliases are
  what matching sees, so spelling variants neither
  orphan a live grid nor collide two grids.
- **Default survives unsupported.** An unsupported
  backend keeps the default grid, labelled
  unsupported — capability is not deletion.
- **Defects, not patterns.** Sweep-before-load,
  raw-alias matching, purging the default, and
  silent removal are defects.

App follow-up recorded for the mirror loop: verify
shipped shells wire the sweep after the custom-grid
load, sanitize aliases before matching, keep the
default on unsupported backends, and name removals;
re-queue any drift. Status at D714: Android spec
apply-ready, iOS/mac/Linux fallback landed, Windows
queued flag-blocked, live wiring still owed —
adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android
run.


### C.53 Cap verdict before transport cancel (D716)

Source: mirror cycle 629 — Apple's cap-error
finish-before-cancel landed on iOS/mac/Linux,
Android was verified already (a test-type gap
spec'd), and Windows' 629-1 delta stayed queued
flag-blocked. The readout sits in Settings
→ CONTROLS in both renderers, five states, cyclable
for review. Error classification applied (skill:
async-jobs — permanent failures are classified
apart from transient ones and never retried as
something they are not): a cap rejection is a
permanent verdict with its own words, and the
transport cancel that follows it is cleanup.

- **Verdict first.** The cap refusal finishes and
  is recorded before the transport is cancelled,
  so the surface deterministically says too large
  — never a cancellation error for a rejection.
- **User cancel stays a cancel.** A stop the
  person asked for carries no cap language; the
  origin of the stop picks the words.
- **Stall said aloud.** Headers without a body
  hit a named bound; a watchdog is a belt, never
  the sole guard.
- **Double limits named.** Where a mock cannot
  reproduce the real transport, the limit is
  written beside the check.
- **Defects, not patterns.** Cancel-first races,
  rejection-as-cancelled, polling the task
  response as proof, and compressed length
  governing the decoded cap are defects.

App follow-up recorded for the mirror loop: verify
shipped shells finish the cap verdict before any
transport cancel, keep genuine user cancels
labelled cancelled, bound and name headers-only
stalls, and record test-double limits; re-queue
any drift. Status at D716: iOS/mac/Linux landed,
Android verified-already, Windows queued
flag-blocked, live wiring still owed — adoption
is **unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android run.


### C.54 Typed status notice, single owner (D718)

Source: mirror cycle 630 — Linux's typed
StatusNotice with a single owner/projection
landed, iOS finished plain Text literals, mac
@Observable batch12 landed; Android's typed
cap-error test spec and Windows' 629-1 items
stayed queued flag-blocked. The readout sits in
Settings → CONTROLS in both renderers, five
states, cyclable for review. Localization
applied (skill: i18n-localization — kinds/keys,
not raw text; fallback never blank): the notice
carries its kind, and words are rendered from it
in the current language.

- **One owner, typed.** Status is a typed notice
  with one owner and one projection, never a
  loose string any writer can overwrite.
- **Language switch re-translates.** Status and
  title re-render in the new language from the
  typed notice; nothing stands in the old
  language waiting for a fresh event.
- **Transient survives redundancy.** A passing
  notice is not clobbered, cleared, or re-clocked
  by a redundant session update that changes
  nothing.
- **Verbatim until typed.** A profile notice with
  no typed form yet shows word for word as it
  arrived, never paraphrased into a kind it is
  not.
- **Defects, not patterns.** Multi-writer string
  status, old-language status after a switch, a
  cancel issued more than once or a throwing
  finish callback crossing the boundary, and
  generation wrap reusing a live value are
  defects.

App follow-up recorded for the mirror loop:
verify shipped shells keep status as a typed
single-owner notice, re-translate status+title on
language switch, keep transient notices through
redundant session updates, and show untyped
profile notices verbatim; re-queue any drift.
Status at D718: Linux/iOS/mac landed, Android
spec'd, Windows queued flag-blocked, live wiring
still owed — adoption is **unverified in-app**,
and the live HUD/AO session remains queued for
Joe's PC/Android run.


### C.55 Identity-keyed profile notice (D720)

Source: mirror cycle 631 — Linux's typed,
identity-keyed profile notice (retranslates,
Resident fallback) landed, iOS interpolated
Text batch1 landed (10 formatted templates,
catalog 2680, ratchet 20→10), mac @Observable
batch13 landed, Apple cap-stub finish past;
Android literals Batch A and Windows 631-1
stayed spec'd dirty/flag-blocked. The readout
sits in Settings → CONTROLS in both renderers,
five states, cyclable for review. Localization
patterns applied (skill: i18n-date-patterns —
ICU-style templates with named placeholders,
locale owns word order and plurals, never
concatenated fragments).

- **Keyed by identity.** Same-name residents
  stay distinct; dedupe/suppression key on
  resident identity, never the display name.
- **Empty name falls back.** Unknown name
  reads as a localized Resident label; the
  separator appears only with a name before
  it, never a bare ": reason".
- **Templates, not glue.** Formatted strings
  are single templates whose placeholders
  match across locales.
- **Cap doubles finish.** Declared stubs are
  finished, the verdict asserts at headers,
  and a negative control proves refusal.
- **Defects, not patterns.** Preformatted
  English status, name-keyed suppression,
  vacuous cap tests, and wall-clock timing
  asserted as correctness are defects.

App follow-up recorded for the mirror loop:
verify shipped shells key profile notices by
identity with the Resident fallback, keep
formatted-string placeholders matching across
locales, and keep cap test doubles finishing
stubs with negative controls; re-queue drift.
Status at D720: Linux/iOS/mac/Apple landed,
Android/Windows spec'd flag-blocked, live
wiring still owed — adoption is **unverified
in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.


### C.56 Typed teleport notice (D722)

Source: mirror cycle 632 — no new origin
landing; iOS interpolated Text finished
(formatted templates, catalog 2697,
hardcoded-Text ratchet 35→0, state words
localized not English branches), mac
@Observable batch14 (~41 stores remain),
Linux typed teleport notice (reasonCode /
expected / autoReport in identity, inner
text re-localizes, unknown prose verbatim,
known codes never raw token) landed;
Android Batch A/B and Windows queue stayed
spec'd dirty/flag-blocked. The readout sits
in Settings → CONTROLS in both renderers,
five states, cyclable for review.
Localization patterns applied (skill:
axiom-localization — catalog templates with
placeholders, plurals and word order owned
by the locale, never concatenated
fragments or hardcoded strings).

- **Reason is identity.** reasonCode,
  expected and autoReport travel as typed
  data; same words, different reason stay
  distinct notices.
- **Whole notice retranslates.** A language
  switch re-renders inner reason and wrapper
  together; nothing stays frozen in the
  language it first appeared in.
- **Unknown verbatim, known never raw.**
  Unrecognised prose shows exactly as
  received; a known code always renders as
  words, never the raw token.
- **Ratchet at zero.** Formatted strings are
  catalog templates with placeholder parity;
  state words are localized values, not
  English branches in code.
- **Defects, not patterns.** Frozen
  localized inner text, a discarded
  reasonCode, English interpolation
  branches, and manual plurals or
  concatenated literals escaping the audit
  are defects.

App follow-up recorded for the mirror loop:
verify shipped shells carry teleport notices
as typed identity that retranslates whole,
show unknown prose verbatim with known codes
never raw, and keep the hardcoded-text
ratchet at zero with template placeholder
parity; re-queue drift. Status at D722:
iOS/mac/Linux landed, Android/Windows spec'd
flag-blocked, live wiring still owed —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for
Joe's PC/Android run.


### C.57 Typed login error (D724)

Source: mirror cycle 633 — no new origin
landing; iOS teleport-observation test
timing (deadline wait, single-loop
stability, no fixed-sleep exact counts),
mac @Observable batch15 (~37 stores,
account-tracked panes), Linux typed
loginError (code identity, re-localizes,
unknown verbatim, critical suffix
preserved) landed; Android Batch C ratchet
slack 143 and Windows own-profile
precedence stayed spec'd dirty/flag-blocked.
The readout sits in Settings → CONTROLS in
both renderers, five states, cyclable for
review. Error-message patterns applied
(skill: error-messages — clear, actionable
words with machine-readable identity kept
separate from the human text).

- **Code is identity.** A failed login
  keeps its error code as typed data; the
  code decides what renders and is never
  discarded.
- **Canonical words, never blank.** A known
  code re-renders in the current language
  from its identity; it never shows blank
  and never as the raw token.
- **Unknown verbatim.** Unrecognised detail
  shows exactly as received under the
  canonical words.
- **Critical suffix preserved.** The part
  that says what must happen next survives
  localization whole, never trimmed.
- **Defects, not patterns.** A discarded
  error code, a blank or raw-token known
  code, a trimmed critical suffix, and a
  hardcoded-text ratchet ceiling left above
  the actual count are defects.

App follow-up recorded for the mirror loop:
verify shipped shells carry login errors as
typed code identity with localized canonical
words, verbatim unknown/critical detail, and
ratchet ceilings at the actual count;
re-queue drift. Status at D724: iOS/mac/Linux
landed, Android/Windows spec'd flag-blocked,
live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android
run.


### C.58 Release symbols (D726)

Source: mirror cycle 634 — Android
no-minify origin (release minify/shrink
off, publish mapping-note), Linux
ReleaseSymbolPolicy (no-strip,
gc-sections bounded, SYMBOLS-NOTE),
iOS visionOS patch gated on xros slices
(root-caused XCFramework break) plus
SwiftLint fix, mac @Observable batch16
(~33 stores remain) landed; Windows
release-integrity (no blanket opt-off,
PDB/rooted registrars) stayed spec'd
flag-blocked. The readout sits in
Settings → CONTROLS in both renderers,
five states, cyclable for review.
Error-recovery patterns applied (skill:
error-recovery — graceful degradation
and partial success stated plainly,
never hidden behind a blanket claim).

- **Crashes stay readable.** A release
  build keeps its symbol names; no
  minify, shrink, or strip turns a crash
  report into bare addresses.
- **Gate is part of the change.** A
  platform patch applies only to that
  platform's slices; ungated, it breaks
  another platform's bundle.
- **Policy travels.** The release carries
  a plain symbols/mapping note so crash
  readers know what names to expect.
- **Partial said plainly.** Shells with
  the policy and shells still spec'd are
  named as such, never implied complete.
- **Defects, not patterns.** Blanket
  minify/strip opt-offs, dead-code
  removal eating needed sections, an
  ungated platform patch, and silently
  missing symbols are defects.

App follow-up recorded for the mirror loop:
verify shipped shells keep release names
readable with gated platform patches and
a travelling symbols note, partial
coverage named per shell; re-queue drift.
Status at D726: Android/Linux/iOS/mac
landed, Windows spec'd flag-blocked,
live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android
run.


### C.59 Test environment (D728)

Source: mirror cycle 635 — Android
CI-only origin (explicit testedAbi,
fresh GMD install, no cached image),
Linux CiTestEnvironmentPolicy plus its
first CI workflow landed, iOS plural
{count}→%lld catalog fix and mac
@Observable batch17 landed; Windows
ci635 explicit-arch/no-install-cache
stayed spec'd flag-blocked. The readout
sits in Settings → CONTROLS in both
renderers, five states, cyclable for
review. Cache discipline applied
(skill: gitlab-ci-artifacts-caching —
cache is best-effort speed, never a
guaranteed input; key it on verified
content, not on install state).

- **Tested arch is built arch.** The
  architecture under test is named
  explicitly; an unset provider silently
  testing something else voids the run.
- **Fresh install, no cached image.**
  Only hash-verified immutable downloads
  may be cached — never an install
  directory or restored system image —
  and fresh-install metadata is verified.
- **Plurals carry their number.** A
  plural string carries its numerical
  specifier (%lld); a bare {count} group
  that drops the count is a defect.
- **Partial said plainly.** Shells with
  the policy and shells still spec'd are
  named as such, never implied complete.
- **Defects, not patterns.** An unset
  arch provider, a cache-restored system
  image, a swallowed stale-removal
  failure, and a {count} plural group
  are defects; a green run on an unnamed
  environment proves nothing.

App follow-up recorded for the mirror loop:
verify shipped shells name tested arch ==
built arch, cache only hash-verified
immutable downloads, verify fresh-install
metadata, and carry plural specifiers;
re-queue drift. Status at D728:
Android origin verified, Linux/iOS/mac
landed, Windows spec'd flag-blocked,
live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android
run.


### C.60 Observable stores (D730)

Source: mirror cycle 636 — mac
@Observable batch 18 landed with about
25 stores remaining, Linux CI arm64
parity landed, iOS Appetize duplicate
cleanup c0c125db landed; Android and
Windows observable spec deltas stayed
dirty / flag-blocked. The readout sits
in Settings in both renderers, five
states, cyclable for review. Source of
truth discipline applied (skill:
source-of-truth-preflight — one
canonical owner per surface; duplicate
models are illegal states, not caches).

- **Migration counted honestly.** The
  remaining store count is named; the
  migration is never claimed finished
  while stores remain on the old model.
- **Unchanged invalidates nobody.**
  Writing the value a store already
  holds rebuilds no window and
  re-renders no list.
- **One entry per fact.** Duplicate
  locale and presence entries are
  removed; each fact keeps exactly one
  canonical entry.
- **Every leg named.** CI architecture
  legs (including arm64 parity) are
  named; an unrun leg is never green,
  and parity means the same suite.
- **Defects, not patterns.**
  Per-window stale caches, duplicate
  entries, a completion claim ahead of
  the count, and an unrun leg reported
  green are defects.

App follow-up recorded for the mirror loop:
verify shipped shells keep one owner per
observable store, unchanged writes
invalidate nobody, locale/presence facts
have single entries, and CI legs are
named with parity suites; re-queue drift.
Status at D730: mac/Linux/iOS landed,
Android/Windows spec'd dirty or
flag-blocked, live wiring still owed —
adoption is **unverified in-app**, and
the live HUD/AO session remains queued
for Joe's PC/Android run.


### C.61 Full suite (D732)

Source: mirror cycle 637 — mac
@Observable batch 19 landed with about
21 stores remaining and a latent
private-reports defect fixed, Linux
full-suite CI landed (328 harnesses
under ctest on both legs, shared stub
compiled once, no exclusions); iOS
Appetize c0c125db verdict queued the
type-check-timeout and platform-gated
sendChatLine layers as G-637-1; Android
flow census corrected to 167 non-private
flows in one god-host, Windows
multi-window fan-out spec'd. The readout
sits in Settings in both renderers, five
states, cyclable for review. Coverage
discipline applied (skill:
test-coverage-analyzer — measure what
actually runs and name the gaps, never
report a registered-but-unrun harness
as covered).

- **Registered equals run.** Every
  registered harness runs on every leg;
  a silent exclusion is a gap wearing a
  green badge, and shared fixtures
  compile once rather than per harness.
- **Each window fresh.** State fans out
  to every window with per-window
  freshness shown; a stale sibling window
  is a defect, not a cache.
- **Remainder counted.** The observable
  migration remainder stays named until
  it reaches zero (batch 19, about 21
  remain).
- **Invisible is named.** A
  platform-gated member invisible to its
  sibling target is named and queued,
  not discovered at link time; a
  monolithic view body that defeats the
  type-checker is split.
- **Defects, not patterns.** Silent
  exclusions, stale sibling windows,
  publicly writable session truth, and
  a god-host crowding 167 flows are
  defects.

App follow-up recorded for the mirror loop:
verify shipped shells run their full
registered suite on every leg with no
silent exclusions, fan state out fresh to
each window, keep the migration remainder
counted, and name platform-gated gaps;
re-queue drift. Status at D732: mac/Linux
landed, iOS layers queued G-637-1,
Android census corrected, Windows spec'd,
live wiring still owed — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.


### C.62 Narrow panel (D734)

Source: mirror cycle 638 — Android
#853 stacked the Friends header full
panel width with the segmented bar
scrolling on panel width under 360dp
(unshipped at c638 close); iOS, mac
and Linux landed the same policy
(ViewThatFits picker, 28pt header
with tooltip/a11y, degenerate width
scrolls); Android residue (helper and
AdaptiveCompactNavBar still window-only)
and the Windows np638 spec stayed
queued. The readout sits in Settings
in both renderers, five states,
cyclable for review. Container
discipline applied (skill:
designing-layouts — a component adapts
to its container, not the viewport;
min-width: 0 prevents overflow
starvation).

- **Identity stacks.** On a narrow
  panel the Friends identity header
  takes the full panel width and its
  actions flow underneath; the name is
  never weighted against buttons in
  the same row.
- **Panel width decides.** The
  segmented bar scrolls when the
  panel itself is under 360dp, judged
  on panel width, never window width;
  a degenerate width scrolls rather
  than collapsing.
- **Labels whole or scrolled.** Tab
  labels are never truncated into
  guesses to fit; when they cannot
  fit, the bar scrolls.
- **Row name priority.** Each row
  name truncates at the tail only when
  space truly runs out, full name
  reachable by tooltip and
  accessibility label.
- **Defects, not patterns.** A
  starved weighted name, a
  window-width scroll key, a
  hardcoded fallback title, and
  source-scraping regression tests are
  defects.

App follow-up recorded for the mirror loop:
verify shipped shells stack the Friends
header full panel width, scroll the
segmented bar on panel width under
360dp, keep tab labels whole, and give
row names priority with tail-only
truncation; re-queue drift. Status at
D734: iOS/mac/Linux landed, Android
residue and Windows spec queued, live
wiring still owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.63 Panel consumer (D736)

Source: mirror cycle 639 — queued
parity, no new origin landing. Android
residue re-verified: the panel-width
helper was window-only with a hardcoded
360 and the segmented composable never
called it; Windows np638 spec added the
container-width seam with degenerate/NaN
scroll, bring-into-view and clamp rules;
iOS landed a drift subset while its
Appetize legs failed; mac observable
batch 20 left about 17 stores; Linux
landed a single-owner Friends panel
consumer, probe still pending. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Accessibility discipline applied
(skill: ui-a11y — 48px cycle target,
role=status title, region labelled by
state, keyboard Enter/Space in vanilla,
native button in React, meaning never
carried by colour alone).

- **Wired, not just written.** A panel
  policy counts only when the segmented
  bar itself calls it; an uncalled helper
  beside a hardcoded threshold is not
  implementation.
- **One container seam.** Panel width
  arrives through a single seam; zero,
  negative or non-finite width scrolls
  instead of collapsing, the active tab
  is brought into view, and scrolling
  clamps at both ends.
- **Remainder counted.** Observable
  batch 20 is recorded with about
  seventeen stores remaining; the count
  stays named until it reaches zero.
- **Verdicts named.** A failed device
  leg is named with its successor queued,
  and a pending probe is labelled
  pending — neither is painted green.
- **Defects, not patterns.** A dead
  helper, a hardcoded threshold, a
  window-width fallback, a silently
  green failed leg, and a pending probe
  reported as passed are defects.

App follow-up recorded for the mirror
loop: verify shipped shells call the
panel policy from the segmented bar
through one container seam, scroll on
degenerate width, bring the active tab
into view with clamped scrolling, count
the observable remainder, and name
failed or pending legs honestly;
re-queue drift. Status at D736:
iOS/mac/Linux landed subsets, Android
residue and Windows spec queued, live
wiring still owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.64 Renderer recovery (D738)

Source: mirror cycle 640 — Android
#853 Friends panel-width completion
plus #856 interrupted-Filament-start
recovery; iOS, macOS and Linux landed
#856 translations (Reduced Metal,
degraded-profile banner, proven-engine
revert), Windows ra640 is spec-only
behind its flag, and the Android
nav-bar residue stays queued. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Recovery discipline applied
(skill: error-recovery — bounded
retry, graceful degradation to a
proven fallback, transparent partial
success, cancellation propagates; its
multi-agent machinery set aside).

- **Revert once, named.** A leftover
  start marker reverts the persisted
  risky backend to the proven one
  exactly once, the banner names what
  changed, and the marker clears so
  the notice never repeats.
- **Malformed never reverts.** A
  garbage or unparseable marker is
  ignored; it cannot trigger recovery
  or override the user's chosen
  backend.
- **Retry is explicit and bounded.**
  Re-choosing the experimental backend
  arms exactly one fresh attempt, with
  the marker written before
  initialisation begins so a startup
  crash is caught; no automatic retry
  loop.
- **Optional failure degrades alone.**
  An optional material or shader
  failure degrades that material while
  the scene keeps rendering;
  cancellation propagates and is never
  reported as success.
- **Defects, not patterns.** A
  crash-looping persisted experimental
  backend, a garbage marker triggering
  a revert, a repeating notice, and a
  marker armed after initialisation
  are defects.

App follow-up recorded for the mirror
loop: verify shipped shells revert a
leftover-marked risky backend once
with a named notice, ignore malformed
markers, arm one explicit retry with
the marker written before init, keep
optional-material failure non-fatal,
and propagate cancellation; re-queue
drift. Status at D738: iOS/mac/Linux
landed translations, Android origin
verified with nav-bar residue queued,
Windows spec flag-blocked, live wiring
still owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.65 Marker durability (D740)

Source: mirror cycle 641 — Android
origin lint-only (the synchronous
crash-marker commit must never become
async under lint pressure); iOS
viewport mark-before-engine /
clear-after-start wiring, macOS
@Observable batch 21, and the Linux
render-attempt durability policy
landed; Windows ra640 durability is
spec-only behind its flag. The readout
sits in Settings in both renderers,
five states, cyclable for review.
Crash-context discipline applied
(skill: crash-instrumentation —
capture the state that explains the
crash before it happens, bounded and
deliberate; its SDK/breadcrumb
machinery set aside).

- **Sync by design.** The marker is
  committed synchronously and durably
  before the experimental engine
  starts, on every shell; a lint rule
  or tidy refactor never moves it to
  an async path.
- **Sync failure fails closed.** If
  the commit cannot be made durable,
  the risky start does not happen —
  the proven profile runs and the
  notice names why.
- **Clean writes nothing.** A proven-
  profile launch writes no marker, so
  clean history is never mistaken for
  an interrupted start.
- **Clear is synced too.** Removing
  the marker after a successful start
  carries the same durability as
  arming it.
- **Defects, not patterns.** An async
  marker write, an unmarked
  experimental start, and a marker
  resurrecting after an unsynced clear
  are defects.

App follow-up recorded for the mirror
loop: verify shipped shells commit the
marker synchronously before any risky
start, fail closed to the proven
profile with a named notice when the
commit fails, write nothing on a clean
launch, and clear with equal
durability; re-queue drift. Status at
D740: iOS/mac/Linux landed, Android
origin verified lint-only, Windows
spec flag-blocked, live wiring still
owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.66 Attempt gate — optional staging and single-flight (D742)

Source: mirror cycle 642 — Apple
origin type-checker body split,
behaviour preserved, nothing to
mirror; iOS staged-optional material
runner (per-material failure skips,
cancellation propagates), macOS
@Observable batch 22, and the Linux
render-attempt single-flight gate
landed; Windows ra640 T21-T32 is
spec-only behind its flag. The readout
sits in Settings in both renderers,
five states, cyclable for review.
State-holder discipline applied
(skill: compose-state-holder-ui-split
— one owner holds attempt state, the
surface renders plain state plus a
cycle callback; its Compose machinery
set aside).

- **Optional skips one item.** Staging
  optional materials is non-fatal per
  item on every shell: a failed
  material is skipped and named, the
  rest of the pass continues.
- **Cancellation propagates.** It is
  never caught by the per-item skip
  path; a cancelled staging pass stops
  and says so.
- **Single-flight, marked first.** An
  experimental render attempt admits
  one flight; a duplicate begin joins
  or waits, and the durable marker is
  armed before native creation.
- **Both fail, marker stays.** If the
  attempt and its fallback both fail,
  the marker remains armed so the next
  launch recovers to the proven
  profile.
- **Defects, not patterns.** Aborting
  staging on an optional failure, a
  duplicate begin clearing another
  attempt's marker, and a mid-flight
  opt-in-off unmarking native creation
  already under way are defects.

App follow-up recorded for the mirror
loop: verify shipped shells skip
optional-material failures per item
while cancellation propagates, admit
one render attempt at a time with the
marker armed before native creation,
and keep the marker armed when both
paths fail; re-queue drift. Status at
D742: iOS/mac/Linux landed, Apple
origin behaviour-preserved, Windows
spec flag-blocked, live wiring still
owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.67 Safe mode — latched degraded capability (D744)

Source: mirror cycle 643 — iOS
optional Filament materials are now
non-fatal at engine init (13 core
fatal, 7 optional staged, failures
recorded), macOS @Observable batch
23 (5 stores remain, dead Combine
publisher fixed), and the Linux
render-attempt Qt consumer with typed
directives/notices landed; Android
nav-residue is a pinned spec and the
Windows latched safe-mode
degraded-capability work is spec-only
behind its flag. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Graceful-degradation discipline
applied (skill:
factor-of-safety-failure-margin —
reduced function rather than no
function, a placeholder that names
the degradation; its capacity/retry
machinery set aside).

- **Latched, not dead.** When the
  render engine cannot start safely,
  safe mode latches: the viewport is
  held back, the reason is named in
  redacted diagnostics, and the rest
  of the app keeps running.
- **Placeholder is its own state.**
  The held viewport says the engine
  is in safe mode; it never borrows
  the loading spinner, the
  empty-scene state, or an
  unavailable-grid message.
- **Non-engine features stay usable.**
  Chat, friends, inventory and
  settings keep working while latched;
  only surfaces that truly need the
  engine are held.
- **Exit is earned.** The latch does
  not clear on a timer, a reconnect,
  or a screen change — only a
  successful explicit retry exits it,
  and a failed retry keeps the latch
  and says why.
- **Defects, not patterns.** An
  optional-material failure killing
  the whole engine, a void outcome
  swallowing the fallback directive,
  a gate reset that is never called,
  and a banner naming the wrong
  engine are defects.

App follow-up recorded for the mirror
loop: verify shipped shells latch
safe mode with a distinct viewport
placeholder, keep non-engine features
usable, redact diagnostics, and exit
only via a successful explicit retry;
re-queue drift. Status at D744:
iOS/mac/Linux landed, Android spec
pinned, Windows spec flag-blocked,
live wiring still owed — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.68 Deferred staging — first frame first (D746)

Source: mirror cycle 644 — iOS
optional materials now stage
asynchronously after the first frame
(two per tick, failures recorded and
never retried, backgrounding or
teardown cancels), the macOS
@Observable migration is complete
(96 of 96, no legacy publisher
remains), and the Linux
render-attempt surface is atomic with
a typed marker-clear notice and an
explicit retry consumer; the Android
startup-phase crash-attribution work
is a pinned spec and the Windows
apply checklist is flag-blocked. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Progressive-enhancement
discipline applied (skill:
progressive-enhancement-expert — the
core shell works first and extras
enhance it without blocking; its
service-worker and caching machinery
set aside).

- **First frame first.** Core
  materials make the first frame;
  optional ones stage afterwards, so
  a slow or missing extra never
  delays the scene already on screen.
- **Bounded and recorded.** Staging
  runs two items per tick, stops
  cleanly on backgrounding or
  teardown, records each failure by
  name, and never retries inside the
  pass.
- **One observable owner.** Every
  store is observable through a
  single owner with no legacy
  publisher left, and equal values do
  not re-notify, so no surface
  repaints for a change that did not
  happen.
- **Surface and session move
  together.** The render surface and
  its session state change atomically
  or not at all; clearing the attempt
  marker reports a typed notice, and
  retry is an explicit user action,
  never a silent side effect.
- **Defects, not patterns.** A
  phantom surface while an attempt is
  armed, a silent marker-clear
  failure, crash reports colliding on
  one fingerprint, and next-launch
  breadcrumbs pinned on historical
  exits are defects.

App follow-up recorded for the mirror
loop: verify shipped shells stage
optional work only after the first
frame within a named per-tick budget,
record failures without in-pass
retry, cancel on backgrounding or
teardown, keep observable state
single-owned with equal-value
suppression, and change surface plus
session atomically with typed
marker-clear notices and explicit
retry; re-queue drift. Status at
D746: iOS/mac/Linux landed, Android
spec pinned, Windows checklist
flag-blocked, live wiring still owed
— adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.69 Session recovery — recovering is a state, not a spinner (D748)

Source: mirror cycle 645 — the base
session-recovery coordination contract
(PR #33) landed on iOS, macOS and
Linux, with Android and Windows as
catch-up specs: a RECOVERING state with
budgets 3/3/2, offline pause,
dead-letter handling and six localized
strings; backgrounding defers like
offline on iOS with a 44pt retry, the
macOS banner is per-window with a
Session-menu retry, and the Windows
form is a non-modal InfoBar. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Offline-first discipline
applied (skill: offline-first — show
what is already there, expose retry
controls, bound the retries; its
cache/sync machinery set aside).

- **Recovering is named.** A dropped
  circuit enters RECOVERING with its
  attempt count shown; the session
  stays visible behind a non-modal
  banner instead of being replaced by
  a disconnected screen.
- **Pause burns nothing.** Offline and
  backgrounded defer recovery the same
  way, with the pause reason named, so
  no attempt is spent against a
  network that is not there.
- **The budget is bounded.** Automatic
  recovery spends 3, then 3, then 2
  attempts and stops; retry after that
  is an explicit, reachable control
  (44pt, plus the desktop Session
  menu), never an endless loop.
- **Undelivered is inspectable.** What
  cannot be delivered after the budget
  lands in a named dead-letter state;
  it is never silently dropped and
  never resent unasked.
- **Defects, not patterns.** A modal
  blocking chat during recovery,
  attempts burning while offline, an
  unbounded retry loop, and messages
  vanishing without a dead-letter
  record are defects.

App follow-up recorded for the mirror
loop: verify shipped shells show a
named RECOVERING state with attempt
count behind a non-modal banner, pause
without burning attempts while offline
or backgrounded, stop at the 3/3/2
budget with a reachable explicit
retry, and dead-letter undelivered
messages inspectably with localized
copy; re-queue drift. Status at D748:
iOS/mac/Linux landed, Android/Windows
catch-up spec-only, live wiring still
owed — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android
run.

### C.70 Live recovery — the banner follows observed signals (D750)

Source: mirror cycle 646 — the C.69
recovery contract got live wiring:
iOS drives its recovery banner from
NWPathMonitor and scenePhase, macOS
landed the per-window banner with a
Cmd-Shift-R retry, and Linux recorded
the consumer; Android and Windows
remained spec-side. The readout sits
in Settings in both renderers, five
states, cyclable for review.
Connectivity-detection discipline
applied (skill: role-mobile
offline-first — reachability is
observed, sync/retry resumes cleanly;
its local-db/CRDT machinery set
aside).

- **Observed, not timed.** The banner
  appears, pauses, and clears from
  the live circuit and the platform
  path monitor, never from a timer
  that can drift from either.
- **Offline is a fact.** Path loss is
  a named observed state; recovery
  pauses on that signal and resumes
  when the path returns, burning no
  attempts against a network that is
  not there.
- **Background defers.** Scene-phase
  backgrounding defers recovery like
  offline, and foregrounding resumes
  from the same attempt; the banner
  never claims progress while the app
  cannot run.
- **Per-window scope.** Each desktop
  window owns its banner and its
  Cmd-Shift-R retry, scoped to its
  own session; one window recovering
  never banners, retries, or clears
  another.
- **Defects, not patterns.** A
  timer-driven banner, a global
  banner bleeding across windows, a
  retry shortcut acting on the wrong
  session, and a fabricated
  recovering feed with no live signal
  behind it are defects.

App follow-up recorded for the mirror
loop: verify shipped shells drive the
recovery banner from observed
connectivity and scene/window state,
pause without burning attempts while
offline or backgrounded, scope banner
and retry per window, and never
fabricate a recovering feed; re-queue
drift. Status at D750: iOS/mac/Linux
live wiring landed, Android/Windows
spec-side — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android
run.

### C.71 Capability honesty — derived, not declared (D752)

Source: mirror cycle 647 — base
landed inventory verbs (task-inventory,
notecard, give), iOS corrected its
capability-probe selectors and computes
supportsQuickUnpack from real handlers,
macOS landed a Friends live window with
an honest no-session state, and Linux
landed the recovery consumer; Android
recovery/Friends remained spec-side and
the Windows live-feed spec was
flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review. Typed-flag
discipline applied (skill:
feature-flags — typed definitions with
explicit defaults; its remote-config
machinery set aside, and the default
here is unknown, never false).

- **Derived from handlers.** A
  capability reads available only when
  its handler actually exists; probe
  selectors are spelled to match the
  handlers they probe. A hardcoded
  supports-equals-false is a lie the
  UI then repeats.
- **No session, said plainly.** A feed
  that has not attached shows a named
  no-session state; it invents no
  friends, presence, or recovery
  entries to fill the space.
- **Rejected is not unavailable.**
  Inventory verbs classify their
  outcome while recovering — rejection
  is terminal and named, unavailability
  is temporary with its reason — and
  the draft survives either answer.
- **Failed-only retry.** The recovery
  consumer freezes attempt counts
  while offline and offers retry only
  from Failed; no fabricated feed
  stands in for a live signal.
- **Defects, not patterns.** Stale
  selector spellings permanently
  disabling a capability, hardcoded
  false capabilities, fabricated feed
  entries, and drafts discarded on
  mere unavailability are defects.

App follow-up recorded for the mirror
loop: verify shipped shells derive
capabilities from real handlers with
matching selectors, show no-session
honestly until feeds attach, classify
inventory-verb outcomes rejected-vs-
unavailable with drafts retained, and
freeze recovery attempts offline with
Failed-only retry; re-queue drift.
Status at D752: base/iOS/mac/Linux
landed, Android spec-side, Windows
flag-blocked — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.72 Presence & verb gate — unknown is not offline (D754)

Source: mirror cycle 648 — iOS landed
the recoveryState bridge, macOS landed
the Friends feed adapter, and Linux
landed the inventory-verb gate; Android
verbs were verified-already via the
merge sweep with recovery spec-side,
and the Windows inventory C ABI spec
was flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review. Retry
discipline applied (skill:
retries-idempotency — retry freely only
where the operation is idempotent or
keyed; a non-idempotent timeout is
verified before any resend).

- **Base phases win until IDLE.** The
  recoveryState bridge lets base phases
  govern until the circuit reaches
  IDLE; an absent vendored surface
  keeps the shell feed, and no recovery
  state is fabricated.
- **Unknown is not Offline.** A nil
  online flag renders Unknown; friends
  with nil names are withheld and
  counted, never shown nameless or
  silently dropped.
- **Rejected vs unavailable.** The
  verb gate separates a terminal
  rejection from temporary
  unavailability with its reason
  named.
- **Verify before retry.** A
  non-idempotent verb that times out
  lands in VerifyBeforeRetry, is never
  auto-resent, and waits for the person
  to reconfirm the held action.
- **Defects, not patterns.** Unknown
  presence as Offline, auto-resend
  after an ambiguous timeout,
  fabricated feed entries, and
  uncounted withheld friends are
  defects.

App follow-up recorded for the mirror
loop: verify shipped shells keep base
recovery phases authoritative until
IDLE, render nil presence as Unknown
with nameless friends withheld and
counted, and hold timed-out
non-idempotent verbs in
VerifyBeforeRetry for reconfirmation;
re-queue drift. Status at D754:
iOS/mac/Linux landed, Android
verified-already/spec-side, Windows
flag-blocked — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.73 Held intent — pending is not completed (D756)

Source: mirror cycle 649 — iOS landed
the recoveryState pin-confirm (pinned
base predates the contract, probe
no-ops, shell feed drives, nothing
fabricated), macOS landed the
recoveryState adapter (unknown ignored,
IDLE/RECOVERED only after base-raised,
exactly-once retry), and Linux landed
the inventory held-intent consumer
(auto-retry drains once on recovery,
mutations await reconfirm, terminal
never queues); Android Friends
panel-width was a confirmed-absent
spec and the Windows
completion-correlation spec was
flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review. Async
discipline applied (skill:
async-patterns — a timeout or an
acceptance is not a completion, and
held work is tracked, never
fire-and-forget).

- **Held, not done.** An action taken
  while the circuit recovers is held as
  named intent; its row reads pending
  and never changes optimistically as
  if the work already landed.
- **Accepted is not completed.** The
  surface stays pending until a
  correlated confirmation arrives; a
  matching display name alone never
  merges a create into another row.
- **Drain with reconfirmation.** Safe
  held intent drains exactly once on
  recovery; mutations wait for the
  person to reconfirm; unknown phases
  are ignored, and IDLE/RECOVERED is
  claimed only after the base raised
  it.
- **Terminal never queues.** A terminal
  rejection is final, named with its
  reason, and never enters the held
  queue; the shell invents no timeout
  to turn silence into a verdict.
- **Defects, not patterns.** Optimistic
  row changes, accepted shown as done,
  name-attributed create merges, and
  shell-invented timeouts are defects.

App follow-up recorded for the mirror
loop: verify shipped shells hold
recovery-time actions as pending
intent without optimistic row changes,
keep accepted distinct from completed
until correlated confirmation, drain
safe intent exactly once with
mutations reconfirmed, and never queue
terminal rejections; re-queue drift.
Status at D756: iOS/mac/Linux landed,
Android spec-side, Windows
flag-blocked — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.74 Supersede & confirm — newest intent, typed outcome (D758)

Source: mirror cycle 650 — iOS bumped
its base pin to current base
(recoveryState and inventory verbs now
in the XCFramework builds, patches
rebased both-sides), macOS landed the
session-attach hand-off to friends and
recovery adapters (a disconnected
attach fabricates nothing), and Linux
landed the inventory lifecycle
supersede and confirm-honesty work;
Android's Friends term was a re-anchored
spec and the Windows pendings-x-recovery
spec was flag-blocked. The readout sits
in Settings in both renderers, five
states, cyclable for review. Honesty
discipline applied (skill: honesty —
name the outcome the evidence supports,
never dress a guess as a result).

- **Supersede per verb + target.** A
  newer held action for the same verb
  and target replaces the older one
  outright; only the newest intent can
  dispatch, so a stale twin never fires
  alongside it.
- **Typed confirm outcomes.** Confirming
  held work ends dispatched, kept,
  dropped, or not-found, and the surface
  shows that word — never a generic
  success the evidence does not support.
- **Attach invents nothing.** Attaching
  while disconnected fabricates no
  session, friends, presence, or
  recovery state; no session reads as
  no session.
- **Verb and target named.** The confirm
  step names both before dispatch; if
  the capability is gone the held action
  ends dropped with that reason, never
  looping held forever.
- **Defects, not patterns.** A stale twin
  dispatching twice, a capability-lost
  confirm looping held, and a blind
  confirm naming neither verb nor target
  are defects.

App follow-up recorded for the mirror
loop: verify shipped shells supersede
held actions per verb+target, type every
confirm outcome, keep disconnected
attach free of fabricated state, and
name verb+target at confirm; re-queue
drift. Status at D758: iOS/mac/Linux
landed, Android spec-side, Windows
flag-blocked — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.75 Retained result & archive gate — kept once, judged first (D760)

Source: mirror cycle 651 — macOS landed
connect-result retention (success-only,
account-keyed, one-shot, cleared on
disconnect, no live session claimed),
Linux landed the base-tarball
pre-extraction gate (canonical pair;
traversal, link, setuid, bomb and
checksum verdicts before disk), iOS's
SwiftLint-strict first success and the
origin SwiftFormat fix were build-side,
Android's #852 work was a re-anchor,
and the Windows optional-export probing
spec was flag-blocked. The readout sits
in Settings in both renderers, five
states, cyclable for review. State
discipline applied (skill:
dp-state-designer — name the states and
transitions exactly; its dynamic-
programming machinery set aside).

- **Success-only retention.** A connect
  success is retained once, keyed to
  its account; a later failure never
  overwrites it, disconnect clears it,
  and retaining it claims no live
  session.
- **One-shot, same-account hand-off.**
  The retained result is claimed
  exactly once and only by the account
  that earned it; another account sees
  no result.
- **Verdict before disk.** An untrusted
  archive is judged before extraction:
  only the canonical pair is admitted,
  and traversal, link, setuid, bomb
  and checksum checks return their
  verdicts before a byte reaches disk.
- **Absent never reads healthy.** A
  capability that is not present shows
  as absent — never IDLE, ready, or
  healthy.
- **Defects, not patterns.** A failure
  overwriting a retained success, a
  cross-account hand-off,
  extract-then-validate, and
  absent-as-IDLE are defects.

App follow-up recorded for the mirror
loop: verify shipped shells retain
connect success only, account-keyed
and one-shot, clear it on disconnect,
gate untrusted archives before disk,
and never render an absent capability
healthy; re-queue drift. Status at
D760: mac/Linux landed, iOS build-side,
Android re-anchor, Windows
flag-blocked — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.76 Terminal state & retained outcome — exhausted still renders (D763)

Source: mirror cycle 652 — iOS landed
the Appetize failure root-cause fix
(guarded upstream brace patch, typed
localization keys, parser-visible
project IDs), macOS landed the
connect(result:) live call with an
exactly-once latch (holds stay
DISCONNECTED, no fabricated
CONNECTED), Linux landed connect-
result retention (superseded dropped,
late window exactly-once, sanitised
code only); Android's recovery delta
was spec-only with the Exhausted
state currently invisible, and the
Windows connect-retention spec was
flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review. Retry
discipline applied (skill:
create-retry-pattern — a bounded
budget, only retryable failures
retried, exhaustion a named terminal
outcome; its PHP machinery set
aside).

- **Exhausted renders.** A spent
  retry budget is a terminal state
  that renders on the surface the
  user is actually on, with a Retry
  that genuinely re-arms; an
  invisible exhausted state or a
  dead Retry is a defect.
- **Attempt-scoped, sanitised
  retention.** A retained outcome
  belongs to its attempt: superseded
  results are dropped, a late window
  claims it exactly once, and only a
  sanitised code is shown.
- **Exactly-once latch, nothing
  fabricated.** While a connect
  result is held the surface stays
  DISCONNECTED; CONNECTED is never
  invented to fill the gap.
- **Verdict before green.** A build
  claim follows its read verdict:
  typed keys, parser-visible
  identifiers, root cause named.
- **Defects, not patterns.** An
  invisible exhausted state, a bare
  untyped string, a parser-invisible
  identifier, and a fabricated
  connected state are defects.

App follow-up recorded for the mirror
loop: verify shipped shells render
exhausted/failed terminal states with
a re-arming Retry, retain outcomes
attempt-scoped and sanitised, latch
connect exactly once without
fabricating CONNECTED, and read CI
verdicts before claiming green;
re-queue drift. Status at D763:
iOS/mac/Linux landed, Android
spec-only, Windows flag-blocked —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.77 Connect failure notice — where it failed (D766)

Source: mirror cycle 653 — macOS
landed connect-failure surfacing
(per-window banner, Details sheet,
Cmd-Shift-E), Linux landed a
sanitised terminal notice with
Retry only when canRetry, iOS
landed attempt-token retention with
MFA single-owner; Android's spec
corrected a dead FAILED Retry
(canRearm) and pinned Exhausted
visibility, Windows lifecycle seams
were spec-only behind the pc-seed
flag. The readout sits in Settings
in both renderers, five states,
cyclable for review. UX discipline
applied (skill: ux-design — the
failure flow, its information
hierarchy, and accessibility of the
recovery path; its persona/journey
machinery set aside).

- **Notice in its own window.** A
  connect failure banners where the
  attempt was made, in front of the
  user who made it; a silent log
  line or a toast in another window
  is not surfacing.
- **Sanitised details, shortcut
  away.** Details shows a sanitised
  code and plain-language cause,
  reopenable by keyboard; raw
  server text, tokens and
  credentials never render.
- **Retry only when real.** Retry
  appears only when the attempt can
  genuinely re-arm (canRetry /
  canRearm); FAILED and exhausted
  states stay visible with no dead
  button.
- **One attempt owner.** The
  attempt token owns its result and
  its MFA prompt exactly once; a
  superseded attempt cannot claim,
  re-prompt, or steal the notice.
- **Defects, not patterns.** A
  silent failure, raw error text, a
  dead Retry, and a second MFA
  owner are defects.

App follow-up recorded for the mirror
loop: verify shipped shells banner
connect failures in their own window
with sanitised, shortcut-reopenable
details, offer Retry only when it
can re-arm, and keep MFA to one
attempt owner; re-queue drift.
Status at D766: iOS/mac/Linux
landed, Android/Windows spec-only —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.78 Reconnect re-arm gate — pref gates timer (D768)

Source: mirror cycle 654 — Android's
spec pinned canRearm including the
autoReconnect preference (pref-off
was erasing FAILED) and the backoff
shift overflow at attempt 32/33,
macOS landed a per-window connect
attempt-token so a stale failure
cannot banner a healthy re-login,
Linux landed ReconnectRetryTokenPolicy
exactly-once retry; iOS's Appetize
root-cause fix was internal, Windows
was spec-only behind the pc-seed
flag. The readout sits in Settings
in both renderers, five states,
cyclable for review. Error-recovery
discipline applied (skill:
error-recovery — exponential backoff
with a cap, retry only what can
succeed, communicate the failure
plainly; its multi-agent machinery
set aside).

- **Preference gates the timer.**
  Auto-reconnect off means no timer,
  never no failure: FAILED stays
  visible with a manual Retry, and
  toggling the preference cannot
  erase or fake-recover the state.
- **Armed means counted.** With the
  preference on, the armed attempt
  shows its count and wait and can
  be cancelled; a silent timer the
  user must guess at is not arming.
- **Backoff saturates.** The delay
  grows to its cap and stays there;
  attempt 32, 33 and beyond hold the
  capped wait instead of overflowing
  to zero and storming the grid.
- **Exactly one retry.** One failure
  mints one retry token; duplicate
  taps or events consume it once,
  and a stale attempt's late failure
  cannot banner over a live session.
- **Defects, not patterns.** A
  toggle that erases FAILED, a
  wrapping backoff, a double-fired
  retry, and a stale banner over a
  healthy login are defects.

App follow-up recorded for the mirror
loop: verify shipped shells keep
FAILED visible with auto-reconnect
off, show the armed count and wait,
saturate backoff past attempt 32,
and fire each retry exactly once;
re-queue drift.
Status at D768: mac/Linux landed,
Android/Windows spec-only, iOS
internal — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.79 Exhausted surface & episode retry — where user stands (D770)

Source: mirror cycle 655 — iOS
landed a reconnect attempt-token
(supersede at dispatch, exactly-once
terminal, logout invalidates),
macOS a per-window reconnect-retry
token (deferred retry bound to its
episode, menu/banner disable while
pending), Linux a typed retry
resolution retained for late
windows; Android's spec corrected
the Exhausted surface to LoginScreen
(the Main-only banner was
unreachable while disconnected),
Windows was spec-only behind the
pc-seed flag. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Retries/idempotency discipline
applied (skill: retries-idempotency
— a stable key per operation, never
reused for an unrelated one, retry
only what can succeed; its payment
machinery set aside).

- **Render where the user stands.**
  Terminal and exhausted states
  render on the surface actually
  shown in that state — the login
  surface while disconnected — with
  Retry only when it can re-arm.
- **Episode-bound deferral.** A
  deferred retry belongs to its
  episode and window: affordances
  disable while it is pending,
  logout invalidates it, a newer
  attempt supersedes it, and it
  never fires in a later episode.
- **Typed refusal.** Accepted,
  refused-retryable and
  refused-terminal are distinct
  resolutions; only the retryable
  one keeps a path back.
- **Retained outcome.** The verdict
  is kept after the attempt ends so
  late-opening windows read the same
  truth, not a blank.
- **Defects, not patterns.** An
  unreachable exhausted branch, a
  deferred retry firing in a later
  episode, a bare release with no
  retained outcome, and an enabled
  Retry while one is pending are
  defects.

App follow-up recorded for the mirror
loop: verify shipped shells render
exhausted on the disconnected
surface, bind deferred retries to
their episode, type refusals, and
retain outcomes for late windows;
re-queue drift.
Status at D770: iOS/mac/Linux
landed, Android/Windows spec-only —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.


### C.80 Retry budget & passive notice — three, counted (D772)

Source: mirror cycle 656 — Linux
landed a retry budget (at most
three retryable refusals per
episode, then budget-exhausted,
with catalogue source text), macOS
a typed retained retry resolution
(accepted is terminal for
resolution; a terminal refusal
blocks re-issue per episode), iOS
ungated a SwiftUI import from UIKit
so the overlay variant compiles
where UIKit is absent; Android's
generation-guard and Windows'
passive-toast work were spec-side.
The readout sits in Settings in
both renderers, five states,
cyclable for review.
Focus-management discipline
applied (skill: focus-management —
never auto-focus without user
expectation, restore focus to its
owner; its React Aria machinery
set aside).

- **Budget in the open.** Each
  retryable refusal spends one of
  three attempts for the episode;
  the surface shows the remaining
  count (3, 2, 1) and, when spent,
  replaces Retry with the
  budget-exhausted state and the
  catalogue's plain reason.
- **Accepted and terminal close.**
  An accepted resolution ends the
  episode, a terminal refusal
  blocks re-issue until a new
  episode, and the typed outcome
  stays retained for late windows.
- **Passive means passive.** A
  passive notice announces without
  moving keyboard, D-pad or touch
  focus; focus stays with the work
  in hand, and any notice action
  is reached deliberately.
- **Generation guard.** A
  superseded retry loop's late
  completion is dropped by
  generation; it cannot repaint,
  re-banner or re-arm over its
  successor. Shared surfaces must
  also compile where a sibling
  platform framework is absent.
- **Defects, not patterns.** An
  unbounded refusal re-issue loop,
  a hidden remaining count, a
  focus-stealing passive notice, a
  superseded loop clobbering the
  new episode, and a
  platform-gated import breaking a
  sibling target are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
count the three-attempt budget
visibly per episode, close on
accepted/terminal with the outcome
retained, keep passive notices
focus-neutral, and drop superseded
completions by generation;
re-queue drift.
Status at D772: Linux/mac/iOS
landed, Android/Windows spec-only
— adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.


### C.81 Locale decimal & exactly-once
teardown — parse as shown (D774)

Source: mirror cycle 657 — Linux
landed locale-aware decimal parsing
(grouping separators are not
stripped; malformed input gets a
typed verdict), macOS a lifecycle
latch making teardown/failure
exactly-once, iOS explicit base
session parameters per window;
Android's concurrency contract
(PR #1001 burst tip) and Windows'
sync-snapshot work were spec-side.
The readout sits in Settings in
both renderers, five states,
cyclable for review.
Form-validation discipline applied
(skill: form-validation — the error
belongs to its field, aria-invalid
with a described-by plain reason,
never a silent coercion; its React
Hook Form/Zod machinery set aside).

- **Parse as shown.** A numeric
  field accepts the decimal mark
  of the locale it displays; the
  typed text stays put while
  editing and is never rewritten
  into another locale's spelling.
- **Grouping is not stripped.** A
  grouping separator is validated
  in place or refused. Deleting it
  and guessing can change a value
  by a thousand where 1.234 and
  1,234 swap meanings.
- **Typed, field-owned verdicts.**
  Malformed, incomplete and
  out-of-range are distinct, shown
  beside the owning field with
  aria-invalid and a plain
  described-by reason; the last
  valid value is not overwritten
  by a guess.
- **Exactly once, own episode.**
  Teardown and its failure notice
  latch once per window, session
  parameters arrive explicitly,
  and stale recovery cannot drain
  a new episode's queues.
- **Defects, not patterns.**
  Stripped grouping, parse/display
  locale mismatch, a bare invalid
  flag with no typed reason, and
  teardown or stale recovery
  firing twice or into the wrong
  episode are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
parse numbers in the displayed
locale without stripping grouping,
type their malformed verdicts at
the field, and latch teardown
exactly once per episode;
re-queue drift.
Status at D774: Linux/mac/iOS
landed, Android/Windows spec-only
— adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.


### C.82 Decimal display round-trip &
per-window session — shown as read (D776)

Source: mirror cycle 658 — Linux
landed a locale decimal formatter
that round-trips the cycle-657
parser (no grouping, no exponent,
negative zero normalised,
misreadable marks refused), macOS
an explicit twelve-parameter
session initialiser built per
window; the Apple origin was
CI-only (a copy-family wrapper,
nothing to mirror) and
Android/Windows were spec-side.
The readout sits in Settings in
both renderers, five states,
cyclable for review.
Frontend-localization discipline
applied (skill:
frontend-localization — display
and parsing draw on one locale
source, never a hardcoded locale
on one side only; its Transloco
machinery set aside).

- **Shown as read.** A value
  written back into a field is
  spelled in that field's locale,
  so reading it again returns the
  same number. Formatter and
  parser share one locale source.
- **Plain form only.** The shown
  form carries no grouping
  separators and no exponent
  notation — nothing on screen
  that the field would refuse or
  have to guess at when typed back.
- **Zero and marks.** Negative
  zero is normalised to plain zero
  before display, and a decimal
  mark that could be misread in
  the shown locale is refused, not
  presented as if it were clear.
- **Per-window session.** Each
  window's session is built from
  parameters passed explicitly to
  that window, all of them named;
  no shared manager another window
  can mutate underneath it.
- **Defects, not patterns.**
  C-locale redisplay under locale
  parse rules, grouping or
  exponent forms the parser
  refuses, a displayed negative
  zero, and cross-window shared
  session state are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
redisplay numbers in the field's
own locale in plain form with
negative zero normalised, and
build each window's session from
explicit per-window parameters;
re-queue drift.
Status at D776: Linux/mac landed,
Apple CI-only, Android/Windows
spec-only — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.83 Docked-pane reopen chip —
name the pane, restore that pane (D778)

Source: mirror cycle 659 — the
Apple reopen-chip contract (show
only when not in zen mode, the
pane is docked, and the collapsed
pane is named; pane-named label
and accessibility text, 48pt
target, exact-pane restore with
no Chat fallback) mirrored as a
Linux typed policy
(DockedPaneReopenPolicy
D-C659-1..4: typed hidden reasons
in Apple priority order,
exactly-once consume); Android's
core was verified already (48dp
target, exact pane preserved)
with the pane-named label/a11y
delta specced, Windows spec-side
flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Focus-management discipline
applied (skill: focus-management
— restore focus to the trigger or
the exact pane on reopen, keep
focus visible, never drop it to
the page body; its React Aria
machinery set aside).

- **Typed hidden reason.** Why a
  docked pane disappeared is
  recorded as a typed reason in
  priority order, and a reopen
  chip is offered only for reasons
  that allow reopening — never for
  a pane hidden on purpose or by
  navigating away.
- **Exact pane, no default.** The
  chip restores the pane that was
  collapsed, with its place
  intact. If that pane no longer
  exists the chip goes away; it
  never falls back to Chat or any
  other default pane.
- **Named chip, focus restored.**
  Label and aria-label name the
  pane that returns ("Reopen
  Radar", not a bare "Reopen") on
  a target at least 44px tall
  (48 in the shipped shells), and
  focus lands back in the restored
  pane or on its trigger, visible,
  never dropped.
- **Spent exactly once.**
  Consuming the chip clears it
  exactly once; a repeat tap, or
  a stale chip left behind after
  navigation, is a no-op rather
  than a second reopen.
- **Defects, not patterns.** A
  Chat-default fallback, a generic
  unnamed "Reopen", double-consume
  of the chip, reason-less hiding,
  and focus dropped to the body
  are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
offer the reopen chip only for
typed reasons that allow it, name
the exact pane in label and
aria-label at a 48 target, restore
that pane with focus returned, and
consume the chip exactly once;
re-queue drift.
Status at D778: Apple contract and
Linux typed policy landed, Android
core verified-already with the
pane-named label delta specced,
Windows spec flag-blocked —
adoption is **unverified in-app**,
and the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.84 Reopen-chip consumer and
language split — wire it, then
name it plainly (D780)

Source: mirror cycle 660 — the
reopen-chip consumer completed on
macOS (per-window chip and menu,
typed hidden reasons) and Linux
(dock-title labels, tab- or
window-hidden is not a collapse,
stale-visible clears without
stealing focus); the iOS
macOS-app-target layer fixed
(UIKit-gated members re-gated,
AppKit forms); Android's UI
language exists with the
grid-facing half specced (public
toggle, capability push with typed
states, purge flag); Windows
T175-T184 spec flag-blocked. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Plain-language
discipline applied (skill:
plain-language — active voice,
short sentences, no jargon left
unexplained).

- **A consumer in every window.**
  Each window wires the reopen
  chip and its menu to its own
  panes. A policy with no call
  site does nothing; the design
  counts only shells that show
  the chip.
- **The dock's own titles.** Chip
  and menu labels copy the titles
  the dock already shows. A
  canonical label that differs
  from the dock title reads as a
  different pane.
- **Hidden is not collapsed.**
  Switching tabs or hiding the
  window never creates a reopen
  chip. When a chip goes stale,
  the shell clears it and leaves
  focus where it is.
- **Two languages, two settings.**
  One setting picks the language
  the user reads. A separate,
  public toggle picks the language
  the grid sees, and its push
  reports a typed state — sent,
  pending, or refused — never a
  silent assumption.
- **Defects, not patterns.** A
  policy nobody calls, labels that
  mismatch dock titles, a tab
  switch treated as a collapse, a
  stale chip stealing focus, and
  one language setting doing both
  jobs are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
wire the reopen chip per window
with dock-title labels, treat
tab/window-hidden as non-collapse,
clear stale chips without moving
focus, and keep UI language apart
from grid-facing language with a
typed push state; re-queue drift.
Status at D780: macOS and Linux
consumers landed, iOS target layer
fixed, Android grid-facing half
specced, Windows spec
flag-blocked — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.85 Font scale, banner cap and
reopen stack — grow together,
restore in order (D782)

Source: mirror cycle 661 — iOS
landed the UI font scale and the
banner-width consumer (460pt cap,
safe-area aware); Linux landed the
docked-pane reopen lifecycle
(most-recently-used collapse stack,
toolbar row only while shown,
Ctrl+Shift+O, strict-v1 XDG
persistence, guarded restore);
macOS wired the reopen-chip host;
Android hardened the grid-facing
language half to apply-ready
vectors (typed push result, grid
code, exact payload keys, purge
flag); Windows T205-T214 spec
flag-blocked. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Accessibility discipline applied
(skill: ui-a11y — 48px cycle
target, status role with a named
region, meaning carried in text
never colour alone, keyboard
Enter/Space parity in vanilla).

- **Text scales as one system.**
  The UI font scale drives every
  label together, so larger text
  grows the layout with it instead
  of clipping inside fixed boxes.
- **Banners cap and keep clear.**
  A banner stops widening at 460
  points and stays inside the safe
  area; a wide screen never
  stretches a notice edge to edge.
- **Restore most-recent first.**
  Collapsed panes form a
  most-recently-used stack, the
  toolbar row shows only while a
  pane is shown, Ctrl+Shift+O
  reopens the top, and a saved
  stack restores only after a
  strict version check.
- **The push sends what it names.**
  The grid-facing language push
  carries its result state, the
  grid code, the exact payload
  keys, and the purge flag —
  nothing extra, nothing assumed.
- **Defects, not patterns.** Text
  scaling without layout growth, a
  banner ignoring the safe area, a
  reopen order that is not
  most-recent first, restoring an
  unchecked saved stack, and a
  language payload with stray keys
  are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
scale text with layout, cap
banners at 460 inside the safe
area, restore collapsed panes
most-recent first with a guarded
saved stack, and send the language
push with exact keys; re-queue
drift. Status at D782: iOS, macOS
and Linux landed, Android vectors
apply-ready, Windows spec
flag-blocked — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.86 Snapshot J2K, chat-bar cap
and sound panel — walk strictly,
cap the width (D784)

Source: mirror cycle 662 — Apple
s1376 landed the macOS
SnapshotImageRenderer / PlatformImage
J2K contract; Linux landed
SnapshotRendererPolicy (strict JP2
walk, power-of-two at most 1024,
typed EncoderUnavailable verdict);
iOS landed the WorldChatBar
solved-width cap; macOS landed the
Sound registry panel with launcher
and reopen wiring; Android JP2-
container codestream extraction and
Windows WIC decode with honest
no-J2K-encoder verdict are spec-only,
queued app-side. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Layout discipline applied (skill:
designing-layouts — a bar takes the
width its container offers,
min-width zero so it can shrink,
then stops at a solved cap instead
of overflowing its neighbours).

- **Walk the container strictly.**
  A snapshot upload walks the JP2
  container strictly to its
  codestream, caps power-of-two
  size at 1024, and never hands a
  container to a decoder that asked
  for a codestream.
- **Solve, then cap.** The world
  chat bar takes the width its
  container actually offers and
  stops at its solved cap instead
  of stretching or pushing
  neighbours off screen.
- **Registered and reopenable.**
  Sound settings live in a
  registered panel with a launcher
  that reopens the same panel, so
  volume and routing are reachable
  the same way every time.
- **Unavailable is a verdict.**
  Where a shell has no JPEG 2000
  encoder, the upload says
  encoder-unavailable in so many
  words — never a silent format
  swap, a dropped snapshot, or
  success it did not earn.
- **Defects, not patterns.** Feeding
  a JP2 container where a codestream
  was asked for, exceeding the 1024
  cap, a chat bar that overflows its
  container, a sound panel
  registered but unreachable, and
  claiming an encoder that is not
  there are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
walk JP2 strictly to the codestream
with the 1024 cap, cap the chat bar
at its solved width inside its
container, reopen the same sound
panel from its launcher, and report
encoder-unavailable as a typed
verdict; re-queue drift. Status at
D784: iOS, macOS and Linux landed,
Android and Windows spec-only —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.87 Platform gate, sound
engine and retention — show only
what can run (D786)

Source: mirror cycle 663 — iOS
landed the macOS gate fix for the
SocialChatStore / ScriptDialog layer
plus the pad/action solved-width
consumer; macOS landed the sound
engine lifecycle / routing / gain /
duck subset; Linux landed the
snapshot renderer consumer policy
with prepare-image-upload wiring;
Android JP2 extraction and Windows
IME / Hello / Focus / power /
Narrator retention are spec-only,
queued app-side. The readout sits
in Settings in both renderers, five
states, cyclable for review.
Accessibility discipline applied
(skill: ui-a11y — semantics before
ARIA, 44px+ targets, keyboard
parity, nothing by colour alone;
the cycle target is 48px and every
state is named in text).

- **Show only what can run.** Chat
  and script-dialog surfaces appear
  only where the shell can actually
  run them; where it cannot, the
  surface is absent and named as
  unavailable, never a stub.
- **Solved width, whole labels.**
  Pad and action controls take the
  width their container solves,
  shrink with min-width zero, and
  keep labels whole.
- **Sound you can see.** The engine
  starts and stops cleanly, names
  its route, shows gain plainly, and
  ducks other audio only while voice
  needs it, then releases.
- **Prepare, then retain.** A
  snapshot is prepared before upload,
  and state survives IME composition,
  a sign-in prompt, focus loss, a
  power change, or a screen reader.
- **Defects, not patterns.** A gated
  stub shown as working, clipped pad
  labels, a duck that never releases,
  an unprepared upload, and state
  lost to an interruption are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
gate chat/script surfaces honestly,
give pad/action controls the solved
width with whole labels, expose
sound lifecycle/route/gain/duck with
release, prepare snapshots before
upload, and retain state through
IME/Hello/focus/power/Narrator
interruptions; re-queue drift.
Status at D786: iOS, macOS and Linux
landed, Android and Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.88 Stand width, sound attach
and snapshot owner — one owner,
discard asks once (D788)

Source: mirror cycle 664 — iOS
landed the audit-guard fix plus the
G-528-1 stand-button solved-width
consumer; macOS landed the
AVAudioEngine output attach policy
and adapter (PHASE deferred); Linux
landed SnapshotReadyPayloadPolicy
with Qt save/discard wiring;
Android Friends panel-width queue #1
and Windows Quick Assist / Family
Safety / Credential Manager /
docking / Eye Control retention are
spec-only, queued app-side. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Confirmation discipline
applied (skill:
forgiveness-confirmation-and-
prevention — match friction to
stakes, structural prevention over
prompts, never preselect the
destructive option).

- **Solved width, guarded.** The
  stand button takes the width its
  panel solves and keeps its whole
  label; an audit guard fails the
  build if a control returns to a
  fixed, clipping width — a warning
  nobody reads is not a guard.
- **Attach once, say where.** Sound
  output attaches once, names its
  route, and detaches cleanly on
  stop; a failed attach reports as
  failed, never silent success.
- **One owner for a ready payload.**
  Exactly one surface owns a ready
  snapshot and shows Save and
  Discard together; no second panel
  saves, discards, or drops it.
- **Save free, discard asks once.**
  Saving takes no confirmation.
  Discard, the irreversible choice,
  gets one plain prompt naming the
  loss; Discard is never the
  preselected Enter target, and
  Escape keeps the snapshot.
- **Defects, not patterns.** A
  clipped stand label, a warn-only
  guard, double or silently failed
  attach, two payload owners, and
  discard on a stray Enter are
  defects.

App follow-up recorded for the
mirror loop: verify shipped shells
keep the stand button at its solved
width under a failing audit guard,
attach sound output once with the
route named and failures reported,
give a ready snapshot exactly one
save/discard owner, and keep save
confirmation-free while discard asks
once with no preselected destructive
default; re-queue drift.
Status at D788: iOS, macOS and Linux
landed, Android and Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.89 Flexible prim update
budget — 48m, whole-step rates,
spread frames (D790)

Source: mirror cycle 665 — Android
origin PR #1057 flexible-prim policy
(48m inclusive cull, frustum check,
8m bend-radius guard, divisors
1/2/3/4, floorMod stagger, pooled
scratch); iOS, macOS and Linux
landed translations (mac per-window
with Low Power, Linux FrameGate
consumer, the NaN defect not
copied); Android and Windows
catch-up are spec-only, queued
app-side. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Budget discipline applied (skill:
performance-budget — a budget is
measurable numbers with a breach
response, not a wishlist; its web
vitals machinery set aside).

- **Range is a hard line.** Flexi
  simulation runs inside 48 metres
  of the camera and inside the
  frustum; the 48m edge itself is
  inside, so a prim on the boundary
  does not flicker in and out.
  Past the line the cost is zero,
  not reduced.
- **Rate steps down whole.** Near
  flexis update every frame;
  distance moves them through
  divisors 1, 2, 3 and 4. A bend
  radius under the 8m guard reads
  as stiff and is not simulated.
- **Spread, never burst.** Each
  flexi holds a fixed stagger slot
  in the cycle, so updates land
  evenly across frames; scratch
  space is pooled and reused, with
  no per-update allocation.
- **Power saver degrades rate.**
  A power-saving window steps the
  divisors down a gear; near flexis
  still move. Freezing the scene
  solid is a breach response that
  breaks the product, not a budget.
- **Defects, not patterns.**
  Simulating past 48m or
  off-screen, all flexis landing on
  one frame, per-update allocation,
  a NaN distance passing as
  in-range, and a policy no
  renderer calls are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
cull flexi work at 48m inclusive
with the frustum check, step rates
through divisors 1-4 under the 8m
bend guard, stagger updates with
pooled scratch, degrade rate (not
motion) under power saving, reject
NaN distances, and wire a renderer
caller; re-queue drift.
Status at D790: iOS, macOS and Linux
landed, Android and Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.90 Declared pending, ungated
surfaces, inert closed windows (D792)

Source: mirror cycle 666 — the
Apple origin was formatting and
allowlist only, nothing
cross-platform; the queued parity
that landed is the substance: iOS
ungated macro, animesh, focus and
driver surfaces for the macOS app
target, macOS landed a per-window
flexi consumer (closed inert,
reopen stagger, NaN and duplicate
guards, no renderer caller
claimed), Linux landed its
flexible-prim consumer policy, and
Windows specced a declared-pending
honesty gate while Android
re-verified its startup residue.
The readout sits in Settings in
both renderers, five states,
cyclable for review. State
discipline applied (skill:
dp-state-designer — one minimal
state, explicit transitions, named
base cases; its dynamic-programming
scope set aside).

- **Pending says pending.** Work
  declared but not yet wired is
  labelled pending in place, with
  what is owed named. It never
  renders as ready, as empty, or
  as silently missing.
- **An inapplicable gate ungates.**
  A platform check that cannot
  apply to a target does not hide
  the surface from that target;
  what the target can run stays
  present.
- **Closed consumes nothing.** A
  window owns its consumer;
  closing makes it inert, with no
  callbacks firing into a dead
  surface and no sibling window
  inheriting the work.
- **Reopen spreads, guards reject.**
  Reopening restaggers updates
  instead of bursting one frame;
  duplicate registrations and
  not-a-number values are rejected
  at the door.
- **Defects, not patterns.** A
  pending surface dressed as
  ready, a gate hiding what the
  target can run, a closed window
  still consuming, a reopen burst,
  and duplicate or NaN input
  slipping through are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
label declared-pending surfaces in
place, ungate rather than hide
where a platform check cannot
apply, keep closed-window
consumers inert, restagger on
reopen, and reject duplicate and
NaN input; re-queue drift.
Status at D792: iOS, macOS and
Linux landed, Android and Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.91 UI interaction cues and
mute semantics (D794)

Source: mirror cycle 667 — Android
PR #1083 (228613a3) drawer-close
single-cue, mute-inverted and UI
interaction cues, mirrored to iOS
39597f27, macOS 4d33ebb8 and Linux
b6954fc8, with Windows specced as
T355-T364. The readout sits in
Settings in both renderers, five
states, cyclable for review. Cue
discipline applied (skill:
design-sound — every visible event
gets its own sound at its own
moment, no merged sound covering
several actions, no filler; its
library/mixing machinery set aside).

- **One event, one cue.** Closing
  the drawer is one event however
  it is reached — row, backdrop, or
  Back key — and plays one close
  cue. Nested handlers never stack
  a select cue under it or fire
  the same cue twice.
- **Mute means silent.** Mute on
  silences UI cues, mute off allows
  them, and switch, label, and icon
  agree. Flipping mute confirms
  itself visually, never with a cue
  that contradicts the new state.
- **Kinds stay distinguishable.**
  Select, back, confirm, and error
  differ by ear; no single merged
  sound covers several actions,
  and no filler cue plays for an
  action nobody took.
- **Sound is never the only
  signal.** The visible state change
  and its accessible name carry the
  same news, and the cue stays
  short and under voice, so a muted
  or unheard cue loses nothing.
- **Defects, not patterns.** A
  doubled drawer-close cue, an
  inverted mute label, a cue while
  muted, one sound for success and
  error alike, filler cues, and
  news carried by sound alone are
  defects.

App follow-up recorded for the
mirror loop: verify shipped shells
play exactly one cue per drawer
close on every close path, keep
mute label/switch/icon un-inverted
with no cue while muted, keep cue
kinds distinguishable with no
filler, and give every cue a
visible equivalent; re-queue drift.
Status at D794: Android origin,
iOS, macOS and Linux landed,
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.92 Cue consumer exactly-once,
settings and sink (D796)

Source: mirror cycle 668 — iOS cue
player/settings (ffed02da), macOS cue
performer/player with first site
(76215e10), Linux cue consumer
exactly-once/settings/sink (4e7bf1e4),
Android sweep contracts and Windows
T375-T384 specced app-side. The readout
sits in Settings in both renderers,
five states, cyclable for review.
Consumer discipline applied (skill:
idempotency-patterns — claim the
identity before the side effect, a
replay is recognised not re-run; its
API/database machinery set aside).

- **Claim before playing.** Each cue
  event carries its own identity and
  the consumer claims it before the
  sound, so a redelivered or replayed
  event plays nothing the second time.
- **Settings decide first.** Enabled,
  muted, and volume are read at consume
  time, so turning cues off stops the
  next cue; a settings control that no
  longer governs playback is a defect.
- **One sink, honestly missing.** The
  player hands the cue to one named
  output sink; with no sink available
  the surface says unavailable in place
  rather than pretending it sounded.
- **Performed means heard.** A cue is
  performed only when the sink actually
  played it; a stub, a missing symbol,
  or a gated-out player reports
  not-performed, never faked success.
- **Defects, not patterns.** A replay
  sounding twice, settings read after
  playback, a silent missing sink, a
  faked performed cue, and a platform
  gate hiding neutral cue code are
  defects.

App follow-up recorded for the mirror
loop: verify shipped shells claim each
cue once, read settings at consume
time, name the sink or its absence,
and report performed only on real
playback; re-queue drift. Status at
D796: iOS, macOS and Linux landed,
Android/Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.93 Group snooze and cue call
sites (D798)

Source: mirror cycle 669 — Apple
snooze ungate (d03a3008), iOS UI-sounds
localised titles + bell/drawer/gear/
DND/filter/zen cue sites (af0016e4),
macOS cue call sites with coalescing
panel-close and menu mapping
(41c484b1), Linux group-snooze
consumer exactly-once with unread
suppression (b93bb83a), Android sweep
contracts and Windows T405-T414
specced app-side. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Notification discipline applied
(skill: configure-notifications —
each event fires only where it is
configured to fire, dormant
elsewhere; its chat-platform
machinery set aside).

- **Snooze consumes once.** While a
  group is snoozed, each arrival is
  consumed exactly once: no alert, no
  cue, and a redelivery is recognised
  rather than counted again.
- **Unread stays suppressed.** Snoozed
  arrivals do not bump the unread
  count, and unsnoozing never counts
  them retroactively; only arrivals
  after unsnooze count.
- **One site per cue.** Bell, drawer,
  gear, do-not-disturb, filter and zen
  toggles, panel close and menu picks
  each fire at one named site; rapid
  repeats coalesce into one sound, and
  a panel close never doubles with the
  drawer cue.
- **Titles are localised.** UI-sounds
  settings titles come from the
  localisation table, so label,
  accessible name and announcement
  agree in the user's language.
- **Defects, not patterns.** A
  platform gate hiding neutral snooze
  code, a doubled drawer/panel cue,
  retroactive unread on unsnooze, a
  site firing twice for one action,
  and an unlocalised sound title are
  defects.

App follow-up recorded for the mirror
loop: verify shipped shells suppress
snoozed alerts/unread exactly once
with no retroactive count on
unsnooze, fire each cue at one
coalescing site, and localise the
sound titles; re-queue drift. Status
at D798: iOS, macOS and Linux landed,
Android/Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.94 Cue and snooze lifecycle
(D800)

Source: mirror cycle 670 — iOS
drawer-close cue sites exactly-once
(4320ec23), macOS bell/selection/tab
origin-aware cues (e4c4af98), Linux
group-snooze lifecycle expiry, menu
and atomic persist (63254014),
Android sweep slice 3 and Windows
T435-T444 specced app-side. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Deduplication discipline
applied (skill: deduplication — one
canonical claim per event identity,
duplicates recognised rather than
re-run; its multi-source aggregation
machinery set aside).

- **Drawer close claims once.** Every
  close path — tap outside, back,
  swipe, dismissal after a pick —
  claims the same single close event;
  a second close signal for the same
  drawer is a duplicate, not a new
  action, and sounds nothing.
- **Cues are origin-aware.** Bell,
  selection and tab cues sound only
  for a person's tap or keypress; a
  programmatic change (restored state,
  sync update, code-applied filter)
  changes the screen silently.
- **Expiry wakes on schedule.** A
  snooze that reaches its end time
  expires even with no arrival: the
  wake persists, the menu shows the
  group awake, and the next arrival
  alerts normally.
- **Persist is atomic.** Setting,
  extending or clearing a snooze
  writes the whole record in one
  atomic persist — old or new, never
  a torn mix — and the menu reflects
  what actually saved.
- **Defects, not patterns.** A drawer
  close cueing twice, a programmatic
  change sounding as if the user
  acted, an expired snooze that never
  persists or wakes, and a non-atomic
  snooze write are defects.

App follow-up recorded for the mirror
loop: verify shipped shells claim
drawer close once on every path, keep
programmatic changes silent, expire
snoozes on schedule with the wake
persisted and shown, and persist
snooze changes atomically; re-queue
drift. Status at D800: iOS, macOS and
Linux landed, Android/Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.95 Cue volume and commit
(D802)

Source: mirror cycle 671 — iOS
tab-tap cue exactly-once (6f680803),
macOS volume, filter and frame-loop
cue sites (d0cbc859), Linux cue-volume
policy zero-is-not-mute and
commit-preview-once (49dec66d),
Android CI-group contracts and Windows
T445-T454 specced app-side. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Interaction discipline applied
(skill: interaction-physics — a
microinteraction is trigger, rules,
feedback and loops; feedback answers
the person's trigger, so intermediate
ticks and system restores earn none).

- **Tab tap once.** One deliberate tab
  tap claims one cue however many
  handlers see it; a tab change applied
  by code switches silently.
- **Named sites only.** Volume, filter
  and tab cues fire from one named site
  per user action; the frame loop is
  never a cue site, and a programmatic
  filter change stays silent.
- **Zero is not mute.** Volume zero is
  a level, mute is a separate state;
  unmuting returns to the set level,
  and label, icon and accessible name
  name the state actually in force.
- **Preview on commit.** Slider ticks
  during a drag stay silent; releasing
  plays one preview at the committed
  level, and restoring a saved level
  on launch previews nothing.
- **Defects, not patterns.** Drag-tick
  cue spam, zero volume becoming mute,
  programmatic tab or filter changes
  sounding, a preview on restore, and
  per-frame cueing are defects.

App follow-up recorded for the mirror
loop: verify shipped shells cue a tab
tap exactly once, keep programmatic
tab and filter changes silent, treat
zero volume and mute as distinct
states with honest labels, and preview
once on commit and never on restore;
re-queue drift. Status at D802: iOS,
macOS and Linux landed, Android/Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.96 IK constraint arbitration
(D804)

Source: mirror cycle 672 — Android
PR #1105 IK-constraint arbitration,
mirrored iOS d59e5828, macOS 4c371cf7
and Linux b3743625; Android 5-contract
spec and Windows T465-T474 queued
app-side. The readout sits in Settings
in both renderers, five states,
cyclable for review. Kinematics lens
applied (skill: kinematics-dynamics —
joint limits and chain behaviour are
solver contracts; its Jacobian and
dynamics machinery set aside).

- **Per joint, then sequence.** Each
  joint arbitrates its own claims;
  higher priority wins that joint and
  equal priority falls to sequence
  order, so identical inputs settle
  identically every frame.
- **Ease times clamped weight.** A
  constraint's pull is its ease
  multiplied by the track weight
  clamped to its valid range;
  non-finite weights never reach the
  joint.
- **Leftover capped once.** Equal-
  priority claims cap the leftover by
  the largest single claim (max), not
  their sum — the same leftover is
  never subtracted twice.
- **Chain-min.** A chain's effective
  weight is the minimum across its
  joints; no joint outruns its
  parent's grant, and claims do not
  leak across windows.
- **Defects, not patterns.** Equal-
  priority double-subtraction,
  cross-window claim leakage, a
  non-finite track weight passing
  into the pose, and a chain
  outrunning its weakest joint are
  defects. (Withdrawn R8/minify
  contracts are not mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells arbitrate
per joint with sequence tie-break,
apply ease to a clamped finite track
weight, cap equal-priority leftover
by max not sum, and take chain-min
across joints with no cross-window
leakage; re-queue drift. Status at
D804: iOS, macOS and Linux landed,
Android/Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.97 Places, presets and switch rows
(D806)

Source: mirror cycle 673 — Android
Places drawer landmark management
(#1093) and a 37-commit burst
(oblique mirror/exposure, Phototools
preset naming, shared audio,
memory/PCM budgets, alpha-masked
shadows), mirrored iOS 8cc96d02
Phototools policy, macOS ca44ba08
Places window and Linux 37d07e9e
switch-row policy; Android 8-contract
and Windows T495-T504 specs queued
app-side. The readout sits in Settings
in both renderers, five states,
cyclable for review. Settings lens
applied (skill: settings-management —
one canonical place a setting lives,
explicit precedence when names meet;
its coding-agent file formats set
aside).

- **One landmark list.** Saved
  landmarks live in one Places list
  in the drawer; rename, reorder and
  delete edit that single list, and
  every Places surface reads the same
  entries — no second copy to drift.
- **Preset names are unique.** Saving
  a Phototools preset under an
  existing name never silently
  overwrites or duplicates it; a
  colliding generic name is refused
  or qualified in place.
- **Mirror exposure follows main.**
  An oblique mirror renders with the
  main view's exposure and tone, not
  its own, so mirror and snapshot
  agree.
- **One row, one toggle.** A switch
  row toggles once per activation;
  row tap and switch tap are the same
  single action, never two handlers
  flipping it back.
- **Defects, not patterns.** Row and
  switch both toggling on one tap, a
  generic preset name silently
  colliding, mirror exposure
  diverging from main, and a second
  landmark list drifting from the
  drawer are defects. (Withdrawn
  R8/minify contracts are not
  mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells keep one
drawer landmark list, refuse or
qualify colliding preset names, render
mirrors at main-view exposure, and
toggle switch rows exactly once per
activation; re-queue drift. Status at
D806: iOS, macOS and Linux landed,
Android/Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.98 Edit history and precision sliders
(D808)

Source: mirror cycle 674 — Android
106-commit burst, precision sliders
and 50-step edit history (#1037)
among Places travel, Find Original,
area search and oblique-mirror work,
mirrored iOS 77c33c33 and macOS
a5471bba edit-history, Linux
eb7d8e4d precision-slider plus
history; Android 10-contract and
Windows T525-T534 oblique specs
queued app-side. The readout sits in
Settings in both renderers, five
states, cyclable for review. Form
lens applied (skill: building-forms
— numeric data pairs slider with a
labelled number field, validation
and commit on blur/release, 44px
targets, value never by position
alone; its framework machinery set
aside).

- **Fifty real steps.** Editing keeps
  a 50-step undo/redo history; each
  committed change is one step, undo
  walks back in order, redo replays
  forward, and the depth is stated
  up front.
- **New edit closes redo.** Undo then
  change something and the old redo
  branch is discarded with that edit;
  redo never resurrects a state from
  a branch already left.
- **Slider plus number.** Precision
  controls pair the slider with a
  labelled numeric field showing the
  exact value and unit; drag for
  reach, type for truth, arrow keys
  step by the stated increment.
- **One drag, one step.** A drag
  previews live and commits once on
  release or blur; intermediate ticks
  and duplicate snapshots burn no
  history capacity.
- **Defects, not patterns.** A redo
  branch surviving a new edit,
  duplicate snapshots eating the
  50-step capacity, a value readable
  only from thumb position, and
  per-tick history entries are
  defects. (Withdrawn R8/minify
  contracts are not mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells keep 50
committed undo steps with redo-branch
discard on new edit, pair precision
sliders with labelled exact-value
fields, and commit once per drag
without duplicate snapshots; re-queue
drift. Status at D808: iOS, macOS and
Linux landed, Android/Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.99 Places travel and Find Original
(D810)

Source: mirror cycle 675 — Android
21-PR train to 797e8664 (#1126-#1185:
chat parser, IM dismissal, translation
epoch, Animesh, culling, mic recovery)
spec'd app-side; iOS b836bf0a Find
Original policy, macOS 956b9de3 and
Linux 17ecb047 Places unified travel
landed; Windows T561-T572 area search
and per-grid Destinations isolation
spec'd. The readout sits in Settings
in both renderers, five states,
cyclable for review. Focus lens
applied (skill: focus-management —
restore focus to the launching row
when a surface closes, visible focus,
no trap without an exit; its React
Aria machinery set aside).

- **One Places door.** Landmarks,
  history, search results and typed
  destinations enter through one
  Places surface with one travel
  action; no duplicate toggle does
  the same job under another name,
  and closing the surface returns
  focus to the row that launched it.
- **History on landing.** A
  destination joins travel history
  only after arrival is confirmed; a
  failed, cancelled or still-loading
  teleport leaves history untouched,
  so Back never points at a place
  never reached.
- **Find Original names its state.**
  Found, still loading and not loaded
  yet are three distinct, plainly
  labelled outcomes; an empty skeleton
  is never presented as a finished
  answer.
- **Per-grid destinations.** Saved
  destinations and area-search
  results belong to their grid;
  switching grids swaps the list, and
  one grid's places are never offered
  as teleport targets on another.
- **Defects, not patterns.** History
  mutating before arrival confirms, a
  duplicate Places toggle beside the
  unified surface, an empty-skeleton
  folder link stuck at not-yet-loaded,
  and destinations leaking across
  grids are defects. (Withdrawn
  R8/minify contracts are not
  mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells route all
travel through one Places surface with
focus restored on close, record history
only on confirmed arrival, label Find
Original's three states distinctly, and
keep destinations per grid; re-queue
drift. Status at D810: iOS, macOS and
Linux landed, Android/Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.100 Settings search and Find Original sheet
(D812)

Source: mirror cycle 676 — Android
settings-search localised keywords and
diacritic folding (#1183) mirrored on
macOS 8a8f790e and Linux 834508dc;
iOS 60772092 Find Original sheet
wiring; Android 4-contract and Windows
T583-T592 chat-parser specs queued
app-side. The readout sits in Settings
in both renderers, five states,
cyclable for review. Search lens
applied (skill: search-ux — forgiving
matching, show which term matched,
never a blank zero-results page; its
analytics machinery set aside).

- **The word you know.** Settings
  search matches localised keywords
  and synonyms beside the visible
  label, and a result names the term
  that matched, so search works as
  navigation in the user's language.
- **Fold to match, not to display.**
  An accented query finds the
  unaccented entry and an unaccented
  query finds the accented one;
  folding governs matching only, and
  labels keep their authored accents.
- **Tokens stay verbatim.** Technical
  terms such as FPS, LOD and UUID
  remain findable exactly as written
  in every locale, beside their
  localised keywords; translation
  adds doors, never removes one.
- **Find Original answers in place.**
  The sheet resolves a link where the
  user stands: a broken or Library
  target gets a named outcome in the
  sheet, a Library original stays in
  the Library tree, and nothing
  silently does nothing.
- **Defects, not patterns.** An
  accented query missing its
  unaccented entry, a technical token
  localised away, a silent no-op on a
  broken or Library link, and a jump
  into the personal tree for a Library
  target are defects. (Withdrawn
  R8/minify contracts are not
  mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells match
localised keywords with the matched
term named, fold diacritics both ways
without touching display, keep
technical tokens searchable verbatim,
and resolve Find Original in place
with Library targets staying in the
Library tree; re-queue drift. Status
at D812: Android, macOS, Linux and iOS
landed, Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.101 Inventory share picker
(D814)

Source: mirror cycle 677 — Android
inventory share picker (#1178,
recipient-first, eligibility reasons,
no-copy/unloaded confirm, sequenced
feedback) mirrored on iOS 256ba9a9,
macOS 4ed7c79a and Linux fc017472;
Android contract spec and Windows
T613-T622 queued app-side. The readout
sits in Settings in both renderers,
five states, cyclable for review.
Confirmation lens applied (skill:
forgiveness-confirmation-and-prevention
— confirm only the irreversible,
prevent structurally where a reason
can, never pre-select the destructive
option; its type-to-confirm and
re-authentication rungs set aside as
heavier than a single item transfer).

- **Who before what.** The picker
  opens recipient-first: the person is
  chosen before the item, so
  eligibility is judged against a
  named destination and no share
  begins as a blind send.
- **Blocked rows explain themselves.**
  An ineligible item stays visible
  with its reason beside it — no-copy,
  not loaded, not transferable —
  rather than vanishing or sitting
  greyed and unexplained. The reason
  is structural prevention: the wrong
  send is impossible, and the user
  can see why.
- **Leaving asks, copying does not.**
  A no-copy item leaves the inventory
  for good, so its confirm is a
  summary, not a bare yes/no: it
  names the item, the recipient and
  that the item will not stay behind,
  with no pre-selected send. A folder
  confirms only after its unloaded
  contents are verified. A routine
  copyable share asks nothing extra —
  confirming everything trains
  autopilot dismissal of the one
  confirm that matters.
- **Feedback is per share.** Each
  share reports its own outcome once,
  in sequence — sent, declined or
  failed for the item just shared —
  never a replayed message from an
  earlier share.
- **Defects, not patterns.** Sharing
  to yourself from your own profile
  silently doing nothing, a blocked
  row with no reason, a folder shared
  before its unloaded contents were
  verified, and stale feedback
  replayed for a new share are
  defects. (Withdrawn R8/minify
  contracts are not mirrored.)

App follow-up recorded for the mirror
loop: verify shipped shells open the
picker recipient-first, keep blocked
rows visible with reasons, confirm
no-copy transfers with an item-and-
recipient summary and no pre-selected
send, verify unloaded folder contents
before confirming, and report each
share's outcome once in sequence;
re-queue drift. Status at D814: iOS,
macOS and Linux landed, Android and
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.102 Data saver, event reminders,
saved outfits and notification channels
(D816)

Source: mirror cycle 678 — Android
burst to 9319d16e (cellular data
saver, event reminders, saved-outfit
inline actions, notification channel
split), mirrored as iOS outfit policy
75a77924, macOS event reminders
ee24091b and Linux outfit policy
8fcf9805; Android and Windows
spec-only, app follow-ups G-678-1
(touch UI) and G-678-mac-1
(feed/notification) owed. The readout
sits in Settings in both renderers,
five states, cyclable for review.
Notification lens applied (skill:
configure-notifications — route per
event kind with sensible defaults and
verify the route; its provider/webhook
machinery set aside).

- **The saver shows its hand.** On a
  metered connection the cellular
  saver defers heavy fetches and says
  so where the user stands: what is
  held, why, and how to fetch it now
  anyway. A quietly thinner world
  with no visible cause reads as a
  broken viewer, not a saving.
- **Reminders land early and named.**
  An event reminder fires with the
  lead time the user chose, in the
  timezone it names. Opening it shows
  the event first; travelling there is
  an explicit action, never something
  a notification tap does silently.
- **Outfit actions live on the outfit.**
  Wear, add and remove sit inline on
  the saved outfit they act on, each
  judged against that outfit's own
  contents. A removal names the outfit
  it will take apart before it
  happens.
- **Kinds mute separately.** Messages,
  events and system notices travel on
  separate notification channels with
  sensible defaults, so silencing one
  kind never silences the rest. The
  split is visible in settings, not
  buried behind one master switch.
- **Defects, not patterns.** A saver
  degrading the world with no visible
  state, a reminder firing at start
  time or in an unnamed timezone, an
  outfit removal that does not name
  its outfit, and one mute switch
  silencing every notification kind
  are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name what
the cellular saver holds back with a
fetch-now path, fire reminders at the
chosen lead time in a named timezone
with travel kept explicit, keep
saved-outfit actions inline with
removals naming their outfit, and
split notification channels per kind
with independent mutes; re-queue
drift. Status at D816: iOS, macOS and
Linux landed slices, Android and
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.103 Texture-decode safety and
reminder notifications (D818)

Source: mirror cycle 679 — Android
PR #1196 J2K hardening / cap
re-decode, mirrored as iOS
J2kSizValidationPolicy d755a055 and
Linux J2kSizGuardPolicy a146632a,
with macOS event-reminder
notifications 3be4a43a; Android and
Windows spec-only, app follow-ups
G-679-1 (iOS CI/Appetize) and
G-679-mac-1 (delegate/Teleport
action) owed. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Texture-state lens applied (skill:
texture-state-animation — register
states to one bounds, keep the
silhouette stable, no popping; its
Blender machinery set aside).

- **Judge the header first.** A
  JPEG2000 texture's declared size
  (SIZ) is validated before any
  decoder runs, and decoder failures
  are contained — a hostile or
  malformed texture is refused
  before it can spend memory or
  take the viewer down with it.
- **Refusal keeps its place.** A
  turned-away texture leaves a
  plain placeholder in the same
  bounds and outline; the surface
  does not collapse, shift or pop
  while neighbouring surfaces
  render normally.
- **Cap means re-decode.** A
  texture over the size cap is
  decoded again at the cap, not
  stretched from a thumbnail, and
  the capped decode is the one
  reused thereafter.
- **Reminders post as themselves.**
  An event reminder is its own
  notification kind naming the
  event, independently visible,
  dismissible and mutable — never
  folded into message or system
  notices.
- **Defects, not patterns.**
  Decoding before the size check,
  a refused texture collapsing its
  surface, a capped texture
  stretched from a thumbnail, and
  a reminder buried in another
  notification kind are defects.

App follow-up recorded for the mirror
loop: verify shipped shells validate
texture size before decode with
contained failures, keep refused
textures as same-bounds placeholders,
re-decode at the cap, and post event
reminders as their own kind; re-queue
drift. Status at D818: iOS, macOS and
Linux landed slices, Android and
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.104 Outfit link-only removal
and reminder Teleport (D820)

Source: mirror cycle 680 — Android
saved-outfit link-only removal
285b678f, mirrored as iOS 514dde99
and Linux eb7b9e05, Windows spec
T683–T692, macOS queued with no
host; notification Teleport action
243bfd4b. App follow-ups G-680-1 /
G-680-mac-1 owed. The readout sits
in Settings in both renderers, five
states, cyclable for review.
Deep-link lens applied (skill:
deep-linking — a notification entry
validates its destination and keeps
a fallback; its universal-link /
app-link machinery set aside).

- **Removal unlinks, never deletes.**
  Taking an item out of a saved
  outfit removes only the outfit's
  link to it; the original item
  stays in inventory untouched. A
  remove affordance whose reach
  extends to the original is a
  data-loss defect, however it is
  labelled.
- **No empty overflow.** The outfit
  overflow button exists only when
  at least one action applies to
  that outfit. Nothing to offer
  means no button, never a menu
  that opens onto blank space.
- **Teleport is chosen, not tapped
  into.** A reminder notification
  tap opens the event; travelling
  is a separate, labelled Teleport
  action naming its destination. A
  stray tap must never move the
  user somewhere unchosen.
- **Stale destinations fail
  honestly.** An ended event or a
  vanished region is stated plainly
  with a landmark/search fallback —
  never a silent teleport into
  nowhere, never silence.
- **Defects, not patterns.** Outfit
  removal deleting originals, an
  overflow menu opening empty,
  silent teleport on notification
  tap, and a stale reminder failing
  without a word are defects.

App follow-up recorded for the mirror
loop: verify shipped shells remove
outfit items link-only, suppress
empty overflow menus, open the event
on reminder tap with Teleport as its
own named action, and state stale
destinations with a fallback; re-queue
drift. Status at D820: Android, iOS
and Linux landed slices, Windows
spec-only, macOS queued — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.105 Spend guardrails and
emptying Lost and Found (D822)

Source: mirror cycle 681 — Android
L$ ledger / spend guardrails
(PR #1245), mirrored as iOS b918bb62
and macOS 6812f51c, Windows spec
T713–T722; Linux Empty Lost and
Found a464e0e6. App follow-ups
G-681-1 / G-681-mac-1 owed. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Confirmation lens
applied (skill:
forgiveness-confirmation-and-
prevention — friction matched to
stakes, structural prevention over
dialogs, never pre-select the
destructive choice).

- **Large payments ask, with the
  numbers.** Past the guardrail
  threshold the confirm names the
  amount, the recipient, and the
  balance left after. Cancel is the
  safe resting choice; Pay is never
  the pre-selected Enter target.
  Routine small payments ask
  nothing extra — confirmation
  reserved for where it earns its
  friction.
- **Past the hard cap, no confirm
  exists.** An over-cap payment is
  structurally stopped with the
  reason and cap stated. Raising
  the cap is a separate deliberate
  Settings trip, never a button
  inside the blocked payment — the
  gate lives in the spend path
  itself, not in one screen's UI,
  so no other surface can walk
  around it.
- **A repeat warns, it does not
  forbid.** The same amount to the
  same person again names the
  earlier payment and asks, because
  repeats are sometimes intended.
  Resemblance alone never
  hard-blocks.
- **Emptying Lost and Found is
  scoped by identity.** The action
  counts what it will remove and
  confirms against the Lost and
  Found folder itself — never the
  Trash folder's id. An already-
  empty folder says so and offers
  no destructive button.
- **Defects, not patterns.** A
  UI-only spend gate another
  surface bypasses, a duplicate
  hard-blocked on resemblance, a
  purge keyed to Trash, and a
  confirm with Pay pre-selected
  are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
ask with amount/recipient/balance
past the threshold with Cancel
safe, hard-block past the cap in
the spend path itself, warn-only
on duplicates, and empty Lost and
Found by its own identity; re-queue
drift. Status at D822: Android,
iOS, macOS and Linux landed
slices, Windows spec-only —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.106 Plain words and
entry-pass selling (D824)

Source: mirror cycles 682–683 —
base LocalizedMessage codes
(iOS 02a7d023, Android spec),
L$ guardrails completed on iOS
e2e5d393 / macOS ledger c692d23c /
Linux debef740, Windows parcel
entry-pass spec T783–T792. App
follow-ups G-683-1 / G-682-mac-1
owed. The readout sits in Settings
in both renderers, five states,
cyclable for review. Error-message
lens applied (skill: error-messages
— clear and actionable, context
shown, a fix suggested, machine-
readable code kept beside the
human words).

- **Codes travel, words are local.**
  A notice or error is a stable
  message code plus its values,
  worded on the device in the
  chosen language. The code stays
  available for diagnostics and
  support; it is not the sentence
  the person reads. A missing
  translation names its fallback
  language instead of silently
  swapping.
- **Plain words first.** User copy
  says what happened and what to
  do next in ordinary words.
  Protocol and packet jargon lives
  in Diagnostics, where it helps,
  never as the first explanation.
- **Entry passes show their terms.**
  Selling parcel entry passes
  names price and hours before
  selling turns on, and the buyer
  sees the same terms before
  paying.
- **Invalid terms never dispatch.**
  An invalid price or duration
  keeps selling off, names the
  wrong field and the fix, and is
  never sent onward as a real
  offer.
- **Defects, not patterns.**
  Jargon in user copy, a silent
  language fallback, and selling
  switched on with invalid price
  or hours are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
word messages from codes in the
chosen language with named
fallback, keep user copy
jargon-free with a next step, and
gate entry-pass selling on valid,
shown price and hours; re-queue
drift. Status at D824: iOS and
Linux landed slices, macOS ledger
staged, Windows spec-only,
Android spec — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.107 One ledger, one key
form, guards before the tap (D826)

Source: mirror cycle 684 —
LocalizedMessage call-site adoption
staged on iOS ca3c1a31 with an
Android landing plan, L$ ledger
settings/CSV staged on macOS with
the ledger store on Linux c1ff4117,
Windows inventory-properties guards
spec T803–T812. (D824 already
covered the combined 682–683
intake, so this cycle takes 684.)
The readout sits in Settings in
both renderers, five states,
cyclable for review. Localization
lens applied (skill:
axiom-localization — canonical
keys with translator context,
whole-sentence values, plural and
word-order safety, locale-aware
date/amount formatting, stale and
missing translations marked, never
passed as current).

- **One ledger store.** Balance,
  history, ledger settings and the
  CSV export read the same store,
  so no two screens can disagree.
  Dates and amounts use the
  locale's formats, never a
  hardcoded pattern, and the export
  names its date range and row
  count before it writes.
- **One key form.** Call sites ask
  for wording by one canonical key
  with translator context. Whole
  sentences carry their values;
  fragments are never concatenated,
  so word order and plurals survive
  translation.
- **Guards before the tap.**
  Inventory properties check
  permissions before sale or
  transfer controls turn on. A
  blocking next-owner permission
  keeps the control off and is
  named, instead of the failure
  arriving after the tap.
- **Empty and stale are stated.**
  An export range with no entries
  says so rather than writing a
  silent blank file. A translation
  whose source changed is marked
  needs-review; a missing one names
  its fallback.
- **Defects, not patterns.** A
  second ledger copy that can
  drift, a raw message key shown to
  the person, concatenated sentence
  fragments, and a sale control
  enabled despite blocking
  permissions are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
read ledger pane/settings/CSV from
one store with locale-formatted
dates and amounts, adopt wording
call sites on one canonical key
form with whole-sentence values,
and gate sale/transfer controls on
named permissions before the tap;
re-queue drift. Status at D826:
iOS/macOS staged, Linux ledger
store landed, Windows spec-only,
Android landing plan — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.108 Offers name their
sender, shares name their
blocker (D828)

Source: mirror cycle 685 —
LocalizedMessage call sites landed
on iOS a4d5180d (canonical
inventory.offer_received), Android
chunk A generation-ready spec,
Windows inventory share/give guards
spec T823–T832, macOS ledger
settings stage gated, Linux ledger
store push transport-failed staged.
The readout sits in Settings in
both renderers, five states,
cyclable for review. Permission-UX
lens applied (skill:
auditing-permission-ux — explain
in context before the action, a
denial names its reason and a
recovery path, never a dead end;
its notification-prompt machinery
set aside).

- **An offer names who sent what.**
  Inventory offers are worded from
  the canonical message in the
  chosen language, naming sender
  and item before any choice.
  Accept and Decline are separate
  labelled choices; neither is a
  silent default.
- **Give is offered only when the
  whole item can go.** The menu
  predicate is the same check the
  give action enforces, over the
  item and everything inside it —
  never a weaker menu check that
  fails after the tap.
- **A blocked share names the
  blocker.** The descendant that
  cannot be shared and the
  permission holding it are named,
  with a way forward: fix its
  permissions, take it out, or
  cancel. Nothing is sent half-way.
- **No copy means the original
  moves, said first.** Sharing a
  no-copy item moves the original
  and the confirmation says so
  before anything leaves. Removing
  or declining an offer never reads
  as accepting it.
- **Defects, not patterns.** A
  weaker canGiveItem menu predicate,
  an unnamed blocking descendant,
  and a no-copy removal implying
  acceptance are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
word offers from the canonical
message naming sender and item,
gate Give on the whole-item check
the action enforces, name blocking
descendants with a recovery path,
and state no-copy moves before
confirming; re-queue drift. Status
at D828: iOS call sites landed,
Android spec, Windows spec-only,
macOS gated, Linux staged —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.109 DM history is
labelled, repeats survive,
previews do not pick (D830)

Source: mirror cycle 686 —
Android 8-PR burst to 9d5c8129
(server DM history #1351, HUD
shared-media #1375, Sound Explorer
#1341, login URI strip #1466,
verifiedPeer inventory #1420),
Linux ledger store landed
5de4d842, iOS LocalizedMessage
presentation staged (7 factories),
macOS ledger localized staged
gated, Windows offer spec
T843–T852. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Sound lens applied (skill:
design-sound — hear/look before
choosing, a preview commits
nothing, source and licence shown
before the pick; its SFX-production
machinery set aside).

- **History says where it came
  from.** Server-held DM history
  is labelled as server history,
  separate from device-kept
  history. Until the server
  protocol is verified, the
  surface states history is
  unavailable rather than
  presenting a guessed
  conversation as fact.
- **Saying it twice shows twice.**
  Deduplication keys on message
  identity, never on wording, so
  genuine repeats — the same line
  sent again — are never
  swallowed.
- **Hear it before you choose
  it.** Sound Explorer preview
  plays for the listener alone
  and commits nothing; choosing
  is a separate labelled step,
  preview stops on leaving, and
  name and source show before
  the pick.
- **Wording is whole and
  marked.** Presented messages
  are whole sentences with named
  values, never positional format
  strings; English-only strings
  are marked awaiting translation,
  never silently shipped.
- **Defects, not patterns.**
  Unverified server history
  presented as fact, dedup
  swallowing repeats, a preview
  that silently selects,
  unmarked English-only strings,
  and positional format strings
  are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
label DM history by source and
withhold it until the protocol is
verified, keep genuine repeats,
keep Sound Explorer preview
separate from choosing with
source shown, and present
messages as whole named-value
sentences with untranslated
strings marked; re-queue drift.
Status at D830: Android burst
landed, iOS staged, Windows
spec-only, macOS gated, Linux
ledger landed — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.110 DM sync merges,
peers verify by identity (D832)

Source: mirror cycle 687 —
server DM history protocol
verified (PersistentChat caps,
paging/dedup, local logs
preserved), iOS LocalizedMessage
presentation landed 3a5bd0e2,
Linux verifiedPeer landed
d40c371d, macOS HUD shared-media
staged gated, Windows VRAM LRU
spec T853–T862. The readout sits
in Settings in both renderers,
five states, cyclable for review.
Offline-first lens applied
(skill: offline-first — cached
data shows first and survives a
failed fetch, sync merges rather
than replaces, failures stay
visible; its Android/iOS
machinery set aside). This
supersedes C.109's "withhold
until verified" for DM history:
the protocol is now verified, so
history merges — the labelling
and repeats rules of C.109 stand.

- **Merge, never replace.**
  Verified server history merges
  into the conversation by
  message identity; device-kept
  local logs are preserved, and a
  failed sync leaves the local
  conversation exactly as it was.
- **Paging keeps its place.**
  Older history loads a page at
  a time from the verified caps,
  deduplicated against what is
  already shown — no repeats, no
  drops, no reading-position jump.
- **Presented whole, in your
  language.** Localized
  presentation has landed; no
  surface falls back to a
  hard-coded English literal.
- **Identity, not address.**
  Peer verification checks proven
  identity, never a raw endpoint
  string; unverified peers read
  as unverified, and a broken
  timestamp reads as unknown,
  never NaN.
- **Defects, not patterns.**
  History wiping local logs, a
  NaN timestamp shown to the
  reader, identity decided by raw
  endpoint comparison, and English
  literals bypassing localized
  presentation are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
merge verified DM history without
wiping local logs, page older
history deduplicated and in
order, present messages through
localized presentation with no
English literals, and verify
peers by identity with unknown —
never NaN — for broken
timestamps; re-queue drift.
Status at D832: protocol verified,
iOS presentation landed, Linux
verifiedPeer landed, Windows
spec-only, macOS gated —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.

### C.111 Banners route once,
offers wait for an answer (D834)

Source: mirror cycle 688 —
iOS LocalizedMessage banner
routing/view binding landed
c386ccaa (parent 4a64c8fb),
Linux HudSharedMediaPolicy
landed f8b56afa, Windows
incoming-offer accept/decline
spec T873–T882 (7 kinds,
declared-pending), Android
server-DM LLSD shapes and dialog
set {0,3,4,20,22,26,38} verified
against the official viewer,
macOS staged gated. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Accessibility lens
applied (skill: ui-a11y — labels
before ARIA layering, 44px+
targets, keyboard reachability,
no meaning by colour alone; its
StyleSeed machinery set aside):
the cycle control is a labelled
48px target, keyboard-operable
in vanilla and a native button
in React, and each state is
announced as text, not colour.

- **One message, one surface.**
  A localized message routes by
  kind to exactly one named
  surface — banner, transcript,
  or dialog. It is never shown
  twice and never dropped
  silently; the banner view is
  bound to the routing decision,
  so the surface cannot drift
  from it.
- **Offers stay pending.**
  An incoming offer of a declared
  kind waits for the person's
  accept or decline. Nothing is
  auto-accepted, a pending offer
  is not lost, and declining
  leaves no half-applied state.
- **HUD media follows the HUD.**
  Shared media on a worn HUD
  obeys the HUD's placement,
  focus, and dismissal rules: no
  focus steal from the scene, no
  covering the close control, and
  playback stops when the HUD is
  removed.
- **Only known dialogs open.**
  Server DM dialogs open only for
  the verified dialog kinds; an
  unknown kind reads as
  unsupported, never guessed into
  the nearest dialog and never
  shown as raw protocol text.
- **Defects, not patterns.**
  A message on two surfaces or
  none, an offer auto-accepted or
  lost while pending, HUD media
  stealing focus or outliving its
  HUD, and an unknown dialog kind
  guessed or shown raw are
  defects.

App follow-up recorded for the
mirror loop: verify shipped
shells route each localized
message to one surface with the
banner bound to that route, keep
incoming offers pending until
answered, keep HUD shared media
inside the HUD's focus/dismissal
rules, and open only verified
dialog kinds; re-queue drift.
Status at D834: iOS banner
routing and Linux HUD-media
policy landed, Android/Windows
spec-only, macOS gated —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.

### C.112 One way out of a banner,
mute by named channel (D836)

Source: mirror cycle 689 — iOS
LocalizedMessage banner controls
landed 214f6f2f, Linux
incoming-offer policy landed
d8951489, macOS banner staged
gated, Android server-DM parser
verified/unwired, Windows
mute/block specs T893–T902
queued. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: control-ui — reuse the
repo harness, stable data-*
selectors, screenshot evidence;
its CDP machinery set aside):
the cycle control carries a
stable data-banner-mute-cycle
selector in both renderers and
the rendered probe drives it by
that marker, not coordinates.

- **One way out.** A banner
  shows only the controls its
  kind needs — retry, acknowledge
  and go to login, view, or
  dismiss — and exactly one
  control closes it. Acknowledge
  never sits beside a second
  dismiss doing the same job.
- **An offer asks, then waits.**
  Accept and decline are the two
  answers; the offer stays
  pending until one is chosen.
  Accepting applies it once;
  declining applies nothing and
  leaves no half-finished state.
- **Mute is per channel, in
  words.** Muting names its
  channel — chat, instant
  messages, voice, or offers —
  each toggle moves only its own
  channel, the state reads as
  text beside the toggle (never
  colour alone), and a muted
  sender's offer is not shown.
- **No flags, no mute.** A legacy
  mute record carrying no channel
  flags reads as unset, not as
  every channel muted. It is
  migrated explicitly to named
  channels or cleared, so nobody
  is silenced by a record that
  never said so.
- **Defects, not patterns.** A
  duplicate dismiss beside
  acknowledge, an offer shown
  from a muted sender, a
  flags-empty legacy record
  treated as mute-everything, and
  one channel's toggle silencing
  another are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells give each banner one
closing control with no duplicate
dismiss, keep offers pending
until accept/decline, mute per
named channel with the state in
words, never show a muted
sender's offer, and treat a
flags-empty legacy record as
unset; re-queue drift.
Status at D836: iOS banner
controls and Linux offer policy
landed, macOS gated, Android
parser unwired, Windows
spec-only — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.113 One state word per
button (D838)

Source: mirror cycle 690 — iOS
themed-button state semantics
landed b342946e (checked /
selected / stateDescription,
VoiceOver toggle vs selected,
icon-toggle active container),
Linux LocalizedMessage banner
policy landed d5653714, macOS
incoming-offer staged gated,
Android banner spec and Windows
specs T923–T932 queued. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: aria — roles,
states and properties; one state
attribute per role, never stacked
synonyms for one fact).

- **A toggle says on or off,
  once.** A toggle carries one
  on/off state — checked or
  pressed, in the platform's own
  terms — and flipping it changes
  that state and nothing else. It
  never also claims to be
  selected.
- **Selected means chosen among
  peers.** Selected belongs to a
  tab, an option, one item in a
  set, where picking one unpicks
  the rest. A standalone on/off
  control is announced as a
  toggle, not a selection.
- **The state is spoken in
  words.** The label names the
  control; a separate state
  description says where it
  stands, so the spoken name
  stays stable while the state
  changes. No label is invented
  for a view action the banner
  does not offer.
- **An icon toggle shows its
  state.** The active container is
  shown and the state is spoken;
  the filled container is never
  the only sign it is on, and the
  touch target stays at the house
  floor active or not.
- **Defects, not patterns.**
  Checked and selected set on the
  same control, an icon toggle
  readable by colour alone, an
  invented view label, and an
  offer stealing focus just to
  announce itself are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells give each themed button
exactly one state word, reserve
selected for peer choices, speak
state separately from the label,
and show plus speak icon-toggle
state; re-queue drift.
Status at D838: iOS button
semantics and Linux banner
policy landed, macOS gated,
Android/Windows spec-queued —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.

### C.114 Find original, and
no verdict without an answer
(D840)

Source: mirror cycle 691 —
Android burst to 345ab750
(area-search #1471, region/estate
#1507, parcel overlay #1361, HUD
media #1373, AAC #1494,
accessible banners #1465,
presence #1516/#1518/#1539,
dual-display #1506), iOS
QuickPrefs radio semantics
31e4790f, Linux Find Original
a1d29b48 landed, macOS
mute/block staged gated, Windows
teleport-recovery specs
T953–T962 queued. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: error-messages —
clarity, context, and a suggested
next step; its compiler
machinery set aside).

- **Find Original lands on the
  original.** From a link, Find
  Original takes you to the item
  it points at and names that
  item when you arrive, so the
  jump is seen to have worked
  instead of trusted.
- **A broken link says so.** When
  the original is gone, the link
  says it is broken in plain
  words and offers the next step
  — relink it or remove it.
  Tapping it never does nothing
  in silence.
- **No verdict without an
  answer.** A region or estate is
  called offline or full only
  when the grid actually said so.
  While the answer is still out,
  the surface says checking or
  unknown — never an invented
  verdict to fill the gap.
- **Acknowledge waits for you.**
  A banner that asks you to
  acknowledge before login stays
  until you answer it. It does
  not time out, slide away, or
  count silence as agreement.
- **Defects, not patterns.** A
  broken link that silently does
  nothing, an offline or full
  verdict nobody gave, an
  acknowledge banner that
  dismisses itself, and a jump
  that lands without naming where
  are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name the item Find
Original lands on, speak broken
links with a relink/remove next
step, keep region/estate
verdicts unknown until the grid
answers, and hold
acknowledge-to-login banners
until answered; re-queue drift.
Status at D840: Linux Find
Original landed, Android burst
and iOS radio semantics landed
on their lines, macOS gated,
Windows spec-queued — adoption
is **unverified in-app**, and
the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.115 Teleport recovery,
no silent defaults (D842)

Source: mirror cycle 692 —
Android delta to 5460e267
(region-tagged chat flush #1540,
foreground-service gate #1530,
Credential Manager #1479, group
Notices #1499, save-as-copy
#1531, token schema v4
#1484/#1504, reflections #1427),
pc own-origin to ad2964e1
(DPAPI, self-update, login ToS,
teleport coordinator), iOS/Linux
teleport recovery 8f845523 /
60ebb089 landed, macOS staged
gated, Windows specs T983–T992
queued. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: focus-management —
restore focus to the trigger,
Escape always exits, never steal
focus to announce).

- **Recovery names where you
  were headed.** When a teleport
  fails, recovery names the
  destination asked for and offers
  retry there or stay put, with
  focus back on the control it
  started from — never a fresh
  guess at the intended place.
- **Missing coordinates stay
  missing.** A destination without
  coordinates says so and asks,
  instead of quietly substituting
  the region centre or 0,0.
- **One retry at a time.** A
  pending retry is the only one:
  starting another replaces it,
  Escape cancels it, and nothing
  auto-retries in a stack while
  the person is deciding.
- **Queued chat keeps its
  region.** Chat queued while
  moving flushes only to the
  region it was written for,
  tagged as such; landing
  somewhere new never spills it
  into the wrong room.
- **Defects, not patterns.** A
  fabricated offline or full
  verdict, a silently defaulted
  coordinate, stacked
  auto-retries, and queued chat
  flushed into the wrong region
  are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name the failed
destination and restore focus to
its trigger, keep missing
coordinates visibly missing, run
one cancellable retry at a time
with no stacked auto-retry, and
flush queued chat only to its
tagged region; re-queue drift.
Status at D842: iOS/Linux
teleport recovery landed,
Android and pc deltas landed on
their lines, macOS gated,
Windows spec-queued — adoption
is **unverified in-app**, and
the live HUD/AO session remains
queued for Joe's PC/Android run.
### C.116 HUD disclosure,
atomic swaps (D844)

Source: mirror cycle 693 —
Android burst to 3bbd333c (HUD
progressive disclosure #1472,
collapsible radar/People/Area
#1550, group-notice attachment
#1348, outfit atomic refresh
#1482, personal-folder #1295,
MoaP VRAM #1369, transparent
highlight #1443, terrain PBR
#1342), iOS highlight and Linux
VRAM landed, macOS notice-picker
staged gated, Windows specs
T1003–T1012 queued. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill:
progressive-disclosure — primary
layer for the common case, one
explicit reversible affordance
for the rest, disclosure state
remembered, never hide the
required or the primary action).

- **HUD shows the first layer
  first.** A HUD opens on the
  controls used most; the rest
  wait behind one named More
  affordance, reversible in
  place, and the choice is
  remembered — depth is offered,
  never dumped on the scene.
- **Collapsed panels keep their
  name.** Radar, People and Area
  each fold on their own: the
  header stays visible with its
  name and count, expanding
  restores the same list and
  scroll, and folding one never
  folds its neighbours.
- **Outfits swap whole, never
  empty.** Refreshing an outfit
  swaps the whole set at once;
  the old look stays on until the
  new one is ready, so there is
  no empty flash, no half-dressed
  frame, and no folder matched
  by a look-alike name.
- **Destructive actions ask
  first.** A destructive HUD
  action names its target and
  waits for confirmation, and a
  transparent highlight releases
  its priority when it ends
  instead of sticking over
  everything after it.
- **Defects, not patterns.** An
  empty-flash outfit swap, a
  personal folder matched to the
  Library by name, a transparent
  highlight stuck at top
  priority, and a destructive
  HUD action with no
  confirmation are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells open HUDs on the first
layer with a remembered More
affordance, fold radar/People/
Area independently under named
counted headers, swap outfits
atomically with no empty flash
or look-alike folder match,
confirm destructive HUD actions
by name, and release transparent
highlight priority on end;
re-queue drift. Status at D844:
Android burst landed on its
line, iOS/Linux pieces landed,
macOS gated, Windows
spec-queued — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.
### C.117 Cache clear,
honest states (D846)

Source: mirror cycle 694 —
Android PR #1354 (await
staged-sound deletion, duplicate
clear removal), mirrored iOS
bdc437cd / Linux c39788a8,
macOS staged gated, Windows
spec T1023–T1032 queued. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: feedback-loop-states-
and-latency — idle / pending /
success / error each visible,
pending disables its trigger,
success shown in place, error
in context and actionable).

- **Clearing, and it says so.**
  While staged sounds and cache
  entries are still deleting,
  the clear control stays
  disabled with its pending
  state named — a second tap
  cannot restart, duplicate, or
  abort the deletion already in
  flight.
- **Done means deleted, not
  started.** The success state
  waits for the deletion itself
  to finish; starting the work,
  queueing it, or firing it off
  in the background never counts
  as cleared.
- **Zero is measured, not
  assumed.** After the clear,
  the overview is read again and
  shows what actually remains —
  zero only when zero was
  measured, and any survivors
  named instead of rounded away.
- **A failed clear names what
  remains.** If part of the
  clear fails, the error sits
  with the control, says what is
  still there, and offers a
  retry — the interface stays
  responsive while it works,
  never frozen waiting.
- **Defects, not patterns.** A
  duplicate clear aborting a
  pending deletion, an overview
  refreshed before the deletion
  lands, a swallowed failure,
  and an await that blocks the
  interface are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells disable a duplicate
clear while deletion is
pending, report success only
after the awaited deletion
finishes, re-read the overview
before showing zero, surface
failures in context with what
remains, and never block the
interface on the await;
re-queue drift. Status at D846:
Android PR #1354 landed on its
line, iOS/Linux mirrored,
macOS gated, Windows
spec-queued — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.118 Announcers, panel
finder, exit guard (D848)

Source: mirror cycle 695 —
pc PR #33 (accessible status
and chat announcers) + PR #64
(panel catalog, exit guard),
mirrored iOS fa3a7a56 / Linux
4598808a, macOS exit-guard
staged gated, Android/Windows
specs queued. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: live-region-
controller — polite by default,
assertive only for real
trouble, the region exists
before it changes, alerts
never move focus).

- **Polite by default,
  assertive rarely.** Routine
  status waits its turn in a
  polite live region that
  already exists before
  anything changes; only real
  trouble — a lost session,
  work about to vanish —
  interrupts assertively, and
  even then the announcement
  is deduplicated and never
  moves focus.
- **Scrollback arrives
  silently.** Seeded history
  is not news: the chat
  announcer speaks only for
  messages that arrive live,
  so opening a conversation
  never reads its whole
  scrollback aloud.
- **Panels findable by
  category.** The panel
  catalog groups panels under
  named categories with
  counts, so finding one is
  browsing a short labelled
  list — not remembering an
  exact name to type.
- **Exit asks, cancel means
  stay.** Leaving asks first
  when something could be
  lost; cancelling returns to
  exactly where you were, and
  a don't-ask-again choice is
  only ever offered on the
  confirm path, never
  smuggled onto cancel.
- **Defects, not patterns.**
  An assertive alert bypassing
  deduplication, an
  announcement stealing focus,
  don't-ask-again riding on
  cancel, and scrollback seed
  read aloud are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells announce routine
status politely with assertive
reserved and deduplicated,
keep chat scrollback seed
silent, group the panel
catalog by named category,
and guard exit without
don't-ask-again on cancel;
re-queue drift. Status at
D848: pc PRs #33/#64 landed
on their line, iOS/Linux
mirrored, macOS gated,
Android/Windows spec-queued —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.119 Parcel drafts,
wearable saves, presence,
outfit actions (D850)

Source: mirror cycle 696 —
Android burst to 30631c3d
(parcel edit draft / async
feedback #1558, wearable
save-switch snapshot #1498,
presence localization #1440,
lookbook / outfit actions
#1486, themed dropdown
#1491), mirrored iOS
ef16368e / Linux 777efd8a
wearable guard, macOS parcel
draft staged gated, Windows
T1083–T1092 spec. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: draft-patterns — form
and draft patterns judged by
severity: a lost draft or a
false success outranks a
cosmetic banner; its CLI
machinery set aside).

- **Drafts survive a switch.**
  Editing a parcel keeps a
  named draft; switching away
  and back restores it, a
  conflict banner appears only
  when the parcel really
  changed underneath, and
  success is spoken in the
  chosen language only after
  the grid confirms — never on
  request.
- **Wearable save holds its
  snapshot.** Saving while
  switching wearables locks an
  independent snapshot of what
  was worn at save time, so
  later changes cannot reach
  back and rewrite the saved
  look by reference.
- **Presence speaks your
  language.** Online, away and
  busy read in the chosen
  language everywhere presence
  appears, from one shared
  table — no surface falls
  back to hardcoded English.
- **Outfit actions say what
  is worn.** The lookbook
  action bar names worn,
  partly worn and not worn
  honestly, offers only
  actions that fit that state,
  and its dropdowns wear the
  active theme like every
  other HUD surface.
- **Defects, not patterns.**
  Hardcoded English success,
  success announced on
  request, a scoped clear
  reverting a just-saved edit,
  a phantom pass-price
  conflict, a wearable
  snapshot shared by
  reference, and unthemed HUD
  dropdowns are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells restore parcel drafts
across switches with real
conflicts only, confirm saves
in the chosen language after
grid confirmation, snapshot
wearables independently,
localize presence from one
table, and name outfit worn
states honestly with themed
dropdowns; re-queue drift.
Status at D850: Android burst
landed on its line, iOS/Linux
mirrored, macOS gated, Windows
spec-queued — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.


### C.120 Parcel mirror,
wearable lock, worn state
(D852)

Source: mirror cycle 697 —
parcel edit draft #1558
mirrored iOS b97db7e6 /
Linux 50f94097, wearable
save-switch #1498 macOS
staged gated, lookbook /
outfit #1486 Windows
T1103–T1112 spec, Android
verified-already. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: cross-platform-
design — preserve state
coverage and the product job
while translating each
surface into the host idiom,
never pixel-cloning; its
framework machinery set
aside).

- **Same draft, every
shell.** The parcel-edit
draft restores the same
named draft after a switch
on each shell, the conflict
banner names the real change
underneath, and no shell
invents its own wording for
slot, item or empty values.

- **Gated means gated.**
Where the wearable save-
switch is still gated, the
surface says so instead of
half-applying; the save
locks only when the whole
snapshot can lock, and
success waits for the base
outfit to confirm.

- **Partly worn says so.** A
lookbook outfit with some
pieces on and some missing
reads partly worn with the
missing pieces named; shared
outfit actions fit the state
actually present.

- **Parity states are
named.** Verified-already,
spec-queued and gated are
recorded states, not skips —
parity is the same contract
in each shell's own idiom,
not identical pixels.

- **Defects, not patterns.**
A scoped clear reverting a
just-saved edit, hardcoded
slot, item or nil labels
with English fallbacks,
partly worn shown as worn,
and success before the base
confirms are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells restore the
parcel draft identically
with real conflicts only,
keep gated wearable saves
unapplied until the gate
lifts, name partly-worn
outfits with missing pieces,
and record verified / spec /
gated parity per shell; re-
queue drift. Status at D852:
iOS/Linux mirrored, macOS
gated, Windows spec-queued,
Android verified-already —
adoption is **unverified in-
app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.121 Bounded switchers,
honest overflow
(D854)

Source: mirror cycle 698 —
bounded switcher / action-row
overflow #1563 mirrored iOS
a1d2d067 / Linux 7ccc6e08,
macOS staged gated, Windows
T1133–T1142 spec, Android
verified-already with zero
unmigrated sites. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: responsive-row — a
row reflows by wrapping with
true gaps rather than
clipping; its Flutter
machinery set aside).

- **Cap, don't squeeze.** A
bounded switcher shows at
most six entries inline;
everything beyond the cap
lives behind an ALL overflow
menu, and the labels that
remain stay whole.

- **Active is never evicted.**
Pinned entries and the
currently selected entry both
keep their inline seat; an
unpinned unselected entry
yields first, so selection is
never hidden behind the
overflow it created.

- **Wrap, then scroll once.**
Action rows flow-wrap onto a
second line with true gaps
rather than clipping, and the
panel around them owns the
single scroll — no nested
scroll trap inside a
scrolling sheet.

- **More (n), counted and
localized.** The overflow
trigger says how many, in the
reader's language — More (3),
never a bare ellipsis — and
appears only when something
actually overflowed.

- **Defects, not patterns.**
Ellipsized or clipped labels,
the selected entry evicted by
a pinned one, nested scroll
traps, and an overflow
trigger with nothing behind
it are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells cap switchers
at six with ALL overflow,
keep pinned and active
entries inline, wrap action
strips with a single panel
scroll, and localize counted
More (n) triggers that never
appear empty; re-queue drift.
Status at D854: iOS/Linux
mirrored, macOS gated,
Windows spec-queued, Android
verified-already — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.


### C.122 Pane titles,
pinned lookbooks
(D856)

Source: mirror cycle 699 —
modal sheet pane-title
contract (Android 72a653c3)
mirrored iOS 832bb21f, macOS
staged gated, Windows
T1153–T1162 spec; Linux
lookbook policy 8303cee3
landed. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
modal-accessibility —
role=dialog, aria-modal,
aria-labelledby to the title,
focus trapped inside, Escape
closes and returns focus to
the trigger).

- **Title equals header.** A
modal sheet's pane title is
the same localized string as
its visible header, wired
with aria-labelledby; when a
subpage replaces the header,
the pane title follows it.

- **Announced once.** Opening
announces the title once; a
subpage change re-announces
the new title once, never on
every render. Tab cycles
inside, Escape closes, focus
returns to the opener.

- **Blank never goes silent.**
A title resolving blank keeps
a named fallback with dialog
semantics attached; an empty
string never quietly drops
the accessible name.

- **Pinned and offline say
so.** A pinned lookbook entry
keeps its seat and says
pinned; offline entries
render from the local copy
with the offline state named;
a zero-UUID row is rejected,
not shown as a real outfit.

- **Defects, not patterns.** A
static subpage pane title, a
blank title silently dropping
semantics, repeated
announcements, focus lost on
close, and zero-UUID lookbook
rows are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells keep pane
title equal to the localized
header on every subpage,
announce once, keep a named
fallback for blank titles,
trap focus with Escape
returning it to the opener,
and name pinned/offline
lookbook states while
rejecting zero-UUID rows;
re-queue drift. Status at
D856: iOS/Linux mirrored,
macOS gated, Windows
spec-queued — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.123 Commerce hold,
reconnect memory
(D858)

Source: mirror cycle 700 —
commerce confirmation shell
(#1474) mirrored iOS
73af03a0, macOS staged;
reconnect transient
preservation (#1546) Linux
4872b370, Windows
T1183–T1192 spec. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill:
forgiveness-confirmation-
and-prevention — friction
matched to stakes, a summary
before an irreversible
commit, structural prevention
over another dialog).

- **Ledger before commit.** A
commerce confirmation names
the item in the user's
language and itemizes Amount,
Current balance, and
Projected balance before
Confirm — never a bare
yes/no for an irreversible
spend.

- **Locked while submitting.**
Once Confirm is pressed the
sheet cannot be dismissed —
Escape, backdrop, close and
Back do nothing until the
result lands, so a payment
is never left half-known.

- **Reconnect keeps your
place.** Transient state —
drafts, scroll, open panels —
survives an automatic
reconnect to the same grid
and account, restored as it
was, not reset cold.

- **Identity-bound.** A
different account or grid, or
an unknown one, never
inherits the previous
session's transient state;
preservation on an unknown
identity is forbidden.

- **Defects, not patterns.** A
dismissible mid-submit
confirmation, an unlocalized
commerce title, a missing
ledger, and preserving state
across an unknown identity
are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells itemize the
ledger with localized titles,
lock dismissal while
submitting, preserve
transient state only across
same-identity auto-reconnect,
and start clean otherwise;
re-queue drift. Status at
D858: iOS/Linux mirrored,
macOS staged, Windows
spec-queued — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.124 Drag payload,
stylus reticle
(D860)

Source: mirror cycle 701 —
cockpit drag-drop/stylus
contract (#1252) specced
Android/Windows
(T1213–T1222). The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill:
implementing-drag-drop —
valid-target highlighting,
keyboard alternative to every
drag, announced steps; its
library machinery set aside).

- **Payload describes,
router decides.** A drag
carries a typed payload —
kind, name, source — but
never authority: on drop the
router re-derives what is
allowed from the live object
and destination, labels in
the user's language. A stale
or forged payload cannot
grant itself a move.

- **Hover previews the
landing.** While dragging, a
preview overlay names the
target under the pointer and
marks it valid or refused
with a reason; invalid
targets never look droppable,
and leaving clears the
preview without changing
anything.

- **Reticle with semantics.**
Pen hover gets its own
reticle, distinct from touch
and mouse, with a spoken name
for the surface beneath it;
pressure and tilt never
trigger a drop — only an
explicit release commits.

- **Keyboard path always.**
Grab, move, and drop work
without a pointer: Enter
lifts, arrows choose, Enter
drops, Escape puts it back,
each step announced. Drag is
never the only route.

- **Defects, not patterns.**
Hardcoded router labels, a
landmark bypassing the trash
check, a negative asset type
or blank name accepted, and
a reticle with no semantics
are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells re-derive the
move on drop with localized
router labels, preview valid
and refused targets on hover,
give the stylus reticle a
spoken surface name, and keep
a full keyboard path;
re-queue drift. Status at
D860: Android/Windows
spec-queued — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.125 English ratchet,
zero means zero
(D862)

Source: mirror cycle 702 —
localization zero-ratchet
contract (#1554) specced
Android/mac staged; the
drag-drop/stylus half of
c702 already landed as
D860. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
localization-design — never
size containers to English,
pseudo-localization proves
expansion room, truncation
last resort with full text
reachable).

- **Zero on every surface.**
The hardcoded-English count
sits at zero across every
user-facing surface, not a
named subset, and holds
there: new words join the
catalog before they ship.

- **Helper defaults count.**
An English string in a
helper default, a fallback
title, or a code-chosen
branch counts the same as
one on screen; the scanner
reads those places too.

- **Allowlist earns its
place.** Every allowlisted
string carries a checkable
reason — a proper name, a
grid-supplied title shown
as supplied, never passed
off as translated — and
growth is re-read, never
waved through in bulk.

- **Room for longer words.**
Containers are not sized
to English: labels wrap or
grow, pseudo-localized text
proves the room before
translations exist, and
truncation keeps the full
words reachable.

- **Defects, not patterns.**
English helper defaults
evading the scanner, a
ratchet covering only named
surfaces, supplied titles
passed off as translated,
and an allowlist grown
without review are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells hold the
count at zero on every
surface, scanner included
helper defaults, allowlist
growth reviewed entry by
entry; re-queue drift.
Status at D862:
Android/mac spec-queued —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.126 Thread switcher,
six at most
(D864)

Source: mirror cycle 703 —
IM thread switcher strip
(Apple bd9ba42a G-698-1,
Android/Windows T1283-T1292
spec, mac staged gated) and
the drag-drop host/policy
(iOS c7091990, Linux
6008f58d). The readout sits
in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: overflow-repair —
least-invasive fix first,
overflow handled explicitly,
truncation last resort with
the full text reachable;
its LaTeX machinery set
aside).

- **Bounded strip.** The IM
switcher shows at most six
threads inline; the rest
wait behind overflow, not
off-screen, and the strip
never eats the thread it
serves.

- **Selected says so.**
Selected is derived from
the thread actually open,
shown and announced inline,
never hardcoded false; a
theme may restyle the strip
but never remove the
navigation.

- **Localized overflow.**
Past the cap, an overflow
label in the user's
language counts what is
hidden and opens the full
list; names truncate only
as a last resort with the
full name reachable.

- **A drop earns its verb.**
A dragged payload names
its kind only; the host
re-checks target and
permission before any verb
is offered, and a refused
drop says why.

- **Defects, not patterns.**
A strip hidden while a
thread is open, selected
hardcoded false, a theme
removing navigation, and
silent no-op drag defaults
are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells cap the
strip at six with selected
inline and localized
overflow, and gate drag
verbs host-side with a
spoken refusal; re-queue
drift. Status at D864:
Apple landed, Android/
Windows specced, mac staged
gated — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.127 State you can
hear (D866)

Source: mirror cycle 704 —
toggle/selection semantics
(Android c72c68c5, Linux
86403b75, Windows
T1303-T1312 spec), the
per-conversation announcer
host (G-695-1, Android spec,
IM absent), and confirm-share
(iOS 4768984d, mac staged
gated). The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: aria — roles
carry states, selected and
checked are properties not
paint, live regions announce
politely and atomically).

- **Semantics mirror sight.**
Every toggle and selection
carries its visible state in
semantics — switch checked,
tab selected, chip pressed —
derived from the same value
that paints it. Colour is
never the only witness.

- **One announcer per
conversation.** The announcer
is created with its
conversation and retired with
it, polite and atomic; no
global group voice leaks one
thread's news into another.

- **Sharing asks first.**
Confirm-share names the item
and the recipient before
anything moves; the payload
describes the share but never
authorizes it, and cancelling
leaves nothing sent.

- **Optional identity speaks.**
When an optional identity is
absent, the surface says so
and names the fallback in
use — never a silent send as
someone, or no one.

- **Defects, not patterns.**
Visual-only state, a global
group announcer,
payload-as-authority, and
silent optional-identity loss
are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells expose toggle
and selection state in
semantics, scope announcers
per conversation, confirm
shares by item and recipient,
and name any identity
fallback; re-queue drift.
Status at D866: Android and
Linux landed, Windows specced,
mac staged gated — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.128 The gate
checks live (D868)

Source: mirror cycle 705 —
the G-702-1 RLVa live gate
into chat/world drop hosts
(Apple 2ffeeeb0 origin),
mirrored iOS 24e656b0 /
Linux 8349fa86, mac staged
gated, Android confirm
re-check + Windows
T1323-T1332 specs. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: forgiveness through
confirmation and prevention
— structural prevention
first; where an action is
blocked, the surface explains
itself inline rather than
failing silently).

- **Restrictions are read
live.** The gate projects the
restrictions in force at the
moment of the act into every
drop host, chat and world
alike. A cached or empty
list is never read as
permission.

- **Confirm re-checks.**
Confirming re-checks the
gate at that moment; a
restriction that arrived
while the dialog sat open
stops the action and the
dialog names it. No silent
confirm block.

- **Disabled is a named
state.** With the RLVa store
disabled the gate allows
everything and says so —
distinct from an empty
restriction list — and
re-enabling re-projects at
once.

- **Each host asks for its
own verb.** Chat drop and
world drop ask separately;
no verdict leaks across
hosts, and whether the
target can be modified is
asked, never guessed.

- **Defects, not patterns.**
A silent confirm block,
cached or empty restrictions
read as allow, cross-gate
leakage, and a guessed
targetCanModify are defects.

App follow-up recorded for
the mirror loop: verify
shipped shells project live
restrictions into both drop
hosts, re-check at confirm
with a named reason, treat a
disabled store as named
allow-all, and never guess
targetCanModify; re-queue
drift. Status at D868: iOS
and Linux landed, mac staged
gated, Android and Windows
specced — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.129 An announcement knows its thread (D870)

Source: mirror cycle 706 — Android RLVa confirm re-check + IM
announcer landed db400e9c, mirrored as iOS 0fe9bcfd blocked-reason
feedback and Linux 4246728a open-thread announcer policy, mac
announcer staged gated, Windows T1353-T1362 world-drop verb spec;
Android Pencil hover verified already at/above Apple a0d7bff4.
The readout sits in Settings in both renderers, five states,
cyclable for review. Verification lens applied (skill:
live-region-controller — a region that exists before it changes,
polite for routine news, assertive reserved for genuine urgency,
announcements short and never focus-stealing).

- **Bound to its thread.** The open-thread announcer carries that
  conversation's identity: a message speaks for its own thread
  only, and with no identity bound it says nothing rather than
  borrowing a global voice.

- **Routine news waits its turn.** The live region exists before
  anything changes, speaks politely and briefly, and coalesces a
  burst into one short update. Routine IM never interrupts, steals
  focus, or vanishes before it can be read.

- **A blocked share answers in place.** When a share confirm is
  stopped, the reason appears inline where the action was
  attempted and stays put — no silent return, no disappearing
  toast, and the dialog keeps the person's place.

- **The reticle is seen, not announced.** Hover shows its reticle
  only past a small movement threshold, and the overlay stays out
  of semantics — a pointing aid is never read aloud as content,
  and assistive gating decides who hears about it.

- **Defects, not patterns.** A nil-identity announcer, a silent
  confirm block, assertive routine messages, focus stolen by an
  update, and a hover reticle exposed to semantics are defects.

App follow-up recorded for the mirror loop: verify shipped shells
bind each announcer to its thread identity (nil identity stays
silent), keep routine announcements polite/coalesced/focus-safe,
answer blocked confirms inline with the reason, and keep hover
overlays out of semantics; re-queue drift. Status at D870: iOS and
Linux landed, mac staged gated, Android verified-already and
Windows specced — adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.130 The strip stays in the thread (D872)

Source: mirror cycle 707 — Android in-thread IM/conference switcher
strip landed b7d4350c (closing c703), mirrored as Linux d22657f6,
mac staged gated, Windows T1383-T1392 spec, iOS already had the
strip and landed Pencil double-tap 57a2b7db; commerce Escape host
Apple 0eed4124. The readout sits in Settings in both renderers,
five states, cyclable for review. Verification lens applied
(skill: hig-components-controls — current state must read at a
glance, the active segment highlighted, standard controls over
custom ones that break assistive features).

- **Chips never hide the way out.** Inside an open conversation
  the switcher strip stays visible whatever look is applied —
  styling the chips must not remove in-thread navigation.
  Conferences come first, then one-to-one threads, and the
  selected chip is always the open thread, highlighted so the
  current state is plain.

- **One thread needs no strip.** A single open conversation hides
  the strip rather than showing a lone chip. A blank title still
  gets a readable fallback label, and a thread's kind comes from
  its typed identity, never aliased from a bare UUID.

- **Escape answers in the open.** In commerce confirms, Escape
  is answered before anything closes: a blocked dismissal shows
  its reason first. The biometric window cannot be dismissed
  while its auth callback is transmitting, and the Escape control
  is a real focusable button, never a hidden 0×0 target.

- **Double-tap does what was chosen.** Pencil double-tap follows
  the stored preference — switch tool, switch to eraser, or do
  nothing — and the setting names the current choice plainly.

- **Defects, not patterns.** Chips styling that hides in-thread
  navigation, a lone chip for one thread, a blank-title label,
  kind aliased from a bare UUID, Escape swallowed before blocked
  feedback, a biometric window dismissible mid-transmission, and
  a hidden 0×0 Escape button are defects.

App follow-up recorded for the mirror loop: verify shipped shells
keep the strip visible in-thread with conferences first and
selected = open, hide it for a lone thread with fallback labels
and typed kind, answer commerce Escape with blocked feedback
before closing (biometric window held mid-transmission, no hidden
Escape target), and honour the Pencil double-tap preference;
re-queue drift. Status at D872: Android and Linux landed, iOS
already had the strip, mac staged gated, Windows specced —
adoption is **unverified in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.131 The gate holds while it checks (D874)

Source: mirror cycle 708 — Android conference announcer 9f106df2 and
biometric dismissal gate 10b9dccd as origin, mirrored as Linux
163c4dce and iOS 32f10124, mac staged gated, Windows T1413-T1422
spec. The readout sits in Settings in both renderers, five states,
cyclable for review. Verification lens applied (skill:
authentication — biometric prompts via LAContext-class system UI,
credential state checked rather than assumed).

- **The conference speaks for itself.** Conference updates announce
  under the conference's own identity, politely, briefly and
  coalesced; a conference with no identity stays silent instead of
  borrowing a global voice.

- **Dismissal follows the check, not the tap.** While biometric
  authentication is running the prompt cannot be dismissed —
  canDismiss is exactly not-authenticating — so no stray tap or
  Escape cancels a check mid-flight.

- **Stale answers never land.** Each attempt carries a generation;
  a late callback from a superseded attempt is dropped, never
  applied to the current prompt.

- **Escape is answered.** Escape routes to the gate first: blocked
  while authenticating, with the reason shown in place; clean
  dismissal once idle.

- **Defects, not patterns.** A borrowed announcer identity,
  assertive routine updates, a prompt dismissible mid-check, a
  stale callback applied to a newer attempt, and Escape swallowed
  without its blocked reason are defects.

App follow-up recorded for the mirror loop: verify shipped shells
announce conferences under their own identity politely, hold the
biometric prompt while authenticating (canDismiss =
not-authenticating), drop stale-generation callbacks, and answer
Escape with its blocked reason before any dismissal; re-queue
drift. Status at D874: Android origin, iOS and Linux landed, mac
staged gated, Windows specced — adoption is **unverified in-app**,
and the live HUD/AO session remains queued for Joe's PC/Android
run.

### C.132 Heard once, said in words (D876)

Source: mirror cycle 709 — Android hover-label semantics 1d748ee8
(clearAndSetSemantics on the hover chip) and Apple region-health
badge 09a704a1 as origins; iOS 81e809e6 and Linux 91fa8228 landed
the biometric dismissal-gate host (default off, settings toggle
owed), mac staged gated, Windows T1433-T1442 spec (health badge +
pen hover). The readout sits in Settings in both renderers, five
states, cyclable for review. Verification lens applied (skill:
screen-reader — reading order matching visual order, announcements
handled deliberately, decorative pieces kept out of the spoken
stream).

- **The hover name is heard once.** The chip shows the object's
  name where the eye lands and its semantics are one clear label;
  a screen reader hears that name once, in place. The reticle is
  decorative — seen, never announced.

- **Health is said in words.** The region-health badge carries
  its state as text beside its colour, so glance and screen
  reader agree; colour supports the words and never carries the
  meaning alone.

- **The gate host waits to be chosen.** The dismissal gate ships
  hosted but off by default; its settings toggle is named for
  what it holds — the prompt while a check runs — and enabling
  it is the person's choice.

- **Order agrees.** Hover name, health badge and gate toggle read
  in the order they appear: what you point at, how the region is
  doing, then the control that changes it.

- **Defects, not patterns.** A hover name announced twice or in
  fragments, a decorative reticle read aloud, health carried by
  colour alone, a gate host on without its toggle, and reading
  order jumping against the eye are defects.

App follow-up recorded for the mirror loop: verify shipped shells
announce the hover name exactly once with the reticle hidden from
assistive tech, show region health in text as well as colour,
ship the gate host off with a named settings toggle, and keep
reading order matching visual order; re-queue drift. Status at
D876: Android and Apple origins, iOS and Linux gate host landed,
mac staged gated, Windows specced — adoption is **unverified
in-app**, and the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.133 One honest exit (D878)

Source: mirror cycle 710 — Android kicked-disconnect banner
9235d34d as origin (Acknowledge-only: no Reconnect, no dismiss, no
View Chat) with the Apple biometric save seam verified already
clamping on get and set; iOS 17e5b573 and Linux 8cba394b landed the
banner, mac staged hover/health settings gated, Windows
T1463-T1472 spec (banner + clamp-on-write). The readout sits in
Settings in both renderers, five states, cyclable for review.
Verification lens applied (skill: modal-accessibility — focus lands
inside the interrupting surface, Escape is deliberate, focus
returns to where the person goes next).

- **Kicked, said plainly.** The banner names the kick in plain
  words in the disconnected state — not a generic connection
  error, and not buried in chat history.

- **One button: Acknowledge.** Focus lands on Acknowledge when
  the banner appears. Escape means that same explicit
  acknowledgement, never a silent dismissal, and focus returns
  to the login or grid picker afterwards.

- **No false exits.** No Reconnect into a kick, no dismiss cross
  hiding it unread, no View Chat back into a dead session — the
  design does not pretend those exits exist.

- **Threshold clamped both ways.** The biometric save threshold
  is clamped when read and when written, so an out-of-range
  value is never stored, shown or acted on.

- **Defects, not patterns.** A Reconnect, dismiss or View Chat
  action on a kicked banner, focus left behind the banner,
  Escape hiding it without acknowledgement, and a biometric
  threshold stored or shown outside its clamped range are
  defects.

App follow-up recorded for the mirror loop: verify shipped shells
show the kicked banner Acknowledge-only with focus on that button,
Escape as explicit acknowledgement with focus returning to
login/grid picker, no Reconnect/dismiss/View Chat, and the
biometric threshold clamped on read and write; re-queue drift.
Status at D878: Android origin, iOS and Linux landed, mac staged
gated, Windows specced — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android run.

### C.134 Known, fresh, heard once (D880)

Source: mirror cycle 711 — Android b8da91cc sorted the c710
acknowledge string into alphabetical catalog order in base plus
ten locale catalogs (content unchanged, no new user-facing
contract), and the queued destination health badge was audited
against the c709/c710 contract: Linux 28d92eec landed
DestinationHealthBadgePolicy, iOS 48285d42 landed its inline
transcript host, mac staged the kicked banner gated, Windows
T1493-T1502 spec. The readout sits in Settings in both
renderers, five states, cyclable for review. Verification lens
applied (skill: live-region-controller — routine status is
polite and short, announced once, never focus-stealing).

- **Badge only when known.** A destination row shows Online or
  Offline as a dot beside the word, never colour alone.
  Unknown renders nothing, and Full is never claimed from held
  map data that never held capacity.

- **Stale means unknown.** No fetch timestamp, or data older
  than 120 seconds, reads Unknown and the badge disappears
  rather than guessing; exactly 120 seconds is still fresh,
  and checking fires no new network probe. Water, nonexistent
  and blank-name blocks never fabricate Online.

- **Heard exactly once.** The badge is one merged spoken
  label; the dot is decorative and the word carries the
  meaning, so a screen reader hears the state a single time,
  not the row label and then the child text again.

- **Catalog in order, every locale.** A new string key lands
  in alphabetical catalog order in every locale in the same
  commit, content unchanged by any later sort move; the
  preflight check fails a misplaced key before release.

- **Defects, not patterns.** Online fabricated from water, a
  blank name or stale data, a Full claim without capacity,
  colour carrying the state alone, the label announced twice,
  and a string key out of catalog order in any locale are
  defects.

App follow-up recorded for the mirror loop: verify shipped
shells badge destinations only from known, fresh (<=120 s) held
data with dot-plus-word, Unknown rendering nothing, Full never
claimed, the label announced exactly once, and new string keys
landing in catalog order in every locale; re-queue drift.
Status at D880: Linux landed, Android badge audited with the
TalkBack exactly-once fix still owed at landing, mac staged
gated, Windows specced — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android run.

### C.135 Same pack, same measure (D882)

Source: mirror cycle 712 — Android 0b99ce42 landed the
destination health badge plus LayoutPack spacing/alias parity,
iOS c4f5c936 landed the tri-state verdict with handle-plus-grid
keying and freshness reset, Linux 6feee945 landed
BiometricPreferencePolicy, mac staged gated, Windows
T1533-T1542 spec. The readout sits in Settings in both
renderers, five states, cyclable for review. Verification lens
applied (skill: designing-layouts — spacing is a token system
applied systematically, not per-screen improvisation).

- **Same pack, same spacing.** The pad and gap tokens a pack
  name carries in this repo are the ones every shell renders;
  choosing a pack never quietly re-spaces one platform.

- **Old names land on the canonical pack.** A retired pack
  name resolves to its canonical successor instead of forking
  a second geometry; saved choices keep working and the picker
  shows the canonical name the alias landed on.

- **Health verdict, keyed and reset.** The destination verdict
  is tri-state, keyed by handle plus grid and never by name
  alone; freshness resets on re-fetch or grid change, and the
  boundary counts are proven rather than approximated.

- **Biometric is a stored choice.** Biometric unlock follows
  the saved preference, never enables itself, declining it
  leaves the other unlock path standing, and turning it off
  takes effect without a restart.

- **Defects, not patterns.** A pack spacing differently per
  shell, an alias forking its own geometry, a verdict keyed by
  name alone or surviving a grid change, and biometric enabling
  itself against the saved preference are defects.

App follow-up recorded for the mirror loop: verify shipped
shells render each pack at the repo spacing tokens, resolve
retired pack names to the canonical pack, key the health
verdict by handle plus grid with freshness reset, and honour
the stored biometric preference; re-queue drift.
Status at D882: Android and iOS and Linux landed, mac staged
gated, Windows specced — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's PC/Android run.

### C.136 Heard once, where it sits (D884)

Source: mirror cycle 713 — Android 36038b74 landed the health
badge with clearAndSetSemantics (one accessibility node,
localized Online/Offline once, UNKNOWN renders nothing), iOS
3fd145ad folded the proven verdict into the history row's
VoiceOver label exactly once where it had been zero, Linux
5556ade4 landed BadgeA11yExactlyOncePolicy, mac staged gated,
Windows T1563-T1572 spec (single UIA element, descendants Raw).
The readout sits in Settings in both renderers, five states,
cyclable for review. Verification lens applied (skill:
screen-reader — reading order matches visual order, announcements
handled deliberately).

- **One node, one word.** Dot and word merge into a single
  accessibility node; the localized Online or Offline is spoken
  exactly once and the pieces inside are not separate stops.

- **Folded into the row.** Where the badge lives inside a
  history row, the verdict folds into that row's spoken label
  exactly once — not a second stop, never dropped altogether.

- **Unknown stays silent.** An unknown verdict renders no
  badge and no node: no placeholder word, no empty stop.

- **Heard where it sits.** Reading order matches the eye, the
  coloured dot is decorative only, and no live-region echo
  repeats the verdict after the row.

- **Defects, not patterns.** The word announced twice, the dot
  as its own stop, a proven verdict missing from its row's
  label, an unknown state announcing a placeholder, and an echo
  after the row are defects.

App follow-up recorded for the mirror loop: verify shipped
shells speak the badge as one node exactly once (folded into
the row label where it lives in a row), keep UNKNOWN silent,
and keep reading order where the badge sits; re-queue drift.
Status at D884: Android and iOS and Linux landed, mac staged
gated, Windows specced — adoption is **unverified in-app**
(TalkBack/VoiceOver device checks still owed), and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.137 A gate, not a tour (D886)

Source: mirror cycle 714 — the Apple burst carried the
onboarding gate as origin, Android specced its replica
(gate replica 18/18, landing still owed there), mac staged
MacOnboardingGate714 gated (36 checks, replica 21/21), and
Windows queued the burst remainder as intake. The readout
sits in Settings in both renderers, five states, cyclable
for review. Verification lens applied (skill:
onboarding-design — get to value fast, orient rather than
educate, defer collection, re-orient returning users).
The same cycle's object-mute actions and landmark-favorites
unbound-mutation rule are not in this readout; they stay
queued as their own intake items.

- **Gate, not a tour.** First run asks only what the first
  session needs before the world can open, progress is
  shown, and every optional step is skippable.

- **Orient, then value.** Name where the resident is and
  the one next action into the world; teach each feature
  in context when it first matters, not up front.

- **Defer the rest.** Profile, preferences and polish wait
  until after first value; sensible defaults carry the
  rest so setup never front-loads friction.

- **Returning, re-oriented.** A resident back after a gap,
  or one who skipped first run, gets brief re-orientation
  in place — never the full gate replayed.

- **Defects, not patterns.** A tour before context, data
  collected before value, an unskippable optional step, a
  replayed gate, and an empty first screen with no first
  action are defects.

App follow-up recorded for the mirror loop: verify shipped
shells gate first run to the essentials with progress and
skippable optionals, defer the rest past first value, and
re-orient returning residents without replaying the gate;
re-queue drift.
Status at D886: Apple origin, Android specced, mac staged
gated, Windows remainder queued — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.138 Selected is not effective (D888)

Source: mirror cycle 715 — centralized active-grid/cache
switching (Android #1572 origin, Linux a21d597e landed,
Windows T1613-T1622 specced, mac staged gated) plus Filament
fog default-on (iOS 5bf65462). The readout sits in Settings
in both renderers, five states, cyclable for review.
Verification lens applied (skill: cache-design — namespace
key design and explicit invalidation over shared stores;
its Redis/TTL machinery set aside, the cache here is
per-grid identity, not expiry).

- **Selected is not effective.** Picking a grid only selects
  it; the effective grid changes through one coordinator,
  and the UI names both until they match.

- **Switch waits for disconnect.** While connected, a switch
  is held as pending and applied on disconnect; the live
  session and its cache are never swapped underneath the
  resident.

- **Cache switch is awaited.** Each grid keeps its own cache
  namespace keyed by grid identity; switching awaits the old
  closing and the new opening, and entering the world cannot
  bypass that order.

- **Fog on by default, opt-out sticks.** Distance fog ships
  on; turning it off is a stored opt-out surviving relaunch,
  and any summary states the live setting.

- **Defects, not patterns.** A fire-and-forget cache switch,
  entering the world around the coordinator, a fog summary
  disagreeing with the setting, fog applied twice, and a
  selected grid shown as effective are defects.

App follow-up recorded for the mirror loop: verify shipped
shells name selected vs effective grid, defer switches while
connected, await the per-grid cache namespace, and keep fog
default-on with a persistent opt-out and a truthful summary;
re-queue drift.
Status at D888: Android origin, Linux and iOS landed,
Windows specced, mac staged gated — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.139 Sealed reason, local words (D890)

Source: mirror cycle 716 — sealed core reasons with shell-side
localization (Android #1579), post-process dirty-key with
deferred ULTRA (Android #1581, Linux 11f12c31 landed, iOS
staged), biometric unlock feedback (Apple #288, mac staged
gated). The readout sits in Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill: error-messages — clear,
actionable, one message not a cascade, machine-readable code
kept apart from the human words; its compiler-diagnostic
machinery set aside).

- **Reason sealed, words local.** The core emits a sealed
  reason code; the shell renders it in the resident's language
  with the next action. Raw English detail is diagnostic
  context, never the primary message.

- **Grading rebuilds only when dirty.** The post-process chain
  keys on its real inputs; an unchanged key reuses the chain,
  a changed value rebuilds once. -0.0 and NaN are normalised
  before keying.

- **ULTRA waits visibly.** The heaviest tier may defer until
  the scene can carry it; chosen, pending and live are named
  states, never a silent drop or silent apply.

- **Biometric names its outcome.** Recognised, not recognised,
  unavailable and cancelled are spoken in place with the
  fallback offered at once.

- **Defects, not patterns.** Raw-English detail as the primary
  message, an empty legacy value misclassified as a real
  choice, -0.0/NaN grading keys, a deferred tier with no
  pending state, and silent biometric failure are defects.

App follow-up recorded for the mirror loop: verify shipped
shells render sealed reasons locally with raw detail demoted,
normalise grading keys and show ULTRA pending, and speak
biometric outcomes with an immediate fallback; re-queue drift.
Status at D890: Android and Linux landed, iOS and mac staged
gated — adoption is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's PC/Android run.

### C.140 Isolated names, layered sound, private destinations (D892)

Source: mirror cycle 717 — BiDi isolation (Android #1582, iOS
staged), Sound Explorer disclosure semantics (Android #1587,
Windows T1673-T1682 spec), login favourites/recents/starters
(Apple #290, mac staged gated). Sealed reasons from the same
cycle already landed as C.139/D890 and are not repeated. The
readout sits in Settings in both renderers, five states,
cyclable for review.
Verification lens applied (skill: progressive-disclosure —
primary layer first, one explicit affordance for the deeper
layer, disclosure state remembered; its marketing/FAQ examples
set aside).

- **Names keep their direction.** A name in another script is
  isolated where it is shown so surrounding punctuation and
  numbers stay put. Isolation is presentation only: the stored
  name, search key and spoken form are never rewritten with
  control marks, and an already-isolated name is never
  re-wrapped.

- **Sound Explorer opens in layers.** What is playing now is
  the primary layer; sources, ranges and per-sound controls
  sit behind one explicit disclosure whose expanded/collapsed
  state is spoken and remembered, with state text that does
  not change meaning by locale. Merged accessibility
  descendants must not swallow a nested action.

- **Favourites, recents, starters stay separate.** Pinned
  places, places actually visited, and starter suggestions
  are three honest lists; a recent is never promoted by
  itself and clearing recents leaves pins untouched.

- **Destination history is private and clearable.** Recents
  are not shared, synced as favourites, or used to rank
  starters without saying so; one clear removes them
  everywhere they are shown.

- **Defects, not patterns.** FSI re-wrap asymmetry, merged
  descendants swallowing nested actions, locale-dependent
  state text, silently promoted recents, and history with no
  clear are defects.

App follow-up recorded for the mirror loop: verify shipped
shells isolate names presentation-only, speak and remember
Sound Explorer disclosure state without swallowing nested
actions, and keep login favourites/recents/starters separate
with a working clear; re-queue drift.
Status at D892: Android origin, iOS staged, Windows specced,
mac staged gated — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's PC/Android run.

### C.141 Spoken values stay finite and honest (D894)

Source: mirror cycle 718 — non-finite accessible formatters
(Apple 9296a0a8 origin, Linux AccessibleValueFormatterPolicy
landed, iOS formatLinden Int.min fix landed, Android NaN
roundToInt spec, Windows SaturatingRoundedInt32 spec; mac
URI-router stage from the same cycle is not part of this
readout). The readout sits in Settings in both renderers,
five states, cyclable for review.
Verification lens applied (skill: screen-reader — reading
order matches visual order, announcements managed, accessible
content; its NVDA/VoiceOver tooling set aside, no such
runtime in this sandbox).

- **Values are spoken as measured.** A distance, balance or
  percentage is announced from the real value, formatted in
  the resident's locale, in the order it is shown. The
  spoken form is never a rounded stand-in for a different
  number.

- **No value is spoken as a number.** A non-finite reading
  (NaN or infinity) never reaches the announcement as a
  spoken NaN and never crashes the formatter; it is named
  unknown where it sits and the rest of the readout carries
  on.

- **Too large saturates, never wraps.** A value beyond its
  spoken form stops at the limit instead of wrapping to a
  small or negative number; the minimum balance formats
  cleanly with its sign intact.

- **Decimal places stay in range.** Requested places are
  held between none and nine, so spoken precision matches
  shown precision and no digits are invented.

- **Defects, not patterns.** A formatter throwing on NaN,
  infinity spoken as a number, a huge value wrapping small,
  a sign flip at the limit, and announced precision beyond
  the display are defects.

App follow-up recorded for the mirror loop: verify shipped
shells announce finite values as measured, name non-finite
readings unknown without crashing, saturate rather than wrap,
and clamp spoken decimal places to the shown precision;
re-queue drift.
Status at D894: Apple/iOS/Linux landed, Android/Windows
specced, mac staged gated on other work — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.142 Body-shape loads bounded, close guarded (D896)

Source: mirror cycle 719 — bounded BodyShape loaders + live
close guard (Android ffd685ee origin, iOS closeDecision /
bounded sync indicator landed, Linux
BoundedLoaderCloseGuardPolicy landed, mac staged gated,
Windows checked-arithmetic / close-guard spec, Android
reminder Long-wrap saturation spec). The readout sits in
Settings in both renderers, five states, cyclable for review.
Verification lens applied (skill: modal-accessibility —
dialog role, focus held in the question, Escape on the same
path as close, focus returned on staying; its browser-tooling
machinery set aside for the repo harness).

- **Loads are bounded, arithmetic checked.** A body-shape
  file is read only up to a declared bound; counts and
  offsets use checked arithmetic, and past the bound the
  load stops and says so instead of wrapping.

- **Sync state is shown, not guessed.** A bounded indicator
  names syncing while shape work runs and clears when it
  settles; it never outlives the result.

- **Closing over live work asks first.** The close decision
  is one guarded path: button and Escape ask alike, focus
  stays in the question, and staying returns focus to where
  the resident was.

- **Reminder times saturate.** A time beyond its form stops
  at the limit rather than wrapping into the past, and its
  coordinates are carried as given.

- **Defects, not patterns.** An unbounded loader, unchecked
  arithmetic, a sync indicator outliving its work, an
  unasked discard on close or Escape, and a wrapping
  reminder are defects.

App follow-up recorded for the mirror loop: verify shipped
shells bound body-shape loads with checked arithmetic, show
and clear the sync indicator with the work, guard close and
Escape alike with focus return, and saturate reminder times
without moving their coordinates; re-queue drift.
Status at D896: Android origin, iOS/Linux landed, mac staged
gated, Windows/Android specced — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.143 Locale order, theme polarity, guide feed (D898)

Source: mirror cycle 720 — locale collation/formatters
(Android origin audit, Linux LocaleCollationSortPolicy
landed), theme polarity + contrast audit widened 18 to 27
pairs (iOS landed 5a875a44), DestinationGuide feed
(Windows spec T1743-T1752, mac staged gated). The readout
sits in Settings in both renderers, five states, cyclable
for review. Verification lens applied (skill:
axiom-localization — locale-aware sorting and formatting,
never hardcoded patterns, plural/RTL awareness; its Xcode
String Catalog machinery set aside for the repo harness).

- **Sorting follows the locale.** Names and places sort by
  the chosen locale's collation, not raw code points;
  accented letters land where that language expects them
  and ties stay stable.

- **Numbers and dates speak locale.** Decimals, grouping,
  dates and currency use locale formatters with bounded
  precision — no hardcoded pattern, no invented precision.

- **Polarity is audited pair by pair.** Light and dark
  polarity are checked across the full contrast-pair set;
  every pair clears its floor in the polarity it renders
  in, not only in the other mode.

- **The guide feed stays honest.** Destination guide
  entries name their source; a stale or empty feed says so
  in place rather than presenting old entries as current.

- **Defects, not patterns.** Code-point sorting, a
  bypassable guardrail pattern, unbounded decimal
  formatting, a polarity pair audited only in the other
  mode, and a guide feed hiding staleness are defects.

App follow-up recorded for the mirror loop: verify shipped
shells sort and format by locale with bounded precision,
audit theme polarity across the full pair set in both
modes, and name guide-feed source and staleness; re-queue
drift. Status at D898: Linux/iOS landed, Android origin
audit, Windows specced, mac staged gated — adoption is
**unverified in-app**, and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.144 Cartographic map palette, composite contrast (D900)

Source: mirror cycle 722 (cycle 721 folded into it, no
separate intake) — shared cartographic map palette
(Android e1ec2cc6, water = blend(sky2, info, 0.35),
AA-enforced chrome/badge, synced to iOS aba67c7e). The
readout sits in Settings in both renderers, five states,
cyclable for review. Verification lens applied (skill:
design-system-validator — tokens over hardcoded values,
compliance checked where the token is consumed; its
lint machinery set aside for the repo harness).

- **Water is derived, not authored.** Map water blends
  sky2 toward info at 0.35, so each palette carries its
  own water and no shell invents a separate blue.

- **Chrome inherits the palette.** Map labels, badges
  and overlay chrome take accent and scrim from the
  shared cartographic tokens; a palette change re-tints
  the map with the rest of the interface.

- **Contrast is proven on the composite.** A scrim at
  partial alpha over tiles is not its opaque token:
  labels at 0.78 and minimap at 0.42 collapsed a 6.89:1
  opaque proof to 3.54/1.01:1. Prove the worst-case
  composite, or pin a minimum alpha so the proof holds.

- **Badges clear the same floor.** Badge and chrome
  text meet the body-text AA floor on the surface they
  sit on — tile, scrim and label together.

- **Defects, not patterns.** A per-shell water colour,
  chrome hardcoded outside the palette, AA claimed
  against an opaque scrim while rendering translucent
  over tiles, and a badge exempted from the floor are
  defects.

App follow-up recorded for the mirror loop: verify
shipped shells derive water by the sky2/info blend,
take map chrome from the shared tokens, and prove
contrast on the scrim-over-tile composite (or pin the
minimum alpha); re-queue drift. Status at D900: Android
origin, iOS synced, scrim-composite AA defect open on
the origin — adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's
PC/Android run.

### C.145 HUD stack contrast, RLVa gates, radar bounds (D902)

Source: mirror cycle 723 — Android burst HUD-contrast
origin (6b82d5ec/41e5722e, composited-stack contrast,
pinned alpha, measured clamp; the C.144 map-scrim AA
defect stays open on the origin), Apple s1470 radar
saturation, RLVa canShowHud/canTouchHud gates landed
iOS 787a0768 + Linux 6a3316ae, Windows specced
(T1833-T1842), mac staged. The readout sits in Settings
in both renderers, five states, cyclable for review.
Verification lens applied (skill:
color-contrast-checker — contrast validated against
the standard where it renders; its generic frontend
machinery set aside for the repo harness).

- **Contrast is proven on the stack.** A HUD label
  sits over panel, scrim and the 3D scene at once;
  the proof is against that composited stack, never
  the panel token alone (extends C.144's composite
  rule from map tiles to the live scene).

- **Alpha is pinned, clamp is measured.** Where a
  translucent HUD surface cannot clear the floor at
  every scene brightness, minimum alpha is pinned
  and the clamp is measured on the rendered
  composite, not assumed from the token.

- **Hidden and touch-locked are different gates.**
  RLVa canShowHud and canTouchHud decide separately:
  hidden paints nothing, touch-locked paints but
  takes no input. One gate never implies the other,
  and the HUD host must consume both decisions.

- **Radar values saturate, never wrap.** Distance
  and heading conversions saturate at their bounds;
  a non-finite reading reads unknown — never North,
  never zero, never a crash (the NaN-to-0 / NaN-to-
  North shapes are defects, not defaults).

- **Defects, not patterns.** Contrast proven opaque
  while rendering translucent, an unpinned alpha,
  hidden conflated with touch-locked, and a NaN
  heading shown as North are defects.

App follow-up recorded for the mirror loop: verify
shipped shells prove HUD contrast on the composited
stack with pinned alpha, consume canShowHud and
canTouchHud separately in the HUD host, and saturate
radar conversions with unknown for non-finite
readings; re-queue drift. Status at D902: Android
origin, iOS/Linux gates landed, Windows specced, mac
staged gated — adoption is **unverified in-app**, and
the live HUD/AO session remains queued for Joe's
PC/Android run.

### C.146 Notecard draft persistence and save guards (D904)

Source: mirror cycle 724 — Android notecard draft
persistence origin (937ba33d, PR #1738: draft survives
process death/rotation, 65,536-byte UTF-8 body limit,
connection-gated save, editor strings in eleven
locales); Windows specced the draft contract in cycle
725 (T1913-T1922) and Linux landed its draft policy in
cycle 726, iOS residue owed. The readout sits in
Settings in both renderers, five states, cyclable for
review. Verification lens applied (skill:
draft-patterns — do/don't by severity, platform
context first; its CLI/report machinery set aside for
the repo harness).

- **The draft outlives the process.** Title, body,
  attachments and the discard confirmation survive
  rotation and process death, keyed to the folder
  being created in or the item being edited. On
  restore the item is re-resolved by id; a deleted
  item restores to nothing cleanly, and a malformed
  saved payload restores empty — never a half-draft
  presented as whole. The saved payload is bounded
  and id-based, so restoring cannot blow the
  platform's state bundle.

- **65,536 bytes, counted in UTF-8.** The body limit
  is bytes, not characters (32,768 two-byte characters
  pass; 32,769 fail), enforced in the parser, again
  in the session before upload, and shown where the
  person types as a live counter. Over the limit,
  the counter takes the error colour, a polite status
  names the overage, and Save stays gated — the
  refusal is explained before the tap, not after it.

- **Save waits for a live connection.** While not
  connected, Save is disabled and the editor carries
  its reconnecting banner; at click time the live
  connection is re-checked and a localized notice
  explains any refusal. The deciding state is the
  state at the tap, never the state at render, and
  render and click read one connection truth.

- **Unsaved is said in your language.** Loading,
  saving, create/save, new/edit title, ready,
  unsaved and save-failed read in the chosen locale
  across all eleven; dirty is judged against the
  localized default title, and discarding a dirty
  draft asks first.

- **Defects, not patterns.** A restore that silently
  truncates text or drops embedded items with no
  signal, an unbounded body in the saved payload,
  save guards whose defaults pass (byte count zero,
  connected true) when a caller forgets them, two
  disagreeing connection truths, and a UI byte count
  that can disagree with the serialized wire body
  are defects.

App follow-up recorded for the mirror loop: verify
shipped shells restore drafts whole or say what was
lost, enforce 65,536 UTF-8 bytes on the wire body in
core and counter alike, require both save-guard
inputs, and gate Save on one live connection truth
re-checked at the tap; re-queue drift. Status at
D904: Android origin, Windows specced, Linux policy
landed, iOS residue owed — adoption is **unverified
in-app**, and the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.147 Tier DM caps, map-scrim composite, RLVa stand (D906)

Source: mirror cycle 725 — Android tier-aware
server-DM history caps (9e8b49f7, PR #1727) and
map label scrim composite AA (28f2ea74; iOS
3532c88d landed, mac staged gated), Linux RLVa
stand-teleport policy landed (229d036b); the
notecard piece of that cycle was already taken
in D904 / C.146. The readout sits in Settings
in both renderers, five states, cyclable for
review. Verification lens applied (skill:
legibility-contrast-and-spacing — contrast is
proven where the text renders, 4.5:1 for normal
text, and text over imagery needs its scrim
proven on the composite, not assumed).

- **Tier sets the cap, eviction is honest.**
  Server-DM history is bounded by device tier:
  retained peers 8 / 24 / 48, messages per peer
  60 / 200 / 400, total messages 300 / 2,000 /
  4,000 (constrained / standard / high-end; the
  total binds first at every tier). Caps are
  enforced on every page apply and again on
  tier downgrade, not only at fetch time. An
  evicted peer loses its pagination cursor,
  terminal mark and has-more entry with it, so
  it can reload cleanly later; in-flight page
  fetches are protected from eviction.

- **The cursor follows what is kept.** Paging
  older history must never advance the cursor
  past messages the per-peer cap then drops —
  the cursor reflects the retained range, not
  the fetched range, or history becomes
  unreachable while has-more stays true. Memory
  trims are monotone in severity: a mild trim
  never removes more than a moderate one, and
  companion sets (cursors, terminal marks) are
  bounded independently of retained history.

- **Map labels are proven on the tile.** Label
  contrast is measured on the scrim composited
  over black and white map tiles at the pinned
  alpha (0.78), ink against opaque and both
  composites — never on the opaque token alone.
  White at alpha 0.42 measured 3.04:1 over the
  tile and fails AA for normal text; the same
  label at 0.78 clears it. One alpha, single
  sourced, every label site.

- **Stand and teleport say who decided.** An
  RLVa forced stand or blocked teleport names
  the restriction that decided it in the
  surface where the verb was attempted;
  lifting the restriction restores the verb.
  A silent no-op is not an answer.

- **Defects, not patterns.** An older page
  dropped while its cursor advances, a mild
  trim harsher than a moderate one, unbounded
  companion sets, protection rules that differ
  between cap enforcement and memory trim, an
  opaque-only scrim AA claim, and a silent
  stand/teleport refusal are defects.

App follow-up recorded for the mirror loop:
verify shipped shells cap DM history by tier
with eviction removing companion state, keep
the paging cursor on the retained range, prove
map-label contrast on the scrim-over-tile
composite at the pinned alpha, and name the
RLVa restriction behind any forced stand or
blocked teleport; re-queue drift. Status at
D906: Android origin, iOS scrim landed, mac
staged gated, Linux stand-teleport landed —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's
PC/Android run.

### C.148 Biometric fail-closed, size ratchet (D908)

Source: mirror cycle 726 — Android decompose +
600-line composable ratchet (e4d53fec, PR #1680;
Windows T1933-T1942 specced, mac staged gated)
and the biometric audit remainder (fail-open
fallback, no generation guard, TalkBack
exactly-once gaps); iOS minimap scrim
single-alpha (3940ed13) was already taken in
D906 / C.147 and the Linux notecard draft
(62d833e9) in D904 / C.146. The readout sits in
Settings in both renderers, five states,
cyclable for review. Verification lens applied
(skill: authentication — check credential state
on launch, never assume it; user cancel is
quiet, failure is surfaced; secrets live in the
keychain, not defaults).

- **Unlock fails closed, and says why.**
  Unavailable, cancelled or errored biometrics
  never fill the saved password. A failure
  notice names what happened and manual entry
  stays open; a user cancel stays quiet rather
  than shouting an error they chose.

- **Stale callbacks cannot act.** Each unlock
  attempt carries a generation; a superseded or
  late result cannot fill, unlock or announce.
  Credential state is re-checked on launch —
  revoked or missing means locked, not assumed
  still-authorized from a stored flag.

- **One outcome, one announcement.** TalkBack
  hears each unlock outcome exactly once, and
  the spoken state matches the visible state.
  The same honesty rule covers RLVa distance:
  unknown reads as unknown, never as 0 m.

- **The size ratchet only tightens.** The
  600-line composable ceiling and its baselines
  only ever lower. Decomposition preserves
  behaviour (audited, not assumed); new code
  lands under the ceiling instead of raising a
  baseline to go green.

- **Defects, not patterns.** Fail-open password
  fill, a stale async callback acting, a double
  announcement, unknown distance shown as zero,
  and a ratchet baseline raised to pass are
  defects.

App follow-up recorded for the mirror loop:
verify shipped shells fail biometric unlock
closed with a named notice and manual entry
open, generation-guard every callback,
announce each outcome exactly once, show
unknown RLVa distance as unknown, and only
ever lower size-ratchet baselines; re-queue
drift. Status at D908: Android origin/audit,
Windows specced, mac staged gated, iOS scrim
and Linux notecard already in D906/D904 —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for Joe's
PC/Android run.

### C.149 Announce-once feedback, restart origin (D910)

Source: mirror cycle 728 — biometric unlock
feedback announce-once persistence (Android
9924e50a; iOS 8b7ebf58 landed, mac staged,
Windows T2003-T2012 specced) plus the
region-restart countdown / landmark
evacuation origin (Android #1762). Mirror
cycle 727 never completed; it was treated
incomplete/superseded and its remainder
(Linux fail-closed unlock, 399bbea9) folded
into 728, so there is no separate 727
intake — this entry closes both numbers.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied (skill:
live-region-controller — the region exists
before content changes, polite for routine
status, assertive only for genuine alerts,
and identical text needs an explicit
re-trigger to speak again).

- **Restored feedback stays quiet.** Unlock
  feedback restored after relaunch renders
  where it was left without speaking again.
  A restore is not a new event; announcing
  it would tell the user something just
  happened when nothing did.

- **An identical repeat speaks again.** When
  the same outcome genuinely happens again
  it re-announces, even though the words
  match. Each attempt is a new event, so
  de-duplication by identical text must
  never swallow a fresh result.

- **Unknown message shows nothing.** A
  feedback id this build does not recognise
  renders no banner and speaks nothing —
  never a guessed string, never a raw key,
  never the previous message left standing
  as if it were current.

- **Region restart names its origin.** A
  restart countdown names the region it
  came from and evacuates to a landmark;
  cancelling matches that region (or an
  unnamed restart), and an unknown duration
  invents no countdown. Threshold crossings
  announce; every second does not.

- **Defects, not patterns.** Re-announcing
  on restore, swallowing an identical
  repeat, guessing at an unknown message
  id, and a countdown with no named region
  are defects.

App follow-up recorded for the mirror loop:
verify shipped shells restore unlock
feedback silently, re-announce identical
repeats, show nothing for unknown feedback
ids, and name the origin region on restart
countdowns with landmark evacuation;
re-queue drift. Status at D910: Android
origin, iOS landed, mac staged, Windows
specced, Linux fail-closed remainder
landed — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.150 Restart evacuation, landmark choice (D912)

Source: mirror cycle 729 — region-restart
countdown + landmark evacuation (Android
#1762 / 9924e50a; iOS d8817aa6 and Linux
7ed20c66 landed, mac staged gated, Windows
T2023-T2032 specced). D910 (C.149) already
carried the restart-names-its-origin half;
this entry closes the remaining c729
contract. The readout sits in Settings in
both renderers, five states, cyclable for
review. Verification lens applied (skill:
axiom-accessibility — announcements and
touch targets are foundational, not polish;
a countdown must be readable without
flooding assistive tech).

- **Parameter name wins.** When a restart
  message carries both a region parameter
  and free text, the parameter names the
  region in the countdown. Text never
  overrides the structured name.

- **Cancel matches its region.** A cancel
  clears only the restart for the same
  region, or an unnamed restart. A cancel
  for another region leaves this countdown
  standing; an unknown duration still
  invents no countdown (C.149).

- **Thresholds speak, seconds don't.**
  Countdown announcements fire at
  meaningful thresholds, not every second.
  The remaining time stays readable on
  screen without flooding the live region.

- **Favorites first, no duplicates.**
  Evacuation landmarks list favorites first
  and de-duplicate repeats, so the nearest
  safe place is one clear choice, not the
  same entry twice.

- **Defects, not patterns.** Free text
  overriding the region parameter, a
  mismatched cancel clearing the countdown,
  per-second announcements, and duplicated
  landmarks are defects.

App follow-up recorded for the mirror loop:
verify shipped shells name restarts from
the parameter, match cancels to their
region, announce at thresholds only, and
list evacuation landmarks favorites-first
without duplicates; re-queue drift. Status
at D912: Android origin, iOS/Linux landed,
mac staged gated, Windows specced —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for
Joe's PC/Android run.


### C.151 RLVa name/location gate, outfit queue (D914)

Source: mirror cycle 730 — @shownames /
@showloc host consumption + outfit-prefetch
queue (Android 9924e50a..99550b9d origin,
nearby-chat sender gap specced with radar /
location already ahead; iOS 6bac1c3c and
Linux 527385aa landed the prefetch queue,
mac staged gated, Windows T2053-T2062
specced). The readout sits in Settings in
both renderers, five states, cyclable for
review. Verification lens applied (skill:
privacy-ux — reveal only what the gate
allows, explain the value plainly, never
dead-end the person; its Apple manifest
machinery set aside).

- **Hidden names stay hidden.** With
  @shownames off, nearby chat carries no
  sender name. The message still reads;
  identity does not leak through the one
  surface that forgot the gate.

- **Hidden location stays hidden.** With
  @showloc off, no region or coordinate
  is shown or hinted. Precise place is
  never traded for a coarse-looking label
  that still gives it away.

- **One gate, every surface.** The host
  consumes @shownames and @showloc once
  and every surface obeys — chat, radar,
  map and profile agree, so hidden in one
  place means hidden in all of them.

- **Outfit links prefetch in order.**
  Wearable links prefetch through a
  bounded queue in order; wearing is
  never blocked waiting on the queue, and
  one failed fetch does not stall the rest.

- **Defects, not patterns.** A name
  leaking in nearby chat while hidden on
  radar, a location label that still
  reveals place, surfaces disagreeing on
  the gate, and a prefetch queue that
  blocks wearing or stalls on one failure
  are defects.

App follow-up recorded for the mirror loop:
verify shipped shells hide names in nearby
chat and location everywhere under the
RLVa gate, keep every surface in agreement,
and prefetch outfit links in a bounded
order without blocking wearing; re-queue
drift. Status at D914: Android origin
specced, iOS/Linux landed, mac staged
gated, Windows specced — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.


### C.152 Sender mask, fetch queue, DM merge (D916)

Source: mirror cycle 731 — nearby-chat
@shownames sender transform (Android
spec-only, replica 20/20; Linux
RlvaNameLocationHostPolicy landed
21860f76), WearableLinkFetchPolicy host
wiring (iOS db9b3efc landed, mac staged
gated), server-DM incremental merge +
disconnect guard (Windows T2073-T2082
specced). The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: privacy-by-design — minimize
what is shown, privacy as the default,
never rewrite the stored record to
hide a name; its GDPR/CCPA machinery
set aside).

- **Mask the sender, keep the message.**
  With @shownames off, nearby chat shows
  a localized fallback instead of the
  sender. The message still reads, and
  the stored transcript is never
  rewritten to hide a name — masking
  happens at display, not in the record.

- **Self and objects stay named.** Your
  own messages and object senders are
  exempt. Only other people's names
  hide, so your words and scripted
  objects stay tellable from the crowd.

- **Busy fetches queue in order.** A
  wearable fetch asked for while busy
  and still unloaded queues and
  coalesces with its duplicates, then
  drains first-in first-out. Asking
  again for one already resolved fails
  fast instead of queueing a second copy.

- **Server DMs merge once.** Server
  direct messages merge incrementally:
  new lines append, lines already
  present do not duplicate, and a
  disconnect mid-merge leaves the
  thread guarded rather than half-merged.

- **Defects, not patterns.** Masking
  your own or an object's name, rewriting
  the transcript to hide a sender,
  queueing a resolved fetch, draining
  out of order, and duplicating or
  half-merging server DMs on disconnect
  are defects.

App follow-up recorded for the mirror loop:
verify shipped shells mask nearby-chat
senders to a localized fallback with self
and objects exempt and the transcript
untouched, queue busy wearable fetches
coalesced in FIFO order with resolved
requests failing fast, and merge server
DMs incrementally without duplicates or
half-merged disconnects; re-queue drift.
Status at D916: Android/Windows specced,
iOS/Linux landed, mac staged gated —
adoption is **unverified in-app**, and
the live HUD/AO session remains queued
for Joe's PC/Android run.


### C.153 Bounded stores, biometric failure (D918)

Source: mirror cycle 732 — bounded
app-private stores (Android PR #1737,
74aa0cfc..ca35162c, 59 link strings
x10 locales; Windows T2093-T2102
specced, mac staged gated), chat-log
global ceiling with line-wise reclaim
(iOS dbd5271b landed), biometric
failure announcement (Linux 717e657e
landed). The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: cache-evict — name the eviction
trigger and quantify the bound rather
than warning vaguely; its thundering-
herd machinery set aside).

- **Every store has a named ceiling.**
  Each app-private store carries a
  stated bound, and the readout names
  the ceiling rather than a vague
  storage-full warning. Growth stops
  at the cap instead of running
  unbounded until the device complains.

- **Chat log reclaims whole lines.**
  At the chat log's global ceiling the
  oldest lines are reclaimed first,
  whole lines only — never a line cut
  mid-sentence, and never the newest
  conversation to make room for itself.

- **A failed unlock says so.** When
  biometric unlock fails, the failure
  is announced plainly with the next
  step offered. It never passes
  silently, and it is never dressed up
  as a success the user did not get.

- **Link copy from one table.** Link
  labels and their surrounding copy
  come from one localized table in
  every locale, placeholders intact.
  No screen hardcodes its own wording
  for the same link.

- **Defects, not patterns.** An
  unbounded app-private store, a
  ceiling nobody can read, reclaiming
  a partial or the newest line, a
  silent biometric failure, and
  hardcoded link copy are defects.

App follow-up recorded for the mirror loop:
verify shipped shells cap every
app-private store at a readable bound,
reclaim the chat log oldest-whole-line
first at its global ceiling, announce
biometric failure with a next step, and
draw link copy from one localized table;
re-queue drift.
Status at D918: Android spec-only origin,
Windows specced, iOS/Linux landed, mac
staged gated — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.154 Diagnostic gate, isolated failures (D920)

Source: mirror cycle 733 — @showloc=n
diagnostics/help telemetry (Apple
12730988; Linux d0fb22d3 landed, mac
staged gated, Windows T2123-T2132
specced), Android failure-isolation /
authoritative-action / CONSERVE /
plurals / single-toggle contracts
(31b2cb6e, spec-only), bounded Outfit
Lookbook store (iOS 9b4b46b0 landed).
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: privacy-by-design — collect
only what is necessary, purpose
limitation, safe logging; its GDPR
machinery set aside).

- **Blank stays blank.** With
  @showloc=n, diagnostics and help
  telemetry leave the location empty
  rather than filling it in. A locked
  real name shows an explicit localized
  hidden marker, and coordinates are
  never included at all.

- **Re-gated at click time.** The gate
  is checked again when the action is
  taken, not only when the screen was
  drawn, so a lock applied in between
  still holds. The user-sent bug report
  is the one named exemption; no other
  surface inherits it.

- **Failure stays in its emission.** A
  telemetry emission that fails is
  isolated to itself: the collector
  keeps running and later emissions
  still go out.

- **Live state, cheap tier.** Actions
  read current state when they run,
  counts take plural form from the live
  number, one toggle owns each setting,
  the lowest CONSERVE tier forces the
  cheap path, and the Lookbook store
  stays bounded.

- **Defects, not patterns.** Filling a
  blank location in, leaking
  coordinates, gating only at draw
  time, spreading the bug-report
  exemption, a collector dying on one
  bad emission, acting on stale
  captured state, and an unbounded
  Lookbook are defects.

App follow-up recorded for the mirror
loop: verify shipped shells keep
diagnostics/help blank under @showloc=n
with coordinates excluded and the
hidden marker localized, re-gate at
click time with only the bug report
exempt, isolate per-emission failure,
read live state with plural and
single-toggle discipline, force the
cheap path at CONSERVE, and keep the
Lookbook bounded; re-queue drift.
Status at D920: iOS/Linux landed,
Android/Windows spec-only, mac staged
gated — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.

### C.155 Biometric reasons, plurals, sheet width (D922)

Source: mirror cycle 734 — Apple
biometric failure-reason categories
(5ffc38f4, all 11 locales; Android
already at/above it via BiometricGate
3c2d6b85), Android plurals round 2
and bottom-sheet window geometry
(53f74b7b in e9dc65ec, spec-only leg),
iOS/Linux landed, mac staged gated,
Windows biometric spec T2153-T2162.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: i18n-localization — plural
forms per locale, no hardcoded count
strings, fallback discipline; its
framework machinery set aside).

- **Failure names its reason.** Lockout,
  mismatch, timeout, hardware and
  generic biometric failures each carry
  their own localized message; vendor
  text is diagnostics-only and never
  reaches the screen. Choosing the
  fallback is cancellation, not error,
  and where a platform's mismatch is
  non-terminal the prompt stays open —
  no invented terminal message.

- **A count means a plural form.**
  Twenty more count-bearing strings
  carry per-locale plural forms in all
  eleven catalogs, the governing count
  passed as selector and format
  argument alike. Selectors clamp
  instead of wrapping past their range,
  and a selector that differs from the
  lead displayed count is chosen
  deliberately per string.

- **The sheet sizes to its window.**
  Bottom-sheet width derives from the
  actual window container, not device
  configuration, so multi-window,
  foldable and freeform layouts size
  correctly. A momentary zero width is
  clamped and tolerated, never a
  collapsed sheet.

- **Dead strings leave together.**
  Unused strings are deleted from every
  locale at once, dynamic lookups
  grepped first, and the passthrough
  allowlist only shrinks.
  Machine-translated wording still owes
  native review; it is not reviewed
  copy.

- **Defects, not patterns.** Vendor text
  on screen, a fallback treated as
  failure, an invented terminal
  mismatch, a hardcoded singular, a
  wrapping selector, a sheet collapsed
  at zero width, and dead strings kept
  in one locale are defects.

App follow-up recorded for the mirror
loop: verify shipped shells show
localized biometric reason categories
with vendor text withheld and fallback
as cancellation, plural forms for every
count-bearing string in all tier-1
locales with clamped selectors, sheet
geometry keyed to the window container
with a zero-width guard, and dead
strings deleted everywhere at once;
re-queue drift. Status at D922:
iOS/Linux landed, Android/Windows
spec-only, mac staged gated — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.156 Handoff cross-back, sound cache, receive banner (D924)

Source: mirror cycle 735 — Android
region-handoff cross-back fix and
UI-sound cache atomicity (range
e9dc65ec..4fb2c978, spec-only leg;
contracts A and B in
mirror-c735-android.md), Apple
@recvim=n notice host banners
(3e97291b, UNVERIFIED-ON-APPLE), with
Android's suppression host and notice
recorded as a genuine gap, not parity.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: ui-a11y — touch targets,
keyboard reachability, no information
by colour alone, semantics before
ARIA; its StyleSeed machinery set
aside).

- **Crossing back is not a duplicate.**
  An already-there record is stale
  while a transition away is in
  flight. A cross-back starts and
  cancels the superseded handoff;
  in-flight duplicate suppression and
  late-duplicate already-active stay
  as they were. Dedupe keyed on
  recorded state must never swallow a
  genuine reversal when the transport
  acks and dedupes, so nothing
  retries. The cancelled handoff's
  side effects must themselves be
  cancellable or idempotent.

- **Cache publish is one unit.**
  Synthesis stays outside the lock;
  prune, temporary write and rename
  share it, so a concurrent prune
  cannot delete a half-written or
  just-renamed entry. A duplicate pool
  instance is released only when it is
  not, by identity, the instance just
  chosen. Duplicate synthesis under
  contention is the accepted trade,
  pinned deliberately.

- **Blocked receive explains itself.**
  Where @recvim=n suppresses incoming
  one-to-one messages at first sight,
  a localized global lock banner sits
  atop the conversation list and a
  per-partner banner above the
  composer in thread and detached
  sheet. Display only, group and
  conference untouched, at least 48px
  where tappable, and the blocked
  state is named in words — never
  colour alone. A banner without
  suppression behind it is not parity:
  silence with explanation presupposes
  silence.

- **The exception sees no banner.** A
  per-sender exception receives
  normally and its per-partner banner
  is absent, while the global lock
  banner remains. Themed components
  only; no raw platform widgets where
  a themed equivalent exists, and app
  start does not eagerly pull in
  heavy native compilers before first
  use.

- **Defects, not patterns.**
  Suppressing a cross-back as already
  active, stranding the viewer in a
  region it was told to leave, pruning
  outside the publish lock, releasing
  the chosen pool instance, a banner
  with no suppression host, a banner
  on an exception partner, and colour
  alone carrying the blocked state are
  defects.

App follow-up recorded for the mirror
loop: verify shipped shells honour a
cross-back during an in-flight region
handoff (and audit teleport/login
retries for the same dedupe shape),
publish UI-sound cache entries
atomically under one prune/write lock
with the identity pool guard, and show
localized global plus per-partner
@recvim=n banners over real first-sight
suppression with the exception partner
banner-free; re-queue drift. Status at
D924: Android spec-only with the
@recvim=n host still a gap, Apple
banners landed UNVERIFIED-ON-APPLE —
adoption is **unverified in-app**, and
the live HUD/AO session remains queued
for Joe's PC/Android run.

### C.157 Tier propagation, link verification, bounded stores (D926)

Source: mirror cycle 736 — Android
range 4fb2c978..30f6f459 (tier
reclassification ordering in
b515fbfd, asset_statements manifest
declaration; the rest lint and test
harness, not behaviour), Apple range
3e97291b..66234efd (bug-report byte
bound a87f76da, DeviceTier
propagation to bounded stores
a9de813d, host launch wiring
66234efd, UNVERIFIED-ON-APPLE).
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: deep-linking — per-platform
verification files, associated
domains vs asset links, fallback
when verification or the app is
absent; its deferred-linking
machinery set aside).

- **Tier values land before side
  effects.** On device-tier
  reclassification, all pure
  in-memory unset-key propagations
  apply first, in one block; async
  and IO side effects (predictive
  preload, cache-limit apply) run
  after. A side-effect failure must
  not leave a value stale at the old
  tier. Launch wiring follows the
  same order: caps before session
  work.

- **A user-set value is never
  re-tiered.** Tier defaults fill
  only keys never persisted — an
  unset aurora or god-rays key
  follows the tier, a chosen value
  stays the user's. A shell may
  classify in memory only, with no
  persisted tier, and thermal or Low
  Power pressure never lowers caps
  it did not set; those are shell
  parameters, not gaps.

- **Link verification is per-shell,
  not copied.** Claiming
  secondlife.com links is proved in
  each shell's own mechanism:
  Android asset statements including
  the well-known assetlinks file,
  iOS associated domains, desktop
  protocol-handler registration —
  only where the shell claims those
  links, and with a web fallback
  when verification or the app is
  absent. Copying another shell's
  declaration proves nothing.

- **Tier caps reach every bounded
  store.** A cap that stops at the
  settings surface is decoration:
  propagation reaches the stores it
  governs, and bug-report bytes
  reclaim past their ceiling rather
  than growing without bound.

- **Defects, not patterns.** Async
  side effects ahead of tier
  propagation, a tier overwriting a
  user-set value, a copied
  link-verification entry on a shell
  that cannot honour it, claiming a
  domain with no verification or
  fallback, and a bounded store the
  tier never reaches are defects.
  Test-harness waits that do not
  pump the paused looper, and
  completion callbacks read as
  quiescence, are harness lessons,
  not product behaviour.

App follow-up recorded for the mirror
loop: verify shipped shells apply
unset-key tier propagation before
async side effects and never
overwrite user-set values, prove any
secondlife.com link claim in each
shell's own verification mechanism
with a fallback, and propagate tier
caps to every bounded store at
launch; re-queue drift. Status at
D926: Android spec-only leg, Apple
landed UNVERIFIED-ON-APPLE —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.158 Storage contributors, reclaim priority (D928)

Source: mirror cycle 737 —
contributor registration specced
from Apple range 66234efd..8941dc71
(s1495, f81cedb6; Windows spec
T2243-T2252, UNVERIFIED-ON-WINDOWS),
Android origin 5726655a
(ExternalStorageContributor in
DiskByteCache.kt, verified-already
at 7d639daf). The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
crash-instrumentation — bounded,
named context; nothing unbounded
or unaccounted attached; its SDK
machinery set aside).

- **Registered stores answer to
  the cap.** Every store holding
  bytes outside the managed buckets
  registers as a contributor with a
  name and a reclaim priority. No
  cache, lookbook or log grows
  outside the storage cap merely
  because another subsystem owns it.

- **Priority names what goes
  first.** The order is explicit:
  compiled materials (filamat,
  priority 2), then the lookbook
  (3), then bug reports (4), then
  chat logs (5). Regenerable bytes
  are surrendered before anything
  the user wrote or captured; a
  shell adding a contributor picks
  its place in that order by the
  same test — how cheaply the bytes
  come back.

- **Contributors reclaim before
  buckets.** When space must come
  back, registered contributors
  reclaim in priority order ahead
  of the managed buckets, and each
  reports what it actually freed.
  The cap never assumes a reclaim
  request was honoured in full.

- **Bytes sit beside the bucket
  total.** Contributor bytes are
  reported beside the managed-
  bucket total, never inside it.
  The storage readout shows both
  figures plainly, so no byte is
  counted twice and the total the
  user sees is the total on disk.

- **Defects, not patterns.** An
  unregistered store escaping the
  cap, reclaim reaching user
  history before regenerable
  material, contributor bytes
  folded into the bucket total,
  and a freed figure nobody
  measured are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
register every external store with
a named reclaim priority in the
filamat/lookbook/bug-report/
chat-log order, reclaim
contributors ahead of managed
buckets with measured freed bytes,
and report contributor bytes
beside — never inside — the bucket
total; re-queue drift. Status at
D928: Android origin verified-
already, Apple landed
UNVERIFIED-ON-APPLE, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.159 Compiled material store (D930)

Source: mirror cycle 738 —
filamat store mechanics from
Apple range 8941dc71..e92e3c01
(s1496, bounded store plus
priority-2 contributor; Windows
spec T2253-T2262,
UNVERIFIED-ON-WINDOWS), Android
origin 5726655a. Owner, caps and
contributor registration are
C.157/C.158; this section is the
store's own behaviour. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: cache-design —
pattern, key naming and eviction
policy named explicitly, tradeoffs
quantified; its Redis/TTL
machinery set aside, this store
has no expiry clock).

- **No writer, no directory, zero
  bytes.** The store is writer-
  agnostic: its app-private
  directory is created only on the
  first write, and until a writer
  lands it reports zero. Reads,
  enforcement, reclaim, prune and
  clear on an absent directory are
  quiet no-ops — they never throw
  and never create it. The
  settings row reads zero on a
  never-written install.

- **A store is whole or absent.**
  A material lands atomically
  through a unique temporary file
  renamed into place, so a crash
  mid-store leaves only a leftover
  for prune, never a torn binary a
  later read could load; the
  just-written file is protected
  from its own enforcement pass.
  Names are validated before any
  path is joined — one plain
  .filamat component, no
  separators, traversal or other
  extensions — and rejected names
  never touch disk.

- **Reads keep materials alive.**
  A successful read touches the
  file's modification time, so
  eviction is least-recently-used,
  not oldest-born. The tier cap
  (6 or 16 MiB) enforces
  oldest-modified first; a zero
  cap disables enforcement rather
  than deleting everything, a
  negative cap clamps to zero, and
  raising the cap always re-checks
  as a no-op pass that cannot trim
  twice at launch.

- **Stale markers and leftovers go
  first.** Pruning removes
  temporary leftovers and binaries
  lacking the current
  _<target>_v<version>_ marker,
  keeping current-marker
  materials. Reclaim takes
  leftovers oldest-first, then the
  oldest materials, stops at the
  requested bytes and reports an
  honest shortfall. File names are
  deterministic — sanitised name,
  target, version and hash — so
  the same inputs always name the
  same file, and a hostile name
  cannot escape the directory.
  Diagnostics show id and bytes
  only; file names never appear in
  the interface or logs.

- **Defects, not patterns.** A
  directory created by a read, a
  torn binary loadable after a
  crash, eviction that ignores
  recent reads, a zero cap that
  deletes everything, stale-marker
  binaries kept, reclaim past the
  requested bytes, and file names
  in the interface or logs are
  defects.

App follow-up recorded for the
mirror loop: verify shipped shells
create the store directory only on
first write and read zero until a
writer lands, store atomically
with the just-written file
protected, touch on read so
eviction is least-recently-used
under the 6/16 MiB tier cap with
zero disabling enforcement, prune
leftovers and stale markers, and
reclaim leftovers-first with an
honest shortfall; re-queue drift.
Status at D930: Apple landed
UNVERIFIED-ON-APPLE, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.160 Persisted breadcrumbs, crash fingerprint (D932)

Source: mirror cycle 739 —
persisted breadcrumbs + session
context and native-crash
fingerprint (Android
d9ea7928/44541f07, Apple
s1497/s1498 08dff965; iOS host
wiring d606c2f3 landed, Windows
spec T2273-T2282
UNVERIFIED-ON-WINDOWS, mac
staged, Linux UiSound cache
publish atomicity 10cdc848).
The readout sits in Settings in
both renderers, five states,
cyclable for review. Verification
lens applied (skill:
telemetry-essentials — structured
fields over interpolated strings,
correlation attached once, no
personal content in diagnostics;
its Elixir/Phoenix machinery set
aside).

- **Breadcrumbs outlive the
  process.** Breadcrumbs and
  session context are persisted
  as they happen, not assembled
  after a crash: each note is a
  structured category/message
  pair naming the current tab or
  screen, written through so the
  trail a native crash interrupts
  is readable next launch, in
  order, nothing reconstructed
  from memory.

- **One provider, attached once.**
  The host attaches its
  breadcrumb provider exactly
  once; re-attaching per screen,
  login or resume would double
  every note and split the trail.
  A second attach is a no-op, and
  tab changes add screen notes to
  the one trail.

- **Absent is a marker, not a
  blank.** With no host snapshot
  to give, the report carries an
  explicit absent marker, so
  "host never wired" reads
  differently from "host reported
  nothing". A blank that could
  mean either is not evidence.

- **Same crash, same fingerprint.**
  A native crash is fingerprinted
  from its stable signature:
  repeats of one fault group
  together across launches and
  builds, different faults never
  collide. The fingerprint names
  the fault, never the person —
  no account, chat or location
  content rides in breadcrumbs,
  context or fingerprint.

- **Defects, not patterns.**
  Memory-only breadcrumbs, a
  twice-attached provider
  doubling the trail, an absent
  snapshot shown as a blank, two
  crashes sharing one fingerprint,
  one crash splitting per launch,
  and personal content in a
  breadcrumb are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
persist breadcrumbs/session
context write-through with tab
screen notes, attach the host
provider once, mark an absent
host snapshot explicitly, and
fingerprint native crashes
stably without collisions or
personal content; re-queue drift.
Status at D932: iOS host wiring
landed UNVERIFIED-ON-APPLE,
Windows spec-only, mac staged —
adoption is **unverified in-app**,
and the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.161 UI-sound effects, synthesiser, gate, pool (D934)

Source: mirror cycle 740 —
UI-sound effects (11 effects,
synthesiser + cooldown gate,
cache store; Android
LocalUiSounds heritage, Apple
s1499/s1500 013d2b48; iOS
player-pool host wiring 0e5d1b39
landed, Linux host store
5c179c70 landed, Windows spec
T2303-T2312
UNVERIFIED-ON-WINDOWS, mac
staged, Android verified-already).
The readout sits in Settings in
both renderers, five states,
cyclable for review. Verification
lens applied (skill: design-sound
— every visible event gets its
own sound at its own moment, no
filler, no shared recording
between cues, top of the mix kept
soft; its film-foley and library
machinery set aside, these are
synthesised interface cues).

- **Eleven effects, each its own
  cue.** The eleven interface
  effects cover the shell's own
  moments, and each visible event
  gets its own cue at its own
  moment — no filler sound that no
  action made, no one merged cue
  standing in for several actions,
  and no cue reused for a
  different meaning elsewhere.

- **Synthesised once, cached
  whole.** Each effect is
  synthesised once into the cache
  store and then played from
  there, whole or not at all: a
  half-written entry is never
  loadable, the top of the cue
  stays soft rather than shrill,
  and a cache miss regenerates the
  same cue instead of substituting
  a different one.

- **A cooldown gate, not a machine
  gun.** A per-effect cooldown gate
  drops repeats that arrive faster
  than a person could mean them,
  so a burst of identical events
  sounds once and settles. The
  gate never swallows a different
  effect, and the user's own
  volume and mute settings still
  govern every cue that passes.

- **A bounded player pool.**
  Playback runs through a bounded
  player pool: overlapping cues
  reuse a fixed set of players
  instead of spawning unbounded
  voices, a finished player
  returns to the pool, and leaving
  the foreground stops what is
  playing rather than letting
  interface cues trail into
  another app.

- **Defects, not patterns.** A
  filler cue with no event behind
  it, one cue reused for two
  meanings, a half-written cache
  entry that loads, repeats
  machine-gunning past the
  cooldown, unbounded players
  stacking up, a cue ignoring
  mute, and interface sound
  trailing after the app leaves
  the foreground are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
keep eleven effects each with its
own cue, synthesise once and cache
whole, drop repeats at the
cooldown gate without swallowing
different effects or ignoring
mute, and play through a bounded
pool that stops in the
background; re-queue drift.
Status at D934: iOS player-pool
host wiring and Linux host store
landed, Android verified-already,
Windows spec-only, mac staged —
adoption is **unverified in-app**,
and the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.162 Gesture-picker loading, level flush, lazy reporter, host wiring (D936)

Source: mirror cycle 741 —
Android gesture-picker
loading-until-first-filter,
group-chat level-triggered
flush, bug-reporter
constructor no disk IO,
Telecom mic-hold; Apple s1501
UI-sound host / s1502
RegionHandoff host (iOS
bug-reporter IO deferral
11f02dcb + Linux gesture-picker
policy c5392f62 landed,
Windows spec T2333-T2342
UNVERIFIED-ON-WINDOWS, mac
UI-sound host staged, Android
spec/verified-already with the
RegionHandoff host-owner gap
named). The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: ux-feedback —
loading, empty, error and
success are distinct states;
skeletons match the final
layout; empty carries a next
action; failure stays local to
the affected section).

- **Loading until the first
  filter lands.** The gesture
  picker stays in its loading
  state until the first filter
  result arrives: skeleton rows
  in the shape of the final
  list, never a flashed "no
  gestures" empty state for a
  library that simply has not
  loaded yet. Empty is shown
  only after loading finishes
  and the filter truly matches
  nothing, and then it offers
  clearing the filter as the
  next action.

- **Group flush follows the
  level, not the edge.** Queued
  group-chat messages flush
  whenever the send condition
  holds, not only on the moment
  it flips: reconnecting,
  returning to the foreground,
  or a retry timer re-checks
  the level and drains what is
  waiting, so no message sits
  stranded until the next one
  happens to arrive.

- **The reporter constructor
  touches no disk.**
  Constructing the bug reporter
  does no disk work at all.
  Previous-run context loads
  lazily, off the construction
  path, so opening the reporter
  is instant and a slow or
  missing context file degrades
  only that context — the
  report itself still opens,
  editable and sendable.

- **The host owns sound and
  handoff.** UI-sound playback
  and region handoff each have
  one host owner for the whole
  app, not a per-screen
  instance: the host starts and
  stops them with the app
  lifecycle (interface cues stop
  in the background), and a
  handoff coordinator without a
  host owner is an unfinished
  wiring, named as such rather
  than left to chance.

- **Defects, not patterns.** An
  empty state flashed before
  the first filter result, a
  skeleton that does not match
  the list it stands in for,
  queued group messages waiting
  on an edge that already
  passed, disk work inside a
  constructor, a context failure
  that blocks the whole report,
  per-screen sound or handoff
  instances, and a coordinator
  with no host owner are
  defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep the gesture picker
loading until its first filter
result (empty only after load,
with a next action), flush
group queues on the level,
construct the bug reporter with
no disk IO and lazy context,
and give UI-sound and region
handoff one host owner each;
re-queue drift. Status at D936:
iOS bug-reporter deferral and
Linux picker policy landed,
Android spec/verified-already
(host-owner gap named),
Windows spec-only, mac staged —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.163 Event cues and lifecycle stop (D938)

Source: mirror cycle 742 —
Apple s1503 UiSound event cues
origin; iOS scenePhase
background/disconnect stopAll
landed 8913d969 (never
inactive, cooldown survives),
Linux group-chat flush landed
(already recorded at C.162),
mac event cues staged (37
checks), Android delta CI-
only, Windows spec conn652
UNVERIFIED-ON-WINDOWS. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: app-lifecycle —
active, inactive and
background are distinct scene
phases; inactive is visible-
but-not-interactive,
background is departure).

- **Each Event Names Its Own Cue**
  Every interface event that
  makes a sound names its cue
  at the call site, and each
  cue means one thing: the
  sound a person hears maps
  back to the event that
  caused it, never to a
  generic filler played
  because something,
  somewhere, happened.

- **Background And Disconnect Stop Every Cue**
  When the app moves to the
  background or the session
  disconnects, all interface
  cues stop at once — nothing
  trails, loops, or finishes
  its phrase from behind
  another app. Stopping is the
  host's job, done on the
  lifecycle transition itself,
  not left to each screen to
  remember.

- **Inactive Is Not Background**
  A briefly inactive app —
  visible but not interactive,
  under a system prompt, call
  banner, or multitasking peek
  — does not stop its cues.
  Inactive is a pause in
  attention, not a departure;
  only a real move to the
  background, or a disconnect,
  silences the interface.

- **The Cooldown Survives The Stop**
  Stopping every cue does not
  reset the repeat-cooldown
  gate. When the app returns
  to the foreground, cues that
  were cooling down stay
  cooling down, so returning
  never unleashes the burst
  the gate had already decided
  to drop.

- **Event Cues And Lifecycle — Defects Named**
  A filler cue with no named
  event, one cue reused for
  two meanings, interface
  sound trailing into the
  background or past a
  disconnect, cues cut by a
  merely inactive moment, a
  cooldown reset by stopping,
  and per-screen stop logic
  that some screen forgets are
  defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name each interface cue
at its event, stop every cue
on background and on
disconnect through the one
host, never stop on a merely
inactive moment, and keep the
repeat cooldown intact across
the stop; re-queue drift.
Status at D938: iOS lifecycle
stop and Linux flush landed,
mac staged, Android CI-
only/spec, Windows spec-only —
adoption is **unverified in-
app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.164 Payment cue (D941)

Source: mirror cycle 743 —
Apple s1505 payment UiSound cue
landed 80b05631
(effectForNewPayment plus
transaction-history wiring,
content-derived keys, bounded
seen set), Linux
UiSoundEventCuePolicy
D-C743-1..4 landed c5701ba2 /
814f2017 finishing the cycle,
Android/Windows/iOS spec-only,
mac staged. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: ui-a11y — no
information by sound alone
without a labelled, keyboard-
reachable surface; 44px-plus
targets, visible focus).

- **A New Payment Gets Its Own Cue**
  When a payment newly appears
  in the transaction history,
  it is announced by the
  payment cue — its own sound,
  distinct from every other
  interface cue, so money
  arriving in the record is
  recognisable by ear alone
  and never mistaken for a
  chat, notice, or error.

- **The Same Payment Sounds Once**
  Re-reading, re-fetching, or
  re-rendering the same
  transaction history does not
  replay the cue. A payment
  already seen stays silent;
  only a payment that is
  genuinely new to the record
  sounds, however many times
  the list is rebuilt around
  it.

- **Keys Come From The Payment Itself**
  Whether a payment has been
  seen is decided by a key
  derived from the payment's
  own content, not from its
  position in the list or the
  order it arrived in. The
  same payment therefore keeps
  the same identity across
  refreshes, reordering, and
  relaunch.

- **The Seen Set Stays Bounded**
  Remembering which payments
  have sounded is kept in a
  bounded set, so a long-lived
  account's history cannot
  grow the memory without
  limit. The bound is part of
  the design, not an
  afterthought: old keys make
  way, and the set never
  becomes a second copy of the
  ledger.

- **Payment Cue — Defects Named**
  A cue replayed by a history
  refresh, a key taken from
  list position, an unbounded
  seen set, a payment
  announced by a generic or
  borrowed cue, and a new
  payment that arrives in the
  record with no cue at all
  are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells sound the payment cue
once per genuinely new payment
in the transaction history,
key seen payments by their own
content, keep the seen set
bounded, and never replay on a
history refresh; re-queue
drift. Status at D941: Apple
and Linux landed, mac staged,
Android/Windows/iOS spec-only —
adoption is **unverified in-
app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.165 Translation epoch and event cues (D943)

Source: mirror cycle 744 —
Android chat-translation
epoch-last reset/close landed
d2f6a13b (clear jobs, ids,
states, languages and prompt
inside the lock, publish the
epoch last), Apple s1506
group-notice, s1507 snapshot
and s1508 inventory-unpacked
cues landed 24bfdda7, mac
staged the unpacked tracker
(app-wide, window closed or
hidden, multi-window dedupe),
Windows/iOS spec-only, Android
cue parity unverified at head.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: accessibility-audit —
WCAG 2.2: status messages
announced without a focus
change, no information by
sound alone, 44px-plus targets,
keyboard reachable).

- **Translation Reset Publishes
  The Epoch Last** Resetting or
  closing chat translation
  clears its jobs, message ids,
  states, languages and prompt
  first, inside the lock, and
  only then publishes the new
  epoch — so no observer ever
  sees a fresh epoch sitting on
  stale translation state, and
  nothing from the old session
  can land after the reset.

- **A Group Notice Gets Its Own
  Cue** A group notice arriving
  sounds the group-notice cue —
  its own sound, distinct from
  chat, payment and error — and
  the notice itself stays
  readable in its labelled
  surface, so the cue is a
  pointer, never the only copy
  of the news.

- **The Snapshot Shutter Sounds
  Like A Shutter** Taking a
  snapshot sounds the snapshot
  cue at the moment of capture,
  confirming the shot was taken
  without needing to watch the
  screen; a failed or cancelled
  capture does not borrow the
  shutter sound.

- **Unpacked Inventory Announces
  Itself Once** When inventory
  finishes unpacking, its cue
  sounds once from an app-wide
  tracker — even with the
  inventory window closed or
  hidden, and never doubled
  when several windows are open
  — so completion is known
  without keeping the window in
  front.

- **Epoch And Cues — Defects
  Named** Publishing the
  translation epoch before
  clearing, clearing outside
  the lock, a group notice or
  unpacked inventory announced
  by a borrowed or silent cue,
  a shutter sound for a capture
  that never happened, and the
  same completion cue doubled
  across windows are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells clear translation state
inside the lock and publish
the epoch last on reset and
close, and sound distinct
group-notice, snapshot and
inventory-unpacked cues, the
unpacked cue once app-wide
with windows closed or hidden
and no multi-window doubling;
re-queue drift. Status at
D943: Android epoch and Apple
cues landed, mac staged,
Windows/iOS spec-only, Android
cue parity unverified —
adoption is **unverified in-
app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.166 Queued chat and alert cues (D945)

Source: mirror cycle 745 —
Android queued chat only the
current session may remove
landed 33059635, Linux
OutboundChatQueuePolicy landed
770d6128, Windows T2423-T2432
spec, iOS queued-chat policy
spec with no outbound surface
yet, mac staged groupNotice;
Apple s1509 alert cue a11b8a61
and s1510 keywordAlert 5f392bd9
landed mid-leg. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: queue-design — ordering
and removal ownership named
explicitly, retry/flush policy
stated, tradeoffs quantified;
its streaming/DLQ machinery set
aside, this queue holds a
person's unsent words).

- **Only The Session That Queued
  It May Remove It** A queued
  chat entry can be taken out of
  the outbound queue only by the
  session that put it there; a
  later login, a reconnect, or
  another window sees the entry
  and leaves it standing, so
  unsent words are never quietly
  dropped by a session that did
  not write them.

- **Unknown Scope Waits, It
  Never Discards** When the queue
  cannot tell which conversation
  or grid an entry belongs to,
  it holds the entry and waits
  for the scope to become known
  instead of guessing a
  destination or throwing the
  message away; waiting is
  visible, loss is not an option.

- **The Queue Flushes Only While
  Connected** Queued chat drains
  only over a live connection,
  in the order it was written; a
  disconnect that has already
  been superseded by a newer
  session drains nothing and
  starts no competing reconnect,
  so one queue never speaks
  through two connections at once.

- **Alerts And Keyword Hits
  Sound Like Themselves** A
  general alert sounds the alert
  cue and a keyword match in
  incoming chat sounds the
  keyword-alert cue — two
  distinct sounds, each with its
  readable surface still in
  place, so the ear can tell an
  alert from a keyword hit
  without looking.

- **Queued Chat — Defects Named**
  Removing another session's
  queued entry, discarding a
  message whose scope is merely
  unknown, flushing over a dead
  or superseded connection, a
  superseded disconnect starting
  its own reconnect, and alert or
  keyword hits sharing one
  borrowed cue are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells let only the owning
session remove queued entries,
defer rather than discard on
unknown scope, flush only while
connected with a superseded
disconnect draining nothing and
starting no competing reconnect,
and sound distinct alert and
keyword-alert cues; re-queue
drift. Status at D945: Android
and Linux landed, Apple cues
landed, Windows/iOS spec-only,
mac staged — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.


### C.167 HTTP deadline (D947)

Source: mirror cycle 746 — Android
HTTP deadline counts IO queueing
plus eager TLS factory landed
16c53341 (4d898205 deterministic
waits, test-only), iOS
HttpDeadlinePolicy landed
223487b1, Linux finished its
timed-out c746 chunk in cycle 747
(4b6f2bf4), Windows T2443-T2452
spec, mac staged
MacHttpDeadline746. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: create-timeout —
one explicit budget per operation,
nested budgets coordinated rather
than restarted, the failure
carrying elapsed time and
operation name; its PHP component
machinery set aside, the budget
discipline is what carries).

- **The Clock Starts When The
Request Is Queued** An HTTP
deadline covers the whole wait,
including the time a request
spends queued for an IO slot
before anything reaches the wire;
a request that has already waited
out most of its budget fails on
time instead of starting late and
pretending the wait never
happened.

- **Secure Setup Is Ready Before
It Is Needed** The TLS factory is
built eagerly, ahead of the first
secure request, so connection
security setup is never
constructed inside a live
request's deadline; the first
HTTPS call spends its budget on
the grid, not on building its own
plumbing.

- **One Deadline, Named In The
Failure** Nested steps share the
one deadline they were handed
instead of each restarting the
clock, and when it expires the
failure names the operation and
how long it actually waited
against its limit, so a timeout
reads as a measured fact rather
than a shrug.

- **An Expired Attempt Gets No
Silent Second Life** When a
deadline expires that attempt is
over; any retry is a new, visible
attempt with its own fresh budget,
never a quiet extension of the old
one, so the wait a person sees is
the wait that was promised.

- **HTTP Deadline — Defects
Named** Starting the clock only
when the socket opens, treating
queue wait as free, building TLS
lazily inside the first secure
request, each nested step
resetting the deadline, and
silently extending or retrying an
expired attempt are defects.

App follow-up recorded for the
mirror loop: verify shipped shells
start the HTTP deadline at
queueing rather than socket-open,
build TLS eagerly ahead of the
first secure request, share one
budget across nested steps with
the failure naming operation and
elapsed-versus-limit, and never
silently extend or retry an
expired attempt; re-queue drift.
Status at D947: Android, iOS and
Linux landed, Windows spec-only,
mac staged — adoption is
**unverified in-app**, and the
live HUD/AO session remains queued
for Joe's PC/Android run.



### C.168 Touch distance (D949)

Source: mirror cycle 747 — Android
unknown RLVa touch distance distinct
from zero landed 4e9eea69 (65a426f4
stress-worker bounds and dce03e55
determinism hardening alongside), Apple
s1512/s1513 keyword router and settings
UI with Android verified already richer,
iOS SharedMediaTouchNoticePolicy staged,
Windows T2483-T2492 spec, mac staged.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: permissions — what the interface
shows and what the system enforces are
separate layers; hiding a figure must
never read as lifting the restriction,
and its commerce role machinery is set
aside).

- **Show The Limit Only When It Is Known** A blocked-touch notice names the RLVa
distance only when that limit is a
known, finite, non-negative number, so
the figure a person reads is a measured
restriction and not a placeholder
dressed as one.

- **Zero Is A Real Limit** A genuine limit of zero still renders as
0. It is a known answer with its own
meaning, never folded into the unknown
case just because it looks like an empty
value.

- **Unknown Gets No Invented Number** When the limit is missing, not a number,
infinite or negative, the notice says
touch is blocked without naming a
distance at all; unknown is never
coerced to 0 to fill the sentence.

- **The Same Rule In Every Language** The distance-free wording ships in all
11 locales alongside the numbered one,
and the unknown-is-not-zero rule governs
every numeric-limit notice, not only
this touch surface; omitting the figure
changes the wording, never the
restriction itself.

- **Touch Distance — Defects Named** Coercing an unknown limit to 0, hiding a
genuine zero, printing a missing,
infinite or negative distance, letting
the distance-free wording imply touch is
allowed, and translating only the
numbered variant are defects.

App follow-up recorded for the mirror
loop: verify shipped shells show a touch
distance only for a known finite non-
negative limit, render a genuine zero as
0, use distance-free wording for
missing, non-numeric, infinite or
negative limits in every locale, and
never let that wording imply touch is
allowed; re-queue drift. Status at D949:
Android landed, iOS and mac staged,
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.



### C.169 Keyword highlight (D951)

Source: mirror cycle 748 — Apple s1514/s1515
local-chat keyword highlight and badge
landed as the origin, Windows T2503-T2512
spec, Linux RLVa touch-distance landed
850bd871 alongside, mac and iOS staged. The
readout sits in Settings in both renderers,
five states, cyclable for review.
Verification lens applied (skill:
refactoring-ui — hierarchy through weight
and ground together, never colour alone; its
Tailwind machinery set aside).

- **The Match Stands Out In The Line** A keyword match in local chat is marked
where it sits in the message, with weight
and a ground shift together, so it reads at
a glance in any palette and never by colour
alone; the words themselves are left exactly
as sent.

- **The Badge Counts What Is Unseen** While local chat is off screen, its badge
counts the keyword matches not yet seen, and
that number agrees with the marked lines
waiting in the transcript; re-rendering or
reloading history never counts the same
match twice.

- **Seeing It Clears The Badge, Not The Mark** Opening local chat and seeing the matched
lines clears the badge, but the in-line mark
stays in the transcript so the match can
still be found when scrolling back.

- **Local Chat, Other People's Words** The highlight and badge belong to incoming
local-chat lines: your own messages never
trigger them, and a match in another surface
is handled by that surface's own cue, not
double-counted here.

- **Keyword Highlight — Defects Named** Marking by colour alone, a badge number that
disagrees with the marked lines, counting
one match twice on reload, your own words
triggering the badge, rewriting the message
text to show the mark, and clearing the in-
line mark when the badge clears are defects.

App follow-up recorded for the mirror loop:
verify shipped shells mark a local-chat
keyword match in the line with weight and
ground together, badge unseen matches with a
count that agrees with the marked lines and
never double-counts on reload, clear the
badge on seeing while keeping the mark, and
never trigger on your own words; re-queue
drift. Status at D951: Apple landed, Windows
spec-only, iOS and mac staged — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's PC/Android
run.



### C.170 Nearby name identity (D953)

Source: mirror cycle 749 — Android
230e827f hides nearby-chat sender names
under @shownames with self and objects
exempt, an alias unable to bypass, and a
localized fallback, IM/group/conference
unchanged and the transcript untouched;
mac staged MacNearbyChatName749 as the
identity form (replica 60/60, gated),
Windows searchable Preferences specced
alongside. The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: privacy-by-design — show the
least identity the gate allows, never
rewrite the stored record to hide a
name; its GDPR/CCPA machinery set
aside). This refines C.151/C.152: the
exemption is decided by who sent it,
not by which way the message travelled.

- **Self Is Who Sent It** Exemption follows identity: an incoming
echo whose sender id is yours stays
named, object senders stay named, and
other residents collapse to the
localized fallback while @shownames
hides names; an alias cannot bypass
the gate, and the announcer and
accessible controls read the same
decision.

- **A Blank Name Falls Back First** A blank, missing or whitespace-only
name uses the localized fallback before
any exemption is considered, even for
yourself or an object, so no empty
header appears and no name is invented
to fill it.

- **No Fallback-Named Link** While names are hidden, another
resident gets no inline-link
attribution at all, so there is no
clickable fallback name, tooltip or
context menu to leak or misattribute
the sender; the message body is
untouched.

- **Mention Completion Goes Quiet** While names are hidden, mention
completion returns no candidates on
any surface; the mask is display-only,
so transcript, ids and bodies stay as
stored and lifting @shownames restores
names on the next render.

- **Nearby Name Identity — Defects Named** Exempting by outgoing direction so
your own echo is masked, letting an
alias bypass the gate, showing a blank
self or object header, offering a
fallback-named link or tooltip,
suggesting mention candidates while
hidden, rewriting the transcript, and
letting the nearby rule change IM,
group or conference names are defects.

App follow-up recorded for the mirror
loop: verify shipped shells exempt self
by sender id (incoming echo included)
and objects, fall back first on blank
names, offer no fallback-named link,
tooltip or mention candidates while
hidden, keep announcer and accessible
controls on the same decision, and
leave transcript and IM/group/
conference names untouched; re-queue
drift. Status at D953: Android origin,
mac staged gated, Windows spec-only —
adoption is **unverified in-app**, and
the live HUD/AO session remains queued
for Joe's PC/Android run.



### C.171 Poser animation upload (D955)

Source: mirror cycle 750 — the poser
.anim validate-before-paid-upload
contract (Android c491b909 hardening,
Windows spec T2543–T2552, mac staged
MacPoserAnimUpload750, 24 checks);
settings search from the same cycle is
already C.100, and the Linux
keyword-alert cue refines C.169. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: file-uploads — never trust a
file extension or client type claim,
validate the contents; its
S3/presigned-URL machinery set aside).
Money moves last: checking a file is
always free, and only a file that
passed can be charged for.

- **Check The File Before Any L$ Moves** A poser .anim is parsed and checked locally first — structure, joints, duration and finite values, never the filename or extension alone — and a file that fails never reaches the paid upload step.

- **The Price Is Named Before It Is Taken** Only a validated animation shows its upload cost and asks for confirmation; cancelling there costs nothing, and no charge is taken for checking, rejecting or re-checking a file.

- **A Rejection Says What Failed** A failed check names the actual problem in plain words — truncated data, an unknown joint, a non-finite value — leaves the file and the pose untouched, and re-checking after a fix is free.

- **Your Pose Survives A Failed Upload** Whether validation or the upload itself fails, the posed joints and the local file stay as they were, so retrying never means re-posing, and a retry never charges twice for one animation.

- **Poser Animation Upload — Defects Named** Charging before validation, trusting the .anim extension instead of the contents, a generic failure with no named cause, losing the pose or file on failure, uploading despite a failed check, and charging again on retry are defects.

App follow-up recorded for the mirror
loop: verify shipped shells validate
.anim contents locally before any
charge, name the price only after
validation, give plain-word rejection
causes, preserve pose and file through
failure, and never double-charge a
retry; re-queue drift. Status at D955:
Android origin, Windows spec-only, mac
staged gated — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.172 External link launch (D957)

Source: mirror cycle 751 — the external
URL launch allowlist contract (pc
ExternalUrlPolicy origin, mac staged
MacExternalUrlLaunch751, 41 checks,
consume-only-on-success, multi-window
dedupe; the same cycle's alert cue is
already C.166 and region health is
already recorded). The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
forgiveness-confirmation-and-prevention
— match confirmation friction to
stakes, show the summary, keep a real
cancel path, never pre-select the
consequential action; its
type-to-confirm and re-authentication
tiers set aside as too heavy for
opening a link). Leaving the viewer is
a decision, never a side effect.

- **Only Known Schemes Leave The Viewer** An external link opens outside the viewer only when its scheme is on the allowlist; anything else is refused in place with the scheme named, never handed to the operating system to guess at.

- **The Destination Is Shown Before You Go** Before leaving, the prompt names the full destination so the decision is about where you are actually going; cancelling is always offered, nothing is pre-selected, and Escape or backing out opens nothing.

- **A Failed Open Keeps The Request** The pending link is consumed only when the external open succeeds; if the browser cannot be reached the request stays put with the failure named, so retrying does not mean hunting the link down again.

- **One Link, One Prompt, Every Window** The same external link arriving in several windows raises one prompt and opens once; answering it settles every copy, so no second window re-asks or double-opens behind the first.

- **External Link Launch — Defects Named** Opening a non-allowlisted scheme, hiding the destination behind link text, pre-selecting the open action, consuming the request on a failed open, and prompting or opening once per window are defects.

App follow-up recorded for the mirror
loop: verify shipped shells open only
allowlisted schemes, show the full
destination with a real cancel and no
pre-selected open, consume the request
only on a successful open, and dedupe
one link to one prompt across windows;
re-queue drift. Status at D957: pc
origin, mac staged gated — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.173 Minimap labels (D960)

Source: mirror cycle 752 — minimap
zoom/kind/ring model labels localized
(Apple s1520 7a24e974 origin, 12 keys
x11 locales; Windows spec T2593-T2602,
UNVERIFIED-ON-WINDOWS; the same cycle's
Android contracts remain queued). The
readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: axiom-accessibility — spoken
labels match visible labels, meaning
never carried by colour alone, stable
identity under relabelling; its
Apple-platform tooling set aside).
A label you can read is a label you
can hear.

- **Zoom Words Follow The Language** Close, Medium and Far resolve from the zoom identity at render time, so the picker, arrow-key selection and the spoken name all use the same localized word; the default stays Medium and no English model label reaches any surface.

- **Every Marker Kind Has A Word** You, friend, resident, party, ping and waypoint each carry a localized kind word in the marker's spoken label, so markers differ by more than colour; the kind word never leaks a name that name-hiding has withheld.

- **Rings Are Named By Who They Are, Not How Far** Whisper, chat and shout resolve by ring identity, never by matching a distance: a custom or rescaled ring keeps the label it was given and never inherits Chat just for sitting at twenty metres.

- **Switching Language Moves Nothing Else** A locale change re-renders picker, ring and marker labels in place while zoom, waypoint, markers and focus stay put, with no announcement flood; a missing translation falls back cleanly and never shows a raw key.

- **Minimap Labels \U00B7 Defects Named** An English label on any surface, a kind told by colour alone, a ring named by distance matching, a custom ring relabelled, a hidden name leaked by its kind word, identity derived from localized text, and a raw key shown on fallback are defects.

App follow-up recorded for the mirror
loop: verify shipped shells localize
zoom/kind/ring labels by identity with
spoken and visible words agreeing,
custom rings keep their supplied label,
kind words leak no hidden name, locale
switch preserves zoom/waypoint/focus
with clean fallback and no raw key;
re-queue drift. Status at D960: Apple
origin, Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.174 HUD anchor, freeze frame and search (D962)

Source: mirror cycle 753 — Linux landed
HudTouchPositionPolicy (255e18d9, record
ac456e95, D-C752-1..4); Android contracts
extracted for Freeze Frame, AppSearch tier
and water presets; macOS staged transcript
search (26 checks); iOS staged settings
search, already represented by the earlier
settings-search readout. The readout sits
in Settings in both renderers, five states,
cyclable for review. Verification lens
applied (skill: hud-system — the HUD lives
in its own screen-space layer above the
world, anchors independent of the camera;
its Godot machinery set aside). The HUD
lives in screen space; the camera never
moves it.

- **A HUD Touch Lands Where It Looks** A touch on a worn HUD is mapped through the HUD's anchor and the viewport aspect before it is tested, so the button under the finger is the button that fires on phone, tablet, foldable and desktop; letterbox and pillarbox offsets are accounted for, and resizing or folding keeps the HUD seated by its anchor instead of drifting with the scene camera.

- **Freeze Frame Holds The Scene, Not The Viewer** Freeze Frame stills the 3D scene for framing while HUDs, chat and controls stay live and reachable; the frozen state is named on screen so it never reads as a hang, and leaving it resumes from the same camera and seat with no jump.

- **Transcript Search Finds Without Rewriting** Searching a chat transcript counts and highlights matches in place, next and previous step through them with wrap named, and a no-match result says so plainly; the transcript itself, your scroll position and your focus are never rewritten by looking.

- **Presets And Tiers Say What They Change** A water preset previews by name before it applies and changes only the water it names, with a way back; an AppSearch tier states what it can and cannot reach before you rely on it, so a limited tier never silently pretends to have searched everything.

- **HUD Anchor / Freeze / Search · Defects Named** A HUD touch offset by aspect or letterboxing, a HUD drifting with the camera on resize, a frozen scene that also freezes chat or reads as a hang, a camera jump on resume, transcript search rewriting or losing your place, a preset changing unnamed settings, and a search tier silently claiming full coverage are defects.

App follow-up recorded for the mirror
loop: verify shipped shells map HUD touches
through anchor and aspect with letterbox
offsets accounted for on every form factor,
Freeze Frame stills only the scene with the
state named and resume jump-free, transcript
search counts/highlights in place without
rewriting or losing scroll/focus, presets
preview and change only what they name, and
search tiers state their reach; re-queue
drift. Status at D962: Linux origin for the
anchor policy, Android/macOS/iOS staged or
spec-only for the rest — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.175 Gesture load and touch notice (D964)

Source: mirror cycle 754 — Android landed the
gesture batch-load item+asset guard
(4e5eec5d); Windows spec'd it, macOS staged
the merge policy, Linux catch-up; iOS landed
the queued shared-media touch notice
(afaa2cbb). The readout sits in Settings in
both renderers, five states, cyclable for
review. Verification lens applied (skill:
touch-ui — 44pt iOS / 48dp Android touch
floors, never hover-dependent on touch;
its CLI/report machinery set aside). A
gesture is ready only when its item and
asset agree.

- **A Gesture Loads Whole Or Not At All** A gesture batch-load checks the inventory item and its animation asset together before anything becomes playable, so a missing or mismatched asset never leaves a half-loaded gesture that lists as ready and then fails when triggered; what could not load is named, and the rest of the batch still arrives.

- **Reloading Merges, It Never Doubles** Loading gestures again merges by identity instead of stacking duplicates: a gesture already loaded keeps its seat and its trigger, a changed one replaces its own entry, and the count shown is the count that will actually play.

- **Shared Media Says When It Can Be Touched** When shared media becomes touchable, the notice says so in plain words at the surface it affects, before the first tap lands somewhere unexpected; when touch is blocked or withdrawn, that is named too, so a dead tap never reads as the viewer ignoring you.

- **Notice And Controls Keep Their Touch Size** The touch notice and every control it offers keep the platform touch floor — 44pt on iOS, 48dp on Android — and never depend on hover, so the state can be read and acted on with a finger on every form factor, flip keypad included.

- **Gesture Load / Touch Notice · Defects Named** A gesture listed ready with its asset missing, a batch aborted by one bad item, duplicates after a reload, a count that disagrees with what plays, shared media becoming touchable silently, a blocked tap with no named reason, and a notice or control below the touch floor are defects.

App follow-up recorded for the mirror
loop: verify shipped shells guard gesture
batch-load on item+asset together with
failures named and the rest of the batch
arriving, merge reloads by identity without
duplicates, name shared-media touchability
changes at the affected surface, and keep
the notice and its controls at the platform
touch floor; re-queue drift. Status at
D964: Android origin for the guard, iOS
landed for the touch notice, other shells
staged or spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.176 Stream metadata and settings search (D966)

Source: mirror cycle 756 — Android landed
stream stale-metadata clearing (0e41149a),
Linux landed its StreamMetaStalePolicy,
iOS/macOS staged the parcel-audio reopen
policy, Windows spec'd it; Apple s1528/s1529
settings catalog/subtitle localisation was
audited with the Android subtitle/category
search gap spec'd. The readout sits in
Settings in both renderers, five states,
cyclable for review. Verification lens
applied (skill: ui-a11y — 44px touch
targets, keyboard reachability, clear
labels, no information by colour alone;
its StyleSeed machinery set aside). Old
words never outlive the stream they
describe.

- **When A Stream Ends, Its Words Go With It** Stopping a parcel stream, leaving its parcel, or switching to another stream clears the title, artist and now-playing words at once, so the previous place's song never sits under the new place's name.

- **A Reopened Stream Starts Honest** Reopening a stream waits for fresh metadata and says it is connecting, or that no title has arrived yet, instead of resurrecting the last title; a stream that cannot reopen names the failure and offers a retry.

- **Settings Search Reads The Small Print** Settings search matches the subtitle and the category as well as the title, so a setting can be found by what it does or where it lives, and every result names its category so two similar settings are never confused.

- **Search Keeps Your Place** Clearing a settings search, switching language, or following a result keeps focus and scroll where you left them; the search field and its clear control keep the 44px touch floor, carry a spoken label, and an empty result is named in words, never left blank or shown as a raw key.

- **Stream Metadata / Settings Search · Defects Named** A stale title surviving a stop, parcel change or stream switch, a reopened stream resurrecting old metadata, search that matches titles only, a result with no category, focus or scroll lost on clear or language switch, a sub-floor search control, and a blank or raw-key empty result are defects.

App follow-up recorded for the mirror
loop: verify shipped shells clear stream
metadata on stop, parcel change and stream
switch, reopen without resurrecting stale
titles and name failures with a retry, match
settings search on subtitle and category
with the category named on results, and keep
focus, scroll and the 44px floor through
clear and language switch; re-queue drift.
Status at D966: Android and Linux landed
for stale-metadata clearing, iOS/macOS
staged, Windows spec-only, settings
subtitle/category search still a gap on
some shells — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.177 Notecard embedded items (D968)

Source: mirror cycle 757 — Android landed
notecard embedded-marker ownership
(157b9324), Linux landed its
NotecardEmbeddedMarkerPolicy (6d0e54a8),
macOS staged the same contract, iOS staged
with append/remove unmirrored and a marker
base divergence (0xF700.. vs Android
0x100000) queued as its own slice, Windows
spec'd it. The readout sits in Settings in
both renderers, five states, cyclable for
review. Verification lens applied (skill:
ui-component-doc — document every variant
and state, examples self-contained; its
Medusa MDX machinery set aside). The marker
and its item are one thing, everywhere.

- **The Marker Belongs To The Item** An embedded marker in a notecard is the embedded item's place in the text, not a character to edit around: selecting, copying or deleting the marker acts on the item it stands for, and the item's name is what a reader sees and hears.

- **Adding And Removing Move Together** Embedding an item inserts its marker and the item as one act, and removing either removes both, so the text never points at an item that is not there and an item never hides in a notecard with no marker naming it.

- **One Marker, Every Shell** A marker resolves by the embedded item's identity, not by which shell wrote it: every shell writes the same marker encoding and reads markers written by the others, so a notecard opened anywhere shows the same embedded items in the same places.

- **A Broken Marker Says So** A marker whose item is missing, or an embedded item with no marker, is named in place as unavailable instead of vanishing silently; the surrounding text stays readable and saving never quietly drops the item.

- **Notecard Embeds · Defects Named** A marker editable as plain text, an append or remove that moves only half the pair, shells writing marker encodings the others cannot read, a missing item vanishing without a word, and a save that silently drops an embedded item are defects.

App follow-up recorded for the mirror
loop: verify shipped shells treat the
marker as the item (select/copy/delete act
on the item, its name spoken), move marker
and item together on append and remove,
write one shared marker encoding and read
each other's markers — closing the iOS
marker-base divergence — and name a missing
item in place without a save dropping it;
re-queue drift. Status at D968: Android
and Linux landed, macOS staged, iOS staged
with append/remove and the marker base
still open, Windows spec-only — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.


### C.178 Typing, toasts and far touch (D970)

Source: mirror cycle 758 — Android landed
IM typing-peer expiry and toast coalesce
identity, Apple localised the @fartouch
blocked-touch notice across eleven
languages, Linux landed its mirror
(ee4f6b9a), iOS and macOS staged the same
contract, Windows spec'd it (T2793-T2802).
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied (skill:
aria — status is a polite, atomic live
region, never a focus move; its widget
recipes set aside). A hint that outlives
its moment stops being a hint.

- **Typing Fades On Its Own** A typing hint belongs to the moment it was sent: if no fresh typing signal arrives within twenty seconds, the hint clears by itself, so nobody waits on a reply that was abandoned mid-thought, and the message itself arriving clears it at once.

- **Same Toast, Folded Into One** A repeat notice folds into the toast already on screen only when it is the same kind from the same source and that toast is still visible; anything else earns its own toast, and a folded repeat refreshes the one showing instead of stacking a twin beside it.

- **Too Far To Touch, Said Plainly** When a touch is blocked because the object is out of reach, the notice says so in the reader's own language: every shell carries the same wording in all eleven languages, and the refusal names distance as the reason rather than failing in silence.

- **Spoken Once, Never Stealing Focus** Typing hints, toasts and blocked-touch notices are status, not interruptions: each is announced politely and whole, a folded repeat is not announced again, and none of them moves focus away from what the reader is doing.

- **Typing & Toasts · Defects Named** A typing hint still showing long after the last signal, twin toasts for one repeated notice, folding across different kinds or sources, announcing a folded repeat again, a far-touch refusal in the wrong language or in silence, and any of these stealing focus are defects.

App follow-up recorded for the mirror
loop: verify shipped shells clear a typing
hint twenty seconds after the last signal
(and at once when the message lands), fold
a repeat toast only on matching kind and
source against a still-visible toast,
carry the far-touch refusal in all eleven
languages naming distance as the reason,
and announce each of these once, politely,
without moving focus; re-queue drift.
Status at D970: Android, Apple and Linux
landed, iOS and macOS staged, Windows
spec-only — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.179 Quick-reply toasts (D972)

Source: mirror cycle 759 — Android landed
the quick-reply toast decision policy
(ba92e5d2, pure decision layer, host wiring
still queued there), Linux landed its mirror
(222ee107), Windows spec'd the decision
(T2823-T2832), iOS and macOS staged the
neighbouring typing-expiry and toast-coalesce
slices; Apple's RLVa always-run notice
(e5c9e55c) was verified already covered on
Android, so it carries no design gap. The
readout sits in Settings in both renderers,
five states, cyclable for review.
Verification lens applied (skill:
push-notifications — grouping and threading
by conversation identity, never by display
text; its APNs/FCM machinery set aside).
The fastest reply is the one that never
needed a toast.

- **A Reply Toast Earns Its Place** A quick-reply toast is decided the moment a private, group or conference message arrives, from the state sampled then: it shows only in the foreground, only for someone else's fresh message, and only when that conversation is not already open, in a bubble, or muted.

- **Quiet When Quiet Is Right** Your own messages, do-not-disturb, notifications off, a muted or already-open conversation, and anything older than thirty seconds stay silent; in the background the notification path owns the alert, so a toast never double-alerts, and a slightly future timestamp is clock skew, not a reason to swallow a message.

- **Same Conversation, One Toast** A repeat folds into the toast already showing only when kind and conversation both match and it arrived within three seconds while that toast is still visible; identity is the conversation, never the wording, so identical text elsewhere is its own toast, and a repeat with nothing visible to fold into is shown fresh, never swallowed.

- **Two At Most, Ten Seconds Each** No more than two quick-reply toasts stand at once: a third evicts the oldest first, each lives ten seconds, and the clock pauses while the reply field has focus so a half-written answer is never timed out from under its writer.

- **Quick-Reply Toasts · Defects Named** A toast for your own message, one raised over do-not-disturb or a muted or open conversation, a background toast doubling the notification, folding by identical wording or across conversations, a repeat swallowed with nothing visible, a third toast stacking instead of evicting, and expiry running while a reply is being typed are defects.

App follow-up recorded for the mirror
loop: verify shipped shells decide a
quick-reply toast at arrival (foreground
only, never own/muted/open/bubble/stale,
background left to notifications), fold a
repeat only on matching kind and
conversation within three seconds against
a still-visible toast and re-show it
otherwise, cap two visible with oldest
evicted, and pause the ten-second expiry
while the reply field is focused; re-queue
drift. Status at D972: Android policy and
Linux landed, Windows spec-only, iOS and
macOS staged on neighbouring slices,
Android host wiring still queued —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for
Joe's PC/Android run.



### C.180 MCP connection block (D975)

Source: mirror cycle 760 — Android landed
the one-paste MCP connection block
(5070772f, replacing five separate copy
buttons, sensitive clipboard, strings in
eleven languages); Linux finished its
mirror in cycle 761 (d98ecfa1), iOS staged
the same policy, macOS staged the
neighbouring quick-reply stack, Windows
spec-only. The gesture-picker race fix in
the same cycle is Android threading, and
the quick-reply wiring is already C.179,
so neither carries a design gap. The
readout sits in Settings in both renderers,
five states, cyclable for review.
Verification lens applied (skill:
auditing-permission-ux — explain before
asking, name the denial reason, keep the
recovery path discoverable; its
notification-prompt machinery set aside).
A connection block should tell the truth before it asks to be trusted.

- **One Paste, Everything In It** One copy-paste connection block replaces five separate copy buttons: endpoint, Bearer token, relay details, fingerprint and the JSON an agent needs travel together, with how-to-connect steps written for whichever transport is live.

- **Not Ready Names Every Problem** A placeholder endpoint (blank, example.com, <wifi-ip>, your-relay or your-tunnel, in any case), a missing Bearer token, a relay with no relay token, or a stopped server makes the block say NOT READY YET and name every problem, while still including the values that are configured; READY appears only when no problem remains.

- **Only What The Transport Needs** The relay token line appears only for relay transport and the TLS SHA-256 fingerprint only when one is present; relay instructions describe the WebSocket plus relay-header envelope, direct instructions describe Streamable HTTP POST, and neither borrows the other's steps.

- **Tokens Only, Treated As Passwords** Only MCP tokens ever enter the block, never account or session credentials; its rules footer says MCP-enabled only, approval happens on the device, the kill switch revokes access, and the whole block is treated as a password, copied through the sensitive clipboard.

- **MCP Connection Block · Defects Named** READY over a placeholder endpoint, a missing token or a stopped server, a problem left unnamed, configured values withheld from a not-ready block, a relay token on a direct connection, an invented fingerprint, another transport's instructions, an account credential in the block, and a copy that skips the sensitive clipboard are defects.

App follow-up recorded for the mirror
loop: verify shipped shells with an MCP
surface offer one paste block, say NOT
READY YET naming every problem (placeholder
endpoint in any case, missing Bearer,
relay without its token, stopped server)
while still including configured values,
show READY only when none remain, include
the relay token only for relay transport
and the fingerprint only when present,
match how-to-connect to the live
transport, and never let account or
session credentials enter the block;
shells without an MCP surface invent
none; re-queue drift. Status at D975:
Android and Linux landed, iOS staged,
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.


### C.181 Local texture preview (D977)

Source: mirror cycle 761 — Android landed
camera/mic capture with local prim textures
(63fe0cde): a bounded, session-scoped,
client-only registry whose synthetic ids
sit in a reserved namespace and must never
be transmitted to the simulator in
ObjectImage or ModifyMaterialParams, a
zero-L$ face preview only. The same cycle's
quick-reply name gate is already C.179, its
MCP relay block extends C.180, and its
backup allowlist, motion-photo caps and
a11y localization carry no separate design
surface yet. The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: privacy-by-design — data
minimization, purpose limitation, privacy
as the default; its legal-framework
machinery set aside). A preview that only you can see should say so before you trust it.

- **Preview On Your Screen Only** A texture picked from this device, or captured with its camera, can dress a prim face in your own view for zero L$ — it is labelled a local preview, so you never mistake what only you see for what the region shows everyone else.

- **The Local Id Never Leaves** The preview carries a synthetic id from a reserved local namespace, and that id is never transmitted to the simulator in an object-image or material message; the wire keeps the real texture, or none, exactly as it was.

- **Bounded And Session-Scoped** Local previews live in a bounded registry for this session only: the cap is enforced before memory grows, ending the session ends the previews, and nothing local is silently promoted into your inventory or a saved outfit.

- **Applying For Real Is A Separate Act** Making the texture real is its own deliberate step — upload or choose an inventory asset, see any cost, and confirm — never a side effect of previewing, closing the picker, or the preview expiring.

- **Local Texture Preview · Defects Named** A local id sent to the simulator, a preview presented as if others could see it, an unbounded registry, a preview surviving its session as a real texture, a charge for a zero-L$ preview, and applying for real without its own confirmation are defects.

App follow-up recorded for the mirror
loop: verify shipped shells label a local
texture as a preview only its owner sees,
never transmit its reserved local id in
any object-image or material message, keep
the registry bounded and session-scoped
with no silent promotion to inventory or
outfit, charge nothing for the preview,
and make applying for real a separate
confirmed act with any cost shown;
re-queue drift. Status at D977: Android
landed, other shells spec/staged on
neighbouring slices — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.


### C.182 Unknown RLVa reach (D979)

Source: mirror cycle 762 — Android landed
unknown RLVa reach is not zero (a95f8c19):
the action sheet and object dialog route
their four touch/sit sites through shared
notice helpers, a known finite limit
(genuine 0 included) shows its localized
maximum distance, and a missing, negative
or non-finite limit uses the distance-free
localized notice instead of a fabricated
"max 0 m"; the sheet's hardcoded English
sit notice was localized in the same pass.
The same cycle's experience-owner backfill
race and spoken-readout preference registry
carry no separate design surface yet — the
registry rule (every persisted preference
registered, or backup silently drops it)
rides the app follow-up below. The readout
sits in Settings in both renderers, five
states, cyclable for review. Verification
lens applied (skill: plain-language — short
sentences, active voice, no jargon without
explanation). Say the number only when you
actually know it.

- **A Known Limit Says Its Number** When RLVa gives a real reach limit and blocks your touch or sit, the notice names that maximum distance in your own language, so you know how close you must get.

- **Zero Means Zero** A genuine limit of zero is a real limit, and the notice says so plainly. Zero is never quietly treated as unknown, and unknown is never dressed up as zero.

- **Unknown Never Becomes Zero** If the limit is missing, negative, or not a usable number, the notice drops the distance and says only that RLVa blocked the action. It never invents a maximum of 0 m.

- **Touch And Sit Speak The Same Way** The action sheet and the object dialog use the same words for touch and for sit, in your language every time — no surface keeps its own hardcoded English version.

- **Unknown RLVa Reach · Defects Named** Showing max 0 m for an unknown limit, hiding a genuine zero, naming a distance the viewer does not know, and one surface speaking a different language or rule from the others are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name a known
finite RLVa reach limit (genuine 0 included)
in the user's language on every touch/sit
surface, drop the distance entirely when
the limit is missing, negative or
non-finite, never show a fabricated
"max 0 m", keep no hardcoded-English
notice, and register every persisted
preference so backup/restore/reset cannot
silently skip it; re-queue drift. Status
at D979: Android landed, other shells
spec/staged on neighbouring slices —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for
Joe's PC/Android run.


### C.183 Radar unknown distance (D981)

Source: mirror cycle 763 — Android landed
the radar unknown-distance contract
(b03adaae: negative, NaN or infinite
distances are never in chat range and
never render as a distance chip, while a
genuine 0 m and the 20 m boundary are
preserved) and wearables publish only
after sync (c0f38f8f). The same cycle's
contrast containers and l10n pass carry
no separate readout here. The readout
sits in Settings in both renderers, five
states, cyclable for review. Verification
lens applied (skill: honesty — say plainly
what is not known; never dress an unknown
up as a measurement). Unknown is a state,
not a number.

- **Unknown Distance Stays Unknown** A person whose distance the viewer cannot measure is never shown as in chat range and never gets a distance chip. No number is better than a made-up one.

- **Zero And Twenty Still Count** A genuine 0 m is a real distance and stays 0 m, and someone exactly at the 20 m chat boundary is still in range. Guarding the unknown must not erase the known edges.

- **No Negative Chips** A negative, missing or non-finite distance never renders as '-5m', 'NaNm' or 'Infinitym' on radar, nearby lists or the map. The chip is dropped, the person is not.

- **Wearables Wait For Sync** Your worn items are published only after the outfit has actually synced. Until then the viewer says syncing, not worn — nobody is shown wearing a half-loaded outfit.

- **Radar Unknown Distance · Defects Named** An unknown distance counted as in chat range, a '-5m' or 'NaNm' chip, a genuine zero hidden, the 20 m boundary dropped, and wearables published before sync completes are defects.

App follow-up recorded for the mirror
loop: verify shipped shells never count a
negative, missing or non-finite radar
distance as in chat range, never render
it as a '-5m'/'NaNm'/'Infinitym' chip on
radar, nearby or map surfaces, preserve
a genuine 0 m and the inclusive 20 m
boundary, and publish wearables only
after outfit sync completes (syncing is
named until then); re-queue drift. Status
at D981: Android landed, iOS/mac staged
on the radar slice, Windows spec-only —
adoption is **unverified in-app**, and the
live HUD/AO session remains queued for
Joe's PC/Android run.


### C.184 Radar bearing (D983)

Source: mirror cycle 764 — Android landed
localized radar compass bearings
(8abded91: eight directions in eleven
locales, a non-finite bearing is null,
never north) and Apple landed the
snapshot-upload error exhaustive switch
(95f17191). The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: axiom-localization — one
localizable sentence with substitutions,
never glued fragments; semantic layout
mirrors for RTL, absolute compass
directions do not). Direction is spoken,
not assumed.

- **Eight Directions, Your Language** North, northeast, east, southeast, south, southwest, west and northwest are each named in your language — all eight directions in all eleven locales — so a radar summary never falls back to English abbreviations.

- **Unknown Bearing Is Not North** A missing or non-finite bearing drops the direction from the summary. It never defaults to north or 0°, and the person stays listed without a made-up heading.

- **One Sentence, Not Glued Fragments** The spoken summary is one localizable sentence carrying name, distance and bearing, so word order belongs to the translator. The layout may mirror for right-to-left languages; the compass does not — north stays north.

- **Every Snapshot Error Has A Name** Each snapshot-upload failure kind maps to its own plain message and next step, exhaustively. A kind the viewer does not know gets an honest generic failure, never a raw code, silence, or the wrong reason.

- **Radar Bearing · Defects Named** An English-only direction, an unknown bearing shown as north, a summary glued from fragments, a compass flipped by a right-to-left layout, and a snapshot error with no named message are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name all
eight compass directions in the user's
language on radar and accessibility
summaries, drop a missing or non-finite
bearing instead of defaulting to north,
carry name/distance/bearing in one
localizable sentence (compass absolute
under RTL layout mirroring), and map
every snapshot-upload error kind to its
own plain message with an honest generic
fallback; re-queue drift. Status at
D983: Android and Linux landed, mac
staged, Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.


### C.185 Radar detail & relay gate (D985)

Source: mirror cycle 765 — Android landed
localized 16-point radar bearings plus
avatar role labels (261c7255) and the MCP
relay unenveloped-frame token gate
(42e385c5); Linux landed 315a1e74, iOS/mac
staged, Windows spec T2993–T3002. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied (skill:
validating-authentication-implementations
— validate the credential before the
privileged act, fail closed, never log
or echo the secret). Finer detail, same
honesty; no token, no run.

- **Sixteen Points, Your Language** Radar bearings now resolve to sixteen compass points — north-northeast, east-northeast and the rest of the in-between headings included — each named in your language, so a finer heading is never rounded back to eight points or spelled as an English abbreviation.

- **Avatar Roles Named, Not Guessed** A person's role label comes from a typed value and is spoken in your language beside their name. When no role is known the label is simply absent — never inferred from a name, a group tag, or English fallback text.

- **Relay Frames Need The Token** An MCP relay frame that arrives without its envelope and token is refused whole, before any tool runs. The gate fails closed: a missing, malformed or mismatched token means nothing executes, however well-formed the request inside looks.

- **A Refusal That Leaks Nothing** The refusal says plainly that the frame was not accepted and how to reconnect with a fresh block. It never echoes the token, never confirms which part failed, and the token itself is never logged or shown on screen.

- **Radar Detail · Defects Named** A sixteen-point heading rounded to eight, an English abbreviation fallback, a role guessed from a name, an unenveloped relay frame executed anyway, and a refusal that echoes or logs the token are defects.

App follow-up recorded for the mirror
loop: verify shipped shells resolve radar
headings to sixteen localized compass
points without abbreviation fallback,
name avatar roles from typed values with
absent-when-unknown labels, refuse
unenveloped or token-mismatched MCP relay
frames whole before any tool runs, and
keep refusals plain without echoing,
confirming, logging or showing the token;
re-queue drift. Status at D985: Android
and Linux landed, iOS/mac staged, Windows
spec-only — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.186 People fallbacks (D987)

Source: mirror cycle 766 — Android landed
localized resident fallbacks plus Unfriend
in People screens (c719f72a, 3 keys × 11
locales, Add Friend string reused); Linux
landed 6885dfd5, iOS/mac staged, Windows
spec T3013–T3022. The readout sits in
Settings in both renderers, five states,
cyclable for review. Verification lens
applied (skill: i18n-localization — user-
facing strings behind translation keys,
never hardcoded, never concatenated, and
fallback wording chosen per meaning, not
per convenience). A name you don't know yet still reads like a person.

- **Unknown Name, Plain Word** When a person's name has not loaded yet, People shows the plain localized word for a resident in your language — never a blank row, a raw identifier, or English text hardcoded into the screen.

- **Hidden Name, Different Word** When names are hidden on purpose, the fallback is a deliberately different localized phrase — the equivalent of 'a resident' — so a privacy choice never reads the same as a name that simply has not arrived.

- **Unfriend Says So** Removing a friend is labelled Unfriend in your language, in the same plain words as the rest of People — the destructive action is never left in English while everything around it is translated.

- **Add Friend, One Wording** Add Friend reuses the one existing localized string everywhere it appears, rather than a second copy that could drift — one key, one translation, the same words on every surface.

- **People Fallbacks · Defects Named** A blank or identifier-only row, English fallback text, the hidden-name phrase reused for a merely unknown name (or the reverse), an untranslated Unfriend, and a duplicated Add Friend string are defects.

App follow-up recorded for the mirror
loop: verify shipped shells show the bare
localized resident word for an unknown
name, the distinct hidden-name phrase
when names are hidden, a translated
Unfriend, and one shared Add Friend
wording with no duplicate string; re-queue
drift. Status at D987: Android and Linux
landed, iOS/mac staged, Windows spec-only
— adoption is **unverified in-app**, and
the live HUD/AO session remains queued for
Joe's PC/Android run.


### C.187 Offline guards (D989)

Source: mirror cycle 767 — Android
609e42cc landed the disconnected
group-notice draft-preserving guard, the
parcel-search disconnected guard, and the
LiquidGlass software-canvas fallback, and
the cycle named the group-ban power-bit
defect (official 1<<51 vs Android 47 /
Apple 54 at the time); Linux landed
settings search 8862b51c, iOS/mac staged
the notice guard, Windows spec
T3043–T3052. The readout sits in Settings
in both renderers, five states, cyclable
for review. Verification lens applied
(skill: offline-first — pending writes
persist locally and survive, connectivity
state is shown honestly, and cached or
stale data is never presented as fresh;
its sync-queue machinery set aside).
Losing the connection should not lose your words.

- **Disconnected, Draft Kept** Sending a group notice while disconnected is refused in plain words and the draft you wrote is kept exactly as it is — never cleared, never silently queued as if it had been sent, ready to send when the connection returns.

- **Parcel Search Waits** A parcel search while disconnected does not run and does not dress old results up as fresh ones; your search words stay put and the surface says plainly that it is waiting for a connection.

- **Glass Falls Back, Still Legible** When the hardware canvas behind Liquid Glass is unavailable, the software-canvas fallback takes over with the same content and readable contrast — a plainer surface, never a blank or unreadable one.

- **Ban Power, One Bit** Group-ban power is the one official permission bit (1<<51) on every shell, so the admin surface shows Ban to exactly the people who hold it — a neighbouring bit neither grants it to the wrong people nor hides it from the right ones.

- **Offline Guards · Defects Named** A notice draft cleared or marked sent while disconnected, stale parcel results shown as fresh, a blank Liquid Glass surface with no software fallback, and a group-ban check on any bit other than 1<<51 are defects.

App follow-up recorded for the mirror
loop: verify shipped shells keep a
disconnected group-notice draft intact
and unsent, hold parcel search without
faking fresh results, fall back to a
legible software canvas for Liquid Glass,
and check group-ban power on 1<<51 only;
re-queue drift. Status at D989: Android
and Linux landed, iOS/mac staged, Windows
spec-only — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.188 Recovery order (D991)

Source: mirror cycle 768 — Android
a56dea42 landed voice ICE-failure
ordering (failure hook before the FAILED
state publishes; offline park re-checks
connectivity under its lock) and
capability publish ordering (derived
maturity/experience flags refresh before
capabilities publish); c700cbdd landed
search-index close generation, concurrent
cache-snapshot tolerance, and CLDR plural
resources (20 count strings, 11 locales);
Linux landed the overlay gate 4816a207
(radial/lens/quick-buy block locomotion),
iOS/mac staged voice-ICE recovery, Windows
cache-snapshot spec T3083–T3092. The
readout sits in Settings in both
renderers, six states, cyclable for
review. Verification lens applied (skill:
figure-ground-overlays-and-modals — an
open overlay is figure, the world beneath
is ground, and input follows that sorting;
its scrim/elevation recipes set aside).
Order is part of the interface: what the user sees must never race what the session knows.

- **Voice Parks, Then Rechecks** When voice connection setup fails while you are offline, recovery parks instead of spinning — and the moment connectivity returns it rechecks under the same lock, so a connection that came back mid-park goes straight to online recovery and never waits forever.

- **Derived Flags Before Capabilities** Account maturity and experience flags refresh before new grid capabilities are published, so no surface ever reads fresh capabilities beside stale derived flags.

- **Close Wins Over Queued Work** Closing the search index bumps a generation that queued work must match, so a job scheduled before a memory trim cannot reopen what was just closed; cache snapshots likewise tolerate entries vanishing mid-read instead of failing.

- **Overlay Open, Feet Still** While the radial menu, camera lens, or quick-buy overlay is open it owns the foreground and locomotion input is gated — you cannot walk, turn, or fly underneath an overlay you are still reading; closing it returns movement cleanly.

- **Counts Follow The Language** Count-bearing copy uses your language's plural rules — every quantity form the language actually has, chosen by the count itself, never a singular/plural pair picked by count equals one where the language needs more.

- **Recovery Order · Defects Named** Voice recovery parked after connectivity returned, capabilities published ahead of their derived flags, queued index work reopening a closed index, a cache snapshot failing on concurrent removal, locomotion moving you under an open overlay, and count copy ignoring plural rules are defects.

App follow-up recorded for the mirror
loop: verify shipped shells park voice
recovery offline with a connectivity
re-check, refresh derived flags before
publishing capabilities, generation-guard
queued index work against close, tolerate
concurrent cache removal, gate locomotion
under radial/lens/quick-buy overlays, and
use CLDR plural forms for count copy;
re-queue drift. Status at D991: Android
and Linux landed, iOS/mac staged, Windows
spec-only — adoption is **unverified
in-app**, and the live HUD/AO session
remains queued for Joe's PC/Android run.


### C.189 Reach & search guards (D993)

Source: mirror cycle 769 — the newest
Android delta (9069e366) was refactor-only,
extracting the upload grid capability pill
with markup, test tag and strings unchanged,
plus viewport test pins, so no new contract
came from it; queued parity advanced
instead. Linux landed the far-touch gate
89d5d402 (FarTouchGatePolicy, ctest
328/328); iOS/mac staged the parcel
resident search guard policy (replicas
8/8 and 132/132, UNVERIFIED-ON-APPLE);
Windows specced the upload-capability pill
T3103–T3112; Android re-verified the
group-ban bit still at 47 against the
official 51 (47 is visible-in-directory,
54 undefined), with the production cite to
re-check before any shell flips. The
readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied (skill:
fitts-law-touch-targets — the cycle control
keeps a 48px hit area, above the 44px
touch floor, and gated actions say why
instead of failing under the finger; its
thumb-reach recipes set aside).
A gate you can read beats a tap that silently does nothing.

- **Far Touch Says Why** Touching something beyond your reach is gated before it acts, and the reason is named in your language — never a silent tap that does nothing, and never an English-only refusal.

- **Parcel Search Waits Its Turn** Resident search on a parcel is guarded until its context is ready, so an unready search never presents itself as an empty parcel with nobody there.

- **Upload Pill Names The Capability** The upload capability pill says what this grid allows before you upload, and moving it into its own component changes neither its wording nor its meaning.

- **Ban Power, One Bit Only** Group-ban power is bit 51 alone: bit 47 only means visible in the directory and bit 54 is undefined, so neither grants a ban — and the production constant is cited before any shell flips.

- **Reach & Search Guards · Defects Named** A far touch failing silently or in English only, parcel resident search showing unready context as empty, an upload pill whose wording drifts when it moves, and ban power granted by bit 47 or 54 are defects.

App follow-up recorded for the mirror
loop: verify shipped shells gate far touch
with a localized reason, guard parcel
resident search until its context is
ready, keep the upload pill wording stable
through its extraction, and grant ban
power on bit 51 only with the production
cite checked; re-queue drift. Status at
D993: Linux landed, iOS/mac staged,
Android/Windows spec-only — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.


### C.190 Texture handoff (D995)

Source: mirror cycle 770 — Android
3251ceca retained a texture's raw data
across the inFlightRaw handoff; Linux
landed the same contract (e85b0182,
RawTextureHandoffPolicy, ctest 328/328);
iOS/mac staged it (TextureRawHandoffPolicy
and MacTextureRawHandoff770, replicas
24/24 and 119/119, UNVERIFIED-ON-APPLE);
Windows already had it spec'd (s1423) and
advanced its themed-surface queue
T3133–T3142 instead; Apple s1556 was
test-only, no gap. The cycle's ban-bit
cite (official 1<<51) is already recorded
at C.187/C.189 and is not repeated here.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied (skill:
image-loading — every load carries a
placeholder and a distinct error state,
the placeholder holds until the decoded
image paints, and caches are bounded and
released under memory pressure; its
Coil/SwiftUI machinery set aside).
Keep the bytes until the picture is on the wall, then let them go.

- **Raw Bytes Survive The Handoff** A texture's raw data is retained while it passes from download to decode, so bytes already fetched are never thrown away mid-flight and fetched a second time.

- **Placeholder Holds Until It Paints** The surface keeps its placeholder — or the texture already showing — until the decoded texture is ready to paint, so the handoff never flashes blank.

- **Retention Has An End** Once the handoff completes or fails, the retained raw copy is released; keeping every texture's raw bytes forever would grow memory without bound.

- **Failure Looks Like Failure** If decoding fails, the surface shows its error state instead of holding a loading placeholder forever, so a broken texture never reads as a slow one.

- **Texture Handoff · Defects Named** Raw bytes dropped across the handoff and refetched, a blank flash while decoding, raw copies retained without end, and a failed decode dressed as endless loading are defects.

App follow-up recorded for the mirror
loop: verify shipped shells retain raw
texture bytes across the download-to-decode
handoff without refetch, hold placeholder
or prior texture until the decoded texture
paints, release the raw copy when the
handoff ends either way, and show a
distinct error state on decode failure;
re-queue drift. Status at D995: Android
origin, Linux landed, iOS/mac staged,
Windows spec-only — adoption is
**unverified in-app**, and the live HUD/AO
session remains queued for Joe's
PC/Android run.

### C.191 Radial reach (D997)

Source: mirror cycle 771 — Android
c8428a69 announced the RLVa max distance
on radial TOUCH/SIT slices (unknown limit
distance-free, never 0m); Linux landed
the same contract (12665507,
RadialPieSlicePolicy); mac staged it
gated, Windows spec'd it (T3163–T3172),
iOS staged the cycle's ban-bit flip
(54->51), already recorded at C.187/C.189
and not repeated here. The readout sits
in Settings in both renderers, five
states, cyclable for review. Verification
lens applied (skill: ui-a11y — no
information by colour alone, visible
labels, keyboard reachability, targets
at least 44px; its StyleSeed machinery
set aside).
A greyed slice owes you the reason, in words you can hear.

- **Blocked Slice Names The Action** When RLVa blocks a radial TOUCH or SIT slice, the slice says which action is blocked instead of silently greying out, so the refusal is never a mystery.

- **Known Limit Says Its Number** When the reach limit is known, the announcement names the maximum distance, so you know how much closer you need to be.

- **Unknown Limit Says No Number** When the limit is unknown, the announcement stays distance-free and never invents a figure or pretends the limit was 0m.

- **Announced, Not Just Dimmed** The blocked state is announced in words a screen reader can speak, not carried by dimming or colour alone, and the slice stays reachable to hear why.

- **Radial Reach · Defects Named** A blocked slice that greys out silently, a known limit withheld, an unknown limit dressed as 0m, and a refusal carried by colour alone are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name the
blocked radial action, announce the max
distance when known, stay distance-free
(never 0m) when unknown, and announce in
words rather than dimming alone; re-queue
drift. Status at D997: Android origin,
Linux landed, mac staged, Windows
spec-only, iOS ban-bit staged — adoption
is **unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.192 Bearing & queued sit (D999)

Source: mirror cycle 772 — Android
66bcaac7 made a same-position bearing
unknown, never North; af0bbf05 queued a
ground-sit asked for during teleport;
403ffa68 gated post-processing on the
software-GL path. Linux landed the
bearing contract (d8080a58,
SamePositionBearingPolicy), iOS/mac
staged it, Windows spec'd the queued
sit (T3193–T3202), Android is origin.
The readout sits in Settings in both
renderers, five states, cyclable for
review. Verification lens applied
(skill: state-machine — every state and
transition named explicitly, no implicit
fallthrough; its Godot machinery set
aside). Unknown is a state of its own,
never a zero in disguise.

- **Same Spot, No Bearing** When a target sits at your exact position there is no direction to it, so the bearing reads unknown — never North, never 0°, because zero is a real heading.

- **North Only When North** A target genuinely due north of you still reads North at 0°; unknown and north are different states and are never shown as each other.

- **Sit Waits Out The Teleport** A ground-sit asked for mid-teleport is queued and named as waiting, then taken on arrival — not dropped, and not attempted while you are between places.

- **Software GL Gate Is Named** When post-processing is gated off on a software-GL path, the surface says the gate is why, instead of leaving a silently missing effect.

- **Bearing & Queued Sit · Defects Named** Same-position shown as North, unknown collapsed into 0°, a queued sit dropped or fired mid-teleport, and a software-GL gate with no named reason are defects.

App follow-up recorded for the mirror
loop: verify shipped shells read a
same-position bearing as unknown (never
North/0°) while genuine north still
reads North, queue and name a
mid-teleport ground-sit and take it on
arrival, and name the software-GL post
gate where it applies; re-queue drift.
Status at D999: Android origin, Linux
landed (bearing), iOS/mac staged,
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for Joe's
PC/Android run.

### C.193 Land powers & PiP (D1001)

Source: mirror cycle 773 — Android
db170a0e put land powers on the
official GP_LAND_* bits, b0c590f1
refined the ground-sit, 66fab065
added CPU skinning on software GLES,
and 03008bcd moved the PiP toggle to
World Tools. iOS landed ban/parcel
bits (cbe871a8), Linux the ban bit
(bebb8c34), mac staged parcel powers,
Windows spec'd AO reconnect
(T3223–T3232). The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
permissions — a UI lock is cosmetic
unless the real permission agrees,
and read-only-visible is a different
choice from hidden; its Crystallize
machinery set aside). A locked
control you can see and question
beats one that vanished.

- **Land Powers Follow The Official Bits** Each land action is enabled only when its own official GP_LAND_* power bit is set; a missing bit leaves the control visible but locked with the reason named, never silently hidden and never enabled on a neighbouring bit.

- **PiP Lives In World Tools** The picture-in-picture toggle has one home, in World Tools beside the other world controls; it is not duplicated in Settings, so its state can never disagree with itself.

- **Ground Sit, Refined In Place** The refined ground-sit keeps the same control and seat; the refinement changes how the sit is taken, not where you ask for it, and standing back up stays one action.

- **CPU Skinning Is Named, Not Silent** On a software-GLES path where GPU skinning is unavailable, avatars skin on the CPU and the surface names that path, instead of quietly degrading with no reason given.

- **Land & PiP · Defects Named** A land action enabled without its bit, a locked control with no reason, a second PiP toggle that can disagree, and silent CPU skinning are defects.

App follow-up recorded for the mirror
loop: verify shipped shells enable
each land action only on its own
GP_LAND_* bit with locked controls
visible and reasoned, keep the PiP
toggle solely in World Tools, keep
the refined ground-sit on its
existing control, and name CPU
skinning on software-GLES paths;
re-queue drift. Status at D1001:
Android origin, iOS/Linux landed
(bits), mac staged, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.194 Swim posture (D1003)

Source: mirror cycle 774 — Android
11fbea72 fixed the swim TOCTOU (a
stale writer must not resurrect
swimming after a sit), 6313d525
localized the PiP label, and
b0a1c1b5 gated shadows on software
GLES. Linux landed the shadow gate
(7245e675), iOS/mac staged the swim
guard, Windows spec'd the shadow
gate (T3253–T3262). The readout sits
in Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
compose-state-holder-ui-split — the
state holder owns the value and its
writers, the UI renders a plain
immutable state; its Compose
machinery set aside). One posture,
one writer of record; the surface
only renders it.

- **Swimming Follows The Water** Posture is one value held in one place: entering water sets swimming, leaving clears it, and every surface renders that same value instead of keeping its own copy.

- **Sitting Ends Swimming, And It Stays Ended** A stale writer that read the old posture must not resurrect swimming after you sit; the newest posture wins, so the AO, the HUD and the status line can never disagree about what your body is doing.

- **PiP Labels Speak Your Language** The picture-in-picture label is localized like every other control, with the same wording wherever it appears, never a hardcoded English string left behind in one surface.

- **Shadows Name The Software-GLES Gate** Where software GLES cannot carry shadows, the gate is named in the graphics surface with its reason, instead of shadows quietly vanishing with no explanation.

- **Swim Posture · Defects Named** Swimming resurrected after a sit, two surfaces showing different postures, an unlocalized PiP label, and shadows dropped without a named gate are defects.

App follow-up recorded for the mirror
loop: verify shipped shells keep one
posture value with the newest writer
winning (no swimming resurrected
after a sit), localize the PiP label
everywhere it appears, and name the
software-GLES shadow gate with its
reason; re-queue drift. Status at
D1003: Android origin, Linux landed
(shadow gate), iOS/mac staged,
Windows spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.195 Notification count & offscreen gate (D1005)

Source: mirror cycle 775 — Android
2303a5b8 made the unread count a
derived flow over the notification
list under one lock (expiry clears
agent, list and DND together) and
ordered teleport swim refresh before
publishing the arrival position;
29484160 gated the offscreen passes
(sky IBL, water refraction, planar
mirror) on software GLES with
release decisions reading the
effective value; 22b809a7 gated
static instancing on the
vertex-uniform cap. Linux landed
its offscreen gate (66637844),
iOS landed c765 radar elevation,
mac staged the unread-count
presentation, Windows spec'd its
catch-up. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
validate-counts — the source list is
authoritative and every derived
count must match it, drift flagged
with its location; its manifest
machinery set aside).

- **The List Is The Count** The unread badge is derived from the notification list itself, never kept as a separate counter that can drift; a refresh that changes nothing re-announces nothing.

- **One Change, Whole Change** Adding, restoring, expiring and persisting notifications happen as one locked transition, and expiry clears the agent, the list and do-not-disturb together, so the badge never shows a half-expired state.

- **Releases Read The Effective Value** On software GLES, sky reflections, water refraction and the planar mirror follow the gated effective setting, not the raw toggle, and their fallbacks are named instead of the passes quietly vanishing.

- **Instancing Falls Back, Prims Stay** When the vertex-uniform cap is too small for static instancing, instancing turns off and prims render individually, instead of vanishing or drawing corrupt.

- **Notification Count & Offscreen Gate · Defects Named** A separate counter drifting from the list, a half-expired notification state, offscreen targets released on the raw setting, and instancing assumed where the cap forbids it are defects.

App follow-up recorded for the mirror
loop: verify shipped shells derive
the unread count from the list with
atomic mutate/restore/expire/persist,
read effective gated values for
offscreen release decisions, and
fall back to individual prims where
instancing is unsupported; re-queue
drift. Status at D1005: Android
origin, Linux landed (offscreen
gate), iOS landed (radar elevation),
mac staged, Windows spec-only —
adoption is **unverified in-app**,
and the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.196 Effective graphics & radar elevation (D1007)

Source: mirror cycle 776 — Android
83b9b427 gated anisotropy and HDR
to LOW on software GLES through
effective-value accessors; radar
elevation badge wiring followed on
mac (staged) and Windows (spec);
iOS e81a7139 landed the People
resident fallback with RLVa
@shownames; Linux 413a7d6b landed
the skinning/instancing gate
policy. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
color-accessibility-and-mode — a
status badge must never be carried
by colour alone; pair direction
with words and numbers, and keep
text pairs at AA contrast; its
palette machinery set aside).

- **The Effective Value Is The Setting** On software GLES, anisotropy and HDR resolve to LOW through one effective-value gate; the control shows that gated result with its reason, never the raw request as if it were live.

- **Elevation Reads In Words** The radar elevation badge pairs its direction mark with a signed height in words and numbers, so above, level and below never depend on colour alone.

- **A Missing Record Still Has A Name** When a People resident record is missing, the fallback name stands in its place and @shownames is honoured, instead of a blank row or a raw key.

- **Skinning And Instancing Gate Together** Where the device caps forbid GPU skinning or instancing, both fall back through one named gate and the surface says so, rather than avatars or prims quietly degrading.

- **Effective Graphics & Radar Elevation · Defects Named** A raw anisotropy or HDR request shown as live on software GLES, an elevation badge carried by colour alone, a blank People row for a missing resident, and an unnamed skinning or instancing fallback are defects.

App follow-up recorded for the mirror
loop: verify shipped shells show
the gated anisotropy/HDR effective
value with its reason on software
GLES, pair radar elevation with
signed words, keep a fallback name
for missing People residents with
@shownames honoured, and name the
skinning/instancing fallback;
re-queue drift. Status at D1007:
Android origin, iOS and Linux
landed, mac staged, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.

### C.197 Pending applies & embedded names (D1009)

Source: mirror cycle 778 — Android
23437bc7 capped the software-GL
render surface at 720; Apple
db9c8a25 fixed notecard CRLF
embedded names and s1571 landed
https grid-apply with EEP pending,
announcement trim and the pt-BR
autonym; iOS 8c4211ab landed the
group-notice send guard; Linux
f95bb81c landed the ground-sit
teleport queue (already read out
at D999). Mirror cycle 777 carried
no new user-facing contract —
gradle verification only, its PiP
and notification-atomicity pieces
already read out at D1001/D1005 —
so intake resumes at 778. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill:
feedback-loop-states-and-latency —
pending is a visible state, the
trigger is held against re-submit,
and success or a specific error
replaces pending in place; its
spinner/skeleton machinery set
aside).

- **The Surface Cap Is Named** On software GL the render surface runs capped at 720; the setting shows that cap as the live limit, so a softer image reads as a named ceiling rather than a broken quality choice.

- **Embedded Names Survive CRLF** A notecard's embedded item names read identically whether its lines end in LF or CRLF; the name on screen is the name stored, with no stray carriage return eating its tail.

- **Pending Is A Visible State** Applying a grid environment over https shows pending in place — the trigger is held against a second submit and the current sky stays until the apply lands, then success or a specific error takes pending's place. Announcements are trimmed before they are shown, and a language names itself: pt-BR reads Português.

- **A Group Notice Sends Once** The send guard holds while a group notice is in flight, so a double tap cannot post it twice; a failure keeps the draft in place and says why, ready to retry.

- **Pending Applies & Embedded Names · Defects Named** A hidden surface cap, a CRLF notecard losing an embedded name, an invisible or re-submittable pending apply, an untrimmed announcement, a language named in English instead of its autonym, and a double-sent group notice are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name the
software-GL surface cap as the live
limit, read CRLF notecard embedded
names intact, show EEP/grid apply
pending in place with the trigger
held and announcements trimmed with
autonyms, and hold the group-notice
send guard against double-posts;
re-queue drift. Status at D1009:
Android and Apple origins, iOS and
Linux landed, mac staged, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.198 Cap, cache & leave guards (D1011)

Source: mirror cycles 779–780 —
779 expired without recorded
results and was superseded by
780, so its contracts are taken
from the 780 close: Android
2832a7d3 moved the software-GL
surface cap 720 to 480 and
e1b8bcb9 tracked the
deleteCustomGrid cache job to an
idle barrier; Apple s1576 audited
the finishLeave identity guard;
Linux 81d56ebe landed software-GL
surface pacing (cap plus 24 FPS,
still at the older 720 at that
close — the 480 follow-up is
c781, not claimed here). This
supersedes D1009's 720 figure:
480 is the current named cap.
The readout sits in Settings in
both renderers, five states,
cyclable for review. Verification
lens applied (skill: ui-a11y —
status in words, never colour
alone; 48px target, keyboard
reachability, labelled region and
status role).

- **The Cap Moved, And Says So** The software-GL render surface cap is now 480, down from 720; Settings names 480 as the live limit, so the softer image is explained by the current ceiling, never by a stale 720 label.

- **Deleting A Grid Waits For Its Cache** Deleting a custom grid tracks its cache job and does not report the grid gone until that cache work is idle; the row stays in a named deleting state instead of vanishing while files are still being cleared.

- **Only This Call Can Finish Leaving** Finishing a voice leave is identity-checked: a late completion from an earlier call cannot tear down the call that replaced it, and the current call's controls stay live until its own leave finishes.

- **Software-GL Pacing Is Named** On software GL the surface is paced as well as capped, and that pacing is shown as a deliberate limit; a steadier, slower frame rate reads as the named mode, not as unexplained stutter.

- **Cap, Cache & Leave Guards · Defects Named** A stale 720 cap label after the move to 480, a custom grid reported deleted while its cache job still runs, a late voice-leave completion closing a newer call, and unnamed software-GL pacing are defects.

App follow-up recorded for the mirror
loop: verify shipped shells name
480 (not 720) as the software-GL
cap, hold custom-grid deletion in
a named state until its cache job
is idle, identity-check voice
finishLeave so a stale completion
cannot close a newer call, and
name software-GL pacing; re-queue
drift. Status at D1011: Android
and Apple origins, iOS and Linux
landed, mac staged, Windows
spec-only — adoption is
**unverified in-app**, and the live
HUD/AO session remains queued for
Joe's PC/Android run.


### C.199 Cap parity, PiP & modal race (D1013)

Source: mirror cycle 781 —
Linux 09152159 landed the
software-GL cap at 480,
superseding its older 720
(D-C781-1..4, ctest 328/328);
iOS d193a3d4 wired the c777
picture-in-picture placement
(cap480 not applicable on
Metal); macOS staged
MacPipGroundSitCap781
(PiP / ground-sit / cap480,
27/27 replica) behind the
G-685-mac-1 gate, zero push;
Windows specced the s1574
modal preemption / persist
race (T3473-T3482) under its
flag; Android was spec-only.
This closes D1011's owed 480
follow-up on Linux. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: gluestack-accessibility
— status announced in words,
never colour alone; labelled
region and status role,
keyboard-operable control,
44px-plus target; its
gluestack component machinery
set aside).

- **The Cap Agrees Everywhere It Is Named** Linux now caps the software-GL surface at 480 too, superseding its older 720, so every shell that names the limit names the same 480; a softer image is explained once, the same way, on each platform.

- **Picture-In-Picture Lands Where It Was Placed** The iOS picture-in-picture placement is wired, so the small window opens in its placed seat instead of a default corner; where it sits is part of the design, not an accident of launch order.

- **A Newer Modal Wins, And Stays Won** When a modal preempts another, the newer one owns the screen and the persisted state follows it; the preempted modal does not come back on relaunch as if it had never been replaced.

- **Staged Is Not Shipped, And Says So** The macOS picture-in-picture, ground-sit and cap work is staged behind its gate, not landed; Settings and release notes must not claim it live until the gate clears and it actually ships.

- **Cap Parity, PiP & Modal Race · Defects Named** A shell still naming 720 after the move to 480, picture-in-picture opening in a default seat instead of its placed one, a preempted modal resurrecting from persisted state, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name 480 (Linux
included, no 720 survivor),
open picture-in-picture in its
placed seat, keep a preempted
modal replaced across
relaunch, and never describe
staged macOS work as shipped;
re-queue drift. Status at
D1013: Linux and iOS landed,
macOS staged, Windows and
Android spec-only — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.


### C.200 Shader warmup, PiP default & resampling (D1015)

Source: mirror cycle 782 —
Android 949629da landed the
software-GLES shader-variant
warmup gate with gated mask
stripping; Apple s1578 read
the persisted PiP setting
through the World Tools
placement policy (key
`picture_in_picture_enabled`,
default `false`, unchanged)
and s1579 fixed resampler
rounding to nearest; Android
resampler parity was specced
with vectors, not yet landed;
the cycle closed by recovery
with iOS/mac staged, Linux
cancelled incomplete, and
Android/Windows spec-only.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: accessibility-operable
— everything operable by
keyboard as well as pointer,
visible focus, adequate
target size, status in words;
its modal/dropdown machinery
set aside).

- **Software Rendering Skips The Warmup** On a software OpenGL ES renderer the eager shader-variant warmup is skipped entirely, so a slow first frame is not made slower compiling variants that may never be drawn; Vulkan and real GPUs keep the warmup.

- **Off Means Its Variants Go Too** Where warmup does run, turning shadows off strips the shadow and VSM variant bits and turning skinning off strips the skinning bit, while reflections, fog and lighting stay as set; the warmed set matches the settings shown.

- **Picture-In-Picture Starts Off** Picture-in-picture is off by default and its saved setting keeps the same key and default through the placement policy, so the small window appears only after the resident turns it on.

- **Resampling Rounds, It Does Not Truncate** Rescaled audio rounds to the nearest frame instead of flooring, so an exact duration keeps its last frame — 480 frames at 48 kHz becomes 441 at 44.1 kHz, never 440.

- **Shader Warmup, PiP Default & Resampling · Defects Named** Warming shader variants on a software renderer, warming shadow or skinning variants the settings have off, picture-in-picture appearing before it is enabled, and resampling that floors an exact duration a frame short are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells skip eager warmup on
software GLES, strip gated
shadow/skinning variant bits,
keep picture-in-picture off
by default under its saved
key, and round resampling to
nearest (Android parity still
owed at D1015); re-queue drift.
Status at D1015: Android
warmup gate and Apple PiP/
resampler landed, other shells
staged or spec-only — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.


### C.201 Inventory callbacks & PiP chip (D1017)

Source: mirror cycle 784
(cycle 783 never completed
and was superseded by 784) —
Android ba431848 set the
inventory callback-ID
single-allocator and
transaction-guard contract;
iOS 668eb445 landed the
picture-in-picture chip
localisation across eleven
locales; macOS staged its
callback-match replica behind
its gate and Android/Windows
were spec-only that cycle.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: radix-ui-design-system
— behaviour carries the
accessibility: keyboard
operation, visible focus,
labelled region and status,
adequate target; its Radix
primitive machinery set aside,
this mockup ships no Radix).

- **One Allocator Hands Out Callback IDs** Every inventory callback id comes from a single allocator, so two in-flight inventory transactions can never be handed the same id and answer each other.

- **A Callback Must Match Its Transaction** A returning inventory callback is accepted only when its id matches the transaction still waiting for it; a stale or mismatched reply changes nothing on screen.

- **The PiP Chip Speaks The Resident's Language** The picture-in-picture chip label is localised across all eleven locales, so the small window names itself in the language the resident chose.

- **Staged And Spec-Only Stay Labelled** Work that is staged behind a gate or written as a specification is named that way; it is never presented as shipped until its shell actually lands it.

- **Inventory Callbacks & PiP Chip · Defects Named** Duplicate callback ids from separate allocators, a stale inventory reply landing on a newer transaction, an English-only PiP chip, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells allocate inventory
callback ids from one
allocator, accept only
callbacks matching their
waiting transaction, localise
the PiP chip in all eleven
locales, and never present
staged or spec-only work as
shipped; re-queue drift.
Status at D1017: iOS PiP chip
landed, macOS staged,
Android/Windows spec-only —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.


### C.202 Version roll & MCP clipboard (D1019)

Source: mirror cycle 785 —
Android 2e47cf01 rolled the
display version at 999 and
bb13eebb localised the MCP
clipboard notices (ten keys
across eleven locales);
Linux landed the version
roll, iOS and macOS staged
the clipboard wording, and
Android/Windows were
spec-only that cycle. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: axiom-localization —
one whole localised sentence
with substitution, never
fragments concatenated in
English word order, clean
fallback over a raw key; its
String Catalog machinery set
aside, this mockup ships no
catalog).

- **The Display Version Rolls At 999** The shown version counts 2.0.998, 2.0.999, then rolls to 2.1.0 — never 2.0.1000 — so the number a resident reads stays short and ordered.

- **MCP Copy Notices Speak Eleven Languages** Every MCP clipboard notice — what was copied and where it goes — is localised across all eleven locales, ten keys each, so copying a connection block never drops into English.

- **One Whole Sentence, Never Stitched** Each copy notice is one whole localised sentence with the copied item substituted in, never fragments joined in English word order, and a missing translation falls back cleanly — never a raw key.

- **Staged And Spec-Only Stay Labelled** Linux landed the version roll; the MCP clipboard wording is staged on iOS and macOS and spec-only elsewhere that cycle — named that way, never presented as shipped.

- **Version Roll & MCP Clipboard · Defects Named** Showing 2.0.1000, an English-only copy notice, a notice stitched from fragments, a raw localisation key on screen, and staged wording described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells roll the display
version 2.0.999 to 2.1.0,
localise every MCP copy
notice in all eleven locales
as one whole sentence, and
never present staged wording
as shipped; re-queue drift.
Status at D1019: Linux roll
landed, iOS/macOS clipboard
staged — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.


### C.203 Capability eviction & software-GLES gates (D1021)

Source: mirror cycle 786 —
Android NoCapability
cache-eviction (30bf10fb /
91fa4cf5) plus software-GLES
mipmap/GGX gates; Linux
landed the mipmap gate,
iOS and macOS staged the
eviction, Apple was
compile-only (s1589-90),
and Android/Windows were
spec-only that cycle. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: cache-evict — an
explicit eviction trigger,
no thundering-herd re-fetch
storm, tradeoffs named; its
infrastructure output kit
set aside).

- **A Missing Capability Is Not Cached Forever** When a grid capability is absent, its NoCapability entry is evicted rather than kept as a permanent negative, so a later session can ask again instead of inheriting a stale no.

- **Software Rendering Gates What It Cannot Do** On software GLES the mipmap and GGX paths are gated off up front, so the renderer degrades by decision instead of attempting work the software path cannot afford.

- **Eviction Without A Re-Fetch Storm** Evicting the negative entry re-opens the question once, in order — it never turns into every surface re-asking at the same moment.

- **Landed, Staged And Spec-Only Stay Labelled** Linux landed the mipmap gate; iOS and macOS staged the eviction, Apple was compile-only that cycle, and Android and Windows were spec-only — named that way, never presented as shipped.

- **Capability Eviction & Software Gates · Defects Named** A permanent cached no, software GLES attempting gated mipmap or GGX work, an eviction that triggers a re-fetch storm, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells evict NoCapability
entries instead of caching a
permanent no, gate mipmap
and GGX on software GLES,
and never present staged or
spec-only work as shipped;
re-queue drift.
Status at D1021: Linux
mipmap gate landed, iOS/
macOS eviction staged —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.


### C.204 Appearance sync superseding (D1023)

Source: mirror cycle 787 —
Android immediate appearance
sync superseding the in-flight
mutation schedule via
syncEpoch (95c03b42); Linux
landed the mirror, macOS
staged it, Windows was
spec-only, and iOS was queued
with no scheduler yet, though
its MeshLod transient-
capability eviction landed
(54d5b3e8). The readout sits
in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: stale-detector —
classify by freshness, stale
work is dropped rather than
kept; its Yuque knowledge-base
machinery set aside).

- **An Immediate Sync Supersedes The Scheduled One** When appearance changes now, the immediate sync replaces the in-flight mutation schedule instead of queueing behind it, so the newest look is the one that goes out — once.

- **The Epoch Decides What Is Stale** Every appearance sync carries its syncEpoch; work scheduled under an older epoch is stale on arrival and dropped, never applied over a newer look.

- **No Duplicate Empty Sync Is Shown** The superseded schedule leaves nothing behind to announce: no second empty sync, no flicker of the old look, and no progress shown for work that will not run.

- **Landed, Staged And Queued Stay Labelled** Android landed immediate-sync superseding and Linux mirrored it; macOS staged it, Windows was spec-only, and iOS was queued with no scheduler yet, though its MeshLod transient-capability eviction landed — named that way, never presented as shipped.

- **Appearance Sync Superseding · Defects Named** A duplicate empty sync shown after superseding, a stale-epoch schedule applied over a newer look, the old appearance flickering back, and staged or queued work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells supersede an in-flight
appearance schedule on an
immediate sync by syncEpoch,
show no duplicate empty sync,
and never present staged or
queued work as shipped;
re-queue drift.
Status at D1023: Android and
Linux landed, macOS staged,
iOS queued — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.205 EEP slider & local-region clipboard labels (D1025)

Source: mirror cycle 788 —
Android EEP slider +
local-region clipboard
localisation, 34 keys across
eleven locales (5cea9ecc);
Linux landed the mirror
(d774945a), iOS and macOS
staged it, Windows was
spec-only, and Apple's
classified-detail identity
was specced for Windows.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: intl — never hardcode
user-facing text, locale
comes from state, never
concatenate fragments; its
Astro/CMS machinery set
aside).

- **EEP Slider Labels Speak The User's Language** The EEP slider's labels are localised as whole strings in eleven locales — thirty-four keys in all — so the control reads in the user's language, never hardcoded English stitched around a value.

- **Local-Region Clipboard Names What It Copies** Copying from the local region confirms what kind of thing was copied, in the same localised wording, so the confirmation is clear without showing the copied content itself.

- **A Sensitive Invite Is Never Echoed Back** When the copied item is a sensitive invite, the notice names only that an invite was copied — the invite itself is never echoed into the confirmation, a log, or a label.

- **Landed, Staged And Spec Stay Labelled** Android landed the EEP slider and local-region clipboard localisation and Linux mirrored it; iOS and macOS staged it, Windows was spec-only, and Apple's classified-detail identity was specced for Windows — named that way, never presented as shipped.

- **EEP & Clipboard Labels · Defects Named** An English-only slider label, a raw localisation key, fragments concatenated in English word order, a sensitive invite echoed back, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells localise EEP slider and
local-region clipboard labels
as whole strings in eleven
locales, never echo a
sensitive invite, and never
present staged or spec-only
work as shipped; re-queue
drift.
Status at D1025: Android and
Linux landed, iOS and macOS
staged, Windows spec-only —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.206 Region-restart unnamed-landmark fallback (D1027)

Source: mirror cycle 789 —
Android region-restart
unnamed-landmark fallback
localisation, one key across
eleven locales (119df818);
iOS landed the mirror
(b4a4c629, trim-or-fallback
display label), Linux landed
its policy (803938bd),
macOS staged it, and Windows
was spec-only, with the
sell-land entry specced
separately. The readout sits
in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: check-fallback-
strategy — a fallback must
be a meaningful default,
never an empty surface; its
PHP/cache machinery set
aside).

- **An Unnamed Landmark Never Shows As A Blank Row** When a region-restart evacuation landmark carries no name, its row shows a localised fallback label instead of empty space, so the destination stays readable and selectable under pressure.

- **A Real Name Always Wins Over The Fallback** A landmark with a name shows that name, trimmed; the fallback fills only genuine absence — a whitespace-only name counts as absent, and a real name is never replaced by the generic label.

- **The Fallback Label Speaks Eleven Locales** The fallback is one localised key carried in eleven locales, so an unnamed destination reads in the user's language — never hardcoded English and never the raw localisation key.

- **Landed, Staged And Spec Stay Labelled** Android originated the unnamed-landmark fallback and iOS and Linux landed their mirrors; macOS staged it and Windows was spec-only, with the sell-land entry specced separately — named that way, never presented as shipped.

- **Unnamed Landmark Fallback · Defects Named** A blank evacuation row, a whitespace-only name treated as a real one, the fallback overriding a genuine name, an English-only label or raw key, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show the localised
fallback for an unnamed
evacuation landmark, keep a
real trimmed name ahead of
it, treat whitespace-only as
absent, and never present
staged or spec-only work as
shipped; re-queue drift.
Status at D1027: Android
originated it, iOS and Linux
landed, macOS staged,
Windows spec-only —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.207 Shape-editor category labels (D1029)

Source: mirror cycle 790 —
Android shape-editor category
label localisation
(ffef99ec + 037a55b8), nine
keys across eleven locales,
Torso a Spanish/Italian
cognate, stable English ids;
iOS and Linux landed their
mirrors, macOS staged it, and
Windows holds a typed-key
spec. Android's duplicate
eleven-versus-nine mapping
gap is flagged for
consolidation. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: i18n-localization —
translation keys not raw
text, one namespace per
feature, fallback to the
default language; its
framework machinery set
aside).

- **Shape Categories Read In The User's Language** The shape editor's nine category labels are localised keys carried in eleven locales, so chips, section heads and search all name a body region in the user's language — never hardcoded English.

- **Stable English Ids Sit Under Localised Labels** Category identity stays a stable English id while only the displayed label changes with locale, so saved shapes, search matching and cross-shell parity never depend on translated text.

- **A Cognate Is A Translation, Not A Gap** Where a label is a true cognate — Torso in Spanish and Italian — showing the same word is correct localisation, not a missing translation; the key still resolves through the locale table.

- **One Mapping, Landed And Staged Labelled** Android originated the labels and iOS and Linux landed their mirrors; macOS staged it and Windows holds a typed-key spec. One shared mapping serves chip, section and search — Android's duplicate eleven-versus-nine mapping is flagged for consolidation, not copied.

- **Shape Category Labels · Defects Named** A hardcoded English category, a raw localisation key, translated text used as identity, search matching only English, a second divergent mapping, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells localise all nine
category labels in chip,
section and search from one
mapping over stable English
ids, treat the Torso cognate
as translated, consolidate
Android's duplicate mapping,
and never present staged or
spec-only work as shipped;
re-queue drift.
Status at D1029: Android
originated it, iOS and Linux
landed, macOS staged,
Windows spec-only —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.208 Movement-cluster labels (D1031)

Source: mirror cycle 791 —
Android D-pad forward/back
localised accessibility labels
reusing the joystick-action
strings, plus the minimap
waypoint label, eleven locales
(2a53c48f); iOS and Linux
landed their mirrors, macOS
staged it, and Windows holds
the T3773-T3782 spec. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: screen-reader —
spoken label matches the
action, reading order follows
visual order; its NVDA/JAWS
machinery set aside).

- **Forward And Back Speak The User's Language** D-pad forward and back carry localised accessibility labels in eleven locales, reusing the same joystick-action strings, so the spoken direction always matches the movement the key makes.

- **Stable Ids Sit Under Localised Directions** The movement action id never localises; only its spoken label changes with language, so bindings, saved layouts and cross-shell parity never depend on translated text.

- **A Waypoint Label Is Display, Coordinates Are Identity** The minimap waypoint label is localised display text in eleven locales; the waypoint itself is its coordinates, so renaming or translating the label never moves or duplicates the point.

- **RTL Never Swaps Forward And Back** Reading direction may mirror text layout, but forward stays forward and back stays back. Android originated the labels (2a53c48f), iOS and Linux landed their mirrors, macOS staged it, and Windows holds the T3773-T3782 spec.

- **Movement Labels · Defects Named** Hardcoded English directions, a second divergent label set for the pad, a translated action id, a waypoint label used as identity, RTL swapping forward and back, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells speak forward/back from
the one joystick-action string
source in eleven locales over
stable action ids, keep the
waypoint label display-only
with coordinates as identity,
never swap forward/back under
RTL, and never present staged
or spec-only work as shipped;
re-queue drift.
Status at D1031: Android
originated it, iOS and Linux
landed, macOS staged,
Windows spec-only —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.209 Prim-flag labels (D1033)

Source: mirror cycle 792 —
Android prim-flag toggle label
localisation, Physical /
Phantom / Temporary / Shadows
in eleven locales with Locked
pre-existing (c95240b4); iOS
and Linux landed their
mirrors, macOS staged it, and
Windows holds the T3793-T3802
spec. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
axiom-localization — whole
strings with translator
context, stable keys under
localised labels, no raw key
shown; its Xcode String
Catalog machinery set aside).

- **Four Prim Flags Read In The User's Language** Physical, Phantom, Temporary and Shadows carry localised toggle labels in eleven locales, each as a whole string with translator context, so a builder reads the flag's effect in their own language.

- **Flag Ids Never Translate** The underlying prim-flag id stays stable under every localised label; only the words change, so saved builds, scripts and cross-shell parity never depend on translated text.

- **Locked Was Already There, Not Re-Minted** Locked was already localised before this set and is reused, not duplicated, so the five toggles read as one family from one string source. Temporary carries its own dedicated key rather than borrowing a neighbour's.

- **Shadows Waits For Its Model On iOS** Android originated the labels (c95240b4), iOS and Linux landed their mirrors, macOS staged it, and Windows holds the T3793-T3802 spec. On iOS the Shadows label waits for the castShadows model rather than shipping ahead of the flag it names.

- **Prim Flag Labels · Defects Named** Hardcoded English flag names, a raw localisation key shown to the builder, a translated flag id, a second Locked string, a Shadows label with no flag behind it, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells label all five prim
flags from one string source
in eleven locales over stable
flag ids, reuse the existing
Locked string, keep Temporary
on its dedicated key, ship no
Shadows label ahead of its
model, and never present
staged or spec-only work as
shipped; re-queue drift.
Status at D1033: Android
originated it, iOS and Linux
landed, macOS staged,
Windows spec-only —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.210 Bug-report notices and the environment gate (D1035)

Source: mirror cycle 793 —
Android bug-report status
notice localisation, thirteen
notices in eleven locales
(175d781e), plus the EEP
ExtEnvironment https-or-loopback
gate with trim (678987b5);
iOS and Linux landed their
mirrors, macOS staged the gate
with the notice wording queued,
and Windows already held the
environment facet in its c778
spec. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
live-region-controller — polite
status announcements, short
text, region present before it
speaks, blank never announced;
its framework machinery set
aside).

- **Thirteen Bug-Report Notices Speak The User's Language** Thirteen bug-report status notices read in the user's language in eleven locales from one string source, announced politely as short status text, so sending a report never switches language mid-flow.

- **Environment Fetches Stay Encrypted Or Local** The ExtEnvironment capability is fetched only over https, or over loopback for a local grid; a remote clear-text address is refused before any fetch, in plain words, never by silently falling back to http.

- **Loopback Is The One Clear-Text Exception, Blank Stays Silent** Plain http survives only on loopback, the local OpenSim case; addresses and status text are trimmed first, and a blank status is suppressed rather than announced as an empty live region.

- **Where Each Shell Stands** Android originated both pieces (175d781e, 678987b5); iOS and Linux landed their mirrors, macOS staged the environment gate with the notice wording queued, and Windows already held the environment facet in its c778 spec.

- **Bug-Report Notices And Environment Gate · Defects Named** Hardcoded English status notices, a second divergent notice set, a remote clear-text environment fetch, a silent http fallback, loopback treated as remote, a blank announcement, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells read all thirteen
bug-report notices from one
string source in eleven
locales, fetch ExtEnvironment
only over https or loopback
with remote clear-text refused
in plain words, trim before
judging, suppress blank status
announcements, and never
present staged or spec-only
work as shipped; re-queue
drift.
Status at D1035: Android
originated it, iOS and Linux
landed, macOS staged the gate,
Windows spec-only for this
facet — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.211 Canonical badge and clipboard labels (D1037)

Source: mirror cycle 794 —
Android canonical badge plus
four clipboard labels, five
strings in eleven locales
(2b85f794); iOS landed the
badge with clipboard labels
staying Android-only there,
Linux landed its mirror,
macOS staged the clipboard
labels, and Windows held a
sculpt-downsample spec that
cycle. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: ux-copy —
short action-plus-object
labels, plain language,
confirm the result quickly;
its StyleSeed voice set
aside).

- **The Canonical Badge Speaks The User's Language** One canonical badge string reads in the user's language in eleven locales from a single string source, so the badge never mixes languages or drifts between surfaces.

- **Four Clipboard Labels, One Source** The four clipboard labels read in the user's language in eleven locales from that same source; copying names what was copied in plain words, the same way everywhere.

- **The Copied Payload Never Translates** What lands on the clipboard stays exactly what the user chose: the payload is never localised, rewritten, or announced aloud; only its label speaks.

- **Where Each Shell Stands** Android originated both pieces (2b85f794); iOS landed the canonical badge with clipboard labels staying Android-only there, Linux landed its mirror, macOS staged the clipboard labels, and Windows held a sculpt-downsample spec this cycle.

- **Canonical Badge And Clipboard Labels · Defects Named** A second badge wording, hardcoded clipboard labels, a divergent label set, a localised or announced payload, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells carry one canonical
badge string and four
clipboard labels from one
source in eleven locales,
keep the copied payload
byte-for-byte unlocalised and
unannounced, and never
present staged or spec-only
work as shipped; re-queue
drift.
Status at D1037: Android
originated it, iOS landed the
badge, Linux landed, macOS
staged the labels, Windows
spec-only that cycle —
adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.212 Outfit copy rollback (D1039)

Source: mirror cycle 795 —
FT_OUTFIT 47 outfit-copy
rollback (Android 1aa7509a);
Linux landed its mirror,
iOS and macOS staged theirs,
and Windows held the
T3853–T3862 spec that cycle.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: ui-a11y — touch
targets at least 44px,
keyboard reachability,
visible labels, no meaning
by colour alone; its
StyleSeed machinery set
aside).

- **An Outfit Folder Is Typed, Not Guessed** A copied outfit folder carries its FT_OUTFIT type (47) from creation, so every shell recognises it as an outfit by type, never by name or by what happens to be inside.

- **Total Failure Purges, Then Removes** When an outfit copy fails outright, the half-made folder is purged first and then removed, and the original failure is the error shown — cleanup never replaces it with its own.

- **Partial Success Keeps What Landed** If some items copied, the folder stays with what landed and the shortfall is named plainly; cancelling a copy stops it as a cancellation, never dressed up as a failure or a success.

- **Where Each Shell Stands** Android originated the rollback (1aa7509a); Linux landed its mirror, iOS and macOS staged theirs, and Windows held the T3853–T3862 spec this cycle.

- **Outfit Copy Rollback · Defects Named** An untyped outfit folder, a total failure that leaves the folder behind, cleanup masking the original error, partial success purged as if nothing landed, cancellation swallowed, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells type copied outfit
folders FT_OUTFIT 47, purge
then remove on total failure
with the original error
preserved, keep partial
success and name the
shortfall, propagate
cancellation as cancellation,
and never present staged or
spec-only work as shipped;
re-queue drift.
Status at D1039: Android
originated it, Linux landed,
iOS and macOS staged,
Windows spec-only that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.213 Parcel stream trust + avatar reveal (D1041)

Source: mirror cycle 796 —
parcel-media cleartext guard
and avatar-blob rebuild
(Android c5d75e2c); Linux
landed its mirror, macOS
staged theirs, and Windows
held the T3873–T3882 spec
that cycle. The readout sits
in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: ux-design — state
flows named end to end,
accessible labels on every
state; its research/wireframe
machinery set aside).

- **Public Streams Still Play** Parcel music and media may arrive over plain http from a public, non-grid host — the SHOUTcast and Icecast stations parcels actually use keep playing.

- **Grid And Private Addresses Never Go Cleartext** Plain http to a trusted grid host, a loopback address or a private address is refused outright, with a neutral permanent error — login and credential traffic never shares the parcel stream's looser rule.

- **Every Redirect Is Checked Again** The guard runs on the first request and on every redirect after it, and an https stream may never be downgraded to http along the way.

- **A Loading Avatar Is Never Frozen As A Blob** While any avatar is LOADING or REVEALING the draw list rebuilds instead of retaining, so a silhouette placeholder is never kept as the final picture; retaining resumes once everyone is READY.

- **Parcel Stream Trust · Defects Named** Cleartext to a grid, loopback or private host, a redirect that skips the check, an https-to-http downgrade, a retained silhouette blob, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells play public non-grid
http parcel streams, refuse
cleartext to grid, loopback
and private hosts on the
first request and every
redirect with no https-to-http
downgrade, rebuild rather
than retain while any avatar
is LOADING or REVEALING, and
never present staged or
spec-only work as shipped;
re-queue drift.
Status at D1041: Android
originated it, Linux landed,
macOS staged, Windows
spec-only that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.214 Composer assist (D1043)

Source: mirror cycle 797 —
composer history recall and
@mention completion
(Android 31748b7a, extracted
for the shells). The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: autocomplete-engine —
bounded suggestion lists,
zero-suggest states that
change nothing, personal
history that never exposes
itself elsewhere; its
Elasticsearch machinery
set aside).

- **History Stays With Its Thread** Sent lines can be recalled in the thread that sent them, newest first, up to fifty per thread — recall never reaches into another conversation, and stepping back past the newest line returns the draft you were writing.

- **Mentions Offer Eight, Never A Wall** Typing @ offers at most eight name completions drawn from a bounded pool of forty-eight, so the list stays scannable above the composer and never buries the conversation it is helping.

- **The Help Speaks Your Language** History and mention labels read in the user's language across eleven locales from one source; the name inserted into the message is the name itself, never translated or rewritten.

- **No Suggestion, No Change** When nothing matches, the composer is left exactly as typed — no placeholder row, no stolen focus; dismissing a suggestion list never alters the draft, and the chosen row is announced before it is inserted.

- **Composer Assist · Defects Named** History leaking across threads, an uncapped recall or suggestion list, focus stolen by an empty list, a translated or rewritten inserted name, hardcoded-English labels, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells cap recall at fifty
per thread with no cross-
thread reach and the draft
restored past the newest
line, offer at most eight
mentions from the bounded
forty-eight pool, label both
in the user's language across
eleven locales while inserting
names untranslated, and leave
the composer untouched when
nothing matches; re-queue
drift.
Status at D1043: Android
originated and extracted it
for the shells that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.215 BiDi isolates + recorder words (D1045)

Source: mirror cycle 798 —
composer-assist mirrored
(Linux landed, iOS staged
history, Windows spec),
macOS staged recorder-error
i18n (13 keys × 11 locales),
and Android's queued Arabic
RTL/BiDi-isolate contract
alongside creation-date,
planar-UV HUD and
parcel-video wording.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: internationalizing-
websites — locale
completeness, special-
character validation and
language/direction semantics;
its Next.js routing and SEO
machinery set aside).

- **Names Keep Their Own Direction** A name, number or link dropped into Arabic or other right-to-left text is wrapped in a BiDi isolate, so its punctuation and digits stay attached to it instead of jumping to the wrong end of the line.

- **The Line Follows Its Language** Right-to-left text aligns and reads right-to-left, while controls that mean forward and back keep their meaning — mirroring the words never swaps what a button does.

- **Recorder Errors Speak Plainly** Thirteen recorder-error notices read in the user's language across eleven locales from one source, naming what failed in plain words instead of surfacing a raw code or hardcoded English.

- **Queued Is Not Shipped** Composer history landed on Linux and is staged on iOS with a Windows spec; creation-date, planar-UV HUD and parcel-video wording stay queued contracts, named as queued until a shell actually carries them.

- **BiDi + Recorder · Defects Named** An unisolated name reordering its neighbours, an isolate wrapped twice, direction mirroring that swaps forward and back, hardcoded-English recorder errors, and staged or queued work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells isolate embedded
names, numbers and links
exactly once inside
right-to-left text, keep
forward/back meaning under
mirroring, and read all
thirteen recorder-error
notices in the user's
language across eleven
locales from one source;
re-queue drift.
Status at D1045: recorder
wording was staged on macOS
and the BiDi contract queued
from Android that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.216 RLVa + Lovense guard labels (D1047)

Source: mirror cycle 799 —
Android 45c3ab7d extracted
RLVa/Lovense guard labels
(20 keys × 11 locales),
macOS staged them
(MacRlvaGuardLabels799,
226/226 replica), Windows
carries spec T3953–T3962;
that cycle's iOS history
and Linux recorder work
are already recorded at
C.214/C.215. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: consent-and-agency
— opt-in over opt-out,
granular and revocable
consent, override and exit
paths always reachable,
invisible action as an
anti-pattern).

- **Guard Labels Speak Your Language** Twenty RLVa and Lovense guard labels read in the user's language across eleven locales from one source, so a restriction or device state is never announced in hardcoded English.

- **Consent Is Opt-In And Granular** Guard control starts only when the user opts in, and each restriction or device permission is granted on its own — agreeing to one never silently agrees to the rest.

- **Stop Is Always Reachable** The user can stop, override or clear guard control at any point, in the same language as the labels that set it, and withdrawal takes effect immediately without penalty.

- **Staged Is Not Shipped** Android extracted the twenty-label contract, macOS staged it and Windows carries a spec; a shell is only described as carrying these labels once it actually renders them.

- **Guard Labels · Defects Named** Hardcoded-English guard labels, an English fallback in another locale, blanket consent, a hidden or hard-to-reach stop, invisible control, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells render all twenty
guard labels in the user's
language across eleven
locales from one source with
no English fallback, keep
consent opt-in and granular,
and keep stop/override/clear
reachable in that same
language with immediate
effect; re-queue drift.
Status at D1047: extracted
on Android, staged on macOS,
spec on Windows that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.217 Estate tools labels (D1049)

Source: mirror cycle 800 —
Android 7344d743 extracted
estate-tools labels
(16 keys × 11 locales),
Linux landed its policy
(EstateToolsL10nPolicy),
macOS staged them
(MacEstateToolsLabels800),
Windows carries spec
T3983–T3992 with typed
kinds and a protocol-visible
manager fallback; that
cycle's iOS SoundRadar work
is a separate surface.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: i18n-localization —
translation keys over raw
text, every locale present,
no hardcoded strings,
fallback named rather than
silent).

- **Estate Tools Speak Your Language** Sixteen estate-tool labels read in the user's language across eleven locales from one source, so managing land never falls back to hardcoded English.

- **Tool Kinds Stay Typed** Each estate tool keeps a typed kind under its translated label; the label is for reading, never parsed back to decide what the tool does.

- **Manager Fallback Stays Visible** When the estate manager path is unavailable, the fallback is named where the user can see it — never a silent switch, a silent success, or a silent English label.

- **Landed, Staged, Spec — Named As Such** Android extracted the sixteen-label contract, Linux landed its policy, macOS staged it and Windows carries a spec; each shell is described only by what it actually renders.

- **Estate Tools · Defects Named** Hardcoded-English estate labels, a missing locale quietly reading English, a translated label parsed as a tool kind, a hidden manager fallback, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells render all sixteen
estate-tool labels in the
user's language across eleven
locales from one source, keep
tool kinds typed under their
labels, and keep any manager
fallback visible and named;
re-queue drift.
Status at D1049: extracted
on Android, landed on Linux,
staged on macOS, spec on
Windows that cycle
— adoption is **unverified
in-app**, and the live
HUD/AO session remains
queued for Joe's PC/Android
run.

### C.218 Slash commands + voice badge (D1051)

Source: mirror cycle 801 —
Android ea836b9a extracted
slash-command words
(23 keys × 11 locales)
and 9d549ec1 the voice-mixer
TalkBack state; Linux and
iOS landed the voice state,
macOS staged the slash words,
Windows carries voice spec
T4003–T4012; a hardcoded
Auto-Pilot label is recorded
as a defect, not copied.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: screen-reader-testing —
dynamic status must be
announced as the same state
sighted users see; its
tooling machinery set aside).

- **Slash Commands Answer In Your Language** Twenty-three slash-command status and error messages read in the user's language across eleven locales from one source, so a command never succeeds or fails in hardcoded English.

- **One Voice State, Seen And Spoken** The voice-mixer badge and its TalkBack description come from the same state, so what sighted users see is exactly what screen-reader users hear.

- **Muted Outranks Speaking** When states overlap, muted wins over speaking and speaking wins over silent, so a muted person never flashes as talking.

- **Landed, Staged, Spec — Named As Such** Android extracted both contracts, Linux and iOS landed the voice state, macOS staged the slash words and Windows carries the voice spec; each shell is described only by what it actually renders.

- **Slash + Voice · Defects Named** Hardcoded-English slash status or errors, an English fallback in another locale, a badge that disagrees with its spoken description, speaking shown over muted, a hardcoded Auto-Pilot label, and staged or spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells render all twenty-three
slash status and error
messages in the user's
language across eleven
locales from one source, keep
the voice badge and its
spoken description on one
state with muted over
speaking over silent, and
localise the Auto-Pilot label;
re-queue drift.
Status at D1051: extracted
on Android, voice state
landed on Linux and iOS,
slash words staged on macOS,
voice spec on Windows that
cycle — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.219 Shared media + object detail (D1053)

Source: mirror cycle 802 —
Android 994c3802 extracted
shared-media words
(8 keys × 11 locales)
and 45b1ac40 object-detail
and trait words
(19 keys × 11 locales);
Windows carries object-detail
spec T4033–T4042.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: i18n-localization —
translation keys over raw
text, every locale present,
fallback named not silent;
its framework machinery
set aside).

- **Shared Media State Reads Plainly** Eight shared-media state and detail messages read in the user's language across eleven locales, so a parcel stream or media face never reports itself in hardcoded English.

- **Object Detail Names What It Shows** Nineteen object-detail and trait labels read in the user's language across eleven locales, with each trait kept as a typed value under its translated name.

- **One Source For State And Trait** Badge, detail line and spoken description resolve from the same state or trait identity, never by parsing a translated label back into meaning.

- **Extracted, Spec — Named As Such** Android extracted both label sets and Windows carries the object-detail spec; no shell is described as rendering words it has not landed yet.

- **Shared Media + Object · Defects Named** Hardcoded-English media state, an English fallback in another locale, a trait parsed from its translated label, badge and detail disagreeing, and spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells render all eight
shared-media messages and
all nineteen object-detail
and trait labels in the
user's language across eleven
locales from one source, keep
traits typed under their
translated names, and keep
badge, detail and spoken
description on one identity;
re-queue drift.
Status at D1053: extracted
on Android, object-detail
spec on Windows that
cycle — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.220 Geometry kind + permission mask (D1055)

Source: mirror cycle 803 —
Android d6a07300 extracted
object geometry-kind and
permission-mask words
(7 keys × 11 locales, kind
precedence + perm bits);
Windows carries geometry/perm
spec T4053–T4062.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: scope-permission-designer —
consistent naming, fine-grained
rights read per bit, consent
surfaces name each scope;
its OAuth machinery
set aside).

- **Geometry Kind Names The Shape** Seven object geometry-kind and permission-mask labels read in the user's language across eleven locales, with the kind chosen by one precedence order every shell shares.

- **Permission Bits Stay Bits** Each permission bit is read on its own from the mask, so a granted right is never inferred from another right or from the object's kind.

- **One Mask, One Meaning** Badge, detail line and spoken description resolve from the same kind identity and permission mask, never by parsing a translated label back into meaning.

- **Extracted, Spec — Named As Such** Android extracted the geometry-kind and permission-mask labels and Windows carries the geometry/perm spec; no shell is described as rendering words it has not landed yet.

- **Geometry + Perm · Defects Named** Hardcoded-English kind or permission words, an English fallback in another locale, kind precedence reordered per shell, a permission inferred from a label, and spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells render all seven
geometry-kind and
permission-mask labels in the
user's language across eleven
locales from one source, keep
kind precedence identical in
every shell, and read each
permission bit on its own;
re-queue drift.
Status at D1055: extracted
on Android, geometry/perm
spec on Windows that
cycle — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.221 Experiences trust + chat-log/poser labels (D1057)

Source: mirror cycle 804 —
Android 35fa92dd Experiences
tabs (RegionExperiences /
FindExperienceByName,
trusted/allowed/blocked),
b6765983 chat-log labels,
c5e2ceba poser/sell-land;
Linux landed the poser slice,
iOS staged chat-log labels
(4 keys × 11 locales),
Windows poser/sell-land spec
T4083–T4092.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: auditing-permission-ux —
denial handling names the
reason and the recovery path,
context before the prompt;
its notification machinery
set aside).

- **Trust State Says Why** Region experiences read as trusted, allowed or blocked from one trust identity, and a blocked experience names why it is blocked and where that can change, never a silent refusal.

- **Chat-Log And Poser Words, One Source** Chat-log and poser/sell-land labels resolve from a single label source in the reader's language, so the tab, the detail line and the spoken name cannot drift apart.

- **One Identity, Every Surface** Badge, tab, detail and spoken description resolve from the same experience identity and trust state, never by parsing a translated label back into meaning.

- **Landed, Staged, Spec — Named As Such** Android carries the Experiences tabs and the chat-log and poser/sell-land work, Linux landed the poser slice, iOS staged the chat-log labels, and Windows carries the poser/sell-land spec; no shell is described as rendering what it has not landed yet.

- **Experiences + Labels · Defects Named** A blocked experience with no reason or recovery path, trust inferred from a label, chat-log or poser words hardcoded in English or falling back silently, badge and detail disagreeing, and spec-only work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show trusted/allowed/
blocked from one trust
identity with reason +
recovery on blocked, and
chat-log/poser labels from
one source in the reader's
language; re-queue drift.
Status at D1057: Android +
Linux poser landed, iOS
chat-log staged, Windows
spec that cycle — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.222 Grid splash + Experiences tabs (D1059)

Source: mirror cycle 805 —
Android 69c54c16 grid-splash
endpoint i18n (3 messages
× 11 locales), Linux landed
528dccf3, Windows spec
T4103–T4112, iOS queued with
no splash surface that cycle;
iOS caa0dfba Experiences tabs
policy + 18 labels × 11
locales, macOS staged.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: axiom-localization —
keyed strings with translator
context, missing locales
named rather than silently
falling back, no concatenated
fragments; its Xcode catalog
machinery set aside).

- **Splash words follow the reader** Three grid-splash endpoint messages read in the reader's language across eleven locales, so the first screen names its grid endpoint the same way settings does.

- **Experience tabs, one policy** Eighteen Experiences-tab labels read in the reader's language across eleven locales under one tab policy, so tab order and names do not change by shell.

- **Keyed, not copied** Tab, detail and spoken name resolve from the same tab identity and message key, never by parsing a translated label back; a missing locale is named, never silently English.

- **Who has what, plainly** Android and Linux carry the grid-splash words, iOS landed the Experiences tabs, macOS staged them, and Windows carries the splash spec; no shell is described as rendering what it has not landed yet.

- **Splash + tabs · defects named** Hardcoded-English splash or tab words, a silent English fallback, tab identity parsed from a label, per-shell tab order drift, and spec-only or staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show the three splash
endpoint messages and the
eighteen Experiences-tab
labels in the reader's
language under one tab
policy, keyed by identity
with missing locales named;
re-queue drift.
Status at D1059: Android +
Linux splash landed, iOS tabs
landed, macOS tabs staged,
Windows splash spec that
cycle — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.223 Experiences settling + parcel stream (D1061)

Source: mirror cycle 806 —
Android faa11611 Experiences
caps-settling, f062086a
anims.pack, 68b42f63 parcel
stream status i18n (6 × 11);
Linux landed chat-log labels
45b99b56, iOS staged parcel
stream that cycle (landed
later, 7a5c1e03), macOS staged
the anim-pack line, Windows
await-settled spec T4133–T4142.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: dp-state-designer —
name the states and the
transitions between them
before judging a surface;
its dynamic-programming
machinery set aside).

- **Wait For Caps To Settle** Experiences actions stay in a named settling state until the capability set arrives whole; a half-loaded set never reads as blocked or allowed.

- **Parcel Stream Says Where It Is** Six parcel-stream status messages read in the reader's language across eleven locales, so loading, ready and failed are told apart in words, not just colour.

- **One State, Every Surface** Badge, detail and spoken status resolve from the same settling identity and stream key, never parsed back from a translated label; a missing locale is named.

- **Landed, Staged, Spec — Named** Android carries caps-settling and the parcel-stream words, Linux landed chat-log labels, iOS staged then landed parcel-stream status, macOS staged the anim-pack line, and Windows carries the await-settled spec.

- **Settling · Defects Named** Acting on half-settled caps, a settling state shown as blocked, hardcoded-English stream words, a silent fallback, label-parsed state, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells await settled caps
before deciding Experiences,
show parcel-stream status in
the reader's language from
one state identity, and name
staged/spec work as such;
re-queue drift.
Status at D1061: Android
caps-settling + parcel words
landed, Linux chat-log labels
landed, iOS parcel stream
landed after staging, macOS
anim-pack staged, Windows
await-settled spec — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.224 Density tokens + error fallback (D1063)

Source: mirror cycle 807 —
Android density-token ratchet
guardrails and error-fallback
i18n 76772fbe (3 × 11);
Linux landed 91f1dbb2, macOS
staged, Windows spec
T4153–T4162, iOS revalidated
its c806 parcel-stream stage
under lock that cycle.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: design-tokens — one
semantic token source, no
drift between platforms; its
DTCG export machinery set
aside, the house tokens stand).

- **Density Tokens, Named At The Call** Density comes from a named semantic token chosen at each call site, never a raw spacing value copied in; the ratchet guardrail only tightens, so new literals cannot slip back in.

- **Error Fallback Keeps Its Source** Three error-fallback messages read in the reader's language across eleven locales; a surface that shows upstream words keeps them verbatim, a localized-only surface never leaks them, and a cancellation stays silent.

- **One Rule Per Surface** Badge, detail and spoken status resolve from the token identity and the message key, never parsed back from a rendered label or a raw number; a missing locale is named.

- **Landed, Staged, Spec — Named** Android carries the density ratchet and the error-fallback words, Linux landed the same, macOS staged it, Windows carries the spec, and iOS revalidated its parcel-stream stage under lock that cycle.

- **Density · Defects Named** Raw density literals, a guardrail loosened to make a build pass, upstream text rewritten as if local, English leaking onto a localized-only surface, a cancellation announced as an error, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells choose density by named
token per call under a
tightening-only ratchet, keep
upstream error words verbatim
only where the surface shows
them, keep cancellations
silent, and name staged/spec
work as such; re-queue drift.
Status at D1063: Android +
Linux landed, macOS staged,
Windows spec, iOS stage
revalidated — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.225 Buy land validation (D1065)

Source: mirror cycle 808 —
Android buy-land validation
l10n a9d51b36 (11 × 11);
Linux landed 4a42c9dc
(BuyLandValidationL10nPolicy
D-C808-1..4), iOS and macOS
staged their label sets,
Windows had already specced
buy-land and advanced
anims.pack T4183–T4192 that
cycle, Apple internal only.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: live-region-controller
— a dynamic result sighted
users see must be announced;
polite for guidance, assertive
only for a hard block, focus
never moved to the message).

- **Buy Land, Checked In Your Language** Eleven buy-land validation messages read in the reader's language across eleven locales, so a purchase that cannot go through says why before any money moves.

- **The Block Is Announced, Not Just Shown** The validation result lands in a status region that exists before it changes: guidance stays polite, a hard block is assertive, and focus never jumps to the message.

- **One Key Behind Every Wording** Badge, detail and spoken status resolve from the validation message key, never parsed back from a rendered label; a missing locale is named, not silently English.

- **Landed, Staged, Spec — Named** Android carries the buy-land words and Linux landed the same policy; iOS and macOS staged their label sets, Windows had already specced buy-land and advanced anims.pack that cycle, and Apple was internal only.

- **Buy Land · Defects Named** Hardcoded-English validation, a block shown by colour alone, a silent failure, focus stolen by an alert, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show buy-land validation
in the reader's language across
eleven locales, announce the
result from a pre-existing
status region without stealing
focus, resolve wording from the
message key, and name
staged/spec work as such;
re-queue drift.
Status at D1065: Android +
Linux landed, iOS + macOS
staged, Windows spec (already
specced, anims.pack advanced),
Apple internal only — adoption
is **unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.226 AO reconnect race + clipboard root (D1067)

Source: mirror cycle 809 —
Android AO reconnect race
6d03a6f5 (stale cleanup /
grid-switch revalidate
supersession, generation
token preferred) and
clipboard-root i18n fc103711;
Linux landed the clipboard
root, macOS staged its
labels, Windows specced the
pair T4203–T4212, iOS landed
the earlier c806 parcel-stream
facet 7a5c1e03 that cycle.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: competition-race-
condition-state-drift — map
the mutable boundary first,
name which ordering flips
the outcome, and prove the
drift from a clean sequence;
its CTF machinery set aside).

- **The Newest Reconnect Owns The AO** When an AO reconnect is superseded — a grid switch or a newer reconnect arrives first — the stale cleanup must not tear down the live session: each attempt carries a generation token, and only the current generation may clean up or revalidate.

- **The Clipboard Root Reads In Your Language** The clipboard root label resolves from its message key in the reader's language, so the top of the clipboard tree never falls back to a hardcoded English name.

- **One Token, One Key** Reconnect state resolves from the generation token and clipboard wording from its label key, never parsed back from rendered text or guessed from timing order; a missing locale is named, not silently English.

- **Landed, Staged, Spec — Named** Android carries the AO race fix and the clipboard root words and Linux landed the clipboard root; macOS staged its labels, Windows specced the pair that cycle, and iOS landed the earlier parcel-stream facet — named as such.

- **Reconnect · Defects Named** Stale cleanup killing a live AO, grid-switch revalidation racing a newer attempt, ordering guessed from timing instead of a generation token, a hardcoded clipboard root, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells let only the current
generation clean up or
revalidate a superseded AO
reconnect, resolve the
clipboard root from its label
key in the reader's language,
and name staged/spec work as
such; re-queue drift.
Status at D1067: Android +
Linux landed, macOS staged,
Windows spec, iOS landed the
earlier facet — adoption is
**unverified in-app**, and
the live HUD/AO session
remains queued for Joe's
PC/Android run.

### C.227 Bug-report upload summaries + parcel-audio re-check (D1069)

Source: mirror cycle 810 —
Android bug-report upload
summaries 8c29a9f7 (sixteen
keys × eleven locales) and
Apple parcel-audio cleartext
re-check f93ff111; Linux
landed the upload labels,
macOS staged its labels, iOS
staged the earlier AO-race
policy, Windows specced the
cleartext pair T4233–T4242.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: intl — never hardcode
user-facing text, resolve
labels from keys in the
reader's locale, format
counts through locale-aware
plural rules; its Astro/CMS
machinery set aside).

- **Every Upload Outcome Speaks Your Language** All sixteen bug-report upload summaries — queued, sent, partial, auth-rejected, oversized, secret-rejected, capture-failed — resolve from message keys in all eleven locales, with counts, fingerprints and HTTP codes as typed placeholders, never concatenated English.

- **One Report, Many Reports — Counted Properly** One and many variants are distinct and each count pluralizes on its own; 'report(s)' is a defect, and a summary stored as message-id plus args re-localizes at render when the in-app language changes instead of freezing at creation.

- **Parcel Audio Is Re-Checked At Playback** Cleartext parcel audio is checked again when playback starts, not only when the parcel is entered: http from a non-local source without parcel-media permission is blocked, torn down and its metadata cleared, while a local OpenSim stays exempt; the blocked reason reads in the reader's language.

- **Landed, Staged, Spec — Named** Android carries the sixteen upload keys and Linux landed the upload labels, macOS staged its labels, iOS staged the earlier AO-race policy and Apple landed the parcel-audio re-check; Windows specced the cleartext pair that cycle — named as such.

- **Upload · Defects Named** Hardcoded English summaries, 'report(s)' quantity-blind plurals, a summary frozen in the old language, logs localized instead of locale-stable, resolving through system locale instead of the in-app override, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve every upload
summary from its message key
with real plurals and render-
time re-localization, re-check
cleartext parcel audio at
playback with a localized
blocked reason, and name
staged/spec work as such;
re-queue drift.
Status at D1069: Android +
Linux + Apple landed, macOS
+ iOS staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.228 Bug-report notices + voice-radar blips (D1071)

Source: mirror cycle 811 —
Android BugReportUi notices
ddcfded6 (eight keys × eleven
locales) and Apple voice
sound-radar blips 124abe1e;
Linux landed the notice
labels, iOS staged its notice
labels, macOS staged the
earlier clipboard-root facet,
Windows specced the voice
radar T4253–T4262.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: axiom-localization —
one whole localizable sentence
with substitutions, never
concatenated fragments;
'(s)' is not a plural; its
Xcode String Catalog machinery
set aside).

- **Eight Notices, Eleven Languages** All eight bug-report notices resolve from message keys in all eleven locales, with counts and codes as typed placeholders in one whole sentence — never fragments glued around a number, and never 'item(s)'.

- **A Voice Blip You Can Read** Voice on the sound radar paints a blip whose label names the speaker and whose fade follows one shared decay, so a glance tells who is talking and how recently — the blip never speaks by colour alone.

- **The Notice Translates, The Payload Doesn't** What the reader sees localizes; the diagnostic payload underneath stays locale-stable, so support reads the same codes and fingerprints whatever language the notice was shown in.

- **Landed, Staged, Spec — Named** Android carries the eight notice keys, Linux landed the notice labels and Apple landed the voice-radar blips; iOS staged its notice labels, macOS staged the earlier clipboard-root facet, and Windows specced the voice radar that cycle — named as such.

- **Notices · Defects Named** Hardcoded English notices, 'item(s)' quantity-blind plurals, sentence fragments concatenated around a count, a diagnostic payload that changes with language, a radar blip with no label or a private decay, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve every notice
from its key as one whole
sentence with real plurals,
keep the diagnostic payload
locale-stable, and paint voice
blips with a speaker label on
the shared decay; re-queue
drift.
Status at D1071: Android +
Linux + Apple landed, iOS +
macOS staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.229 Bug-report titles + camera mode (D1073)

Source: mirror cycle 812 —
Android BugReportUi titles
9de9221b (twelve keys × eleven
locales) and CameraRig.selectMode
05b8207f; Linux landed the title
labels, iOS staged its title
labels, Windows specced camera
mode selection T4283–T4292.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: ios-localization —
a user-facing string resolves
from its key with translator
context, layouts leave room
for longer and right-to-left
text; its String Catalog
machinery set aside).

- **Twelve Titles, Eleven Languages** All twelve bug-report dialog titles resolve from message keys in all eleven locales, so the first words a reporter reads name the dialog in their own language — never a hardcoded English heading over a translated body.

- **One Door For Camera Mode** Camera mode changes go through one named selection entry point, so the rig, its label and its saved state can never disagree about which mode is live — no side door flips the camera behind the label's back.

- **A Title Carries Its Context** Each title key carries translator context and room to grow: a longer translation or a right-to-left reading order wraps instead of clipping, because a title squeezed to English width is a title half-read.

- **Landed, Staged, Spec — Named** Android carries the twelve title keys and the camera selection entry point, and Linux landed the title labels; iOS staged its title labels that cycle, and Windows specced camera mode selection — named as such.

- **Titles · Defects Named** A hardcoded English dialog title, a title key with no translator context, a fixed-width heading that clips longer or right-to-left text, a camera mode flipped outside the one selection entry point, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve every dialog
title from its key with context
and expansion room, and route
every camera mode change
through the one selection
entry point; re-queue drift.
Status at D1073: Android +
Linux landed, iOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.230 Cache-operation status + plurals (D1075)

Source: mirror cycle 813 —
Android cache-operation status
18e78ee0 (twenty keys × eleven
locales) and plurals/CLDR
ec7335b0; Linux landed the
cache-operation labels, macOS
staged its cache labels,
Windows specced cache operation
T4303–T4312, iOS landed its
earlier title subset. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: i18n-localization —
translation keys not raw text,
pluralization supported, never
concatenate translated strings;
its framework machinery set
aside).

- **TWENTY CACHE OUTCOMES, ELEVEN LANGUAGES** All twenty cache-operation status labels resolve from message keys in all eleven locales, so clearing, skipping or keeping a cache bucket reports what happened in the reader's language — never an English outcome over a translated screen.

- **ALREADY IS NOT SKIPPED** Already-done and skipped stay distinct outcomes: one says the work was already finished, the other says it was deliberately not run, and collapsing them hides whether anything changed.

- **COUNTS PLURALIZE BY RULE, NOT BY (S)** A count picks its wording through the locale's plural rules, with the bucket name itself localized — no '(s)' shorthand and no English bucket label glued into a translated sentence.

- **LANDED, STAGED, SPEC — NAMED** Android carries the twenty cache labels and the plural rules, and Linux landed the cache-operation labels; macOS staged its cache labels that cycle, iOS landed its earlier title subset, and Windows specced cache operation T4303–T4312 — named as such.

- **CACHE STATUS · DEFECTS NAMED** A hardcoded English cache outcome, already-done merged into skipped, an '(s)' plural, an unlocalized bucket name inside a translated sentence, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve every cache
outcome from its key, keep
already-done distinct from
skipped, localize the bucket
name, and pluralize counts by
the locale's rules with no
'(s)' shorthand; re-queue drift.
Status at D1075: Android +
Linux landed, macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.231 Login failure + local region (D1077)

Source: mirror cycle 814 —
Android login-failure labels
5c6bde22 (four keys × eleven
locales) and local-region start
11bfb72d (three × eleven);
Linux landed the local-region
labels (2a31e4ca + record
67f85e4a), iOS and macOS staged
login-failure labels, Windows
specced local region
T4333–T4342. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
accessibility-audit — error
messages identify the problem
in plain language, status
announced without focus change,
44px targets; its checklist
machinery set aside).

- **FOUR LOGIN FAILURES, ELEVEN LANGUAGES** Four login-failure labels resolve from message keys in all eleven locales, so a refused sign-in names its typed reason in the reader's language — the raw exception text is never the headline.

- **LOCAL REGION STARTS IN WORDS** Three local-region start labels speak the reader's language too, so starting your own region reports ready, waiting or failed as a plain outcome, not a frozen English string captured at build time.

- **RESTORE OR CLEAR STAYS YOUR CALL** A failed login or region start leaves restore and clear enabled and distinct: retrying keeps what you typed and saved, clearing is a separate deliberate act, and any timeout count pluralizes by the locale's rules.

- **LANDED, STAGED, SPEC — NAMED** Android carries both label sets and Linux landed the local-region labels; iOS and macOS staged the login-failure labels that cycle, and Windows specced local region T4333–T4342 — named as such, not shipped.

- **LOGIN + REGION · DEFECTS NAMED** A raw exception as the primary message, a frozen English failure string, a timeout count with '(s)' shorthand, restore silently clearing saved input, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name the typed login
reason from its key, keep the
raw exception out of the
headline, keep restore and
clear enabled and distinct,
and pluralize timeout counts
by the locale's rules;
re-queue drift. Status at
D1077: Android + Linux landed,
iOS/macOS staged, Windows
spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.232 Capture, mic + web links (D1079)

Source: mirror cycle 815 —
Android capture/local-texture
hardening 48008e5e (seventeen
labels × eleven locales), mic
async 70e8a5f8, and web-link /
Traveller labels ae0ffcbd (two
× eleven); iOS landed the
web-link title (1e559f33),
Linux landed web-link/Traveller
labels (25389185 + record
e991f858), macOS staged
seventeen capture-dialog
labels, Windows specced the
local-texture picker
T4353–T4362. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: error-recovery
— bounded waits, graceful
degradation, partial success
kept and named, cancellation
always leaves a way back; its
multi-agent machinery set
aside).

- **CAPTURE FAILS OUT LOUD, IN YOUR LANGUAGE** Seventeen capture and local-texture labels resolve in eleven locales, so a failed snapshot or texture pick says what happened and what survived — never a silent dismiss.

- **MIC STARTS WITHOUT TRAPPING YOU** Microphone start is asynchronous with a bounded wait: busy is a stated state with a way out, and a recording is never discarded without telling you.

- **WEB LINKS + TRAVELLER SPEAK YOUR LANGUAGE** Two web-link and Traveller labels resolve in eleven locales, so opening a link or naming the Traveller surface reads in the reader's language, not frozen English.

- **LANDED, STAGED, SPEC — NAMED** Android carries the capture, mic and link work; iOS and Linux landed the web-link/Traveller labels, macOS staged seventeen capture-dialog labels, and Windows specced the local-texture picker T4353–T4362 — named as such, not shipped.

- **CAPTURE + MIC · DEFECTS NAMED** A PNG failure that dismisses silently, a raw error message as the headline, a recording discarded without notice, a busy state with no exit, a duplicate removed notice, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep captured work on
failure, name the failure in
the reader's language, bound
the mic busy wait with an exit,
and never discard a recording
silently; re-queue drift.
Status at D1079: Android +
iOS/Linux labels landed, macOS
staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.233 PiP announcement + plurals (D1081)

Source: mirror cycle 816 —
Android PiP TalkBack
announcement e2a1a1ba (two
labels × eleven locales,
polite live region,
transition-only) and the
plurals/ellipsis pass
744f3da9; Linux landed the
PiP announcement (b9f79277),
iOS and macOS staged theirs,
Windows specced the mic facet
T4383–T4392. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
live-region-controller —
polite for routine status,
assertive only for genuine
alerts, region present before
the change, clear after
speaking so repeats announce;
its framework machinery set
aside).

- **MINI-WINDOW MOVES ARE SPOKEN, POLITELY** Two picture-in-picture labels resolve in eleven locales; entering or leaving the mini-window is announced once, politely, at the transition itself — never assertively, never on every resize — in the language current at that moment, then cleared so the next move speaks fresh.

- **COUNTS PLURALIZE BY RULE, NOT BY (S)** A count picks its wording through the locale's plural rules, so one item and many items each read correctly in every language — the '(s)' shorthand never reaches the reader.

- **LOADING LABELS END WITH ONE ELLIPSIS…** A loading label trails a single ellipsis character, not three typed dots, so it reads as one pause to eye and screen reader alike and never wraps mid-thought.

- **LANDED, STAGED, SPEC — NAMED** Android carries the PiP announcement and the plurals/ellipsis pass; Linux landed the PiP announcement, iOS and macOS staged theirs, and Windows specced the mic facet T4383–T4392 — named as such, not shipped.

- **PIP + PLURALS · DEFECTS NAMED** An assertive interruption for a routine window move, an announcement on every frame or resize, a locale captured before the transition, a live region never cleared so the repeat is swallowed, '(s)' plurals, three-dot loading labels, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells announce PiP entry and
exit once, politely, in the
locale current at the
transition, clear the live
region after speaking, and
keep counts pluralized by rule
with single-ellipsis loading
labels; re-queue drift.
Status at D1081: Android +
Linux PiP landed, iOS/macOS
staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.234 Plural census + link labels (D1083)

Source: mirror cycle 817 —
the plurals/ellipsis queue
advanced shell by shell:
Android census spec (exactly
five "(s)", two seconds-unit
keeps, three genuine
conversions × eleven locales
queued, zero "..."), Linux
landed PluralEllipsisL10nPolicy
a7bfe4ea + record 77c3082d,
iOS staged
PluralEllipsisLabels817 (five
plurals + six ellipsis ×
eleven), macOS staged six
ellipsis labels with four
plural keys remaining, Windows
specced web-link/Traveller
T4403–T4412; Apple 19c8f7c8
landed the c816 PiP stage and
its didStart caller stays
dormant. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: i18n-expert —
key parity across locales,
plurals validated by locale
rule, no raw strings reaching
the reader; its framework
machinery set aside).

- **EVERY (S) IS COUNTED BEFORE IT IS FIXED** The census found exactly five '(s)' strings and no three-dot loading labels: two are seconds units that stay, three are genuine plurals queued for conversion in eleven locales — nothing is fixed by guesswork.

- **A UNIT IS NOT A PLURAL** A seconds unit keeps its short form because it names a measure, not a count; only strings whose wording changes with the number go through the locale's plural rules.

- **LANDED, STAGED, QUEUED — NAMED** Linux landed the plural/ellipsis policy; iOS staged five plural and six ellipsis labels in eleven locales, macOS staged six ellipsis labels with four plural keys still to come, and Android's three conversions wait behind held landings.

- **LINK LABELS SPEAK BEFORE THEY SHIP** Windows specced its web-link and Traveller labels T4403–T4412 as a named spec, so the wording is reviewed in eleven locales before any shell calls it shipped.

- **PLURAL CENSUS · DEFECTS NAMED** Converting a unit as if it were a plural, leaving a genuine '(s)' uncounted, a three-dot loading label, a dormant announcement callback described as live, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep the two seconds
units unconverted, convert the
three genuine plurals in
eleven locales, land the iOS
and macOS stages (four macOS
plural keys included), and keep
the Windows link labels named
as spec until they ship;
re-queue drift. Status at
D1083: Linux landed, iOS/macOS
staged, Android queued,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.235 Privacy Shield redacted spoken notices (D1085)

Source: mirror cycle 818 —
Android 0ec2935b Privacy Shield
redacted spoken readout i18n
(four keys × eleven locales,
sender/secret never spoken,
resolved per alert), Linux
landed PrivacySpokenL10nPolicy
931a35d1 + record 2c107ee4,
iOS staged
PrivacyShieldRedactedSpokenLabels
then landed it in cycle 819
(88658392, no shield seam yet),
macOS staged
MacPrivacyShieldSpokenLabels818,
Windows specced the
plural-aware completeness gate
T4433–T4442; Apple 6d3efa33
added the catalogValue plural
fallback. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: privacy-ux —
collect and reveal only what
the moment needs, explain the
value honestly and
specifically; its Apple
manifest/ATT machinery set
aside).

- **THE SHIELD SPEAKS WITHOUT NAMING** With Privacy Shield on, a spoken alert says only that something private arrived — four labels in eleven locales, resolved for each alert at the moment it speaks, never carrying the sender, the message body or any secret.

- **EVERY CHANNEL KEEPS THE SAME SECRET** The redaction is per channel, not per screen: voice, lock-screen and in-app spoken notices all drop sender and content the same way, so no surface leaks what another one hid.

- **LANDED, STAGED, SPEC — NAMED** Android originated the four-by-eleven labels, Linux landed the policy, iOS landed its stage a cycle later with no shield seam yet, macOS staged its labels, and Windows specced a plural-aware completeness gate T4433–T4442.

- **A GATE THAT COUNTS PLURALS TOO** Windows' completeness gate checks every locale has all four shield labels and that plural forms resolve by rule — a missing translation falls back cleanly instead of speaking a raw key.

- **PRIVACY SHIELD · DEFECTS NAMED** Speaking a sender, body or secret under the shield, resolving the wording once instead of per alert, one channel redacting while another leaks, a raw key spoken aloud, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve the four shield
labels per alert in eleven
locales, never speak sender,
body or secret on any channel,
land the macOS stage and the
iOS shield seam, and keep the
Windows completeness gate named
as spec until it ships;
re-queue drift. Status at
D1085: Android origin, Linux
and iOS landed, macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.236 Mic progress, wardrobe picker races, brand labels (D1087)

Source: mirror cycle 819 —
Android b6db794e (mic progress
deadlock + BoM picker races +
timeout plurals), 0b4b2cfd
(logo TalkBack descriptions
×11), c21e085e (crystal loader /
logo / teleport hero
descriptions ×11); iOS already
carries the logo descriptions
and mirrored the timeout
plurals in 1a18c4e5. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: screen-reader —
descriptions name the element
for TalkBack/VoiceOver,
decorative images stay silent,
reading order matches visual
order; its NVDA/JAWS tooling
set aside).

- **THE MIC NEVER WAITS ON THE SCREEN** Capture and playback progress post to the UI thread without blocking, and a post that lands after stop is dropped by the still-recording flag — a stalled screen can no longer wedge recording past a focus-loss stop.

- **THE WARDROBE PICKER ANSWERS ONCE, CURRENTLY** Each filter run claims a generation up front and finishes even when worn-state changes re-emit; only the newest generation may publish, so the first result is never starved by repeated cancel-and-requeue.

- **THE BRAND SPEAKS ITS NAME IN EVERY LOCALE** Logo, crystal loader and teleport hero carry screen-reader descriptions in eleven locales — 'Linkpoint logo', 'Loading', 'Teleport transition progress' — with decorative images staying silent and custom descriptions passing through.

- **LANDED, MIRRORED, OWED — NAMED** Android originated all three fixes (b6db794e, 0b4b2cfd, c21e085e); iOS already carries the logo descriptions and the timeout plurals, and the other shells owe the mic post, the picker guard and the crystal labels.

- **MIC, PICKER + LABELS · DEFECTS NAMED** Blocking the capture loop on the UI thread, publishing a stale filter generation, last-writer-wins picker results, a hard-coded English brand description, and a decorative image announcing itself are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells post mic progress
non-blockingly with the flag
guard, generation-guard picker
publication, and localise logo /
crystal / teleport-hero
descriptions in eleven locales
with decorative images silent;
re-queue drift. Status at
D1087: Android origin, iOS
partially mirrored, other
shells owed — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.237 Timeout plurals, Traveller fallback, Linux mic post (D1089)

Source: mirror cycle 820 —
Android 31194639 (timeout-plural
call-site repair), Apple
88658392..3cbaabb1 (timeout
format internal, Traveller
fallback staged), Linux
b3cc06b5 (mic-progress post
landed), macOS timeout plural
staged, Windows wardrobe
picker guard specced
T4483–T4492. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
i18n-localization — support
pluralization, fallback to the
default language for a missing
translation, no hard-coded
strings; its framework
machinery set aside).

- **THE TIMEOUT COUNT CHOOSES ITS FORM AT THE CALL SITE** The repaired call sites pass a plural resource, not a plain string: the selector count stays an Int for choosing the form while the formatted value stays a Long, changed together so a timeout never prints a raw key, a truncated count, or a hand-made (s).

- **A MISSING TRAVELLER LABEL FALLS BACK, NOT BLANK** The Traveller fallback covers one label in eleven locales: when a locale has no Traveller wording yet, the reader gets the default-language label instead of an empty row or a raw key, and the gap stays countable.

- **THE MIC POST LANDS ON LINUX TOO** Linux landed the mic-progress post policy (b3cc06b5): progress reaches the UI without blocking capture, matching Android's contract, with strict sanitizer replica checks passing and the full test run still deferred.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android repaired the timeout call sites (31194639); Apple carries the timeout format internally and staged the Traveller fallback; macOS staged the timeout plural; Windows specced the wardrobe picker guard T4483–T4492; Linux landed the mic post. Staged and spec work is not called shipped.

- **TIMEOUT, TRAVELLER + MIC · DEFECTS NAMED** A plain string where a plural belongs, selector and format counts drifting apart, a blank or raw-key Traveller fallback, staged work described as shipped, and a mic post that blocks capture are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells pass plural resources at
timeout call sites with selector
and format counts changed
together, fall back rather than
blank on a missing Traveller
label, and post mic progress
without blocking capture;
re-queue drift. Status at
D1089: Android and Linux
landed, Apple and macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.238 SDK platform names, Traveller landed, BoM generation guard (D1091)

Source: mirror cycle 821 —
Apple s1645 (aaed2adf..8bc0c57e,
vtool SDK platform names
xros/xrsimulator), iOS Traveller
fallback landed 680167ff, Linux
BoM picker generation guard
landed 6daa1795/3d2ce3ee, macOS
Traveller/web-link staged,
Android last three (s) keys
specced as atomic plurals,
Windows marketing-to-SDK mapping
specced T4503–T4512. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: platform-design
— one design across platforms,
each platform's own names and
terms honoured, WCAG 2.2 as the
accessibility yardstick; its
upstream bundle not installed).

- **TOOLS GET SDK NAMES, READERS GET MARKETING NAMES** vtool is told xros for a visionOS device and xrsimulator for its simulator — never the marketing name. The mapping lives in one table, device and simulator never swap, and an unknown platform fails closed instead of guessing a name.

- **THE TRAVELLER FALLBACK HAS LANDED ON IOS** iOS landed the Traveller fallback (680167ff): one label in eleven locales, and a locale without its own wording shows the default-language label rather than a blank row or a raw key. What was staged last cycle is shipped there now, and named so.

- **ONLY THE NEWEST PICKER GENERATION PUBLISHES** Linux landed the BoM picker generation guard (6daa1795, 3d2ce3ee): each filter run claims a generation up front, and a slow older run finishing late drops its result instead of overwriting the list the reader is already looking at.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Apple landed the vtool SDK names (s1645, 8bc0c57e) and iOS the Traveller fallback; Linux landed the generation guard; macOS staged Traveller and web-link labels; Android specced its last three (s) keys as atomic plurals; Windows specced the marketing-to-SDK mapping T4503–T4512. Staged and spec work is not called shipped.

- **SDK NAMES, TRAVELLER + GUARD · DEFECTS NAMED** A marketing name handed to vtool, device and simulator names swapped, a stale picker generation publishing over a newer list, plural keys landing one at a time, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells pass SDK platform names
(xros/xrsimulator) to vtool from
one mapping table and fail closed
on an unknown platform, fall back
rather than blank on a missing
Traveller label, publish only the
newest picker generation, and land
the remaining (s) keys as atomic
plurals; re-queue drift. Status
at D1091: Apple, iOS and Linux
landed, macOS staged, Android and
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.239 Planet viewport labels, AO per-slot cycling, Filament backoff (D1093)

Source: mirror cycle 822 —
Android merge wave to c2bf41dc
(AO per-slot cycling 88a4220f,
seventeen labels in eleven
locales; planet TalkBack labels,
two in eleven locales; Filament
Vulkan crash-loop guard; GLES
low-memory), Linux planet
viewport policy landed 5d38d918,
iOS and macOS planet labels
staged with no Apple planet
surface yet, Windows Filament
begin-frame backoff specced
T4533–T4542. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
screen-reader — reading order
matches visual order, spoken
labels carry what the eye gets,
announcements managed, focus
visible; its NVDA/VoiceOver/JAWS/
TalkBack tooling set aside, no
such reader runs in this sandbox).

- **THE PLANET VIEW IS DESCRIBED ALOUD** Two planet viewport description labels in eleven locales give the spoken reader what the eye gets from the globe — a description that follows the view, in the reader's language, not a silent picture. Linux landed it (5d38d918); iOS and macOS staged the same labels, with no planet surface on Apple yet.

- **EACH AO SLOT CYCLES ON ITS OWN** Android's AO per-slot cycling (88a4220f, seventeen labels in eleven locales) advances each animation slot independently — changing one slot never restarts its neighbours, and every slot is named for the spoken reader.

- **A CRASHING FRAME BACKS OFF, IT DOES NOT LOOP** The Filament Vulkan crash-loop guard spaces out begin-frame retries with a clamped backoff instead of hammering a failing renderer, and the GLES low-memory path degrades rather than dying. Windows specced the backoff T4533–T4542; Android specced the same guard.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android landed the AO per-slot cycling and planet TalkBack labels in its merge wave to c2bf41dc; Linux landed the planet viewport policy; iOS and macOS staged the planet labels; Windows specced the Filament backoff T4533–T4542. Staged and spec work is not called shipped, and Android's three (s) keys are still unlanded.

- **PLANET, AO + FILAMENT · DEFECTS NAMED** A planet view with no spoken description, one AO slot restarting the rest, a begin-frame retry loop with no backoff, a stub sit-override mode, a SmartSit yielded flag aliased to another state, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells describe the planet view
aloud in eleven locales, cycle
each AO slot without restarting
its neighbours, back off clamped
on begin-frame failure, and
resolve the sit-override stub and
SmartSit alias; re-queue drift.
Status at D1093: Android and
Linux landed, iOS and macOS
staged, Windows spec — adoption
is **unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android
run.

### C.240 Expandable-state labels (D1095)

Source: mirror cycle 823 —
Android localized expanded/
collapsed state 19487cf3 (two
existing keys in eleven locales,
no English default; benchmark,
GLES and test work internal),
Linux expandable-state policy
landed d66e7dfe, iOS and macOS
staged their two-by-eleven label
sets, Windows specced resilient
frame timing T4553–T4562. The
readout sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill: aria — roles,
states and properties carry what
the eye gets; its framework
machinery set aside).

- **OPEN OR SHUT, SAID IN YOUR LANGUAGE** Two existing keys — expanded and collapsed — now resolve in eleven locales (Android 19487cf3), so a disclosure row speaks whether it is open or shut in the reader's own language, not in borrowed English.

- **THE CHEVRON IS NOT THE STATE** A turned chevron is decoration for the eye; the state itself is a property the spoken reader is told, and it flips in the same moment the panel opens or closes — picture and announcement never disagree, and focus stays on the row that was toggled.

- **NO ENGLISH DEFAULT HIDES A MISSING LOCALE** There is no English default behind these labels: a locale that lacks one shows up as a gap to fix, instead of quietly speaking English and looking finished.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android landed the localized state labels (19487cf3) and Linux landed the same policy (d66e7dfe); iOS and macOS staged their two-by-eleven label sets; Windows specced resilient frame timing T4553–T4562. Staged and spec work is not called shipped, and Android's three (s) keys and AO defects still remain.

- **EXPANDABLE STATE · DEFECTS NAMED** An English expanded or collapsed spoken in another locale, a chevron turned while the spoken state stays stale (or the reverse), focus lost when a panel toggles, an English default papering over a missing translation, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells speak expanded/collapsed
from the two localized keys in
eleven locales with no English
default, keep the spoken state
in step with the chevron, and
hold focus on the toggled row;
re-queue drift. Status at D1095:
Android and Linux landed, iOS
and macOS staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.241 Cache labels + picker fairness (D1097)

Source: mirror cycle 824 —
Android cache telemetry, bucket
and size-preset labels cac708a5
(ten labels in eleven locales)
plus picker-starvation,
register-before-start and
draw-phase fixes 5176cc1e; Linux
cache policy landed 9c2f129a, iOS
staged its picker guard, macOS
staged its cache labels, Windows
specced register-before-start
T4583–T4592. The readout sits in
Settings in both renderers, five
states, cyclable for review.
Verification lens applied (skill:
telemetry-essentials — structured,
searchable labels, registration
once before start, no private
data in telemetry; its Elixir
machinery set aside).

- **CACHE NUMBERS, SAID IN YOUR LANGUAGE** Ten cache telemetry, bucket and size-preset labels resolve in eleven locales (Android cac708a5), so how full each bucket is and which size preset is chosen read as structured, searchable labels in the reader's language — counts and bucket names only, never private names or content attached.

- **A BUSY PICKER MUST NOT STARVE THE REST** Picker filtering is bounded and yields (Android 5176cc1e): a long filter run never monopolises input or the frame, the reader can keep typing or back out, and a superseded run drops its result instead of publishing over the newer list.

- **REGISTER BEFORE YOU START, DRAW IN PHASE** Handlers register before the work they watch begins, so the first event is never missed and registration happens once, not again on every restart; drawing happens in the draw phase, never mid-update where a half-changed list could paint.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android landed the cache labels and picker fixes (cac708a5, 5176cc1e) and Linux landed the cache policy (9c2f129a); iOS staged its picker guard and macOS staged its cache labels; Windows specced register-before-start T4583–T4592. Staged and spec work is not called shipped, and Android's three (s) keys and CI still remain.

- **CACHE + PICKER · DEFECTS NAMED** A hardcoded English cache label, telemetry carrying private names or content, a picker filter starving input, a handler registered after start (or registered twice), drawing out of phase, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve the ten cache
labels in eleven locales with no
private data attached, bound
picker filtering so it yields,
register handlers once before
start, and draw only in phase;
re-queue drift. Status at D1097:
Android and Linux landed, iOS
and macOS staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.242 AO slots + sit-mode codec (D1099)

Source: mirror cycle 825 —
Apple AO per-slot, sit-mode and
codec work s1650, iOS picker
generation guard landed
f908743c, Linux per-slot policy
landed 4382727a, macOS staged
the picker guard, Windows
specced AO slot-config,
sit-mode and codec T4603–T4612,
Android specced benchmark and
dropdown automation IDs. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: ui-a11y — visible
labels, semantics before ARIA,
44px targets, visible focus;
its StyleSeed framing set
aside).

- **EACH AO SLOT KEEPS ITS OWN SETTINGS** Per-slot AO configuration is its own record (Apple s1650, Linux AoPerSlotConfigPolicy): changing one slot's animation, timing or sit behaviour never rewrites its neighbours, and the panel names which slot is being edited so a change lands where the reader thinks it does.

- **SIT MODE SAYS WHAT IT WILL DO** Sit mode is an explicit choice, not a side effect: off, always and smart sit are named states the reader can see and change, and the stored form round-trips through the codec without quietly turning one mode into another.

- **WHAT SAVES IS WHAT LOADS BACK** The AO codec writes slot configuration in one canonical form and reads that same form back: a saved setup reloads as the setup that was saved, unknown or malformed entries fail visibly instead of half-applying, and no slot silently resets to a default.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Apple landed the AO per-slot, sit-mode and codec work (s1650) and iOS landed the picker generation guard (f908743c); Linux landed its per-slot policy (4382727a); macOS staged the picker guard; Windows specced AO slot-config, sit-mode and codec T4603–T4612; Android specced its benchmark and dropdown automation IDs, with CI, the held minimap and picker chunks and three (s) keys still owed. Staged and spec work is not called shipped.

- **AO SLOTS + CODEC · DEFECTS NAMED** Editing one slot and changing another, a sit mode that flips on save or load, a codec that drops or defaults a slot without saying so, a dropdown with no stable automation ID for assistive tooling to find, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep each AO slot's
configuration independent, name
sit mode explicitly, round-trip
slot configuration through one
canonical codec with visible
failure on malformed entries,
and give dropdowns stable
automation IDs; re-queue drift.
Status at D1099: Apple, iOS and
Linux landed, macOS staged,
Windows and Android spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.243 Cache plurals + canonical sit form (D1101)

Source: mirror cycle 826 —
Android cache-count CLDR plurals
60d6af71 (three keys, eleven
locales, zero-suppressed,
hits-keyed selector), Apple AO
sit-mode canonical decode
02d10712 mirrored on Linux
(e57d7975, b9565206), iOS staged
cache plurals, macOS staged
dropdown automation ID, Windows
specced T4633–T4642. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill:
localization-design — never size
to English copy, flexible
containers, locale-aware number
forms; its RTL and cultural
sections set aside for this
count readout).

- **CACHE COUNTS FOLLOW YOUR LANGUAGE'S PLURALS** Three cache-count keys run across eleven locales (Android 60d6af71): the CLDR plural category for the number picks the wording — one, few, many or other as that language actually counts — never an English one-versus-the-rest rule with translated words poured into it, and the readout flexes instead of truncating when a locale's form runs long.

- **ZERO STAYS QUIET, THE HITS PICK THE FORM** An empty bucket says nothing at all: zero counts are suppressed rather than announced as a line of zeroes, and the plural selector is keyed on the hits count itself, so the grammar always follows the number the reader is looking at.

- **ONLY SMART IS WRITTEN DOWN** The canonical AO sit-mode form (Apple 02d10712, Linux e57d7975 and b9565206) names SMART explicitly and lets the other modes decode from the one canonical spelling: there is no second way to write the same mode, so two shells can never disagree about what a saved setup means.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android landed the cache-count plurals (60d6af71); Apple landed the canonical sit-mode decode (02d10712) and Linux landed its mirror (e57d7975, b9565206); iOS staged the cache plurals; macOS staged the dropdown automation ID; Windows specced T4633–T4642. Staged and spec work is not called shipped.

- **CACHE PLURALS + SIT FORM · DEFECTS NAMED** An English plural rule wearing translated words, a zero count announced instead of suppressed, a plural selector keyed on some other number than the hits shown, a second spelling for a sit mode, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells pluralise cache counts by
CLDR category in eleven locales
with zero suppressed and the
selector keyed on hits, and
decode sit mode from the one
canonical form with only SMART
explicit; re-queue drift. Status
at D1101: Android, Apple and
Linux landed, iOS and macOS
staged, Windows spec — adoption
is **unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.244 AO controller (D1103)

Source: mirror cycle 827 —
Apple AO controller fb6d615c
(per-slot cycling, transport,
mouselook, smart-sit, HUD
yield), Linux cache plurals
357ff350, Android verified-already
with the fresh-default SMART vs
Apple legacy OFF asymmetry
flagged, iOS doc record 887666d3,
macOS staged cache plurals,
Windows specced T4653–T4662.
The readout sits in Settings in
both renderers, five states,
cyclable for review. Verification
lens applied (skill:
threejs-game-ui-designer — HUD
states wired to game state, stable
dimensions, touch targets, text
fit; its Three.js scene machinery
set aside for this readout).

- **EACH SLOT CYCLES ON ITS OWN CLOCK** The AO controller (Apple fb6d615c) cycles animations per slot: each slot keeps its own timing and order, so a stand cycle never resets a sit or a walk, and pausing one slot leaves the others running as set.

- **TRANSPORT AND MOUSELOOK SAY WHAT THEY HOLD** Play, pause and stop act on the slot they name, and mouselook is a named state the controller holds or releases — entering mouselook never silently stops the AO, and leaving it returns control to the slot that had it.

- **THE HUD YIELDS, SMART-SIT KEEPS ITS NAME** When a worn HUD takes the screen the AO controller yields instead of fighting it for input, and smart-sit stays the named mode it was set to. One asymmetry is flagged, not hidden: a fresh Android setup defaults to SMART while a legacy Apple setup reads OFF — the readout names both until the shells agree.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Apple landed the AO controller (fb6d615c) and Linux landed the cache plurals beside it (357ff350); Android verified its AO sit handling already matched, with the fresh-default asymmetry flagged; iOS landed a doc record (887666d3); macOS staged its cache plurals; Windows specced the AO controller T4653–T4662. Staged and spec work is not called shipped.

- **AO CONTROLLER · DEFECTS NAMED** One slot's cycle resetting another, transport acting on a slot it does not name, mouselook silently stopping the AO, the controller fighting a worn HUD for input, a fresh-versus-legacy sit default hidden instead of named, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells cycle AO slots
independently, name transport
and mouselook state, yield to a
worn HUD, and resolve or keep
naming the fresh-SMART vs
legacy-OFF sit default; re-queue
drift. Status at D1103: Apple
and Linux landed, Android
verified-already, iOS doc record,
macOS staged, Windows spec —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.245 AO drawer (D1105)

Source: mirror cycle 828 —
Apple AO drawer/settings UI
ae0422aa (three-mode sit,
yield-HUD/mouselook, per-slot
cycle/shuffle/stepper, transport
canStep, click-to-play, 16 keys
x11) mirroring Android's
WorldAoDrawer, Linux landed
ecd38367, macOS staged, Windows
AO 11-slots spec T4683–T4692,
Android verified-already (its
queryJob race fix dfd492b7 is
internal, no design facet), iOS
staged audit with HUD/mouselook
sources inert. The readout sits
in Settings in both renderers,
five states, cyclable for review.
Verification lens applied (skill:
ui-a11y — 44px targets, keyboard
reachability, visible labels,
no information by colour alone;
its StyleSeed machinery set
aside for this readout).

- **THE DRAWER HOLDS SIT, YIELD AND MOUSELOOK** The AO drawer (Apple ae0422aa, mirroring Android's WorldAoDrawer) puts the three-mode sit selector beside the yield-to-HUD and mouselook toggles, so what the AO will do on sit, under a worn HUD, and in mouselook is set in one place and named in sixteen keys across eleven locales.

- **EVERY SLOT STEPS, SHUFFLES AND PLAYS ON TAP** Each slot carries its own cycle time and shuffle, the transport steps only where canStep says a step exists, and tapping an animation plays it. Legacy sync stays Always-only, and the eleven AO slots some shells still lack are named as missing, never silently dropped from the drawer.

- **THE DRAWER'S LIMIT IS NOT THE CODEC'S LIMIT** The drawer clamps cycle time to 5–180 seconds for editing while the codec accepts 5–600, and the two ranges stay distinct instead of one quietly rewriting the other. Where a shell has no live HUD or mouselook source yet, that source reads inert and is named as such — never faked to look wired.

- **ORIGIN, LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android is the drawer's origin and verified already matching; Apple landed the drawer UI (ae0422aa) and Linux landed its policy (ecd38367); macOS staged its drawer options; iOS staged an audit with HUD and mouselook sources still inert; Windows specced the eleven missing slots T4683–T4692. Android's queryJob race fix is internal and carries no design facet.

- **AO DRAWER · DEFECTS NAMED** A sit mode the drawer cannot name, a step offered where canStep is false, tap-to-play playing a different slot, the 5–180 editing clamp silently narrowing a stored 5–600 value, a faked HUD or mouselook source, a missing slot hidden instead of named, and staged work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep sit/yield/mouselook
in one named drawer, gate
stepping on canStep, keep the
5–180 editing clamp distinct
from the 5–600 codec range,
name inert HUD/mouselook
sources and the eleven missing
slots; re-queue drift. Status at
D1105: Android origin
verified-already, Apple and
Linux landed, macOS and iOS
staged, Windows spec — adoption
is **unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.246 AO parity + rename/move (D1107)

Source: mirror cycle 829 —
Apple's newest landing CI-only
(s1656, no user-facing
contract); iOS landed the
eleven missing AO slots for
24-slot parity (4cf8dfd3,
detect precedence, fallback,
ZHAO 48 tokens); Linux landed
AO rename/move (d11b74f4 +
record 24fce80c); Android
verified already matching
rename/move; macOS staged
rename/move behind its gate;
Windows specced the
CrystalLoader draw phase
T4703–T4712. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
animation-motion-design —
identity survives reorder,
reduced-motion respected, no
layout-property animation;
its Motion/View-Transitions
machinery set aside for this
readout).

- **TWENTY-FOUR SLOTS, NONE LEFT AS A GAP** iOS landed the eleven AO slots it was missing (4cf8dfd3), reaching the full twenty-four with detect precedence, a named fallback, and forty-eight ZHAO tokens — so a profile carried across shells finds every slot it names instead of silently losing the ones a shell never had.

- **RENAME AND MOVE KEEP THE ANIMATION ITSELF** Renaming or moving an AO animation changes its label or its place, never its identity: Android already behaved that way, Linux landed the same policy (d11b74f4), and macOS staged it. A move that changes nothing writes nothing — persisting a no-op move, as Apple still does, is named a defect, not a save.

- **ONE CODEC ORDER, OR THE PROFILE LIES** The AO codec's set| field order differs between Android and iOS, swapping smart-sit and mouselook on a profile carried across — the file loads, the settings are wrong, and nothing says so. Until the order aligns, that swap is a named defect; a profile must mean the same thing on every shell that opens it.

- **CI-ONLY, LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Apple's newest landing was CI-only (s1656, no user-facing contract); iOS landed the twenty-four slots and Linux landed rename/move; Android verified already matching; macOS staged rename/move behind its gate; Windows specced the CrystalLoader draw phase T4703–T4712, a separate item named as spec, not shipped.

- **AO PARITY · DEFECTS NAMED** A slot a shell lacks dropped without naming, detect precedence overriding an explicit choice, a fallback with no name, rename or move minting a new animation, a no-op move persisted as a change, the smart-sit/mouselook codec swap, and staged or spec work described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells carry all twenty-four
AO slots with detect precedence
and a named fallback, keep
rename/move identity-preserving
with no-op moves writing
nothing, and align the codec
set| order so smart-sit and
mouselook never swap across
shells; re-queue drift. Status
at D1107: iOS and Linux landed,
Android verified-already, macOS
staged, Windows spec, Apple
CI-only — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.247 Locale batch — Auto-Pilot, transcript, graphics, receipt (D1109)

Source: mirror cycle 830 —
Android landed thirty-nine
i18n keys across eleven
locales covering Auto-Pilot,
transcript, graphics and
receipt wording; iOS landed
Auto-Pilot (baffc1eb); Linux
landed transcript (a60eb610);
macOS staged Auto-Pilot. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: localize — whole
sentences over concatenation,
expansion room, locale-aware
numbers and dates, RTL
attachment; its market-entry
machinery set aside).

- **THIRTY-NINE KEYS, ELEVEN LANGUAGES, FOUR SURFACES** Android's batch carries Auto-Pilot, transcript, graphics and receipt wording as thirty-nine keys in eleven locales — whole sentences a translator can reorder, never fragments glued around a name or a number, with room for the longer languages to grow without truncation.

- **AUTO-PILOT SPEAKS YOUR LANGUAGE** Auto-Pilot's announcements and controls read in the chosen language on Android, and iOS landed the same wording (baffc1eb); macOS has it staged behind its gate. A pilot that switches to English mid-route is a defect, not a fallback.

- **THE TRANSCRIPT KEEPS ITS WORDS LOCAL** Transcript headings and notices joined the batch, and Linux landed its side (a60eb610) — sender names, times and links stay attached to the line they belong to while the words around them follow the reader's language and direction.

- **LANDED, STAGED, UNVERIFIED — EACH NAMED AS IT IS** Android is the origin of the thirty-nine keys; iOS landed Auto-Pilot and Linux landed transcript; macOS staged Auto-Pilot. Graphics and receipt wording adoption on the other shells is unverified, and staged work is named staged, never shipped.

- **LOCALE BATCH · DEFECTS NAMED** A key missing in one locale falling back to English in silence, a sentence built by concatenation, a receipt amount or date formatted for the wrong locale, translated text truncated for lack of room, and staged wording described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells carry all thirty-nine
keys in eleven locales as
whole sentences, Auto-Pilot
and transcript wording in the
chosen language end to end,
receipt amounts and dates in
the reader's locale format,
and no silent English
fallback; re-queue drift.
Status at D1109: Android
origin, iOS and Linux landed
their facets, macOS staged,
graphics/receipt adoption
unverified — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.248 Export errors, sender headers, receipts (D1111)

Source: mirror cycle 831 —
Android landed grid-console
export-error wording (a1be594d)
plus a placeholder-escape fix
(d3a5be0e, b5e0d8df); Apple
landed transcript sender-header
wording (855beeec); iOS landed
receipt wording (56aa8fa8);
Linux landed its Auto-Pilot
announcement policy (fec8f781);
macOS staged the sender header;
Windows holds it as spec
T4753–T4762. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: error-messages
— clarity, context, and a next
step the reader can act on;
its compiler machinery set
aside).

- **EXPORT ERRORS SAY WHY, IN YOUR LANGUAGE** Android's grid-console export errors are three keys in eleven locales (a1be594d) — each one names what could not be written and what to try next, in the reader's language, never a raw storage code left to guess at.

- **PLACEHOLDERS SURVIVE TRANSLATION** The follow-up escaped fifty placeholders across twenty-seven lines (d3a5be0e, b5e0d8df) because unescaped defaults could not compile — every substituted name, count and path is audited so a translation can reorder the sentence without breaking the value it carries.

- **SENDER HEADERS AND RECEIPTS KEEP THEIR WORDS** Apple's transcript sender header is four keys in eleven locales (855beeec) and iOS landed receipt wording as eight more (56aa8fa8, catalog 4810 to 4818) — who spoke, when, and what was paid stay attached to the line they belong to.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android is the export-error origin; iOS landed receipt wording and Linux landed its Auto-Pilot announcement policy (fec8f781); macOS staged the sender header and Windows holds it as spec T4753–T4762. iOS still owes the grid-export form as a share sheet — Android's MediaStore route has no iOS equivalent to copy.

- **EXPORT + HEADER WORDS · DEFECTS NAMED** An export failure shown as a raw code or in silent English, an unescaped placeholder that breaks the build or swallows a value, a sender header detached from its message, a receipt amount in the wrong locale, MediaStore copied where a share sheet belongs, and staged or spec wording described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show export failures as
actionable sentences in the
chosen language, placeholders
escaped and audited in every
locale, sender headers attached
to their messages, receipts in
the reader's locale format, and
the iOS grid-export share-sheet
form landed rather than a
MediaStore copy; re-queue
drift. Status at D1111: Android
origin, iOS and Linux landed
their facets, macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.249 Upload decode, copy reasons (D1113)

Source: mirror cycle 832 —
Android landed commerce upload
decode-error wording (7f9ab7a9)
plus task-item copy typed
reasons (20c62856); iOS landed
both facets (0538675b, catalog
4818 to 4825, no live caller
wired yet); Linux landed its
upload/unpack error policy
(bdc2edaa); macOS staged the
copy facet with commerce
queued; Windows holds the copy
facet as spec T4783–T4792 with
commerce queued. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: axiom-localization —
whole localizable sentences
with translator context, never
concatenated fragments; its
Xcode catalog machinery set
aside).

- **UPLOAD DECODE FAILURES SPEAK PLAINLY** Android's commerce upload decode errors are three keys in eleven locales (7f9ab7a9) — when a file cannot be read as the asset it claims to be, the message says so in the reader's language instead of surfacing a decoder code to guess at.

- **COPY REASONS ARE TYPED, NOT GUESSED** Task-item copy failures carry four typed reasons in eleven locales (20c62856) — the reason travels as a type the interface can act on, and its wording is looked up whole, never parsed back out of a translated sentence.

- **WHOLE SENTENCES WITH TRANSLATOR CONTEXT** Each of the seven keys is one whole sentence with room to grow in translation, never fragments concatenated around a value — word order, plural shape and reading direction belong to the locale, not to the code that raised the error.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android is the origin for both facets; iOS landed both (0538675b, catalog 4818 to 4825, no live caller wired yet) and Linux landed its upload/unpack error policy (bdc2edaa); macOS staged the copy facet with the commerce facet queued, and Windows holds the copy facet as spec T4783–T4792 with commerce queued.

- **UPLOAD + COPY WORDS · DEFECTS NAMED** A raw decoder code shown to the reader, a silent English fallback, a copy reason parsed out of translated text, an error sentence built by concatenation, a landed catalog with no caller described as user-visible, and staged or spec wording described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show upload decode
failures as plain sentences in
the chosen language, copy
reasons typed end to end with
wording looked up whole, iOS
live callers wired to the
landed catalog, and the macOS
and Windows commerce facets
landed rather than queued;
re-queue drift. Status at
D1113: Android origin, iOS and
Linux landed, macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.250 Counted announcement plurals (D1115)

Source: mirror cycle 833 —
Android landed counted chat
announcement plurals (9802eb64,
five plural resources in eleven
locales, stable label identity
for the IM and conference
coalescers); Apple wired the
earlier upload labels live
(28ca9a9e); Linux landed the
plurals; iOS staged them (five
by eleven, 145 variations);
macOS staged the upload
commerce facet; Windows holds
the plurals as spec
T4803–T4812, flagging the
coalescer kind-wording and
language-change pending-drop
defects rather than copying
them. The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: intl — never
manual string concatenation,
locale from state, locale-aware
formatting; its Astro/CMS
machinery set aside).

- **COUNTED ANNOUNCEMENTS PICK THEIR FORM** Five counted chat announcements — new messages, group and conference, with and without a place named — are plural resources now (Android 9802eb64), resolved with the live count at announcement time in eleven locales, so one new message and five new messages are each the locale's own sentence, never a suffix glued on in code.

- **THE LOCALE DECIDES, NOT THE CODE** Each locale picks its CLDR quantity form for the count it is given — English one and other, other locales their own categories — and the counted label is a function of the count, not a format string filled in later; the English seam is singular at exactly one.

- **SAME LABELS, SAME COALESCER** Resolved labels keep a stable identity across recompositions, and the IM and conference coalescers are keyed on the conversation plus those labels — a language change re-keys them cleanly and must neither leave a pending announcement worded in the old language nor drop it silently.

- **LANDED, STAGED, SPEC — EACH NAMED AS IT IS** Android is the origin (9802eb64); Linux landed the plurals, iOS staged them (five by eleven, 145 variations) and Apple wired the earlier upload labels live (28ca9a9e); macOS staged the upload commerce facet, and Windows holds the plurals as spec T4803–T4812.

- **ANNOUNCEMENT PLURALS · DEFECTS NAMED** A plural built by concatenation, a count formatted before the locale sees it, a coalescer keeping stale labels after a language change or dropping a pending announcement on one, a kind word that misnames the conversation, and staged or spec plurals described as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve all five counted
announcements through the
locale's plural form at
announcement time, keep label
identity stable across
recomposition, re-key coalescers
on language change without
dropping or miswording a pending
announcement, and land the iOS,
macOS and Windows facets rather
than staging or specifying them;
re-queue drift. Status at
D1115: Android origin, Linux
landed, iOS and macOS staged,
Windows spec — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.251 AO slot precedence (D1117)

Source: mirror cycle 834 —
Android is the origin for the
AO slot contracts (PresenceAndAo
verified present on Android main
54183e81: FALL, TYPING,
CROUCH_WALK and GROUND_SIT slots,
ground-sit before seated and
crouch-walk before crouch in
detection, crouch-walk falling
back to crouch, Zhao parser
aliases for all four); the Apple
delta that prompted the cycle
(c2262aeb) was test alignment
and a catalog re-sort only, no
product change. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: state-machine —
explicit named transitions, no
implicit fallthrough between
states; its Godot node/resource
machinery set aside, the AO
slot set is an enum with a
precedence order, not per-state
enter/exit logic).

- **GROUND SIT WINS OVER SEATED** When the avatar is both seated and ground-sitting, the AO plays the ground-sit slot, never the chair sit: detection checks ground-sitting before seated, so the more specific posture is the one other people see (Android PresenceAndAo, verified on main 54183e81).

- **CROUCH-WALK BEFORE PLAIN CROUCH** Crouching while moving forward or strafing picks the crouch-walk slot; crouching still picks plain crouch. The moving check comes first in detection, and if no crouch-walk animation is loaded the slot falls back to crouch rather than to standing.

- **SLOT NAMES FORGIVE, BLANKS DO NOT GUESS** Fall, typing, crouch walk and ground sit are real AO slots, and a slot key is matched trimmed and case-insensitively — “  Fly_Up ” resolves. A null or blank key resolves to nothing: the AO keeps its current slot instead of inventing one.

- **ZHAO ALIASES LAND ON THE SAME SLOTS** Imported Zhao AO notecards name the same postures in their own words — fall and falling, typing, crouch walk, ground sit — and every alias lands on the one canonical slot, so an imported AO and a native one animate identically.

- **AO SLOT ORDER · DEFECTS NAMED** A chair-sit animation playing over a ground sit, crouch-walk collapsing to standing when its animation is missing, a blank slot key silently picking a slot, an alias resolving to a different posture than the native name, and a test-alignment or catalog re-sort described as a shipped behaviour change are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells detect ground-sit before
seated and crouch-walk before
crouch, fall back from
crouch-walk to crouch (never to
standing) when its animation is
missing, resolve slot keys
trimmed and case-insensitively
with null/blank resolving to no
change, and map the Zhao aliases
onto the same canonical slots;
re-queue drift. Status at
D1117: Android origin verified,
Apple test-aligned only, other
shells unverified — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.252 Minimap dual-stroke halos (D1119)

Source: mirror cycle 835 —
the Windows leg specified
minimap dual-stroke halos
(T4853–T4862, replica 21/0,
UNVERIFIED-ON-WINDOWS) against
the live Android minimap past
that cycle's brief range; the
cycle's other facets (iOS cache
labels, macOS plural specifier,
Linux Experiences policy) are
separate intakes. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill:
legibility-contrast-and-spacing
— graphical objects need 3:1
against what they sit on, and
colour-only state loses meaning;
its typography tracking/leading
machinery set aside, markers are
graphical objects over terrain,
not text).

- **TWO STROKES, ANY TERRAIN** Every minimap marker carries a dark outer stroke and a light inner stroke around its fill, so the same dot stays findable over pale sand, dark water, and busy parcel textures without recolouring it per region.

- **SHAPE SAYS WHO, COLOUR JUST HELPS** Self, friend, stranger, and object markers differ by shape as well as fill, so the halo never has to carry identity alone and colour-vision differences do not erase who is who.

- **HALO HOLDS AT EVERY ZOOM** The two strokes keep a constant screen width as the minimap zooms: markers grow with the map, their outlines do not thin into the terrain or swell until neighbouring dots merge.

- **OVERLAP STAYS READABLE** When markers cluster, the outer stroke separates each dot from the one beneath it, and the self marker draws last so your own position is never buried under a crowd.

- **MINIMAP HALOS · DEFECTS NAMED** A single-stroke marker that vanishes on same-toned terrain, identity carried by colour alone, a halo that scales away at one zoom extreme, and the self marker hidden under overlapping dots are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells draw both strokes on
every minimap marker, keep
identity in shape as well as
fill, hold stroke width constant
across zoom, and draw the self
marker last in clusters;
re-queue drift. Status at
D1119: Android live past the
c835 brief, Windows spec
T4853–T4862 unverified on
Windows, other shells
unverified — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.253 Gesture hotkeys (D1121)

Source: mirror cycle 836 —
Android gesture hotkeys
(833d4c05, in the 110c
merge-storm) with the Windows
gesture-hotkey spec
T4883–T4892; the cycle's other
facets (MCP control-center
l10n, quick-touch RLVa,
minimap halos, openImageError
picker) are separate intakes.
The readout sits in Settings
in both renderers, five
states, cyclable for review.
Verification lens applied
(skill: keyboard-navigation —
shortcuts must respect focus
and never fight the platform's
own keys; its focus-trap
machinery set aside, this is
binding semantics, not a
modal).

- **ONE CHORD, ONE GESTURE** Each gesture hotkey binds one key chord to one gesture, shown in Settings as the chord you press and the gesture it fires, so the binding can be read back without trying it.

- **SYSTEM CHORDS PASS THROUGH** Chords the operating system or browser owns are never consumed by a gesture binding: the system action still happens, and no gesture fires behind it.

- **TYPING NEVER TRIGGERS** While a text field has focus, gesture hotkeys stay silent — letters go into the message being typed, never into an animation.

- **CONFLICTS ARE NAMED, NOT STOLEN** Binding a chord that already fires another gesture names the clash and asks which binding wins, instead of silently taking the chord over.

- **GESTURE HOTKEYS · DEFECTS NAMED** A system chord swallowed by a gesture, a hotkey firing while typing in chat, a binding silently stealing another gesture's chord, and a chord shown differently from the one that fires are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells bind one chord to one
gesture readably in Settings,
never consume system chords,
stay silent while a text field
has focus, and name binding
conflicts instead of stealing
chords; re-queue drift. Status
at D1121: Android landed
833d4c05, Windows spec
T4883–T4892 unverified on
Windows, other shells
unverified — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.254 MCP relay words (D1123)

Source: mirror cycle 837 —
Android MCP HUD announcement
localization (980f368a) and
typed relay status (97b913b3),
iOS typed McpRelayStatus
(b279356a, six keys across
eleven locales), Linux MCP HUD
announce policy (317f4acf,
eleven keys across eleven
locales), Windows typed-relay
spec T4903–T4912. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: localization-design —
never size a container to
English copy, and never rely
on colour alone for meaning;
its RTL machinery set aside,
this is status wording).

- **RELAY STATUS IS A TYPE, NOT A SENTENCE** The MCP relay reports one typed status, and every surface words that same status for itself instead of passing a ready-made English sentence around.

- **HUD WORDS IN THE READER'S LANGUAGE** MCP HUD announcements resolve from eleven message keys across eleven locales at the moment they are shown, so the words on the HUD match the language the reader chose.

- **A MISSING LOCALE IS NAMED** When a locale has no wording for a relay or HUD message, the readout names the missing locale instead of quietly falling back to English as if nothing were absent.

- **ROOM FOR LONGER WORDS** Status and announcement text wraps in flexible-height rows rather than truncating, because translated wording runs longer than the English it replaces.

- **MCP RELAY WORDS · DEFECTS NAMED** A relay state parsed back out of its displayed label, HUD announcements hardcoded in English, a silent English fallback, and a status line clipped to fit English length are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells carry relay status as a
typed value worded per surface,
resolve HUD announcements from
keys in the reader's locale,
name any missing locale, and
let status text wrap instead of
clipping to English length;
re-queue drift. Status at
D1123: Android 980f368a +
97b913b3, iOS b279356a and
Linux 317f4acf landed, Windows
spec T4903–T4912 unverified on
Windows, macOS staged only —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.255 MCP URL check (D1126)

Source: mirror cycle 838 —
Android typed MCP URL
validation (24cffd6e, fourteen
kinds, seventeen keys across
eleven locales), typed core
reasons (8689bc4b) alongside;
Linux and Windows took the
validation (Windows spec
T4933–T4942), iOS typed
validation followed in cycle
839 (b3ee779f), macOS staged.
The readout sits in Settings
in both renderers, five states,
cyclable for review.
Verification lens applied
(skill: error-messages — clear
and actionable, show the
failing context, suggest the
fix, suppress cascades, keep a
machine-readable type; its
compiler-diagnostic machinery
set aside, this is a settings
surface).

- **A BAD URL GETS A NAMED KIND** When an MCP address fails validation, the result is one of fourteen typed kinds, so the surface can say what is actually wrong instead of showing a generic invalid-URL shrug.

- **ONE KIND, ONE MESSAGE** Each kind resolves from seventeen message keys across eleven locales, and only the first failing check is reported, so one bad address never cascades into a pile of errors.

- **SHOW THE PART THAT FAILED** The message names the part of the address that failed — scheme, host, port or path — without echoing any credential the address may carry.

- **SAY HOW TO FIX IT** Every kind carries a next step the reader can act on, such as adding the scheme or correcting the port, rather than leaving them to guess what changed.

- **MCP URL CHECK · DEFECTS NAMED** A single generic invalid-URL message for every failure, several cascading errors for one address, a credential echoed back in the message, and a kind with no fix suggested are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells validate MCP addresses
into the fourteen typed kinds,
report only the first failure
from the seventeen keys in the
reader's locale, name the
failing part without echoing
credentials, and suggest the
fix for every kind; re-queue
drift. Status at D1126:
Android 24cffd6e, Linux and
iOS b3ee779f landed, Windows
spec T4933–T4942 unverified on
Windows, macOS staged only —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.256 Upload defaults (D1128)

Source: mirror cycle 839 —
Android localized upload
default name/description and
thumbnail asset labels
(37b0f4cb, four keys across
eleven locales); Linux landed
the same defaults (21bcc827,
33d2a00e), macOS staged them,
iOS had the upload wording in
flight, and Windows spent the
cycle on typed core reasons
(spec T4953–T4962, a different
facet). The readout sits in
Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
localization-design — never
size a container to English
copy, design for text
expansion, full text stays
reachable; its RTL machinery
set aside, this is form
wording).

- **DEFAULTS START IN YOUR LANGUAGE** An upload's suggested name and description come from four keys across eleven locales, so the form opens already worded for the reader instead of in hardcoded English.

- **THUMBNAIL LABELS SAY WHAT THEY ARE** Thumbnail asset labels name the picture's job in the reader's language, never a filename or asset code standing in as the label.

- **ROOM FOR LONGER WORDS** Name, description and label rows wrap and grow with the translation — no container is sized to the English copy, and the full text stays reachable.

- **LANDED, STAGED, IN FLIGHT — NAMED** Android and Linux carry the localized defaults; macOS has them staged and iOS still has the work in flight, so no shell is claimed further along than it is.

- **UPLOAD DEFAULTS · DEFECTS NAMED** A hardcoded English default, a filename used as a thumbnail label, a row clipped to English length, and a language switch overwriting words the user already typed are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells open upload forms with
the suggested name, description
and thumbnail labels resolved
from the four keys in the
reader's locale, rows that grow
with longer translations, and
user edits never overwritten by
a language switch; re-queue
drift. Status at D1128:
Android 37b0f4cb and Linux
21bcc827/33d2a00e landed,
macOS staged, iOS in flight,
Windows spec T4953–T4962 covers
typed core reasons, not this
facet — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.257 Bar gating and relay host (D1130)

Source: mirror cycle 840 —
Android bar-gating (256256ab,
music/voice bars only on actual
state) and Apple MCP relay
redirect/host check (fb2d1445);
Linux landed the relay host
check (ee06b016, 9300fa36),
macOS staged relay validation,
Windows spent the cycle on
Sit/Stand (spec T4983–T4992, a
different facet), and iOS had
QuickTouch staged. The readout
sits in Settings in both
renderers, five states, cyclable
for review. Verification lens
applied (skill:
testing-for-open-redirect-
vulnerabilities — a redirect to
an unvalidated host is refused,
never followed; its payload
machinery set aside).

- **BARS FOLLOW REAL STATE** Music and voice bars appear only while music is actually playing or voice is actually active — never merely because a stream is configured or a channel exists.

- **ERRORS AND METERS STAY VISIBLE** Bar gating never hides what the user needs: error bars and metered bars stay visible even when the music and voice bars are gated away.

- **RELAY REDIRECTS REFUSED WHOLE** An MCP relay answer that redirects to a different host is refused entirely, never followed silently — the destination is never swapped under the user.

- **LANDED, STAGED — NAMED** Android carries the bar gating, Apple and Linux carry the relay host check, macOS has relay validation staged, and iOS still has QuickTouch staged, so no shell is claimed further along than it is.

- **BAR GATE AND RELAY · DEFECTS NAMED** A bar shown for an idle or merely configured stream, an error or meter hidden by the gate, a relay redirect followed to a swapped host, and staged work claimed as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show music/voice bars
only on actual playing/active
state, keep error and metered
bars visible under the gate,
and refuse MCP relay redirects
to another host whole rather
than following them; re-queue
drift. Status at D1130:
Android 256256ab, Apple
fb2d1445 and Linux
ee06b016/9300fa36 landed,
macOS staged, iOS QuickTouch
staged, Windows spec
T4983–T4992 covers Sit/Stand,
not this facet — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.258 Script caution and EEP (D1132)

Source: mirror cycle 841 —
Android script-caution i18n
(190ba614) and EEP chips /
default-name (e38cb9ee);
Apple s1669/s1670, iOS
QuickTouch landed (d002ea1f),
Linux bar-gating staged
(a45ee3eb), macOS typed core
reasons staged, Windows
script-caution spec
T5003–T5012. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill:
forgiveness-confirmation-and-
prevention — caution friction
matched to stakes, the safe
choice never buried, no
autopilot dismissal; its
type-to-confirm machinery set
aside, a script caution is a
light confirmation).

- **SCRIPT CAUTION SPEAKS YOUR LANGUAGE** The caution before a script runs resolves in the reader's locale across eleven languages, names what the script may do, and keeps the safe choice reachable — proceeding is never the preselected Enter target.

- **EEP CHIPS CARRY A REAL NAME** Environment preset chips show a meaningful default name instead of a blank or internal code, so the active sky is identifiable before it is applied.

- **UNKNOWN DISTANCE IS NEVER 0 M** When an RLVa distance cannot be measured it reads as unknown in words — never coerced to 0 m, which would claim the thing is already at your feet.

- **LANDED, STAGED — NAMED** Android carries the script-caution wording and EEP chips, iOS landed QuickTouch, Linux has bar-gating staged, macOS has typed core reasons staged, and Windows holds the script-caution spec, so no shell is claimed further along than it is.

- **SCRIPT CAUTION AND EEP · DEFECTS NAMED** A caution left in hardcoded English, Proceed preselected for Enter, an EEP chip with a blank or code-only name, an unknown distance shown as 0 m, and staged work claimed as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells resolve the script
caution in the reader's locale
with Proceed never preselected,
show EEP chips under a real
default name, and read an
unknown RLVa distance as
unknown, never 0 m; re-queue
drift. Status at D1132:
Android 190ba614/e38cb9ee and
iOS QuickTouch d002ea1f landed,
Linux and macOS staged,
Windows spec T5003–T5012 —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.259 Camera decode and prim shape (D1134)

Source: mirror cycle 842 —
Android camera decode-failure
i18n (upload_camera_decode_failed
across eleven locales,
022c3a0e..cd66523e) and the
414539d4 prim-shape contract
extract; Linux landed staged
bar-gating (c8a25461) and MCP
relay status (ceda3423 +
bccdfdac), iOS and macOS staged
QuickTouch dispatch, Windows
camera decode spec T5033–T5042.
The readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: error-recovery — a
non-retriable failure is named
and routed to a different input,
never retried unchanged;
partial progress is reported
transparently, staged work is
not claimed as delivered; its
multi-model machinery set aside,
this is an upload surface).

- **A CAMERA IMAGE THAT WILL NOT DECODE SAYS SO** When a camera image cannot be decoded, the failure is named in the reader's locale across eleven languages and the next step is a retake or a different image — the same undecodable bytes are never retried as if time would fix them.

- **PRIM SHAPE GAPS ARE NAMED, NOT SMOOTHED OVER** PRISM and RING profile curves still differ between shells (2 against Apple's 3, to verify against Firestorm), a preset click can lose the hollow nibble, and hollow/hole controls are missing — each gap is shown where it bites instead of silently approximating the shape.

- **STAGED FEEDBACK IS NOT DELIVERED FEEDBACK** QuickTouch dispatch is staged on iOS and macOS: a policy that decides the feedback but has no dispatch site wired must not claim the wearer felt anything until the wiring lands.

- **LANDED, STAGED, SPEC — NAMED** Android carries the camera decode wording, Linux landed bar-gating and MCP relay status, iOS and macOS hold QuickTouch staged, and Windows holds the camera decode spec, so no shell is claimed further along than it is.

- **CAMERA DECODE AND PRIM SHAPE · DEFECTS NAMED** A generic or hardcoded-English decode error, retrying the same undecodable image, a preset click silently dropping the hollow nibble, missing hollow controls hidden from the builder, and staged dispatch claimed as delivered are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name a camera decode
failure in the reader's locale
with a retake-or-different-image
next step, show the prim shape
gaps (profile curve, hollow
nibble, missing hollow controls)
where they bite, and claim
QuickTouch feedback only once
dispatch is wired; re-queue
drift. Status at D1134: Android
camera wording and Linux
bar-gating/relay status landed,
iOS and macOS QuickTouch staged,
Windows spec T5033–T5042 —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.260 Declutter and perms (D1136)

Source: mirror cycle 843 —
Android declutter slices 4+9+12
(e2997c0d, PR #2444) and
object-buy next-owner perm
labels (e3e2b16a); Linux landed
the perm labels (59881d56),
Windows perm-label spec
T5053–T5062, Apple s1672
bar-gating parcel HUD, iOS
QuickTouch dispatch landed
(e00c0450) with the blocked
path awaiting an RLVa verdict
source, macOS camera
decode-failure staged. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: progressive-disclosure-
defaults-and-tucking — tuck
what supplements the primary
task, default the first and
required sections open,
remember the state the user
chose, and never bury pending
or error work inside a
collapsed section; its
analytics thresholds set aside,
the app's own slices decided).

- **THE SIDE PANE IS OPT-IN, NOT A TAX** On wide and foldable screens the 44% side pane starts collapsed and a 48dp toggle rail is the only permanent affordance, with show and hide named in eleven locales — Ctrl+K pane cycling and the persistent radar run only while the pane is actually visible.

- **MORE AND SETTINGS START TUCKED, NOT EMPTY** The More hub's System and Account section and the Settings panels start collapsed behind 48dp toggle headers, while the brand header and Appearance stay open — search, category and deep links still expand what they point at, and the state you choose is remembered.

- **NEXT-OWNER PERMS READ IN YOUR LANGUAGE, IN ORDER** An object-buy readout names Copy, Modify and Transfer — or No transfer — in the reader's locale across eleven languages, always in that order, so what the next owner may do is never a hardcoded-English guess or a shuffled list.

- **LANDED, SPEC, BLOCKED — NAMED** Android carries the declutter slices and perm labels and Linux landed the perm labels, Windows holds the perm-label spec, iOS QuickTouch dispatch landed with its blocked path still awaiting an RLVa verdict source, and the parcel HUD surfaces failed, blocked and paused states for recovery instead of hiding them.

- **DECLUTTER AND PERMS · DEFECTS NAMED** A side pane forced open by default, every section open until it dwarfs the screen, a pending outbox or quick tile buried inside a collapsed section, perm labels hardcoded in English or out of order, and a blocked QuickTouch claimed as delivered are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells start the side pane
collapsed behind its toggle
rail, start More's System and
Account and the Settings panels
collapsed except brand and
Appearance with pending work
still visible and chosen state
remembered, and read
next-owner perms in-locale in
Copy, Modify, Transfer order;
claim QuickTouch blocked only
once an RLVa verdict source
exists; re-queue drift. Status
at D1136: Android declutter and
perm labels and Linux perm
labels landed, Windows spec
T5053–T5062, iOS QuickTouch
blocked path awaiting a verdict
source, macOS staged —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.261 Hollow prims and honest staging (D1138)

Source: mirror cycle 844 —
Android prim hollow shape and
hole-size spec (head a708fd60,
profile curve 2 vs Apple's 3
not flipped, rez check owed),
Windows declutter slices
4/9/12 spec T5083–T5092, iOS
object-buy next-owner perm
labels staged (discard if
s1673 lands them), macOS
script-caution group notice
staged with eleven-locale
wording owed verbatim and
object-buy keys unreadable
locally, Linux camera
decode-failure wording landed
and pushed (73a04e8d). The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: honesty — say plainly
what is wrong or unfinished
instead of smoothing it over;
a staged or spec slice is
named as such, never dressed
as shipped).

- **HOLLOW STAYS A QUESTION UNTIL IT REZZES** The hollow shape and hole-size controls are specified for Android, not shipped, and the profile-curve value stays at 2 against Apple's 3 until an in-world rez check settles which one the grid actually renders — the builder sees the gap named, never a value quietly flipped underneath a saved build.

- **TUCKED ON PAPER IS NOT TUCKED ON SCREEN** The Windows declutter slices for the side pane, More and Settings exist as a written spec, so the design shows the collapsed-by-default intent while labelling it spec — nobody is told their screen already starts tucked when the shell has not landed it yet.

- **A LABEL YOU CANNOT READ IS NOT A LABEL TO GUESS** The iOS object-buy next-owner perm labels are staged and get discarded if the parallel slice lands them first, and the macOS perm keys that could not be read locally stay queued unread — Copy, Modify and Transfer are shown only where the words were actually verified.

- **ONE LANDED, THE REST NAMED AS THEY STAND** Linux landed and pushed the camera decode-failure wording in eleven locales; macOS holds the script-caution group notice staged with its eleven-locale wording still owed verbatim, iOS holds the perm labels staged, and Android hollow plus Windows declutter are spec-only.

- **HOLLOW AND STAGING · DEFECTS NAMED** Flipping the profile curve from 2 to 3 without the rez check, presenting a spec or a staged slice as shipped, guessing at unreadable macOS perm keys, keeping a duplicate staged copy after the parallel slice lands, and shipping the macOS script caution in English only are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep the profile curve
unflipped until the rez check
settles it, label Windows
declutter and Android hollow
as spec until they land,
discard the staged iOS perm
labels if s1673 lands first,
read the macOS perm keys
before showing them, and carry
the script caution verbatim in
eleven locales; re-queue drift.
Status at D1138: Linux camera
wording landed, iOS and macOS
staged, Android and Windows
spec-only — adoption is
**unverified in-app**, and the
live HUD/AO session remains
queued for Joe's PC/Android run.

### C.262 Mic, clip and BuildStudio wording (D1140)

Source: mirror cycle 845 —
Android mic typed localized
failures (6049d9a1), UUID
clip/classified i18n (4474993e)
and BuildStudio i18n (1436e802),
spec-recorded, Publish #697
failed with no ship; Linux
MicRecorderErrorPolicy landed
(c71205cb); iOS declutter-4
landed (a5242499) with the
duplicate object-buy stage
discarded; macOS object-buy
perm labels staged; Windows
BuildStudio i18n spec
T5103–T5112. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: ui-a11y —
error text clear and tied to
its control, visible labels,
48px touch target, status
announced, nothing carried by
colour alone).

- **A DEAD MIC SAYS WHICH DEATH** When recording cannot start, the failure is typed and read in the user's locale — permission, device, or recorder — never one generic English shrug; the person is told what to fix before they try speaking again.

- **A COPIED UUID KEEPS ITS NAME IN EVERY LOCALE** Clipboard and classified-item labels travel with the identifier they describe, translated as a pair, so a pasted UUID never arrives stripped of what it points at or labelled in a language the reader did not choose.

- **BUILD STUDIO SPEAKS BEFORE IT BUILDS** BuildStudio's controls and prompts are localized as a set, so a builder is never asked to confirm, cancel, or publish through English-only wording while the rest of the screen speaks their language.

- **LANDED, STAGED AND SPEC — EACH NAMED** Linux landed the mic-error policy and iOS landed declutter-4 with its duplicate object-buy stage discarded; macOS holds object-buy perm labels staged, Android mic/clip/BuildStudio wording is spec-recorded with Publish #697 failed and no ship, and Windows BuildStudio wording is spec T5103–T5112.

- **MIC, CLIP AND BUILD · DEFECTS NAMED** A generic or English-only mic failure, a UUID copied without its translated label, classified or BuildStudio wording left in English, a duplicate staged copy kept after the parallel slice lands, and a spec or failed publish presented as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells type and localize mic
failures with the fix named,
copy UUIDs with their
translated labels, localize
classified and BuildStudio
wording as sets, discard
duplicate stages, and never
present spec or a failed
publish as shipped; re-queue
drift. Status at D1140: Linux
mic policy and iOS declutter-4
landed, macOS staged, Android
and Windows spec-only —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.263 HUD snap, deferred report and init failure (D1142)

Source: mirror cycle 846 —
Android HUD drag-snap editor
(96817372, eighteen HUD strings
English-only, defect flagged),
deferred AutoBugReporter
(35278051), init-NPE class
(750de516) and clipboard label
(c0113309), spec-recorded;
Apple BuildStudio / wearable /
region-estate merges; iOS and
Linux landed, macOS staged,
Windows clipboard/classified
spec T5133–T5142. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: implementing-drag-drop
— visible drop target before
release, keyboard alternative
to dragging, 44px+ touch
hit areas, announced state).

- **A HUD SNAPS WHERE THE HAND CAN SEE IT** Dragging a worn HUD shows its snap seat before release — edge, centre, or neighbour — with a keyboard move that lands on the same seats, so placement never depends on a steady pointer alone; the editor's eighteen strings still read English-only on Android, named as owed, not hidden.

- **A DEFERRED BUG REPORT WAITS ITS TURN** AutoBugReporter defers instead of firing mid-session: the report is queued, named as pending, and sent when its turn comes, never silently dropped and never blocking the person who hit the bug.

- **A FAILED START NAMES ITS CLASS** An init-time null failure is caught as its own class and surfaced in plain words with what did not start, instead of a blank screen or a crash with no cause; clipboard labels keep travelling with what they name.

- **LANDED, STAGED AND SPEC — EACH NAMED** iOS and Linux landed this slice and Apple merged BuildStudio, wearable and region-estate work; macOS holds its copy staged, Android HUD-snap, deferred-report and clipboard work is spec-recorded, and Windows clipboard/classified wording is spec T5133–T5142.

- **HUD, REPORT AND INIT · DEFECTS NAMED** A snap seat shown only after release, a keyboard move that cannot reach it, eighteen HUD strings left English-only without the debt named, a deferred report dropped or fired mid-session, an init failure shown as a blank screen, and spec or staged work presented as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells show the snap seat
before release with a keyboard
move to the same seats,
localise the eighteen HUD
strings, queue deferred reports
visibly, name init failures by
class, and never present spec
or staged work as shipped;
re-queue drift. Status at
D1142: iOS and Linux landed,
macOS staged, Android and
Windows spec-only — adoption
is **unverified in-app**, and
the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.264 People presence and follow (D1144)

Source: mirror cycle 847 —
Android people presence/follow
wording (9926675d, two new keys
in eleven locales, unknown
distinct from offline, blocked
suffix detail-only, follow/stop
chip); Apple s1676 verified the
same contract; Linux people
labels landed (002a8576, record
e4919ae9); iOS typed mic-failure
policy landed (29cb7fc7, no
recorder surface yet); macOS
clipboard labels staged, people
keys unreadable locally and
queued; Windows people wording
already spec T5143–T5152, HUD
editor spec T5153–T5162. The
readout sits in Settings in
both renderers, five states,
cyclable for review.
Verification lens applied
(skill: ui-components — no
colour-only states, data-state
plus a second indicator,
accessible names, natural tab
order; its shadcn/Radix
machinery set aside).

- **PRESENCE IN WORDS, NOT JUST A DOT** Online, offline and unknown each read as a word beside the name, never as dot colour alone — unknown means presence was not established and must not collapse into offline; a blocked marker belongs in the person's detail view, not trailing every list row.

- **FOLLOW AND STOP, NAMED ON THE CHIP** The follow chip says what tapping it will do — Follow, then Stop following — at a 44px-plus target with the current state announced, so following someone never depends on remembering a filled-versus-outline colour.

- **POLICY, STAGED AND SPEC STAY APART** iOS landed the typed mic-failure policy with no recorder surface yet, macOS holds clipboard labels staged while its people keys stay unreadable and queued rather than guessed, and the Windows HUD editor is spec T5153–T5162 — none of the three is a shipped screen.

- **WHO LANDED WHAT, SAID PLAINLY** Android people presence/follow wording (9926675d, two keys in eleven locales) and Linux people labels (e4919ae9) landed, Apple verified the same contract at s1676, iOS landed mic policy (29cb7fc7), macOS staged clipboard, and Windows people wording was already spec T5143–T5152 before its HUD-editor spec.

- **PRESENCE AND FOLLOW · DEFECTS NAMED** Unknown shown as offline, presence carried by colour alone, a blocked suffix on every row, a follow chip whose label hides its next action or shrinks below the touch floor, guessed macOS people keys, and policy, staged or spec work presented as a shipped screen are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells keep unknown distinct
from offline in words, keep the
blocked marker in detail only,
name Follow/Stop following on
a 44px-plus chip with state
announced, fetch the macOS
people keys at gate lift instead
of guessing them, land the iOS
recorder surface and macOS
clipboard, and never present
policy, staged or spec work as
shipped; re-queue drift. Status
at D1144: Android, Linux and
iOS policy landed, Apple
verified, macOS staged,
Windows spec-only — adoption
is **unverified in-app**, and
the live HUD/AO session remains
queued for Joe's PC/Android run.

### C.265 MCP full control, touch floors and bounded sync (D1146)

Source: mirror cycle 848 —
Android MCP full-control PR
#2433 merged (nine tools,
FULL_CONTROL profile, relay
frames) with a 48dp chip floor
and caps onPollElapsed; Apple
s1677 4Hz scene-sync + HUD 44pt
floor, s1678 banner dfd0d972;
Linux script-caution landed
f8890d57 (record 42fc8aaa);
iOS MicRecorderShellPolicy
staged; macOS people presence
staged; Windows AutoBugReporter
spec T5183–T5192. The readout
sits in Settings in both
renderers, five states,
cyclable for review.
Verification lens applied
(skill: fitts-law-touch-targets
— hit area over icon size,
44pt/48dp floors, spacing
between neighbours; its
thumb-reach machinery set
aside).

- **FULL CONTROL IS A NAMED PROFILE, OFF UNTIL CHOSEN** Android merged MCP full control (PR #2433, nine tools under a FULL_CONTROL profile over relay frames) — the surface must name that profile, show plainly while it is on, use a fresh token per enable, and let toggling off revoke it at once; control is never a silent background state.

- **CHIPS AND HUD CONTROLS KEEP THEIR TOUCH FLOOR** Android raised chips to a 48dp floor and Apple held HUD controls at 44pt — the hit area is what counts, not the icon inside it, with clear space between neighbours so a fingertip cannot land on the wrong chip or HUD button.

- **BOUNDED SYNC, HONEST CADENCE** Apple s1677 syncs the scene at 4Hz and Android caps poll elapsed time (onPollElapsed) — presentation must not promise fresher state than that bounded cadence delivers, and a capped poll reads as waiting, not as a frozen or failed world.

- **WHO LANDED WHAT, SAID PLAINLY** Android MCP full control merged at PR #2433 with the 48dp chip floor and poll caps, Apple landed s1677 scene-sync plus the HUD floor and the s1678 banner (dfd0d972), Linux script-caution landed (f8890d57), iOS staged the mic recorder shell, macOS staged people presence, and Windows AutoBugReporter is spec T5183–T5192.

- **CONTROL AND FLOORS · DEFECTS NAMED** Full control on without its profile named, a token surviving toggle-off, chips or HUD controls below 48dp/44pt or crowded into neighbour taps, sync copy promising live state past its cadence, and staged or spec work presented as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells name the FULL_CONTROL
profile while it is on with a
fresh token per enable and
revocation on toggle-off, keep
chips at 48dp and HUD controls
at 44pt with neighbour spacing,
keep sync copy honest to the
4Hz/capped-poll cadence, land
the iOS mic shell and macOS
people presence, and never
present staged or spec work as
shipped; re-queue drift. Status
at D1146: Android, Apple and
Linux landed, iOS and macOS
staged, Windows spec-only —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.266 Chat assist collapse and mic shell (D1148)

Source: mirror cycle 849 —
Android d609245e..382c0ad3 was
spotless formatting only (7/7
files whitespace-identical, no
new contract; origin of the
collapse is Android 86f23a98);
Apple s1679 543ba699 collapses
the idle chat assist strip
behind an inline recall
trigger; iOS MicRecorderShell
Policy landed 7ed559c6 with
upload_mic x11 and sheet
wiring owed; Linux ChatAssist
CollapsePolicy landed 23dee507;
Windows spec T5203–T5212;
macOS chat-assist collapse
still owed. The readout sits
in Settings in both renderers,
five states, cyclable for
review. Verification lens
applied (skill: progressive-
disclosure — primary layer
visible, the long tail behind
one explicit affordance, never
hide the required or the
primary action, no hover-only
disclosure; its marketing and
form examples set aside).

- **IDLE ASSIST TUCKS AWAY, COMPOSER STAYS** Apple s1679 collapses the idle chat assist strip behind an inline recall trigger, mirroring Android 86f23a98 — when assist has nothing to offer, the composer is the primary layer and the strip stops charging every glance for a rarely used control.

- **ONE LABELLED TRIGGER BRINGS IT BACK** The recall trigger stays inline where the strip was, named for what it reopens and reachable by touch and keyboard alike — never hover-only — and expanding restores the assist without losing the draft, the focus, or the scroll position; collapsing never hides Send or anything required.

- **A MIC SHELL IS NOT A RECORDER YET** iOS landed MicRecorderShellPolicy (7ed559c6) with upload_mic localisation in eleven locales and the sheet wiring still owed — until that wiring lands, no surface may present the shell as a working recorder or offer a record action that goes nowhere.

- **ORIGIN, LANDED, SPEC — NAMED APART** Android is the origin (86f23a98; its c849 commit 382c0ad3 was spotless formatting only, no new contract), Apple landed s1679 (543ba699) and the iOS mic shell (7ed559c6), Linux landed ChatAssistCollapsePolicy (23dee507), Windows holds spec T5203–T5212, and macOS still owes the chat-assist collapse.

- **ASSIST COLLAPSE · DEFECTS NAMED** An idle strip permanently occupying the composer, an unlabelled or hover-only recall trigger, expanding that drops the draft, focus or scroll, collapsing that hides Send, a mic shell dressed as a working recorder, and format-only, spec or staged work presented as shipped are defects.

App follow-up recorded for the
mirror loop: verify shipped
shells collapse the idle assist
strip behind one labelled
inline trigger, expanding
restores assist with draft,
focus and scroll intact and
Send never hidden, land the
iOS upload_mic x11 and sheet
wiring before any recorder
surface is offered, land the
macOS collapse and Windows
spec, and never present
format-only, spec or staged
work as shipped; re-queue
drift. Status at D1148:
Android origin, Apple/iOS and
Linux landed, Windows
spec-only, macOS owed —
adoption is **unverified
in-app**, and the live HUD/AO
session remains queued for
Joe's PC/Android run.

### C.267 Zen and HUD cluster visibility (D1151)

Source: mirror cycle 850 — Android 382c0ad3..8cdf35fa contracts A-G including Zen/HUD visibility (spec-recorded); iOS landed HudClusterVisibilitySettings 8bffcf9c with cockpit gating, hud_visibility x11 and the restore chip owed; Linux landed MCP full control b2477a0d; macOS staged chat-assist collapse; Windows inventory-filter spec T5233-T5242. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: hud — named display presets with per-element toggles and an at-a-glance status; its Claude statusline machinery set aside).

- **ZEN IS A NAMED PRESET, NOT A VANISHING ACT** Android's c850 Zen/HUD contract (382c0ad3..8cdf35fa) treats quiet as a chosen preset: entering Zen hides the HUD cluster as one named state the user can see, leave, and return to — never a side effect that strands controls with no labelled way back.

- **THE RESTORE CHIP IS PART OF THE FEATURE** Hiding the cluster without its restore chip is half a feature: iOS landed HudClusterVisibilitySettings (8bffcf9c) with the restore chip still owed, so until that chip ships the hidden state must keep a visible, keyboard-reachable way back at a full touch target.

- **ELEMENTS TOGGLE, THE CLUSTER REMEMBERS** Visibility is per element inside one remembered cluster setting, not a pile of independent switches that forget each other — cockpit gating and hud_visibility localisation in eleven locales are still owed on iOS, and the setting must survive leaving and re-entering Zen unchanged.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the cluster-visibility settings (8bffcf9c, UNVERIFIED-ON-APPLE), Linux landed MCP full control (b2477a0d), macOS staged the chat-assist collapse behind its gate, Windows holds inventory-filter spec T5233-T5242, and Android's contracts A-G are spec-recorded — none of staged or spec work is a shipped screen.

- **ZEN VISIBILITY · DEFECTS NAMED** A Zen state with no labelled exit, a hidden cluster whose restore chip is missing or below the touch floor, element toggles that forget the cluster setting, English-only hud_visibility wording, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells enter Zen as a named reversible preset, ship the restore chip at a full touch target before the hidden state is offered, keep per-element toggles inside one remembered cluster setting, land cockpit gating and hud_visibility x11, and never present staged or spec work as shipped; re-queue drift. Status at D1151: iOS and Linux landed, macOS staged, Windows and Android spec-recorded — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.268 Share-picker friend presence (D1153)

Source: mirror cycle 851 — Android 4df79d87..81be326f: share-picker friend presence i18n e3891584 (2 keys x11, unknown='—', online-first sort) plus lifecycle collectAsStateWithLifecycle 81be326f (58 migrations, Android-internal); Apple 8bffcf9c..a62d8259 s1682 hud_visibility catalog 14x11 with labels degradation; Linux landed share-friend status, iOS staged ShareFriendStatusPolicy, macOS staged HUD visibility, Windows spec T5253-T5262. Defect flagged not copied: Android sorts by localized label equality; shells sort on presence value. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: ui-first-principles — presence is the primary field for the recipient-choice job, unknown secondary and never hidden; its redact/validator machinery set aside).

- **ONLINE FRIENDS FIRST, BY PRESENCE NOT BY LABEL** Android's share-picker presence work (e3891584) puts reachable friends at the top of the recipient list: presence is the primary field when the job is choosing who can receive now, so online friends sort first and the rest follow without disappearing.

- **UNKNOWN READS AS A DASH, NEVER AS OFFLINE** When presence is not known the picker shows —, not an offline claim: two presence keys in eleven locales carry the wording, and unknown stays a secondary, honest state beside the name rather than a guess dressed as fact.

- **SORT ON THE VALUE, SPEAK THE LABEL** Ordering keys on the presence value itself, never on its translated label: Android's sort by localized-label equality was flagged, not copied, because renaming a locale must not reorder the list — labels are for reading, values are for sorting.

- **LANDED, STAGED, SPEC — NAMED APART** Linux landed the share-friend status, iOS staged ShareFriendStatusPolicy (replica 9/9, UNVERIFIED-ON-APPLE), Windows holds spec T5253-T5262, macOS staged the HUD-visibility catalog from Apple a62d8259, and Android's lifecycle migration (81be326f) is internal with no surface to copy.

- **SHARE PRESENCE · DEFECTS NAMED** Unknown shown as offline, online friends buried under unreachable ones, sorting that breaks when a label is translated, presence carried by colour alone with no word or dash, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells sort share recipients online-first on the presence value (never the localized label), show unknown as — in all eleven locales, keep presence readable in words not colour alone, land the iOS stage and Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1153: Android and Linux landed, iOS and macOS staged, Windows spec — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.269 Declutter and HUD cockpit (D1155)

Source: mirror cycle 852 — Android 81be326f..ac80038d (8 commits / 38 files: declutter slices s8/s5/s3, Gestures sheet, AO header, map/More i18n x11; spec contracts A-G, CI/Publish owed); Apple a62d8259..37661d65 s1683 world-chat channel i18n 2x11 plus s1684 teleport defaults c74160e7 mid-leg; Linux landed HUD visibility catalog 14x11 (fc52211d, record bfcd71a8), iOS staged HudCockpitGatePolicy (replica 5/5), macOS staged MacWorldChatChannel852 (22/22, hud_visibility verbatim x11 still owed), Windows spec T5283-T5292. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: hud — display presets are named, reversible configurations, minimal through full; its statusline machinery set aside for the cockpit's own chrome).

- **DECLUTTER IS A NAMED PRESET, NOT A DISAPPEARANCE** Android 81be326f..ac80038d declutter slices s8/s5/s3 tuck secondary chrome behind labelled exits: like a minimal HUD preset, what hides is named, what remains stays usable, and restoring the full cluster is one obvious step, never a hunt.

- **GESTURES SHEET AND AO HEADER STAY REACHABLE** The same Android train carries the Gestures sheet and AO header: declutter may fold panels, but the sheet opener and the AO header keep their place and touch floor, so animation control is never buried under the tidying.

- **WORLD CHAT NAMES ITS CHANNEL IN EVERY LOCALE** Apple s1683 gives the world-chat channel two keys in eleven locales and Android adds map and More wording x11: the channel a message will land in is spoken in the reader's language before sending, not inferred from an icon.

- **LANDED, STAGED, SPEC — NAMED APART** Linux landed the HUD visibility catalog 14x11 (fc52211d, record bfcd71a8), iOS staged HudCockpitGatePolicy (replica 5/5, UNVERIFIED-ON-APPLE), macOS staged MacWorldChatChannel852 (22/22) with hud_visibility verbatim x11 still owed, Windows holds spec T5283-T5292, and Apple s1684 teleport defaults (c74160e7) landed mid-leg.

- **DECLUTTER AND COCKPIT · DEFECTS NAMED** A declutter state with no labelled exit, a Gestures sheet or AO header folded below its touch floor, a world-chat channel named in English only, HUD visibility wording missing from any of the eleven locales, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells treat declutter as a named reversible preset with a labelled exit, keep the Gestures sheet opener and AO header at their touch floor in every declutter state, name the world-chat channel in all eleven locales, land the iOS cockpit stage, macOS hud_visibility verbatim and Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1155: Android and Linux landed, iOS and macOS staged, Windows spec — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.270 Keyboard, D-pad and HUD focus (D1157)

Source: mirror cycle 853 — Android ac80038d..96b394e3 (3 commits / 62 files: CI smart-cast pins plus lane1 verify covering keyboard/D-pad HUD and dressing, unread plural, FullControl x11 closed; spec contracts A-D, CI #10301/#10302 pending, Publish #701 owed); Apple c74160e7..a3ca81e0 s1685 slash-usage i18n 18x11; iOS landed HudCockpitGatePolicy ac1bec5c (seam only, live wiring/chip render owed), Linux landed WorldChatChannelL10nPolicy 5f80d41c + record a3d3ab88, macOS staged MacHudVisibilityLabels853 verbatim 14x11 (154/154), Windows spec transcript-search + IM-inbox T5303-T5312. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: keyboard-navigation — keyboard accessibility is focus management: every stop reachable, focus visible, traps only with an obvious exit; its React hook machinery set aside for the mockup's own wiring).

- **KEYBOARD AND D-PAD REACH THE HUD AND THE DRESSING ROOM** Android ac80038d..96b394e3 lane1 verify pins the keyboard and D-pad paths through HUD controls and dressing: every stop is reachable by focus movement alone, focus stays visible at each stop, and no step quietly requires a pointer.

- **UNREAD COUNTS PLURALIZE BY RULE, NOT BY APPENDING S** The same Android train carries the unread-plural contract: one unread message reads singular and many read plural under each locale's own plural rules, so the count sentence is grammatical before it is translated.

- **SLASH USAGE ANSWERS IN THE READER'S LANGUAGE** Apple c74160e7..a3ca81e0 s1685 gives slash-command usage eighteen keys in eleven locales: a mistyped or bare slash command explains itself in the reader's language instead of falling back to English.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the HudCockpitGatePolicy seam ac1bec5c (live wiring and chip render still owed, UNVERIFIED-ON-APPLE) and Linux landed WorldChatChannelL10nPolicy 5f80d41c with record a3d3ab88; macOS staged MacHudVisibilityLabels853 verbatim 14x11, Android holds spec contracts A-D, and Windows holds transcript-search and IM-inbox spec T5303-T5312.

- **KEYBOARD AND HUD FOCUS · DEFECTS NAMED** A HUD or dressing control reachable only by pointer, focus that vanishes or traps with no obvious exit, an unread count pluralized by appending s, slash usage answered in English only, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells reach every HUD and dressing control by keyboard and D-pad with visible focus and an obvious exit, pluralize unread counts by each locale's rules, answer slash usage in all eleven locales, wire the iOS cockpit seam live, land the macOS HUD-visibility labels and the Android/Windows specs, and never present staged or spec work as shipped; re-queue drift. Status at D1157: iOS and Linux landed, macOS staged, Android and Windows spec — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.271 Phototools header, Gestures density and restore chip (D1159)

Source: mirror cycle 854 — Android 96b394e3..eb3506e4 (phototools Look header reflow eb3506e4, Gestures density-token spacing 70d32472, rest pins/bench); Apple ac1bec5c..86cf037f s1686 live HUD cockpit gate and restore chip (closing the c853 iOS wiring), iOS cockpit truth table landed 3f2fc949, Linux cockpit gate landed 9b6bc06b, macOS cockpit wiring staged, Windows phototools spec T5333-T5342. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: designing-layouts — responsive structure adapts by stacking and token-driven spacing at narrow widths rather than squeezing fixed rows; its grid/Tailwind machinery set aside for this pack's own tokens).

- **NARROW HEADERS STACK, THEY DO NOT SQUEEZE** Android eb3506e4 reflows the phototools Look header when width runs out: title and actions stack in reading order at full touch size instead of truncating labels or shrinking targets to fit one row.

- **GESTURES SPACING READS THE DENSITY TOKEN** Android 70d32472 moves Gestures sheet spacing onto the density token: compact and comfortable change the gaps from one named value, never from constants scattered through the sheet.

- **THE RESTORE CHIP APPEARS ONLY WHEN IT HAS WORK** Apple 86cf037f s1686 wires the live HUD cockpit gate and restore chip, with the iOS truth table landed at 3f2fc949: the chip shows exactly when a primary control is hidden outside zen and snapshot, and stays away otherwise.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the cockpit truth table 3f2fc949 and Linux landed the cockpit gate 9b6bc06b; macOS staged the cockpit wiring, Android holds the phototools and Gestures changes as spec-side contracts, and Windows holds phototools spec T5333-T5342.

- **HEADER, DENSITY AND CHIP · DEFECTS NAMED** A narrow header that truncates or shrinks its targets, Gestures spacing hard-coded past the density token, a restore chip shown with nothing hidden or missing when a primary is hidden outside zen and snapshot, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells stack narrow phototools headers in reading order at full touch size, read Gestures spacing from the density token in both densities, show the restore chip exactly when a primary is hidden outside zen and snapshot, land the macOS cockpit wiring and the Android/Windows phototools work, and never present staged or spec work as shipped; re-queue drift. Status at D1159: iOS and Linux landed, macOS staged, Android and Windows spec — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.272 Gestures quick-play labels and Mini-Map chip (D1161)

Source: mirror cycle 855 — Apple 3f2fc949..fa67f05e s1688 Gestures quick-play labels i18n (Android aea0d64b origin, 31 world_gestures_* keys x11, per-field English degradation); iOS Mini-Map chip mount landed fb74c3d5, Linux Gestures policy landed 38a34f7a, macOS labels staged, Windows spec T5353-T5362. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: i18n-localization — user-facing strings resolve by namespaced key, a missing translation falls back to the default language, and containers never assume English text length; its framework and RTL machinery set aside for this readout).

- **QUICK-PLAY LABELS SPEAK THE READER'S LANGUAGE** Apple fa67f05e s1688 brings the Gestures quick-play labels onto 31 namespaced world_gestures_* keys across eleven locales, following the Android aea0d64b origin: every label resolves by key, never from a hard-coded English string in the sheet.

- **A MISSING FIELD FALLS BACK ALONE** Degradation is per field: when one label lacks a translation, that field alone reads in English while its neighbours stay in the reader's locale — a single gap never flips the whole sheet, and a raw key is never shown.

- **THE MINI-MAP CHIP MOUNTS ONLY WHEN IT MAY** iOS fb74c3d5 lands the Mini-Map chip mount policy: the chip appears exactly when its gate is open and a slot is free, and stays away during snapshot, so a capture never carries stray chrome.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the labels fa67f05e and the chip mount fb74c3d5, Linux landed the Gestures policy 38a34f7a, Android is verified-already at the origin, macOS staged its labels, and Windows holds spec T5353-T5362.

- **LABELS AND CHIP · DEFECTS NAMED** A hard-coded quick-play label, one missing translation flipping the whole sheet to English or leaking a raw key, a Mini-Map chip shown with its gate closed, no free slot or during snapshot, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells resolve all 31 quick-play labels by key in eleven locales with per-field English fallback and no raw keys, mount the Mini-Map chip exactly when gate and slot allow it outside snapshot, land the macOS labels and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1161: iOS and Linux landed, macOS staged, Android verified-already, Windows spec — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.273 Gestures gate, panel mount and density (D1163)

Source: mirror cycle 856 — iOS gestures_enabled chat-trigger gate landed a86b25b8, macOS Gestures panel mount staged, Windows density spec T5383-T5392, Android 31c40108 a trivial verify-fix with no contract, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: interaction-physics — every trigger names its rules and feedback, and a disabled control communicates its state instead of acting; its animation-timing machinery set aside for this readout).

- **A DISABLED GESTURE STAYS SILENT IN CHAT** iOS a86b25b8 wires the gestures_enabled gate into chat: with gestures off, a typed trigger word passes through as plain text — no expansion, no animation, no sound — so the switch the reader set is the behaviour they get.

- **THE PANEL OPENS WHERE THE SHELL LIVES** macOS stages the Gestures panel mount as a popover on the main window with an aux-window seat when detached: one panel, one state, whichever surface hosts it, and closing either seat never resets the reader's selection.

- **DENSITY MOVES SPACING, NEVER MEANING** Windows spec T5383-T5392 carries the Gestures density rows: compact and comfortable change row spacing from the density token alone — labels, order and touch floor stay put, so a denser list is the same list, closer together.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the chat-trigger gate a86b25b8, macOS staged the panel mount, Windows holds density spec T5383-T5392, Android's 31c40108 was a trivial verify-fix with no contract to port, and Linux stays blocked on the flagged tree.

- **GATE AND PANEL · DEFECTS NAMED** A trigger expanding while gestures are disabled, a panel mount that forks state between popover and aux window, density that shrinks targets below the floor or reorders rows, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells keep chat triggers as plain text while gestures_enabled is off, hold one Gestures panel state across popover and aux-window seats, move only spacing with density, land the macOS mount and the Windows density spec, and never present staged or spec work as shipped; re-queue drift. Status at D1163: iOS landed, macOS staged, Windows spec, Android no contract, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.274 Gestures manager gate and Mini-Map canvas (D1165)

Source: mirror cycle 857 — Apple s1690 Gestures manager play gating cab231a4, iOS 256pt Mini-Map corner canvas 6bcb3bcb, macOS Gestures gate staged, Windows manager-gating spec T5403-T5412, Android D970 typing/toast/far-touch verified already present, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: accessibility-audit — WCAG 2.2 AA: status is not conveyed by colour alone, touch targets hold 44pt, and status messages are announced without stealing focus; its audit-report machinery set aside for this readout).

- **PLAY STAYS OFF, THE REASON STAYS VISIBLE** Apple s1690 cab231a4 carries gestures_enabled into the Gestures manager: with gestures off a muted banner names the state and Play is disabled, so the refusal is explained in words, never by colour or silence alone.

- **ONLY PLAY IS GATED** Search, Edit and New stay usable while Play is off: the reader can still find, fix and author gestures, and only the act the switch forbids is the act that stops.

- **THE MINI-MAP CANVAS FITS ITS CORNER** iOS 6bcb3bcb lands the 256pt Mini-Map corner canvas, clamped to the viewport width minus 16, with a 44pt expand target; the gate, free-slot and snapshot suppression from the chip mount are unchanged.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the manager gate cab231a4 and the corner canvas 6bcb3bcb, macOS staged the Gestures gate, Windows holds manager-gating spec T5403-T5412, Android D970 typing, toast and far-touch were verified already present, and Linux stays blocked on the flagged tree.

- **MANAGER AND CANVAS · DEFECTS NAMED** Play enabled while gestures are off, a missing muted banner, search, Edit or New locked with Play, a canvas wider than the viewport minus 16, an expand target under 44pt, a canvas shown with its gate closed, no free slot or during snapshot, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells show the muted banner with Play disabled while gestures_enabled is off, keep search, Edit and New usable, clamp the Mini-Map corner canvas to width minus 16 with a 44pt expand target under the same gate/slot/snapshot suppression, land the macOS gate and the Windows manager-gating spec, and never present staged or spec work as shipped; re-queue drift. Status at D1165: iOS landed, macOS staged, Windows spec, Android verified already present, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.275 Backface light, large meshes and Mini-Map canvas (D1167)

Source: mirror cycle 858 — Android ES2 backface normals and large-index split 74c28bcf, Android Mini-Map 256 canvas Compose spec with the 192 reservation to reconcile at land, Windows backface spec T5433-T5442, iOS staged bare slash-trigger usage, macOS staged MacMiniMapCornerCanvas858, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: lighting-rendering — a surface is lit for the side facing the viewer, form reads through its own normals, and flat or inverted lighting is the anti-pattern; its cinematography machinery set aside for this readout).

- **A BACK FACE LIGHTS FROM ITS OWN SIDE** Android 74c28bcf flips the normal for ES2 back faces, so a surface seen from behind is lit for the side facing the viewer instead of borrowing the front face's light and reading inverted or dead.

- **MESHES COUNT PAST 65,535** The same Android contract carries large meshes past the 16-bit ceiling with unsigned indices or a split above 65,535 faces, so a big build keeps every face rather than truncating or wrapping at the old limit.

- **THE MINI-MAP CANVAS KEEPS ITS RESERVATION HONEST** Android's Mini-Map 256 canvas is specced in Compose with the 192 reservation to reconcile at land time, and macOS staged its corner canvas as MacMiniMapCornerCanvas858; the reserved seat and the drawn canvas must agree before either ships.

- **LANDED, STAGED, SPEC — NAMED APART** Android landed the backface and large-index contract 74c28bcf, Windows holds the Filament and Vulkan backface spec T5433-T5442, iOS staged bare slash-trigger usage for /shout, /whisper, /say and channel triggers with /me silent, macOS staged the Mini-Map corner canvas, and Linux stays blocked on the flagged tree.

- **BACKFACE AND INDEX · DEFECTS NAMED** A back face lit with the front normal, a mesh truncated or wrapped at 65,535, a split that drops or duplicates faces at the seam, a Mini-Map canvas drawn wider than its reservation, a bare slash trigger failing silently or /me answering with usage, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells flip ES2 backface normals, carry meshes past 65,535 faces by unsigned indices or a clean split, reconcile the Mini-Map canvas reservation with the canvas drawn, land the Windows backface spec and the iOS slash-trigger usage, and never present staged or spec work as shipped; re-queue drift. Status at D1167: Android landed, Windows spec, iOS and macOS staged, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.

### C.276 Declutter overflow and bare slash trigger (D1169)

Source: mirror cycle 859 — iOS declutter-12 e7845c64 and slash bare-trigger 71fab0b6 landed (s1691/s1692), iOS staged declutter-5 HeaderActionCollapsePolicy, macOS staged MacSlashBareTriggerUsage859, Windows slash bare-trigger spec T5453-T5462, Android spec with the bare-/me divergence flagged, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: progressive-disclosure — show the primary layer, tuck the long tail behind one explicit affordance, and never hide the required or the primary action; its form and marketing machinery set aside for this readout).

- **PRIMARY ACTIONS STAY IN SIGHT** iOS declutter-12 e7845c64 tucks the long tail of header actions behind one explicit overflow affordance, so the actions people reach for most stay visible and the rest are one deliberate gesture away instead of crowding the bar.

- **A BARE SLASH TRIGGER ANSWERS WITH USAGE** iOS slash bare-trigger 71fab0b6 makes /shout, /whisper, /say and channel triggers typed with nothing after them answer with their usage line, so an unfinished command teaches its own shape instead of failing silently or sending an empty message.

- **BARE /ME IS THE ONE DIVERGENCE TO SETTLE** Android treats a bare /me as literal text on channel 0 while iOS stays silent, and that split is a design call still to settle; whichever way it lands, both shells must do the same thing and say so in the usage copy.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed declutter-12 e7845c64 and slash bare-trigger 71fab0b6 and staged declutter-5 HeaderActionCollapsePolicy, macOS staged MacSlashBareTriggerUsage859, Windows holds the slash bare-trigger spec T5453-T5462, Android holds its spec with the bare-/me divergence flagged, and Linux stays blocked on the flagged tree.

- **DECLUTTER AND SLASH · DEFECTS NAMED** A primary action hidden behind overflow, a collapsed action nobody can recognise or reach by keyboard, a bare slash trigger failing silently or sending empty, /me behaving differently per shell, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells keep primary header actions visible with the long tail one explicit overflow gesture away and reachable by keyboard, answer a bare slash trigger with its usage line, settle bare /me to one behaviour on every shell and state it in the usage copy, land the iOS declutter-5 policy, the macOS usage stage and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1169: iOS landed declutter-12 and slash bare-trigger with declutter-5 staged, macOS staged, Windows and Android spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.277 HUD clusters and chat chrome overflow (D1171)

Source: mirror cycle 860 — Android HUD progressive-disclosure clusters 624b7af2 and Apple declutter-3 chat-chrome overflow 1f69a376 landed, with Stitch #468 minimap parcel overlay and #509 Experiences; iOS staged HudPostureDisclosurePolicy, macOS staged MacChatChromeOverflow860, Windows script-permission Experience card spec T5483-T5492, Android c860 spec, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: progressive-disclosure-defaults-and-tucking — surface what the typical visit needs, tuck the occasional behind one signalled affordance, and never hide the required; its settings-page machinery set aside for this readout).

- **ONE ROW EARNS THE DEFAULT** Android 624b7af2 keeps HUD controls to a single 48dp row by default, so the controls used on most visits stay in reach without spending the 3D view on the long tail.

- **CONTEXT OPENS THE CLUSTER** Flying or a posture change expands the relevant HUD cluster, coverage stays inside its budget, and secondary actions sit two taps away — tucked, but never hidden without a visible way in.

- **CHAT CHROME TUCKS BY THE SAME RULE** Apple declutter-3 1f69a376 moves occasional chat chrome behind overflow while the composer and its primary actions remain visible; macOS staged the same overflow as MacChatChromeOverflow860.

- **LANDED, STAGED, SPEC — NAMED APART** Android landed the HUD clusters in 624b7af2 and Apple landed declutter-3 1f69a376 with Stitch #468 minimap parcel overlay and #509 Experiences; iOS staged HudPostureDisclosurePolicy, macOS staged MacChatChromeOverflow860, Windows holds the script-permission Experience card spec T5483-T5492, Android holds its c860 spec, and Linux stays blocked on the flagged tree.

- **HUD CLUSTERS · DEFECTS NAMED** A required HUD action tucked with no signal, a cluster expanding without a context change, coverage over budget, a secondary action needing more than two taps, #468 shipped twice without a parity check, an Experience permission card granting silently, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells default HUD controls to one 48dp row, expand clusters only on flying/posture context inside coverage budgets with secondaries two taps away, keep composer primaries visible while chat chrome overflows, check #468 parity before shipping it twice, land the iOS posture policy, macOS overflow stage and Windows Experience-card spec, and never present staged or spec work as shipped; re-queue drift. Status at D1171: Android and Apple landed, iOS and macOS staged, Windows and Android spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.278 Declutter-5 and HUD posture disclosure (D1173)

Source: mirror cycle 861 — Apple s1694 declutter-5 f8ef0724 and s1695 HUD posture 84e8e324 (Android-origin), iOS posture wiring landed 77be2da3, macOS staged MacHudPostureDisclosure861, Android c861 spec at e1587293 verify-only with the #468 minimap parcel overlay verified duplicate and its hatch-cue gap queued, Windows HUD posture spec T5503-T5512, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: progressive-disclosure-disclosure-affordances — pick the lightest affordance that does the job, inline expand before modal, and a disclosure trigger must look like a trigger; its tooltip/tab/sheet machinery set aside for this readout).

- **FIVE ACTIONS, ONE QUIET ROW** Apple declutter-5 f8ef0724 keeps the five everyday header actions in sight and tucks the rest behind one clearly signalled overflow — the lightest affordance that does the job, inline rather than a blocking dialog.

- **POSTURE OPENS IN PLACE** Apple HUD posture 84e8e324, wired on iOS in 77be2da3, expands the posture cluster in place with its expander beside Sit and Stand, so the avatar stays in view while the extra controls appear.

- **A DUPLICATE IS NOT A SECOND FEATURE** Android verified the #468 minimap parcel overlay as a duplicate and queued its hatch-cue gap: the overlay ships once, and a for-sale or auction hatch must read by pattern and label, never by colour alone.

- **LANDED, STAGED, SPEC — NAMED APART** iOS landed the posture wiring in 77be2da3; macOS staged MacHudPostureDisclosure861; Android holds its c861 spec at e1587293 verify-only and Windows the HUD posture spec T5503-T5512; Linux stays blocked on the flagged tree.

- **HUD POSTURE · DEFECTS NAMED** An expander that does not look like a trigger, posture controls opening in a modal that hides the avatar, Sit or Stand tucked out of reach, #468 shipped twice, a hatch readable only by colour, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells keep the five everyday header actions visible with the rest behind one signalled overflow, expand the posture cluster in place beside Sit and Stand without hiding the avatar, ship the #468 overlay once with a hatch readable by pattern and label as well as colour, land the macOS stage and the Android/Windows specs, and never present staged or spec work as shipped; re-queue drift. Status at D1173: iOS landed, macOS staged, Android and Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.279 Hatch cue and HUD coverage budgets (D1175)

Source: mirror cycle 862 — no platform landed; Android minimap for-sale/auction hatch-cue spec (replica 17/17, land-time assert that ParcelOverlayCacheKey lacks showParcelsForSale), Windows HUD coverage budgets and joystick consolidation spec T5533-T5542, iOS staged world_posture_controls_cd catalog at eleven entries, macOS staged MacHeaderActionCollapse862 carrying declutter-5, Linux blocked on the flagged tree; mid-leg Apple merged PR #500 Animation Explorer at 7d59f73d and Android's 5f39b633 PSS verify awaited its audit. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: color-accessibility-and-mode — never encode status by hue alone, pair colour with pattern, icon or text, and pass the grayscale test; its dark-mode and forced-colors machinery set aside for this readout).

- **HATCH READS WITHOUT COLOUR** Android's c862 spec gives for-sale and auction parcels on the minimap a hatch pattern as well as a tint, so the parcel state survives the grayscale test — pattern and label carry the meaning, colour only helps; the land-time assert keeps showParcelsForSale out of ParcelOverlayCacheKey.

- **HUD COVERAGE HAS A BUDGET** Windows spec T5533-T5542 budgets how much of the view HUD chrome may cover and consolidates the joystick controls into that budget instead of stacking a second cluster over the scene.

- **ELEVEN POSTURES, ONE CATALOG** iOS staged the world_posture_controls_cd catalog at eleven entries as fragment, seam and test, and macOS staged MacHeaderActionCollapse862 carrying declutter-5 — one shared catalog, each shell wiring it in its own chrome.

- **NOTHING LANDED, NAMED APART** No platform landed in c862: iOS and macOS staged, Android and Windows hold specs, Linux stays blocked on the flagged tree; mid-leg, Apple merged PR #500 Animation Explorer at 7d59f73d and Android's 5f39b633 PSS verify awaited its audit.

- **HATCH AND COVERAGE · DEFECTS NAMED** A for-sale or auction parcel readable only by tint, a hatch that vanishes in grayscale, showParcelsForSale creeping into the overlay cache key, HUD chrome over its coverage budget, a posture entry outside the shared catalog, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells hatch for-sale and auction parcels so they read by pattern and label in grayscale with the cache-key assert holding, keep HUD chrome inside its coverage budget with joystick controls consolidated, wire the eleven-entry posture catalog from one shared source, land the iOS/macOS stages and Android/Windows specs, and never present staged or spec work as shipped; re-queue drift. Status at D1175: nothing landed, iOS and macOS staged, Android and Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.280 Hatch assert and posture catalog (D1177)

Source: mirror cycle 863 — iOS landed the world_posture_controls_cd catalog at eleven entries (d4b0693d, verbatim from Android, chip localized), macOS staged MacPostureControlsCatalog863, Android resolved the c862 hatch land-time assert as a corrected spec with zero push (sale fills are per-draw Canvas quads gated on showParcelsForSale; the cached bitmap holds ownership fills and property lines only), Windows specified the parcel RegionExperiences mutation gateway T5553-T5562, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: accessibility-audit — WCAG 2.2 AA: information never by colour alone, keyboard-operable controls with visible focus, targets at least 44px, status named for assistive technology; its checklist-report format set aside for this readout).

- **HATCH RIDES THE SALE QUADS** Android's c863 correction puts the for-sale and auction hatch on the per-draw sale quads gated by showParcelsForSale, precomputed in world space and clipped to each run — never in the cached ownership bitmap, and showParcelsForSale stays out of ParcelOverlayCacheKey so toggling sale cannot serve a stale bitmap or force pointless rebuilds.

- **EIGHT PIXELS OR NO HATCH** For-sale runs hatch one way and auction runs cross-hatch, 194 segments on a 64-wide run and 12,416 worst case before culling; below an 8px projected cell the hatch is skipped and the fill remains, so the pattern never turns to texture noise, and with no legend surface the menu keeps its check icon and label only.

- **ELEVEN POSTURES LANDED ON IOS** iOS landed the world_posture_controls_cd catalog at eleven entries verbatim from Android with a localized chip, and macOS staged the same catalog as MacPostureControlsCatalog863 — one catalog, landed and staged named apart.

- **EXPERIENCES GATEWAY, SPEC ONLY** Windows holds the parcel RegionExperiences mutation gateway as spec T5553-T5562, Android's hatch stays spec-only behind its held queue, and Linux remains blocked on the flagged tree — no shell presents spec or staged work as shipped.

- **HATCH ASSERT · DEFECTS NAMED** Hatch baked into the ownership bitmap, showParcelsForSale added to the cache key, a 196-segment count, hatch drawn below the 8px cell floor, a legend invented where none exists, a posture outside the eleven-entry catalog, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells draw the hatch on the sale-quad path with showParcelsForSale out of ParcelOverlayCacheKey, skip hatch below the 8px projected-cell floor while keeping the fill, keep for-sale single and auction cross-hatched at the corrected 194/12,416 counts, wire the eleven-entry posture catalog from one shared source, land the macOS stage and the Android/Windows specs, and never present staged or spec work as shipped; re-queue drift. Status at D1177: iOS landed, macOS staged, Android and Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.281 Startup voice guard (D1179)

Source: mirror cycle 864 — Android 5f39b633..724393a2 brought the startup/superseded DISCONNECTED voice guard (32666c2e + PR #2467; Android leg spec-only behind its lock, replica 15/15), iOS landed the translation as DisconnectVoiceClearPlan with hasSeenNonDisconnectedPhase (77f3c35e, host wiring owed), macOS staged MacStartupVoiceGuard864, Windows specified T5573-T5582, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: feedback-loop-states-and-latency — idle, pending, success and error are distinct visible states, error feedback is specific and in context, and a state the user never entered must not report as failed; its latency-threshold and spinner machinery set aside for this readout).

- **STARTUP DISCONNECTED IS NOT A DROP** Android's c864 guard (32666c2e, PR #2467) only treats DISCONNECTED as a drop when a non-disconnected phase was seen first and the state is still DISCONNECTED — a startup or superseded DISCONNECTED is the idle state, not an error, so it clears nothing and raises no dropped-call feedback.

- **CONTINUITY AND INCOMING CLEAR BY DIFFERENT RULES** Under that gate, call continuity clears only when no auto-reconnect is coming, so a pending reconnect keeps what it needs to resume; the incoming-call trio clears under the gate regardless of auto-reconnect — the asymmetry is verbatim from Android, not a symmetry to tidy.

- **AN ENDED CONFERENCE FLUSHES AS FAILED** When the conference has already ended, the flush invariant reports FAILED with its exact reason rather than a generic failure, so the feedback names what actually happened and what, if anything, the user can do next.

- **IOS LANDED, THE REST NAMED APART** iOS landed the translation as DisconnectVoiceClearPlan with hasSeenNonDisconnectedPhase (77f3c35e, host wiring still owed), macOS staged MacStartupVoiceGuard864, Windows holds spec T5573-T5582, Android's own leg stayed spec-only behind its lock, and Linux remains blocked on the flagged tree.

- **VOICE GUARD · DEFECTS NAMED** Clearing continuity on a startup DISCONNECTED, showing a dropped-call error before any live phase, clearing continuity while auto-reconnect is pending, sparing the incoming trio because a reconnect is coming, a generic flush failure without its exact reason, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells gate every DISCONNECTED clear on a seen non-disconnected phase with the state still DISCONNECTED, clear continuity only when no auto-reconnect is coming while clearing the incoming-call trio under the gate regardless, flush an ended conference as FAILED with its exact reason, wire the iOS host, land the macOS stage and the Android/Windows specs, and never present staged or spec work as shipped; re-queue drift. Status at D1179: iOS landed with host wiring owed, macOS staged, Android and Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.282 Typed kind, localized label (D1181)

Source: mirror cycle 865 — Android's 18-commit i18n train to bd67a228 (held queue empty; typed XrRuntimeKind/VSync badge, English byte-identical, eleven locales), Apple render-override/ARC eleven strings at 9274f63f, iOS biometric launch-failure eleven locales landed 049cb5d8, macOS staged render-override/ARC, Windows VSync spec T5593-T5602, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: localization-design — never size containers to English copy, flexible heights and widths for text expansion, full text over truncation, locale-aware labels rather than hardcoded banners; its RTL-mirroring machinery set aside for this readout).

- **THE KIND IS TYPED, THE LABEL IS LOCALIZED** Android's c865 i18n train (18 commits to bd67a228, held queue empty) makes XrRuntimeKind and the VSync badge typed values whose words come from the locale table — code compares the kind, the surface shows the localized label, and no banner hardcodes English.

- **ENGLISH UNCHANGED, ELEVEN LOCALES CARRIED** The English strings stay byte-identical through the train while all eleven locales carry the new labels, so a typed kind never falls back to a raw key or an English sentence in a non-English session; containers flex for longer translations instead of truncating them.

- **RENDER OVERRIDE AND ARC, ELEVEN STRINGS** Apple's render-override and ARC work (9274f63f) carries eleven localized strings with the same typed-kind pattern, and macOS staged that treatment — the override names what it forces in the user's language, not in a developer's shorthand.

- **BIOMETRIC FAILURE LANDED, THE REST NAMED APART** iOS landed the biometric launch-failure copy across eleven locales (049cb5d8), macOS staged render-override/ARC, Windows holds the VSync badge as spec T5593-T5602, and Linux remains blocked on the flagged tree.

- **TYPED LABELS · DEFECTS NAMED** Comparing a localized label as if it were the kind, a hardcoded English banner, a raw string key shown to the user, English copy drifting during an i18n train, a container sized only for English, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells compare XrRuntimeKind and the VSync badge as typed values with labels from the locale table, keep English byte-identical through i18n trains while all eleven locales carry each new label, flex containers for longer translations, land the macOS stage and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1181: Android and iOS landed, macOS staged, Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.283 Pad labels, editor history (D1183)

Source: mirror cycle 866 — Android gamepad button name/SL-hint i18n at fa368a1b (32 keys across eleven locales), controller short-action/stick words at 01e768d2 (33 keys across eleven locales), and the LSL undo/redo contract at e8b7317d; iOS button keys staged, macOS face-button labels staged, Windows spec T5623-T5632, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: i18n-localization — translation keys not raw text, keys namespaced by feature, never concatenate translated fragments, never assume English text length; its RTL and framework machinery set aside for this readout).

- **BUTTON NAME AND SL HINT, ONE PAIR** Android fa368a1b carries 32 gamepad keys across eleven locales: each button's name and its Second Life hint are a localized pair resolved from the typed button, so the hint never drifts into English beside a translated name.

- **SHORT ACTION AND STICK WORDS, 33 KEYS** Android 01e768d2 adds 33 controller keys across eleven locales for the short action and stick words; labels come from keys namespaced by feature, never concatenated fragments, and containers flex for longer translations instead of clipping them.

- **LSL HISTORY IS CAPPED, REDO CLEARS ON EDIT** The LSL editor undo/redo contract (Android e8b7317d) bounds the history instead of growing it without limit, and a fresh edit clears the redo stack so redo can never resurrect a branch the user has already left.

- **ANDROID LANDED, THE REST NAMED APART** Android landed the button, action and history work; iOS staged the button keys, macOS staged the face-button labels, Windows holds the treatment as spec T5623-T5632, and Linux remains blocked on the flagged tree.

- **PAD LABELS · DEFECTS NAMED** An English button name or hint leaking into a non-English session, a name shown without its hint, concatenated label fragments, a container sized only for English, an uncapped editor history, redo surviving a fresh edit, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells resolve each gamepad button's name and SL hint as one localized pair from the typed button with no English-default leak in any of the eleven locales, keep short-action and stick labels key-based and unconcatenated in containers that flex for longer translations, cap the LSL editor history with redo clearing on a fresh edit, land the iOS and macOS stages and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1183: Android landed, iOS and macOS staged, Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.284 Hotspot words, sky chips (D1185)

Source: mirror cycle 867 — Android controller hotspot/stick-deflection i18n at 45ac1b21 (seven keys across eleven locales, ten-percent quantization, centered only when both axes are zero), Apple object-buy and sky-preset i18n at 82c4110e; iOS 32 button keys landed at a2431a4a, macOS hotspot staged, Windows sky-preset spec T5643-T5652, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: screen-reader — reading order matches visual order, the region names itself, the state title is a live status; its NVDA/JAWS tooling set aside for this readout).

- **HOTSPOT STATE, SPOKEN IN LOCALE** Android 45ac1b21 carries seven controller hotspot and stick-deflection keys across eleven locales: the spoken state resolves from the typed deflection, quantized in ten-percent steps, and reads centered only when both axes are zero.

- **SKY CHIP FROM CATALOG, REGION DEFAULT LOCALIZED** Apple 82c4110e localizes the sky-preset words: a catalog key names an existing chip and never creates one by itself, and Region Default is shown in the reader's locale rather than as a fixed English label.

- **OBJECT-BUY WORDS FOLLOW THE LOCALE** The same Apple train (82c4110e) localizes the object-buy strings, so the purchase surface speaks the session locale end to end instead of mixing translated chrome with English buy copy.

- **LANDED AND STAGED, NAMED APART** Android landed the hotspot keys and iOS landed its 32 button keys (a2431a4a); macOS staged the hotspot treatment, Windows holds the sky-preset treatment as spec T5643-T5652, and Linux remains blocked on the flagged tree.

- **HOTSPOT AND SKY · DEFECTS NAMED** An English hotspot state leaking into a non-English session, centered announced while an axis is deflected, unquantized chatter on every small movement, a catalog key creating a sky chip, Region Default left in English, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells speak hotspot and stick-deflection state from the locale table with ten-percent quantization and centered only at true zero on both axes, keep sky chips catalog-driven with Region Default localized and object-buy copy in the session locale, land the macOS stage and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1185: Android, Apple and iOS landed, macOS staged, Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.


### C.285 Software renderer (D1187)

Source: mirror cycle 868 — Android software-GLES heavy-pass gating at 1335a264 (software renderer: no GPU mipmaps, shadows, offscreen post-processing or shader warmup, terrain array capped; hardware path unchanged, saved preferences preserved), Apple hotspot words across eleven locales landed at d42e1c77; iOS short-action keys staged, macOS software-renderer caps staged, Windows biometric launch-failed words as spec T5673-T5682, Linux blocked on the flagged tree. The readout sits in Settings in both renderers, five states, cyclable for review. Verification lens applied (skill: factor-of-safety-failure-margin — graceful degradation sheds the expensive feature before the whole surface, and the degraded state carries a visible marker; its capacity and retry machinery set aside for this readout).

- **SOFTWARE RENDERER, NAMED PLAINLY** Android 1335a264 detects a software GLES renderer and treats it as a named constrained mode, so reduced fidelity is never passed off as the settings the user chose.

- **HEAVY PASSES HELD BACK** On the software path, GPU mipmaps, shadows, offscreen post-processing and shader warmup do not run and the terrain array is capped; the hardware path is unchanged.

- **PREFERENCES KEPT, NOT REWRITTEN** The caps are runtime guardrails, not edits to saved graphics choices: back on hardware, the chosen settings return as they were, with nothing to re-pick.

- **LANDED AND STAGED, NAMED APART** Android landed the gating (1335a264) and Apple landed hotspot words across eleven locales (d42e1c77); iOS staged the short-action keys, macOS staged its software-renderer caps, Windows holds biometric launch-failed words as spec T5673-T5682, and Linux remains blocked on the flagged tree.

- **SOFTWARE RENDERER · DEFECTS NAMED** Silently lowering saved preferences, running the heavy passes until the frame collapses, an unnamed degraded mode, changing the hardware path, and staged or spec work presented as shipped are defects.

App follow-up recorded for the mirror loop: verify shipped shells name the software-renderer constrained mode where the user can see it, hold back GPU mipmaps, shadows, offscreen post-processing and shader warmup with the terrain array capped on that path only, leave saved graphics preferences untouched so hardware restores them as chosen, land the iOS and macOS stages and the Windows spec, and never present staged or spec work as shipped; re-queue drift. Status at D1187: Android and Apple landed, iOS and macOS staged, Windows spec, Linux blocked — adoption is **unverified in-app**, and the live HUD/AO session remains queued for Joe's PC/Android run.
