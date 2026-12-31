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

This runs formatting (`prettier`, whitespace/EOF checks), YAML/JSON syntax checks, local ESLint 9 (JS, JSX, TS, TSX, and MJS with React, React Hooks, and TypeScript rules), JSON Schema validation (theme presets and v2 meta-schemas), `theme-parity-check`, and `ktheme-style-lint`.

### 2. React Unit Tests

Install dependencies in `docs/react` if needed (`cd docs/react && npm ci`), then run the Vitest suite:

```bash
cd docs/react && npm test
```

### 3. Upstream Todo Sync (`tools/sync_todos.py`)

Automated todo updates from `Kaleaon/React-Linkpoint` run via `.github/workflows/sync-react-linkpoint-todos.yml`, which opens or updates a pull request from `chore/sync-react-linkpoint-todos` into `main` using a repository-scoped GitHub App token (`TODO_SYNC_APP_CLIENT_ID` and `TODO_SYNC_APP_PRIVATE_KEY` with `contents: write` and `pull-requests: write` on `Kaleaon/linkpoint-design`) so `ci.yml`, `pr-validation.yml`, and `validation.yml` run automatically.

To verify todo sync changes locally before opening or updating a pull request:

```bash
python3 tools/sync_todos.py
pre-commit run --files docs/react-linkpoint-todo.md
python3 -m unittest discover -s tools -p 'test_*.py' -v
```
