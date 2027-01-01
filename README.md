# linkpoint-design

Canonical design system and interactive reference app for **Linkpoint**, a
cross-platform Second Life/OpenSim viewer — 23 canonical routes (22 screens +
More hub) × 14+ layout packs × 45 colour packs × 6 form factors, plus 6 Second
Life system dialogs, 4 reusable overlay archetypes, and 22 mapped Android
overlays.

**Current Linkpoint release: [v2.0.0.11 (Android)](https://github.com/Kaleaon/Linkpoint-Android/releases/tag/v2.0.0.11)** · [All Android releases](https://github.com/Kaleaon/Linkpoint-Android/releases) · [linkpoint-design releases](https://github.com/Kaleaon/linkpoint-design/releases) (versioned contract bundles via `release-design-bundles.yml`)

- **[`docs/react/src/`](docs/react/src/)** — the **single canonical UI design
  source** (React 18 + Vite). All screens, overlay archetypes, components,
  tokens, and interactions live here (`cd docs/react && npm run dev`).
- **[`docs/index.html`](docs/index.html)** — the hosted GitHub Pages entry that
  serves the Vite-built React reference app (`docs/app/assets/`) with optional
  hosted preview chrome (form-factor switcher, layout pack picker, colour pack
  picker, system dialog triggers, and overlay archetype launchers).
- **[`docs/mockup-to-react.yaml`](docs/mockup-to-react.yaml)** — canonical
  module map, production boundary spec (keeping preview chrome separate from
  `App.jsx`), and contributor workflow.
- **[`docs/screen-catalog.json`](docs/screen-catalog.json)** — machine-validated
  catalog of all 23 canonical routes, 14 unmodeled Android screens, 4 overlay
  archetypes, and 22 Android overlays.
- **[`tools/sync_todos.py`](tools/README.md)** — pulls the changes that landed
  in [`Kaleaon/React-Linkpoint`](https://github.com/Kaleaon/react-linkpoint)
  (the real app) and schedules them as a checklist in
  [`docs/react-linkpoint-todo.md`](docs/react-linkpoint-todo.md), filed under
  the part of this repo each one implicates. Runs daily in CI; tick a box to
  mark an item done.

## CI/CD & Itemized Verification Tasks

The repository utilizes automated sync workflows (`.github/workflows/sync-react-linkpoint-todos.yml`):

1. **Task 1 - Synchronize React-Linkpoint TODO Checklist**:
   Runs daily at 06:00 UTC and on `repository_dispatch` to sync upstream changes into `docs/react-linkpoint-todo.md`.
   Run locally via:
   ```bash
   python3 tools/sync_todos.py
   ```

### Local Build & Validation Commands

Run the React production bundle build (which also refreshes the hosted GitHub
Pages assets in `docs/app/assets/`), catalog parity checks, and dialog keyboard
accessibility checks locally:

```bash
npm run build
npm run check:catalog
npm run test:catalog
npm run test:dialog
```

## Two-Way Android Design Token Sync

Canonical Android design artifacts (`canonical-tokens.json`, `skin-contracts.v1.json`, and `icon-registry.v1.json`) are synchronized with [`Kaleaon/Linkpoint-Android`](https://github.com/Kaleaon/Linkpoint-Android) via `scripts/sync-android.mjs` and `docs/shared/android-overrides.json`:

- **Promote** reviewed Android changes back into `linkpoint-design` (captures minimal diffs into `docs/shared/android-overrides.json`, updates `docs/skin-contracts.v1.json`, and merges `docs/icon-registry.v1.json` while retaining Design-only icons):
  ```bash
  node scripts/sync-android.mjs promote /path/to/Linkpoint-Android
  ```
- **Pull** fresh canonical exports (with `docs/shared/android-overrides.json` layered on top) plus updated contracts and icons into `Linkpoint-Android`:
  ```bash
  node scripts/sync-android.mjs pull /path/to/Linkpoint-Android
  ```
- **Check** schema validity and deterministic `sha256:` content-hash parity between both repositories without modifying files:
  ```bash
  node scripts/sync-android.mjs check /path/to/Linkpoint-Android
  ```

## Cutting Versioned Design Releases

Downstream mobile repositories (`Kaleaon/Linkpoint-Android` and `Kaleaon/Linkpoint-Apple`) sync from published semantic GitHub Releases (`v*.*.*`) produced by [`.github/workflows/release-design-bundles.yml`](.github/workflows/release-design-bundles.yml), which attaches all seven deterministic JSON bundles plus a SHA-256 `manifest.json`:

- **Automated daily cutting**: Runs at `06:45 UTC` daily on `main`. If no release exists yet, it publishes `v1.0.0`; otherwise, if bundle-relevant files (`docs/`, `schemas/`, `scripts/export-android-tokens.mjs`, `scripts/android-overrides.mjs`, `scripts/build-release-bundle.mjs`, `tools/contracts-validator.mjs`) changed since the latest release tag, it cuts the next patch release (`vMAJOR.MINOR.(PATCH+1)`) and dispatches downstream repositories.
- **Manual release via `workflow_dispatch`**: Trigger `Release Design Bundles` from the Actions tab with `dry_run=false` (leave `release_tag` blank to auto-compute the next tag, or provide an explicit `vMAJOR.MINOR.PATCH` tag).
- **Manual release via Git tag**: Push a semantic tag (for example, `git tag v1.0.0 && git push origin v1.0.0`) to build, verify, publish, and dispatch immediately.
- **Local dry-run verification**:
  ```bash
  node scripts/build-release-bundle.mjs --tag v1.0.0 --out dist/release --verify
  npm run test:release-bundle
  ```
