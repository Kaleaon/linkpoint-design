# `tools/` — upstream todo sync

`sync_todos.py` pulls the changes that landed in
[`Kaleaon/React-Linkpoint`](https://github.com/Kaleaon/react-linkpoint) — the
real React app this repo designs for — and schedules them as a checklist in
[`docs/react-linkpoint-todo.md`](../docs/react-linkpoint-todo.md), filed under
the part of _this_ repo each one implicates.

It exists because the two repos drift in both directions. Upstream already has
`scripts/sync-design.ts`, which copies `docs/react/` **into** React-Linkpoint.
Nothing ran the other way, so upstream work reached this repo only when someone
remembered to go looking. This is that other direction — deliberately as a
backlog rather than as code, because upstream changes can't be mechanically
copied back: a new viewer feature might need a screen in `docs/index.html`, a
token in a colour pack, a note in `docs/ROADMAP.md`, or nothing at all. That
call is a human one; the tool's job is to make sure it gets made.

## Use it

```bash
python3 tools/sync_todos.py                          # fetch upstream, update todo & state
python3 tools/sync_todos.py --dry-run                # report only, write nothing
python3 tools/sync_todos.py --no-fetch               # re-file from cached mirror or stored state
python3 tools/sync_todos.py --no-fetch --prune-out-of-scope --dry-run  # preview legacy pruning
python3 tools/sync_todos.py --since 16be9ad          # re-scan from a ref you choose
```

Python 3.8+ and `git`. No dependencies, no `package.json`, no GitHub token —
upstream is read over anonymous git, so it behaves the same on a laptop as in
CI. The mirror is cached in `.cache/react-linkpoint.git` (gitignored).

Other flags: `--repo` / `--branch` to point at a different upstream,
`--output` for a different todo file, `--state` for a different JSON state file,
`--prune-out-of-scope` to archive legacy non-design open items and reclassify
surviving items, `--limit` for the first-run window, `--config`, `--quiet`.

## How the list behaves

`docs/react-linkpoint-todo.md` is the human-readable checklist, while canonical
machine state lives in [`tools/sync-state.json`](sync-state.json) (migrated
automatically if an older markdown file still carries an embedded
`<!-- sync-state -->` block).

Items can be closed in two ways:

- **Commit trailers (preferred):** Include `Upstream-SHA: <sha>` or
  `Closes-Upstream: <sha>` (short or full SHA) in your `linkpoint-design` commit
  message. The next sync scans local `git log` history and automatically moves
  the matching item into `Completed`.
- **Manual checkboxes:** Tick a box (`- [x]`) in an editor or on GitHub and the
  next run preserves the tick and moves the item into `Completed`.

A run only writes when the _list_ or state moves. The timestamp and the upstream
cursor are excluded from that comparison, so a quiet week leaves both files
untouched instead of producing timestamp-only churn.

Each commit becomes one item. Any commit touching `packages/design-system/**`
routes directly to the top **Design system** section; other commits are filed
under the area holding most of their changed files, with every other area they
touch noted on the item.

## Configuring it

[`sync-config.json`](sync-config.json) holds the upstream coordinates and the
triage rules. The parts worth knowing:

- **`include_paths`** — strict design/UI path allowlist (`packages/design-system/**`,
  `src/screens/**`, `src/views/**`, `src/components/**`, `src/ui/**`,
  `src/theme/**`, `src/index.css`, `**/*.css`, `public/manifest.webmanifest`).
  Any upstream commit whose non-ignored files touch zero paths matching
  `include_paths` is skipped.
- **`areas`** — ordered path-glob rules mapping upstream paths to an area and
  the files here that mirror it. First match wins, so keep them
  most-specific-first. `**` spans directories, `*` does not. Areas marked
  `"priority": true` (such as `design_system`) take primary ownership whenever
  any changed file matches them.
- **`skip_subjects`** — **the echo-loop guard.** Upstream's own sync commits
  this repo's `docs/react/` back into its `src/` (e.g. `205b1a1`, _"import
  design & layout work from linkpoint-design"_). Those are our own work coming
  home; scheduling them as work for us would loop forever. If upstream ever
  reworks its sync commit messages, update these patterns to match.
- **`skip_paths`** — lockfiles, snapshots and the vendored `src/design/` copy.
  A commit touching nothing else is dropped entirely.
- **`skip_authors`**, **`first_run_max_commits`**, **`include_merges`**.

Commits with an identical subject _and_ an identical file set are treated as
one piece of work (upstream sometimes lands a branch commit and its squashed
re-apply). The match is deliberately strict — upstream also has genuinely
different commits sharing a subject, and those are both real work.

## On a schedule

[`.github/workflows/sync-react-linkpoint-todos.yml`](../.github/workflows/sync-react-linkpoint-todos.yml)
runs daily at 06:00 UTC — after upstream's own 00:00 sync in the opposite
direction, so a day's round trip settles first — with a 15-minute job timeout
and a non-cancelling concurrency group (`sync-react-linkpoint-todos`). It also
takes `workflow_dispatch` (with an optional validated `since` ref input) and a
`repository_dispatch` of type `react-linkpoint-updated`, so upstream can poke
this repo on push instead of waiting for the next tick:

```bash
curl -X POST -H "Authorization: Bearer $TOKEN" \
     -H "Accept: application/vnd.github+json" \
     https://api.github.com/repos/Kaleaon/linkpoint-design/dispatches \
     -d '{"event_type":"react-linkpoint-updated"}'
```

The script writes `new_items`, `open_items`, and `changed` to `$GITHUB_OUTPUT`.
When `steps.sync.outputs.changed == 'true'`, the workflow does **not** push
directly to `main`:

1. It mints a short-lived, repository-scoped installation token via
   SHA-pinned `actions/create-github-app-token` (keeping `GITHUB_TOKEN` at
   `contents: read`).
2. It opens or updates a pull request targeting `main` from the rolling branch
   `chore/sync-react-linkpoint-todos` via SHA-pinned
   `peter-evans/create-pull-request` (staging `docs/react-linkpoint-todo.md`
   and `tools/sync-state.json`). Because the PR is opened with a GitHub App
   token rather than `GITHUB_TOKEN`, `ci.yml`, `pr-validation.yml`, and
   `validation.yml` (including all `pre-commit` hooks) trigger automatically.
3. It attempts to enable GitHub native auto-merge (`gh pr merge --auto --squash`)
   so verified todo updates can merge automatically once required checks pass
   (logging a notice without failing if repository auto-merge is disabled).

### Required GitHub App secrets & permissions

Create a dedicated GitHub App installed **only** on `Kaleaon/linkpoint-design`
with the following repository permissions:

- **Contents:** Read and write (`contents: write`)
- **Pull requests:** Read and write (`pull-requests: write`)

Store its credentials as repository secrets:

- `TODO_SYNC_APP_CLIENT_ID` — the GitHub App Client ID
- `TODO_SYNC_APP_PRIVATE_KEY` — the PEM private key generated for the GitHub App

### Local verification

When testing todo sync changes locally, run both the sync script and the
repository's `pre-commit` hooks on the generated files:

```bash
python3 tools/sync_todos.py
pre-commit run --files docs/react-linkpoint-todo.md tools/sync-state.json
```

## Layout Design Invariant & Accessibility Validator

`tools/validate-layouts.mjs` (backed by `tools/layout-validator/`) audits all
registered layout variations (`docs/layout-variations.json`), React/legacy
layout definitions, and paired Ktheme palette JSONs for 28-role `colorScheme`
coverage, structure-vs-palette decoupling, WCAG 2.2 contrast ratios, status hue
hygiene, accessibility invariants, and layout-family structural invariants.

See [`docs/LAYOUT_VALIDATION.md`](../docs/LAYOUT_VALIDATION.md) for full CLI
flags, invariant rules, and JSON report schema.
