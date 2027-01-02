import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  LEGACY_V1_V2_SLIDER_TRACK_STYLE_EXCEPTIONS,
  validateBrandSkinContracts,
  validateDeclutterContracts,
  validateFormFactorTokens,
  validateGuardrailContracts,
  validateIconRegistry,
  validateMotionContracts,
  validateSkinContracts,
  validateSkinContractsV2,
  validateWearableComponentStates,
  validateWearableErgonomics,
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
    "skin-contracts.v2.json",
    "skin-contracts-schema.v2.json",
    "declutter-contracts.v1.json",
    "declutter-contracts-schema.v1.json",
    "motion-contracts.v1.json",
    "motion-contracts-schema.v1.json",
    "guardrail-contracts.v1.json",
    "guardrail-contracts-schema.v1.json",
    "form-factor-tokens.v1.json",
    "form-factor-tokens-schema.v1.json",
    "wearable-component-states.v1.json",
    "wearable-component-states-schema.v1.json",
    "wearable-ergonomics.v1.json",
    "wearable-ergonomics-schema.v1.json",
    "wear-companion-tokens.v1.json",
    "wear-companion-tokens-schema.v1.json",
    "layout-variations.json",
    "palette-schema.v2.json",
  ]) {
    fs.copyFileSync(
      path.join(REPO_ROOT, "docs", file),
      path.join(docsDest, file)
    );
  }
  fs.mkdirSync(path.join(docsDest, "shared"), { recursive: true });
  fs.copyFileSync(
    path.join(REPO_ROOT, "docs", "shared", "motionContracts.js"),
    path.join(docsDest, "shared", "motionContracts.js")
  );
  fs.copyFileSync(
    path.join(REPO_ROOT, "docs", "shared", "look.js"),
    path.join(docsDest, "shared", "look.js")
  );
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
    assert.ok(result.icons.counts.totalIcons >= 320);
    assert.ok(result.icons.counts.directReactIcons >= 84);
    assert.equal(
      result.icons.counts.appleSfSymbols,
      result.icons.counts.totalIcons
    );
    assert.ok(result.icons.counts.wearableIcons >= 20);
    assert.equal(result.icons.counts.androidDrawables, 42);
    assert.equal(result.skins.counts.shaders, 2);
    assert.equal(result.skins.counts.navChrome, 21);
    assert.equal(result.skins.counts.chromeEnumValues, 152);
    assert.equal(result.skins.counts.surfaceTreatments, 5);
    assert.equal(result.skinsV2.counts.navChrome, 21);
    assert.equal(result.skinsV2.counts.controlVariants, 97);
    assert.equal(result.skinsV2.counts.chamferModes, 3);
    assert.equal(result.declutter.counts.contracts, 25);
    assert.equal(result.declutter.counts.soundControlsCollapsedSections, 8);
    assert.equal(result.declutter.counts.worldAoCollapsedSections, 4);
    assert.equal(result.declutter.counts.routinesCollapsedSections, 4);
    assert.equal(result.declutter.counts.phototoolsCollapsedSections, 4);
    assert.equal(result.declutter.counts.quickPrefsDeveloperOnlyKeys, 4);
    assert.equal(result.declutter.counts.vehicleHudWrappingRows, 2);
    assert.equal(result.declutter.counts.friendDetailSections, 6);
    assert.equal(result.declutter.counts.groupNotificationRuleSections, 4);
    assert.equal(result.declutter.counts.eventDetailOverflowActions, 4);
    assert.equal(
      result.declutter.counts.merchantReplyTemplateOverflowActions,
      4
    );
    assert.equal(result.declutter.counts.moreHubCategories, 3);
    assert.equal(result.motion.counts.profiles, 3);
    assert.equal(result.motion.counts.reducedMotionRules, 4);
    assert.equal(result.declutter.counts.eepEditorGroups, 6);
    assert.equal(result.skinsV2.counts.bannerTones, 5);
    assert.equal(result.skinsV2.counts.bevelSurfaces, 5);
    assert.equal(result.guardrails.counts.ruleCategories, 7);
    assert.equal(result.guardrails.counts.appleDirectionalSymbols, 5);
    assert.equal(result.guardrails.counts.appleRequiredLocales, 11);
    assert.equal(result.formFactors.counts.wearPaletteTokens, 15);
    assert.ok(result.formFactors.counts.wearContrastPairsChecked >= 14);
    assert.equal(result.formFactors.counts.macOsDetachableWindows, 4);
    assert.equal(result.wearablePalettes.counts.palettes, 64);
    assert.equal(result.wearablePalettes.counts.lightPalettes, 17);
    assert.ok(result.declutter.counts.parcelEstateAdminSections >= 16);
    assert.ok(result.declutter.counts.parcelEstateDangerSections >= 3);
    assert.equal(result.declutter.counts.areaSearchSections, 9);
    assert.equal(result.wearableStates.counts.screens, 10);
    assert.equal(result.wearableStates.counts.semanticRoles, 4);
    assert.equal(result.wearableStates.counts.freshnessTiers, 3);
    assert.equal(result.wearableStates.counts.bidiSlots, 7);
    assert.equal(result.wearable.counts.overviewSections, 3);
    assert.ok(result.wearable.counts.overviewActions >= 14);
    assert.equal(result.wearable.counts.complicationStates, 3);
    assert.ok(result.wearable.counts.tileQuickActions >= 4);
    assert.equal(result.wear.counts.resolvedPaletteProperties, 27);
    assert.equal(result.wear.counts.spacingTokens, 8);
    assert.equal(result.wear.counts.auditedPalettes, 64);
  });

  it("fails when an icon entry omits appleSfSymbol or conflicts with mirrorInRtl=false", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      delete reg.icons[0].appleSfSymbol;
      const nonMirrored = reg.icons.find(
        (i) => i.strokeGuidance?.mirrorInRtl === false
      );
      nonMirrored.appleSfSymbol.requiresExplicitRtlFlip = true;
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("appleSfSymbol")),
        `Expected appleSfSymbol error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("requiresExplicitRtlFlip=true")),
        `Expected RTL conflict error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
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

  it("fails when a required Wear UI or app drawable is removed from icon-registry.v1.json", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      reg.androidSystemDrawables = reg.androidSystemDrawables.filter(
        (d) =>
          d.fileName !== "ic_wear_chat.xml" &&
          d.fileName !== "ic_qs_pocket_mode.xml"
      );
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("ic_wear_chat.xml")),
        `Expected missing Wear drawable error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("ic_qs_pocket_mode.xml")),
        `Expected missing app drawable error, got: ${result.errors.join("; ")}`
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

  it("fails when any of the 12 Android chrome enum values is removed", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.chromeEnums.RadarRingStyle = skin.chromeEnums.RadarRingStyle.filter(
        (c) => c.name !== "STARGATE_TACTICAL"
      );
      skin.chromeEnums.WorldChatBarChromeStyle =
        skin.chromeEnums.WorldChatBarChromeStyle.filter(
          (c) => c.name !== "STARGATE_FRAME"
        );
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("STARGATE_TACTICAL")),
        `Expected missing STARGATE_TACTICAL error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("STARGATE_FRAME")),
        `Expected missing STARGATE_FRAME error, got: ${result.errors.join(
          "; "
        )}`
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
      declutter.eepEditor.defaultExpandedGroups.push("sunlight_horizon");
      declutter.areaSearchFilters.defaultExpandedSections.push("objectFlags");
      declutter.settingsPanels.subSections.controls.defaultExpandedSections.push(
        "controls_action_wheel"
      );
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
      assert.ok(
        result.errors.some((e) =>
          e.includes('eepEditor group "sunlight_horizon"')
        ),
        `Expected eepEditor overlap error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('areaSearchFilters section "objectFlags"')
        ),
        `Expected areaSearchFilters overlap error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes(
            'settingsPanels.subSections.controls section "controls_action_wheel"'
          )
        ),
        `Expected settingsPanels.subSections.controls overlap error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("accepts optional provenance fields on declutter-contracts.v1.json and rejects buildStudio defaultExpanded mismatch", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const declutterPath = path.join(
        tmpRoot,
        "docs",
        "declutter-contracts.v1.json"
      );
      const declutter = JSON.parse(fs.readFileSync(declutterPath, "utf8"));
      declutter.sourceCommit = "0123456789abcdef0123456789abcdef01234567";
      declutter.contentHash = `sha256:${"a".repeat(64)}`;
      declutter.sourceContentHash = `sha256:${"a".repeat(64)}`;
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));

      const validResult = validateDeclutterContracts(tmpRoot);
      assert.equal(
        validResult.valid,
        true,
        `Expected provenance fields to validate, got: ${validResult.errors.join(
          "; "
        )}`
      );

      declutter.buildStudio.tabs[0].sections[1].defaultExpanded = true;
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));
      const invalidResult = validateDeclutterContracts(tmpRoot);
      assert.equal(invalidResult.valid, false);
      assert.ok(
        invalidResult.errors.some((e) =>
          e.includes("exceeding maxDefaultExpandedSectionsPerTab")
        ),
        `Expected buildStudio maxDefaultExpandedSectionsPerTab error, got: ${invalidResult.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when parcelEstateAdmin danger sections are expanded or overlap with defaultCollapsedSections", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const declutterPath = path.join(
        tmpRoot,
        "docs",
        "declutter-contracts.v1.json"
      );
      const declutter = JSON.parse(fs.readFileSync(declutterPath, "utf8"));
      declutter.parcelEstateAdmin.defaultExpandedSections.push(
        "estate_object_return"
      );
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));

      const result = validateDeclutterContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('parcelEstateAdmin section "estate_object_return"')
        ),
        `Expected parcelEstateAdmin overlap error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes(
            'parcelEstateAdmin danger section "estate_object_return" cannot be in defaultExpandedSections'
          )
        ),
        `Expected parcelEstateAdmin danger error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when soundControls, worldAo, routinesAndRules, phototoolsSubPanels, or vehicleHud invariants are violated", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const declutterPath = path.join(
        tmpRoot,
        "docs",
        "declutter-contracts.v1.json"
      );
      const declutter = JSON.parse(fs.readFileSync(declutterPath, "utf8"));
      declutter.soundControls.defaultExpandedSections.push(
        "ui_sounds_categories"
      );
      declutter.worldAo.alwaysVisibleSections.push("ao_set_management");
      declutter.routinesAndRules.defaultExpandedSections.push(
        "rule_guard_conditions"
      );
      declutter.phototoolsSubPanels.defaultExpandedSections.push(
        "dof_rack_focus"
      );
      declutter.vehicleHud.compactMinWidthDp = 320;
      declutter.vehicleHud.compactMaxWidthDp = 280;
      fs.writeFileSync(declutterPath, JSON.stringify(declutter, null, 2));

      const result = validateDeclutterContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('soundControls section "ui_sounds_categories"')
        ),
        `Expected soundControls overlap error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('worldAo section "ao_set_management"')
        ),
        `Expected worldAo overlap error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('routinesAndRules section "rule_guard_conditions"')
        ),
        `Expected routinesAndRules overlap error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) =>
          e.includes('phototoolsSubPanels section "dof_rack_focus"')
        ),
        `Expected phototoolsSubPanels overlap error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("vehicleHud.compactMinWidthDp")),
        `Expected vehicleHud width bounds error, got: ${result.errors.join(
          "; "
        )}`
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

  it("fails when PresetGroupHeaderIndicator.ART_DECO_DIAMOND is removed", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      skin.chromeEnums.PresetGroupHeaderIndicator =
        skin.chromeEnums.PresetGroupHeaderIndicator.filter(
          (c) => c.name !== "ART_DECO_DIAMOND"
        );
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("PresetGroupHeaderIndicator") &&
            e.includes("ART_DECO_DIAMOND")
        ),
        `Expected missing PresetGroupHeaderIndicator ART_DECO_DIAMOND error, got: ${result.errors.join(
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

  it("validates skin-contracts.v2.json and catches missing banner tones, bevel surfaces, or contrast floors", () => {
    const live = validateSkinContractsV2(REPO_ROOT);
    assert.equal(
      live.valid,
      true,
      `Unexpected v2 errors:\n${live.errors.join("\n")}`
    );

    const tmpRoot = makeTempContractsRepo();
    try {
      const v2Path = path.join(tmpRoot, "docs", "skin-contracts.v2.json");
      const v2 = JSON.parse(fs.readFileSync(v2Path, "utf8"));
      delete v2.inlineStatusBanner.tones.ERROR;
      v2.themeContrastPolicies.macAqua.highContrastTextFloor = 4.5;
      v2.controlSemantics.themedTextFieldErrorPolicy.errorIsColorOnly = true;
      v2.adaptiveLayouts.adaptiveSplitCockpit.wideLayoutMinWidth = 600;
      fs.writeFileSync(v2Path, JSON.stringify(v2, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(result.errors.some((e) => e.includes('tone "ERROR"')));
      assert.ok(result.errors.some((e) => e.includes("highContrastTextFloor")));
      assert.ok(result.errors.some((e) => e.includes("errorIsColorOnly")));
      assert.ok(result.errors.some((e) => e.includes("wideLayoutMinWidth")));
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when themeContrastPolicies.winampClassic regresses below 7.0:1 text or 4.5:1 chrome floors", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const v2Path = path.join(tmpRoot, "docs", "skin-contracts.v2.json");
      const v2 = JSON.parse(fs.readFileSync(v2Path, "utf8"));
      v2.themeContrastPolicies.winampClassic.highContrastTextFloor = 4.5;
      v2.themeContrastPolicies.winampClassic.highContrastChromeFloor = 3;
      fs.writeFileSync(v2Path, JSON.stringify(v2, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes("themeContrastPolicies.winampClassic") &&
            e.includes("7.0:1 text and 4.5:1 chrome")
        ),
        `Expected winampClassic contrast floor error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when docs/shared/motionContracts.js drifts from docs/motion-contracts.v1.json", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const esmPath = path.join(
        tmpRoot,
        "docs",
        "shared",
        "motionContracts.js"
      );
      const content = fs.readFileSync(esmPath, "utf8");
      fs.writeFileSync(
        esmPath,
        content.replace("settleMs: 280", "settleMs: 300")
      );

      const result = validateMotionContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("ESM mirror drifted")),
        `Expected ESM drift error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when REDUCED motion profile has non-zero duration or spring outside bounds", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const jsonPath = path.join(tmpRoot, "docs", "motion-contracts.v1.json");
      const data = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
      data.profiles.REDUCED.settleMs = 50;
      data.profiles.EXPRESSIVE.spring.swiftUiResponseSec = 0.9;
      fs.writeFileSync(jsonPath, JSON.stringify(data, null, 2));

      const result = validateMotionContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes("REDUCED profile settleMs must be 0")
        ),
        `Expected REDUCED settleMs error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("swiftUiResponseSec")),
        `Expected swiftUiResponseSec bounds error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a Wear OS foreground token drops below 4.5:1 WCAG AA contrast against #171A21 or #000000", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const ffPath = path.join(tmpRoot, "docs", "form-factor-tokens.v1.json");
      const ff = JSON.parse(fs.readFileSync(ffPath, "utf8"));
      const online = ff.wearOs.palette.find((t) => t.name === "online");
      // #445566 has ~2.1:1 contrast against #171A21 and ~2.6:1 against #000000
      online.hex = "#445566";
      online.argb = "0xFF445566";
      fs.writeFileSync(ffPath, JSON.stringify(ff, null, 2));

      const result = validateFormFactorTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('Wear OS foreground token "online"') &&
            e.includes("cardSurface") &&
            e.includes("#171A21")
        ),
        `Expected #171A21 contrast error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('Wear OS foreground token "online"') &&
            e.includes("tileBackground") &&
            e.includes("#000000")
        ),
        `Expected #000000 contrast error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a Wear OS foreground token passes #000000 but drops below 4.5:1 against #171A21", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const ffPath = path.join(tmpRoot, "docs", "form-factor-tokens.v1.json");
      const ff = JSON.parse(fs.readFileSync(ffPath, "utf8"));
      const offline = ff.wearOs.palette.find((t) => t.name === "offline");
      // #767676 has 4.54:1 against #000000 but only ~3.77:1 against #171A21
      offline.hex = "#767676";
      offline.argb = "0xFF767676";
      fs.writeFileSync(ffPath, JSON.stringify(ff, null, 2));

      const result = validateFormFactorTokens(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('Wear OS foreground token "offline"') &&
            e.includes("cardSurface")
        ),
        `Expected #171A21 cardSurface contrast error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when guardrail-contracts.v1.json has an inline marker missing the canonical Android prefix", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const grPath = path.join(tmpRoot, "docs", "guardrail-contracts.v1.json");
      const gr = JSON.parse(fs.readFileSync(grPath, "utf8"));
      gr.exemptionCommentPrefixes.android.inlineMarkers.hardcoded_color =
        "bad-prefix-hardcoded-color";
      fs.writeFileSync(grPath, JSON.stringify(gr, null, 2));

      const result = validateGuardrailContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("guardrail-allow-")),
        `Expected prefix mismatch error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
  it("fails when a shader uniform references an undefined palette colorRole", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      const uHighlight = skin.shaders.FRUTIGER_AERO_GLOSS_AGSL.uniforms.find(
        (u) => u.name === "uHighlight"
      );
      uHighlight.colorRole = "specularHighlight";
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('undefined colorRole "specularHighlight"')
        ),
        `Expected undefined colorRole error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a navChrome entry omits a chrome enum binding or references an unknown enum value", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinPath = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
      const lcars = skin.navChrome.find((n) => n.name === "LCARS_SPLIT_FRAME");
      delete lcars.sliderTrackStyle;
      lcars.previewCardChrome = "NON_EXISTENT_CHROME";
      fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("sliderTrackStyle")),
        `Expected missing sliderTrackStyle error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("NON_EXISTENT_CHROME")),
        `Expected unknown previewCardChrome error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when docs/shared/look.js is missing a React style map entry for a chrome enum value", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const lookPath = path.join(tmpRoot, "docs", "shared", "look.js");
      const source = fs.readFileSync(lookPath, "utf8");
      const mutated = source.replace(
        "  LCARS_ELBOW: (V) => {",
        "  LCARS_ELBOW_RENAMED: (V) => {"
      );
      fs.writeFileSync(lookPath, mutated);

      const result = validateSkinContracts(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("LoginHeaderStyle.LCARS_ELBOW")),
        `Expected missing React style map entry error, got: ${result.errors.join(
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

  it("fails when an icon is missing or has an invalid appleSfSymbol mapping", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      delete reg.icons[0].appleSfSymbol;
      reg.icons[1].appleSfSymbol.name = "INVALID SYMBOL!";
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("missing appleSfSymbol")),
        `Expected missing appleSfSymbol error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("invalid appleSfSymbol.name")),
        `Expected invalid appleSfSymbol.name error, got: ${result.errors.join(
          "; "
        )}`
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

  it("fails when an icon entry has an out-of-range wearable.opticalSizeDp", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
      const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
      const chatIcon = reg.icons.find((i) => i.key === "comms.chat");
      chatIcon.wearable.opticalSizeDp = 24;
      fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("opticalSizeDp")),
        `Expected wearable.opticalSizeDp error, got: ${result.errors.join(
          "; "
        )}`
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

  it("fails when wearable-ergonomics.v1.json references unknown icons, ineligible complication icons, redundant Back buttons, or launcher tile preview", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearPath = path.join(
        tmpRoot,
        "docs",
        "wearable-ergonomics.v1.json"
      );
      const wear = JSON.parse(fs.readFileSync(wearPath, "utf8"));
      wear.navigation.allowRedundantBackButton = true;
      wear.overviewGroups.sections[0].items[0].iconKey = "nonexistent.icon";
      const unreadIm = wear.complications.states.find(
        (s) => s.state === "unread_im"
      );
      unreadIm.deepLinkRoute = "OVERVIEW";
      unreadIm.iconKey = "media.camera";
      wear.tilePreview.previewDrawableResource = "ic_launcher_foreground";
      fs.writeFileSync(wearPath, JSON.stringify(wear, null, 2));

      const result = validateWearableErgonomics(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes("navigation.allowRedundantBackButton")
        ),
        `Expected allowRedundantBackButton error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("nonexistent.icon")),
        `Expected unknown icon error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes('deepLinkRoute "IM"')),
        `Expected unread_im deepLinkRoute error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("complicationEligible")),
        `Expected complicationEligible error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("ic_launcher_foreground")),
        `Expected launcher icon reuse error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("validates live docs/skin-contracts.v2.json with all 97 control variants and 21 packs", () => {
    const result = validateSkinContractsV2(REPO_ROOT);
    assert.equal(
      result.valid,
      true,
      `Unexpected v2 errors:\n${result.errors.join("\n")}`
    );
    assert.equal(result.counts.navChrome, 21);
    assert.equal(result.counts.controlVariants, 97);
    assert.equal(result.counts.chamferModes, 3);
    assert.equal(result.counts.shaders, 2);
    assert.equal(result.counts.surfaceTreatments, 5);
  });

  it("fails v2 validation when a control variant, chamferMode, or LIQUID_GLASS high-contrast downgrade is broken", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const skinV2Path = path.join(tmpRoot, "docs", "skin-contracts.v2.json");
      const skinV2 = JSON.parse(fs.readFileSync(skinV2Path, "utf8"));
      skinV2.chromeEnums.SkinProgressStyle =
        skinV2.chromeEnums.SkinProgressStyle.filter(
          (e) => e.name !== "CHAMFERED_HUD"
        );
      const cyberpunk = skinV2.navChrome.find((n) => n.name === "CYBERPUNK");
      cyberpunk.chamferMode = "NONE";
      const liquidGlass = skinV2.navChrome.find(
        (n) => n.name === "LIQUID_GLASS"
      );
      delete liquidGlass.highContrastControlProfile;
      skinV2.controlBorderFloorPolicy.controlOverrides.editorialRadio.selectedMinWidthDp = 1.0;
      skinV2.searchInputPreset.submitAction = "done";
      fs.writeFileSync(skinV2Path, JSON.stringify(skinV2, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) => e.includes("CHAMFERED_HUD")),
        `Expected missing CHAMFERED_HUD error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("CYBERPUNK")),
        `Expected CYBERPUNK chamferMode error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("LIQUID_GLASS")),
        `Expected LIQUID_GLASS highContrastControlProfile error, got: ${result.errors.join(
          "; "
        )}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("selectedMinWidthDp")),
        `Expected editorialRadio floor error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some((e) => e.includes("searchInputPreset")),
        `Expected searchInputPreset error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when any of the 4 dynamic icons (check-circle, corner-up-left, dot, volume-1) is removed from icon-registry.v1.json", () => {
    for (const iconName of [
      "check-circle",
      "corner-up-left",
      "dot",
      "volume-1",
    ]) {
      const tmpRoot = makeTempContractsRepo();
      try {
        const regPath = path.join(tmpRoot, "docs", "icon-registry.v1.json");
        const reg = JSON.parse(fs.readFileSync(regPath, "utf8"));
        reg.icons = reg.icons.filter((i) => i.lucide !== iconName);
        fs.writeFileSync(regPath, JSON.stringify(reg, null, 2));

        const result = validateIconRegistry(tmpRoot);
        assert.equal(result.valid, false, `Expected failure for ${iconName}`);
        assert.ok(
          result.errors.some((e) =>
            e.includes(`unmapped Lucide icon "${iconName}"`)
          ),
          `Expected unmapped icon error for "${iconName}", got: ${result.errors.join(
            "; "
          )}`
        );
      } finally {
        fs.rmSync(tmpRoot, { recursive: true, force: true });
      }
    }
  });

  it("fails when an unmapped icon appears in a ternary JSX prop, helper variable, custom object property, or logical fallback", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const fixturePath = path.join(
        tmpRoot,
        "docs",
        "react",
        "src",
        "components",
        "DynamicIconFixture.tsx"
      );
      fs.writeFileSync(
        fixturePath,
        `export function DynamicIconFixture({ active, status, custom }: { active: boolean; status: string; custom?: { icon?: string } }) {
  const volumeIcon = status === "low" ? "unmapped-helper-icon" : "volume-2";
  const rows = [{ chev: active ? "chevron-down" : "unmapped-chev-icon" }];
  return (
    <div>
      <Icon name={active ? "check" : "unmapped-ternary-icon"} size={16} />
      <Icon name={volumeIcon} size={16} />
      <Icon name={rows[0].chev} size={16} />
      <Icon name={custom?.icon || "unmapped-fallback-icon"} size={16} />
    </div>
  );
}
`
      );

      const result = validateIconRegistry(tmpRoot);
      assert.equal(result.valid, false);
      for (const expectedIcon of [
        "unmapped-ternary-icon",
        "unmapped-helper-icon",
        "unmapped-chev-icon",
        "unmapped-fallback-icon",
      ]) {
        assert.ok(
          result.errors.some((e) =>
            e.includes(`unmapped Lucide icon "${expectedIcon}"`)
          ),
          `Expected unmapped icon error for "${expectedIcon}", got: ${result.errors.join(
            "; "
          )}`
        );
      }
      assert.equal(
        result.errors.some((e) => e.includes('unmapped Lucide icon "low"')),
        false,
        "Should not extract condition string literals from ternary tests"
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("ignores unmapped fixture icons in *.test.* files and __tests__ directories", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const testFilePath = path.join(
        tmpRoot,
        "docs",
        "react",
        "src",
        "components",
        "FixtureIcon.test.jsx"
      );
      const testsDir = path.join(tmpRoot, "docs", "react", "src", "__tests__");
      fs.mkdirSync(testsDir, { recursive: true });
      fs.writeFileSync(
        testFilePath,
        `export const T = () => <Icon name="fixture-ignored-test-icon" />;`
      );
      fs.writeFileSync(
        path.join(testsDir, "IconFixture.jsx"),
        `export const U = () => <Icon name="fixture-ignored-dir-icon" />;`
      );

      const result = validateIconRegistry(tmpRoot);
      assert.equal(
        result.valid,
        true,
        `Expected test files to be ignored, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a wearable companion sub-screen omits offline gating", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearablePath = path.join(
        tmpRoot,
        "docs",
        "wearable-component-states.v1.json"
      );
      const wearable = JSON.parse(fs.readFileSync(wearablePath, "utf8"));
      const radar = wearable.connectionStates.screens.find(
        (s) => s.screen === "Radar"
      );
      radar.showDisconnectedHintWhenOffline = false;
      radar.disableMutationsWhenOffline = false;
      fs.writeFileSync(wearablePath, JSON.stringify(wearable, null, 2));

      const result = validateWearableComponentStates(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('mutating screen "Radar"') &&
            e.includes("showDisconnectedHintWhenOffline")
        ),
        `Expected Radar offline hint error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('mutating screen "Radar"') &&
            e.includes("disableMutationsWhenOffline")
        ),
        `Expected Radar offline mutation gating error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a non-voice wearable action maps to voiceLive", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearablePath = path.join(
        tmpRoot,
        "docs",
        "wearable-component-states.v1.json"
      );
      const wearable = JSON.parse(fs.readFileSync(wearablePath, "utf8"));
      const acceptOffer = wearable.semanticActionTokens.actionBindings.find(
        (b) => b.actionId === "acceptOffer"
      );
      acceptOffer.tokenRole = "voiceLive";
      fs.writeFileSync(wearablePath, JSON.stringify(wearable, null, 2));

      const result = validateWearableComponentStates(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('non-voice action "acceptOffer"') &&
            e.includes("voiceLive")
        ),
        `Expected voiceLive misuse error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when wearable snapshot freshness thresholds are unordered", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearablePath = path.join(
        tmpRoot,
        "docs",
        "wearable-component-states.v1.json"
      );
      const wearable = JSON.parse(fs.readFileSync(wearablePath, "utf8"));
      const agingTier = wearable.snapshotFreshness.tiers.find(
        (t) => t.tier === "aging"
      );
      agingTier.minAgeMs = 15000;
      agingTier.maxAgeMs = 45000;
      fs.writeFileSync(wearablePath, JSON.stringify(wearable, null, 2));

      const result = validateWearableComponentStates(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes("aging tier thresholds (15000..45000)")
        ),
        `Expected unordered freshness threshold error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when a required wearable BiDi dynamic-name slot is omitted", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearablePath = path.join(
        tmpRoot,
        "docs",
        "wearable-component-states.v1.json"
      );
      const wearable = JSON.parse(fs.readFileSync(wearablePath, "utf8"));
      wearable.bidiIsolation.slots = wearable.bidiIsolation.slots.filter(
        (s) => s.slot !== "peerName"
      );
      fs.writeFileSync(wearablePath, JSON.stringify(wearable, null, 2));

      const result = validateWearableComponentStates(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('missing required dynamic-name slot "peerName"')
        ),
        `Expected missing peerName BiDi slot error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when Local Chat or Emotes is omitted or lacks offline gating", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const wearablePath = path.join(
        tmpRoot,
        "docs",
        "wearable-component-states.v1.json"
      );
      const wearable = JSON.parse(fs.readFileSync(wearablePath, "utf8"));
      wearable.connectionStates.screens =
        wearable.connectionStates.screens.filter(
          (s) => s.screen !== "Local Chat"
        );
      const emotes = wearable.connectionStates.screens.find(
        (s) => s.screen === "Emotes"
      );
      emotes.showDisconnectedHintWhenOffline = false;
      emotes.disableMutationsWhenOffline = false;
      fs.writeFileSync(wearablePath, JSON.stringify(wearable, null, 2));

      const result = validateWearableComponentStates(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some((e) =>
          e.includes('missing required companion screen "Local Chat"')
        ),
        `Expected missing Local Chat error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('mutating screen "Emotes"') &&
            e.includes("showDisconnectedHintWhenOffline")
        ),
        `Expected Emotes offline hint error, got: ${result.errors.join("; ")}`
      );
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('mutating screen "Emotes"') &&
            e.includes("disableMutationsWhenOffline")
        ),
        `Expected Emotes offline mutation gating error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when COMPACT_DOCK sliderTrackStyle in v1 disagrees with v2 controlProfile.sliderTrackStyle", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const v1Path = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const v1 = JSON.parse(fs.readFileSync(v1Path, "utf8"));
      const compactDock = v1.navChrome.find((n) => n.name === "COMPACT_DOCK");
      compactDock.sliderTrackStyle = "SHARP";
      fs.writeFileSync(v1Path, JSON.stringify(v1, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('NavChrome "COMPACT_DOCK"') &&
            e.includes('controlProfile.sliderTrackStyle "ROUNDED"') &&
            e.includes('sliderTrackStyle "SHARP"')
        ),
        `Expected COMPACT_DOCK cross-version sliderTrackStyle mismatch error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when WINAMP_CLASSIC sliderTrackStyle in v1 disagrees with v2 controlProfile.sliderTrackStyle", () => {
    assert.equal(
      LEGACY_V1_V2_SLIDER_TRACK_STYLE_EXCEPTIONS.has("WINAMP_CLASSIC"),
      false,
      "WINAMP_CLASSIC must not be exempted from v1/v2 sliderTrackStyle parity"
    );
    assert.deepEqual([...LEGACY_V1_V2_SLIDER_TRACK_STYLE_EXCEPTIONS].sort(), [
      "MAC_AQUA",
      "ORBITAL_HUD",
      "PSP_XMB",
      "WIN95_CLASSIC",
    ]);

    const tmpRoot = makeTempContractsRepo();
    try {
      const v1Path = path.join(tmpRoot, "docs", "skin-contracts.v1.json");
      const v1 = JSON.parse(fs.readFileSync(v1Path, "utf8"));
      const winamp = v1.navChrome.find((n) => n.name === "WINAMP_CLASSIC");
      assert.equal(winamp.sliderTrackStyle, "SHARP");
      winamp.sliderTrackStyle = "TACTILE_GROOVE";
      fs.writeFileSync(v1Path, JSON.stringify(v1, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) =>
            e.includes('NavChrome "WINAMP_CLASSIC"') &&
            e.includes('controlProfile.sliderTrackStyle "SHARP"') &&
            e.includes('sliderTrackStyle "TACTILE_GROOVE"')
        ),
        `Expected WINAMP_CLASSIC cross-version sliderTrackStyle mismatch error, got: ${result.errors.join(
          "; "
        )}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails in both v1 and v2 when REFRACTIVE_GLASS_AGSL omits uDensity, re-adds legacy corner uniforms, or uses physical-pixel fresnelRimMinPx", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      for (const [fileName, validator] of [
        ["skin-contracts.v1.json", validateSkinContracts],
        ["skin-contracts.v2.json", validateSkinContractsV2],
      ]) {
        const skinPath = path.join(tmpRoot, "docs", fileName);
        const skin = JSON.parse(fs.readFileSync(skinPath, "utf8"));
        const shader = skin.shaders.REFRACTIVE_GLASS_AGSL;

        shader.uniforms = shader.uniforms.filter((u) => u.name !== "uDensity");
        shader.uniforms.push(
          {
            name: "uCornerRadius",
            glslType: "float",
            unit: "px",
            min: 0,
            max: 128,
            default: 22,
            description: "Deprecated top corner radius.",
          },
          {
            name: "uBottomCornerRadius",
            glslType: "float",
            unit: "px",
            min: 0,
            max: 128,
            default: 22,
            description: "Deprecated bottom corner radius.",
          }
        );
        delete shader.derivedBounds.fresnelRimMinDp;
        delete shader.derivedBounds.innerRimWidthDp;
        shader.derivedBounds.fresnelRimMinPx = 14;
        fs.writeFileSync(skinPath, JSON.stringify(skin, null, 2));

        const result = validator(tmpRoot);
        assert.equal(result.valid, false);
        assert.ok(
          result.errors.some(
            (e) =>
              e.includes("REFRACTIVE_GLASS_AGSL") &&
              e.includes('missing required uniform "uDensity"')
          ),
          `Expected missing uDensity error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
        assert.ok(
          result.errors.some(
            (e) =>
              e.includes("REFRACTIVE_GLASS_AGSL") &&
              e.includes('removed legacy uniform "uCornerRadius"')
          ),
          `Expected legacy uCornerRadius error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
        assert.ok(
          result.errors.some(
            (e) =>
              e.includes("REFRACTIVE_GLASS_AGSL") &&
              e.includes('removed legacy uniform "uBottomCornerRadius"')
          ),
          `Expected legacy uBottomCornerRadius error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
        assert.ok(
          result.errors.some((e) => e.includes("fresnelRimMinPx")),
          `Expected deprecated fresnelRimMinPx error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
        assert.ok(
          result.errors.some((e) => e.includes("fresnelRimMinDp")),
          `Expected missing fresnelRimMinDp error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
        assert.ok(
          result.errors.some((e) => e.includes("innerRimWidthDp")),
          `Expected missing innerRimWidthDp error for ${fileName}, got: ${result.errors.join(
            "; "
          )}`
        );
      }
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it("fails when REFRACTIVE_GLASS_AGSL uDensity min falls below 1.0", () => {
    const tmpRoot = makeTempContractsRepo();
    try {
      const v2Path = path.join(tmpRoot, "docs", "skin-contracts.v2.json");
      const v2 = JSON.parse(fs.readFileSync(v2Path, "utf8"));
      const uDensity = v2.shaders.REFRACTIVE_GLASS_AGSL.uniforms.find(
        (u) => u.name === "uDensity"
      );
      uDensity.min = 0.5;
      fs.writeFileSync(v2Path, JSON.stringify(v2, null, 2));

      const result = validateSkinContractsV2(tmpRoot);
      assert.equal(result.valid, false);
      assert.ok(
        result.errors.some(
          (e) => e.includes("uDensity") && e.includes("min >= 1.0")
        ),
        `Expected uDensity min >= 1.0 error, got: ${result.errors.join("; ")}`
      );
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
