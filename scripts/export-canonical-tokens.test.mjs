import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PALETTES } from "../docs/shared/palettes.js";
import { PRIMARY_LAYOUT_KEYS } from "../docs/react/src/theme/layouts.js";
import {
  CANONICAL_SCHEMA_ID,
  PALETTE_COLOR_KEYS,
  SCHEMA_VERSION,
  SOURCE_URL,
  SURFACE_TOKEN_KEYS,
  exportCanonicalTokens,
  serializeCanonicalTokenBundle,
  validateCanonicalTokenBundle,
} from "./export-canonical-tokens.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("Platform-neutral schema v7 canonical token exporter", () => {
  it("exports a deterministic platform-neutral schema v7 bundle that passes JSON Schema validation", async () => {
    const fixedCommit = "0123456789abcdef0123456789abcdef01234567";
    const otherCommit = "fedcba9876543210fedcba9876543210fedcba98";

    const first = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const second = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const withDifferentCommit = await exportCanonicalTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: otherCommit,
    });

    assert.equal(
      serializeCanonicalTokenBundle(first),
      serializeCanonicalTokenBundle(second),
      "Repeated runs with the same commit must be byte-for-byte identical"
    );
    assert.equal(
      first.contentHash,
      withDifferentCommit.contentHash,
      "contentHash must depend solely on canonical token payload, not sourceCommit"
    );

    assert.equal(first.$schema, CANONICAL_SCHEMA_ID);
    assert.equal(first.source, SOURCE_URL);
    assert.equal(first.schemaVersion, SCHEMA_VERSION);
    assert.equal(first.sourceCommit, fixedCommit);
    assert.match(first.contentHash, /^sha256:[0-9a-f]{64}$/);

    const validation = validateCanonicalTokenBundle(first);
    assert.equal(
      validation.valid,
      true,
      `Neutral schema v7 validation errors:\n${validation.errors.join("\n")}`
    );
    assert.equal(first.densityTokens.minTouchTarget, 48);
    assert.equal(first.tactileBevel.disabledAlphaScale, 0.38);
    assert.equal(first.tactileBevel.highContrastAlphaScale, 0);
    assert.equal(first.tactileBevel.highContrastRimWidthFloor, 2);
    assert.equal(first.motionContracts.id, "linkpoint-motion-contracts-v1");
  });

  it("exports all 64 palettes with 27 color keys, 7 surfaceTokens, effects, and desktopAdaptation", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.palettes.length, 64);

    const exportedByCanonicalId = new Map(
      bundle.palettes.map((entry) => [entry.canonicalId, entry])
    );

    for (const [paletteKey, canonicalPalette] of Object.entries(PALETTES)) {
      const exported = exportedByCanonicalId.get(paletteKey);
      assert.ok(exported, `Missing exported palette "${paletteKey}"`);
      assert.equal("androidKey" in exported, false);
      assert.equal(typeof exported.key, "string");
      assert.equal(Object.keys(exported.colors).length, 27);
      assert.equal(Object.keys(exported.surfaceTokens).length, 7);
      for (const colorKey of PALETTE_COLOR_KEYS) {
        assert.equal(exported.colors[colorKey], canonicalPalette.c[colorKey]);
      }
      for (const surfaceKey of SURFACE_TOKEN_KEYS) {
        assert.equal(
          exported.surfaceTokens[surfaceKey],
          canonicalPalette.c[surfaceKey]
        );
      }
      assert.equal(typeof exported.effects, "object");
      assert.ok(exported.desktopAdaptation?.windowChrome);
    }
  });

  it("exports all 21 layouts including swiss, brutalist, skeuomorph, and cyberpunk with asymmetric navIndicatorRadiusDp and desktopAdaptation", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.layouts.length, 21);
    assert.deepEqual(
      bundle.layouts.map((l) => l.canonicalId),
      PRIMARY_LAYOUT_KEYS
    );

    for (const requiredKey of [
      "swiss",
      "brutalist",
      "skeuomorph",
      "cyberpunk",
    ]) {
      const layout = bundle.layouts.find((l) => l.key === requiredKey);
      assert.ok(layout, `Missing required layout "${requiredKey}"`);
      assert.equal("androidKey" in layout, false);
      assert.ok(layout.desktopAdaptation?.windowChrome);
    }

    const lcars = bundle.layouts.find((l) => l.canonicalId === "lcars");
    assert.deepEqual(lcars.navIndicatorRadiusDp, {
      topStart: 0,
      topEnd: 999,
      bottomEnd: 999,
      bottomStart: 0,
    });

    const skeuomorph = bundle.layouts.find((l) => l.canonicalId === "skeuomorph");
    assert.ok(skeuomorph, "Missing skeuomorph layout");
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.titleBarHeightDp, 28);
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.panelRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.controlRadiusDp, 10);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.textTransform, "NONE");
    assert.equal(skeuomorph.desktopAdaptation.menuBar.letterSpacingEm, 0.01);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.dropdownRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.sweep.titleCapRadiusDp, 12);
  });

  it("preserves exact layoutAliases and paletteAliases", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.paletteAliases.pipboy, "pipboy_green");
    assert.equal(bundle.layoutAliases.art_deco, "rule_rail");
    assert.equal(bundle.layoutAliases.modern_glass, "liquid_glass");
    assert.equal(bundle.layoutAliases.material3, "m3_expressive");
    assert.equal(bundle.layoutAliases.retro_os, "win95");
    assert.equal(bundle.layoutAliases["psp-xmb"], "psp_xmb");
    assert.equal(bundle.layoutAliases["mac-aqua"], "mac_aqua");
  });

  it("supports CLI --validate, --check-deterministic, and --out end-to-end", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "canonical-tokens-"));
    const outFile = path.join(tmpDir, "canonical-tokens.json");
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          path.join(REPO_ROOT, "scripts", "export-canonical-tokens.mjs"),
          "--validate",
          "--check-deterministic",
          "--out",
          outFile,
        ],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      assert.match(stdout, /Wrote schema v7 bundle/);
      const written = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(written.schemaVersion, 7);
      assert.equal(written.palettes.length, 64);
      assert.equal(written.layouts.length, 21);
      assert.equal(written.tactileBevel.disabledAlphaScale, 0.38);
      assert.equal(written.densityTokens.minTouchTarget, 48);
      assert.equal(written.motionContracts.id, "linkpoint-motion-contracts-v1");
      const validation = validateCanonicalTokenBundle(written);
      assert.equal(validation.valid, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
