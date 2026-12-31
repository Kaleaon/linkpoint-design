# Ktheme Design System Guidelines

This document establishes **Ktheme / linkpoint-design** as the primary source of truth for design tokens, color palette presets (64 total), and structural layout variations (21 total) across Linkpoint client applications.

## 1. Unified Color Palettes (64 Presets)

The Ktheme design system defines 64 standardized color palette presets grouped into five families declared explicitly via `metadata.family` in each canonical `docs/*.json` file (`DAYLIGHT` requires `darkMode: false`; **TERMINAL & NEON**, **MODERN DARK**, **CONSOLE & AMBER**, and **METAL & JEWEL** require `darkMode: true`):

1. **TERMINAL & NEON**

   - `ink-terminal-modern` (Ink Terminal): Phosphor green on near-black.
   - `pipboy` (Pip-Boy Phosphor): Wrist-terminal monochrome green phosphor on black-green.
   - `pipboy-amber` (Pip-Boy Amber): The amber phosphor variant of the wrist terminal.
   - `vaporwave` (Vaporwave): Sunset-grid retro-future: hot pink and cyan over deep purple.
   - `neo-noir-neon` (Neo-Noir Neon): Electric purple and cyan glow.
   - `cyber-violet` (Cyber Violet): Electric violet and cyan glow on deep obsidian-indigo.
   - `phosphor-matrix` (Phosphor Matrix): Bright lime CRT phosphor on dark forest-graphite.
   - `pipboy-blue` (Pip-Boy Vault Blue): Cool Vault cyan-blue CRT phosphor on dark slate.
   - `pipboy-white` (Pip-Boy Monochrome): Crisp P4 white-silver CRT phosphor on pure black.
   - `synthwave` (Synthwave Arcade): Electric magenta and laser cyan on midnight outrun.
   - `cyber-ice` (Cyber Ice): Glacial neon cyan and frost mint on arctic obsidian.
   - `winamp-classic` (Winamp Classic LED): Brushed gunmetal bevels with iconic neon green LED readout and EQ peaks.

2. **MODERN DARK**

   - `windows-phone-metro` (Windows Phone Metro): Flat single-accent cyan on pure black (`#000000`), 0px sharp corners, zero drop shadows.
   - `metro-cyan` (Metro Cyan): Vivid single-accent cyan tiles on pure black (`#000000`) with neutral greys and zero drop shadows.
   - `metro-zune` (Metro Zune Orange): Published WP7 Metro orange on pure black (`#000000`) with neutral greys and zero drop shadows.
   - `metro-magenta` (Metro Magenta): Windows Phone magenta on pitch black (`#000000`) with sharp corners and zero drop shadows.
   - `material-design-dark` (Material Design 3 Dark): M3 baseline dark scheme, seed #6750A4.
   - `liquid-glass-dark` (Liquid Glass Dark): Apple Liquid Glass dark, HIG system colours.
   - `aurora-glass-night` (Aurora Glass Night): Night glass with cyan/violet aurora accents.
   - `aero-aurora` (Aero Aurora Glass): Luminous Vista/7 aurora cyan and spring-leaf highlights over midnight glass.

3. **CONSOLE & AMBER** _(Sci-fi, industrial, and hardware console interfaces — LCARS, Stargate, Vault-Tec, Obsidian Copper, and PlayStation XMB)_

   - `lcars` (LCARS Amber): Amber, mauve, and lilac on pure black (`#000000`) void with flat opaque structural bars.
   - `lcars-blue` (LCARS Okuda Blue): Okuda ice blue, pale purple, and gold on pure black (`#000000`) void with flat opaque structural bars.
   - `lcars-tng` (LCARS — TNG): Canonical TNG Okuda palette on pure black.
   - `stargate-atlantis` (Stargate Atlantis): Atlantean blue glass and bronze.
   - `stargate-sg1` (Stargate SG-1): Iris-bronze and event-horizon teal.
   - `vault-tec` (Vault-Tec): Vault blue and safety yellow: corporate post-apocalypse.
   - `obsidian-copper` (Obsidian Copper): Warm burnished copper and titanium on dark obsidian.
   - `lcars-picard` (LCARS — Picard): Warm Starfleet coral-gold and periwinkle on pure black.
   - `stargate-destiny` (Stargate Destiny): Weathered Ancient hull bronze and starlight cyan.
   - `xmb-wave` (XMB Midnight Wave): Serene PlayStation obsidian-indigo silk waves with ice-cyan and violet luminance.

4. **METAL & JEWEL**

   - `navy-gold` (Navy Gold): Metallic gold on deep navy blue.
   - `linkpoint-cobalt` (Linkpoint Cobalt): Deep cobalt blue metallic on near-black.
   - `linkpoint-gold` (Linkpoint Gold): Metallic gold on deep navy obsidian.
   - `art-deco` (Art Deco): Gold hairlines on ivory black.
   - `emerald-silver` (Emerald Silver): Silver on deep emerald green.
   - `royal-silver` (Royal Silver): Royal purple with silver metallic accents.
   - `deep-purple-platinum` (Deep Purple Platinum): Deep purple with platinum accents.
   - `charcoal-champagne` (Charcoal Champagne): Charcoal gray with warm champagne gold.
   - `slate-gunmetal` (Slate Gunmetal): Industrial slate gray with gunmetal accents.
   - `rose-gold` (Rose Gold): Warm rose gold with burgundy undertones.
   - `burgundy-rose-gold` (Burgundy Rose Gold): Rich burgundy with rose gold accents.
   - `midnight-amber` (Midnight Amber): Golden amber on midnight navy.
   - `royal-bronze` (Royal Bronze): Regal deep purple with bronze accents.
   - `forest-copper` (Forest Copper): Deep forest green with warm copper accents.
   - `obsidian-crimson` (Obsidian Crimson): Crimson on deep obsidian black.
   - `slate-cyan` (Slate Cyan): Cool slate gray with vibrant cyan accents.
   - `celestial-sapphire` (Celestial Sapphire): Ice-blue and pale amethyst on midnight sapphire.

5. **DAYLIGHT**
   - `frutiger-aero` (Frutiger Aero): Sky blue and nature green (light-first).
   - `paper-ink` (Paper & Ink): Clean hueless monochrome for high legibility (light-first).
   - `art-nouveau` (Art Nouveau): Organic curves and botanical tones (light-first).
   - `calm-clinical` (Calm Clinical): Low-stress healthcare cyan/green (light-first).
   - `solarpunk-civic` (Solarpunk Civic): Daylight green and civic clarity (light-first).
   - `material-design` (Material Design 3): M3 baseline light scheme, seed #6750A4.
   - `liquid-glass` (Liquid Glass): Apple Liquid Glass light, HIG system colours.
   - `bauhaus` (Bauhaus): Primary geometry: red, blue and yellow on cream, black rules (light-first).
   - `mid-century` (Mid-Century): Eames-era warmth: teal, mustard and burnt orange on warm cream (light-first).
   - `retro-os` (Retro OS): 1995 desktop: bevelled silver panels and title-bar navy on muted teal (light-first).
   - `cassette-futurism` (Cassette Futurism): Industrial sci-fi warmth: cream panels, burnt orange and olive drab (light-first).
   - `nordic-frost` (Nordic Frost): Crisp glacial daylight surfaces with fjord cobalt and spruce (light-first).
   - `parchment-warm` (Parchment Warm): Archival linen paper with sepia ink and terracotta accents (light-first).
   - `pipboy-manual` (Pip-Boy Field Manual): Vintage technical blueprint cream with forest phosphor ink (light-first).
   - `liquid-sky` (Liquid Sky Daylight): Luminous translucent daylight azure on crisp alabaster (light-first).
   - `win95-classic` (Windows 95 Classic): Authentic 3D beveled desktop silver, royal navy titlebar, and classic teal (light-first).
   - `aqua-pinstripe` (Mac OS Aqua Pinstripe): OS X brushed porcelain pinstripe chrome with sapphire liquid-gel buttons (light-first).

All 64 live palettes in the React web client are registered above as first-class canonical `docs/*.json` presets (including `lcars-blue` in **CONSOLE & AMBER**, `metro-magenta` in **MODERN DARK**, and all 19 promoted Android extension palettes), generated into `docs/shared/palettes.js` (re-exported by `docs/react/src/theme/palettes.js`) directly from `metadata.family` by `scripts/generate-theme-catalog.mjs`.

---

## 2. Structural Layout Variations (21 Variations)

Ktheme layout variations control geometry, navigation patterns, card treatments, typography scale, and motion profiles independently of color palette:

| Layout Variation     | Nav Model | Corner Profile      | Density Profile | Card Look | Head Look | Description                                                                                                                                                                                                                                                                           |
| -------------------- | --------- | ------------------- | --------------- | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Metro**            | TILES     | SHARP (`0px`)       | COMPACT         | Flat      | Pivot     | High-contrast Windows Phone Metro / Zune tile navigation on pure-black `#000000` void with flat zero-shadow surfaces, strict `0px` sharp corners, single-accent discipline, live tile badges (>= 4.5:1), and lowercase pivot headers.                                                 |
| **LCARS**            | SWEEP     | PILLED (`999px`)    | COMPACT         | Cap       | Sweep     | Authentic Michael Okuda LCARS console layout on pure-black `#000000` void with true elliptical elbows (quarter-ellipse outer + quarter-circle inner), flat opaque structural bars, `999px` pill rounding on outer end caps only, and condensed uppercase `Antonio` typography.        |
| **Frutiger Aero**    | TABS      | ROUNDED (`12-18px`) | COMFORTABLE     | Gloss     | Stack     | Glossy Aero layout with 12-18px curved corners, comfortable padding, glossy translucent panels, and sky/grass horizons.                                                                                                                                                               |
| **Art Deco**         | RAIL      | SHARP (`0px`)       | COMPACT         | Rule      | Rule      | Architectural Art Deco layout with hairline rules, sharp geometric angles, and wide letter-spacing (`.35em`).                                                                                                                                                                         |
| **Terminal**         | TABS      | SHARP (`4px`)       | STANDARD        | Box       | Stack     | Dense command terminal grid with monospaced typography, tight line heights, and prompt indicators (`>`).                                                                                                                                                                              |
| **Pip-Boy**          | TABS      | SHARP (`2px`)       | STANDARD        | Crt       | Stack     | Wrist-mounted terminal layout with olive hardware bezel separated from a recessed CRT viewport, subtle scanline/phosphor treatment (>=4.5:1 readability), chunky raised bottom selector keys with an unmistakable lit active lamp, monospaced typography, and consistent 2px corners. |
| **Press**            | TABS      | SHARP (`2px`)       | COMPACT         | Quiet     | Editorial | High-legibility editorial layout with serif body typography, 2px micro-radii, and generous leading for bright sunlight.                                                                                                                                                               |
| **Modern Glass**     | TABS      | ROUNDED (`14-22px`) | COMFORTABLE     | Frosted   | Stack     | Modern frosted glass layout with deep curvature, subtle glowing borders, and fluid animations.                                                                                                                                                                                        |
| **Material3**        | TABS      | ROUNDED (`12-24px`) | COMFORTABLE     | Tonal     | Stack     | Material Design 3 layout with rounded pill containers, expressive tonal elevation, and dynamic surface tinting.                                                                                                                                                                       |
| **Cyberpunk**        | RAIL      | SHARP (`0px`)       | COMPACT         | Chamfer   | Sweep     | High-tech dystopian cyberpunk layout with 45° chamfered cuts, wireframe borders, neon accents, and HUD telemetry rails.                                                                                                                                                               |
| **Swiss Grid**       | RAIL      | SHARP (`0px`)       | COMFORTABLE     | Rule      | Stack     | International Typographic Style: strict column grid, grotesque type, hairline rules, one accent colour, zero rounding.                                                                                                                                                                |
| **Brutalist**        | TABS      | SHARP (`0px`)       | COMPACT         | Box       | Stack     | Raw web brutalism: hard 1px boxes, no rounding, no shadows, system type with mono display — the structure is the decoration.                                                                                                                                                          |
| **Skeuomorph**       | TABS      | ROUNDED (`10-18px`) | STANDARD        | Bevel     | Stack     | Pre-flat mobile chrome: deep rounded corners, filled segmented controls, and opaque beveled physical surfaces that look like things you press.                                                                                                                                        |
| **Retro OS**         | TABS      | SHARP (`0px`)       | STANDARD        | Bevel     | Titlebar  | Windows 98 / Retro OS desktop layout with authentic directional 3D bevels (light top/left, dark bottom/right, inverted inset when active/pressed), classic navy title bars, modernized ergonomic hit targets, and crisp dotted keyboard focus rings.                                  |
| **Polished / Glass** | TABS      | ROUNDED (`10-22px`) | COMFORTABLE     | Soft      | Stack     | Rounded glass dock, soft translucent surfaces, and airy comfortable spacing decoupled from color palettes.                                                                                                                                                                            |
| **Orbital HUD**      | TABS      | PILLED (`14-999px`) | STANDARD        | Soft      | Stack     | Floating translucent canopy, pill capsule chips, and wide 3D viewport with expressive motion.                                                                                                                                                                                         |
| **Compact Dock**     | RAIL      | ROUNDED (`6-14px`)  | COMPACT         | Box       | Stack     | Ultra-slim spatial dock and rail with tight chrome and compact spacing to maximize world area.                                                                                                                                                                                        |
| **Stargate Command** | SWEEP     | SHARP (`4-10px`)    | COMPACT         | Chamfer   | Sweep     | 7-chevron telemetry strip, angular chamfered frames, and tactical sweep dock with expressive motion.                                                                                                                                                                                  |
| **Winamp Classic**   | TABS      | SHARP (`0-2px`)     | COMPACT         | Box       | Stack     | 3D beveled audio chassis with compact monospaced readout, sharp micro-corners, and transport dock.                                                                                                                                                                                    |
| **PSP XMB**          | TILES     | ROUNDED (`8-16px`)  | STANDARD        | Soft      | Pivot     | Cross-Media icon bar floating over serene wave ribbons with pivot headers and text segmented controls.                                                                                                                                                                                |
| **Mac OS Aqua**      | TABS      | ROUNDED (`8-16px`)  | STANDARD        | Soft      | Stack     | Brushed pinstripe chrome, liquid-gel controls, and floating glass dock with rounded corners.                                                                                                                                                                                          |

### 2.1 Canonical Per-Layout Structural Invariants (Palette-Decoupled)

Each layout variation defines a structural contract — geometry (`rs`, `rp`, `rl`, `navr`, `pad`, `gap`), navigation model, typography stack, and chrome grammar (`cardLook`, `headLook`, `segLook`, `chips`, `measure`) — completely decoupled from color palettes. Any of the 64 palettes must render cleanly under any layout without hardcoded colors or broken contrast.

| Layout ID       | Nav Model | Radii (`rs / rp / rl / navr`)           | Spacing (`pad / gap`) | Chrome (`card / head / seg / chips`) | Defining Structural Invariants                                                                                                                                                                                                                                                                        |
| --------------- | --------- | --------------------------------------- | --------------------- | ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `metro`         | `TILES`   | `0px / 0px / 0px / 0px`                 | `14px / 2px`          | `flat / pivot / pivot / false`       | High-contrast Windows Phone Metro / Zune layout on pure-black `#000000` void: strict `0px` sharp corners, flat zero-shadow surfaces, single-accent discipline, lowercase `pivot` headers and segmented tabs, live tile badges, `Segoe UI` / `Open Sans`, `0em` tracking.                              |
| `lcars`         | `SWEEP`   | `999px / 22px / 28px / 0 999px 999px 0` | `10px / 6px`          | `cap / sweep / fill / true`          | Authentic Star Trek LCARS console frame on pure-black `#000000` void: true elliptical elbows with concentric inner curves, flat opaque structural bars, `999px` outer-end-cap-only pill rounding, `cap` cards, `sweep` header, `Nunito Sans` + `Antonio` (`.16em` tracking).                          |
| `frutiger_aero` | `TABS`    | `12px / 16px / 18px / 12px`             | `14px / 11px`         | `gloss / stack / fill / true`        | Glossy translucent `gloss` panels (`1px` token border, `6px` light blur, upper-half glossy reflection sheen), comfortable padding, Nunito Sans, `.06em` title tracking.                                                                                                                               |
| `art_deco`      | `RAIL`    | `0px / 0px / 0px / 0px`                 | `11px / 0px`          | `rule / rule / text / false`         | Zero corner radii, double-ruled centered `rule` header, top-hairline `rule` cards with transparent ground, `1px` bordered sharp action buttons, Jost with `.35em` title tracking.                                                                                                                     |
| `terminal`      | `TABS`    | `4px / 4px / 8px / 4px`                 | `12px / 9px`          | `box / stack / fill / true`          | Dense monospaced grid (`JetBrains Mono`), `1px` boxed cards with `4px` corners, filled segmented strip, `.26em` title tracking, `>` prompt subtitles.                                                                                                                                                 |
| `pipboy`        | `TABS`    | `2px / 2px / 2px / 2px`                 | `12px / 10px`         | `crt / stack / fill / true`          | Wrist-mounted terminal casing with olive metal bezel, corner screws, side tuning knob, and recessed CRT viewport; subtle scanline/vignette overlay (`>= 4.5:1` readability), chunky raised selector keys with lit active lamp, `2px` corners, `Share Tech Mono` / `JetBrains Mono` (`.1em` tracking). |
| `modern_glass`  | `TABS`    | `14px / 18px / 22px / 14px`             | `14px / 12px`         | `frosted / stack / fill / true`      | Deeper curvature than Frutiger Aero (`14–22px`), `EXPRESSIVE` motion profile, `SF Pro` system stack, `.04em` tracking, deep `frosted` glass panels and floating frosted capsule tab bar across all palettes.                                                                                          |
| `material3`     | `TABS`    | `12px / 16px / 24px / 999px`            | `14px / 10px`         | `tonal / stack / fill / true`        | Borderless `tonal` surface-container elevation cards (`surf2`), pill navigation indicator radius (`navr: 999px`), `Roboto`, `0em` tracking, `2px` inset accent outline.                                                                                                                               |
| `cyberpunk`     | `RAIL`    | `0px / 0px / 0px / 0px`                 | `10px / 4px`          | `chamfer / sweep / fill / true`      | `45°` 8px diagonal `chamfer` clip-path cards with `1px` primary wireframe borders, `sweep` telemetry header with `44×44px` action buttons, `EXPRESSIVE` motion, segmented meters, `JetBrains Mono` with `.2em` tracking.                                                                              |
| `press`         | `TABS`    | `2px / 3px / 6px / 2px`                 | `14px / 0px`          | `quiet / editorial / text / false`   | Editorial `Source Serif 4` body + `Jost` display, `58ch` reading measure, bottom-ruled `quiet` cards on transparent ground, `2px` ink-ruled `editorial` header, micro `2–6px` radii.                                                                                                                  |
| `swiss`         | `RAIL`    | `0px / 0px / 0px / 0px`                 | `16px / 16px`         | `rule / stack / text / false`        | International Typographic Style: `0px` radii, strict `16px` pad/gap module, left rail, grotesque `Helvetica Neue`, hairline `rule` cards, underlined `text` tabs, no decorative chips.                                                                                                                |
| `brutalist`     | `TABS`    | `0px / 0px / 0px / 0px`                 | `8px / 4px`           | `box / stack / text / false`         | Raw web brutalism: `0px` radii, compact `8px/4px` grid, hard `1px` boxed cards and `1px` bordered action buttons, zero shadows, `Arial` body + `Courier New` display.                                                                                                                                 |
| `skeuomorph`    | `TABS`    | `10px / 12px / 18px / 8px`              | `12px / 8px`          | `bevel / stack / fill / true`        | Pre-flat tactile mobile chrome: `10–18px` rounded corners, opaque `bevel` physical cards with directional bevel shadow and zero backdrop blur, filled segmented controls, `Helvetica Neue`, `.01em` tracking.                                                                                         |
| `retro_os`      | `TABS`    | `0px / 0px / 0px / 0px`                 | `12px / 8px`          | `bevel / titlebar / fill / true`     | Windows 98 / Retro OS desktop chrome: directional 3D bevels (light top/left, dark bottom/right; inverted inset when active/pressed), classic navy title bars, `0px` sharp corners, modernized ergonomic hit targets, crisp dotted focus rings, `Tahoma` / `Segoe UI` (`.04em` tracking).              |
| `polished`      | `TABS`    | `10px / 16px / 22px / 12px`             | `14px / 12px`         | `soft / stack / fill / true`         | Rounded glass dock, soft translucent surfaces, comfortable `14px/12px` airy spacing, `Inter` system sans (`.02em` tracking).                                                                                                                                                                          |
| `orbital`       | `TABS`    | `14px / 20px / 26px / 999px`            | `12px / 10px`         | `soft / stack / fill / true`         | Floating translucent canopy, pill nav indicators (`999px`), `EXPRESSIVE` motion profile, `Inter` system sans (`.08em` tracking).                                                                                                                                                                      |
| `compact`       | `RAIL`    | `6px / 10px / 14px / 6px`               | `10px / 8px`          | `box / stack / fill / true`          | Ultra-slim spatial dock and left rail, compact `10px/8px` chrome maximizing 3D viewport area, `Inter` system sans (`.02em` tracking).                                                                                                                                                                 |
| `stargate`      | `SWEEP`   | `4px / 6px / 10px / 4px`                | `10px / 8px`          | `chamfer / sweep / fill / true`      | 7-chevron tactical sweep frame, diagonal `chamfer` cards, `EXPRESSIVE` motion profile, `Inter` system sans (`.12em` tracking).                                                                                                                                                                        |
| `winamp`        | `TABS`    | `0px / 1px / 2px / 0px`                 | `8px / 8px`           | `box / stack / fill / true`          | Compact `8px/8px` beveled audio chassis, sharp `0–2px` micro-corners, `JetBrains Mono` / `IBM Plex Mono` (`.09em` tracking).                                                                                                                                                                          |
| `psp_xmb`       | `TILES`   | `8px / 12px / 16px / 8px`               | `12px / 10px`         | `soft / pivot / text / false`        | Cross-Media tile navigation with `pivot` headers, underlined `text` tabs, no decorative chips, `EXPRESSIVE` motion, `Inter` system sans (`.04em` tracking).                                                                                                                                           |
| `mac_aqua`      | `TABS`    | `8px / 12px / 16px / 10px`              | `12px / 10px`         | `soft / stack / fill / true`         | Brushed pinstripe chrome, liquid-gel `soft` panels, `8–16px` rounded corners, `Lucida Grande` / `SF Pro` (`.01em` tracking).                                                                                                                                                                          |

---

## 3. Cross-Cutting Standardization Contract

Every theme JSON (`docs/*.json`, `docs/layout-variations.json`) and layout implementation (React and vanilla mockups) must satisfy the following testable invariants:

1. **Complete 28-Role `colorScheme` Token Coverage**: All 28 Material 3 / Ktheme roles (`primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`, `secondary`, `onSecondary`, `secondaryContainer`, `onSecondaryContainer`, `tertiary`, `onTertiary`, `tertiaryContainer`, `onTertiaryContainer`, `error`, `onError`, `errorContainer`, `onErrorContainer`, `background`, `onBackground`, `surface`, `onSurface`, `surfaceVariant`, `onSurfaceVariant`, `outline`, `outlineVariant`, `scrim`, `inverseSurface`, `inverseOnSurface`, `inversePrimary`) must be explicitly defined as 6-digit hex colors.
2. **WCAG 2.2 AA Contrast**:
   - **Text pairs**: `>= 4.5:1` for all `on*` foreground/container pairs (`onBackground/background`, `onSurface/surface`, `onSurfaceVariant/surface`, `onSurfaceVariant/surfaceVariant`, `onPrimary/primary`, `onPrimaryContainer/primaryContainer`, `onSecondary/secondary`, `onSecondaryContainer/secondaryContainer`, `onTertiary/tertiary`, `onTertiaryContainer/tertiaryContainer`, `onError/error`, `onErrorContainer/errorContainer`, `inverseOnSurface/inverseSurface`).
   - **UI chrome / non-text components**: `>= 3.0:1` for interactive/structural chrome (`primary/background`, `primary/surface`, `error/surface`, interactive `outline` controls against `surface`/`surfaceVariant`, `inversePrimary/inverseSurface`, and keyboard focus rings against `bg`). Per **D211** (`docs/DESIGN_LANGUAGE.md` §2.1), decorative `outlineVariant` (`V.outv`) hairlines, 1px borders, and divider rules are exempt from the `3.0:1` bar because bordered controls carry labels/icons and selection rides `pri`/`onpriC`.
3. **Status Hue Hygiene**: Semantic status tokens (`ok` / success, `err` / error, `warn` / warning, `info`) must maintain clear semantic differentiation and achieve `>= 4.5:1` contrast against both `bg` and `surf` (and their corresponding `onok` / `onerr` / `onwarn` fills). In particular, the Material 3 baseline palettes harmonize fallback `ok` tokens to distinct green hues (`material-design`: `ok: #196B37`, `onok: #FFFFFF`; `material-design-dark`: `ok: #6CE094`, `onok: #1F1F1F`) rather than reusing primary purple.
4. **Reduced Motion (`prefers-reduced-motion: reduce`)**: Both React (`docs/react/src/index.css`) and vanilla (`docs/index.html`) must enforce a global `@media (prefers-reduced-motion: reduce)` rule disabling all animations, transitions, glows, shimmers, and ambient motion (`animation: none !important; transition: none !important; scroll-behavior: auto !important;`), alongside JS hook gating (`usePrefersReducedMotion`).
5. **Keyboard Focus Rings**: All interactive controls (`a`, `button`, `[role="button"]`, `[role="switch"]`, `[role="group"]`, `[role="region"]`, `[role="tab"]`, `[role="tabpanel"]`, `input`, `select`) must display a visible `2px solid var(--k-focus-ring)` focus ring with `2px` offset and `>= 3.0:1` contrast against `bg`, with no inline `outline: "none"` suppression.
6. **Accessible Interactive Target-Size Discipline**: Primary touch/mobile interactive targets (header action icons across `StackHead`, `SweepHead`, `RuleHead`, `EditorialHead`; card action buttons; segmented tabs; bottom tabs) enforce the `44×44px` house floor (`minHeight: 44px`), while dense desktop floater chrome enforces the `>= 24×24px` WCAG 2.2 §2.5.8 floor (`28px` float tabs, `24px` window controls).
7. **Pre-Login Header Audio Control Contract**: Pre-login headers on the `Login` screen may expose **at most one** audio control — a single one-tap master mute toggle satisfying WCAG 2.2 SC 1.4.2 / G170 — and **must not** render a separate `Sound` button in the pre-login header. Full audio configuration (live sound mixer, notification sounds, voice/audio preferences) must be routed through `Settings` so narrow mobile headers avoid redundant audio controls and unnecessary row wrapping.
8. **Narrow-Pane Reflow Contract (Multi-Action Item Rows & Voice Bars)**: Multi-action list/item rows (such as gesture rows with three or more trailing icon actions beside a weighted primary label) and persistent voice bars (`VoiceChatBar` / `ChatVoiceBar`) must keep every primary label readable and every one-tap action reachable across portrait phones, narrow foldable panes, and large accessibility font scales without horizontal overflow or right-edge clipping:
   - **Web / React (`VoiceChatBar.jsx`)**: Containers must enable `flexWrap: "wrap"` with explicit row/column gaps (`boxSizing: "border-box"`, `minWidth: 0`), assign the channel readout + activity meter a minimum readable width (`flex: "1 1 140px"`, `minWidth: "120px"`, `maxWidth: "100%"`) so labels are never crushed to zero width, and keep every interactive control (`mode`, `HOLD TO TALK`, `MUTE`/`UNMUTE`) at `minHeight: "44px"` with `flex: "0 0 auto"` so controls wrap cleanly onto a second row on narrow panes.
   - **Android / Compose (`AdaptiveContentActionRow` / `ThemedFlowActionRow`)**: On wide viewports (`maxWidth >= 400.dp` and `currentEffectiveFontScale() < 1.3f`), item rows and `ChatVoiceBar` render inline on a single row. Below `400.dp` or at `>= 1.3f` font scale, primary content (such as gesture title/hotkey metadata or the voice channel readout + activity meter) takes full width above a wrapping `ThemedFlowActionRow` so all actions remain one tap away with `>= 48.dp` touch targets (`AdaptiveActionBarDefaults.MIN_TOUCH_TARGET` / `AccessibleControlsDefaults.MIN_CONTROL_ROW_HEIGHT`) and zero right-edge clipping.
9. **Cyberpunk Dual-Zone Tactical Frame & High Contrast `2dp` Stroke Floor**:
   - **Dual-Zone Frame Resolution (`resolveCyberpunkTacticalFrameColors`)**: Surfaces with a distinct header/titlebar background (`topSurfaceColor`) resolve top corner ticks and top-edge wireframe ticks against `topSurfaceColor` (composited over the resolved opaque `containerColor` when translucent), while bottom corner ticks resolve against `containerColor`. Both zones must satisfy WCAG 2.2 AA (`>= 3.0:1` non-text contrast, or `>= 4.5:1` in High Contrast).
   - **High Contrast `2dp` / `2px` Stroke Floor (`resolveHighContrastHairlineWidth`)**: When High Contrast is enabled, all Cyberpunk overlay hairlines — including chrome surface frames, minimap radar crosshairs (`1dp -> 2dp`), 2D HUD snap-grid deflection raw cells (`1.25dp -> 2dp`) and connectors (`1.5dp -> 2dp`), and world touch cockpit frames — clamp to a minimum `2dp` (`2px`) stroke width.
10. **Brutalist Borderless Opt-Out & Opaque-Fill Guard**:
    - **Explicit Borderless Opt-Out (`resolveBrutalistBorderPolicy`)**: Under the `brutalist` layout, disabling default surface borders (`useDefaultBorder: false`) without a verified non-null border requires an explicit `allowBorderlessInBrutalist: true` opt-out. Unannounced borderless surfaces retain the hard `1px` Brutalist border and fail static surface guardrails.
    - **Opaque-Fill Guard & `BlockedTypeBadge` (`resolveTintedSurfaceColors`)**: Tinted badge/card helpers must accept a `brutalist` (and `highContrast`) guard that forces `containerColor` to the opaque composited `effectiveBackground` (`alpha === 1`) so Brutalist and High Contrast modes never emit translucent washes. Blocked-entity type badges (`BlockedTypeBadge` in `MuteList.jsx` / Android `BlockedListScreen.kt`) must render through the canonical surface primitive (`SurfacePanel` / `ThemedSurface`) with the opaque guard rather than raw `.background(...)` containers.
11. **Centralized Tonal Border Suppression (`shouldSuppressTonalSurfaceBorder` / `resolveThemedBorderSpec`)**: When `tonal` card chrome (`material3` / `CardStyle.TONAL`) is active in normal contrast (`!highContrast`), flat solid default borders are suppressed centrally (`0dp` / `border: "none"`) unless explicitly opted in via `allowOnTonal: true` or rendered with a non-solid brush. In High Contrast (`highContrast: true`), tonal surfaces preserve explicit borders (`>= 2dp` / `2px`) so container boundaries remain perceivable.

---

## 4. Cross-Platform Contract

Both **Linkpoint (Android/Kotlin)** and **React-Linkpoint (Web/React)** map their respective theme state to these Ktheme token schemas, allowing theme files and presets to be interchanged across platforms without loss of visual fidelity.

For wearable companion surfaces (**Wear OS** Compose Material 3 screens and Wear ProtoLayout Tiles), see [`docs/WEAR_COMPANION_DESIGN.md`](./WEAR_COMPANION_DESIGN.md) and the schema-validated contract [`docs/wear-companion-tokens.v1.json`](./wear-companion-tokens.v1.json) (`docs/wear-companion-tokens-schema.v1.json`), which define the OLED-safe 27-property `WearResolvedPalette` resolution model, WCAG 2.1 AA contrast floors, named spacing and tile-pill geometry tokens, accessibility primitives, and glanceable companion patterns.
