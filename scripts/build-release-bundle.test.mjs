import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import {
  CHECKSUMS_FILENAME,
  MANIFEST_SCHEMA_VERSION,
  REQUIRED_BUNDLE_FILES,
  REQUIRED_CHECKSUM_FILES,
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

    for (const file of [
      ...REQUIRED_BUNDLE_FILES,
      "manifest.json",
      CHECKSUMS_FILENAME,
    ]) {
      const contentA = fs.readFileSync(path.join(dirA, file), "utf8");
      const contentB = fs.readFileSync(path.join(dirB, file), "utf8");
      assert.equal(
        contentA,
        contentB,
        `${file} must be deterministic byte-for-byte`
      );
    }

    assert.equal(resA.checksumsPath, path.join(dirA, CHECKSUMS_FILENAME));
    const checksumLines = fs
      .readFileSync(resA.checksumsPath, "utf8")
      .trim()
      .split("\n");
    assert.equal(checksumLines.length, REQUIRED_CHECKSUM_FILES.length);
    for (let i = 0; i < REQUIRED_CHECKSUM_FILES.length; i += 1) {
      assert.match(
        checksumLines[i],
        new RegExp(
          `^[0-9a-f]{64}  ${REQUIRED_CHECKSUM_FILES[i].replace(/\./g, "\\.")}$`
        )
      );
    }

    const verify = verifyReleaseBundle(dirA);
    assert.equal(verify.valid, true, verify.errors.join("; "));
    assert.equal(Object.keys(resA.manifest.bundles).length, 13);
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
      resA.manifest.bundles["android-overlay-allowlist.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["declutter-contracts.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["form-factor-tokens.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["guardrail-contracts.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["wear-companion-tokens.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["wearable-component-states.v1.json"].schemaVersion,
      1
    );
    assert.equal(
      resA.manifest.bundles["wearable-ergonomics.v1.json"].schemaVersion,
      1
    );
    for (const filename of REQUIRED_BUNDLE_FILES) {
      const parsed = JSON.parse(
        fs.readFileSync(path.join(dirA, filename), "utf8")
      );
      assert.equal(
        parsed.sourceCommit,
        FIXED_COMMIT,
        `${filename} must stamp sourceCommit`
      );
      assert.match(
        parsed.contentHash,
        /^sha256:[0-9a-f]{64}$/,
        `${filename} must stamp contentHash`
      );
    }
    const stampedAllowlist = JSON.parse(
      fs.readFileSync(path.join(dirA, "android-overlay-allowlist.json"), "utf8")
    );
    assert.equal(
      stampedAllowlist.sourceContentHash,
      stampedAllowlist.contentHash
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
    assert.ok(
      verify.errors.some((e) =>
        e.includes(
          `SHA-256 mismatch in ${CHECKSUMS_FILENAME} for screen-catalog.json`
        )
      )
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("verifyReleaseBundle detects missing or tampered SHA256SUMS.txt and manifest.json", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lp-release-sums-"));
  try {
    const { checksumsPath, manifestPath } = await buildReleaseBundle({
      outDir: dir,
      releaseTag: "v1.0.0",
      sourceCommit: FIXED_COMMIT,
      timestamp: FIXED_TIMESTAMP,
    });

    // Tampering manifest.json must be caught by SHA256SUMS.txt verification.
    fs.appendFileSync(manifestPath, "\n");
    const manifestTamper = verifyReleaseBundle(dir);
    assert.equal(manifestTamper.valid, false);
    assert.ok(
      manifestTamper.errors.some((e) =>
        e.includes(
          `SHA-256 mismatch in ${CHECKSUMS_FILENAME} for manifest.json`
        )
      )
    );

    // Deleting SHA256SUMS.txt must fail verification.
    fs.rmSync(checksumsPath);
    const missingSums = verifyReleaseBundle(dir);
    assert.equal(missingSums.valid, false);
    assert.ok(
      missingSums.errors.some((e) =>
        e.includes(`Missing ${CHECKSUMS_FILENAME}`)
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

test("release-design-bundles.yml splits read-only build from isolated publish with provenance and branch guards", () => {
  const workflowPath = path.resolve(
    path.dirname(new URL(import.meta.url).pathname),
    "..",
    ".github",
    "workflows",
    "release-design-bundles.yml"
  );
  const workflow = fs.readFileSync(workflowPath, "utf8");

  const buildJobStart = workflow.indexOf("  validate-and-build:");
  const publishJobStart = workflow.indexOf("  publish:");
  assert.ok(buildJobStart !== -1, "validate-and-build job must exist");
  assert.ok(publishJobStart !== -1, "publish job must exist");
  assert.ok(
    publishJobStart > buildJobStart,
    "publish job must follow validate-and-build"
  );

  const buildJob = workflow.slice(buildJobStart, publishJobStart);
  const publishJob = workflow.slice(publishJobStart);

  // validate-and-build must remain read-only with persist-credentials: false and branch guard
  assert.match(buildJob, /permissions:\n {6}contents: read/);
  assert.doesNotMatch(buildJob, /contents:\s*write/);
  assert.match(buildJob, /persist-credentials:\s*false/);
  assert.match(buildJob, /timeout-minutes:\s*\d+/);
  assert.match(buildJob, /refs\/heads\/main/);
  assert.match(buildJob, /workflow_dispatch/);

  // publish must be isolated behind environment: release without checkout or npm ci
  assert.match(publishJob, /needs:\s*\[validate-and-build\]/);
  assert.match(publishJob, /environment:\s*release/);
  assert.match(publishJob, /timeout-minutes:\s*\d+/);
  assert.match(publishJob, /contents:\s*write/);
  assert.match(publishJob, /id-token:\s*write/);
  assert.match(publishJob, /attestations:\s*write/);
  assert.doesNotMatch(publishJob, /actions\/checkout/);
  assert.doesNotMatch(publishJob, /\bnpm ci\b/);
  assert.match(
    publishJob,
    /uses:\s*actions\/download-artifact@[0-9a-f]{40}\s+#\s+\S+/
  );
  assert.match(publishJob, /sha256sum -c SHA256SUMS\.txt/);
  assert.match(
    publishJob,
    /uses:\s*actions\/attest-build-provenance@[0-9a-f]{40}\s+#\s+\S+/
  );
  assert.match(publishJob, /dist\/release\/android-overlay-allowlist\.json/);
  assert.match(publishJob, /dist\/release\/SHA256SUMS\.txt/);
  for (const filename of REQUIRED_BUNDLE_FILES) {
    assert.ok(
      publishJob.includes(`dist/release/${filename}`),
      `publish job must attest and upload dist/release/${filename}`
    );
  }
  assert.match(publishJob, /--verify-tag/);
  assert.match(
    publishJob,
    /gh release upload "\$RELEASE_TAG" "\$\{FILES\[@\]\}" --clobber/
  );
  assert.match(publishJob, /secrets\.DESIGN_SYNC_DISPATCH_TOKEN/);
});
