# Layout Design Invariant & Accessibility Validation Tooling

`tools/validate-layouts.mjs` (backed by `tools/layout-validator/`) audits all
registered layout variations in `docs/layout-variations.json`, their React and
legacy JS layout implementations (`docs/react/src/theme/layouts.js`,
`docs/*.js`), and paired Ktheme palette presets (`docs/*.json`).

## Usage

```bash
# Enforce all layout invariants and WCAG 2.2 checks (exits 1 on violations)
npm run validate:layouts

# Audit mode: emit full human-readable report and exit 0 (used in CI prior to theme remediation PRs)
npm run audit:layouts

# Emit machine-readable JSON report to stdout
npm run audit:layouts:json

# Filter to specific layout families and write JSON report to a file
node tools/validate-layouts.mjs --layout metro,lcars,pipboy,retro-os --json-out layout-audit-report.json

# Run unit and CLI integration tests
npm run test:layouts

# Run via the unified CI runner
node tools/ci-runner.mjs --layouts
```

### CLI Options

| Flag                   | Description                                                           |
| ---------------------- | --------------------------------------------------------------------- |
| `--json`               | Print machine-readable JSON report to stdout                          |
| `--json-out <path>`    | Write machine-readable JSON report to a file                          |
| `--layout <id[,id..]>` | Filter audit to specific layout ID(s) (repeatable or comma-separated) |
| `--report-only`        | Exit `0` even when violations are found                               |
| `--strict`             | Treat warnings as failures in addition to errors                      |
| `--no-color`           | Disable ANSI colors in human-readable output                          |
| `--quiet`              | Suppress human-readable stdout (useful with `--json-out`)             |
| `--root <dir>`         | Override repository root directory                                    |
| `--help`, `-h`         | Display usage help                                                    |

## Enforced Standards

### Cross-Layout Standards

1. **28-Role `colorScheme` Coverage**: Every paired Ktheme palette JSON and the
   root `docs/layout-variations.json` scheme must define all 28 required M3 /
   Ktheme roles using valid 6-digit `#RRGGBB` hex colors.
2. **Structure-vs-Palette Decoupling**: Layout definitions in
   `docs/layout-variations.json`, `docs/react/src/theme/layouts.js`, and legacy
   `docs/*.js` must not embed hardcoded color literals, and must stay in
   structural parity (`navModel`, `cardLook`, `headLook`, `segLook`, `font`,
   `displayFont`).
3. **WCAG 2.2 Contrast Ratios**:
   - Text / foreground pairs: `>= 4.5:1` (`onBackground/background`,
     `onSurface/surface`, `onSurfaceVariant/surface`,
     `onSurfaceVariant/surfaceVariant`, `onPrimary/primary`,
     `onPrimaryContainer/primaryContainer`, `onSecondary/secondary`,
     `onSecondaryContainer/secondaryContainer`, `onTertiary/tertiary`,
     `onTertiaryContainer/tertiaryContainer`, `onError/error`,
     `onErrorContainer/errorContainer`, `inverseOnSurface/inverseSurface`).
   - UI chrome / non-text indicators: `>= 3.0:1` (`outline/surface`,
     `primary/surface`, `error/surface`).
4. **Status Hue Hygiene**: Semantic status colors (`error` vs `primary`, and
   `ok` / `warn` / `err` triads in `palettes.js`) must remain visually distinct
   in hue/luminance and meet `>= 3.0:1` visibility against surfaces.
5. **Accessibility Invariants**:
   - `prefers-reduced-motion` suppression in `docs/react/src/index.css` and
     `usePrefersReducedMotion.js`.
   - Visible keyboard `:focus-visible` indicators (`>= 2px solid`) and runtime
     `>= 3.0:1` focus ring contrast guard in `computeTheme.js`.
   - Minimum interactive target-size discipline (`>= 24px` desktop, `>= 44px`
     touch targets).

### Layout-Family Structural Invariants

- **Metro** (`metro`, `metro-cyan`, `metro-zune`, `windows-phone-metro`):
  `#000000` void, flat surfaces (no drop shadows/blur), `0px` corners,
  single-accent discipline, lowercase pivot headers.
- **LCARS** (`lcars`, `lcars-tng`, `sweep`): `#000000` void, elliptical elbow
  geometry (`SWEEP`, `lcars-elbow`, `ConsoleFrame.jsx`), flat opaque bars,
  `999px` pill rounding on outer end caps only (`0 999px 999px 0`), condensed
  uppercase `Antonio` display typography.
- **Pip-Boy** (`pipboy`, `pipboy-amber`): bezel/CRT separation, `2px` corners,
  monospaced typography, and `>= 4.5:1` contrast preservation after compositing
  CRT scanlines (`rgba(0,0,0,0.16)`).
- **Retro OS / Win98** (`retro-os`): directional 3D bevels with `0px` sharp
  corners, classic navy title bars (`#000080` / `#FFFFFF`), modernized hit
  targets, visible keyboard focus rings, and `>= 4.5:1` secondary/disabled-adjacent
  label contrast.
- **Remaining 10 Archetypes**: `frutiger_aero`, `art_deco`, `terminal`,
  `modern_glass`, `material3`, `cyberpunk`, `press`, `swiss`, `brutalist`, and
  `skeuomorph`.

## JSON Output Schema (v1)

```json
{
  "schemaVersion": 1,
  "timestamp": "2026-12-11T00:00:00.000Z",
  "repoRoot": "/path/to/linkpoint-design",
  "summary": {
    "totalTargets": 14,
    "passedTargets": 6,
    "failedTargets": 8,
    "totalChecks": 605,
    "passedChecks": 579,
    "failedChecks": 26,
    "errorCount": 26,
    "warningCount": 0,
    "pass": false
  },
  "global": {
    "status": "PASS|FAIL",
    "summary": {},
    "checks": [],
    "violations": []
  },
  "layouts": [
    {
      "id": "metro",
      "name": "Metro",
      "family": "metro",
      "status": "PASS|FAIL",
      "pairedThemes": ["metro-cyan", "metro-zune", "windows-phone-metro"],
      "summary": {},
      "checks": [],
      "violations": []
    }
  ]
}
```
