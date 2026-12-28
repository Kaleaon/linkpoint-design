# linkpoint-design

Canonical design system and interactive reference app for **Linkpoint**, a
cross-platform Second Life/OpenSim viewer — 23 canonical routes (22 screens +
More hub) × 14+ layout packs × 45 colour packs × 6 form factors, plus 6 Second
Life system dialogs, 4 reusable overlay archetypes, and 22 mapped Android
overlays.

**Current Linkpoint release: [v2.0.0.11 (Android)](https://github.com/Kaleaon/Linkpoint-Android/releases/tag/v2.0.0.11)** · [All Android releases](https://github.com/Kaleaon/Linkpoint-Android/releases) · [linkpoint-design releases](https://github.com/Kaleaon/linkpoint-design/releases) (none yet — this repo is the design source, not an app)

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
