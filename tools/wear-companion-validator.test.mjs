import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PALETTES } from "../docs/shared/palettes.js";
import {
  contrastRatioHex,
  relativeLuminanceHex,
  resolveWearPalette,
  resolveWearPaletteKey,
  rgbManhattanDelta,
  validateWearCompanionTokens,
} from "./wear-companion-validator.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function makeTempWearRepo() {
  const tmpRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "linkpoint-wear-tokens-test-")
  );
  const docsDest = path.join(tmpRoot, "docs");
  fs.mkdirSync(docsDest, { recursive: true });
  for (const file of [
    "wear-companion-tokens.v1.json",
    "wear-companion-tokens-schema.v1.json",
  ]) {
    fs.copyFileSync(
      path.join(REPO_ROOT, "docs", file),
      path.join(docsDest, file)
    );
  }
  return tmpRoot;
}

describe("Wear OS companion design tokens schema & contrast validator", () => {
  it("validates live docs/wear-companion-tokens.v1.json across all 64 palettes with zero errors", () => {
    const result = validateWearCompanionTokens(REPO_ROOT);
    assert.equal(
      result.valid,
      true,
      `Unexpected errors:\n${result.errors.join("\n")}`
    );
    assert.equal(result.counts.resolvedPaletteProperties, 27);
    assert.equal(result.counts.colorRoles, 26);
    assert.equal(result.counts.spacingTokens, 8);
    assert.equal(result.counts.lightFallbacks, 17);
    assert.equal(result.counts.auditedPalettes, 64);
    assert.equal(result.counts.glanceableScreens, 7);
  });

  it("maps light phone palettes and unknown keys to OLED-safe dark counterparts or cobalt", () => {
    const contract = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "wear-companion-tokens.v1.json"),
        "utf8"
      )
    );
    const pr = contract.paletteResolution;

    assert.equal(
      resolveWearPaletteKey("material_design", pr),
      "material_design_dark"
    );
    assert.equal(
      resolveWearPaletteKey("liquid_glass", pr),
      "liquid_glass_dark"
    );
    assert.equal(resolveWearPaletteKey("pipboy_manual", pr), "pipboy_green");
    assert.equal(resolveWearPaletteKey("aero", pr), "aero_aurora");
    assert.equal(resolveWearPaletteKey("liquid_sky", pr), "aurora");
    assert.equal(resolveWearPaletteKey("paper", pr), "cobalt");
    assert.equal(resolveWearPaletteKey("", pr), "cobalt");
    assert.equal(resolveWearPaletteKey("nonexistent_theme_key", pr), "cobalt");
  });

  it("enforces OLED luminance caps, AWAY/BUSY visual distinction, and WCAG 2.1 AA contrast for every palette", () => {
    const contract = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, "docs", "wear-companion-tokens.v1.json"),
        "utf8"
      )
    );
    const pr = contract.paletteResolution;

    for (const key of Object.keys(PALETTES)) {
      const resolved = resolveWearPalette(key, pr, PALETTES);
      assert.equal(resolved.tileBackground, "#000000");
      assert.ok(
        relativeLuminanceHex(resolved.cardSurface) <=
          pr.luminanceCaps.maxCardLuminance + 1e-6,
        `${key}: cardSurface luminance exceeded cap`
      );
      assert.ok(
        relativeLuminanceHex(resolved.chipSurface) <=
          pr.luminanceCaps.maxChipLuminance + 1e-6,
        `${key}: chipSurface luminance exceeded cap`
      );
      assert.ok(
        rgbManhattanDelta(resolved.away, resolved.busy) >=
          pr.awayBusyDistinction.minRgbManhattanDelta,
        `${key}: AWAY and BUSY must differ by >= 48 RGB Manhattan delta`
      );
      assert.ok(
        contrastRatioHex(resolved.textPrimary, resolved.cardSurface) >= 4.5,
        `${key}: textPrimary on cardSurface must meet WCAG 2.1 AA`
      );
    }
  });

  it("fails when a required spacing token is removed or invalid", () => {
    const tmpRoot = makeTempWearRepo();
    try {
      const dataPath = path.join(
        tmpRoot,
        "docs",
        "wear-companion-tokens.v1.json"
      );
      const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
      data.spacingTokens.tokens = data.spacingTokens.tokens.filter(
        (t) => t.name !== "TilePillCornerRadius"
      );
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

      const result = validateWearCompanionTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("TilePillCornerRadius")),
        `Expected TilePillCornerRadius error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when defaultResolvedPalette drifts from resolved Cobalt values", () => {
    const tmpRoot = makeTempWearRepo();
    try {
      const dataPath = path.join(
        tmpRoot,
        "docs",
        "wear-companion-tokens.v1.json"
      );
      const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
      data.paletteResolution.defaultResolvedPalette.away = "#FFFFFF";
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

      const result = validateWearCompanionTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("defaultResolvedPalette.away")),
        `Expected defaultResolvedPalette.away drift error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when wearComposeM3 and wearProtoLayoutM3 color-scheme mappings diverge", () => {
    const tmpRoot = makeTempWearRepo();
    try {
      const dataPath = path.join(
        tmpRoot,
        "docs",
        "wear-companion-tokens.v1.json"
      );
      const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
      data.paletteResolution.colorSchemeMappings.wearProtoLayoutM3.tertiary =
        "busy";
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

      const result = validateWearCompanionTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("colorSchemeMappings drift") && e.includes("tertiary")
        ),
        `Expected colorSchemeMappings drift error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when luminance caps or contrast rules violate schema bounds", () => {
    const tmpRoot = makeTempWearRepo();
    try {
      const dataPath = path.join(
        tmpRoot,
        "docs",
        "wear-companion-tokens.v1.json"
      );
      const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));
      data.paletteResolution.luminanceCaps.maxCardLuminance = 0.25;
      data.paletteResolution.contrastRules.minAaContrast = 3.0;
      fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));

      const result = validateWearCompanionTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("maxCardLuminance")),
        `Expected maxCardLuminance error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("minAaContrast")),
        `Expected minAaContrast error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
