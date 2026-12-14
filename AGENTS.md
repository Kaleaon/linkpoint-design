# Agent & Contributor Guidelines

## Local Verification (CI Parity)

Before opening or updating a pull request, run the same checks that `.github/workflows/ci.yml` executes under Node 22 and Python 3.12:

### 1. Pre-commit Hooks

Ensure `pre-commit` and `check-jsonschema` are installed (`pip install pre-commit check-jsonschema`) and Node.js 22 is active, then run:

```bash
pre-commit run --all-files
```

This runs formatting (`prettier`, whitespace/EOF checks), YAML/JSON syntax checks, ESLint (JS, JSX, TS, and TSX with React, React Hooks, and TypeScript rules), JSON Schema validation (theme presets and v2 meta-schemas), and `ktheme-style-lint`.

### 2. React Unit Tests

Install dependencies in `docs/react` if needed (`cd docs/react && npm ci`), then run the Vitest suite:

```bash
cd docs/react && npm test
```
