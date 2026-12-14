# Linkpoint theme contributions

Four themes generated from the canonical Linkpoint 2.0 theme presets in `docs/*.json` via `scripts/sync-community-themes.mjs` (configured by `scripts/theme-sync-config.json`). Each file is a stand-alone Ktheme JSON conforming to the `Theme` schema and ready to drop into `themes/community/` (or promote to `themes/examples/`).

Do not edit files under `ktheme-pr/themes/community/` by hand. Edit the canonical preset in `docs/*.json` (or `docs/layout-variations.json` for layout rules) and regenerate exports with the sync command below.

| File                     | Theme ID            | Vibe                                                                             |
| ------------------------ | ------------------- | -------------------------------------------------------------------------------- |
| `stargate-sg1.json`      | `stargate-sg1`      | Iris-bronze + event-horizon teal · gate-room console                             |
| `stargate-atlantis.json` | `stargate-atlantis` | Atlantean blue glass + bronze · rounded chrome · Cinzel display type             |
| `lcars-tng.json`         | `lcars-tng`         | Warm TNG amber + lilac · `SWEEP` / `cap` (`PILLED`) geometry · uppercase Antonio |
| `metro-cyan.json`        | `metro-cyan`        | Black field + vivid cyan tiles · Segoe Light · lowercase chrome                  |

## Sync & parity check

Regenerate the community exports from `docs/*.json` and verify parity before opening an upstream PR:

```bash
npm run sync:themes
npm run check:parity
# or via the unified CI runner:
node tools/ci-runner.mjs --parity
```

## How to PR

First confirm the parity check passes (`npm run check:parity`), then copy the generated files into `Kaleaon/Ktheme`:

```bash
npm run check:parity
git clone https://github.com/Kaleaon/Ktheme.git
cd Ktheme
mkdir -p themes/community
cp /path/to/this/folder/themes/community/*.json themes/community/
git checkout -b add-linkpoint-themes
git add themes/community/*.json
git commit -m "Add Linkpoint contribution: SG-1, Atlantis, LCARS-TNG, Metro Cyan"
git push origin add-linkpoint-themes
# open PR on github.com/Kaleaon/Ktheme
```

## Validation

Each file matches the schema used by `themes/examples/*.json` (notably `lcars.json`, `windows-phone-metro.json`, `aurora-glass-night.json`):

- `metadata` block with `id`, `name`, `description`, `author`, `version`, `tags`, timestamps (sourced from `docs/*.json`)
- Full Material Design 3 `colorScheme` (primary/secondary/tertiary + containers + on-\* + surface variants + outline + inverse)
- `effects` (sourced directly from `docs/*.json`)
- Optional `typography` (explicitly declared in `scripts/theme-sync-config.json`) and `adaptation` blocks for desktop chrome

Run `engine.validateTheme(theme)` after import; the contrast guardrails should pass without warnings.

## Notes per theme

- **Stargate SG-1** — iris-bronze (`#FFC15A`) and event-horizon teal (`#4FE0FF`) on a deep console background (`#04141C`), with Inter typography metadata.
- **Stargate Atlantis** — Atlantean blue glass (`#0B1B2E`) and bronze (`#C7A56A`) with rounded desktop chrome and a `displayFontFamily` override for Cinzel.
- **LCARS-TNG** — palette variant of the existing `lcars` preset; warmer amber and lilac shifted toward TNG-era panels. Uses canonical LCARS `SWEEP` navigation and `cap` panel rules (`PILLED` end-cap geometry) from `docs/layout-variations.json`.
- **Metro Cyan** — sibling to `windows-phone-metro` with a vivid cyan accent (`#00AEEF`), pure-black field (`#000000`), flat zero-shadow surfaces, and lowercase chrome.
