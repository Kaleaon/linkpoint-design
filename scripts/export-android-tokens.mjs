#!/usr/bin/env node
/**
 * Deterministic Schema v6 Android Design Token Exporter
 *
 * Reads canonical design sources in Kaleaon/linkpoint-design:
 *   - docs/shared/palettes.js       (64 palettes × 34 color keys + families)
 *   - docs/shared/themeRegistry.js  (canonical palette & layout aliases)
 *   - docs/react/src/theme/layouts.js (21 canonical layouts + geometry + navr)
 *   - docs/layout-variations.json   (corner/density/motion profiles +
 *     top-level adaptation.desktopAdaptation)
 *   - docs/*.json                   (per-palette Ktheme effects metadata +
 *     per-palette adaptation.desktopAdaptation)
 *
 * Produces a deterministic schema v6 `canonical-tokens.json` bundle for
 * Kaleaon/Linkpoint-Android with:
 *   - All 34 color keys per palette (27 in `colors` including muted, onok,
 *     onerr, onwarn + 7 in `surfaceTokens`)
 *   - Explicit four-corner `navIndicatorRadiusDp` ({ topStart, topEnd,
 *     bottomEnd, bottomStart }) preserving asymmetric radii such as `lcars`
 *   - Backward-compatible `layoutAliases` and `paletteAliases`
 *   - Schema v6 `desktopAdaptation` (top-level default + per palette),
 *     layout `displayFontToken`/`bodyFontToken` and `shadowPolicy`
 *   - Upstream provenance metadata (`sourceCommit`, `contentHash`)
 *
 * Usage:
 *   node scripts/export-android-tokens.mjs [--out <path>] [--validate] [--source-commit <sha>]
 */

import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { applyOverrides } from "./android-overrides.mjs";
import { formatJsonDeterministic } from "./sync-community-themes.mjs";
import { validateJsonAgainstSchema } from "../tools/v2-schema-validator.mjs";
import {
  validateSkinContracts,
  validateSkinContractsV2,
} from "../tools/contracts-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const SCHEMA_VERSION = 7;
export const SCHEMA_ID =
  "https://kaleaon.github.io/linkpoint-design/schemas/android-canonical-tokens.schema.v7.json";
export const SOURCE_URL = "https://github.com/Kaleaon/linkpoint-design";

export const CANONICAL_DENSITY_TOKENS = Object.freeze({
  minTouchTarget: 48,
  compactGapClamp: Object.freeze({
    min: 4,
    max: 6,
  }),
  tiers: Object.freeze({
    COMPACT: Object.freeze({
      controlHorizontalPadding: 12,
      controlVerticalPadding: 6,
      textButtonHorizontalPadding: 6,
      menuItemHorizontalPadding: 10,
      menuItemVerticalPadding: 6,
      rowVerticalPadding: 6,
      microSpacing: 2,
      compactSpacing: 4,
      listSpacing: 6,
      screenPadding: 8,
      cardPadding: 8,
      sectionSpacing: 12,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 5,
      hudChipIconGap: 3,
    }),
    STANDARD: Object.freeze({
      controlHorizontalPadding: 18,
      controlVerticalPadding: 10,
      textButtonHorizontalPadding: 8,
      menuItemHorizontalPadding: 14,
      menuItemVerticalPadding: 8,
      rowVerticalPadding: 10,
      microSpacing: 4,
      compactSpacing: 6,
      listSpacing: 10,
      screenPadding: 12,
      cardPadding: 12,
      sectionSpacing: 16,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 6,
      hudChipIconGap: 4,
    }),
    COMFORTABLE: Object.freeze({
      controlHorizontalPadding: 24,
      controlVerticalPadding: 12,
      textButtonHorizontalPadding: 10,
      menuItemHorizontalPadding: 18,
      menuItemVerticalPadding: 12,
      rowVerticalPadding: 14,
      microSpacing: 6,
      compactSpacing: 8,
      listSpacing: 14,
      screenPadding: 16,
      cardPadding: 16,
      sectionSpacing: 20,
      minTouchTarget: 48,
      hudChipHorizontalPadding: 7,
      hudChipIconGap: 5,
    }),
  }),
  layoutOverrides: Object.freeze({
    SWISS_GRID: Object.freeze({
      rowVerticalPadding: 16,
      microSpacing: 4,
      compactSpacing: 8,
      listSpacing: 16,
      screenPadding: 16,
      cardPadding: 16,
      sectionSpacing: 24,
    }),
    FRUTIGER_AERO: Object.freeze({
      microSpacing: 4,
      compactSpacing: 8,
      inheritListSpacingFromGap: true,
      inheritScreenAndCardPaddingFromSpacingUnit: true,
    }),
    BOTTOM_TERMINAL: Object.freeze({
      microSpacing: 3,
      compactSpacing: 6,
      inheritListSpacingFromGap: true,
    }),
  }),
});

export const CANONICAL_TACTILE_BEVEL = Object.freeze({
  disabledAlphaScale: 0.38,
  highContrastAlphaScale: 0,
  normalRimWidth: 1,
  highContrastRimWidthFloor: 2,
  raised: Object.freeze({
    light: Object.freeze({
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.42,
      bottomArc: 0.24,
    }),
    dark: Object.freeze({
      topSheen: 0.08,
      bottomSheen: 0.12,
      topArc: 0.22,
      bottomArc: 0.34,
    }),
  }),
  sunken: Object.freeze({
    light: Object.freeze({
      topSheen: 0.14,
      bottomSheen: 0.08,
      topArc: 0.28,
      bottomArc: 0.24,
    }),
    dark: Object.freeze({
      topSheen: 0.22,
      bottomSheen: 0.06,
      topArc: 0.4,
      bottomArc: 0.14,
    }),
  }),
});

export const PALETTE_COLOR_KEYS = [
  "bg",
  "surf",
  "surf2",
  "ink",
  "ink2",
  "muted",
  "pri",
  "onpri",
  "priC",
  "onpriC",
  "sec",
  "onsec",
  "sec2",
  "bdg",
  "onbdg",
  "info",
  "outv",
  "ok",
  "onok",
  "err",
  "onerr",
  "warn",
  "onwarn",
  "sky1",
  "sky2",
  "gnd",
  "gnd2",
];

export const COLOR_SCHEME_OVERRIDE_KEYS = [
  "secondaryContainer",
  "onSecondaryContainer",
  "tertiaryContainer",
  "onTertiaryContainer",
  "errorContainer",
  "onErrorContainer",
  "surfaceVariant",
  "outline",
];

export const SURFACE_TOKEN_KEYS = [
  "surfaceDim",
  "surfaceContainerLowest",
  "surfaceContainerLow",
  "surfaceContainer",
  "surfaceContainerHigh",
  "surfaceContainerHighest",
  "surfaceBright",
];

export const VALID_FONT_TOKENS = Object.freeze([
  "ANTONIO",
  "INTER",
  "JETBRAINS_MONO",
  "JOST",
  "MONOSPACE",
  "NUNITO_SANS",
  "OPEN_SANS",
  "ROBOTO",
  "SANS_SERIF",
  "SERIF",
  "SHARE_TECH_MONO",
  "SOURCE_SERIF_4",
]);

export const VALID_SHADOW_POLICIES = Object.freeze([
  "BEVEL",
  "ELEVATED",
  "NONE",
]);

export const VALID_NAV_CHROMES = Object.freeze([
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
]);

const HEX6_RE = /^#[0-9A-Fa-f]{6}$/;

const FAMILY_NAME_TO_ANDROID_ENUM = {
  "TERMINAL & NEON": "TERMINAL_NEON",
  "CONSOLE & AMBER": "CONSOLE_AMBER",
  "METAL & JEWEL": "METAL_JEWEL",
  DAYLIGHT: "DAYLIGHT",
};

/**
 * Backward-compatible Android palette key overrides for saved user preferences.
 */
const ANDROID_PALETTE_KEY_OVERRIDES = {
  pipboy: "pipboy_green",
};

/**
 * Android-specific presentation metadata for the 21 canonical layouts.
 * Geometry (corners, nav indicator radii, spacing, gap, look) and profiles
 * are always read dynamically from docs/react/src/theme/layouts.js and
 * docs/layout-variations.json.
 */
const ANDROID_LAYOUT_METADATA = {
  terminal: {
    androidKey: "terminal",
    constName: "TERMINAL",
    name: "Terminal",
    subtitle: "1dp wireframes, 4dp corners, monospace telemetry, command bar",
    navChrome: "BOTTOM_TERMINAL",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "Monospace",
    bodyFontFamily: "Monospace",
    displayFontToken: "JETBRAINS_MONO",
    bodyFontToken: "JETBRAINS_MONO",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 1.2,
  },
  pipboy: {
    androidKey: "pipboy",
    constName: "PIP_BOY",
    name: "Pip-Boy",
    subtitle: "CRT wrist console, notched tabs, scanlines & telemetry bar",
    navChrome: "PIP_BOY",
    borderWidthDp: 1.5,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "Monospace",
    bodyFontFamily: "Monospace",
    displayFontToken: "SHARE_TECH_MONO",
    bodyFontToken: "SHARE_TECH_MONO",
    shadowPolicy: "NONE",
    headerLetterSpacing: 1.3,
  },
  swiss: {
    androidKey: "swiss",
    constName: "SWISS",
    name: "Swiss Grid",
    subtitle:
      "Strict left rail, zero corner radius, grotesque type & hairline rules",
    navChrome: "SWISS_GRID",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.2,
  },
  brutalist: {
    androidKey: "brutalist",
    constName: "BRUTALIST",
    name: "Brutalist",
    subtitle:
      "Raw 1dp sharp grid, hard borders, mono display & exposed structure",
    navChrome: "BRUTALIST",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "Monospace",
    bodyFontFamily: "SansSerif",
    displayFontToken: "MONOSPACE",
    bodyFontToken: "SANS_SERIF",
    shadowPolicy: "NONE",
    headerLetterSpacing: 0,
  },
  skeuomorph: {
    androidKey: "skeuomorph",
    constName: "SKEUOMORPH",
    name: "Skeuomorph",
    subtitle:
      "Soft tactile rounded chrome, filled segmented controls & physical depth",
    navChrome: "SKEUOMORPH",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "SANS_SERIF",
    bodyFontToken: "SANS_SERIF",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.1,
  },
  lcars: {
    androidKey: "lcars",
    constName: "LCARS",
    name: "LCARS",
    subtitle: "LCARS split-frame elbow rail on pure-black void",
    navChrome: "LCARS_SPLIT_FRAME",
    borderWidthDp: 0,
    useVoidBackground: true,
    uppercaseHeaders: true,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "ANTONIO",
    bodyFontToken: "NUNITO_SANS",
    shadowPolicy: "NONE",
    headerLetterSpacing: 1.5,
  },
  metro: {
    androidKey: "metro",
    constName: "METRO",
    name: "Metro",
    subtitle: "Flat 0dp tiles, oversized typography, top pivot strip",
    navChrome: "TOP_PIVOT",
    borderWidthDp: 0,
    useVoidBackground: true,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "OPEN_SANS",
    bodyFontToken: "OPEN_SANS",
    shadowPolicy: "NONE",
    headerLetterSpacing: -0.25,
  },
  frutiger_aero: {
    androidKey: "frutiger_aero",
    constName: "FRUTIGER_AERO",
    name: "Frutiger Aero",
    subtitle: "Glossy wet-glass sheen, aurora glow & Vista/7 luminous dock",
    navChrome: "FRUTIGER_AERO",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "NUNITO_SANS",
    bodyFontToken: "NUNITO_SANS",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.96,
  },
  art_deco: {
    androidKey: "rule_rail",
    constName: "RULE_RAIL",
    name: "Art Deco",
    subtitle: "Architectural side rail, fine hairline rules, sharp 0dp corners",
    navChrome: "LEFT_RAIL",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "JOST",
    bodyFontToken: "JOST",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 1.4,
  },
  press: {
    androidKey: "press",
    constName: "PRESS",
    name: "Press",
    subtitle: "Editorial serif body, ink hairlines, ruled index bar",
    navChrome: "BOTTOM_EDITORIAL",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "Serif",
    displayFontToken: "JOST",
    bodyFontToken: "SOURCE_SERIF_4",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.4,
  },
  modern_glass: {
    androidKey: "liquid_glass",
    constName: "LIQUID_GLASS",
    name: "Liquid Glass",
    subtitle:
      "Frosted refractive AGSL glass capsules, specular rims & HUD lenses",
    navChrome: "LIQUID_GLASS",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "SANS_SERIF",
    bodyFontToken: "SANS_SERIF",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.64,
  },
  material3: {
    androidKey: "m3_expressive",
    constName: "M3_EXPRESSIVE",
    name: "Material 3 Expressive",
    subtitle: "Bold pill indicators, expressive type & tactile M3 depth",
    navChrome: "M3_EXPRESSIVE",
    borderWidthDp: 0,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "ROBOTO",
    bodyFontToken: "ROBOTO",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0,
  },
  cyberpunk: {
    androidKey: "cyberpunk",
    constName: "CYBERPUNK",
    name: "Cyberpunk",
    subtitle: "Wireframe borders, chamfered cuts & HUD telemetry rail",
    navChrome: "CYBERPUNK",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "Monospace",
    bodyFontFamily: "Monospace",
    displayFontToken: "JETBRAINS_MONO",
    bodyFontToken: "JETBRAINS_MONO",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 1.2,
  },
  retro_os: {
    androidKey: "win95",
    constName: "WIN95",
    name: "Windows 95",
    subtitle: "Chiseled 3D beveled frames, classic titlebars & Start taskbar",
    navChrome: "WIN95_CLASSIC",
    borderWidthDp: 1.5,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "SANS_SERIF",
    bodyFontToken: "SANS_SERIF",
    shadowPolicy: "BEVEL",
    headerLetterSpacing: 0,
  },
  polished: {
    androidKey: "polished",
    constName: "POLISHED",
    name: "Polished / Glass",
    subtitle: "Rounded glass dock, soft surfaces, and airy comfortable spacing",
    navChrome: "BOTTOM_DOCK",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.2,
  },
  orbital: {
    androidKey: "orbital",
    constName: "ORBITAL",
    name: "Orbital HUD",
    subtitle:
      "Floating translucent canopy, capsule chips, and wide 3D viewport",
    navChrome: "ORBITAL_HUD",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.8,
  },
  compact: {
    androidKey: "compact",
    constName: "COMPACT",
    name: "Compact Dock",
    subtitle:
      "Ultra-slim spatial dock and rail with tight chrome for maximum world area",
    navChrome: "COMPACT_DOCK",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.2,
  },
  stargate: {
    androidKey: "stargate",
    constName: "STARGATE",
    name: "Stargate Command",
    subtitle:
      "7-chevron telemetry strip, angular chamfered frames, and tactical sweep dock",
    navChrome: "STARGATE_COMMAND",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 1.2,
  },
  winamp: {
    androidKey: "winamp",
    constName: "WINAMP",
    name: "Winamp Classic",
    subtitle:
      "3D beveled audio chassis with compact monospaced readout and transport dock",
    navChrome: "WINAMP_CLASSIC",
    borderWidthDp: 1.5,
    useVoidBackground: false,
    uppercaseHeaders: true,
    displayFontFamily: "Monospace",
    bodyFontFamily: "Monospace",
    displayFontToken: "JETBRAINS_MONO",
    bodyFontToken: "JETBRAINS_MONO",
    shadowPolicy: "BEVEL",
    headerLetterSpacing: 0.9,
  },
  psp_xmb: {
    androidKey: "psp_xmb",
    constName: "PSP_XMB",
    name: "PSP XMB",
    subtitle:
      "Cross-Media icon bar floating over serene wave ribbons with pivot headers",
    navChrome: "PSP_XMB",
    borderWidthDp: 0,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.4,
  },
  mac_aqua: {
    androidKey: "mac_aqua",
    constName: "MAC_AQUA",
    name: "Mac OS Aqua",
    subtitle:
      "Brushed pinstripe chrome, liquid-gel controls, and floating glass dock",
    navChrome: "MAC_AQUA",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "SANS_SERIF",
    bodyFontToken: "SANS_SERIF",
    shadowPolicy: "ELEVATED",
    headerLetterSpacing: 0.1,
  },
};

/**
 * Explicit Android dp approximations for CSS `ch` reading-measure tokens.
 * Maintained as an allowlist so any upstream change to `layoutDef.look.measure`
 * (e.g., `press` changing from `"58ch"`) fails fast during export rather than
 * silently emitting a stale dp value.
 */
export const MEASURE_CH_TO_DP = Object.freeze({
  "58ch": 520,
});

/**
 * Convert a CSS reading-measure token (e.g., `"58ch"` or `"520px"`) to dp.
 * Throws if an unmapped `ch` width or unsupported CSS unit is encountered.
 */
export function parseMeasureToDp(rawMeasure, label = "look.measure") {
  if (
    typeof rawMeasure === "number" &&
    Number.isFinite(rawMeasure) &&
    rawMeasure >= 0
  ) {
    return rawMeasure;
  }
  if (typeof rawMeasure !== "string" || rawMeasure.trim() === "") {
    throw new Error(
      `Invalid CSS reading measure for ${label}: ${JSON.stringify(rawMeasure)}`
    );
  }
  const normalized = rawMeasure.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(MEASURE_CH_TO_DP, normalized)) {
    return MEASURE_CH_TO_DP[normalized];
  }
  if (/^\d+(?:\.\d+)?px$/i.test(normalized)) {
    return parsePxToDp(normalized, label);
  }
  throw new Error(
    `Unsupported CSS reading measure for ${label}: "${rawMeasure}" (expected explicit px or mapped ch value: ${Object.keys(
      MEASURE_CH_TO_DP
    ).join(", ")})`
  );
}

/**
 * Parse a single CSS pixel value (e.g., "0", "0px", "12px", "999px") to a non-negative number in dp.
 */
export function parsePxToDp(rawValue, label = "value") {
  if (
    typeof rawValue === "number" &&
    Number.isFinite(rawValue) &&
    rawValue >= 0
  ) {
    return rawValue;
  }
  if (typeof rawValue !== "string") {
    throw new Error(
      `Invalid CSS px value for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  const trimmed = rawValue.trim();
  const match = trimmed.match(/^(\d+(?:\.\d+)?)(?:px)?$/i);
  if (!match) {
    throw new Error(`Invalid CSS px value for ${label}: "${rawValue}"`);
  }
  return Number(match[1]);
}

/**
 * Parse a CSS border-radius shorthand (1 to 4 values) into an explicit
 * four-corner dp object: { topStart, topEnd, bottomEnd, bottomStart }.
 *
 * Follows CSS shorthand expansion:
 *   1 value:  a           -> { topStart: a, topEnd: a, bottomEnd: a, bottomStart: a }
 *   2 values: a b         -> { topStart: a, topEnd: b, bottomEnd: a, bottomStart: b }
 *   3 values: a b c       -> { topStart: a, topEnd: b, bottomEnd: c, bottomStart: b }
 *   4 values: a b c d     -> { topStart: a, topEnd: b, bottomEnd: c, bottomStart: d }
 */
export function parseCornerRadiiDp(rawValue, label = "navr") {
  if (
    typeof rawValue === "number" &&
    Number.isFinite(rawValue) &&
    rawValue >= 0
  ) {
    return {
      topStart: rawValue,
      topEnd: rawValue,
      bottomEnd: rawValue,
      bottomStart: rawValue,
    };
  }
  if (typeof rawValue !== "string" || rawValue.trim() === "") {
    throw new Error(
      `Invalid CSS border-radius shorthand for ${label}: ${JSON.stringify(
        rawValue
      )}`
    );
  }
  const tokens = rawValue.trim().split(/\s+/);
  if (tokens.length < 1 || tokens.length > 4) {
    throw new Error(
      `CSS border-radius shorthand for ${label} must have 1-4 values (got ${tokens.length}: "${rawValue}")`
    );
  }
  const nums = tokens.map((tok, idx) => parsePxToDp(tok, `${label}[${idx}]`));
  if (nums.length === 1) {
    const [a] = nums;
    return { topStart: a, topEnd: a, bottomEnd: a, bottomStart: a };
  }
  if (nums.length === 2) {
    const [a, b] = nums;
    return { topStart: a, topEnd: b, bottomEnd: a, bottomStart: b };
  }
  if (nums.length === 3) {
    const [a, b, c] = nums;
    return { topStart: a, topEnd: b, bottomEnd: c, bottomStart: b };
  }
  const [a, b, c, d] = nums;
  return { topStart: a, topEnd: b, bottomEnd: c, bottomStart: d };
}

/**
 * Resolve the current git HEAD SHA for provenance metadata, or "unknown" if
 * executed outside a git checkout.
 */
export function resolveSourceCommit(repoRoot = DEFAULT_REPO_ROOT) {
  try {
    const sha = execFileSync("git", ["rev-parse", "HEAD"], {
      cwd: repoRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
    if (/^[0-9a-f]{40}$/.test(sha)) {
      return sha;
    }
  } catch {
    // Non-git environment fallback
  }
  return "unknown";
}

/**
 * Compute a deterministic SHA-256 content hash over the canonical token payload
 * (excluding provenance fields `sourceCommit` and `contentHash` themselves).
 */
export function computeContentHash(payloadWithoutProvenance) {
  const canonicalJson = formatJsonDeterministic(payloadWithoutProvenance, 0, 0);
  const digest = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");
  return `sha256:${digest}`;
}

/**
 * Serialize a JSON value in compact canonical form (sorted object keys, no
 * whitespace, trailing-zero-stripped numbers) matching Android's
 * `SkinContractsVerifier.computeContentHash` byte-for-byte.
 */
export function canonicalizeJsonForContentHash(value) {
  if (value === null) return "null";
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`Unsupported non-finite number in JSON: ${value}`);
    }
    return Object.is(value, -0) ? "0" : JSON.stringify(value);
  }
  if (typeof value === "string") return JSON.stringify(value);
  if (Array.isArray(value)) {
    return `[${value
      .map((item) => canonicalizeJsonForContentHash(item))
      .join(",")}]`;
  }
  if (typeof value === "object") {
    const keys = Object.keys(value).sort();
    return `{${keys
      .map(
        (key) =>
          `${JSON.stringify(key)}:${canonicalizeJsonForContentHash(value[key])}`
      )
      .join(",")}}`;
  }
  throw new Error(`Unsupported JSON value type: ${typeof value}`);
}

/**
 * Compute the canonical SHA-256 content hash for docs/skin-contracts.v1.json,
 * stripping provenance fields (`sourceCommit`, `contentHash`,
 * `sourceContentHash`) so the digest matches Android's
 * `SkinContractsVerifier.computeContentHash` verbatim.
 */
export function computeSkinContractsHash(parsed) {
  const payload = {};
  for (const [key, value] of Object.entries(parsed)) {
    if (
      key === "sourceCommit" ||
      key === "contentHash" ||
      key === "sourceContentHash"
    ) {
      continue;
    }
    payload[key] = value;
  }
  const canonicalJson = canonicalizeJsonForContentHash(payload);
  const digest = crypto
    .createHash("sha256")
    .update(canonicalJson, "utf8")
    .digest("hex");
  return `sha256:${digest}`;
}

/**
 * Export docs/skin-contracts.v{version}.json stamped with deterministic
 * provenance fields (`sourceCommit`, `contentHash`, `sourceContentHash`).
 */
export function exportAndroidSkinContracts({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
  version = 1,
} = {}) {
  const skinContractsPath = path.join(
    repoRoot,
    "docs",
    `skin-contracts.v${version}.json`
  );
  const raw = JSON.parse(fs.readFileSync(skinContractsPath, "utf8"));
  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);
  const hash = computeSkinContractsHash(raw);
  const { $schema, schemaVersion, ...rest } = raw;
  delete rest.sourceCommit;
  delete rest.contentHash;
  delete rest.sourceContentHash;
  return {
    $schema,
    schemaVersion,
    sourceCommit: resolvedCommit,
    contentHash: hash,
    sourceContentHash: hash,
    ...rest,
  };
}

export function serializeSkinContracts(contracts) {
  return `${JSON.stringify(contracts, null, 2)}\n`;
}

/**
 * Convert a CSS/kebab-case token (e.g. "terminal-bar") to the Android enum
 * token form ("TERMINAL_BAR").
 */
export function toEnumToken(rawValue, label = "token") {
  if (typeof rawValue !== "string" || rawValue.trim() === "") {
    throw new Error(
      `Invalid enum token for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  return rawValue
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function requireFiniteNumber(rawValue, label) {
  if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
    throw new Error(`Invalid number for ${label}: ${JSON.stringify(rawValue)}`);
  }
  return rawValue;
}

/**
 * Parse a CSS box-shadow string (e.g. "0 12px 32px rgba(0, 0, 0, 0.6)" or
 * "none") into the schema v6 shadow object with an #RRGGBBAA color.
 */
export function parseCssShadow(rawValue, label = "shadow") {
  if (typeof rawValue !== "string" || rawValue.trim() === "") {
    throw new Error(
      `Invalid CSS shadow for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  const normalized = rawValue.trim();
  if (normalized.toLowerCase() === "none") {
    return {
      enabled: false,
      offsetXDp: 0,
      offsetYDp: 0,
      blurRadiusDp: 0,
      color: "#00000000",
    };
  }
  const match = normalized.match(
    /^(-?\d+(?:\.\d+)?)(?:px)?\s+(-?\d+(?:\.\d+)?)(?:px)?\s+(\d+(?:\.\d+)?)(?:px)?\s+(?:\d+(?:\.\d+)?(?:px)?\s+)?(.+)$/
  );
  if (!match) {
    throw new Error(`Unsupported CSS shadow for ${label}: "${rawValue}"`);
  }
  const [, offsetX, offsetY, blur, rawColor] = match;
  const colorToken = rawColor.trim();
  let color;
  const rgba = colorToken.match(
    /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?\)$/i
  );
  if (rgba) {
    const alpha = rgba[4] === undefined ? 1 : Number(rgba[4]);
    const byte = (v) =>
      Math.round(Number(v)).toString(16).toUpperCase().padStart(2, "0");
    color = `#${byte(rgba[1])}${byte(rgba[2])}${byte(rgba[3])}${byte(
      alpha * 255
    )}`;
  } else if (/^#[0-9A-Fa-f]{6}$/.test(colorToken)) {
    color = `${colorToken.toUpperCase()}FF`;
  } else if (/^#[0-9A-Fa-f]{8}$/.test(colorToken)) {
    color = colorToken.toUpperCase();
  } else {
    throw new Error(`Unsupported CSS shadow color for ${label}: "${rawColor}"`);
  }
  return {
    enabled: true,
    offsetXDp: Number(offsetX),
    offsetYDp: Number(offsetY),
    blurRadiusDp: Number(blur),
    color,
  };
}

function parseEmToNumber(rawValue, label) {
  if (typeof rawValue === "number" && Number.isFinite(rawValue)) {
    return rawValue;
  }
  const match =
    typeof rawValue === "string" &&
    rawValue.trim().match(/^(-?\d+(?:\.\d+)?)em$/i);
  if (!match) {
    throw new Error(
      `Invalid CSS em value for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  return Number(match[1]);
}

/**
 * Convert a canonical `adaptation.desktopAdaptation` source block (CSS-ish
 * values in docs/layout-variations.json and docs/*.json) into the schema v6
 * Android desktopAdaptation object (dp/sp numbers, enum tokens, #RRGGBBAA
 * shadow colors).
 */
export function convertDesktopAdaptation(
  rawAdaptation,
  label = "desktopAdaptation"
) {
  if (!rawAdaptation || typeof rawAdaptation !== "object") {
    throw new Error(`Missing ${label} block in canonical design sources`);
  }
  const { windowChrome, menuBar, taskbar, cameraHud, sweep } = rawAdaptation;
  for (const [sectionName, section] of Object.entries({
    windowChrome,
    menuBar,
    taskbar,
    cameraHud,
    sweep,
  })) {
    if (!section || typeof section !== "object") {
      throw new Error(`Missing ${label}.${sectionName} block`);
    }
  }
  return {
    windowChrome: {
      titleBarHeightDp: requireFiniteNumber(
        windowChrome.titleBarHeight,
        `${label}.windowChrome.titleBarHeight`
      ),
      headerStyle: toEnumToken(
        windowChrome.headerStyle,
        `${label}.windowChrome.headerStyle`
      ),
      cornerStyle: toEnumToken(
        windowChrome.cornerStyle,
        `${label}.windowChrome.cornerStyle`
      ),
      panelRadiusDp: requireFiniteNumber(
        windowChrome.panelRadius,
        `${label}.windowChrome.panelRadius`
      ),
      controlRadiusDp: requireFiniteNumber(
        windowChrome.controlRadius,
        `${label}.windowChrome.controlRadius`
      ),
      borderWidthDp: requireFiniteNumber(
        windowChrome.borderWidth,
        `${label}.windowChrome.borderWidth`
      ),
      shadow: parseCssShadow(
        windowChrome.shadow,
        `${label}.windowChrome.shadow`
      ),
    },
    menuBar: {
      heightDp: requireFiniteNumber(menuBar.height, `${label}.menuBar.height`),
      fontSizeSp: requireFiniteNumber(
        menuBar.fontSize,
        `${label}.menuBar.fontSize`
      ),
      letterSpacingEm: parseEmToNumber(
        menuBar.letterSpacing,
        `${label}.menuBar.letterSpacing`
      ),
      textTransform: toEnumToken(
        menuBar.textTransform,
        `${label}.menuBar.textTransform`
      ),
      dropdownRadiusDp: requireFiniteNumber(
        menuBar.dropdownRadius,
        `${label}.menuBar.dropdownRadius`
      ),
      dropdownShadow: parseCssShadow(
        menuBar.dropdownShadow,
        `${label}.menuBar.dropdownShadow`
      ),
    },
    taskbar: {
      heightDp: requireFiniteNumber(taskbar.height, `${label}.taskbar.height`),
      buttonRadiusDp: requireFiniteNumber(
        taskbar.buttonRadius,
        `${label}.taskbar.buttonRadius`
      ),
      dockAlignment: toEnumToken(
        taskbar.dockAlignment,
        `${label}.taskbar.dockAlignment`
      ),
      quickChatBorderRadiusDp: requireFiniteNumber(
        taskbar.quickChatBorderRadius,
        `${label}.taskbar.quickChatBorderRadius`
      ),
    },
    cameraHud: {
      panelRadiusDp: requireFiniteNumber(
        cameraHud.panelRadius,
        `${label}.cameraHud.panelRadius`
      ),
      buttonRadiusDp: requireFiniteNumber(
        cameraHud.buttonRadius,
        `${label}.cameraHud.buttonRadius`
      ),
      shadow: parseCssShadow(cameraHud.shadow, `${label}.cameraHud.shadow`),
    },
    sweep: {
      elbowWidthDp: requireFiniteNumber(
        sweep.elbowWidth,
        `${label}.sweep.elbowWidth`
      ),
      titleCapRadiusDp: parsePxToDp(
        sweep.titleCapRadius,
        `${label}.sweep.titleCapRadius`
      ),
      accentBand: toEnumToken(sweep.accentBand, `${label}.sweep.accentBand`),
      showElbowBar: Boolean(sweep.showElbowBar),
    },
  };
}

function buildPaletteJsonMap(docsDir, paletteAliases) {
  const keyToJsonId = new Map();
  for (const [alias, canonicalKey] of Object.entries(paletteAliases)) {
    const candidate = path.join(docsDir, `${alias}.json`);
    if (fs.existsSync(candidate)) {
      keyToJsonId.set(canonicalKey, alias);
    }
  }
  return keyToJsonId;
}

function extractColorSchemeOverrides(canonicalJson, canonicalId) {
  const raw = canonicalJson?.colorScheme;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return null;
  }

  const overrides = {};
  for (const roleKey of COLOR_SCHEME_OVERRIDE_KEYS) {
    const val = raw[roleKey];
    if (val === undefined || val === null) {
      continue;
    }
    if (typeof val !== "string" || !HEX6_RE.test(val)) {
      throw new Error(
        `Palette "${canonicalId}" invalid colorScheme.${roleKey} hex color: ${JSON.stringify(
          val
        )}`
      );
    }
    overrides[roleKey] = val;
  }

  return Object.keys(overrides).length > 0 ? overrides : null;
}

function loadCanonicalPaletteJson(docsDir, canonicalKey, keyToJsonId) {
  const jsonId =
    keyToJsonId.get(canonicalKey) || canonicalKey.replace(/_/g, "-");
  const jsonPath = path.join(docsDir, `${jsonId}.json`);
  if (!fs.existsSync(jsonPath)) {
    throw new Error(
      `Missing canonical Ktheme JSON for palette "${canonicalKey}" (expected docs/${jsonId}.json)`
    );
  }
  const parsed = JSON.parse(fs.readFileSync(jsonPath, "utf8"));
  return { jsonId, data: parsed };
}

function buildLayoutAliases(registryLayoutAliases) {
  const aliases = {};
  // Preserve canonicalId -> androidKey aliases whenever they differ
  for (const [canonicalId, meta] of Object.entries(ANDROID_LAYOUT_METADATA)) {
    if (meta.androidKey !== canonicalId) {
      aliases[canonicalId] = meta.androidKey;
    }
  }
  // Preserve all legacy & hyphenated Ktheme layout aliases resolved to androidKey
  for (const [alias, canonicalId] of Object.entries(registryLayoutAliases)) {
    const meta = ANDROID_LAYOUT_METADATA[canonicalId];
    aliases[alias] = meta ? meta.androidKey : canonicalId;
  }
  return aliases;
}

function buildPaletteAliases(registryPaletteAliases) {
  const aliases = {};
  // Preserve canonicalId -> androidKey overrides (e.g., pipboy -> pipboy_green)
  for (const [canonicalId, androidKey] of Object.entries(
    ANDROID_PALETTE_KEY_OVERRIDES
  )) {
    aliases[canonicalId] = androidKey;
  }
  // Preserve all hyphenated Ktheme manifest IDs resolved to androidKey
  for (const [alias, canonicalId] of Object.entries(registryPaletteAliases)) {
    aliases[alias] = ANDROID_PALETTE_KEY_OVERRIDES[canonicalId] || canonicalId;
  }
  return aliases;
}

/**
 * Export the deterministic schema v6 Android canonical-tokens bundle.
 */
export async function exportAndroidTokens({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
  includeAndroidOverrides = true,
} = {}) {
  const docsDir = path.join(repoRoot, "docs");
  const palettesUrl = pathToFileURL(
    path.join(docsDir, "shared", "palettes.js")
  ).href;
  const registryUrl = pathToFileURL(
    path.join(docsDir, "shared", "themeRegistry.js")
  ).href;
  const layoutsUrl = pathToFileURL(
    path.join(docsDir, "react", "src", "theme", "layouts.js")
  ).href;

  const [{ PALETTES, FAMILIES }, registry, { LAYOUTS, PRIMARY_LAYOUT_KEYS }] =
    await Promise.all([
      import(palettesUrl),
      import(registryUrl),
      import(layoutsUrl),
    ]);

  const layoutVariationsPath = path.join(docsDir, "layout-variations.json");
  const layoutVariations = JSON.parse(
    fs.readFileSync(layoutVariationsPath, "utf8")
  );
  const layoutProfileById = new Map(
    layoutVariations.layouts.map((entry) => [entry.id, entry])
  );

  // Build deterministic palette family lookup from FAMILIES in docs/shared/palettes.js
  const familyByPaletteKey = new Map();
  for (const family of FAMILIES) {
    const androidFamily = FAMILY_NAME_TO_ANDROID_ENUM[family.name];
    if (!androidFamily) {
      throw new Error(`Unrecognized palette family name: "${family.name}"`);
    }
    for (const key of family.keys) {
      familyByPaletteKey.set(key, androidFamily);
    }
  }

  // Export 21 canonical layouts in deterministic PRIMARY_LAYOUT_KEYS order
  const layouts = PRIMARY_LAYOUT_KEYS.map((canonicalId) => {
    const layoutDef = LAYOUTS[canonicalId];
    if (!layoutDef) {
      throw new Error(
        `Layout "${canonicalId}" missing from docs/react/src/theme/layouts.js`
      );
    }
    const profileDef = layoutProfileById.get(canonicalId);
    if (!profileDef) {
      throw new Error(
        `Layout "${canonicalId}" missing from docs/layout-variations.json`
      );
    }
    const meta = ANDROID_LAYOUT_METADATA[canonicalId];
    if (!meta) {
      throw new Error(
        `Layout "${canonicalId}" missing Android presentation metadata`
      );
    }

    const look = {
      head: String(layoutDef.look.head).toUpperCase(),
      card: String(layoutDef.look.card).toUpperCase(),
      seg: String(layoutDef.look.seg).toUpperCase(),
      chips: Boolean(layoutDef.look.chips),
      gapDp: parsePxToDp(layoutDef.look.gap, `${canonicalId}.look.gap`),
    };
    if (
      layoutDef.look.measure !== null &&
      layoutDef.look.measure !== undefined
    ) {
      look.measureDp = parseMeasureToDp(
        layoutDef.look.measure,
        `${canonicalId}.look.measure`
      );
    }

    return {
      canonicalId,
      androidKey: meta.androidKey,
      constName: meta.constName,
      name: meta.name,
      canonicalName: layoutDef.name,
      subtitle: meta.subtitle,
      navChrome: meta.navChrome,
      cornerSmallDp: parsePxToDp(layoutDef.s.rs, `${canonicalId}.s.rs`),
      cornerMediumDp: parsePxToDp(layoutDef.s.rp, `${canonicalId}.s.rp`),
      cornerLargeDp: parsePxToDp(layoutDef.s.rl, `${canonicalId}.s.rl`),
      navIndicatorRadiusDp: parseCornerRadiiDp(
        layoutDef.s.navr,
        `${canonicalId}.s.navr`
      ),
      borderWidthDp: meta.borderWidthDp,
      useVoidBackground: meta.useVoidBackground,
      uppercaseHeaders: meta.uppercaseHeaders,
      displayFontFamily: meta.displayFontFamily,
      bodyFontFamily: meta.bodyFontFamily,
      displayFontToken: meta.displayFontToken,
      bodyFontToken: meta.bodyFontToken,
      spacingUnitDp: parsePxToDp(layoutDef.s.pad, `${canonicalId}.s.pad`),
      headerLetterSpacing: meta.headerLetterSpacing,
      look,
      cornerProfile: profileDef.cornerProfile,
      densityProfile: profileDef.densityProfile,
      motionProfile: profileDef.motionProfile,
      shadowPolicy: meta.shadowPolicy,
    };
  });

  // Export 64 canonical palettes in deterministic PALETTES order
  const keyToJsonId = buildPaletteJsonMap(docsDir, registry.PALETTE_ALIASES);
  const palettes = Object.entries(PALETTES).map(([canonicalId, pal]) => {
    const family = familyByPaletteKey.get(canonicalId);
    if (!family) {
      throw new Error(
        `Palette "${canonicalId}" is not assigned to any family in docs/shared/palettes.js`
      );
    }

    const colors = {};
    for (const colorKey of PALETTE_COLOR_KEYS) {
      const val = pal.c[colorKey];
      if (typeof val !== "string" || !HEX6_RE.test(val)) {
        throw new Error(
          `Palette "${canonicalId}" missing or invalid hex color "${colorKey}": ${JSON.stringify(
            val
          )}`
        );
      }
      colors[colorKey] = val;
    }

    const surfaceTokens = {};
    for (const tokenKey of SURFACE_TOKEN_KEYS) {
      const val = pal.c[tokenKey];
      if (typeof val !== "string" || !HEX6_RE.test(val)) {
        throw new Error(
          `Palette "${canonicalId}" missing or invalid surface token "${tokenKey}": ${JSON.stringify(
            val
          )}`
        );
      }
      surfaceTokens[tokenKey] = val;
    }

    const { data: canonicalJson } = loadCanonicalPaletteJson(
      docsDir,
      canonicalId,
      keyToJsonId
    );
    const colorScheme = extractColorSchemeOverrides(canonicalJson, canonicalId);
    const effects =
      canonicalJson.effects && typeof canonicalJson.effects === "object"
        ? structuredClone(canonicalJson.effects)
        : {};
    const desktopAdaptation = convertDesktopAdaptation(
      canonicalJson.adaptation?.desktopAdaptation,
      `palettes.${canonicalId}.desktopAdaptation`
    );

    const entry = {
      canonicalId,
      androidKey: ANDROID_PALETTE_KEY_OVERRIDES[canonicalId] || canonicalId,
      name: pal.name,
      light: Boolean(pal.light),
      note: pal.note,
      family,
      colors,
      surfaceTokens,
      effects,
      desktopAdaptation,
    };
    if (colorScheme) {
      entry.colorScheme = colorScheme;
    }
    return entry;
  });

  const layoutAliases = buildLayoutAliases(registry.LAYOUT_ALIASES);
  const paletteAliases = buildPaletteAliases(registry.PALETTE_ALIASES);

  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);

  const desktopAdaptation = convertDesktopAdaptation(
    layoutVariations.adaptation?.desktopAdaptation,
    "desktopAdaptation"
  );

  let payloadCore = {
    $schema: SCHEMA_ID,
    source: SOURCE_URL,
    schemaVersion: SCHEMA_VERSION,
    desktopAdaptation,
    densityTokens: structuredClone(CANONICAL_DENSITY_TOKENS),
    tactileBevel: structuredClone(CANONICAL_TACTILE_BEVEL),
    layoutAliases,
    paletteAliases,
    layouts,
    palettes,
  };

  if (includeAndroidOverrides) {
    const overridesPath = path.join(
      docsDir,
      "shared",
      "android-overrides.json"
    );
    if (fs.existsSync(overridesPath)) {
      const overrides = JSON.parse(fs.readFileSync(overridesPath, "utf8"));
      payloadCore = applyOverrides(payloadCore, overrides);
    }
  }

  const contentHash = computeContentHash(payloadCore);

  return {
    $schema: payloadCore.$schema,
    source: payloadCore.source,
    schemaVersion: payloadCore.schemaVersion,
    sourceCommit: resolvedCommit,
    contentHash,
    desktopAdaptation: payloadCore.desktopAdaptation,
    densityTokens: payloadCore.densityTokens,
    tactileBevel: payloadCore.tactileBevel,
    layoutAliases: payloadCore.layoutAliases,
    paletteAliases: payloadCore.paletteAliases,
    layouts: payloadCore.layouts,
    palettes: payloadCore.palettes,
  };
}

/**
 * Validate an exported schema v7 canonical token bundle against
 * schemas/android-canonical-tokens.schema.v7.json.
 */
export function validateAndroidTokenBundle(
  bundle,
  schemaPath = path.join(
    DEFAULT_REPO_ROOT,
    "schemas",
    "android-canonical-tokens.schema.v7.json"
  )
) {
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const errors = validateJsonAgainstSchema(bundle, schema);
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function serializeAndroidTokenBundle(bundle) {
  return `${formatJsonDeterministic(bundle, 0, 0)}\n`;
}

function parseCliArgs(argv) {
  const options = {
    outPath: null,
    skinContractsOutPath: null,
    skinContractsV2OutPath: null,
    validate: false,
    sourceCommit: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--validate") {
      options.validate = true;
    } else if (arg === "--out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--out requires a destination file path");
      }
      options.outPath = next;
      i += 1;
    } else if (arg === "--skin-contracts-out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error(
          "--skin-contracts-out requires a destination file path"
        );
      }
      options.skinContractsOutPath = next;
      i += 1;
    } else if (arg === "--skin-contracts-v2-out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error(
          "--skin-contracts-v2-out requires a destination file path"
        );
      }
      options.skinContractsV2OutPath = next;
      i += 1;
    } else if (arg === "--source-commit") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--source-commit requires a commit SHA");
      }
      options.sourceCommit = next;
      i += 1;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }
  return options;
}

async function main() {
  const options = parseCliArgs(process.argv.slice(2));
  if (options.help) {
    console.log(
      [
        "Usage: node scripts/export-android-tokens.mjs [options]",
        "",
        "Options:",
        "  --out <path>                    Write canonical-tokens.json (schema v7) to <path> instead of stdout",
        "  --skin-contracts-out <path>     Write stamped skin-contracts.v1.json to <path>",
        "  --skin-contracts-v2-out <path>  Write stamped skin-contracts.v2.json to <path>",
        "  --validate                      Validate exported bundle(s) against canonical schemas",
        "  --source-commit <sha>           Override git commit SHA in provenance metadata",
        "  -h, --help                      Show this help message",
      ].join("\n")
    );
    return;
  }

  if (options.skinContractsOutPath) {
    if (options.validate) {
      const skinValidation = validateSkinContracts(DEFAULT_REPO_ROOT);
      if (!skinValidation.valid) {
        console.error(
          `[export-android-tokens] skin-contracts.v1.json validation failed (${skinValidation.errors.length} error(s)):`
        );
        for (const err of skinValidation.errors) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
    }
    const stampedSkinContracts = exportAndroidSkinContracts({
      repoRoot: DEFAULT_REPO_ROOT,
      sourceCommit: options.sourceCommit ?? undefined,
      version: 1,
    });
    const resolvedSkinOut = path.resolve(
      process.cwd(),
      options.skinContractsOutPath
    );
    fs.mkdirSync(path.dirname(resolvedSkinOut), { recursive: true });
    fs.writeFileSync(
      resolvedSkinOut,
      serializeSkinContracts(stampedSkinContracts),
      "utf8"
    );
    console.log(
      `[export-android-tokens] Wrote skin-contracts.v${stampedSkinContracts.schemaVersion} to ${options.skinContractsOutPath} (commit=${stampedSkinContracts.sourceCommit}, hash=${stampedSkinContracts.contentHash}).`
    );
    if (!options.outPath && !options.skinContractsV2OutPath) {
      return;
    }
  }

  if (options.skinContractsV2OutPath) {
    if (options.validate) {
      const skinV2Validation = validateSkinContractsV2(DEFAULT_REPO_ROOT);
      if (!skinV2Validation.valid) {
        console.error(
          `[export-android-tokens] skin-contracts.v2.json validation failed (${skinV2Validation.errors.length} error(s)):`
        );
        for (const err of skinV2Validation.errors) {
          console.error(`  - ${err}`);
        }
        process.exit(1);
      }
    }
    const stampedSkinContractsV2 = exportAndroidSkinContracts({
      repoRoot: DEFAULT_REPO_ROOT,
      sourceCommit: options.sourceCommit ?? undefined,
      version: 2,
    });
    const resolvedSkinV2Out = path.resolve(
      process.cwd(),
      options.skinContractsV2OutPath
    );
    fs.mkdirSync(path.dirname(resolvedSkinV2Out), { recursive: true });
    fs.writeFileSync(
      resolvedSkinV2Out,
      serializeSkinContracts(stampedSkinContractsV2),
      "utf8"
    );
    console.log(
      `[export-android-tokens] Wrote skin-contracts.v${stampedSkinContractsV2.schemaVersion} to ${options.skinContractsV2OutPath} (commit=${stampedSkinContractsV2.sourceCommit}, hash=${stampedSkinContractsV2.contentHash}).`
    );
    if (!options.outPath) {
      return;
    }
  }

  const bundle = await exportAndroidTokens({
    repoRoot: DEFAULT_REPO_ROOT,
    sourceCommit: options.sourceCommit ?? undefined,
  });

  if (options.validate) {
    const result = validateAndroidTokenBundle(bundle);
    if (!result.valid) {
      console.error(
        `[export-android-tokens] Schema v${bundle.schemaVersion} validation failed (${result.errors.length} error(s)):`
      );
      for (const err of result.errors) {
        console.error(`  - ${err}`);
      }
      process.exit(1);
    }
  }

  const serialized = serializeAndroidTokenBundle(bundle);

  if (options.outPath) {
    const resolvedOut = path.resolve(process.cwd(), options.outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, serialized, "utf8");
    console.log(
      `[export-android-tokens] Wrote schema v${
        bundle.schemaVersion
      } bundle to ${options.outPath} (${bundle.palettes.length} palettes × ${
        PALETTE_COLOR_KEYS.length + SURFACE_TOKEN_KEYS.length
      } colors, ${bundle.layouts.length} layouts, hash=${bundle.contentHash}).`
    );
  } else if (!options.validate) {
    process.stdout.write(serialized);
  } else {
    console.log(
      `[export-android-tokens] OK: Schema v${
        bundle.schemaVersion
      } bundle valid (${bundle.palettes.length} palettes × ${
        PALETTE_COLOR_KEYS.length + SURFACE_TOKEN_KEYS.length
      } colors, ${bundle.layouts.length} layouts, hash=${bundle.contentHash}).`
    );
  }
}

const isDirectExecution =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isDirectExecution) {
  main().catch((err) => {
    console.error(`[export-android-tokens] Error: ${err.message}`);
    process.exit(1);
  });
}
