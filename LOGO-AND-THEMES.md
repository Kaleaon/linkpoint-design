# Linkpoint Logo & Themes — adoption and improvement record

Date: 2026-11-25 · Ordered by Joe · Local changes only (nothing pushed —
the repo-home decision in NEW-VERSION-DESIGN.md is still open; everything
below is committed locally and ready to push).

## 1. The logo

Joe's canvas logo component (`linkpointcanvaslogo.tsx`, twin
counter-rotating pyramids on a 6 s cycle, glowing core, orbiting motes,
LINKPOINT / SECONDLIFE COMMUNICATOR lockup) is adopted as the **canonical
Linkpoint logo**, refined, at
`docs/react/src/components/LinkpointCanvasLogo.tsx`. It supersedes the SVG
`LinkpointLogo.jsx` (kept in tree; the login screen now renders the canvas
logo). Joe supplying the logo settles the **branding base** of the design
doc's open branding item; version numbering remains open.

Refinements over the supplied file:

- **Theme-driven, zero hardcoded palette.** The colour object `V` now maps
  onto the design system's tokens and is read from the selected theme via
  `ThemeContext` — the same state the menu's theme picker sets — so
  switching themes recolours the logo on the next frame, no remount, no
  cycle restart. A `theme` prop overrides the context (for @ktheme/react
  consumers and tests). Joe's original values survive only as the
  last-resort fallback palette (the Ink Terminal pack) when no theme exists.
- **Role mapping** (full contract in `docs/linkpoint-logo-spec.md`):
  `pri←primary`, `priC←primaryContainer`, `sec←secondary`,
  `sec2←tertiary`, `outv←outline`, `surf←surface`, `ink←onSurface`,
  `ink2←onSurfaceVariant`, `bg←background` (React V tokens carry the same
  role names directly). The core gradient's hardcoded green rgba stops are
  now derived from `pri`/`sec` with alpha.
- **Variants:** `full` (mark + lockup, 512×580), `mark` (512×512, icons /
  avatars / splash), and a **static frame** mode (t = 0 — aligned, closed
  octahedron — drawn once, no loop) for icon/splash export. Back-compat
  props keep the old SVG call sites working (`animated`, `showTitle`); the
  login screen's ANIMATED/STATIC toggle drives the static mode.
- **Performance:** the rAF loop pauses when the tab is hidden or the
  canvas scrolls off-screen (visibilitychange + IntersectionObserver) and
  resumes the cycle where it froze; DPR-aware backing store retained.
- **Accessibility:** `prefers-reduced-motion` renders the static frame;
  canvas carries `role="img"` + label.
- **Types:** fully typed TypeScript (the supplied file was untyped JS in a
  .tsx). The drawing core is a pure exported function
  (`drawLinkpointLogoFrame`) between `LOGO CORE` markers in the file —
  verified headlessly against a mock canvas for all 27 mockup palettes ×
  both variants × 4 timestamps (216 frames, no errors), and specified for
  Compose in `docs/linkpoint-logo-spec.md`.

## 2. Themes — audit method

Every theme in the system was audited in every representation it ships in:

- **Ktheme JSON** — 162 theme files in 7 locations: Ktheme runtime
  resources (34), Ktheme core examples (24), Ktheme Swift resources (24),
  Ktheme `themes/examples` (26), Ktheme tokens `dist/json` (26),
  design-repo docs (24), design-repo community (4). (The last two Ktheme
  locations surfaced in a final sweep after the first pass and received
  the same fixes; `packages/tokens/dist` is generated output, synced here
  so the checked-in copies match the fixed sources.) Validated against
  both JSON schemas (`linkpoint-design/schemas/theme.schema.json` and
  `Ktheme/schemas/theme.schema.json`).
- **Ktheme TS presets** — 26 themes in `Ktheme/src/themes/presets.ts` +
  `data/shared-presets-data.ts` (spread bases resolved).
- **Design-mockup palettes** — 27 live `PALETTES` in
  `docs/react/src/theme/palettes.js` (the menu's actual selection set).
  The 7 `LEGACY_PALETTES` are documented in-file as deprecated/reference
  and were audited but deliberately **not** modified.

Checks per theme: complete token coverage (all 28 `colorScheme` roles /
all 18 V colour roles — no missing-role fallbacks), and WCAG contrast per
the design's own enforcement (the skill's `ensureMinContrast` rule +
`verify-preset-contrast.ts`'s pairs, extended to every `on*` pair):
text pairs ≥ 4.5:1, chrome pairs ≥ 3.0:1. Fixes preserve hue (HSL
lightness moves only, nearest passing value), except status tokens whose
hue was outside its semantic range (see §3 notes).

**Before:** 109 of the 111 JSON copies in the first-pass set, all 26 TS
presets, and 20 of 27 live mockup palettes had at least one failure or
missing role; the 52 copies found later carried the same pre-fix values.
**After:** 0 failures everywhere (details §4). Copies of the same theme
had drifted apart (e.g. LCARS `outline` differed between TS and JSON);
all copies now carry the same fixed `colorScheme` per theme id.

## 3. Character fixes (before the contrast pass)

- **LCARS** (all representations, incl. mockup `lcars`/`lcars_blue`):
  background `#120C1C` → **`#000000`** — the design skill's rule: pure-black
  canvas void, saturated colour confined to frame and pills. Contrast
  follow-up: `onPrimaryContainer`/`primaryContainer` 2.73 → 4.58.
- **Metro / windows-phone-metro** (JSON + TS): background `#001A33` →
  **`#000000`**, surface `#002448` → `#0F0F0F`, surfaceVariant → `#1F1F1F`
  (flat black field, no navy tint); single-accent discipline restored —
  secondary `#2D89EF` (a second blue accent) → muted steel `#9DB2C4`,
  tertiary → the accent's light tint `#4DC3F5`. Mockup `metro`,
  `metro_zune`, `metro_magenta` backgrounds → `#000000` likewise.
- **Four partial themes completed** — `cleverferret_gold`, `firestorm`,
  `linkpoint_default`, `sl_classic` shipped with 15 of 28 roles missing
  (every container, tertiary, surfaceVariant, outline, inverse role).
  Missing roles were derived from each theme's own palette (Material
  derivation: containers from their base colour, outline/surfaceVariant as
  surface↔onSurface mixes, inverse pair swapped) and then contrast-fixed.
  60 derived role values in total.
- **Status hues rebased** (mockup palettes): in 13 palettes `ok` was a
  dark red/brown/grey sitting at 1.1–1.5:1 on the background (e.g.
  burgundy, charcoal, deep, forest, royalb, royals, slatec, slateg) — a
  copy-paste artefact, not a design choice. `ok` was rebased to the
  green range (hue 150°, theme saturation/lightness kept) and then
  contrast-fixed; same treatment for out-of-range `err`/`warn` hues.
- **Systemic `onError` fix**: nearly every dark theme paired white
  `onError` with mid-tone `error #CF6679` at 3.6:1. `onError` is now a
  near-black tint of the error hue (≈4.8:1) — the Material dark-scheme
  pattern — leaving `error` itself untouched as a status colour.

## 4. Verification (all run 2026-11-25)

- JSON schema validation: **162/162 theme files pass** against the
  linkpoint-design schema **and** the Ktheme schema (0 errors).
- Contrast + coverage audit (this session's audit script, implementing
  the design's enforcement pairs): **162/162 JSON copies clean, 26/26 TS
  presets clean, 27/27 live mockup palettes clean.** The only remaining
  failures are the 6 deprecated `LEGACY_PALETTES` (left as-is on purpose).
- Logo core: 216 headless frames across all palettes/variants/timestamps
  - determinism/progression checks — pass.
- `ktheme-style-lint.py` on the new component: clean (the fallback palette
  table and the core's white-hot centre carry `ktheme-ignore` annotations
  as colour data / fixed highlight).
- Preview evidence: `docs/logo-previews/logo-themes-contact-sheet.png`
  (34 Ktheme themes) and `logo-palettes-contact-sheet.png` (27 mockup
  palettes) — static logo frame + role swatches + key ratios per theme,
  generated by the PIL port in the same folder.
- **Could not run:** the repos' jest/vitest suites and
  `verify-preset-contrast.ts` itself — this machine has Node 24 but no
  `npm`/`npx`, and neither project has `node_modules` installed, so the
  TS test tooling cannot execute. The audit above replicates
  `verify-preset-contrast.ts`'s six checks exactly (a subset of the pairs
  enforced) against the same preset data; the Ktheme `ci-runner --a11y`
  entry point was attempted and fails only at its `npx` invocation.
  TS edits were surgical (value replacements + role insertions inside
  existing literals) and the post-edit extraction/resolution of all 26
  presets succeeds, which bounds the syntax risk to near zero — but the
  jest suite should be run once wherever `npm` exists.
- `docs/layout-variations.json` embeds a sample theme (`migrated-theme`)
  as a layout fixture; it is not a shipped theme file and was excluded
  from the fix pass.

## 5. Per-theme change log

Changes are listed once per theme (canonical values; every copy of the
theme received the same values). "contrast" entries show the value move;
ratios quoted in §3. Derived-role completions are counted, with the full
role list in the working papers.

### Ktheme (JSON + TS)

| Theme                | Changes                                                                                                                                                                                                                                                                                                                        |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| art-deco             | onPrimaryContainer #FFF2C6 -> #FFFEF9; tertiary #0F0F11 -> #5E5E6A                                                                                                                                                                                                                                                             |
| art-nouveau          | onSecondary #F6FFF1 -> #0F2900; onTertiary #FFF8F3 -> #411B00; secondary #73945F -> #71915D; tertiary #C57C52 -> #C3764B                                                                                                                                                                                                       |
| aurora-glass-night   | onError #FFFFFF -> #1F1F1F                                                                                                                                                                                                                                                                                                     |
| burgundy-rose-gold   | onPrimaryContainer #D4969E -> #F4E5E7; onTertiaryContainer #FFE6ED -> #3F0012; secondary #895666 -> #8C5869                                                                                                                                                                                                                    |
| calm-clinical        | secondary #4C9F76 -> #4B9D75; tertiary #7D9AB2 -> #7292AC                                                                                                                                                                                                                                                                      |
| charcoal-champagne   | onPrimaryContainer #FFF5E6 -> #6A4000; onTertiaryContainer #FFF5E6 -> #4B2D00; onError #FFFFFF -> #1F1F1F; secondary #6A6A6A -> #6B6B6B                                                                                                                                                                                        |
| cleverferret_gold    | +15 derived roles (primaryContainer, onPrimaryContainer, secondaryContainer, onSecondaryContainer…); onErrorContainer #FEF2F2 -> #3D0505; error #B91C1C -> #E55555; onError #FFFFFF -> #1E1E1E                                                                                                                                 |
| deep-purple-platinum | onPrimaryContainer #F5F4F2 -> #4D473B; onTertiaryContainer #F0EBFF -> #2A00A9; onError #FFFFFF -> #1F1F1F; secondary #6D598F -> #6F5B92                                                                                                                                                                                        |
| emerald-silver       | onSecondary #FFFFFF -> #444444; onTertiary #FFFFFF -> #373737; onTertiaryContainer #E8F5E8 -> #F6FBF6; onError #FFFFFF -> #1F1F1F; error #CF6679 -> #D98494                                                                                                                                                                    |
| firestorm            | +15 derived roles (primaryContainer, onPrimaryContainer, secondaryContainer, onSecondaryContainer…); onErrorContainer #FEF2F2 -> #3D0505; error #B91C1C -> #E34343; onError #FFFFFF -> #131313                                                                                                                                 |
| forest-copper        | onPrimary #0D1F0D -> #0D1E0D; onPrimaryContainer #D4965A -> #F7EADF; onTertiaryContainer #E8F5E8 -> #040A04; onError #FFFFFF -> #1F1F1F; secondary #4D704D -> #4E724E                                                                                                                                                          |
| frutiger-aero        | onSecondary #07350D -> #062B0B; secondary #409F45 -> #3F9D44; tertiary #B9DBFF -> #1D8BFF; onTertiary #0D2C4F -> #0B2543                                                                                                                                                                                                       |
| ink-terminal-modern  | onTertiaryContainer #D9F2E6 -> #EDF9F3; onError #FFFFFF -> #1F1F1F                                                                                                                                                                                                                                                             |
| lcars                | background #120C1C -> #000000 (character); onPrimaryContainer #FFE6CC -> #3D1F00; onError #FFFFFF -> #1F1F1F; outline #745683 -> #795A89                                                                                                                                                                                       |
| lcars-tng            | onPrimaryContainer #FFE6CC -> #3D1F00                                                                                                                                                                                                                                                                                          |
| linkpoint-cobalt     | onTertiary #FFFFFF -> #1D1D1D; onError #FFFFFF -> #1B1B1B                                                                                                                                                                                                                                                                      |
| linkpoint-gold       | onError #FFFFFF -> #1B1B1B                                                                                                                                                                                                                                                                                                     |
| linkpoint_default    | +15 derived roles (primaryContainer, onPrimaryContainer, secondaryContainer, onSecondaryContainer…); onErrorContainer #FEF2F2 -> #3D0505; onSurfaceVariant #B0B0B0 -> #B4B4B4; error #B91C1C -> #E44E4E; tertiary #002FD4 -> #2354FF; primary #1976D2 -> #1A79D7; onPrimary #FFFFFF -> #070707; onError #FFFFFF -> #1A1A1A     |
| metro-cyan           | onPrimaryContainer #E8F7FF -> #000508; error #E81123 -> #F13B4A; onError #FFFFFF -> #181818                                                                                                                                                                                                                                    |
| midnight-amber       | onPrimaryContainer #FFD14D -> #473500; onTertiaryContainer #F5E6D3 -> #2D1E0A; onError #FFFFFF -> #1F1F1F; outline #5B6672 -> #5B6773                                                                                                                                                                                          |
| navy-gold            | onSecondary #FFFFFF -> #262626; onTertiary #FFFFFF -> #242424; onError #FFFFFF -> #1F1F1F                                                                                                                                                                                                                                      |
| neo-noir-neon        | onErrorContainer #FFD9D9 -> #FFDADA                                                                                                                                                                                                                                                                                            |
| obsidian-crimson     | onPrimaryContainer #E5395F -> #F7C2CD; onErrorContainer #FFD9D9 -> #FFDADA                                                                                                                                                                                                                                                     |
| paper-ink            | onTertiaryContainer #FAF9F6 -> #1C180F                                                                                                                                                                                                                                                                                         |
| rose-gold            | onTertiaryContainer #F5EAEA -> #0F0707                                                                                                                                                                                                                                                                                         |
| royal-bronze         | onPrimaryContainer #D99952 -> #FEFDFC; onTertiary #FFFFFF -> #171717; onError #FFFFFF -> #1F1F1F; secondary #6F5792 -> #705893; outline #745683 -> #775886                                                                                                                                                                     |
| royal-silver         | onPrimaryContainer #E0E0E0 -> #323232; onTertiaryContainer #F0EBFF -> #140052; onError #FFFFFF -> #1F1F1F; outline #6E6087 -> #6F6188                                                                                                                                                                                          |
| sl_classic           | +15 derived roles (primaryContainer, onPrimaryContainer, secondaryContainer, onSecondaryContainer…); onErrorContainer #FEF2F2 -> #3D0505; error #B91C1C -> #E75E5E; onError #FFFFFF -> #242424                                                                                                                                 |
| slate-cyan           | onPrimaryContainer #4DE2FF -> #003741; onTertiaryContainer #D9EDF5 -> #020608; onError #FFFFFF -> #1F1F1F                                                                                                                                                                                                                      |
| slate-gunmetal       | onPrimaryContainer #B0BDC9 -> #0C0E11; onTertiaryContainer #D9E3ED -> #121C25; onError #FFFFFF -> #1F1F1F; error #CF6679 -> #CF677A; secondary #606B77 -> #616D79; onSecondary #E6ECF2 -> #EAEFF4                                                                                                                              |
| solarpunk-civic      | primary #26A358 -> #26A258; secondary #3796D2 -> #3595D2; tertiary #F2C46C -> #BD8211; onTertiary #3A2A08 -> #322407                                                                                                                                                                                                           |
| stargate-atlantis    | onPrimaryContainer #FFF1D6 -> #FFF9ED; error #C46462 -> #C66866                                                                                                                                                                                                                                                                |
| stargate-sg1         | onPrimaryContainer #FFF1D6 -> #251800                                                                                                                                                                                                                                                                                          |
| windows-phone-metro  | background #001A33 -> #000000 (character); surface #002448 -> #0F0F0F (character); surfaceVariant #3D4854 -> #1F1F1F (character); secondary #2D89EF -> #9DB2C4 (character); tertiary #2D89EF -> #4DC3F5 (character); onPrimaryContainer #E8F7FF -> #000508; onTertiaryContainer #D9EDF5 -> #020608; onError #FFFFFF -> #1F1F1F |

### Design-mockup palettes (palettes.js)

| Palette       | Changes                                                                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| aero          | ok #0AA055 -> #087F43; onsec #173A52 -> #E2EFF7; pri #39B6F0 -> #1093D1; onpri #173A52 -> #0F2535                                                   |
| amber         | ok #FFBF00 -> #00FF80 (hue rebase)                                                                                                                  |
| aurora        | ok #8C7CFF -> #7CFFBE (hue rebase); warn #7CFFD8 -> #FFD87C (hue rebase)                                                                            |
| burgundy      | ok #329464 -> #359C69; warn #C99BA5 -> #E0C484 (hue rebase); onsec #FFE6ED -> #7C0023                                                               |
| calm          | warn #D6B059 -> #8D6C23; ok #4DAA7C -> #397E5C; info #7D9AB2 -> #55758F; onsec #1F394B -> #E2ECF3                                                   |
| charcoal      | ok #878787 -> #919191; err #CF6679 -> #D47586; onsec #F5F5F5 -> #3D3D3D                                                                             |
| crimson       | ok #DC143C -> #14DC78 (hue rebase); warn #DC143C -> #DCA014 (hue rebase); onsec #F5F5F5 -> #2D2D2D                                                  |
| deco          | ok #D4AF37 -> #37D486 (hue rebase)                                                                                                                  |
| deep          | ok #2F9160 -> #319764; warn #C8BFE0 -> #ECDBB3 (hue rebase); onsec #F0EBFF -> #2A00A9                                                               |
| emerald       | ok #50C878 -> #6CD18D; err #D98494 -> #E6AEB8; info #50C878 -> #6CD18D                                                                              |
| forest        | warn #8FA886 -> #D5B059 (hue rebase); ok #3F953F -> #439E43; err #CF6679 -> #D16D7F; onpri #0D1F0D -> #0D1E0D; onsec #E8F5E8 -> #224E22             |
| ink           | onsec #D7F5E6 -> #0B2E1D                                                                                                                            |
| lcars         | bg #120C1C -> #000000 (character); ok #F2A65A -> #5AF2A6 (hue rebase)                                                                               |
| lcars_blue    | bg #0C0814 -> #000000 (character); ok #5599FF -> #55FFAA (hue rebase); onpriC #F0E6FF -> #F2E9FF                                                    |
| metro         | bg #001A33 -> #000000 (character); ok #00AEEF -> #00EF78 (hue rebase); err #CF6679 -> #D16D7F                                                       |
| metro_magenta | ok #E0115F -> #11E079 (hue rebase); info #E51161 -> #EF2772; onsec #FFFFFF -> #282828                                                               |
| metro_zune    | bg #181818 -> #000000 (character); ok #D83B01 -> #01D86D (hue rebase); err #CF6679 -> #D16D7F                                                       |
| navy          | ok #D4AF37 -> #37D486 (hue rebase); err #CF6679 -> #D37283; info #4A90E2 -> #4C91E2                                                                 |
| noir          | warn #FF3D9E -> #FFC53D (hue rebase)                                                                                                                |
| nouveau       | warn #D1A746 -> #866821; ok #6B8F57 -> #577547; info #C57C52 -> #9F5C35; onsec #2C2218 -> #E2D6CA                                                   |
| rose          | ok #D4A5A5 -> #9FDABC (hue rebase); warn #C9A9A9 -> #E3CA8F (hue rebase)                                                                            |
| royalb        | ok #26905C -> #27945F; warn #9B7A5F -> #9E7C61; info #9B7A5F -> #9E7C61; onsec #F0E6FF -> #38008D                                                   |
| royals        | ok #399367 -> #3B996B; warn #A89BC9 -> #E0C484 (hue rebase); err #CF6679 -> #CF677A; onsec #F0EBFF -> #2C00B1                                       |
| slatec        | ok #399869 -> #3DA270; warn #6BA5B8 -> #D3AC50 (hue rebase); err #CF6679 -> #D37385; onsec #E8F0F5 -> #294B5F                                       |
| slateg        | ok #3A986A -> #3FA573; warn #9DAAB6 -> #DDBE76 (hue rebase); err #CF677A -> #D47788; onsec #E6ECF2 -> #324961                                       |
| solarpunk     | ok #4FEA9D -> #10834A; warn #F2C46C -> #98680D; info #F2C46C -> #98680D; onsec #1E3A27 -> #E3F0E7; pri #38B56A -> #32A05E; onpri #1E3A27 -> #162A1C |

Palettes with no row (paper) already passed every check unchanged.
The 7 LEGACY_PALETTES were not modified (deprecated reference set).

## 6. Ready to push (when Joe settles repo home)

- linkpoint-design repo: theme JSON fixes (docs/ + ktheme-pr/), palettes.js,
  the new logo component + Login wiring, logo spec, this record, previews.
- Ktheme repo: theme JSON fixes (runtime/core/swift resources,
  themes/examples, tokens dist), presets.ts + shared-presets-data.ts
  fixes.

## 7. Enhancement pass (2026-11-28, Joe's order)

Second pass over the canonical component (same file, same spec contract —
nine roles, 6 s cycle totalling exactly π, live theme recolour):

- Ambient aura + ground shadow breathing with the open/charge cycle;
  3-stop face gradients with a deterministic specular sweep and edge
  bloom; gradient base caps with an inset rotating diamond; counter-
  rotating dashed core halo rings; inner pri jewel in the core diamond;
  mote trails + twinkle; near-ring node dots; glowing lockup title with
  an accent bar that widens as the crystal opens.
- New frame options / props: `glow` (0 reproduces the flat original),
  `progress` (0..1 loading arc — the splash/loading-screen form Joe
  asked for on Nov 28), `parallax` + `interactive` (pointer depth shift,
  eased in the loop, disabled when static/reduced-motion).
- Standalone drop-in build (no ThemeContext dependency, `theme` prop +
  Joe's original palette fallback) and a live HTML preview with theme
  switcher / variant / progress / glow controls were generated from the
  same core for use outside the design repo.
- Verification: the extracted LOGO CORE was run headlessly against a
  mock canvas — 440 frames (4 palettes incl. a light theme × both
  variants × 11 timestamps × 5 option sets incl. progress/glow=0/
  parallax/plate), 0 failures, determinism check passes. The JS port
  generated from the same core (type-stripped) loads and runs, and is
  what the HTML preview embeds — one source, three surfaces.

## 8. All-theme logo pass (2026-11-28, Joe's order)

Every theme in the workspace was collected and mapped onto the logo's
nine roles (snapshot: docs/logo-previews/logo-themes.json): **33 Ktheme
JSON themes** (docs/, ktheme-pr community, Ktheme examples/community/
resources — deduped by id; the TS presets are parity duplicates of these
ids), **27 mockup palettes**, **7 legacy palettes** — 67 entries, zero
missing roles.

- **Rendering:** enhanced core mock-rendered for all 67 × both variants
  × 6 cycle times × plate+progress — 804 frames, 0 failures.
- **Visibility audit** (per-theme ratios in
  docs/logo-previews/theme-logo-report.json): every shipped theme passes
  title ≥ 3.0, subtitle ≥ 4.5, face/mote/ring visibility unaided.
- **Fixes landed in the logo, not the themes** (theme values were
  already WCAG-fixed on Nov 25): a bg separation halo under face strokes
  (gradients that pass near the ink colour), a bg outline on the core
  diamond, and a conditional title outline + progress-arc underlay that
  engages only when pri/bg < 3.5 / < 3.0 — in practice only the
  legacy/fixture sets (aero legacy, migrated-theme, legacy-v0,
  legacy-no-schema). Verified: the outline fires for exactly those and
  no others.
- **Contact sheets regenerated** with the enhanced static frame:
  logo-themes-contact-sheet.png (33) and logo-palettes-contact-sheet.png
  (34 incl. legacy), from the updated generate_contact_sheet.py, which
  now reads the snapshot instead of the old runtime-resources path.
- The standalone build + live preview were regenerated from the same
  core; the preview now carries all 67 themes as switcher chips.

## 9. LCARS frame (2026-11-28, Joe's call)

Joe: LCARS needs a frame around the logo like the Sweep console — right.
A bare mark on black is only half of LCARS; the framing IS the identity.
Landed as a frame option in the logo core (`frame: "lcars"` / component
`frame` prop), drawn at z −1 in theme roles only, following the Sweep
geometry contract at logo scale: left rail (x 10–40) of seven
role-coloured segments (heights 58/34/92/48/76/40/56, gap 4, colours
pri/sec2/sec/lightened priC), thick elbow arcs (lineWidth 15, r 22.5)
joining the rail to top and bottom bars (height 15, rounded ends), a
sec2 data segment on the top bar, pri segment on the bottom bar,
right-edge stub pills, and bg-coloured panel labels (LINKPOINT / 47-A /
SYS · OK). The frame encloses the mark area; the lockup text sits below
it in the full variant. All other themes stay frameless by design
(Metro's flat field, Paper's plate, etc. are their identities).
Verified: 528 core frames incl. framed option, framed renders for all
67 themes, and the regenerated contact sheets show the frame on the
lcars + lcars-tng tiles only. The preview's Frame:auto mode applies it
to LCARS themes automatically.

## 10. Elbow correction (2026-11-28, Joe's call)

Joe: "the circle cutout is not to LCARS standards" — correct. The first
frame drew the elbows as circular arc strokes (uniform-thickness round
cutout). The Sweep standard (Ktheme layouts.v1.json frame rule +
lcarsFrameGeometry) makes the elbow the band between a quarter ELLIPSE
(outer radii = inner+rail across, inner+bar down) and a quarter CIRCLE
(the inner radius), sharing one centre — rail-thick horizontally,
bar-thick vertically. Fixed in the canvas core (inner 14, rail 30,
bar 15 → outer radii (44, 29), centres (54, 39) / (54, 458)) and in the
PIL contact-sheet port; rail segment heights rebalanced to the new
elbow centres (54/30/84/44/70/36/69 from y 43). Re-verified: 528 core
frames, 804 theme frames, sheets regenerated — the LCARS tile now
shows the elongated elliptical sweep at both corners.

## 11. Frame z-order + labelling correction (2026-11-28, Joe's call)

Joe rechecked the LCARS tile: "your circle should be in background,
behind the bars." The aura (the circular glow) was painting OVER the
frame — its stepped edge visibly crossed the elbow corner. Fixed:
the frame now draws at z 0.5, above the aura/ground-shadow layer and
below the mark, in both the canvas core and the PIL port (whose aura
steps were also smoothed). The elbow cutout is now clean background
with the bars solid over the glow. Same pass, per Joe's LCARS
labelling rule from the TNG panels study: the frame's flavour labels
were replaced with correct ones — top bar title is now
"LINKPOINT · 4010" (4010 = LOGIN in the canonical screen-code table;
the logo heads the login screen), the "47-A" filler code and
"SYS · OK" are gone, and the bottom bar carries the real brand readout
"SECONDLIFE COMMUNICATOR".

## 12. LCARS frame correction pass (2026-11-28, theming-chat audit)

Seven audit findings against the frame, all applied; spec, core and
contact sheet now agree:

1. **Labelling** — every filled segment now carries a real screen
   label: rail = 3D VIEW / MAP / INVENTORY / RADAR / FRIENDS / CHAT /
   SETTINGS (rotated), top-bar segment LOGIN, bottom-bar segment CHAT,
   right-edge segments SEARCH / PROFILE. Only elbows and bar fields
   are unlabelled (pure frame).
2. **Code collision removed** — "LINKPOINT · 4010" implied the brand
   owns LOGIN's code; the lockup now carries no code (documented rule
   in the spec). "47-A" / "SYS · OK" flavour text gone everywhere,
   spec included.
3. **Spec drift fixed** — spec frame section rewritten to match code.
4. **Snapshot refreshed from canonical sources** — the collector now
   reads Ktheme runtime resources BEFORE community copies (the
   ktheme-pr community lcars-tng is still stale dark-violet #120C1C —
   flagged for the theming side; the runtime copy is the corrected
   pure-black canonical one). Set is now 71 entries; lcars-tng renders
   #FF9900 on #000000.
5. **Contact sheet mirrors the core** — PIL port rewritten to the same
   geometry/labels/flat colours; subtitle fallback matches too.
6. **Flatness** — stub pills opaque, priC segment flat (no derived
   shade) in both implementations; labels in the condensed face
   (Antonio; Noto Sans Condensed Bold in the PIL port).
7. **Corners** — rail/edge/bar segments square; rounding only on bar
   outer end caps.

New guard found by the refreshed snapshot: lcars-tng's corrected
onSurfaceVariant is #000000 on its #000000 background, so the logo
subtitle now falls back ink2 -> ink when ink2 fails on bg (14.35:1
effective). Flagged upstream as a likely theme-data error.

## 10. Snapshot refresh (2026-12-02, design check D90)

The D58/D80-queued snapshot re-run, done with the collector itself
(`logo-verify/collect-themes.mjs` — the Nov 28 tool, run from its own
folder; the snapshot is regenerated from canonical sources, never
hand-edited). The Nov 28 snapshot had gone stale across the K18 minting,
the K20 metro-zune canonicalisation, the D24–D60 token lifts and the D80
legacy-deco removal.

- **Census: 71 → 87 entries** — 44 Ktheme JSON themes (42 + 2 extra),
  37 mockup palettes, 6 legacy palettes; zero missing logo roles.
  Added: the 10 mockup palettes minted since Nov 28 (cobalt, gold,
  lcars_tng, metro_cyan, stargate_atlantis, stargate_sg1,
  material_design, material_design_dark, liquid_glass,
  liquid_glass_dark) + 7 Ktheme JSON themes (lcars-blue, liquid-glass,
  liquid-glass-dark, material-design, material-design-dark,
  metro-magenta, metro-zune). Removed: legacy:deco (D80 deleted the
  entry it mirrored). Changed: 29 entries, every value verified
  against vanilla mkPal + React PALETTES (mockup/legacy) or the cited
  source JSON (Ktheme) on all nine logo roles — including deco sec2
  #B8A17A → #63636F (D58), metro_zune pri #D83B01 → #F09609 (K20),
  and the metro palette renamed "Windows Phone Metro" to make room
  for metro_cyan.
- **Visibility check** (`check-themes.mjs`, 87 themes × both variants ×
  6 times = 1044 frames, 0 render failures): 10 NOTE-level issues, no
  hard failures. The Nov 28 lcars-tng subtitle note is CLOSED — the
  runtime ink2 is now #FFCC99 (sub 10.29). The 4 title-guard notes are
  unchanged (legacy:aero + the three legacy JSON fixtures — the exact
  four the in-core outline guard exists for). New: 6 "rings faint"
  notes (outv/bg < 1.5) — paper, emerald, rose from outv value changes
  since Nov 28, plus cobalt, gold, metro_cyan among the new palettes;
  whether outv gets a lift on those six is a token question for a
  later cycle, not a snapshot defect (the snapshot records reality).
- **Contact sheets regenerated** from the fresh snapshot
  (`generate_contact_sheet.py`); the repo's theme-logo-report.json was
  also stale (67 entries, pre-Nov-28) and is now the fresh 87-entry
  report.
