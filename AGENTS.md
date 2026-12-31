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

### 3. Node Tooling Tests

Run the standalone Node.js tooling test suites executed by CI:

```bash
npm run test:layouts
npm run test:schema-validator
```
