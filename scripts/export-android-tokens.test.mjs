import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { PALETTES } from "../docs/shared/palettes.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
} from "../docs/react/src/theme/layouts.js";
import {
  MEASURE_CH_TO_DP,
  PALETTE_COLOR_KEYS,
  SCHEMA_ID,
  SCHEMA_VERSION,
  SOURCE_URL,
  SURFACE_TOKEN_KEYS,
  computeContentHash,
  exportAndroidTokens,
  parseCornerRadiiDp,
  parseMeasureToDp,
  parsePxToDp,
  serializeAndroidTokenBundle,
  validateAndroidTokenBundle,
} from "./export-android-tokens.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

describe("Android schema v6 token exporter", () => {
  it("parses CSS px values and 1/2/3/4-value border-radius shorthands accurately", () => {
    assert.equal(parsePxToDp("0"), 0);
    assert.equal(parsePxToDp("0px"), 0);
    assert.equal(parsePxToDp("12px"), 12);
    assert.equal(parsePxToDp("999px"), 999);
    assert.equal(parsePxToDp("1.5px"), 1.5);

    assert.deepEqual(parseCornerRadiiDp("4px"), {
      topStart: 4,
      topEnd: 4,
      bottomEnd: 4,
      bottomStart: 4,
    });
    assert.deepEqual(parseCornerRadiiDp("4px 12px"), {
      topStart: 4,
      topEnd: 12,
      bottomEnd: 4,
      bottomStart: 12,
    });
    assert.deepEqual(parseCornerRadiiDp("4px 8px 12px"), {
      topStart: 4,
      topEnd: 8,
      bottomEnd: 12,
      bottomStart: 8,
    });
    assert.deepEqual(parseCornerRadiiDp("0 999px 999px 0"), {
      topStart: 0,
      topEnd: 999,
      bottomEnd: 999,
      bottomStart: 0,
    });

    assert.throws(() => parseCornerRadiiDp(""), /Invalid CSS border-radius/);
    assert.throws(
      () => parseCornerRadiiDp("1px 2px 3px 4px 5px"),
      /1-4 values/
    );
    assert.throws(() => parseCornerRadiiDp("-4px"), /Invalid CSS px value/);

    // Reading-measure conversion & drift detection
    assert.equal(parseMeasureToDp("58ch"), MEASURE_CH_TO_DP["58ch"]);
    assert.equal(parseMeasureToDp("58ch"), 520);
    assert.equal(parseMeasureToDp(" 58CH "), 520);
    assert.equal(parseMeasureToDp("520px"), 520);
    assert.throws(
      () => parseMeasureToDp("64ch", "press.look.measure"),
      /Unsupported CSS reading measure/
    );
    assert.throws(
      () => parseMeasureToDp("40rem", "press.look.measure"),
      /Unsupported CSS reading measure/
    );
    assert.throws(
      () => parseMeasureToDp("", "press.look.measure"),
      /Invalid CSS reading measure/
    );
  });

  it("exports a deterministic schema v6 bundle that passes JSON Schema validation", async () => {
    const fixedCommit = "0123456789abcdef0123456789abcdef01234567";
    const otherCommit = "fedcba9876543210fedcba9876543210fedcba98";

    const first = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const second = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
    });
    const withDifferentCommit = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: otherCommit,
    });

    assert.equal(
      serializeAndroidTokenBundle(first),
      serializeAndroidTokenBundle(second),
      "Repeated runs with the same commit must be byte-for-byte identical"
    );
    assert.equal(
      first.contentHash,
      withDifferentCommit.contentHash,
      "contentHash must depend solely on canonical token payload, not sourceCommit"
    );

    assert.equal(first.$schema, SCHEMA_ID);
    assert.equal(first.source, SOURCE_URL);
    assert.equal(first.schemaVersion, SCHEMA_VERSION);
    assert.equal(first.sourceCommit, fixedCommit);
    assert.match(first.contentHash, /^sha256:[0-9a-f]{64}$/);

    const validation = validateAndroidTokenBundle(first);
    assert.equal(
      validation.valid,
      true,
      `Schema v6 validation errors:\n${validation.errors.join("\n")}`
    );
  });

  it("exports all 64 palettes with all 34 color keys matching docs/shared/palettes.js with zero drift", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.palettes.length, 64);
    assert.equal(PALETTE_COLOR_KEYS.length, 27);
    assert.equal(SURFACE_TOKEN_KEYS.length, 7);

    const exportedByKey = new Map(
      bundle.palettes.map((entry) => [entry.canonicalId, entry])
    );

    for (const [paletteKey, canonicalPalette] of Object.entries(PALETTES)) {
      const exported = exportedByKey.get(paletteKey);
      assert.ok(exported, `Missing exported palette "${paletteKey}"`);

      assert.equal(Object.keys(exported.colors).length, 27);
      assert.equal(Object.keys(exported.surfaceTokens).length, 7);

      // Explicitly verify the 4 contrast tokens previously omitted in v3
      for (const contrastKey of ["muted", "onok", "onerr", "onwarn"]) {
        assert.equal(
          exported.colors[contrastKey],
          canonicalPalette.c[contrastKey],
          `Palette "${paletteKey}" mismatch on contrast token "${contrastKey}"`
        );
      }

      // Verify all 27 color keys
      for (const colorKey of PALETTE_COLOR_KEYS) {
        assert.equal(
          exported.colors[colorKey],
          canonicalPalette.c[colorKey],
          `Palette "${paletteKey}" hex mismatch on colors.${colorKey}`
        );
      }

      // Verify all 7 tonal surface tokens
      for (const surfaceKey of SURFACE_TOKEN_KEYS) {
        assert.equal(
          exported.surfaceTokens[surfaceKey],
          canonicalPalette.c[surfaceKey],
          `Palette "${paletteKey}" hex mismatch on surfaceTokens.${surfaceKey}`
        );
      }

      assert.equal(exported.light, Boolean(canonicalPalette.light));
      assert.equal(exported.name, canonicalPalette.name);
      assert.equal(exported.note, canonicalPalette.note);
      assert.equal(typeof exported.effects, "object");
      assert.notEqual(exported.effects, null);
    }
  });

  it("exports all 21 layouts with four-corner navIndicatorRadiusDp and preserves asymmetric lcars radii", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.layouts.length, 21);
    assert.deepEqual(
      bundle.layouts.map((l) => l.canonicalId),
      PRIMARY_LAYOUT_KEYS
    );

    for (const layout of bundle.layouts) {
      assert.equal(
        "navrDp" in layout,
        false,
        `Layout "${layout.canonicalId}" must not emit flattened scalar navrDp in schema v6`
      );
      assert.deepEqual(
        Object.keys(layout.navIndicatorRadiusDp),
        ["topStart", "topEnd", "bottomEnd", "bottomStart"],
        `Layout "${layout.canonicalId}" must emit explicit four-corner navIndicatorRadiusDp`
      );
    }

    const lcars = bundle.layouts.find((l) => l.canonicalId === "lcars");
    assert.ok(lcars, "Missing lcars layout");
    assert.equal(LAYOUTS.lcars.s.navr, "0 999px 999px 0");
    assert.deepEqual(lcars.navIndicatorRadiusDp, {
      topStart: 0,
      topEnd: 999,
      bottomEnd: 999,
      bottomStart: 0,
    });

    const material3 = bundle.layouts.find((l) => l.canonicalId === "material3");
    assert.deepEqual(material3.navIndicatorRadiusDp, {
      topStart: 999,
      topEnd: 999,
      bottomEnd: 999,
      bottomStart: 999,
    });

    const press = bundle.layouts.find((l) => l.canonicalId === "press");
    assert.equal(LAYOUTS.press.look.measure, "58ch");
    assert.equal(
      press.look.measureDp,
      parseMeasureToDp(LAYOUTS.press.look.measure, "press.look.measure")
    );
    assert.equal(press.look.measureDp, 520);
  });

  it("exports canonical Stargate telemetry, per-layout desktopAdaptation, and non-glass Stargate palette chrome", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const stargate = bundle.layouts.find((l) => l.canonicalId === "stargate");
    assert.ok(stargate, "Missing stargate layout");

    // Per-layout desktopAdaptation must enforce sharp 6dp chamfered tactical chrome
    assert.ok(
      stargate.desktopAdaptation,
      "stargate layout must export per-layout desktopAdaptation"
    );
    assert.equal(stargate.desktopAdaptation.windowChrome.headerStyle, "STANDARD");
    assert.equal(stargate.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(stargate.desktopAdaptation.windowChrome.panelRadiusDp, 6);
    assert.equal(stargate.desktopAdaptation.windowChrome.controlRadiusDp, 4);
    assert.equal(stargate.desktopAdaptation.windowChrome.borderWidthDp, 1);
    assert.equal(stargate.desktopAdaptation.menuBar.dropdownRadiusDp, 6);
    assert.equal(stargate.desktopAdaptation.taskbar.buttonRadiusDp, 4);
    assert.equal(stargate.desktopAdaptation.cameraHud.panelRadiusDp, 6);
    assert.equal(stargate.desktopAdaptation.cameraHud.buttonRadiusDp, 4);

    // Canonical Stargate telemetry geometry and compaction breakpoints
    assert.ok(
      stargate.stargateTelemetry,
      "stargate layout must export stargateTelemetry"
    );
    assert.deepEqual(
      stargate.stargateTelemetry,
      LAYOUTS.stargate.stargateTelemetry,
      "Exported stargateTelemetry must match docs/shared/layouts.js exactly"
    );
    assert.equal(stargate.stargateTelemetry.chevronCount, 7);
    assert.equal(stargate.stargateTelemetry.compactInlineMinWidthDp, 480);
    assert.equal(stargate.stargateTelemetry.compactInlineWideWidthDp, 600);
    assert.equal(stargate.stargateTelemetry.desktopMenuReadoutBreakpointDp, 960);
    assert.equal(stargate.stargateTelemetry.desktopMenuMediumBreakpointDp, 700);
    assert.equal(stargate.stargateTelemetry.desktopMenuStripMinBreakpointDp, 560);
    assert.equal(stargate.stargateTelemetry.tacticalFrameChamferDp, 7);
    assert.equal(stargate.stargateTelemetry.notchCount, 3);

    // Other 20 layouts must not emit stargateTelemetry
    for (const layout of bundle.layouts) {
      if (layout.canonicalId !== "stargate") {
        assert.equal(
          "stargateTelemetry" in layout,
          false,
          `Non-stargate layout "${layout.canonicalId}" must not emit stargateTelemetry`
        );
      }
    }

    // All three Stargate palettes must agree on sharp standard windowChrome (never GLASS/ROUNDED)
    for (const paletteId of [
      "stargate_sg1",
      "stargate_atlantis",
      "stargate_destiny",
    ]) {
      const palette = bundle.palettes.find((p) => p.canonicalId === paletteId);
      assert.ok(palette, `Missing palette "${paletteId}"`);
      assert.equal(
        palette.desktopAdaptation.windowChrome.headerStyle,
        "STANDARD",
        `Palette "${paletteId}" must use STANDARD headerStyle, not GLASS`
      );
      assert.equal(
        palette.desktopAdaptation.windowChrome.cornerStyle,
        "SHARP",
        `Palette "${paletteId}" must use SHARP cornerStyle`
      );
      assert.equal(palette.desktopAdaptation.windowChrome.panelRadiusDp, 6);
      assert.equal(palette.desktopAdaptation.windowChrome.controlRadiusDp, 4);
      assert.equal(palette.desktopAdaptation.windowChrome.borderWidthDp, 1);
    }
  });

  it("preserves backward-compatible Android layout and palette aliases", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });

    // Critical Android layout aliases
    assert.equal(bundle.layoutAliases.art_deco, "rule_rail");
    assert.equal(bundle.layoutAliases.modern_glass, "liquid_glass");
    assert.equal(bundle.layoutAliases.material3, "m3_expressive");
    assert.equal(bundle.layoutAliases.retro_os, "win95");
    assert.equal(bundle.layoutAliases.sweep, "lcars");
    assert.equal(bundle.layoutAliases.tiles, "metro");
    assert.equal(bundle.layoutAliases.glass, "frutiger_aero");
    assert.equal(bundle.layoutAliases.rules, "rule_rail");
    assert.equal(bundle.layoutAliases["retro-os"], "win95");
    assert.equal(bundle.layoutAliases["art-deco"], "rule_rail");
    assert.equal(bundle.layoutAliases["modern-glass"], "liquid_glass");
    assert.equal(bundle.layoutAliases["windows-phone-metro"], "metro");
    assert.equal(bundle.layoutAliases["ink-terminal-modern"], "terminal");

    // Critical Android palette aliases
    assert.equal(bundle.paletteAliases.pipboy, "pipboy_green");
    assert.equal(bundle.paletteAliases["ink-terminal-modern"], "ink");
    assert.equal(bundle.paletteAliases["pipboy-amber"], "pipboy_amber");
    assert.equal(bundle.paletteAliases["windows-phone-metro"], "metro");
    assert.equal(
      bundle.paletteAliases["liquid-glass-dark"],
      "liquid_glass_dark"
    );

    // Verify pipboy palette androidKey matches alias target
    const pipboy = bundle.palettes.find((p) => p.canonicalId === "pipboy");
    assert.equal(pipboy.androidKey, "pipboy_green");
  });

  it("rejects schema violations such as omitted contrast tokens, scalar navrDp, or missing provenance", async () => {
    const validBundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });

    // 1. Omitting any of muted/onok/onerr/onwarn must fail schema validation
    for (const contrastKey of ["muted", "onok", "onerr", "onwarn"]) {
      const broken = structuredClone(validBundle);
      delete broken.palettes[0].colors[contrastKey];
      const res = validateAndroidTokenBundle(broken);
      assert.equal(
        res.valid,
        false,
        `Expected validation failure when colors.${contrastKey} is omitted`
      );
    }

    // 2. Adding flattened scalar navrDp must fail schema validation
    const withScalarNavr = structuredClone(validBundle);
    withScalarNavr.layouts[0].navrDp = 4;
    assert.equal(validateAndroidTokenBundle(withScalarNavr).valid, false);

    // 3. Incomplete four-corner navIndicatorRadiusDp must fail schema validation
    const incompleteCorners = structuredClone(validBundle);
    delete incompleteCorners.layouts[0].navIndicatorRadiusDp.bottomStart;
    assert.equal(validateAndroidTokenBundle(incompleteCorners).valid, false);

    // 4. Wrong schemaVersion must fail schema validation
    const wrongVersion = structuredClone(validBundle);
    wrongVersion.schemaVersion = 3;
    assert.equal(validateAndroidTokenBundle(wrongVersion).valid, false);

    // 5. Missing provenance metadata must fail schema validation
    const missingHash = structuredClone(validBundle);
    delete missingHash.contentHash;
    assert.equal(validateAndroidTokenBundle(missingHash).valid, false);

    const missingCommit = structuredClone(validBundle);
    delete missingCommit.sourceCommit;
    assert.equal(validateAndroidTokenBundle(missingCommit).valid, false);

    // 6. Oversized layouts array (22 > maxItems 21) must fail local schema validation
    const oversizedLayouts = structuredClone(validBundle);
    oversizedLayouts.layouts.push(structuredClone(validBundle.layouts[0]));
    const oversizedLayoutsRes = validateAndroidTokenBundle(oversizedLayouts);
    assert.equal(oversizedLayoutsRes.valid, false);
    assert.ok(
      oversizedLayoutsRes.errors.some((e) => e.includes("maxItems")),
      `Expected maxItems error for oversized layouts, got: ${oversizedLayoutsRes.errors.join(
        "; "
      )}`
    );

    // 7. Oversized palettes array (65 > maxItems 64) must fail local schema validation
    const oversizedPalettes = structuredClone(validBundle);
    oversizedPalettes.palettes.push(structuredClone(validBundle.palettes[0]));
    const oversizedPalettesRes = validateAndroidTokenBundle(oversizedPalettes);
    assert.equal(oversizedPalettesRes.valid, false);
    assert.ok(
      oversizedPalettesRes.errors.some((e) => e.includes("maxItems")),
      `Expected maxItems error for oversized palettes, got: ${oversizedPalettesRes.errors.join(
        "; "
      )}`
    );
  });

  it("supports CLI --out and --validate end-to-end", () => {
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-export-")
    );
    const outFile = path.join(tmpDir, "canonical-tokens.json");
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          path.join(REPO_ROOT, "scripts", "export-android-tokens.mjs"),
          "--out",
          outFile,
          "--validate",
        ],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      assert.match(stdout, /Wrote schema v6 bundle/);
      assert.ok(fs.existsSync(outFile), "Expected output file to be written");

      const parsed = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(parsed.schemaVersion, 6);
      assert.equal(parsed.palettes.length, 64);
      assert.equal(parsed.layouts.length, 21);

      const payloadCore = { ...parsed };
      delete payloadCore.sourceCommit;
      delete payloadCore.contentHash;
      assert.equal(parsed.contentHash, computeContentHash(payloadCore));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
