#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { validateJsonAgainstSchema } from "./v2-schema-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const REQUIRED_ANDROID_DRAWABLES = [
  "ic_launcher_foreground.xml",
  "ic_pip_fullscreen.xml",
  "ic_qs_presence_away.xml",
  "ic_qs_presence_online.xml",
  "ic_qs_voice_mic.xml",
  "ic_qs_voice_mic_off.xml",
  "ic_shortcut_account.xml",
  "ic_shortcut_home.xml",
  "ic_shortcut_landmark.xml",
  "ic_shortcut_upload.xml",
];

export const REQUIRED_NAV_CHROME = [
  "BOTTOM_DOCK",
  "BOTTOM_EDITORIAL",
  "BOTTOM_TERMINAL",
  "BRUTALIST",
  "COMPACT_DOCK",
  "CYBERPUNK",
  "FRUTIGER_AERO",
  "LCARS_SPLIT_FRAME",
  "LEFT_RAIL",
  "LIQUID_GLASS",
  "M3_EXPRESSIVE",
  "MAC_AQUA",
  "ORBITAL_HUD",
  "PIP_BOY",
  "PSP_XMB",
  "SKEUOMORPH",
  "STARGATE_COMMAND",
  "SWISS_GRID",
  "TOP_PIVOT",
  "WIN95_CLASSIC",
  "WINAMP_CLASSIC",
];

export const REQUIRED_SURFACE_TREATMENTS = [
  "STANDARD",
  "BEVEL",
  "GLOSS",
  "FROSTED",
  "AQUA_PORCELAIN",
];

export const NAV_CHROME_TO_LAYOUT_ID = {
  BOTTOM_DOCK: "polished",
  BOTTOM_EDITORIAL: "press",
  BOTTOM_TERMINAL: "terminal",
  BRUTALIST: "brutalist",
  COMPACT_DOCK: "compact",
  CYBERPUNK: "cyberpunk",
  FRUTIGER_AERO: "frutiger_aero",
  LCARS_SPLIT_FRAME: "lcars",
  LEFT_RAIL: "art_deco",
  LIQUID_GLASS: "modern_glass",
  M3_EXPRESSIVE: "material3",
  MAC_AQUA: "mac_aqua",
  ORBITAL_HUD: "orbital",
  PIP_BOY: "pipboy",
  PSP_XMB: "psp_xmb",
  SKEUOMORPH: "skeuomorph",
  STARGATE_COMMAND: "stargate",
  SWISS_GRID: "swiss",
  TOP_PIVOT: "metro",
  WIN95_CLASSIC: "retro_os",
  WINAMP_CLASSIC: "winamp",
};

export const REQUIRED_CHROME_ENUMS = {
  SliderTrackStyle: [
    "ROUNDED",
    "SHARP",
    "HAIRLINE",
    "TACTILE_GROOVE",
    "CHAMFERED",
    "SEGMENTED_BLOCKS",
    "SEGMENTED_PILLS",
  ],
  LoginHeaderStyle: [
    "NONE",
    "LCARS_ELBOW",
    "EDITORIAL_RULES",
    "TERMINAL_BANNER",
    "ORBITAL_BEACON",
    "PIP_BOY_CONSOLE",
    "STARGATE_CHEVRONS",
    "LIQUID_GLASS_PILL",
    "M3_EXPRESSIVE_PILL",
    "WINAMP_DECK",
    "WIN95_TITLEBAR",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_DOT",
    "MAC_AQUA_TITLEBAR",
    "SWISS_GRID_RULE",
    "BRUTALIST_BLOCK",
    "SKEUOMORPH_BEZEL",
    "CYBERPUNK_HUD",
    "DOCK_PILL",
    "COMPACT_STRIP",
    "ART_DECO_RULE",
    "METRO_PIVOT",
  ],
  PreviewCardChrome: [
    "STANDARD",
    "LIQUID_GLASS",
    "BEVEL_3D",
    "FRUTIGER_AERO_GLOSS",
    "SWISS_HAIRLINE",
    "ART_DECO_STEPPED",
    "BRUTALIST_FRAME",
    "SKEUOMORPH_TACTILE",
    "CYBERPUNK_CHAMFER",
    "STARGATE_COMMAND",
    "LCARS_CAP",
    "MAC_AQUA_PINSTRIPE",
    "CRT_TERMINAL",
    "METRO_FLAT",
    "PSP_XMB_FROSTED",
  ],
};

export const REQUIRED_SHADER_UNIFORMS = {
  REFRACTIVE_GLASS_AGSL: [
    "uResolution",
    "uCornerRadius",
    "uBottomCornerRadius",
    "uCornerRadii",
    "uTint",
    "uAccent",
    "uHighlight",
    "uRefraction",
    "uIsLight",
  ],
  FRUTIGER_AERO_GLOSS_AGSL: ["uResolution", "uBase", "uAccent", "uHighlight"],
};

export const REQUIRED_WEARABLE_SCREENS = [
  "Overview",
  "IM Reply",
  "IM Thread",
  "Radar",
  "Offers",
  "Outfits",
  "Routines",
  "Camera",
];

export const REQUIRED_WEARABLE_ACTION_ROLES = [
  { role: "positive", onRoleName: "onPositive" },
  { role: "confirm", onRoleName: "onConfirm" },
  { role: "active", onRoleName: "onActive" },
];

export const FORBIDDEN_WEARABLE_NON_VOICE_TOKENS = ["voiceLive", "onVoiceLive"];

export const REQUIRED_WEARABLE_FRESHNESS_SURFACES = ["Overview", "Tile"];

export const REQUIRED_WEARABLE_FRESHNESS_TIERS = ["fresh", "aging", "stale"];

export const REQUIRED_WEARABLE_BIDI_SLOTS = [
  "peerName",
  "avatar.displayName",
  "activeRoutineName",
  "routine.name",
  "regionName",
  "senderName",
  "outfitName",
];

export function pascalCase(name) {
  return String(name || "").replace(/(^|-)([a-z0-9])/g, (_, __, c) =>
    c.toUpperCase()
  );
}

/**
 * Extracts all Lucide icon names referenced in docs/react/src (excluding tests).
 */
export function collectReactIconNames(reactSrcDir) {
  const direct = new Set();
  const dynamic = new Set();

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (
          entry.name === "node_modules" ||
          entry.name === "dist" ||
          entry.name === "__tests__"
        ) {
          continue;
        }
        walk(full);
      } else if (
        /\.(jsx?|tsx?)$/.test(entry.name) &&
        !/\.test\./.test(entry.name)
      ) {
        const text = fs.readFileSync(full, "utf8");
        for (const m of text.matchAll(
          /<Icon\b[^>]*\bname=["']([a-z0-9-]+)["']/g
        )) {
          direct.add(m[1]);
        }
        for (const m of text.matchAll(/\bicon:\s*["']([a-z0-9-]+)["']/g)) {
          dynamic.add(m[1]);
        }
        for (const m of text.matchAll(/\biconName:\s*["']([a-z0-9-]+)["']/g)) {
          dynamic.add(m[1]);
        }
      }
    }
  }

  walk(reactSrcDir);
  const all = new Set([...direct, ...dynamic]);
  return { direct, dynamic, all };
}

/**
 * Validates docs/icon-registry.v1.json against docs/icon-registry-schema.v1.json
 * and checks parity against docs/react/src and the 10 Android system drawables.
 */
export function validateIconRegistry(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "icon-registry-schema.v1.json");
  const dataPath = path.join(docsDir, "icon-registry.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/icon-registry.v1.json: $schema (${data.$schema}) does not match icon-registry-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/icon-registry.v1.json: ${err}`);
  }

  const seenKeys = new Set();
  const seenLucide = new Set();
  const drawableNames = new Set(
    (data.androidSystemDrawables || []).map((d) => d.resourceName)
  );

  for (const entry of data.icons || []) {
    if (seenKeys.has(entry.key)) {
      errors.push(
        `docs/icon-registry.v1.json: duplicate icon key "${entry.key}"`
      );
    }
    seenKeys.add(entry.key);
    seenLucide.add(entry.lucide);

    const expectedComponent = pascalCase(entry.lucide);
    if (entry.lucideComponent !== expectedComponent) {
      errors.push(
        `docs/icon-registry.v1.json: icon "${entry.lucide}" has lucideComponent "${entry.lucideComponent}", expected "${expectedComponent}"`
      );
    }

    if (
      entry.androidDrawable !== null &&
      !drawableNames.has(entry.androidDrawable)
    ) {
      errors.push(
        `docs/icon-registry.v1.json: icon "${entry.key}" references unknown androidDrawable "${entry.androidDrawable}"`
      );
    }
  }

  // Verify all 10 Android system drawables are registered
  const registeredFiles = new Set();
  for (const drawable of data.androidSystemDrawables || []) {
    if (registeredFiles.has(drawable.fileName)) {
      errors.push(
        `docs/icon-registry.v1.json: duplicate androidSystemDrawable "${drawable.fileName}"`
      );
    }
    registeredFiles.add(drawable.fileName);
    if (`${drawable.resourceName}.xml` !== drawable.fileName) {
      errors.push(
        `docs/icon-registry.v1.json: drawable "${drawable.resourceName}" fileName mismatch ("${drawable.fileName}")`
      );
    }
  }
  for (const reqFile of REQUIRED_ANDROID_DRAWABLES) {
    if (!registeredFiles.has(reqFile)) {
      errors.push(
        `docs/icon-registry.v1.json: missing required Android drawable "${reqFile}"`
      );
    }
  }

  // Verify every Lucide icon used in docs/react/src is mapped
  const reactSrcDir = path.join(docsDir, "react", "src");
  const { direct, all } = collectReactIconNames(reactSrcDir);
  for (const iconName of all) {
    if (!seenLucide.has(iconName)) {
      errors.push(
        `docs/icon-registry.v1.json: unmapped Lucide icon "${iconName}" used in docs/react/src`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      totalIcons: (data.icons || []).length,
      directReactIcons: direct.size,
      androidDrawables: (data.androidSystemDrawables || []).length,
    },
  };
}

/**
 * Validates docs/skin-contracts.v1.json against docs/skin-contracts-schema.v1.json
 * and checks uniform parameter ranges, 21 NavChrome values, 44 chrome enum values,
 * 5 surface treatments, and cardLook parity against docs/layout-variations.json.
 */
export function validateSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "skin-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "skin-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/skin-contracts.v1.json: $schema (${data.$schema}) does not match skin-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/skin-contracts.v1.json: ${err}`);
  }

  // Validate AGSL shaders & uniform parameter ranges
  for (const [shaderId, reqUniforms] of Object.entries(
    REQUIRED_SHADER_UNIFORMS
  )) {
    const shader = data.shaders?.[shaderId];
    if (!shader) {
      errors.push(`docs/skin-contracts.v1.json: missing shader "${shaderId}"`);
      continue;
    }
    const uniformNames = new Set();
    for (const u of shader.uniforms || []) {
      if (uniformNames.has(u.name)) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" has duplicate uniform "${u.name}"`
        );
      }
      uniformNames.add(u.name);
      if (u.glslType === "float") {
        if (
          typeof u.min !== "number" ||
          typeof u.max !== "number" ||
          typeof u.default !== "number" ||
          u.min > u.max ||
          u.default < u.min ||
          u.default > u.max
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid bounds (min=${u.min}, default=${u.default}, max=${u.max})`
          );
        }
      } else if (u.glslType === "float2") {
        if (
          !Array.isArray(u.min) ||
          !Array.isArray(u.default) ||
          u.min.length !== 2 ||
          u.default.length !== 2 ||
          u.default[0] < u.min[0] ||
          u.default[1] < u.min[1]
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid float2 bounds`
          );
        }
      } else if (u.glslType === "float4") {
        if (typeof u.colorRole === "string") {
          if (
            typeof u.alphaMin !== "number" ||
            typeof u.alphaMax !== "number" ||
            u.alphaMin < 0 ||
            u.alphaMax > 1 ||
            u.alphaMin > u.alphaMax
          ) {
            errors.push(
              `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid alpha range (${u.alphaMin}..${u.alphaMax})`
            );
          }
        } else if (
          !Array.isArray(u.min) ||
          !Array.isArray(u.max) ||
          !Array.isArray(u.default) ||
          u.min.length !== 4 ||
          u.max.length !== 4 ||
          u.default.length !== 4 ||
          u.min.some(
            (v, idx) =>
              typeof v !== "number" ||
              typeof u.max[idx] !== "number" ||
              typeof u.default[idx] !== "number" ||
              v > u.max[idx] ||
              u.default[idx] < v ||
              u.default[idx] > u.max[idx]
          )
        ) {
          errors.push(
            `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has invalid float4 bounds`
          );
        }
      } else {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" uniform "${u.name}" has unsupported glslType "${u.glslType}"`
        );
      }
    }
    for (const reqU of reqUniforms) {
      if (!uniformNames.has(reqU)) {
        errors.push(
          `docs/skin-contracts.v1.json: shader "${shaderId}" missing required uniform "${reqU}"`
        );
      }
    }
  }

  // Validate all 5 surface treatments and build allowed webCardLooks map
  const looksByTreatment = new Map();
  const mappedCardLooks = new Set();
  for (const st of data.surfaceTreatments || []) {
    if (looksByTreatment.has(st.name)) {
      errors.push(
        `docs/skin-contracts.v1.json: duplicate surfaceTreatment "${st.name}"`
      );
    }
    const lookSet = new Set(st.webCardLooks || []);
    looksByTreatment.set(st.name, lookSet);
    for (const look of lookSet) {
      mappedCardLooks.add(look);
    }
  }
  for (const reqTreatment of REQUIRED_SURFACE_TREATMENTS) {
    if (!looksByTreatment.has(reqTreatment)) {
      errors.push(
        `docs/skin-contracts.v1.json: missing required surfaceTreatment "${reqTreatment}"`
      );
    }
  }

  // Validate all 21 NavChrome values
  const navNames = new Set();
  const navEntriesByName = new Map();
  for (const entry of data.navChrome || []) {
    if (navNames.has(entry.name)) {
      errors.push(
        `docs/skin-contracts.v1.json: duplicate NavChrome "${entry.name}"`
      );
    }
    navNames.add(entry.name);
    navEntriesByName.set(entry.name, entry);
    const allowedLooks = looksByTreatment.get(entry.surfaceTreatment);
    if (!allowedLooks) {
      errors.push(
        `docs/skin-contracts.v1.json: NavChrome "${entry.name}" references unknown surfaceTreatment "${entry.surfaceTreatment}"`
      );
    } else if (!allowedLooks.has(entry.webCardLook)) {
      errors.push(
        `docs/skin-contracts.v1.json: NavChrome "${entry.name}" webCardLook "${entry.webCardLook}" is not in surfaceTreatments["${entry.surfaceTreatment}"].webCardLooks`
      );
    }
  }
  for (const reqNav of REQUIRED_NAV_CHROME) {
    if (!navNames.has(reqNav)) {
      errors.push(
        `docs/skin-contracts.v1.json: missing required NavChrome "${reqNav}"`
      );
    }
  }

  // Validate all 44 chrome enum values (7 + 22 + 15)
  let chromeEnumTotal = 0;
  for (const [enumName, requiredValues] of Object.entries(
    REQUIRED_CHROME_ENUMS
  )) {
    const entries = data.chromeEnums?.[enumName] || [];
    const seen = new Set();
    for (const e of entries) {
      if (seen.has(e.name)) {
        errors.push(
          `docs/skin-contracts.v1.json: duplicate ${enumName} value "${e.name}"`
        );
      }
      seen.add(e.name);
    }
    for (const reqVal of requiredValues) {
      if (!seen.has(reqVal)) {
        errors.push(
          `docs/skin-contracts.v1.json: missing ${enumName} value "${reqVal}"`
        );
      }
    }
    chromeEnumTotal += seen.size;
  }

  // Verify every cardLook in docs/layout-variations.json is mapped in surfaceTreatments
  // and matches the corresponding navChrome[].webCardLook entry
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  if (fs.existsSync(layoutVariationsPath)) {
    const lv = JSON.parse(fs.readFileSync(layoutVariationsPath, "utf8"));
    const layoutCardLookById = new Map();
    for (const layout of lv.layouts || []) {
      layoutCardLookById.set(layout.id, layout.cardLook);
      if (!mappedCardLooks.has(layout.cardLook)) {
        errors.push(
          `docs/skin-contracts.v1.json: layout "${layout.id}" cardLook "${layout.cardLook}" is not mapped in surfaceTreatments`
        );
      }
    }
    for (const [navName, layoutId] of Object.entries(NAV_CHROME_TO_LAYOUT_ID)) {
      const navEntry = navEntriesByName.get(navName);
      if (!navEntry) continue;
      if (!layoutCardLookById.has(layoutId)) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" maps to missing layout "${layoutId}" in docs/layout-variations.json`
        );
        continue;
      }
      const expectedCardLook = layoutCardLookById.get(layoutId);
      if (navEntry.webCardLook !== expectedCardLook) {
        errors.push(
          `docs/skin-contracts.v1.json: NavChrome "${navName}" webCardLook "${navEntry.webCardLook}" does not match docs/layout-variations.json layout "${layoutId}" cardLook "${expectedCardLook}"`
        );
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      shaders: Object.keys(data.shaders || {}).length,
      navChrome: navNames.size,
      chromeEnumValues: chromeEnumTotal,
      surfaceTreatments: (data.surfaceTreatments || []).length,
    },
  };
}

/**
 * Validates docs/declutter-contracts.v1.json against
 * docs/declutter-contracts-schema.v1.json and verifies semantic invariants.
 */
export function validateDeclutterContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(docsDir, "declutter-contracts-schema.v1.json");
  const dataPath = path.join(docsDir, "declutter-contracts.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/declutter-contracts.v1.json: $schema (${data.$schema}) does not match declutter-contracts-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/declutter-contracts.v1.json: ${err}`);
  }

  // Voice bar visible and hidden session states must be disjoint
  const visibleVoice = new Set(data.voiceBar?.visibleSessionStates || []);
  for (const hidden of data.voiceBar?.hiddenSessionStates || []) {
    if (visibleVoice.has(hidden)) {
      errors.push(
        `docs/declutter-contracts.v1.json: voiceBar state "${hidden}" cannot be both visible and hidden`
      );
    }
  }

  // More hub expanded + collapsed categories must partition all 3 canonical categories
  const expandedMore = new Set(data.moreHub?.defaultExpandedCategories || []);
  const collapsedMore = new Set(data.moreHub?.defaultCollapsedCategories || []);
  for (const cat of collapsedMore) {
    if (expandedMore.has(cat)) {
      errors.push(
        `docs/declutter-contracts.v1.json: moreHub category "${cat}" cannot be both expanded and collapsed`
      );
    }
  }
  const allMore = new Set([...expandedMore, ...collapsedMore]);
  for (const canonical of [
    "World and Assets",
    "Social and Grid",
    "System and Account",
  ]) {
    if (!allMore.has(canonical)) {
      errors.push(
        `docs/declutter-contracts.v1.json: moreHub missing canonical category "${canonical}"`
      );
    }
  }

  // Settings nonCollapsiblePanelIds must be included in defaultExpandedPanelIds
  const expandedPanels = new Set(
    data.settingsPanels?.defaultExpandedPanelIds || []
  );
  for (const panelId of data.settingsPanels?.nonCollapsiblePanelIds || []) {
    if (!expandedPanels.has(panelId)) {
      errors.push(
        `docs/declutter-contracts.v1.json: settingsPanels non-collapsible panel "${panelId}" must be in defaultExpandedPanelIds`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      contracts: 6,
      parcelAudioTriggers: (data.parcelAudioBar?.showWhen || []).length,
      voiceVisibleStates: visibleVoice.size,
      moreHubCategories: allMore.size,
      defaultExpandedSettingsPanels: expandedPanels.size,
      chatOverflowActions: (data.chatChrome?.overflowMenuActions || []).length,
      worldHudCompactEssentials: (
        data.worldHud?.defaultTopEssentialsCompact || []
      ).length,
    },
  };
}

/**
 * Validates docs/wearable-component-states.v1.json against
 * docs/wearable-component-states-schema.v1.json and verifies semantic invariants
 * for offline mutation gating, non-voice token separation, ordered staleness
 * thresholds, and mandatory BiDi isolation slots.
 */
export function validateWearableComponentStates(repoRoot = DEFAULT_REPO_ROOT) {
  const docsDir = path.join(repoRoot, "docs");
  const errors = [];

  const schemaPath = path.join(
    docsDir,
    "wearable-component-states-schema.v1.json"
  );
  const dataPath = path.join(docsDir, "wearable-component-states.v1.json");
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  if (data.$schema !== schema.$id) {
    errors.push(
      `docs/wearable-component-states.v1.json: $schema (${data.$schema}) does not match wearable-component-states-schema.v1.json $id (${schema.$id})`
    );
  }

  for (const err of validateJsonAgainstSchema(data, schema)) {
    errors.push(`docs/wearable-component-states.v1.json: ${err}`);
  }

  // 1. Semantic action tokens: positive/confirm/active map to ok/onok, contrast >= 4.5,
  //    and non-voice actions are forbidden from mapping to voiceLive / onVoiceLive.
  const actionTokens = data.semanticActionTokens || {};
  if (
    typeof actionTokens.minTextContrastRatio !== "number" ||
    actionTokens.minTextContrastRatio < 4.5
  ) {
    errors.push(
      `docs/wearable-component-states.v1.json: semanticActionTokens.minTextContrastRatio must be >= 4.5`
    );
  }

  const forbiddenSet = new Set(actionTokens.forbiddenNonVoiceTokens || []);
  for (const tok of FORBIDDEN_WEARABLE_NON_VOICE_TOKENS) {
    if (!forbiddenSet.has(tok)) {
      errors.push(
        `docs/wearable-component-states.v1.json: semanticActionTokens.forbiddenNonVoiceTokens must include "${tok}"`
      );
    }
  }

  const roles = actionTokens.roles || {};
  for (const { role, onRoleName } of REQUIRED_WEARABLE_ACTION_ROLES) {
    const def = roles[role];
    if (!def) {
      errors.push(
        `docs/wearable-component-states.v1.json: missing required semantic action role "${role}"`
      );
      continue;
    }
    if (def.containerToken !== "ok" || def.contentToken !== "onok") {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must map to containerToken "ok" and contentToken "onok" (got "${def.containerToken}" / "${def.contentToken}")`
      );
    }
    if (def.onRoleName !== onRoleName) {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must declare onRoleName "${onRoleName}"`
      );
    }
    if (def.voiceOnly !== false) {
      errors.push(
        `docs/wearable-component-states.v1.json: semantic action role "${role}" must set voiceOnly to false`
      );
    }
  }

  if (roles.voiceLive && roles.voiceLive.voiceOnly !== true) {
    errors.push(
      `docs/wearable-component-states.v1.json: semantic action role "voiceLive" must set voiceOnly to true`
    );
  }

  for (const binding of actionTokens.actionBindings || []) {
    if (
      binding.isVoiceAction === false &&
      FORBIDDEN_WEARABLE_NON_VOICE_TOKENS.includes(binding.tokenRole)
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: non-voice action "${binding.actionId}" on "${binding.surface}" cannot bind to forbidden voice token "${binding.tokenRole}"`
      );
    }
    if (!Object.prototype.hasOwnProperty.call(roles, binding.tokenRole)) {
      errors.push(
        `docs/wearable-component-states.v1.json: action "${binding.actionId}" on "${binding.surface}" references unknown tokenRole "${binding.tokenRole}"`
      );
    } else if (
      roles[binding.tokenRole]?.voiceOnly === true &&
      binding.isVoiceAction !== true
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: non-voice action "${binding.actionId}" on "${binding.surface}" cannot use voice-only role "${binding.tokenRole}"`
      );
    }
  }

  // 2. Connection states: all 8 companion screens covered; mutating screens gate offline.
  const seenScreens = new Set();
  for (const entry of data.connectionStates?.screens || []) {
    if (seenScreens.has(entry.screen)) {
      errors.push(
        `docs/wearable-component-states.v1.json: duplicate connectionStates screen "${entry.screen}"`
      );
    }
    seenScreens.add(entry.screen);
    if (entry.supportsMutations) {
      if (entry.receivesIsConnected !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set receivesIsConnected to true`
        );
      }
      if (entry.showDisconnectedHintWhenOffline !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set showDisconnectedHintWhenOffline to true`
        );
      }
      if (entry.disableMutationsWhenOffline !== true) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must set disableMutationsWhenOffline to true`
        );
      }
      if (
        !Array.isArray(entry.mutatingControls) ||
        entry.mutatingControls.length === 0
      ) {
        errors.push(
          `docs/wearable-component-states.v1.json: mutating screen "${entry.screen}" must list at least one mutatingControl`
        );
      }
    }
  }
  for (const reqScreen of REQUIRED_WEARABLE_SCREENS) {
    if (!seenScreens.has(reqScreen)) {
      errors.push(
        `docs/wearable-component-states.v1.json: missing required companion screen "${reqScreen}" in connectionStates.screens`
      );
    }
  }

  // 3. Snapshot freshness & empty states: Overview + Tile, strictly ordered fresh < aging < stale.
  const freshness = data.snapshotFreshness || {};
  const freshnessSurfaces = new Set(freshness.surfaces || []);
  for (const surf of REQUIRED_WEARABLE_FRESHNESS_SURFACES) {
    if (!freshnessSurfaces.has(surf)) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness.surfaces missing required surface "${surf}"`
      );
    }
    if (!freshness.emptyStates?.[surf]) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness.emptyStates missing required surface "${surf}"`
      );
    }
  }

  const tiers = freshness.tiers || [];
  const tierOrder = tiers.map((t) => t.tier);
  if (
    tierOrder.length !== REQUIRED_WEARABLE_FRESHNESS_TIERS.length ||
    REQUIRED_WEARABLE_FRESHNESS_TIERS.some(
      (name, idx) => tierOrder[idx] !== name
    )
  ) {
    errors.push(
      `docs/wearable-component-states.v1.json: snapshotFreshness.tiers must be ordered [${REQUIRED_WEARABLE_FRESHNESS_TIERS.join(
        ", "
      )}] (got [${tierOrder.join(", ")}])`
    );
  } else {
    const [freshTier, agingTier, staleTier] = tiers;
    if (freshTier.minAgeMs !== 0) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness fresh tier minAgeMs must be 0 (got ${freshTier.minAgeMs})`
      );
    }
    if (
      typeof freshTier.maxAgeMs !== "number" ||
      freshTier.maxAgeMs <= freshTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness fresh tier must have numeric maxAgeMs > minAgeMs`
      );
    }
    if (
      typeof agingTier.minAgeMs !== "number" ||
      typeof agingTier.maxAgeMs !== "number" ||
      agingTier.minAgeMs < freshTier.maxAgeMs ||
      agingTier.maxAgeMs <= agingTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness aging tier thresholds (${agingTier.minAgeMs}..${agingTier.maxAgeMs}) must strictly follow fresh tier maxAgeMs (${freshTier.maxAgeMs})`
      );
    }
    if (
      typeof staleTier.minAgeMs !== "number" ||
      staleTier.minAgeMs < agingTier.maxAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness stale tier minAgeMs (${staleTier.minAgeMs}) must be >= aging tier maxAgeMs (${agingTier.maxAgeMs})`
      );
    }
    if (
      staleTier.maxAgeMs !== null &&
      staleTier.maxAgeMs <= staleTier.minAgeMs
    ) {
      errors.push(
        `docs/wearable-component-states.v1.json: snapshotFreshness stale tier maxAgeMs (${staleTier.maxAgeMs}) must be null or > minAgeMs (${staleTier.minAgeMs})`
      );
    }
  }

  // 4. BiDi isolation registry: all 7 required dynamic-name slots present & enforced.
  const seenBidiSlots = new Set();
  for (const entry of data.bidiIsolation?.slots || []) {
    if (seenBidiSlots.has(entry.slot)) {
      errors.push(
        `docs/wearable-component-states.v1.json: duplicate bidiIsolation slot "${entry.slot}"`
      );
    }
    seenBidiSlots.add(entry.slot);
    if (entry.requireIsolation !== true) {
      errors.push(
        `docs/wearable-component-states.v1.json: bidiIsolation slot "${entry.slot}" must set requireIsolation to true`
      );
    }
  }
  for (const reqSlot of REQUIRED_WEARABLE_BIDI_SLOTS) {
    if (!seenBidiSlots.has(reqSlot)) {
      errors.push(
        `docs/wearable-component-states.v1.json: bidiIsolation.slots missing required dynamic-name slot "${reqSlot}"`
      );
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts: {
      screens: seenScreens.size,
      semanticRoles: Object.keys(roles).length,
      freshnessTiers: tiers.length,
      bidiSlots: seenBidiSlots.size,
    },
  };
}

export function validateBrandSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const icons = validateIconRegistry(repoRoot);
  const skins = validateSkinContracts(repoRoot);
  const declutter = validateDeclutterContracts(repoRoot);
  const wearable = validateWearableComponentStates(repoRoot);
  return {
    valid: icons.valid && skins.valid && declutter.valid && wearable.valid,
    errors: [
      ...icons.errors,
      ...skins.errors,
      ...declutter.errors,
      ...wearable.errors,
    ],
    icons,
    skins,
    declutter,
    wearable,
  };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(__filename)
) {
  const result = validateBrandSkinContracts(DEFAULT_REPO_ROOT);
  if (!result.valid) {
    for (const err of result.errors) {
      console.error(`[FAIL] ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[PASS] Contracts verified: ${result.icons.counts.totalIcons} icons (${result.icons.counts.directReactIcons} direct React), ${result.icons.counts.androidDrawables} Android drawables, ${result.skins.counts.shaders} AGSL shaders, ${result.skins.counts.navChrome} NavChrome values, ${result.skins.counts.surfaceTreatments} surface treatments, ${result.skins.counts.chromeEnumValues} chrome enum values, ${result.declutter.counts.contracts} declutter contracts, ${result.wearable.counts.screens} wearable screens (${result.wearable.counts.bidiSlots} BiDi slots, ${result.wearable.counts.freshnessTiers} freshness tiers).`
  );
}
