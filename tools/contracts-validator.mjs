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
  PresetGroupHeaderIndicator: [
    "LCARS_PILL_CAP",
    "TERMINAL_COLONS",
    "PIP_BOY_BRACKETS",
    "STARGATE_CHEVRON",
    "VERTICAL_RULE",
    "METRO_BAR",
    "MAC_AQUA_GEL",
    "FRUTIGER_AERO_GLOSS",
    "CYBERPUNK_SLASH",
    "M3_EXPRESSIVE_PILL",
    "WINAMP_LED_BAR",
    "WIN95_BEVEL_SQUARE",
    "ORBITAL_BEACON",
    "BRUTALIST_BLOCK",
    "TACTILE_DOT",
    "SOFT_BADGE_DOT",
  ],
  ToolPanelLeadingBadge: [
    "NONE",
    "ORBITAL_DOT",
    "STARGATE_CHEVRON",
    "WINAMP_BAR",
    "MAC_AQUA_TRAFFIC_LIGHTS",
    "M3_PILL",
    "PSP_DOT",
    "CYBERPUNK_BRACKET",
    "ART_DECO_DIAMOND",
  ],
  SurfaceCornerFrame: [
    "NONE",
    "PIP_BOY_BRACKETS",
    "STARGATE_TACTICAL_FRAME",
    "CYBERPUNK_CORNER_TICKS",
    "ART_DECO_STEPPED_FRAME",
  ],
  WorldChatBarChromeStyle: [
    "FROSTED_GLASS",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_FROSTED",
    "TOP_PIVOT_ACCENT",
    "BEVEL_3D",
    "SKEUOMORPH_BEVEL",
    "PIP_BOY_BRACKETS",
    "STARGATE_FRAME",
    "CYBERPUNK_TICKS",
    "ART_DECO_STEPPED",
    "STANDARD",
  ],
  NearbyChatToastChromeStyle: [
    "BEVEL_3D",
    "SKEUOMORPH_BEVEL",
    "FRUTIGER_AERO_GLOSS",
    "PSP_XMB_FROSTED",
    "MAC_AQUA_GEL",
    "PIP_BOY_BRACKETS",
    "STARGATE_FRAME",
    "CYBERPUNK_TICKS",
    "ART_DECO_STEPPED",
    "STANDARD",
  ],
  SectionTitleLeadingIndicator: [
    "NONE",
    "LCARS_PILL_CAP",
    "CIRCLE_DOT",
    "STARGATE_CHEVRON",
    "ART_DECO_DIAMOND",
    "TERMINAL_PROMPT",
    "WINAMP_LED_DOT",
    "M3_EXPRESSIVE_PILL",
    "CYBERPUNK_CHAMFER",
    "METRO_BAR",
  ],
  RadarPerimeterStyle: [
    "PIP_BOY_SCOPE",
    "STARGATE_CHEVRONS",
    "LIQUID_GLASS_HALO",
    "ORBITAL_DUAL_RING",
    "M3_SUBTLE_FILL",
    "RETRO_BEVEL_RING",
    "GLOSS_SPECULAR_RING",
    "XMB_SILK_RING",
    "CYBERPUNK_CHAMFER",
    "TOP_PIVOT_TICKS",
    "ART_DECO_PERIMETER",
    "STANDARD",
  ],
  SoundRadarReticleStyle: [
    "STARGATE_CHEVRONS",
    "PIP_BOY_COMPASS",
    "CYBERPUNK_OCTAGON",
    "FRUTIGER_AERO_ORB",
    "ART_DECO_PERIMETER",
    "CARDINAL_TICKS",
  ],
  RadarCrosshairStyle: [
    "STARGATE_RETICLE",
    "CYBERPUNK",
    "TOP_PIVOT_PRIMARY",
    "ART_DECO",
    "PIP_BOY_DELEGATED",
    "STANDARD_OUTLINE",
  ],
};

export const REQUIRED_SHADER_UNIFORMS = {
  REFRACTIVE_GLASS_AGSL: [
    "uResolution",
    "uCornerRadius",
    "uTint",
    "uAccent",
    "uHighlight",
    "uRefraction",
    "uIsLight",
  ],
  FRUTIGER_AERO_GLOSS_AGSL: ["uResolution", "uBase", "uAccent", "uHighlight"],
};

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

    if (seenLucide.has(entry.lucide)) {
      errors.push(
        `docs/icon-registry.v1.json: duplicate lucide icon "${entry.lucide}"`
      );
    }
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
 * and checks uniform parameter ranges, 21 NavChrome values, 33 chrome enum values,
 * and cardLook coverage against docs/layout-variations.json.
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

  // Validate all 21 NavChrome values
  const navNames = new Set();
  for (const entry of data.navChrome || []) {
    if (navNames.has(entry.name)) {
      errors.push(
        `docs/skin-contracts.v1.json: duplicate NavChrome "${entry.name}"`
      );
    }
    navNames.add(entry.name);
  }
  for (const reqNav of REQUIRED_NAV_CHROME) {
    if (!navNames.has(reqNav)) {
      errors.push(
        `docs/skin-contracts.v1.json: missing required NavChrome "${reqNav}"`
      );
    }
  }

  // Validate all 33 chrome enum values (7 + 18 + 8)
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
  const mappedCardLooks = new Set();
  for (const st of data.surfaceTreatments || []) {
    for (const look of st.webCardLooks || []) {
      mappedCardLooks.add(look);
    }
  }
  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  if (fs.existsSync(layoutVariationsPath)) {
    const lv = JSON.parse(fs.readFileSync(layoutVariationsPath, "utf8"));
    for (const layout of lv.layouts || []) {
      if (!mappedCardLooks.has(layout.cardLook)) {
        errors.push(
          `docs/skin-contracts.v1.json: layout "${layout.id}" cardLook "${layout.cardLook}" is not mapped in surfaceTreatments`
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

export function validateBrandSkinContracts(repoRoot = DEFAULT_REPO_ROOT) {
  const icons = validateIconRegistry(repoRoot);
  const skins = validateSkinContracts(repoRoot);
  return {
    valid: icons.valid && skins.valid,
    errors: [...icons.errors, ...skins.errors],
    icons,
    skins,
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
    `[PASS] Contracts verified: ${result.icons.counts.totalIcons} icons (${result.icons.counts.directReactIcons} direct React), ${result.icons.counts.androidDrawables} Android drawables, ${result.skins.counts.shaders} AGSL shaders, ${result.skins.counts.navChrome} NavChrome values, ${result.skins.counts.chromeEnumValues} chrome enum values.`
  );
}
