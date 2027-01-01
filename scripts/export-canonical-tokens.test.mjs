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
  validateLayoutDesktopAdaptation,
} from "./export-canonical-tokens.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("Platform-neutral schema v6 canonical token exporter", () => {
  it("exports a deterministic platform-neutral schema v6 bundle that passes JSON Schema validation", async () => {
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
      `Neutral schema v6 validation errors:\n${validation.errors.join("\n")}`
    );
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
      assert.match(stdout, /Wrote schema v6 bundle/);
      const written = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(written.palettes.length, 64);
      assert.equal(written.layouts.length, 21);
      const validation = validateCanonicalTokenBundle(written);
      assert.equal(validation.valid, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("rejects missing per-layout desktopAdaptation and canonical geometry/policy contradictions", async () => {
    const bundle = await exportCanonicalTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.layouts.length, 21);

    // Every exported layout must satisfy canonical desktopAdaptation invariants
    for (const layout of bundle.layouts) {
      assert.doesNotThrow(() =>
        validateLayoutDesktopAdaptation(
          layout.canonicalId,
          layout.desktopAdaptation,
          {
            cornerProfile: layout.cornerProfile,
            shadowPolicy: layout.shadowPolicy,
            borderWidthDp: layout.borderWidthDp,
            cornerMediumDp: layout.cornerMediumDp,
            lookHead: layout.look.head,
          }
        )
      );
    }

    // Mutating a layout to omit desktopAdaptation in docs/layout-variations.json must fail export
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "missing-da-"));
    try {
      fs.cpSync(path.join(REPO_ROOT, "docs"), path.join(tmpRoot, "docs"), {
        recursive: true,
      });
      const lvPath = path.join(tmpRoot, "docs", "layout-variations.json");
      const lv = JSON.parse(fs.readFileSync(lvPath, "utf8"));
      delete lv.layouts[0].desktopAdaptation;
      fs.writeFileSync(lvPath, `${JSON.stringify(lv, null, 2)}\n`, "utf8");

      await assert.rejects(
        () => exportCanonicalTokens({ repoRoot: tmpRoot }),
        /missing required desktopAdaptation block/
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }

    // Contradiction checks
    const terminal = bundle.layouts.find((l) => l.canonicalId === "terminal");
    const badCorner = structuredClone(terminal.desktopAdaptation);
    badCorner.windowChrome.cornerStyle = "ROUNDED";
    assert.throws(
      () =>
        validateLayoutDesktopAdaptation("terminal", badCorner, {
          cornerProfile: "SHARP",
          shadowPolicy: "ELEVATED",
          borderWidthDp: 1,
          cornerMediumDp: 4,
          lookHead: "STACK",
        }),
      /contradicts cornerProfile=SHARP/
    );

    const badShadow = structuredClone(terminal.desktopAdaptation);
    badShadow.windowChrome.shadow.enabled = false;
    assert.throws(
      () =>
        validateLayoutDesktopAdaptation("terminal", badShadow, {
          cornerProfile: "SHARP",
          shadowPolicy: "ELEVATED",
          borderWidthDp: 1,
          cornerMediumDp: 4,
          lookHead: "STACK",
        }),
      /shadow must be enabled when shadowPolicy=ELEVATED/
    );

    const badBorder = structuredClone(terminal.desktopAdaptation);
    badBorder.windowChrome.borderWidthDp = 2;
    assert.throws(
      () =>
        validateLayoutDesktopAdaptation("terminal", badBorder, {
          cornerProfile: "SHARP",
          shadowPolicy: "ELEVATED",
          borderWidthDp: 1,
          cornerMediumDp: 4,
          lookHead: "STACK",
        }),
      /contradicts canonical borderWidthDp/
    );

    const cyberpunk = bundle.layouts.find((l) => l.canonicalId === "cyberpunk");
    const badRadius = structuredClone(cyberpunk.desktopAdaptation);
    badRadius.windowChrome.panelRadiusDp = 6;
    assert.throws(
      () =>
        validateLayoutDesktopAdaptation("cyberpunk", badRadius, {
          cornerProfile: "SHARP",
          shadowPolicy: "ELEVATED",
          borderWidthDp: 1,
          cornerMediumDp: 0,
          lookHead: "SWEEP",
        }),
      /contradicts canonical 0dp corners/
    );

    const badHeader = structuredClone(cyberpunk.desktopAdaptation);
    badHeader.windowChrome.headerStyle = "STANDARD";
    assert.throws(
      () =>
        validateLayoutDesktopAdaptation("cyberpunk", badHeader, {
          cornerProfile: "SHARP",
          shadowPolicy: "ELEVATED",
          borderWidthDp: 1,
          cornerMediumDp: 0,
          lookHead: "SWEEP",
        }),
      /headerStyle must not be STANDARD when look\.head=SWEEP/
    );
  });
});
