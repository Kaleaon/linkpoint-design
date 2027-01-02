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
  COLOR_SCHEME_OVERRIDE_KEYS,
  MEASURE_CH_TO_DP,
  PALETTE_COLOR_KEYS,
  SCHEMA_ID,
  SCHEMA_VERSION,
  SOURCE_URL,
  SURFACE_TOKEN_KEYS,
  VALID_FONT_TOKENS,
  VALID_NAV_CHROMES,
  VALID_SLIDER_TRACK_STYLES,
  VALID_LOGIN_HEADER_STYLES,
  VALID_PREVIEW_CARD_CHROMES,
  VALID_SHADOW_POLICIES,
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
      assert.equal(typeof exported.colorScheme, "object");
      assert.notEqual(exported.colorScheme, null);
      assert.equal(COLOR_SCHEME_OVERRIDE_KEYS.length, 12);
      assert.deepEqual(
        Object.keys(exported.colorScheme),
        COLOR_SCHEME_OVERRIDE_KEYS,
        `Palette "${paletteKey}" must export all 12 canonical colorScheme override keys`
      );
      for (const roleKey of COLOR_SCHEME_OVERRIDE_KEYS) {
        assert.match(
          exported.colorScheme[roleKey],
          /^#[0-9A-Fa-f]{6}$/,
          `Palette "${paletteKey}" invalid colorScheme.${roleKey}`
        );
      }
    }

    // Verify exact canonical M3 light & dark colorScheme overrides from docs/*.json
    const materialLight = exportedByKey.get("material_design");
    assert.equal(materialLight.colors.ok, "#196B37");
    assert.equal(materialLight.colors.onok, "#FFFFFF");
    assert.notEqual(
      materialLight.colors.ok.toUpperCase(),
      materialLight.colors.pri.toUpperCase(),
      "material_design ok token must be a distinct green hue rather than primary purple"
    );
    assert.deepEqual(materialLight.colorScheme, {
      secondaryContainer: "#CAC7D2",
      onSecondaryContainer: "#21005D",
      onTertiary: "#FFFFFF",
      tertiaryContainer: "#DBC8CE",
      onTertiaryContainer: "#21005D",
      errorContainer: "#FFDAD6",
      onErrorContainer: "#410002",
      surfaceVariant: "#E7E0EC",
      outline: "#877A93",
      inverseSurface: "#1D1B20",
      inverseOnSurface: "#FEF7FF",
      inversePrimary: "#EADDFF",
    });

    const materialDark = exportedByKey.get("material_design_dark");
    assert.equal(materialDark.colors.ok, "#6CE094");
    assert.equal(materialDark.colors.onok, "#1F1F1F");
    assert.notEqual(
      materialDark.colors.ok.toUpperCase(),
      materialDark.colors.pri.toUpperCase(),
      "material_design_dark ok token must be a distinct green hue rather than primary purple"
    );
    assert.deepEqual(materialDark.colorScheme, {
      secondaryContainer: "#4C3B68",
      onSecondaryContainer: "#FFFFFF",
      onTertiary: "#1F1F1F",
      tertiaryContainer: "#B8305B",
      onTertiaryContainer: "#FFFFFF",
      errorContainer: "#93000A",
      onErrorContainer: "#FFDAD6",
      surfaceVariant: "#49454F",
      outline: "#A7A3AE",
      inverseSurface: "#E6E0E9",
      inverseOnSurface: "#141218",
      inversePrimary: "#4F378B",
    });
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

    // 8. Missing top-level desktopAdaptation must fail schema v6 validation
    const missingDesktopAdaptation = structuredClone(validBundle);
    delete missingDesktopAdaptation.desktopAdaptation;
    assert.equal(
      validateAndroidTokenBundle(missingDesktopAdaptation).valid,
      false
    );

    // 9. Legacy navChrome aliases must fail schema v6 validation
    for (const legacyAlias of ["POLISHED", "ORBITAL", "STARGATE", "WINAMP"]) {
      const withLegacyNavChrome = structuredClone(validBundle);
      withLegacyNavChrome.layouts[0].navChrome = legacyAlias;
      assert.equal(
        validateAndroidTokenBundle(withLegacyNavChrome).valid,
        false,
        `Expected legacy navChrome alias "${legacyAlias}" to fail schema v6 validation`
      );
    }

    // 10. Invalid font token or shadowPolicy must fail schema v6 validation
    const badFontToken = structuredClone(validBundle);
    badFontToken.layouts[0].displayFontToken = "COMIC_SANS";
    assert.equal(validateAndroidTokenBundle(badFontToken).valid, false);

    const badShadowPolicy = structuredClone(validBundle);
    badShadowPolicy.layouts[0].shadowPolicy = "DROP_SHADOW";
    assert.equal(validateAndroidTokenBundle(badShadowPolicy).valid, false);
  });

  it("enforces schema v6 enum allowlists, desktopAdaptation, and Winamp Classic parity", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });

    // Top-level desktopAdaptation block required by schema v6
    assert.deepEqual(Object.keys(bundle.desktopAdaptation).sort(), [
      "cameraHud",
      "menuBar",
      "sweep",
      "taskbar",
      "windowChrome",
    ]);

    const legacyNavChromeAliases = new Set([
      "POLISHED",
      "ORBITAL",
      "STARGATE",
      "WINAMP",
    ]);
    const validFontSet = new Set(VALID_FONT_TOKENS);
    const validShadowSet = new Set(VALID_SHADOW_POLICIES);
    const validNavChromeSet = new Set(VALID_NAV_CHROMES);

    for (const layout of bundle.layouts) {
      assert.ok(
        validFontSet.has(layout.displayFontToken),
        `Layout "${layout.canonicalId}" displayFontToken "${layout.displayFontToken}" must be in VALID_FONT_TOKENS`
      );
      assert.ok(
        validFontSet.has(layout.bodyFontToken),
        `Layout "${layout.canonicalId}" bodyFontToken "${layout.bodyFontToken}" must be in VALID_FONT_TOKENS`
      );
      assert.ok(
        validShadowSet.has(layout.shadowPolicy),
        `Layout "${layout.canonicalId}" shadowPolicy "${layout.shadowPolicy}" must be in VALID_SHADOW_POLICIES`
      );
      assert.ok(
        validNavChromeSet.has(layout.navChrome),
        `Layout "${layout.canonicalId}" navChrome "${layout.navChrome}" must be in VALID_NAV_CHROMES`
      );
      assert.equal(
        legacyNavChromeAliases.has(layout.navChrome),
        false,
        `Layout "${layout.canonicalId}" must not emit legacy navChrome alias "${layout.navChrome}"`
      );
      // Preserve legacy displayFontFamily/bodyFontFamily alongside v6 font tokens
      assert.ok(
        typeof layout.displayFontFamily === "string" &&
          layout.displayFontFamily.length > 0
      );
      assert.ok(
        typeof layout.bodyFontFamily === "string" &&
          layout.bodyFontFamily.length > 0
      );
    }

    // Winamp Classic layout contract
    const winampLayout = bundle.layouts.find((l) => l.canonicalId === "winamp");
    assert.ok(winampLayout, "Missing winamp layout");
    assert.equal(winampLayout.navChrome, "WINAMP_CLASSIC");
    assert.equal(winampLayout.displayFontToken, "JETBRAINS_MONO");
    assert.equal(winampLayout.bodyFontToken, "JETBRAINS_MONO");
    assert.equal(winampLayout.look.card, "BEVEL");
    assert.equal(winampLayout.shadowPolicy, "BEVEL");
    assert.equal(LAYOUTS.winamp.look.card, "bevel");
    assert.equal(LAYOUTS.winamp.look.shadowPolicy, "bevel");

    const layoutVariations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "layout-variations.json"),
        "utf8"
      )
    );
    const winampVariation = layoutVariations.layouts.find(
      (entry) => entry.id === "winamp"
    );
    assert.ok(winampVariation, "Missing winamp in docs/layout-variations.json");
    assert.equal(winampVariation.cardLook, "bevel");
    assert.equal(winampVariation.shadowPolicy, "bevel");

    // Winamp Classic palette outline contrast parity (#6B7E9C >= 3.0:1 vs surf and surf2)
    const winampPalette = bundle.palettes.find(
      (p) => p.canonicalId === "winamp_classic"
    );
    assert.ok(winampPalette, "Missing winamp_classic palette");
    assert.equal(winampPalette.colors.outv, "#6B7E9C");

    const winampJson = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "winamp-classic.json"),
        "utf8"
      )
    );
    assert.equal(winampJson.colorScheme.outlineVariant, "#6B7E9C");
    assert.deepEqual(
      winampJson.adaptation.desktopAdaptation,
      winampVariation.desktopAdaptation,
      "docs/winamp-classic.json desktopAdaptation must match docs/layout-variations.json winamp entry"
    );

    const hexToRelLum = (hex) => {
      const rgb = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    const contrastRatio = (a, b) => {
      const l1 = hexToRelLum(a);
      const l2 = hexToRelLum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };
    const vsSurf = contrastRatio(
      winampPalette.colors.outv,
      winampPalette.colors.surf
    );
    const vsSurf2 = contrastRatio(
      winampPalette.colors.outv,
      winampPalette.colors.surf2
    );
    assert.ok(
      vsSurf >= 3.99,
      `Expected winamp_classic outv vs surf >= 4.00:1, got ${vsSurf.toFixed(
        2
      )}:1`
    );
    assert.ok(
      vsSurf2 >= 3.21,
      `Expected winamp_classic outv vs surf2 >= 3.22:1, got ${vsSurf2.toFixed(
        2
      )}:1`
    );
  });

  it("supports CLI --out, --skin-contracts-v2-out, and --validate end-to-end", () => {
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-android-export-")
    );
    const outFile = path.join(tmpDir, "canonical-tokens.json");
    const skinV2OutFile = path.join(tmpDir, "skin-contracts.v2.json");
    try {
      const stdout = execFileSync(
        process.execPath,
        [
          path.join(REPO_ROOT, "scripts", "export-android-tokens.mjs"),
          "--out",
          outFile,
          "--skin-contracts-v2-out",
          skinV2OutFile,
          "--validate",
        ],
        { cwd: REPO_ROOT, encoding: "utf8" }
      );
      assert.match(stdout, /Wrote schema v7 bundle/);
      assert.ok(fs.existsSync(outFile), "Expected output file to be written");
      assert.ok(
        fs.existsSync(skinV2OutFile),
        "Expected skin-contracts.v2.json output file to be written"
      );

      const parsed = JSON.parse(fs.readFileSync(outFile, "utf8"));
      assert.equal(parsed.schemaVersion, 7);
      assert.equal(parsed.palettes.length, 64);
      assert.equal(parsed.layouts.length, 21);
      assert.equal(parsed.densityTokens.minTouchTarget, 48);
      assert.deepEqual(Object.keys(parsed.densityTokens.tiers).sort(), [
        "COMFORTABLE",
        "COMPACT",
        "STANDARD",
      ]);
      assert.equal(parsed.tactileBevel.disabledAlphaScale, 0.38);
      assert.equal(parsed.tactileBevel.highContrastAlphaScale, 0);
      assert.equal(parsed.tactileBevel.normalRimWidth, 1);
      assert.equal(parsed.tactileBevel.highContrastRimWidthFloor, 2);
      assert.equal(parsed.motionContracts.id, "linkpoint-motion-contracts-v1");
      assert.equal(parsed.motionContracts.profiles.STANDARD.settleMs, 280);
      assert.equal(parsed.motionContracts.profiles.EXPRESSIVE.settleMs, 340);
      assert.equal(parsed.motionContracts.profiles.REDUCED.settleMs, 0);
      assert.equal(
        parsed.motionContracts.reducedMotionPolicy.overlay.mode,
        "CROSSFADE"
      );

      const missingMotion = structuredClone(parsed);
      delete missingMotion.motionContracts;
      assert.equal(
        validateAndroidTokenBundle(missingMotion).valid,
        false,
        "Missing motionContracts must fail schema v7 validation"
      );

      const skinV2 = JSON.parse(fs.readFileSync(skinV2OutFile, "utf8"));
      assert.equal(skinV2.schemaVersion, 2);
      assert.match(skinV2.contentHash, /^sha256:[0-9a-f]{64}$/);
      assert.ok(skinV2.sourceCommit);

      const payloadCore = { ...parsed };
      delete payloadCore.sourceCommit;
      delete payloadCore.contentHash;
      assert.equal(parsed.contentHash, computeContentHash(payloadCore));
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("exports all 15 density tokens per tier, layout overrides, and tactile bevel alpha tables", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.schemaVersion, 7);
    assert.equal(bundle.densityTokens.minTouchTarget, 48);
    assert.deepEqual(bundle.densityTokens.compactGapClamp, { min: 4, max: 6 });

    for (const tierName of ["COMPACT", "STANDARD", "COMFORTABLE"]) {
      const tier = bundle.densityTokens.tiers[tierName];
      assert.ok(tier, `Missing tier ${tierName}`);
      assert.equal(
        Object.keys(tier).length,
        15,
        `Tier ${tierName} must have exactly 15 resolved density tokens`
      );
      assert.equal(
        tier.minTouchTarget,
        48,
        `Tier ${tierName} minTouchTarget must be 48`
      );
    }

    assert.deepEqual(Object.keys(bundle.densityTokens.layoutOverrides).sort(), [
      "BOTTOM_TERMINAL",
      "FRUTIGER_AERO",
      "SWISS_GRID",
    ]);
    assert.equal(
      bundle.densityTokens.layoutOverrides.SWISS_GRID.rowVerticalPadding,
      16
    );
    assert.equal(
      bundle.densityTokens.layoutOverrides.SWISS_GRID.sectionSpacing,
      24
    );
    assert.equal(
      bundle.densityTokens.layoutOverrides.FRUTIGER_AERO
        .inheritListSpacingFromGap,
      true
    );
    assert.equal(
      bundle.densityTokens.layoutOverrides.BOTTOM_TERMINAL.microSpacing,
      3
    );

    assert.deepEqual(bundle.tactileBevel.raised.light, {
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.42,
      bottomArc: 0.24,
    });
    assert.deepEqual(bundle.tactileBevel.raised.dark, {
      topSheen: 0.08,
      bottomSheen: 0.12,
      topArc: 0.22,
      bottomArc: 0.34,
    });
    assert.deepEqual(bundle.tactileBevel.sunken.light, {
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.28,
      bottomArc: 0.24,
    });
    assert.deepEqual(bundle.tactileBevel.sunken.dark, {
      topSheen: 0.22,
      bottomSheen: 0.06,
      topArc: 0.4,
      bottomArc: 0.14,
    });
  });

  it("exports per-layout desktopAdaptation for skeuomorph and stargate (plus stargateTelemetry)", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });

    const skeuomorph = bundle.layouts.find(
      (l) => l.canonicalId === "skeuomorph"
    );
    assert.ok(skeuomorph, "Missing skeuomorph layout");
    assert.ok(
      skeuomorph.desktopAdaptation,
      "Expected skeuomorph.desktopAdaptation"
    );
    assert.equal(
      skeuomorph.desktopAdaptation.windowChrome.titleBarHeightDp,
      28
    );
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.panelRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.windowChrome.controlRadiusDp, 10);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.textTransform, "NONE");
    assert.equal(skeuomorph.desktopAdaptation.menuBar.letterSpacingEm, 0.01);
    assert.equal(skeuomorph.desktopAdaptation.menuBar.dropdownRadiusDp, 12);
    assert.equal(skeuomorph.desktopAdaptation.sweep.titleCapRadiusDp, 12);

    const stargate = bundle.layouts.find((l) => l.canonicalId === "stargate");
    assert.ok(stargate, "Missing stargate layout");
    assert.ok(
      stargate.desktopAdaptation,
      "Expected stargate.desktopAdaptation"
    );
    assert.equal(
      stargate.desktopAdaptation.windowChrome.headerStyle,
      "STARGATE_TACTICAL"
    );
    assert.equal(stargate.desktopAdaptation.windowChrome.panelRadiusDp, 6);
    assert.equal(stargate.desktopAdaptation.windowChrome.controlRadiusDp, 4);
    assert.equal(stargate.stargateTelemetry.chevronCount, 7);
    assert.equal(stargate.stargateTelemetry.notchCount, 3);
    assert.equal(stargate.stargateTelemetry.notchWidthDp, 8);
    assert.equal(stargate.stargateTelemetry.headerFullStripMaxWidthDp, 168);
    assert.equal(
      stargate.stargateTelemetry.desktopMenuReadoutBreakpointDp,
      960
    );
  });

  it("keeps win95_classic adaptation and exported desktopAdaptation aligned with retro_os", async () => {
    const win95Doc = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "win95-classic.json"),
        "utf8"
      )
    );
    const retroOsDoc = JSON.parse(
      fs.readFileSync(path.join(REPO_ROOT, "docs", "retro-os.json"), "utf8")
    );
    assert.deepEqual(win95Doc.adaptation, retroOsDoc.adaptation);

    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const win95 = bundle.palettes.find((p) => p.androidKey === "win95_classic");
    const retroOs = bundle.palettes.find((p) => p.androidKey === "retro_os");
    assert.ok(win95, "Missing win95_classic palette");
    assert.ok(retroOs, "Missing retro_os palette");
    assert.deepEqual(win95.desktopAdaptation, retroOs.desktopAdaptation);
    assert.equal(win95.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(win95.desktopAdaptation.windowChrome.titleBarHeightDp, 32);
    assert.equal(win95.desktopAdaptation.windowChrome.panelRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.windowChrome.controlRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.windowChrome.borderWidthDp, 2);
    assert.equal(win95.desktopAdaptation.windowChrome.shadow.blurRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.menuBar.textTransform, "NONE");
    assert.equal(win95.desktopAdaptation.menuBar.letterSpacingEm, 0.02);
    assert.equal(win95.desktopAdaptation.menuBar.dropdownRadiusDp, 0);
    assert.equal(
      win95.desktopAdaptation.menuBar.dropdownShadow.blurRadiusDp,
      0
    );
    assert.equal(win95.desktopAdaptation.taskbar.buttonRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.taskbar.quickChatBorderRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.cameraHud.panelRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.cameraHud.buttonRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.cameraHud.shadow.blurRadiusDp, 0);
    assert.equal(win95.desktopAdaptation.sweep.elbowWidthDp, 28);
    assert.equal(win95.desktopAdaptation.sweep.titleCapRadiusDp, 0);
  });

  it("exports valid sliderTrackStyle, loginHeaderStyle, and previewCardChrome for all 21 layouts matching skin-contracts.v1.json", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const skinContracts = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "skin-contracts.v1.json"),
        "utf8"
      )
    );
    const navChromeByName = new Map(
      skinContracts.navChrome.map((entry) => [entry.name, entry])
    );

    assert.equal(bundle.layouts.length, 21);
    for (const layout of bundle.layouts) {
      assert.ok(
        VALID_SLIDER_TRACK_STYLES.includes(layout.sliderTrackStyle),
        `Layout "${layout.canonicalId}" invalid sliderTrackStyle: ${layout.sliderTrackStyle}`
      );
      assert.ok(
        VALID_LOGIN_HEADER_STYLES.includes(layout.loginHeaderStyle),
        `Layout "${layout.canonicalId}" invalid loginHeaderStyle: ${layout.loginHeaderStyle}`
      );
      assert.ok(
        VALID_PREVIEW_CARD_CHROMES.includes(layout.previewCardChrome),
        `Layout "${layout.canonicalId}" invalid previewCardChrome: ${layout.previewCardChrome}`
      );

      const contractEntry = navChromeByName.get(layout.navChrome);
      assert.ok(
        contractEntry,
        `Missing skin-contracts navChrome entry for ${layout.navChrome}`
      );
      assert.equal(layout.sliderTrackStyle, contractEntry.sliderTrackStyle);
      assert.equal(layout.loginHeaderStyle, contractEntry.loginHeaderStyle);
      assert.equal(layout.previewCardChrome, contractEntry.previewCardChrome);
    }

    const winampLayout = bundle.layouts.find((l) => l.canonicalId === "winamp");
    assert.ok(winampLayout, 'Missing exported layout "winamp"');
    assert.equal(winampLayout.sliderTrackStyle, "SHARP");
  });

  it("derives shadowPolicy from docs/layout-variations.json across all 21 layouts and rejects mismatches", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const layoutVariations = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "layout-variations.json"),
        "utf8"
      )
    );
    const expectedById = new Map(
      layoutVariations.layouts.map((entry) => [
        entry.id,
        String(entry.shadowPolicy).toUpperCase(),
      ])
    );

    assert.equal(bundle.layouts.length, 21);
    for (const layout of bundle.layouts) {
      assert.equal(
        layout.shadowPolicy,
        expectedById.get(layout.canonicalId),
        `Layout "${layout.canonicalId}" shadowPolicy must match docs/layout-variations.json`
      );
    }

    const pipboyLayout = bundle.layouts.find((l) => l.canonicalId === "pipboy");
    assert.ok(pipboyLayout, "Missing pipboy layout");
    assert.equal(pipboyLayout.shadowPolicy, "ELEVATED");

    // Mutating pipboy shadowPolicy back to NONE must fail validateAndroidTokenBundle
    const mismatchedPipboy = structuredClone(bundle);
    const targetPipboy = mismatchedPipboy.layouts.find(
      (l) => l.canonicalId === "pipboy"
    );
    targetPipboy.shadowPolicy = "NONE";
    const mismatchRes = validateAndroidTokenBundle(mismatchedPipboy);
    assert.equal(mismatchRes.valid, false);
    assert.ok(
      mismatchRes.errors.some(
        (e) =>
          e.includes("layouts[pipboy].shadowPolicy") && e.includes("ELEVATED")
      ),
      `Expected shadowPolicy parity error for pipboy, got: ${mismatchRes.errors.join(
        "; "
      )}`
    );
  });

  it("exports aligned non-generic desktopAdaptation for all nine updated themed variants", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const byId = new Map(bundle.palettes.map((p) => [p.canonicalId, p]));

    // Pip-Boy siblings match pipboy
    const pipboy = byId.get("pipboy");
    for (const key of ["pipboy_blue", "pipboy_white", "pipboy_manual"]) {
      const sibling = byId.get(key);
      assert.ok(sibling, `Missing palette ${key}`);
      assert.deepEqual(sibling.desktopAdaptation, pipboy.desktopAdaptation);
      assert.equal(sibling.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
      assert.equal(
        sibling.desktopAdaptation.windowChrome.headerStyle,
        "TERMINAL_BAR"
      );
      assert.equal(sibling.desktopAdaptation.windowChrome.panelRadiusDp, 2);
      assert.equal(sibling.desktopAdaptation.windowChrome.controlRadiusDp, 2);
    }

    // Terminal sibling matches ink (ink-terminal-modern)
    const ink = byId.get("ink");
    const phosphor = byId.get("phosphor");
    assert.deepEqual(phosphor.desktopAdaptation, ink.desktopAdaptation);
    assert.equal(phosphor.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(
      phosphor.desktopAdaptation.windowChrome.headerStyle,
      "TERMINAL_BAR"
    );
    assert.equal(phosphor.desktopAdaptation.windowChrome.panelRadiusDp, 4);
    assert.equal(phosphor.desktopAdaptation.windowChrome.controlRadiusDp, 4);

    // Press / editorial sibling matches paper (paper-ink)
    const paper = byId.get("paper");
    const parchment = byId.get("parchment");
    assert.deepEqual(parchment.desktopAdaptation, paper.desktopAdaptation);
    assert.equal(parchment.desktopAdaptation.windowChrome.cornerStyle, "QUIET");
    assert.equal(
      parchment.desktopAdaptation.windowChrome.headerStyle,
      "EDITORIAL"
    );
    assert.equal(parchment.desktopAdaptation.windowChrome.panelRadiusDp, 3);
    assert.equal(parchment.desktopAdaptation.windowChrome.controlRadiusDp, 2);

    // Cyberpunk (neo-noir-neon -> noir)
    const noir = byId.get("noir");
    assert.equal(noir.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
    assert.equal(
      noir.desktopAdaptation.windowChrome.headerStyle,
      "GEOMETRIC_STEPPED"
    );
    assert.equal(noir.desktopAdaptation.windowChrome.panelRadiusDp, 0);
    assert.equal(noir.desktopAdaptation.windowChrome.controlRadiusDp, 0);

    // Stargate variants (stargate-destiny, stargate-atlantis, stargate-sg1)
    for (const key of [
      "stargate_destiny",
      "stargate_atlantis",
      "stargate_sg1",
    ]) {
      const sg = byId.get(key);
      assert.ok(sg, `Missing palette ${key}`);
      assert.equal(sg.desktopAdaptation.windowChrome.cornerStyle, "SHARP");
      assert.equal(sg.desktopAdaptation.windowChrome.headerStyle, "STANDARD");
      assert.equal(sg.desktopAdaptation.windowChrome.panelRadiusDp, 6);
      assert.equal(sg.desktopAdaptation.windowChrome.controlRadiusDp, 4);
    }

    // Stargate layout exports per-layout STARGATE_TACTICAL desktopAdaptation and 38 stargateTelemetry tokens
    const stargateLayout = bundle.layouts.find(
      (l) => l.canonicalId === "stargate"
    );
    assert.ok(stargateLayout, "Missing stargate layout");
    assert.equal(
      stargateLayout.desktopAdaptation?.windowChrome?.headerStyle,
      "STARGATE_TACTICAL"
    );
    assert.equal(
      stargateLayout.desktopAdaptation?.windowChrome?.cornerStyle,
      "SHARP"
    );
    assert.equal(
      stargateLayout.desktopAdaptation?.windowChrome?.panelRadiusDp,
      6
    );
    assert.equal(
      stargateLayout.desktopAdaptation?.windowChrome?.controlRadiusDp,
      4
    );
    assert.ok(stargateLayout.stargateTelemetry, "Missing stargateTelemetry");
    assert.equal(Object.keys(stargateLayout.stargateTelemetry).length, 38);
    assert.equal(stargateLayout.stargateTelemetry.chevronCount, 7);
    assert.equal(stargateLayout.stargateTelemetry.notchCount, 3);
    assert.equal(stargateLayout.stargateTelemetry.notchSideAlpha, 0.72);
    assert.equal(
      stargateLayout.stargateTelemetry.desktopMenuReadoutMaxWidthDp,
      224
    );

    // Orbital HUD (cyber-ice -> cyber_ice)
    const cyberIce = byId.get("cyber_ice");
    assert.equal(cyberIce.desktopAdaptation.windowChrome.cornerStyle, "PILL");
    assert.equal(cyberIce.desktopAdaptation.windowChrome.headerStyle, "GLASS");
    assert.equal(cyberIce.desktopAdaptation.windowChrome.panelRadiusDp, 20);
    assert.equal(cyberIce.desktopAdaptation.windowChrome.controlRadiusDp, 14);
  });

  it("maintains full colors.surf2 vs colorScheme.surfaceVariant parity across all 64 exported palettes", async () => {
    const fixedCommit = "0123456789abcdef0123456789abcdef01234567";
    const defaultBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
      includeAndroidOverrides: true,
    });
    const baseBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      sourceCommit: fixedCommit,
      includeAndroidOverrides: false,
    });

    assert.equal(
      serializeAndroidTokenBundle(defaultBundle),
      serializeAndroidTokenBundle(baseBundle),
      "Default export must match base export byte-for-byte with zero active overrides"
    );

    assert.equal(defaultBundle.palettes.length, 64);
    for (const palette of defaultBundle.palettes) {
      assert.equal(
        palette.colors.surf2.toUpperCase(),
        palette.colorScheme.surfaceVariant.toUpperCase(),
        `Palette "${palette.canonicalId}" colors.surf2 (${palette.colors.surf2}) must match colorScheme.surfaceVariant (${palette.colorScheme.surfaceVariant})`
      );
    }

    // Explicitly verify all 15 palettes previously reverted by stale overrides
    const previouslyRevertedIds = [
      "noir",
      "aurora",
      "slateg",
      "solarpunk",
      "stargate_atlantis",
      "cyberv",
      "celestial",
      "frost",
      "parchment",
      "pipboy_blue",
      "pipboy_white",
      "stargate_destiny",
      "liquid_sky",
      "xmb_wave",
      "aqua_pinstripe",
    ];
    const byId = new Map(defaultBundle.palettes.map((p) => [p.canonicalId, p]));
    for (const id of previouslyRevertedIds) {
      const palette = byId.get(id);
      assert.ok(palette, `Missing palette "${id}"`);
      assert.equal(
        palette.colorScheme.surfaceVariant.toUpperCase(),
        PALETTES[id].c.surf2.toUpperCase(),
        `Palette "${id}" colorScheme.surfaceVariant must match canonical palettes.js surf2`
      );
    }
  });

  it("rejects colors.surf2 vs colorScheme.surfaceVariant mismatches and redundant overrides in validation and CLI", async () => {
    const baseBundle = await exportAndroidTokens({
      repoRoot: REPO_ROOT,
      includeAndroidOverrides: false,
    });

    // 1. Direct coherence mismatch fails validateAndroidTokenBundle()
    const mismatched = structuredClone(baseBundle);
    mismatched.palettes[0].colorScheme.surfaceVariant = "#123456";
    const mismatchRes = validateAndroidTokenBundle(mismatched);
    assert.equal(mismatchRes.valid, false);
    assert.ok(
      mismatchRes.errors.some(
        (e) =>
          e.includes(mismatched.palettes[0].canonicalId) &&
          e.includes("colors.surf2") &&
          e.includes("colorScheme.surfaceVariant")
      ),
      `Expected surf2/surfaceVariant mismatch error, got: ${mismatchRes.errors.join(
        "; "
      )}`
    );

    // 2. Documented exception policy allows intentional surfaceVariant deviation
    const documentedOverride = {
      schemaVersion: 6,
      palettes: {
        [mismatched.palettes[0].canonicalId]: {
          colorScheme: { surfaceVariant: "#123456" },
        },
      },
      surfaceVariantExceptions: {
        [mismatched.palettes[0].canonicalId]:
          "Reviewed Android contrast exception",
      },
    };
    const exemptedRes = validateAndroidTokenBundle(mismatched, undefined, {
      baseBundle,
      overrides: documentedOverride,
    });
    assert.equal(
      exemptedRes.valid,
      true,
      `Expected documented exception to pass, got:\n${exemptedRes.errors.join(
        "\n"
      )}`
    );

    // 3. Redundant override fails validateAndroidTokenBundle() when baseBundle + overrides provided
    const redundantOverride = {
      schemaVersion: 6,
      palettes: {
        [baseBundle.palettes[0].canonicalId]: {
          colorScheme: {
            surfaceVariant: baseBundle.palettes[0].colorScheme.surfaceVariant,
          },
        },
      },
    };
    const redundantRes = validateAndroidTokenBundle(baseBundle, undefined, {
      baseBundle,
      overrides: redundantOverride,
    });
    assert.equal(redundantRes.valid, false);
    assert.ok(
      redundantRes.errors.some((e) => e.includes("redundant override")),
      `Expected redundant override error, got: ${redundantRes.errors.join(
        "; "
      )}`
    );

    // 4. CLI --validate exits non-zero on synthetic redundant override and mismatch override
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-override-guardrails-")
    );
    try {
      const redundantFile = path.join(tmpDir, "redundant.json");
      fs.writeFileSync(
        redundantFile,
        JSON.stringify(redundantOverride, null, 2),
        "utf8"
      );
      assert.throws(
        () =>
          execFileSync(
            process.execPath,
            [
              path.join(REPO_ROOT, "scripts", "export-android-tokens.mjs"),
              "--validate",
              "--overrides",
              redundantFile,
            ],
            { cwd: REPO_ROOT, encoding: "utf8", stdio: "pipe" }
          ),
        (err) => err.status !== 0 && /redundant override/i.test(err.stderr)
      );

      const mismatchFile = path.join(tmpDir, "mismatch.json");
      fs.writeFileSync(
        mismatchFile,
        JSON.stringify(
          {
            schemaVersion: 6,
            palettes: {
              noir: { colorScheme: { surfaceVariant: "#1C2130" } },
            },
          },
          null,
          2
        ),
        "utf8"
      );
      assert.throws(
        () =>
          execFileSync(
            process.execPath,
            [
              path.join(REPO_ROOT, "scripts", "export-android-tokens.mjs"),
              "--validate",
              "--overrides",
              mismatchFile,
            ],
            { cwd: REPO_ROOT, encoding: "utf8", stdio: "pipe" }
          ),
        (err) =>
          err.status !== 0 &&
          /noir/.test(err.stderr) &&
          /surfaceVariant/.test(err.stderr)
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("exports per-layout desktopAdaptation on all 21 Android layouts and rejects bundles omitting it", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.layouts.length, 21);
    for (const layout of bundle.layouts) {
      assert.ok(
        layout.desktopAdaptation?.windowChrome,
        `Android layout "${layout.canonicalId}" must include desktopAdaptation`
      );
    }
    const stargate = bundle.layouts.find((l) => l.canonicalId === "stargate");
    assert.equal(
      stargate.desktopAdaptation.windowChrome.headerStyle,
      "STARGATE_TACTICAL"
    );

    const broken = structuredClone(bundle);
    delete broken.layouts[0].desktopAdaptation;
    const validation = validateAndroidTokenBundle(broken);
    assert.equal(
      validation.valid,
      false,
      "Android schema v7 validation must reject layout entry missing desktopAdaptation"
    );
  });

  it("rejects layout parity drift between docs/layout-variations.json and docs/react/src/theme/layouts.js", async () => {
    const tmpDir = fs.mkdtempSync(
      path.join(os.tmpdir(), "linkpoint-layout-parity-")
    );
    try {
      const tmpDocsDir = path.join(tmpDir, "docs");
      fs.mkdirSync(tmpDocsDir, { recursive: true });
      fs.symlinkSync(
        path.join(REPO_ROOT, "docs", "shared"),
        path.join(tmpDocsDir, "shared"),
        "dir"
      );
      fs.symlinkSync(
        path.join(REPO_ROOT, "docs", "react"),
        path.join(tmpDocsDir, "react"),
        "dir"
      );

      const originalVariations = JSON.parse(
        fs.readFileSync(
          path.join(REPO_ROOT, "docs", "layout-variations.json"),
          "utf8"
        )
      );

      const driftCases = [
        { field: "cardLook", value: "box", expectedLayoutField: "look.card" },
        {
          field: "headLook",
          value: "clean",
          expectedLayoutField: "look.head",
        },
        { field: "segLook", value: "pill", expectedLayoutField: "look.seg" },
        { field: "navModel", value: "TILES", expectedLayoutField: "nav" },
      ];

      for (const { field, value, expectedLayoutField } of driftCases) {
        const drifted = structuredClone(originalVariations);
        const winamp = drifted.layouts.find((entry) => entry.id === "winamp");
        assert.ok(winamp, "Missing winamp in docs/layout-variations.json");
        winamp[field] = value;

        fs.writeFileSync(
          path.join(tmpDocsDir, "layout-variations.json"),
          JSON.stringify(drifted, null, 2),
          "utf8"
        );

        await assert.rejects(
          () =>
            exportAndroidTokens({
              repoRoot: tmpDir,
              sourceCommit: "0123456789abcdef0123456789abcdef01234567",
            }),
          new RegExp(
            `Layout "winamp" parity mismatch:.*${field}.*${expectedLayoutField.replace(
              ".",
              "\\."
            )}`
          ),
          `Expected exportAndroidTokens to reject drifted winamp.${field}`
        );
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("exports wearableAdaptation for all 64 palettes with Art Deco OLED bounds, outline contrast, and Ambient AOD guardrails", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.equal(bundle.palettes.length, 64);

    for (const palette of bundle.palettes) {
      const wa = palette.wearableAdaptation;
      assert.ok(
        wa,
        `Palette "${palette.canonicalId}" missing wearableAdaptation`
      );
      assert.equal(wa.oledCanvas, "#000000");
      assert.ok(
        wa.surfaceElevationBounds.minLuminance <=
          wa.surfaceElevationBounds.maxLuminance,
        `Palette "${palette.canonicalId}" has inverted surfaceElevationBounds`
      );
      assert.ok(
        wa.ambientAod.maxOnPixelRatio <= 0.15,
        `Palette "${palette.canonicalId}" exceeds 0.15 AOD maxOnPixelRatio`
      );
      assert.ok(
        wa.ambientAod.minTextContrastRatio >= 4.5,
        `Palette "${palette.canonicalId}" has AOD minTextContrastRatio < 4.5`
      );
    }

    // Verify Art Deco ("deco") exact wearableAdaptation tokens against docs/art-deco.json
    const deco = bundle.palettes.find((p) => p.canonicalId === "deco");
    assert.ok(deco, 'Missing "deco" palette in Android token bundle');
    assert.equal(deco.wearableAdaptation.oledCanvas, "#000000");
    assert.deepEqual(deco.wearableAdaptation.surfaceElevationBounds, {
      minLuminance: 0,
      maxLuminance: 0.06,
      maxSurfaceHex: "#1B150D",
      maxElevationDp: 4,
    });
    assert.equal(deco.wearableAdaptation.darkCounterpartId, null);
    assert.deepEqual(deco.wearableAdaptation.derivedDarkTokens, {
      background: "#000000",
      surface: "#1B150D",
      onSurface: "#FBF0D9",
      primary: "#E8BD38",
      onPrimary: "#171204",
      secondary: "#F7E4B5",
      onSecondary: "#1E1608",
      outline: "#A89572",
    });
    assert.deepEqual(deco.wearableAdaptation.ambientAod, {
      lowBitColorBudget: 4,
      maxOnPixelRatio: 0.15,
      maxLuminance: 0.45,
      textHex: "#B1A999",
      accentHex: "#CBA531",
      minTextContrastRatio: 4.5,
    });

    // Verify Art Deco wearable outline and Ambient AOD WCAG 2.2 AA contrast
    const hexToRelLum = (hex) => {
      const rgb = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    };
    const contrastRatio = (a, b) => {
      const l1 = hexToRelLum(a);
      const l2 = hexToRelLum(b);
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    const decoSurfaceLum = hexToRelLum(
      deco.wearableAdaptation.derivedDarkTokens.surface
    );
    assert.ok(
      decoSurfaceLum <=
        deco.wearableAdaptation.surfaceElevationBounds.maxLuminance,
      `Art Deco wearable surface luminance ${decoSurfaceLum.toFixed(
        4
      )} exceeds 0.06`
    );
    const decoOutlineContrast = contrastRatio(
      deco.wearableAdaptation.derivedDarkTokens.outline,
      deco.wearableAdaptation.derivedDarkTokens.surface
    );
    assert.ok(
      decoOutlineContrast >= 3.0,
      `Art Deco wearable outline contrast ${decoOutlineContrast.toFixed(
        2
      )}:1 < 3.0:1`
    );
    const decoAodTextContrast = contrastRatio(
      deco.wearableAdaptation.ambientAod.textHex,
      "#000000"
    );
    assert.ok(
      decoAodTextContrast >= 4.5,
      `Art Deco AOD textHex contrast ${decoAodTextContrast.toFixed(
        2
      )}:1 < 4.5:1`
    );
    const decoAodAccentContrast = contrastRatio(
      deco.wearableAdaptation.ambientAod.accentHex,
      "#000000"
    );
    assert.ok(
      decoAodAccentContrast >= 4.5,
      `Art Deco AOD accentHex contrast ${decoAodAccentContrast.toFixed(
        2
      )}:1 < 4.5:1`
    );

    // Verify paired light palette preserves darkCounterpartId and null derivedDarkTokens
    const liquidGlass = bundle.palettes.find(
      (p) => p.canonicalId === "liquid_glass"
    );
    assert.ok(liquidGlass, 'Missing "liquid_glass" palette');
    assert.equal(
      liquidGlass.wearableAdaptation.darkCounterpartId,
      "liquid-glass-dark"
    );
    assert.equal(liquidGlass.wearableAdaptation.derivedDarkTokens, null);

    // Schema v7 validation rejects missing wearableAdaptation or burn-in guardrail violations
    const missingWearable = structuredClone(bundle);
    delete missingWearable.palettes[0].wearableAdaptation;
    assert.equal(validateAndroidTokenBundle(missingWearable).valid, false);

    const badAodRatio = structuredClone(bundle);
    badAodRatio.palettes[0].wearableAdaptation.ambientAod.maxOnPixelRatio = 0.25;
    assert.equal(validateAndroidTokenBundle(badAodRatio).valid, false);

    const nonBlackCanvas = structuredClone(bundle);
    nonBlackCanvas.palettes[0].wearableAdaptation.oledCanvas = "#111111";
    assert.equal(validateAndroidTokenBundle(nonBlackCanvas).valid, false);
  });

  it("exports schema v7 stargate.desktopAdaptation (5 keys) and stargate.stargateTelemetry (38 keys) and rejects schema drift", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const stargate = bundle.layouts.find((l) => l.canonicalId === "stargate");
    assert.ok(stargate, "Missing stargate layout in exported bundle");

    assert.ok(
      stargate.desktopAdaptation,
      "Expected stargate.desktopAdaptation to be exported"
    );
    assert.deepEqual(Object.keys(stargate.desktopAdaptation), [
      "windowChrome",
      "menuBar",
      "taskbar",
      "cameraHud",
      "sweep",
    ]);
    assert.equal(
      stargate.desktopAdaptation.windowChrome.headerStyle,
      "STARGATE_TACTICAL"
    );
    assert.equal(stargate.desktopAdaptation.windowChrome.titleBarHeightDp, 26);
    assert.equal(stargate.desktopAdaptation.menuBar.letterSpacingEm, 0.08);
    assert.equal(stargate.desktopAdaptation.sweep.titleCapRadiusDp, 4);

    assert.ok(
      stargate.stargateTelemetry,
      "Expected stargate.stargateTelemetry to be exported"
    );
    assert.equal(Object.keys(stargate.stargateTelemetry).length, 38);
    assert.equal(stargate.stargateTelemetry.chevronCount, 7);
    assert.equal(stargate.stargateTelemetry.notchCount, 3);
    assert.equal(stargate.stargateTelemetry.desktopMenuReadoutMaxWidthDp, 224);

    for (const layout of bundle.layouts) {
      if (layout.canonicalId !== "stargate") {
        assert.equal(
          "stargateTelemetry" in layout,
          false,
          `Unexpected stargateTelemetry on layout "${layout.canonicalId}"`
        );
      }
    }

    const tampered = structuredClone(bundle);
    const tamperedStargate = tampered.layouts.find(
      (l) => l.canonicalId === "stargate"
    );
    delete tamperedStargate.stargateTelemetry.desktopMenuReadoutMaxWidthDp;
    const tamperedResult = validateAndroidTokenBundle(tampered);
    assert.equal(tamperedResult.valid, false);
    assert.ok(
      tamperedResult.errors.some((e) =>
        e.includes("desktopMenuReadoutMaxWidthDp")
      ),
      `Expected missing stargateTelemetry key error, got: ${tamperedResult.errors.join(
        "; "
      )}`
    );
  });

  it("never assigns an own desktopAdaptation property with value undefined on exported layout entries", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    assert.ok(bundle.layouts.length > 0, "Expected exported layouts");
    for (const layout of bundle.layouts) {
      if (Object.prototype.hasOwnProperty.call(layout, "desktopAdaptation")) {
        assert.notEqual(
          layout.desktopAdaptation,
          undefined,
          `Layout "${layout.canonicalId}" must not have an own desktopAdaptation property set to undefined`
        );
        assert.equal(
          typeof layout.desktopAdaptation,
          "object",
          `Layout "${layout.canonicalId}" desktopAdaptation must be an object when present`
        );
        assert.notEqual(
          layout.desktopAdaptation,
          null,
          `Layout "${layout.canonicalId}" desktopAdaptation must not be null`
        );
      }
    }
  });

  it("rejects Android token bundles when any palette foreground token falls below WCAG 2.1 4.5:1 contrast", async () => {
    const bundle = await exportAndroidTokens({ repoRoot: REPO_ROOT });
    const tampered = structuredClone(bundle);
    const forest = tampered.palettes.find((p) => p.canonicalId === "forest");
    forest.colors.ok = "#6A996A";

    const result = validateAndroidTokenBundle(tampered);
    assert.equal(result.valid, false);
    assert.ok(
      result.errors.some((e) =>
        /forest.*colors\.ok \(#6A996A\).*colors\.surf2.*2\.91:1 < 4\.5:1/.test(
          e
        )
      ),
      `Expected WCAG 2.1 contrast failure for forest ok on surf2, got: ${result.errors.join(
        "; "
      )}`
    );
  });
});
