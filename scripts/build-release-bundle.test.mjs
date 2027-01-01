import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  MANIFEST_SCHEMA_VERSION,
  REQUIRED_BUNDLE_FILES,
  SOURCE_REPOSITORY,
  buildReleaseBundle,
  validateReleaseTag,
  verifyReleaseBundle,
} from "./build-release-bundle.mjs";

const FIXED_COMMIT = "0123456789abcdef0123456789abcdef01234567";
const FIXED_TIMESTAMP = "2026-12-31T00:00:00.000Z";

test("validateReleaseTag accepts semver tags and rejects invalid tags", () => {
  assert.equal(validateReleaseTag("v1.0.0"), "v1.0.0");
  assert.equal(validateReleaseTag("v2.3.4-rc.1"), "v2.3.4-rc.1");
  assert.throws(() => validateReleaseTag("1.0.0"));
  assert.throws(() => validateReleaseTag("v1.0"));
  assert.throws(() => validateReleaseTag(""));
});

test("buildReleaseBundle produces deterministic bundles and valid manifest.json", async () => {
  const dirA = fs.mkdtempSync(path.join(os.tmpdir(), "lp-release-a-"));
  const dirB = fs.mkdtempSync(path.join(os.tmpdir(), "lp-release-b-"));
  try {
    const resA = await buildReleaseBundle({
      outDir: dirA,
      releaseTag: "v1.2.3",
      sourceCommit: FIXED_COMMIT,
      timestamp: FIXED_TIMESTAMP,
    });
    const resB = await buildReleaseBundle({
      outDir: dirB,
      releaseTag: "v1.2.3",
      sourceCommit: FIXED_COMMIT,
      timestamp: FIXED_TIMESTAMP,
    });

    assert.equal(resA.manifest.schemaVersion, MANIFEST_SCHEMA_VERSION);
    assert.equal(resA.manifest.releaseTag, "v1.2.3");
    assert.equal(resA.manifest.sourceRepository, SOURCE_REPOSITORY);
    assert.equal(resA.manifest.sourceCommit, FIXED_COMMIT);

    for (const file of [...REQUIRED_BUNDLE_FILES, "manifest.json"]) {
      const contentA = fs.readFileSync(path.join(dirA, file), "utf8");
      const contentB = fs.readFileSync(path.join(dirB, file), "utf8");
      assert.equal(
        contentA,
        contentB,
        `${file} must be deterministic byte-for-byte`
      );
    }

    const verify = verifyReleaseBundle(dirA);
    assert.equal(verify.valid, true, verify.errors.join("; "));
    assert.equal(Object.keys(resA.manifest.bundles).length, 7);
    assert.equal(
      resA.manifest.bundles["canonical-tokens.json"].schemaVersion,
      7
    );
    assert.equal(
      resA.manifest.bundles["icon-registry.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["skin-contracts.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["skin-contracts.v2.json"].schemaVersion,
      2
    );
    assert.equal(
      resA.manifest.bundles["navigation-taxonomy.v1.json"].schemaVersion,
      1
    );
    assert.equal(resA.manifest.bundles["screen-catalog.json"].schemaVersion, 1);
    assert.equal(
      resA.manifest.bundles["declutter-contracts.v1.json"].schemaVersion,
      1
    );
    assert.ok(
      resB.manifest.bundles["canonical-tokens.json"].sha256.length === 64
    );
  } finally {
    fs.rmSync(dirA, { recursive: true, force: true });
    fs.rmSync(dirB, { recursive: true, force: true });
  }
});

test("verifyReleaseBundle detects tampered bundle files", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lp-release-tamper-"));
  try {
    await buildReleaseBundle({
      outDir: dir,
      releaseTag: "v1.0.0",
      sourceCommit: FIXED_COMMIT,
      timestamp: FIXED_TIMESTAMP,
    });
    const target = path.join(dir, "screen-catalog.json");
    fs.appendFileSync(target, "\n");
    const verify = verifyReleaseBundle(dir);
    assert.equal(verify.valid, false);
    assert.ok(
      verify.errors.some((e) =>
        e.includes("SHA-256 mismatch for screen-catalog.json")
      )
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("release-design-bundles.yml configures scheduled and manual semantic release cutting", () => {
  const workflowPath = path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    ".github",
    "workflows",
    "release-design-bundles.yml"
  );
  const workflow = fs.readFileSync(workflowPath, "utf8");
  assert.match(workflow, /^\s*schedule:\s*$/m);
  assert.match(workflow, /cron:\s*"30 6 \* \* \*"/);
  assert.match(workflow, /required:\s*false/);
  assert.match(workflow, /releases\/latest/);
  assert.match(workflow, /scripts\/resolve-next-release-tag\.mjs/);
  assert.match(workflow, /--target "\$SOURCE_COMMIT"/);
  assert.match(workflow, /^permissions:\n {2}contents: read$/m);
});
