# Agent & Contributor Guidelines

## Local Verification (CI Parity)

Before opening or updating a pull request, run the same checks that `.github/workflows/ci.yml` executes under Node 22 and Python 3.12:

### 1. Lint & Pre-commit Hooks

Install root Node.js dependencies (`npm ci`) under Node.js 22 so ESLint 9 is available locally. You can run ESLint directly without Python `pre-commit`:

```bash
npm ci
npm run lint
```

To run the full CI pre-commit suite, ensure `pre-commit` and `check-jsonschema` are installed (`pip install pre-commit check-jsonschema`) and run:

```bash
pre-commit run --all-files
```

This runs formatting (`prettier`, whitespace/EOF checks), YAML/JSON syntax checks, local ESLint 9 (JS, JSX, TS, TSX, and MJS with React, React Hooks, and TypeScript rules), JSON Schema validation (theme presets, layout variations, and v2 meta-schemas), `theme-parity-check`, `layout-parity-check`, `screen-catalog-parity-check`, `ci-guardrails-check`, and `ktheme-style-lint`.

### 2. React Unit Tests & Build

Both local runs and CI resolve `@ktheme/react` and `@ktheme/tokens` from the vendored tarballs locked in `docs/react/package-lock.json` (`vendor/ktheme-react-*.tgz` and `vendor/ktheme-tokens-*.tgz`) by default—no sibling `../Ktheme` checkout is required or automatically used.

Install dependencies in `docs/react` if needed (`cd docs/react && npm ci`), then run the Vitest suite and production build:

```bash
cd docs/react && npm test
npm run build
```

#### Opt-in Local Ktheme Override

When co-developing uncommitted changes in a sibling `Ktheme` checkout, opt in explicitly via an environment variable so Vite/Vitest alias `@ktheme/react` (and its `/studio` and `/support` subpaths) to your local checkout:

```bash
# Point to either the Ktheme repository root or its packages/react directory
KTHEME_LOCAL_PATH=/path/to/Ktheme npm test

# Or use the default sibling checkout at ../Ktheme (relative to the repo root)
USE_LOCAL_KTHEME=1 npm test
```

If an override variable is set and the target directory does not contain a valid `@ktheme/react` checkout, Vite fails immediately with a descriptive error.

### 3. Parity, Catalog, Tokens & Layout Validation

Run the parity checks, screen catalog checks, Android & Wear companion token tests/validation, Android contract sync tests, Python tooling tests, contract tests, schema validator tests, and layout validation suite:

```bash
npm run check:guardrails
npm run test:guardrails
npm run test:parity
npm run check:catalog
npm run test:catalog
npm run test:android-tokens
npm run test:android-contracts
npm run test:python
npm run validate:wear-tokens
npm run test:wear-tokens
npm run test:contracts
check-jsonschema --check-metaschema schemas/android-canonical-tokens.schema.v6.json
node scripts/export-android-tokens.mjs --out /tmp/canonical-tokens.json --validate
check-jsonschema --schemafile schemas/android-canonical-tokens.schema.v6.json /tmp/canonical-tokens.json
npm run test:layouts
npm run test:schema-validator
node tools/validate-layouts.mjs --no-color --json-out layout-audit-report.json
```

### 4. Upstream Todo Sync (`tools/sync_todos.py`)

Automated todo updates from `Kaleaon/React-Linkpoint` run via `.github/workflows/sync-react-linkpoint-todos.yml`, which opens or updates a pull request from `chore/sync-react-linkpoint-todos` into `main` using a repository-scoped GitHub App token (`TODO_SYNC_APP_CLIENT_ID` and `TODO_SYNC_APP_PRIVATE_KEY` with `contents: write` and `pull-requests: write` on `Kaleaon/linkpoint-design`) so `ci.yml`, `pr-validation.yml`, and `validation.yml` run automatically.

To verify todo sync changes locally before opening or updating a pull request:

```bash
python3 tools/sync_todos.py
pre-commit run --files docs/react-linkpoint-todo.md
python3 -m unittest discover -s tools -p 'test_*.py' -v
```

### 5. Upstream Android Contract Sync (`scripts/sync-android-contracts.mjs`)

Automated upstream contract updates from `Kaleaon/Linkpoint-Android` run via `.github/workflows/sync-android-contracts.yml`, which opens or updates a review pull request from `chore/sync-android-contracts` into `main` using the repository-scoped GitHub App secrets (`TODO_SYNC_APP_CLIENT_ID` and `TODO_SYNC_APP_PRIVATE_KEY` with `contents: write` and `pull-requests: write` on `Kaleaon/linkpoint-design`) so `ci.yml`, `pr-validation.yml`, and `validation.yml` run automatically. Auto-merge is intentionally disabled so maintainers review every contract sync pull request.

To verify Android contract sync changes locally against a sibling `../Linkpoint-Android` checkout before opening or updating a pull request:

```bash
node scripts/sync-android-contracts.mjs --android-repo ../Linkpoint-Android --check
npm run validate:contracts
npm run check:catalog
npm run validate:android-tokens
node --test scripts/sync-android-contracts-workflow.test.mjs
```

### 6. Versioned Design Release Bundles (`scripts/build-release-bundle.mjs` & `scripts/resolve-next-release-tag.mjs`)

Downstream mobile repositories (`Kaleaon/Linkpoint-Android` and `Kaleaon/Linkpoint-Apple`) treat published `v*.*.*` GitHub Releases from `Kaleaon/linkpoint-design` as the contract boundary for both drift detection and automated token sync. Releases are published by `.github/workflows/release-design-bundles.yml` on tag pushes, manual `workflow_dispatch` (`dry_run=false`), and a daily 06:30 UTC schedule (cutting `v1.0.0` initially and bumping patch versions whenever bundle-affecting files change on `main`). Before modifying release scripts or workflows, run:

```bash
npm run test:release-bundle
npm run check:guardrails
node scripts/build-release-bundle.mjs --tag v1.0.0 --out /tmp/linkpoint-design-release --verify
```
