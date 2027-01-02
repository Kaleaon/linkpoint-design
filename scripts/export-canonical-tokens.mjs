#!/usr/bin/env node
/**
 * Deterministic Platform-Neutral Schema v6 Canonical Design Token Exporter
 *
 * Reads canonical design sources in Kaleaon/linkpoint-design:
 *   - docs/shared/palettes.js         (64 palettes × 34 color keys + families)
 *   - docs/shared/themeRegistry.js    (canonical palette & layout aliases)
 *   - docs/react/src/theme/layouts.js (21 canonical layouts + geometry + navr)
 *   - docs/layout-variations.json     (corner/density/motion profiles +
 *     top-level adaptation.desktopAdaptation)
 *   - docs/*.json                     (per-palette Ktheme effects metadata +
 *     per-palette adaptation.desktopAdaptation)
 *
 * Produces a deterministic platform-neutral schema v6 `canonical-tokens.json`
 * bundle usable by Apple, Android, and downstream clients with:
 *   - All 64 palettes (27 color keys including muted, onok, onerr, onwarn +
 *     7 explicit M3 surfaceTokens, effects, and per-palette desktopAdaptation)
 *   - All 21 layouts (geometry, explicit four-corner navIndicatorRadiusDp,
 *     displayFontToken/bodyFontToken, corner/density/motion profiles,
 *     shadowPolicy, look, and desktopAdaptation)
 *   - Backward-compatible layoutAliases and paletteAliases
 *   - Upstream provenance metadata (sourceCommit, contentHash)
 *
 * Usage:
 *   node scripts/export-canonical-tokens.mjs [--out <path>] [--validate] [--check-deterministic] [--source-commit <sha>]
 */

import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { formatJsonDeterministic } from "./sync-community-themes.mjs";
import { lum, ratio } from "../docs/shared/color.js";
import { validateJsonAgainstSchema } from "../tools/v2-schema-validator.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const DEFAULT_REPO_ROOT = path.resolve(__dirname, "..");

export const SCHEMA_VERSION = 7;
export const CANONICAL_SCHEMA_ID =
  "https://kaleaon.github.io/linkpoint-design/schemas/canonical-tokens.schema.v7.json";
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

export const STARGATE_TELEMETRY_KEYS = Object.freeze([
  "chevronCount",
  "chevronNarrowWidthThresholdDp",
  "chevronFullPreferredGapDp",
  "chevronNarrowMinGapDp",
  "chevronNarrowMaxGapDp",
  "chevronTipMaxWidthRatio",
  "chevronTipMaxHeightRatio",
  "chevronMaxTipDp",
  "chevronMinStripHeightDp",
  "chevronAccentPreferredGapDp",
  "chevronAccentMaxTipDp",
  "chevronAccentTipMaxWidthRatio",
  "notchCount",
  "notchMinSurfaceWidthDp",
  "notchMinSurfaceHeightDp",
  "notchWidthDp",
  "notchHeightDp",
  "notchGapDp",
  "notchTipInsetDp",
  "notchCenterAlpha",
  "notchSideAlpha",
  "headerCompactInlineMinWidthDp",
  "headerCompactInlineWideWidthDp",
  "headerCompactInlineStripWideWidthDp",
  "headerCompactInlineStripCompactWidthDp",
  "headerCompactInlineStripHeightDp",
  "headerCompactInlineReadoutMaxWidthDp",
  "headerCompactHairlineStripMaxWidthDp",
  "headerCompactHairlineStripHeightDp",
  "headerFullStripMaxWidthDp",
  "headerFullStripHeightDp",
  "desktopMenuStripWideWidthDp",
  "desktopMenuReadoutBreakpointDp",
  "desktopMenuMediumBreakpointDp",
  "desktopMenuStripMinBreakpointDp",
  "desktopMenuStripMediumWidthDp",
  "desktopMenuStripCompactWidthDp",
  "desktopMenuReadoutMaxWidthDp",
]);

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
  "onTertiary",
  "tertiaryContainer",
  "onTertiaryContainer",
  "errorContainer",
  "onErrorContainer",
  "surfaceVariant",
  "outline",
  "inverseSurface",
  "inverseOnSurface",
  "inversePrimary",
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

export const PALETTE_CONTRAST_FG_KEYS = Object.freeze([
  "ink",
  "ink2",
  "muted",
  "ok",
  "info",
  "err",
  "warn",
]);

export const PALETTE_CONTRAST_BG_KEYS = Object.freeze(["bg", "surf", "surf2"]);

export const PALETTE_CONTRAST_MIN_RATIO = 4.5;
export const WCAG21_SRGB_LINEARIZATION_THRESHOLD = 0.04045;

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

export const VALID_SLIDER_TRACK_STYLES = Object.freeze([
  "ROUNDED",
  "SHARP",
  "HAIRLINE",
  "TACTILE_GROOVE",
  "CHAMFERED",
  "SEGMENTED_BLOCKS",
  "SEGMENTED_PILLS",
]);

export const VALID_LOGIN_HEADER_STYLES = Object.freeze([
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
]);

export const VALID_PREVIEW_CARD_CHROMES = Object.freeze([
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
]);

const HEX6_RE = /^#[0-9A-Fa-f]{6}$/;
const SLUG_RE = /^[a-z0-9-]+$/;

export const WEARABLE_DERIVED_DARK_TOKEN_KEYS = Object.freeze([
  "background",
  "surface",
  "onSurface",
  "primary",
  "onPrimary",
  "secondary",
  "onSecondary",
  "outline",
]);

export const FAMILY_NAME_TO_ENUM = Object.freeze({
  "TERMINAL & NEON": "TERMINAL_NEON",
  "MODERN DARK": "MODERN_DARK",
  "CONSOLE & AMBER": "CONSOLE_AMBER",
  "METAL & JEWEL": "METAL_JEWEL",
  DAYLIGHT: "DAYLIGHT",
});

/**
 * Backward-compatible palette key overrides for saved per-account preferences.
 */
export const PALETTE_KEY_OVERRIDES = Object.freeze({
  pipboy: "pipboy_green",
});

/**
 * Shared presentation metadata for the 21 canonical layouts.
 * Geometry (corners, nav indicator radii, spacing, gap, look) and profiles
 * are always read dynamically from docs/react/src/theme/layouts.js and
 * docs/layout-variations.json.
 */
export const LAYOUT_METADATA = Object.freeze({
  terminal: {
    key: "terminal",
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
    headerLetterSpacing: 1.2,
  },
  pipboy: {
    key: "pipboy",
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
    headerLetterSpacing: 1.3,
  },
  swiss: {
    key: "swiss",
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
    headerLetterSpacing: 0.2,
  },
  brutalist: {
    key: "brutalist",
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
    headerLetterSpacing: 0,
  },
  skeuomorph: {
    key: "skeuomorph",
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
    headerLetterSpacing: 0.1,
  },
  lcars: {
    key: "lcars",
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
    headerLetterSpacing: 1.5,
  },
  metro: {
    key: "metro",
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
    headerLetterSpacing: -0.25,
  },
  frutiger_aero: {
    key: "frutiger_aero",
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
    headerLetterSpacing: 0.96,
  },
  art_deco: {
    key: "rule_rail",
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
    headerLetterSpacing: 1.4,
  },
  press: {
    key: "press",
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
    headerLetterSpacing: 0.4,
  },
  modern_glass: {
    key: "liquid_glass",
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
    headerLetterSpacing: 0.64,
  },
  material3: {
    key: "m3_expressive",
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
    headerLetterSpacing: 0,
  },
  cyberpunk: {
    key: "cyberpunk",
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
    headerLetterSpacing: 1.2,
  },
  retro_os: {
    key: "win95",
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
    headerLetterSpacing: 0,
  },
  polished: {
    key: "polished",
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
    headerLetterSpacing: 0.2,
  },
  orbital: {
    key: "orbital",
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
    headerLetterSpacing: 0.8,
  },
  compact: {
    key: "compact",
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
    headerLetterSpacing: 0.2,
  },
  stargate: {
    key: "stargate",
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
    headerLetterSpacing: 1.2,
  },
  winamp: {
    key: "winamp",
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
    headerLetterSpacing: 0.9,
  },
  psp_xmb: {
    key: "psp_xmb",
    constName: "PSP_XMB",
    name: "PSP XMB",
    subtitle:
      "Cross-Media icon bar floating over serene wave ribbons with pivot headers",
    navChrome: "PSP_XMB",
    borderWidthDp: 1,
    useVoidBackground: false,
    uppercaseHeaders: false,
    displayFontFamily: "SansSerif",
    bodyFontFamily: "SansSerif",
    displayFontToken: "INTER",
    bodyFontToken: "INTER",
    headerLetterSpacing: 0.4,
  },
  mac_aqua: {
    key: "mac_aqua",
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
    headerLetterSpacing: 0.1,
  },
});

export const STARGATE_DESKTOP_ADAPTATION = Object.freeze({
  windowChrome: Object.freeze({
    titleBarHeightDp: 26,
    headerStyle: "STARGATE_TACTICAL",
    cornerStyle: "SHARP",
    panelRadiusDp: 6,
    controlRadiusDp: 4,
    borderWidthDp: 1,
    shadow: Object.freeze({
      enabled: true,
      offsetXDp: 0,
      offsetYDp: 14,
      blurRadiusDp: 36,
      color: "#00000080",
    }),
  }),
  menuBar: Object.freeze({
    heightDp: 28,
    fontSizeSp: 11,
    letterSpacingEm: 0.08,
    textTransform: "UPPERCASE",
    dropdownRadiusDp: 6,
    dropdownShadow: Object.freeze({
      enabled: true,
      offsetXDp: 0,
      offsetYDp: 12,
      blurRadiusDp: 28,
      color: "#00000066",
    }),
  }),
  taskbar: Object.freeze({
    heightDp: 40,
    buttonRadiusDp: 4,
    dockAlignment: "LEFT",
    quickChatBorderRadiusDp: 4,
  }),
  cameraHud: Object.freeze({
    panelRadiusDp: 6,
    buttonRadiusDp: 4,
    shadow: Object.freeze({
      enabled: true,
      offsetXDp: 0,
      offsetYDp: 8,
      blurRadiusDp: 20,
      color: "#0000004D",
    }),
  }),
  sweep: Object.freeze({
    elbowWidthDp: 30,
    titleCapRadiusDp: 4,
    accentBand: "PRIMARY",
    showElbowBar: false,
  }),
});

export const STARGATE_TELEMETRY = Object.freeze({
  chevronCount: 7,
  chevronNarrowWidthThresholdDp: 140,
  chevronFullPreferredGapDp: 6,
  chevronNarrowMinGapDp: 2,
  chevronNarrowMaxGapDp: 3,
  chevronTipMaxWidthRatio: 0.22,
  chevronTipMaxHeightRatio: 0.4,
  chevronMaxTipDp: 4,
  chevronMinStripHeightDp: 10,
  chevronAccentPreferredGapDp: 4,
  chevronAccentMaxTipDp: 2.5,
  chevronAccentTipMaxWidthRatio: 0.25,
  notchCount: 3,
  notchMinSurfaceWidthDp: 64,
  notchMinSurfaceHeightDp: 20,
  notchWidthDp: 8,
  notchHeightDp: 2.5,
  notchGapDp: 4,
  notchTipInsetDp: 2,
  notchCenterAlpha: 1,
  notchSideAlpha: 0.72,
  headerCompactInlineMinWidthDp: 480,
  headerCompactInlineWideWidthDp: 600,
  headerCompactInlineStripWideWidthDp: 112,
  headerCompactInlineStripCompactWidthDp: 92,
  headerCompactInlineStripHeightDp: 10,
  headerCompactInlineReadoutMaxWidthDp: 56,
  headerCompactHairlineStripMaxWidthDp: 112,
  headerCompactHairlineStripHeightDp: 6,
  headerFullStripMaxWidthDp: 168,
  headerFullStripHeightDp: 10,
  desktopMenuStripWideWidthDp: 96,
  desktopMenuReadoutBreakpointDp: 960,
  desktopMenuMediumBreakpointDp: 700,
  desktopMenuStripMinBreakpointDp: 560,
  desktopMenuStripMediumWidthDp: 76,
  desktopMenuStripCompactWidthDp: 64,
  desktopMenuReadoutMaxWidthDp: 224,
});

function normalizeShadowPolicy(rawPolicy, label = "shadowPolicy") {
  if (typeof rawPolicy !== "string" || rawPolicy.trim() === "") {
    throw new Error(
      `Missing shadowPolicy for ${label}: ${JSON.stringify(rawPolicy)}`
    );
  }
  const normalized = rawPolicy.trim().toUpperCase();
  if (!VALID_SHADOW_POLICIES.includes(normalized)) {
    throw new Error(
      `Unsupported shadowPolicy for ${label}: "${rawPolicy}" (expected one of ${VALID_SHADOW_POLICIES.join(
        ", "
      )})`
    );
  }
  return normalized;
}

export function validateShadowPolicyParity(
  bundle,
  layoutVariationsPath = path.join(
    DEFAULT_REPO_ROOT,
    "docs",
    "layout-variations.json"
  )
) {
  const errors = [];
  if (
    bundle &&
    Array.isArray(bundle.layouts) &&
    layoutVariationsPath &&
    fs.existsSync(layoutVariationsPath)
  ) {
    const layoutVariations = JSON.parse(
      fs.readFileSync(layoutVariationsPath, "utf8")
    );
    const expectedShadowByLayout = new Map(
      (layoutVariations.layouts || []).map((entry) => [
        entry.id,
        String(entry.shadowPolicy || "").toUpperCase(),
      ])
    );
    for (const layout of bundle.layouts) {
      if (!layout || typeof layout !== "object") continue;
      const expected = expectedShadowByLayout.get(layout.canonicalId);
      if (expected && layout.shadowPolicy !== expected) {
        errors.push(
          `layouts[${layout.canonicalId}].shadowPolicy: expected "${expected}" from docs/layout-variations.json, got "${layout.shadowPolicy}"`
        );
      }
    }
  }
  return errors;
}

/**
 * Explicit dp/pt approximations for CSS `ch` reading-measure tokens.
 * Maintained as an allowlist so any upstream change to `layoutDef.look.measure`
 * fails fast during export rather than silently emitting a stale value.
 */
export const MEASURE_CH_TO_DP = Object.freeze({
  "58ch": 520,
});

/**
 * Convert a CSS reading-measure token (e.g., `"58ch"` or `"520px"`) to dp/pt.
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
 * Parse a single CSS pixel value (e.g., "0", "0px", "12px", "999px") to a non-negative number.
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
 * four-corner object: { topStart, topEnd, bottomEnd, bottomStart }.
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
 * whitespace, trailing-zero-stripped numbers).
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
 * Convert a CSS/kebab-case token (e.g. "terminal-bar") to an enum token ("TERMINAL_BAR").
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

export function convertStargateTelemetry(
  rawTelemetry,
  label = "stargateTelemetry"
) {
  if (!rawTelemetry || typeof rawTelemetry !== "object") {
    throw new Error(`Invalid ${label} block in canonical design sources`);
  }
  const result = {};
  for (const key of STARGATE_TELEMETRY_KEYS) {
    const val = requireFiniteNumber(rawTelemetry[key], `${label}.${key}`);
    if (val < 0) {
      throw new Error(`Negative number for ${label}.${key}: ${val}`);
    }
    result[key] = val;
  }
  return result;
}

/**
 * Convert a canonical `adaptation.desktopAdaptation` source block into the
 * schema v7 desktopAdaptation object (dp/sp numbers, enum tokens, #RRGGBBAA
 * shadow colors).
 */
export function convertDesktopAdaptation(
  rawAdaptation,
  label = "desktopAdaptation",
  fallbackAdaptation = null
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
      shadow:
        windowChrome.shadow !== undefined
          ? parseCssShadow(windowChrome.shadow, `${label}.windowChrome.shadow`)
          : fallbackAdaptation?.windowChrome?.shadow
            ? structuredClone(fallbackAdaptation.windowChrome.shadow)
            : parseCssShadow(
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
      dropdownShadow:
        menuBar.dropdownShadow !== undefined
          ? parseCssShadow(
              menuBar.dropdownShadow,
              `${label}.menuBar.dropdownShadow`
            )
          : fallbackAdaptation?.menuBar?.dropdownShadow
            ? structuredClone(fallbackAdaptation.menuBar.dropdownShadow)
            : parseCssShadow(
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
      shadow:
        cameraHud.shadow !== undefined
          ? parseCssShadow(cameraHud.shadow, `${label}.cameraHud.shadow`)
          : fallbackAdaptation?.cameraHud?.shadow
            ? structuredClone(fallbackAdaptation.cameraHud.shadow)
            : parseCssShadow(cameraHud.shadow, `${label}.cameraHud.shadow`),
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

function requireHex6(rawValue, label) {
  if (typeof rawValue !== "string" || !HEX6_RE.test(rawValue)) {
    throw new Error(
      `Invalid 6-digit hex color for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  return rawValue;
}

function requireNumberInRange(
  rawValue,
  min,
  max,
  label,
  { integer = false } = {}
) {
  const num = requireFiniteNumber(rawValue, label);
  if (integer && !Number.isInteger(num)) {
    throw new Error(
      `Expected integer for ${label}: ${JSON.stringify(rawValue)}`
    );
  }
  if (num < min || num > max) {
    throw new Error(
      `Out-of-range value for ${label}: ${num} (expected [${min}, ${max}])`
    );
  }
  return num;
}

/**
 * Extract and validate a canonical `adaptation.wearableAdaptation` block
 * matching docs/palette-schema.v3.json, enforcing OLED #000000 canvas,
 * surface elevation luminance bounds, WCAG 2.2 AA contrast, and Ambient AOD
 * burn-in guardrails.
 */
export function convertWearableAdaptation(
  rawAdaptation,
  label = "wearableAdaptation"
) {
  if (
    !rawAdaptation ||
    typeof rawAdaptation !== "object" ||
    Array.isArray(rawAdaptation)
  ) {
    throw new Error(`Missing ${label} block in canonical design sources`);
  }

  if (rawAdaptation.oledCanvas !== "#000000") {
    throw new Error(
      `Invalid ${label}.oledCanvas: expected "#000000", got ${JSON.stringify(
        rawAdaptation.oledCanvas
      )}`
    );
  }

  const rawBounds = rawAdaptation.surfaceElevationBounds;
  if (!rawBounds || typeof rawBounds !== "object" || Array.isArray(rawBounds)) {
    throw new Error(`Missing ${label}.surfaceElevationBounds block`);
  }
  const minLuminance = requireNumberInRange(
    rawBounds.minLuminance,
    0,
    0.05,
    `${label}.surfaceElevationBounds.minLuminance`
  );
  const maxLuminance = requireNumberInRange(
    rawBounds.maxLuminance,
    0.005,
    0.12,
    `${label}.surfaceElevationBounds.maxLuminance`
  );
  if (minLuminance > maxLuminance) {
    throw new Error(
      `Invalid ${label}.surfaceElevationBounds: minLuminance (${minLuminance}) > maxLuminance (${maxLuminance})`
    );
  }
  const maxSurfaceHex = requireHex6(
    rawBounds.maxSurfaceHex,
    `${label}.surfaceElevationBounds.maxSurfaceHex`
  );
  const maxSurfaceLum = lum(maxSurfaceHex);
  if (maxSurfaceLum > maxLuminance) {
    throw new Error(
      `Invalid ${label}.surfaceElevationBounds.maxSurfaceHex (${maxSurfaceHex}): luminance ${maxSurfaceLum.toFixed(
        4
      )} exceeds maxLuminance ${maxLuminance}`
    );
  }
  const maxElevationDp = requireNumberInRange(
    rawBounds.maxElevationDp,
    0,
    8,
    `${label}.surfaceElevationBounds.maxElevationDp`
  );

  const rawCounterpart = rawAdaptation.darkCounterpartId;
  let darkCounterpartId;
  if (rawCounterpart === null) {
    darkCounterpartId = null;
  } else if (
    typeof rawCounterpart === "string" &&
    SLUG_RE.test(rawCounterpart)
  ) {
    darkCounterpartId = rawCounterpart;
  } else {
    throw new Error(
      `Invalid ${label}.darkCounterpartId: expected null or kebab-case slug, got ${JSON.stringify(
        rawCounterpart
      )}`
    );
  }

  const rawDerived = rawAdaptation.derivedDarkTokens;
  let derivedDarkTokens;
  if (rawDerived === null) {
    derivedDarkTokens = null;
  } else if (
    rawDerived &&
    typeof rawDerived === "object" &&
    !Array.isArray(rawDerived)
  ) {
    derivedDarkTokens = {};
    for (const tokenKey of WEARABLE_DERIVED_DARK_TOKEN_KEYS) {
      derivedDarkTokens[tokenKey] = requireHex6(
        rawDerived[tokenKey],
        `${label}.derivedDarkTokens.${tokenKey}`
      );
    }
    if (derivedDarkTokens.background !== "#000000") {
      throw new Error(
        `Invalid ${label}.derivedDarkTokens.background: expected "#000000", got ${JSON.stringify(
          derivedDarkTokens.background
        )}`
      );
    }
    const surfLum = lum(derivedDarkTokens.surface);
    if (surfLum > maxLuminance) {
      throw new Error(
        `Invalid ${label}.derivedDarkTokens.surface (${
          derivedDarkTokens.surface
        }): luminance ${surfLum.toFixed(
          4
        )} exceeds surfaceElevationBounds.maxLuminance (${maxLuminance})`
      );
    }
    const contrastChecks = [
      [
        "onSurface vs background",
        derivedDarkTokens.onSurface,
        derivedDarkTokens.background,
        4.5,
      ],
      [
        "onSurface vs surface",
        derivedDarkTokens.onSurface,
        derivedDarkTokens.surface,
        4.5,
      ],
      [
        "primary vs background",
        derivedDarkTokens.primary,
        derivedDarkTokens.background,
        4.5,
      ],
      [
        "onPrimary vs primary",
        derivedDarkTokens.onPrimary,
        derivedDarkTokens.primary,
        4.5,
      ],
      [
        "secondary vs background",
        derivedDarkTokens.secondary,
        derivedDarkTokens.background,
        4.5,
      ],
      [
        "onSecondary vs secondary",
        derivedDarkTokens.onSecondary,
        derivedDarkTokens.secondary,
        4.5,
      ],
      [
        "outline vs surface",
        derivedDarkTokens.outline,
        derivedDarkTokens.surface,
        3.0,
      ],
    ];
    for (const [pairLabel, fg, bg, minRatio] of contrastChecks) {
      const actual = ratio(fg, bg);
      if (actual < minRatio) {
        throw new Error(
          `Invalid ${label}.derivedDarkTokens (${pairLabel}): ${fg} on ${bg} contrast ${actual.toFixed(
            2
          )}:1 < ${minRatio}:1`
        );
      }
    }
  } else {
    throw new Error(
      `Invalid ${label}.derivedDarkTokens: expected object or null, got ${JSON.stringify(
        rawDerived
      )}`
    );
  }

  const rawAod = rawAdaptation.ambientAod;
  if (!rawAod || typeof rawAod !== "object" || Array.isArray(rawAod)) {
    throw new Error(`Missing ${label}.ambientAod block`);
  }
  const lowBitColorBudget = requireNumberInRange(
    rawAod.lowBitColorBudget,
    2,
    8,
    `${label}.ambientAod.lowBitColorBudget`,
    { integer: true }
  );
  const maxOnPixelRatio = requireNumberInRange(
    rawAod.maxOnPixelRatio,
    0.05,
    0.15,
    `${label}.ambientAod.maxOnPixelRatio`
  );
  const aodMaxLuminance = requireNumberInRange(
    rawAod.maxLuminance,
    0.05,
    0.6,
    `${label}.ambientAod.maxLuminance`
  );
  const textHex = requireHex6(rawAod.textHex, `${label}.ambientAod.textHex`);
  const accentHex = requireHex6(
    rawAod.accentHex,
    `${label}.ambientAod.accentHex`
  );
  const minTextContrastRatio = requireNumberInRange(
    rawAod.minTextContrastRatio,
    4.5,
    21,
    `${label}.ambientAod.minTextContrastRatio`
  );
  const textLum = lum(textHex);
  if (textLum > aodMaxLuminance) {
    throw new Error(
      `Invalid ${label}.ambientAod.textHex (${textHex}): luminance ${textLum.toFixed(
        4
      )} exceeds maxLuminance ${aodMaxLuminance}`
    );
  }
  const accentLum = lum(accentHex);
  if (accentLum > aodMaxLuminance) {
    throw new Error(
      `Invalid ${label}.ambientAod.accentHex (${accentHex}): luminance ${accentLum.toFixed(
        4
      )} exceeds maxLuminance ${aodMaxLuminance}`
    );
  }
  const textFloor = Math.max(4.5, minTextContrastRatio);
  const textContrast = ratio(textHex, "#000000");
  if (textContrast < textFloor) {
    throw new Error(
      `Invalid ${label}.ambientAod.textHex (${textHex}): contrast vs #000000 is ${textContrast.toFixed(
        2
      )}:1 < ${textFloor}:1`
    );
  }
  const accentContrast = ratio(accentHex, "#000000");
  if (accentContrast < 4.5) {
    throw new Error(
      `Invalid ${label}.ambientAod.accentHex (${accentHex}): contrast vs #000000 is ${accentContrast.toFixed(
        2
      )}:1 < 4.5:1`
    );
  }

  return {
    oledCanvas: "#000000",
    surfaceElevationBounds: {
      minLuminance,
      maxLuminance,
      maxSurfaceHex,
      maxElevationDp,
    },
    darkCounterpartId,
    derivedDarkTokens,
    ambientAod: {
      lowBitColorBudget,
      maxOnPixelRatio,
      maxLuminance: aodMaxLuminance,
      textHex,
      accentHex,
      minTextContrastRatio,
    },
  };
}

export function validateLayoutDesktopAdaptation(
  canonicalId,
  layoutDesktopAdaptation,
  { cornerProfile, cornerMediumDp, shadowPolicy, borderWidthDp, headLook }
) {
  const errors = [];
  const prefix = `layouts.${canonicalId}.desktopAdaptation`;
  const wc = layoutDesktopAdaptation.windowChrome;
  const mb = layoutDesktopAdaptation.menuBar;
  const hud = layoutDesktopAdaptation.cameraHud;

  const normalizedCornerProfile = String(cornerProfile || "").toUpperCase();
  if (normalizedCornerProfile === "SHARP") {
    if (wc.cornerStyle !== "SHARP" && wc.cornerStyle !== "QUIET") {
      errors.push(
        `${prefix}.windowChrome.cornerStyle: expected "SHARP" or "QUIET" for SHARP cornerProfile, got "${wc.cornerStyle}"`
      );
    }
    if (wc.panelRadiusDp > 6) {
      errors.push(
        `${prefix}.windowChrome.panelRadiusDp: expected <= 6 for SHARP cornerProfile, got ${wc.panelRadiusDp}`
      );
    }
    if (wc.controlRadiusDp > 4) {
      errors.push(
        `${prefix}.windowChrome.controlRadiusDp: expected <= 4 for SHARP cornerProfile, got ${wc.controlRadiusDp}`
      );
    }
    if (cornerMediumDp === 0 && wc.panelRadiusDp !== 0) {
      errors.push(
        `${prefix}.windowChrome.panelRadiusDp: expected 0 to match canonical 0dp corners, got ${wc.panelRadiusDp}`
      );
    }
  } else if (normalizedCornerProfile === "PILLED") {
    if (wc.cornerStyle !== "PILL") {
      errors.push(
        `${prefix}.windowChrome.cornerStyle: expected "PILL" for PILLED cornerProfile, got "${wc.cornerStyle}"`
      );
    }
  } else if (normalizedCornerProfile === "ROUNDED") {
    if (wc.cornerStyle !== "ROUNDED" && wc.cornerStyle !== "PILL") {
      errors.push(
        `${prefix}.windowChrome.cornerStyle: expected "ROUNDED" or "PILL" for ROUNDED cornerProfile, got "${wc.cornerStyle}"`
      );
    }
  }

  const expectedShadowsEnabled = shadowPolicy === "ELEVATED";
  const shadowChecks = [
    ["windowChrome.shadow", wc.shadow],
    ["menuBar.dropdownShadow", mb.dropdownShadow],
    ["cameraHud.shadow", hud.shadow],
  ];
  for (const [shadowPath, shadowSpec] of shadowChecks) {
    if (shadowSpec.enabled !== expectedShadowsEnabled) {
      errors.push(
        `${prefix}.${shadowPath}.enabled: expected ${expectedShadowsEnabled} for shadowPolicy "${shadowPolicy}", got ${shadowSpec.enabled}`
      );
    }
  }

  if (wc.borderWidthDp !== borderWidthDp) {
    errors.push(
      `${prefix}.windowChrome.borderWidthDp: expected ${borderWidthDp} to match canonical borderWidthDp, got ${wc.borderWidthDp}`
    );
  }

  if (
    String(headLook || "").toUpperCase() === "SWEEP" &&
    wc.headerStyle === "STANDARD"
  ) {
    errors.push(
      `${prefix}.windowChrome.headerStyle: SWEEP layout must not use "STANDARD" headerStyle`
    );
  }

  return errors;
}

const PALETTE_HEADER_STYLE_LAYOUT_PARITY = Object.freeze({
  LCARS_ELBOW: {
    layoutId: "lcars",
    fallbackBorderWidthDp: 0,
    fallbackShadowsEnabled: false,
  },
});

export function validatePaletteDesktopAdaptation(
  canonicalId,
  paletteDesktopAdaptation,
  layoutsById = new Map()
) {
  const errors = [];
  const prefix = `palettes.${canonicalId}.desktopAdaptation`;
  const wc = paletteDesktopAdaptation.windowChrome;
  const mb = paletteDesktopAdaptation.menuBar;
  const hud = paletteDesktopAdaptation.cameraHud;

  const parityRule = PALETTE_HEADER_STYLE_LAYOUT_PARITY[wc.headerStyle];
  if (!parityRule) {
    return errors;
  }

  const canonicalLayout =
    layoutsById instanceof Map
      ? layoutsById.get(parityRule.layoutId)
      : layoutsById?.[parityRule.layoutId];
  const expectedBorderWidthDp =
    canonicalLayout?.desktopAdaptation?.windowChrome?.borderWidthDp ??
    parityRule.fallbackBorderWidthDp;
  const expectedShadowsEnabled =
    canonicalLayout?.desktopAdaptation?.windowChrome?.shadow?.enabled ??
    parityRule.fallbackShadowsEnabled;

  if (wc.borderWidthDp !== expectedBorderWidthDp) {
    errors.push(
      `${prefix}.windowChrome.borderWidthDp: expected ${expectedBorderWidthDp} to match canonical "${parityRule.layoutId}" layout borderWidthDp for headerStyle "${wc.headerStyle}", got ${wc.borderWidthDp}`
    );
  }

  const shadowChecks = [
    ["windowChrome.shadow", wc.shadow],
    ["menuBar.dropdownShadow", mb.dropdownShadow],
    ["cameraHud.shadow", hud.shadow],
  ];
  for (const [shadowPath, shadowSpec] of shadowChecks) {
    if (shadowSpec.enabled !== expectedShadowsEnabled) {
      errors.push(
        `${prefix}.${shadowPath}.enabled: expected ${expectedShadowsEnabled} to match canonical "${parityRule.layoutId}" layout shadow policy for headerStyle "${wc.headerStyle}", got ${shadowSpec.enabled}`
      );
    }
  }

  return errors;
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

export function buildLayoutAliases(registryLayoutAliases) {
  const aliases = {};
  for (const [canonicalId, meta] of Object.entries(LAYOUT_METADATA)) {
    if (meta.key !== canonicalId) {
      aliases[canonicalId] = meta.key;
    }
  }
  for (const [alias, canonicalId] of Object.entries(registryLayoutAliases)) {
    const meta = LAYOUT_METADATA[canonicalId];
    aliases[alias] = meta ? meta.key : canonicalId;
  }
  return aliases;
}

export function buildPaletteAliases(registryPaletteAliases) {
  const aliases = {};
  for (const [canonicalId, resolvedKey] of Object.entries(
    PALETTE_KEY_OVERRIDES
  )) {
    aliases[canonicalId] = resolvedKey;
  }
  for (const [alias, canonicalId] of Object.entries(registryPaletteAliases)) {
    aliases[alias] = PALETTE_KEY_OVERRIDES[canonicalId] || canonicalId;
  }
  return aliases;
}

/**
 * Read and assemble the shared canonical schema v6 data structures from
 * Kaleaon/linkpoint-design sources. Both the platform-neutral exporter and
 * platform adapters (such as Android) consume this core.
 */
export async function readCanonicalTokenSources({
  repoRoot = DEFAULT_REPO_ROOT,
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

  const desktopAdaptation = convertDesktopAdaptation(
    layoutVariations.adaptation?.desktopAdaptation,
    "desktopAdaptation"
  );

  // Build deterministic palette family lookup from FAMILIES in docs/shared/palettes.js
  const familyByPaletteKey = new Map();
  for (const family of FAMILIES) {
    const familyEnum = FAMILY_NAME_TO_ENUM[family.name];
    if (!familyEnum) {
      throw new Error(`Unrecognized palette family name: "${family.name}"`);
    }
    for (const key of family.keys) {
      familyByPaletteKey.set(key, familyEnum);
    }
  }

  // Export 21 canonical layouts in deterministic PRIMARY_LAYOUT_KEYS order
  const customDesktopAdaptationLayoutIds = new Set();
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
    const meta = LAYOUT_METADATA[canonicalId];
    if (!meta) {
      throw new Error(
        `Layout "${canonicalId}" missing canonical presentation metadata`
      );
    }

    const parityChecks = [
      ["cardLook", profileDef.cardLook, layoutDef.look?.card, "look.card"],
      ["headLook", profileDef.headLook, layoutDef.look?.head, "look.head"],
      ["segLook", profileDef.segLook, layoutDef.look?.seg, "look.seg"],
      ["navModel", profileDef.navModel, layoutDef.nav, "nav"],
    ];
    for (const [
      jsonField,
      jsonValue,
      layoutValue,
      layoutField,
    ] of parityChecks) {
      if (jsonValue !== layoutValue) {
        throw new Error(
          `Layout "${canonicalId}" parity mismatch: docs/layout-variations.json has ${jsonField}=${JSON.stringify(
            jsonValue
          )}, but docs/react/src/theme/layouts.js has ${layoutField}=${JSON.stringify(
            layoutValue
          )}`
        );
      }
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

    if (
      !profileDef.desktopAdaptation ||
      typeof profileDef.desktopAdaptation !== "object"
    ) {
      throw new Error(
        `Layout "${canonicalId}" missing required desktopAdaptation block in docs/layout-variations.json`
      );
    }
    customDesktopAdaptationLayoutIds.add(canonicalId);
    const layoutDesktopAdaptation = convertDesktopAdaptation(
      profileDef.desktopAdaptation,
      `layouts.${canonicalId}.desktopAdaptation`
    );
    const cornerSmallDp = parsePxToDp(layoutDef.s.rs, `${canonicalId}.s.rs`);
    const cornerMediumDp = parsePxToDp(layoutDef.s.rp, `${canonicalId}.s.rp`);
    const cornerLargeDp = parsePxToDp(layoutDef.s.rl, `${canonicalId}.s.rl`);
    const normalizedShadowPolicy = normalizeShadowPolicy(
      profileDef.shadowPolicy,
      `${canonicalId}.shadowPolicy`
    );
    const desktopAdaptationErrors = validateLayoutDesktopAdaptation(
      canonicalId,
      layoutDesktopAdaptation,
      {
        cornerProfile: profileDef.cornerProfile,
        cornerMediumDp,
        shadowPolicy: normalizedShadowPolicy,
        borderWidthDp: meta.borderWidthDp,
        headLook: look.head,
      }
    );
    if (desktopAdaptationErrors.length > 0) {
      throw new Error(
        `Layout "${canonicalId}" desktopAdaptation contradicts canonical tokens:\n  - ${desktopAdaptationErrors.join(
          "\n  - "
        )}`
      );
    }

    const stargateTelemetry = profileDef.stargateTelemetry
      ? convertStargateTelemetry(
          profileDef.stargateTelemetry,
          `layouts.${canonicalId}.stargateTelemetry`
        )
      : null;

    const sliderTrackStyle =
      profileDef.sliderTrackStyle || layoutDef.look?.sliderTrackStyle;
    const loginHeaderStyle =
      profileDef.loginHeaderStyle || layoutDef.look?.loginHeaderStyle;
    const previewCardChrome =
      profileDef.previewCardChrome || layoutDef.look?.previewCardChrome;

    if (!VALID_SLIDER_TRACK_STYLES.includes(sliderTrackStyle)) {
      throw new Error(
        `Layout "${canonicalId}" has invalid sliderTrackStyle: ${JSON.stringify(
          sliderTrackStyle
        )}`
      );
    }
    if (!VALID_LOGIN_HEADER_STYLES.includes(loginHeaderStyle)) {
      throw new Error(
        `Layout "${canonicalId}" has invalid loginHeaderStyle: ${JSON.stringify(
          loginHeaderStyle
        )}`
      );
    }
    if (!VALID_PREVIEW_CARD_CHROMES.includes(previewCardChrome)) {
      throw new Error(
        `Layout "${canonicalId}" has invalid previewCardChrome: ${JSON.stringify(
          previewCardChrome
        )}`
      );
    }

    const layoutEntry = {
      canonicalId,
      key: meta.key,
      constName: meta.constName,
      name: meta.name,
      canonicalName: layoutDef.name,
      subtitle: meta.subtitle,
      navChrome: meta.navChrome,
      sliderTrackStyle,
      loginHeaderStyle,
      previewCardChrome,
      cornerSmallDp,
      cornerMediumDp,
      cornerLargeDp,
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
      shadowPolicy: normalizedShadowPolicy,
      desktopAdaptation: layoutDesktopAdaptation,
      ...(stargateTelemetry ? { stargateTelemetry } : {}),
    };
    if (canonicalId === "stargate") {
      layoutEntry.stargateTelemetry = structuredClone(STARGATE_TELEMETRY);
    }
    return layoutEntry;
  });

  // Export 64 canonical palettes in deterministic PALETTES order
  const layoutsById = new Map(
    layouts.map((layout) => [layout.canonicalId, layout])
  );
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
    const paletteDesktopAdaptation = convertDesktopAdaptation(
      canonicalJson.adaptation?.desktopAdaptation,
      `palettes.${canonicalId}.desktopAdaptation`
    );
    const paletteDesktopAdaptationErrors = validatePaletteDesktopAdaptation(
      canonicalId,
      paletteDesktopAdaptation,
      layoutsById
    );
    if (paletteDesktopAdaptationErrors.length > 0) {
      throw new Error(
        `Palette "${canonicalId}" desktopAdaptation contradicts canonical layout tokens:\n  - ${paletteDesktopAdaptationErrors.join(
          "\n  - "
        )}`
      );
    }
    const paletteWearableAdaptation = convertWearableAdaptation(
      canonicalJson.adaptation?.wearableAdaptation,
      `palettes.${canonicalId}.wearableAdaptation`
    );

    const entry = {
      canonicalId,
      key: PALETTE_KEY_OVERRIDES[canonicalId] || canonicalId,
      name: pal.name,
      light: Boolean(pal.light),
      note: pal.note,
      family,
      colors,
      surfaceTokens,
      effects,
      desktopAdaptation: paletteDesktopAdaptation,
      wearableAdaptation: paletteWearableAdaptation,
    };
    if (colorScheme) {
      entry.colorScheme = colorScheme;
    }
    return entry;
  });

  const layoutAliases = buildLayoutAliases(registry.LAYOUT_ALIASES);
  const paletteAliases = buildPaletteAliases(registry.PALETTE_ALIASES);

  const motionContractsPath = path.join(docsDir, "motion-contracts.v1.json");
  if (!fs.existsSync(motionContractsPath)) {
    throw new Error(
      `Missing canonical motion contracts file: ${motionContractsPath}`
    );
  }
  const motionContracts = JSON.parse(
    fs.readFileSync(motionContractsPath, "utf8")
  );

  return {
    desktopAdaptation,
    densityTokens: structuredClone(CANONICAL_DENSITY_TOKENS),
    tactileBevel: structuredClone(CANONICAL_TACTILE_BEVEL),
    motionContracts,
    layoutAliases,
    paletteAliases,
    layouts,
    palettes,
    customDesktopAdaptationLayoutIds,
  };
}

/**
 * Export the deterministic platform-neutral schema v7 canonical-tokens bundle.
 */
export async function exportCanonicalTokens({
  repoRoot = DEFAULT_REPO_ROOT,
  sourceCommit,
} = {}) {
  const {
    desktopAdaptation,
    densityTokens,
    tactileBevel,
    motionContracts,
    layoutAliases,
    paletteAliases,
    layouts,
    palettes,
  } = await readCanonicalTokenSources({ repoRoot });

  const resolvedCommit =
    typeof sourceCommit === "string" && sourceCommit.trim() !== ""
      ? sourceCommit.trim()
      : resolveSourceCommit(repoRoot);

  const payloadCore = {
    $schema: CANONICAL_SCHEMA_ID,
    source: SOURCE_URL,
    schemaVersion: SCHEMA_VERSION,
    desktopAdaptation,
    densityTokens,
    tactileBevel,
    motionContracts,
    layoutAliases,
    paletteAliases,
    layouts,
    palettes,
  };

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
    motionContracts: payloadCore.motionContracts,
    layoutAliases: payloadCore.layoutAliases,
    paletteAliases: payloadCore.paletteAliases,
    layouts: payloadCore.layouts,
    palettes: payloadCore.palettes,
  };
}

function linearizeSrgbWcag21(channelByte) {
  const v = channelByte / 255;
  return v <= WCAG21_SRGB_LINEARIZATION_THRESHOLD
    ? v / 12.92
    : Math.pow((v + 0.055) / 1.055, 2.4);
}

/**
 * Compute WCAG 2.1 relative luminance for a 6-digit hex color using the
 * standard 0.04045 sRGB linearization threshold (matching Android's
 * ColorContrast.linearize / contrastRatio).
 */
export function relativeLuminanceWcag21(hex) {
  if (typeof hex !== "string" || !HEX6_RE.test(hex)) {
    throw new Error(
      `Invalid 6-digit hex color for WCAG 2.1 luminance: ${JSON.stringify(hex)}`
    );
  }
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return (
    0.2126 * linearizeSrgbWcag21(r) +
    0.7152 * linearizeSrgbWcag21(g) +
    0.0722 * linearizeSrgbWcag21(b)
  );
}

/**
 * Compute WCAG 2.1 contrast ratio between two 6-digit hex colors.
 */
export function contrastRatioWcag21(hexA, hexB) {
  const la = relativeLuminanceWcag21(hexA);
  const lb = relativeLuminanceWcag21(hexB);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Strict, zero-waiver WCAG 2.1 AA (4.5:1) contrast gate verifying that every
 * canonical palette's ink, ink2, muted, ok, info, err, and warn tokens meet
 * >= 4.5:1 contrast against bg, surf, and surf2.
 */
export function validatePaletteContrast(bundle) {
  const errors = [];
  if (!Array.isArray(bundle?.palettes)) {
    return errors;
  }

  for (let idx = 0; idx < bundle.palettes.length; idx += 1) {
    const palette = bundle.palettes[idx];
    const paletteId = palette?.canonicalId ?? palette?.key ?? `index_${idx}`;
    const colors = palette?.colors;
    if (!colors || typeof colors !== "object") {
      continue;
    }

    for (const fgKey of PALETTE_CONTRAST_FG_KEYS) {
      const fgHex = colors[fgKey];
      if (typeof fgHex !== "string" || !HEX6_RE.test(fgHex)) {
        continue;
      }
      for (const bgKey of PALETTE_CONTRAST_BG_KEYS) {
        const bgHex = colors[bgKey];
        if (typeof bgHex !== "string" || !HEX6_RE.test(bgHex)) {
          continue;
        }
        const actual = contrastRatioWcag21(fgHex, bgHex);
        if (actual < PALETTE_CONTRAST_MIN_RATIO) {
          errors.push(
            `palettes[${idx}] (${paletteId}): colors.${fgKey} (${fgHex}) on colors.${bgKey} (${bgHex}) contrast ${actual.toFixed(
              2
            )}:1 < ${PALETTE_CONTRAST_MIN_RATIO.toFixed(1)}:1 (WCAG 2.1 AA)`
          );
        }
      }
    }
  }

  return errors;
}

/**
 * Validate an exported platform-neutral schema v7 token bundle against
 * schemas/canonical-tokens.schema.v7.json.
 */
export function validateCanonicalTokenBundle(
  bundle,
  schemaPath = path.join(
    DEFAULT_REPO_ROOT,
    "schemas",
    "canonical-tokens.schema.v7.json"
  ),
  layoutVariationsPath = path.join(
    DEFAULT_REPO_ROOT,
    "docs",
    "layout-variations.json"
  )
) {
  const schema = JSON.parse(fs.readFileSync(schemaPath, "utf8"));
  const errors = [
    ...validateJsonAgainstSchema(bundle, schema),
    ...validateShadowPolicyParity(bundle, layoutVariationsPath),
    ...validatePaletteContrast(bundle),
  ];
  return {
    valid: errors.length === 0,
    errors,
  };
}

export function serializeCanonicalTokenBundle(bundle) {
  return `${formatJsonDeterministic(bundle, 0, 0)}\n`;
}

function parseCliArgs(argv) {
  const options = {
    outPath: null,
    validate: false,
    checkDeterministic: false,
    sourceCommit: null,
    help: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
    } else if (arg === "--validate") {
      options.validate = true;
    } else if (arg === "--check-deterministic") {
      options.checkDeterministic = true;
    } else if (arg === "--out") {
      const next = argv[i + 1];
      if (!next) {
        throw new Error("--out requires a destination file path");
      }
      options.outPath = next;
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
        "Usage: node scripts/export-canonical-tokens.mjs [options]",
        "",
        "Options:",
        "  --out <path>             Write canonical-tokens.json to <path> instead of stdout",
        "  --validate               Validate exported bundle against canonical-tokens.schema.v7.json",
        "  --check-deterministic    Export twice and verify byte-for-byte determinism",
        "  --source-commit <sha>    Override git commit SHA in provenance metadata",
        "  -h, --help               Show this help message",
      ].join("\n")
    );
    return;
  }

  const bundle = await exportCanonicalTokens({
    repoRoot: DEFAULT_REPO_ROOT,
    sourceCommit: options.sourceCommit ?? undefined,
  });

  if (options.validate) {
    const result = validateCanonicalTokenBundle(bundle);
    if (!result.valid) {
      console.error(
        `[export-canonical-tokens] Schema v${bundle.schemaVersion} validation failed (${result.errors.length} error(s)):`
      );
      for (const err of result.errors) {
        console.error(`  - ${err}`);
      }
      process.exit(1);
    }
  }

  const serialized = serializeCanonicalTokenBundle(bundle);

  if (options.checkDeterministic) {
    const second = await exportCanonicalTokens({
      repoRoot: DEFAULT_REPO_ROOT,
      sourceCommit: options.sourceCommit ?? undefined,
    });
    const secondSerialized = serializeCanonicalTokenBundle(second);
    if (serialized !== secondSerialized) {
      console.error(
        "[export-canonical-tokens] Non-deterministic export detected across repeated runs."
      );
      process.exit(1);
    }
  }

  if (options.outPath) {
    const resolvedOut = path.resolve(process.cwd(), options.outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, serialized, "utf8");
    console.log(
      `[export-canonical-tokens] Wrote schema v${
        bundle.schemaVersion
      } bundle to ${options.outPath} (${bundle.palettes.length} palettes × ${
        PALETTE_COLOR_KEYS.length + SURFACE_TOKEN_KEYS.length
      } colors, ${bundle.layouts.length} layouts, hash=${bundle.contentHash}).`
    );
  } else if (!options.validate) {
    process.stdout.write(serialized);
  } else {
    console.log(
      `[export-canonical-tokens] OK: Schema v${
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
    console.error(`[export-canonical-tokens] Error: ${err.message}`);
    process.exit(1);
  });
}
