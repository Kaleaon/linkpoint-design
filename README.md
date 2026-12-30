# linkpoint-design

Design mockup for **Linkpoint**, a mobile Second Life/OpenSim viewer —
22 screens × 14 layout packs × 45 colour packs (630 combinations) × 5 device sizes, plus the
Second Life system dialogs (permissions, teleport lures, pay, etc.).

**Current Linkpoint release: [v2.0.0.11 (Android)](https://github.com/Kaleaon/Linkpoint-Android/releases/tag/v2.0.0.11)** · [All Android releases](https://github.com/Kaleaon/Linkpoint-Android/releases) · [linkpoint-design releases](https://github.com/Kaleaon/linkpoint-design/releases) (none yet — this repo is the design source, not an app)

- **[`docs/index.html`](docs/index.html)** — the mockup: one HTML file,
  open it directly or serve `docs/` and browse to it. See
  [`docs/ROADMAP.md`](docs/ROADMAP.md) for what it covers and its history.
- **[`docs/react/`](docs/react/)** — a hand-authored, buildable React 18 +
  Vite port of the same prototype as ordinary JSX (`npm install && npm run
dev`), for engineers who'd rather not touch the mockup's template DSL
  directly.
- **[`docs/mockup-to-react.yaml`](docs/mockup-to-react.yaml)** — the
  translation spec between the two: file-by-file mapping, the binding
  syntax each side uses, and the DSL's binding-evaluation rules (a
  recurring source of silent dead-click bugs if you don't know them).
- **[`tools/sync_todos.py`](tools/README.md)** — pulls the changes that
  landed in [`Kaleaon/React-Linkpoint`](https://github.com/Kaleaon/react-linkpoint)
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

Run the React production bundle build and dialog keyboard accessibility checks locally:

```bash
npm run build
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
