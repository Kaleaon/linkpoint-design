# Ktheme Design System Guidelines

This document establishes **Ktheme / linkpoint-design** as the primary source of truth for design tokens, color palette presets (43 total), and structural layout variations across Linkpoint client applications.

## 1. Unified Color Palettes (43 Presets)

The Ktheme design system defines 43 standardized color palette presets grouped into four families:

1. **TERMINAL & NEON**

   - `ink-terminal-modern` (Ink Terminal): Phosphor green on near-black.
   - `pipboy` (Pip-Boy Phosphor): Wrist-terminal monochrome green phosphor on black-green.
   - `pipboy-amber` (Pip-Boy Amber): The amber phosphor variant of the wrist terminal.
   - `vaporwave` (Vaporwave): Sunset-grid retro-future: hot pink and cyan over deep purple.
   - `retro-os` (Retro OS): 1995 desktop: bevelled silver panels and title-bar navy on muted teal (light-first).
   - `neo-noir-neon` (Neo-Noir Neon): Electric purple and cyan glow.
   - `windows-phone-metro` (Windows Phone Metro): Flat single-accent cyan on pure black (`#000000`), 0px sharp corners, zero drop shadows.
   - `aurora-glass-night` (Aurora Glass Night): Night glass with cyan/violet aurora accents.
   - `slate-cyan` (Slate Cyan): Cool slate gray with vibrant cyan accents.
   - `metro-cyan` (Metro Cyan): Vivid single-accent cyan tiles on pure black (`#000000`) with neutral greys and zero drop shadows.
   - `metro-zune` (Metro Zune Orange): Published WP7 Metro orange on pure black (`#000000`) with neutral greys and zero drop shadows.
   - `material-design-dark` (Material Design 3 Dark): M3 baseline dark scheme, seed #6750A4.
   - `liquid-glass-dark` (Liquid Glass Dark): Apple Liquid Glass dark, HIG system colours.

2. **CONSOLE & AMBER**

   - `lcars` (LCARS Amber): Amber, mauve, and lilac on pure black (`#000000`) void with flat opaque structural bars.
   - `midnight-amber` (Midnight Amber): Golden amber on midnight navy.
   - `royal-bronze` (Royal Bronze): Regal deep purple with bronze accents.
   - `forest-copper` (Forest Copper): Deep forest green with warm copper accents.
   - `obsidian-crimson` (Obsidian Crimson): Crimson on deep obsidian black.
   - `cassette-futurism` (Cassette Futurism): Industrial sci-fi warmth: cream panels, burnt orange and olive drab (light-first).
   - `vault-tec` (Vault-Tec): Vault blue and safety yellow: corporate post-apocalypse.
   - `lcars-tng` (LCARS — TNG): Canonical TNG Okuda palette on pure black.
   - `stargate-atlantis` (Stargate Atlantis): Atlantean blue glass and bronze.
   - `stargate-sg1` (Stargate SG-1): Iris-bronze and event-horizon teal.

3. **METAL & JEWEL**

   - `navy-gold` (Navy Gold): Metallic gold on deep navy blue.
   - `art-deco` (Art Deco): Gold hairlines on ivory black.
   - `emerald-silver` (Emerald Silver): Silver on deep emerald green.
   - `royal-silver` (Royal Silver): Royal purple with silver metallic accents.
   - `deep-purple-platinum` (Deep Purple Platinum): Deep purple with platinum accents.
   - `charcoal-champagne` (Charcoal Champagne): Charcoal gray with warm champagne gold.
   - `slate-gunmetal` (Slate Gunmetal): Industrial slate gray with gunmetal accents.
   - `rose-gold` (Rose Gold): Warm rose gold with burgundy undertones.
   - `burgundy-rose-gold` (Burgundy Rose Gold): Rich burgundy with rose gold accents.
   - `linkpoint-cobalt` (Linkpoint Cobalt): Deep cobalt blue metallic on near-black.
   - `linkpoint-gold` (Linkpoint Gold): Metallic gold on deep navy obsidian.

4. **DAYLIGHT**
   - `frutiger-aero` (Frutiger Aero): Sky blue and nature green (light-first).
   - `paper-ink` (Paper & Ink): Clean hueless monochrome for high legibility (light-first).
   - `art-nouveau` (Art Nouveau): Organic curves and botanical tones (light-first).
   - `calm-clinical` (Calm Clinical): Low-stress healthcare cyan/green (light-first).
   - `solarpunk-civic` (Solarpunk Civic): Daylight green and civic clarity (light-first).
   - `bauhaus` (Bauhaus): Primary geometry: red, blue and yellow on cream, black rules (light-first).
   - `mid-century` (Mid-Century): Eames-era warmth: teal, mustard and burnt orange on warm cream (light-first).
   - `material-design` (Material Design 3): M3 baseline light scheme, seed #6750A4.
   - `liquid-glass` (Liquid Glass): Apple Liquid Glass light, HIG system colours.

The live mockup palette set is 45 entries, not 43: the 43 above plus
two mockup-only variants (`lcars_blue`, `metro_magenta`), documented
in `DESIGN_LANGUAGE.md` §3.1. This section stays the authority for the 43 `docs/*.json` files only.

---

## 2. Structural Layout Variations (14 Variations)

Ktheme layout variations control geometry, navigation patterns, card treatments, typography scale, and motion profiles independently of color palette:

| Layout Variation  | Nav Model | Corner Profile      | Density Profile | Card Look | Head Look | Description                                                                                                                                                                                                                                                                           |
| ----------------- | --------- | ------------------- | --------------- | --------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Metro**         | TILES     | SHARP (`0px`)       | COMFORTABLE     | Flat      | Pivot     | High-contrast Windows Phone Metro / Zune tile navigation on pure-black `#000000` void with flat zero-shadow surfaces, strict `0px` sharp corners, single-accent discipline, live tile badges (>= 4.5:1), and lowercase pivot headers.                                                 |
| **LCARS**         | SWEEP     | PILLED (`999px`)    | COMPACT         | Cap       | Sweep     | Authentic Michael Okuda LCARS console layout on pure-black `#000000` void with true elliptical elbows (quarter-ellipse outer + quarter-circle inner), flat opaque structural bars, `999px` pill rounding on outer end caps only, and condensed uppercase `Antonio` typography.        |
| **Frutiger Aero** | TABS      | ROUNDED (`12-18px`) | COMFORTABLE     | Soft      | Stack     | Glossy Aero layout with 12-18px curved corners, comfortable padding, soft translucent panels, and sky/grass horizons.                                                                                                                                                                 |
| **Art Deco**      | RAIL      | SHARP (`0px`)       | COMPACT         | Rule      | Rule      | Architectural Art Deco layout with hairline rules, sharp geometric angles, and wide letter-spacing (`.35em`).                                                                                                                                                                         |
| **Terminal**      | TABS      | SHARP (`4px`)       | COMPACT         | Box       | Stack     | Dense command terminal grid with monospaced typography, tight line heights, and prompt indicators (`>`).                                                                                                                                                                              |
| **Pip-Boy**       | TABS      | SHARP (`2px`)       | COMFORTABLE     | Box       | Stack     | Wrist-mounted terminal layout with olive hardware bezel separated from a recessed CRT viewport, subtle scanline/phosphor treatment (>=4.5:1 readability), chunky raised bottom selector keys with an unmistakable lit active lamp, monospaced typography, and consistent 2px corners. |
| **Press**         | TABS      | SHARP (`2px`)       | COMFORTABLE     | Quiet     | Editorial | High-legibility editorial layout with serif body typography, 2px micro-radii, and generous leading for bright sunlight.                                                                                                                                                               |
| **Modern Glass**  | TABS      | ROUNDED (`14-22px`) | STANDARD        | Soft      | Stack     | Modern frosted glass layout with deep curvature, subtle glowing borders, and fluid animations.                                                                                                                                                                                        |
| **Material3**     | TABS      | ROUNDED (`12-24px`) | STANDARD        | Tonal     | Stack     | Material Design 3 layout with rounded pill containers, expressive tonal elevation, and dynamic surface tinting.                                                                                                                                                                       |
| **Cyberpunk**     | RAIL      | SHARP (`0px`)       | COMPACT         | Chamfer   | Sweep     | High-tech dystopian cyberpunk layout with 45° chamfered cuts, wireframe borders, neon accents, and HUD telemetry rails.                                                                                                                                                               |
| **Swiss Grid**    | RAIL      | SHARP (`0px`)       | STANDARD        | Rule      | Stack     | International Typographic Style: strict column grid, grotesque type, hairline rules, one accent colour, zero rounding.                                                                                                                                                                |
| **Brutalist**     | TABS      | SHARP (`0px`)       | COMPACT         | Box       | Stack     | Raw web brutalism: hard 1px boxes, no rounding, no shadows, system type with mono display — the structure is the decoration.                                                                                                                                                          |
| **Skeuomorph**    | TABS      | ROUNDED (`10-18px`) | COMFORTABLE     | Soft      | Stack     | Pre-flat mobile chrome: deep rounded corners, filled segmented controls, and soft physical surfaces that look like things you press.                                                                                                                                                  |
| **Retro OS**      | TABS      | SHARP (`0px`)       | STANDARD        | Box       | Stack     | Windows 98 / Retro OS desktop layout with authentic directional 3D bevels (light top/left, dark bottom/right, inverted inset when active/pressed), classic navy title bars, modernized ergonomic hit targets, and crisp dotted keyboard focus rings.                                  |

---

## 3. Cross-Platform Contract

Both **Linkpoint (Android/Kotlin)** and **React-Linkpoint (Web/React)** map their respective theme state to these Ktheme token schemas, allowing theme files and presets to be interchanged across platforms without loss of visual fidelity.
