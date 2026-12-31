import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateBrandSkinContracts,
  validateDeclutterContracts,
  validateIconRegistry,
  validateSkinContracts,
  validateWearablePaletteCoverage,
} from "./contracts-validator.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..");

function copyDirRecursive(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === "dist") continue;
      copyDirRecursive(s, d);
    } else {
      fs.copyFileSync(s, d);
    }
  }
}

function makeTempContractsRepo() {
  const tmpRoot = fs.mkdtempSync(
    path.join(os.tmpdir(), "linkpoint-contracts-test-")
  );
  const docsDest = path.join(tmpRoot, "docs");
  fs.mkdirSync(docsDest, { recursive: true });
  for (const file of [
    "icon-registry.v1.json",
    "icon-registry-schema.v1.json",
    "skin-contracts.v1.json",
    "skin-contracts-schema.v1.json",
    "declutter-contracts.v1.json",
    "declutter-contracts-schema.v1.json",
    "wear-companion-tokens.v1.json",
    "wear-companion-tokens-schema.v1.json",
    "layout-variations.json",
  ]) {
    fs.copyFileSync(
      path.join(REPO_ROOT, "docs", file),
      path.join(docsDest, file)
    );
  }
  copyDirRecursive(
    path.join(REPO_ROOT, "docs", "react", "src"),
    path.join(docsDest, "react", "src")
  );
  return tmpRoot;
}

describe("canonical brand, icon, and skin-shader contract validator", () => {
  it("validates live docs/icon-registry.v1.json and docs/skin-contracts.v1.json with zero errors", () => {
    const result = validateBrandSkinContracts(REPO_ROOT);
    assert.equal(
      result.valid,
      true,
      `Unexpected errors:\n${result.errors.join("\n")}`
    );
    assert.ok(result.icons.counts.totalIcons >= 84);
    assert.ok(result.icons.counts.directReactIcons >= 84);
    assert.equal(result.icons.counts.androidDrawables, 10);
    assert.equal(result.skins.counts.shaders, 2);
    assert.equal(result.skins.counts.navChrome, 21);
    assert.equal(result.skins.counts.chromeEnumValues, 44);
    assert.equal(result.skins.counts.surfaceTreatments, 5);
    assert.equal(result.declutter.counts.contracts, 6);
    assert.equal(result.declutter.counts.moreHubCategories, 3);
    assert.equal(result.wearable.counts.palettes, 64);
    assert.equal(result.wearable.counts.lightPalettes, 17);
    assert.equal(result.wear.counts.resolvedPaletteProperties, 27);
    assert.equal(result.wear.counts.spacingTokens, 8);
    assert.equal(result.wear.counts.auditedPalettes, 64);
  });

  it("fails when a Lucide icon used in docs/react/src is missing from icon-registry.v1.json", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      reg.icons = reg.icons.filter((i) => i.lucide !== "message-square");
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('unmapped Lucide icon "message-square"')
        ),
        `Expected unmapped icon error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when an Android system drawable is missing from icon-registry.v1.json", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      reg.androidSystemDrawables = reg.androidSystemDrawables.filter(
        (d) => d.fileName !== "ic_launcher_foreground.xml"
      );
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("ic_launcher_foreground.xml")),
        `Expected missing drawable error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when an AGSL shader uniform default falls outside its canonical min/max bounds", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      const uRefraction = skin.shaders.REFRACTIVE_GLASS_AGSL.uniforms.find(
        (u) => u.name === "uRefraction"
      );
      uRefraction.default = 2.5;
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("uRefraction")),
        `Expected uRefraction bounds error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a required NavChrome or chrome enum value is removed", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.navChrome = skin.navChrome.filter((n) => n.name !== "ORBITAL_HUD");
      skin.chromeEnums.PreviewCardChrome =
        skin.chromeEnums.PreviewCardChrome.filter(
          (c) => c.name !== "LIQUID_GLASS"
        );
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("ORBITAL_HUD")),
        `Expected missing ORBITAL_HUD error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("LIQUID_GLASS")),
        `Expected missing LIQUID_GLASS error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when declutter-contracts.v1.json violates schema or category partition invariants", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const declutterPath = path.join(
        tmpRoot,
        "docs",
        "declutter-contracts.v1.json"
      );
      const declutter = JSON.parse(fs.readFileSync(declutterPath, "utf8"));
      declutter.splitPane.defaultVisible = true;
      declutter.moreHub.defaultExpandedCategories.push("System and Account");
      declutter.voiceBar.hiddenSessionStates.push("connected");
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));

      const result = validateDeclutterContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("splitPane.defaultVisible")),
        `Expected splitPane.defaultVisible error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('moreHub category "System and Account"')
        ),
        `Expected moreHub overlap error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes('voiceBar state "connected"')),
        `Expected voiceBar overlap error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when MAC_AQUA_PINSTRIPE or AQUA_PORCELAIN is removed", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.chromeEnums.PreviewCardChrome =
        skin.chromeEnums.PreviewCardChrome.filter(
          (c) => c.name !== "MAC_AQUA_PINSTRIPE"
        );
      skin.surfaceTreatments = skin.surfaceTreatments.filter(
        (st) => st.name !== "AQUA_PORCELAIN"
      );
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("MAC_AQUA_PINSTRIPE")),
        `Expected missing MAC_AQUA_PINSTRIPE error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("AQUA_PORCELAIN")),
        `Expected missing AQUA_PORCELAIN error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a navChrome entry webCardLook disagrees with docs/layout-variations.json", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      const macAqua = skin.navChrome.find((n) => n.name === "MAC_AQUA");
      macAqua.surfaceTreatment = "GLOSS";
      macAqua.webCardLook = "gloss";
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('NavChrome "MAC_AQUA"') &&
            e.includes('layout "mac_aqua"')
        ),
        `Expected MAC_AQUA layout-variations cardLook mismatch error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when an AGSL shader enables wearable rendering or omits flat-surface fallback", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.shaders.REFRACTIVE_GLASS_AGSL.wearablePolicy.enabledOnWearable = true;
      skin.shaders.FRUTIGER_AERO_GLOSS_AGSL.wearablePolicy.flatSurfaceFallback.canvasColor =
        "#111111";
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("REFRACTIVE_GLASS_AGSL") &&
            e.includes("enabledOnWearable")
        ),
        `Expected unguarded watch shader error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("FRUTIGER_AERO_GLOSS_AGSL") &&
            e.includes("flatSurfaceFallback")
        ),
        `Expected flat-surface fallback error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when skin-contracts.v1.json declares invalid AOD luminance or on-pixel ratios", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.accessibilityGuardrails.wearableAod.maxOnPixelLuminanceRatio = 0.35;
      skin.accessibilityGuardrails.wearableAod.maxRelativeLuminance = 0.9;
      skin.accessibilityGuardrails.wearableAod.minTextContrastRatio = 3.0;
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("maxOnPixelLuminanceRatio")),
        `Expected maxOnPixelLuminanceRatio error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("maxRelativeLuminance")),
        `Expected maxRelativeLuminance error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("minTextContrastRatio")),
        `Expected minTextContrastRatio error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when declutter-contracts.v1.json exposes secondary HUD chrome in ambient AOD mode", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const declutterPath = path.join(
        tmpRoot,
        "docs",
        "declutter-contracts.v1.json"
      );
      const declutter = JSON.parse(fs.readFileSync(declutterPath, "utf8"));
      declutter.wearableHud.ambientAodMode.hideSecondaryHudChrome = false;
      declutter.wearableHud.ambientAodMode.hiddenElements =
        declutter.wearableHud.ambientAodMode.hiddenElements.filter(
          (el) => el !== "VOICE_STATUS"
        );
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));

      const result = validateDeclutterContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("hideSecondaryHudChrome")),
        `Expected hideSecondaryHudChrome error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("VOICE_STATUS")),
        `Expected VOICE_STATUS ambient hide error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails in validateWearablePaletteCoverage when a light palette omits dark mappings", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const bauhausSrc = path.join(REPO_ROOT, "docs", "bauhaus.json");
      const bauhausDest = path.join(tmpRoot, "docs", "bauhaus.json");
      const pal = JSON.parse(fs.readFileSync(bauhausSrc, "utf8"));
      pal.adaptation.wearableAdaptation.darkCounterpartId = null;
      pal.adaptation.wearableAdaptation.derivedDarkTokens = null;
      fs.writeFileSync(bauhausDest, JSON.stringify(pal, null, 2));

      const result = validateWearablePaletteCoverage(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("docs/bauhaus.json") &&
            e.includes("wearableAdaptation[light-mapping]")
        ),
        `Expected missing light-mapping error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
