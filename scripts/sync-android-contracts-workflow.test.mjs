import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("sync-android-contracts workflow security invariants", () => {
  const workflowPath = path.join(
    REPO_ROOT,
    ".github",
    "workflows",
    "sync-android-contracts.yml"
  );
  const workflowText = fs.readFileSync(workflowPath, "utf8");

  it("declares only contents: read at workflow and job scope and pins all actions to 40-char SHAs", () => {
    assert.doesNotMatch(workflowText, /^\s*contents:\s*write\b/m);
    assert.doesNotMatch(workflowText, /^\s*pull-requests:\s*write\b/m);
    const readPermMatches =
      workflowText.match(/^\s*contents:\s*read\b/gm) || [];
    assert.equal(
      readPermMatches.length,
      2,
      "Expected contents: read at both workflow and job scope"
    );

    const usesLines = workflowText
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("uses:"));
    assert.ok(usesLines.length >= 5, "Expected at least 5 action uses lines");
    for (const line of usesLines) {
      assert.match(
        line,
        /^uses:\s+[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+@[0-9a-f]{40}(\s+#.*)?$/,
        `Action reference must be pinned to a full 40-char commit SHA: ${line}`
      );
    }

    const persistCredMatches =
      workflowText.match(/^\s*persist-credentials:\s*false\b/gm) || [];
    assert.equal(
      persistCredMatches.length,
      2,
      "Expected persist-credentials: false on both checkout steps"
    );
  });

  it("uses scoped GitHub App token and create-pull-request without GITHUB_TOKEN push or auto-merge", () => {
    assert.doesNotMatch(workflowText, /secrets\.GITHUB_TOKEN/);
    assert.doesNotMatch(workflowText, /^\s*git\s+push\b/m);
    assert.doesNotMatch(workflowText, /gh\s+pr\s+merge\b/);
    assert.match(
      workflowText,
      /uses:\s+actions\/create-github-app-token@[0-9a-f]{40}\b/
    );
    assert.match(
      workflowText,
      /uses:\s+peter-evans\/create-pull-request@[0-9a-f]{40}\b/
    );
    assert.match(workflowText, /^\s*permission-contents:\s*write\b/m);
    assert.match(workflowText, /^\s*permission-pull-requests:\s*write\b/m);
    assert.match(workflowText, /^\s*path:\s*linkpoint-design\b/m);
    assert.match(workflowText, /^\s*base:\s*main\b/m);
    assert.match(
      workflowText,
      /^\s*branch:\s*chore\/sync-android-contracts\b/m
    );
    assert.match(workflowText, /^\s*delete-branch:\s*true\b/m);
    assert.match(
      workflowText,
      /^\s*body-path:\s*\/tmp\/android-contract-sync-pr\.md\b/m
    );

    for (const contractFile of [
      "docs/shared/android-overrides.json",
      "docs/icon-registry.v1.json",
      "docs/skin-contracts.v1.json",
      "docs/skin-contracts.v2.json",
      "docs/screen-catalog.json",
      "docs/navigation-taxonomy.v1.json",
      "docs/shared/navigationTaxonomy.js",
      "docs/declutter-contracts.v1.json",
    ]) {
      assert.ok(
        workflowText.includes(contractFile),
        `Expected ${contractFile} in create-pull-request add-paths`
      );
    }
  });

  it("validates android_ref before any checkout and rejects malformed refs", () => {
    const validateIndex = workflowText.indexOf(
      "name: Validate Android ref input"
    );
    const checkoutIndex = workflowText.indexOf("uses: actions/checkout@");
    assert.ok(validateIndex > 0, "Expected Validate Android ref input step");
    assert.ok(
      validateIndex < checkoutIndex,
      "Expected ref validation step to run before any actions/checkout step"
    );

    const runBlockMatch = workflowText.match(
      /name: Validate Android ref input[\s\S]*?run:\s*\|\n((?: {10}.*\n)+)/
    );
    assert.ok(runBlockMatch, "Expected bash run block in ref validation step");
    const script = runBlockMatch[1]
      .split("\n")
      .map((line) => line.replace(/^ {10}/, ""))
      .join("\n");

    const tmpOutput = path.join(
      os.tmpdir(),
      `sync-android-ref-test-${process.pid}.out`
    );
    try {
      for (const validRef of [
        "main",
        "16be9ad",
        "v1.2.3",
        "release/2026-01",
        "refs/tags/v1.0.0",
        "feature_1.2-rc1",
      ]) {
        fs.writeFileSync(tmpOutput, "", "utf8");
        const res = spawnSync("bash", ["-e", "-c", script], {
          env: {
            ...process.env,
            ANDROID_REF: validRef,
            GITHUB_OUTPUT: tmpOutput,
          },
          encoding: "utf8",
        });
        assert.equal(
          res.status,
          0,
          `Expected valid ref "${validRef}" to pass, got stderr: ${res.stderr}`
        );
        assert.equal(
          fs.readFileSync(tmpOutput, "utf8").trim(),
          `android_ref=${validRef}`
        );
      }

      for (const invalidRef of [
        "",
        "../bad",
        "main..dev",
        "-badref",
        "--exec=id",
        "refs//heads/main",
        "refs/heads/",
        "v1.0.",
        "main.lock",
        "main HEAD",
        "foo;id",
        "$(id)",
      ]) {
        fs.writeFileSync(tmpOutput, "", "utf8");
        const res = spawnSync("bash", ["-e", "-c", script], {
          env: {
            ...process.env,
            ANDROID_REF: invalidRef,
            GITHUB_OUTPUT: tmpOutput,
          },
          encoding: "utf8",
        });
        assert.notEqual(
          res.status,
          0,
          `Expected malformed ref "${invalidRef}" to fail validation`
        );
      }
    } finally {
      fs.rmSync(tmpOutput, { force: true });
    }
  });
});
