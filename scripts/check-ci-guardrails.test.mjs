import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { checkCiGuardrails } from "./check-ci-guardrails.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "..");

function createTempRepoCopy() {
  const tmpRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "linkpoint-ci-guardrails-")
  );
  const filesToCopy = [".pre-commit-config.yaml", "tools/ci-runner.mjs"];
  const workflowsDir = path.join(REPO_ROOT, ".github/workflows");
  for (const wf of fs.readdirSync(workflowsDir)) {
    if (wf.endsWith(".yml") || wf.endsWith(".yaml")) {
      filesToCopy.push(`.github/workflows/${wf}`);
    }
  }
  for (const rel of filesToCopy) {
    const src = path.join(REPO_ROOT, rel);
    const dst = path.join(tmpRoot, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  return tmpRoot;
}

describe("check-ci-guardrails", () => {
  it("passes on the live repository", () => {
    const result = checkCiGuardrails({ rootDir: REPO_ROOT });
    assert.equal(
      result.ok,
      true,
      `Expected live repo to pass guardrails, got:\n${result.errors.join("\n")}`
    );
    assert.ok(result.summary.contractJsonsChecked >= 14);
    assert.ok(result.summary.workflowFilesChecked >= 8);
    assert.ok(result.summary.checkJsonschemaPins.length >= 3);
  });

  it("fails when a NON_PALETTE_CONTRACT_JSONS entry is not excluded from theme.schema.json", () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const preCommitPath = path.join(tmpRoot, ".pre-commit-config.yaml");
      const content = fs.readFileSync(preCommitPath, "utf8");
      fs.writeFileSync(
        preCommitPath,
        content.replace("layout-variations\\.json|", ""),
        "utf8"
      );

      const result = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/layout-variations.json") &&
            e.includes("not excluded from check-jsonschema (theme presets)")
        ),
        `Expected missing theme exclusion error, got:\n${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a NON_PALETTE_CONTRACT_JSONS entry has no dedicated validation hook", () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const ciRunnerPath = path.join(tmpRoot, "tools/ci-runner.mjs");
      const ciRunner = fs.readFileSync(ciRunnerPath, "utf8");
      fs.writeFileSync(
        ciRunnerPath,
        ciRunner.replace(
          '"wear-companion-tokens.v1.json",',
          '"wear-companion-tokens.v1.json",\n  "unmapped-contract.v1.json",'
        ),
        "utf8"
      );

      const preCommitPath = path.join(tmpRoot, ".pre-commit-config.yaml");
      const preCommit = fs.readFileSync(preCommitPath, "utf8");
      fs.writeFileSync(
        preCommitPath,
        preCommit.replace(
          "navigation-taxonomy\\.v\\d+\\.json)$",
          "navigation-taxonomy\\.v\\d+\\.json|unmapped-contract\\.v\\d+\\.json)$"
        ),
        "utf8"
      );

      const result = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/unmapped-contract.v1.json") &&
            e.includes("not covered by any dedicated validation hook")
        ),
        `Expected unmapped contract hook error, got:\n${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when check-jsonschema version pins drift or are unpinned", () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const ciPath = path.join(tmpRoot, ".github/workflows/ci.yml");
      const ciContent = fs.readFileSync(ciPath, "utf8");
      fs.writeFileSync(
        ciPath,
        ciContent.replace(
          "pip install check-jsonschema==0.40.0",
          "pip install check-jsonschema"
        ),
        "utf8"
      );

      const unpinnedResult = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(unpinnedResult.ok, false);
      assert.ok(
        unpinnedResult.errors.some((e) =>
          e.includes('unpinned "pip install check-jsonschema"')
        ),
        `Expected unpinned pip install error, got:\n${unpinnedResult.errors.join(
          "\n"
        )}`
      );

      fs.writeFileSync(
        ciPath,
        ciContent.replace(
          "pip install check-jsonschema==0.40.0",
          "pip install check-jsonschema==0.28.0"
        ),
        "utf8"
      );

      const mismatchResult = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(mismatchResult.ok, false);
      assert.ok(
        mismatchResult.errors.some((e) =>
          e.includes("check-jsonschema version pin mismatch")
        ),
        `Expected version mismatch error, got:\n${mismatchResult.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a workflow runner job omits timeout-minutes", () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const ciPath = path.join(tmpRoot, ".github/workflows/ci.yml");
      const ciContent = fs.readFileSync(ciPath, "utf8");
      fs.writeFileSync(
        ciPath,
        ciContent.replace(
          "  validate:\n    name: Run Pre-commit & Tests\n    runs-on: ubuntu-latest\n    timeout-minutes: 5",
          "  validate:\n    name: Run Pre-commit & Tests\n    runs-on: ubuntu-latest"
        ),
        "utf8"
      );

      const result = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(result.ok, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes(".github/workflows/ci.yml") &&
            e.includes('job "validate"') &&
            e.includes('missing explicit "timeout-minutes"')
        ),
        `Expected missing timeout-minutes error, got:\n${result.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when an external GitHub Action uses a mutable tag or omits a version comment", () => {
    const tmpRoot = createTempRepoCopy();
    try {
      const wfPath = path.join(tmpRoot, ".github/workflows/ci.yml");
      const content = fs.readFileSync(wfPath, "utf8");
      fs.writeFileSync(
        wfPath,
        content.replace(
          "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1",
          "actions/checkout@v4"
        ),
        "utf8"
      );

      const mutableResult = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(mutableResult.ok, false);
      assert.ok(
        mutableResult.errors.some(
          (e) =>
            e.includes("actions/checkout@v4") &&
            e.includes("40-character commit SHA")
        ),
        `Expected mutable action tag error, got:\n${mutableResult.errors.join(
          "\n"
        )}`
      );

      fs.writeFileSync(
        wfPath,
        content.replace(
          "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1",
          "actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1"
        ),
        "utf8"
      );

      const noCommentResult = checkCiGuardrails({ rootDir: tmpRoot });
      assert.equal(noCommentResult.ok, false);
      assert.ok(
        noCommentResult.errors.some((e) =>
          e.includes("trailing version comment")
        ),
        `Expected missing version comment error, got:\n${noCommentResult.errors.join(
          "\n"
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
