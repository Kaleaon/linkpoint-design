import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  INITIAL_RELEASE_TAG,
  bumpPatchVersion,
  isBundleAffectingPath,
  parseStableSemver,
  resolveReleaseDecision,
} from "./resolve-next-release-tag.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

test("parseStableSemver and bumpPatchVersion handle valid and invalid tags", () => {
  assert.deepEqual(parseStableSemver("v1.0.0"), {
    major: 1,
    minor: 0,
    patch: 0,
  });
  assert.equal(bumpPatchVersion("v1.0.0"), "v1.0.1");
  assert.equal(bumpPatchVersion("v1.2.9"), "v1.2.10");
  assert.throws(() => parseStableSemver("v1.0.0-rc.1"));
  assert.throws(() => parseStableSemver("1.0.0"));
  assert.throws(() => bumpPatchVersion(""));
});

test("isBundleAffectingPath distinguishes contract/token paths from unrelated files", () => {
  for (const affecting of [
    "docs/icon-registry.v1.json",
    "docs/skin-contracts.v1.json",
    "docs/skin-contracts.v2.json",
    "docs/navigation-taxonomy.v1.json",
    "docs/screen-catalog.json",
    "docs/declutter-contracts.v1.json",
    "docs/form-factor-tokens.v1.json",
    "docs/guardrail-contracts.v1.json",
    "docs/wear-companion-tokens.v1.json",
    "docs/wearable-component-states.v1.json",
    "docs/wearable-ergonomics.v1.json",
    "docs/shared/android-overrides.json",
    "docs/shared/layouts.js",
    "schemas/android-canonical-tokens.schema.v7.json",
    "scripts/build-release-bundle.mjs",
    "scripts/export-android-tokens.mjs",
    "scripts/export-canonical-tokens.mjs",
    "tools/contracts-validator.mjs",
    "tools/wear-companion-validator.mjs",
  ]) {
    assert.equal(
      isBundleAffectingPath(affecting),
      true,
      `Expected ${affecting} to be bundle-affecting`
    );
  }

  for (const nonAffecting of [
    "README.md",
    "AGENTS.md",
    ".github/workflows/ci.yml",
    "docs/react/src/App.jsx",
    "docs/react-linkpoint-todo.md",
    "tools/sync_todos.py",
  ]) {
    assert.equal(
      isBundleAffectingPath(nonAffecting),
      false,
      `Expected ${nonAffecting} not to be bundle-affecting`
    );
  }
});

test("resolveReleaseDecision handles tag pushes and manual tags", () => {
  const pushed = resolveReleaseDecision({
    eventName: "push",
    refName: "v1.4.0",
    latestPublishedTag: "v1.3.2",
  });
  assert.equal(pushed.shouldRelease, true);
  assert.equal(pushed.releaseTag, "v1.4.0");
  assert.equal(pushed.dryRun, false);
  assert.equal(pushed.reason, "tag_push");

  const manualDry = resolveReleaseDecision({
    eventName: "workflow_dispatch",
    gitRef: "refs/heads/feature/test",
    inputTag: "v2.0.0-rc.1",
    dryRun: true,
  });
  assert.equal(manualDry.shouldRelease, true);
  assert.equal(manualDry.releaseTag, "v2.0.0-rc.1");
  assert.equal(manualDry.dryRun, true);
  assert.equal(manualDry.reason, "manual_tag");

  assert.throws(() =>
    resolveReleaseDecision({
      eventName: "workflow_dispatch",
      gitRef: "refs/heads/feature/test",
      inputTag: "v1.0.0",
      dryRun: false,
    })
  );
});

test("resolveReleaseDecision cuts initial v1.0.0 when no published release exists", () => {
  const scheduled = resolveReleaseDecision({
    eventName: "schedule",
    gitRef: "refs/heads/main",
    latestPublishedTag: "",
    changedFiles: [],
  });
  assert.equal(scheduled.shouldRelease, true);
  assert.equal(scheduled.releaseTag, INITIAL_RELEASE_TAG);
  assert.equal(scheduled.dryRun, false);
  assert.equal(scheduled.reason, "initial_release");

  const manualAuto = resolveReleaseDecision({
    eventName: "workflow_dispatch",
    gitRef: "refs/heads/main",
    inputTag: "",
    dryRun: false,
    latestPublishedTag: "",
  });
  assert.equal(manualAuto.shouldRelease, true);
  assert.equal(manualAuto.releaseTag, INITIAL_RELEASE_TAG);
  assert.equal(manualAuto.dryRun, false);
  assert.equal(manualAuto.reason, "initial_release");
});

test("resolveReleaseDecision bumps patch on bundle changes and skips when unchanged", () => {
  const changed = resolveReleaseDecision({
    eventName: "schedule",
    gitRef: "refs/heads/main",
    latestPublishedTag: "v1.0.0",
    changedFiles: ["README.md", "docs/skin-contracts.v2.json"],
  });
  assert.equal(changed.shouldRelease, true);
  assert.equal(changed.releaseTag, "v1.0.1");
  assert.equal(changed.dryRun, false);
  assert.equal(changed.reason, "bundle_changes_detected");
  assert.deepEqual(changed.changedBundleFiles, ["docs/skin-contracts.v2.json"]);

  const unchanged = resolveReleaseDecision({
    eventName: "schedule",
    gitRef: "refs/heads/main",
    latestPublishedTag: "v1.0.0",
    changedFiles: ["README.md", "docs/react-linkpoint-todo.md"],
  });
  assert.equal(unchanged.shouldRelease, false);
  assert.equal(unchanged.releaseTag, "");
  assert.equal(unchanged.reason, "no_bundle_changes");

  const dryPreview = resolveReleaseDecision({
    eventName: "workflow_dispatch",
    gitRef: "refs/heads/main",
    inputTag: "",
    dryRun: true,
    latestPublishedTag: "v1.0.0",
    changedFiles: ["README.md"],
  });
  assert.equal(dryPreview.shouldRelease, true);
  assert.equal(dryPreview.releaseTag, "v1.0.1");
  assert.equal(dryPreview.dryRun, true);
  assert.equal(dryPreview.reason, "dry_run_preview");
});

test("release-design-bundles workflow satisfies automation and security invariants", () => {
  const wfPath = path.join(
    REPO_ROOT,
    ".github",
    "workflows",
    "release-design-bundles.yml"
  );
  const wfText = fs.readFileSync(wfPath, "utf8");

  assert.match(wfText, /^permissions:\n {2}contents: read$/m);
  assert.match(wfText, /^\s*schedule:\s*$/m);
  assert.match(wfText, /^\s*-\s+cron:\s+"30 6 \* \* \*"$/m);
  assert.match(wfText, /^\s*persist-credentials:\s*false$/m);
  assert.match(wfText, /scripts\/resolve-next-release-tag\.mjs/);
  assert.match(wfText, /releases\/latest/);
  assert.match(wfText, /--target "\$SOURCE_COMMIT"/);
  assert.match(wfText, /steps\.tag\.outputs\.should_release == 'true'/);

  // Verify no direct ${{ ... }} interpolation inside run: blocks.
  const lines = wfText.split(/\r?\n/);
  let inRun = false;
  let runIndent = 0;
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();
    const indent = line.length - line.trimStart().length;
    if (inRun) {
      if (trimmed !== "" && indent <= runIndent) {
        inRun = false;
      } else {
        assert.doesNotMatch(
          line,
          /\$\{\{/,
          `Disallowed expression interpolation in run block at line ${i + 1}`
        );
      }
    }
    if (!inRun && /^\s*(?:-\s+)?run:\s*\|/.test(line)) {
      inRun = true;
      runIndent = indent;
    }
  }
});
