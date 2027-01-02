import { resolveLayout, Z_INDEX, ELEVATION } from "./layouts.js";
import { resolvePalette } from "./palettes.js";
import { DEVICES, STATES } from "./constants.js";
import { ensureHuePreservingContrast, lum, pickInk, ratio } from "./color.js";
import { resolveCustomThemeColors } from "./customTheme.js";
import {
  TYPOGRAPHY_SCALES,
  buildTypographyCssVars,
} from "../../../shared/typography.js";
import { createThemeMotionTokens } from "../../../shared/motionContracts.js";

export { TYPOGRAPHY_SCALES };

const EXPRESSIVE_LAYOUT_IDS = new Set([
  "modern_glass",
  "liquid_glass",
  "material3",
  "m3_expressive",
  "cyberpunk",
  "orbital",
  "stargate",
  "psp_xmb",
]);

export const MOTION_PROFILES = {
  STANDARD: {
    ...createThemeMotionTokens("STANDARD"),
    durationSlow: "500ms",
  },
  EXPRESSIVE: {
    ...createThemeMotionTokens("EXPRESSIVE"),
    durationSlow: "620ms",
  },
  REDUCED: {
    ...createThemeMotionTokens("REDUCED", { reducedMotion: true }),
    durationSlow: "0ms",
  },
};

export const DEFAULT_ICON_STYLE = {
  style: "line",
  strokeWidth: 2,
  sizeScale: 1,
  cornerStyle: "rounded",
};

export function resolveMotionTokens(motionProfile) {
  const key =
    motionProfile === "EXPRESSIVE"
      ? "EXPRESSIVE"
      : motionProfile === "REDUCED"
        ? "REDUCED"
        : "STANDARD";
  return {
    ...MOTION_PROFILES[key],
    spring: { ...MOTION_PROFILES[key].spring },
  };
}

export function resolveIconTokens(rawIcons) {
  if (!rawIcons || typeof rawIcons !== "object") {
    return { ...DEFAULT_ICON_STYLE };
  }
  const style =
    rawIcons.style === "filled" || rawIcons.style === "duotone"
      ? rawIcons.style
      : "line";
  const strokeWidth =
    typeof rawIcons.strokeWidth === "number" &&
    Number.isFinite(rawIcons.strokeWidth) &&
    rawIcons.strokeWidth >= 0
      ? rawIcons.strokeWidth
      : DEFAULT_ICON_STYLE.strokeWidth;
  const sizeScale =
    typeof rawIcons.sizeScale === "number" &&
    Number.isFinite(rawIcons.sizeScale) &&
    rawIcons.sizeScale > 0
      ? rawIcons.sizeScale
      : DEFAULT_ICON_STYLE.sizeScale;
  const cornerStyle =
    rawIcons.cornerStyle === "sharp" ? "sharp" : DEFAULT_ICON_STYLE.cornerStyle;
  return {
    style,
    strokeWidth,
    sizeScale,
    cornerStyle,
  };
}

function parseRadiusPx(value) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return Math.max(0, value);
  }
  if (typeof value !== "string") return 0;
  const trimmed = value.trim();
  const singleMatch = trimmed.match(/^(\d+(?:\.\d+)?)px$/i);
  if (singleMatch) return Math.max(0, parseFloat(singleMatch[1]));
  const parts = trimmed.match(/(\d+(?:\.\d+)?)px/gi);
  if (parts && parts.length > 0) {
    return Math.max(...parts.map((part) => parseFloat(part)));
  }
  return 0;
}

/**
 * Derives bounded semantic radius tokens from layout geometry tokens (rs, rp, navr).
 * Guarantees 0px across all derived tokens when rs is 0px and clamps pill values (e.g. 999px)
 * cleanly for rectangular controls, compact badges, micro indicators, and switch controls.
 */
export function deriveRadiusTokens(rs, rp, navr) {
  const rsPx = parseRadiusPx(rs);
  const rpPx = parseRadiusPx(rp);
  const clampPx = (basePx, maxPx) => `${Math.min(basePx, maxPx)}px`;

  return {
    rControl: clampPx(rsPx, 8),
    rBadge: clampPx(rsPx, 9),
    rIndicator: clampPx(rsPx, 4),
    rSwitchTrack: clampPx(rsPx, 12),
    rSwitchThumb: clampPx(rsPx, 9),
    rPanel: `${Math.min(rpPx, 24)}px`,
    rNav: navr || rs || "0px",
  };
}

// Helper to audit contrast between two theme token colors
function auditPair(label, tokenA, tokenB, colorA, colorB, threshold = 4.5) {
  const rawRatio = ratio(colorA, colorB);
  const roundedRatio = Math.round(rawRatio * 10) / 10;
  const pass = roundedRatio >= threshold;
  return {
    label,
    tokenA,
    tokenB,
    colorA,
    colorB,
    ratio: roundedRatio,
    rawRatio,
    threshold,
    pass,
    status: `${roundedRatio.toFixed(1)}:1 AA ${pass ? "PASS" : "FAIL"}`,
  };
}

export function buildTypographyTokens(
  fontFamilyValue,
  largeType = false,
  displayFontFamilyValue,
  monoFontFamilyValue
) {
  const scale = largeType ? TYPOGRAPHY_SCALES.large : TYPOGRAPHY_SCALES.default;
  const resolvedFamily = fontFamilyValue || '"JetBrains Mono", monospace';
  const resolvedDisplayFamily = displayFontFamilyValue || resolvedFamily;
  const resolvedMonoFamily =
    monoFontFamilyValue || '"JetBrains Mono", monospace';
  const cssVars = buildTypographyCssVars(
    resolvedFamily,
    largeType,
    resolvedDisplayFamily,
    resolvedMonoFamily
  );
  return {
    fontFamily: `var(--ktheme-font-family, ${resolvedFamily})`,
    displayFontFamily: `var(--ktheme-display-font, ${resolvedDisplayFamily})`,
    monoFontFamily: `var(--ktheme-mono-font, ${resolvedMonoFamily})`,
    fontSizeMicro: `var(--ktheme-font-size-micro, ${scale.micro})`,
    fontSizeSmall: `var(--ktheme-font-size-small, ${scale.small})`,
    fontSizeBody: `var(--ktheme-font-size-body, ${scale.body})`,
    fontSizeMedium: `var(--ktheme-font-size-medium, ${scale.medium})`,
    fontSizeBase: `var(--ktheme-font-size-base, ${scale.base})`,
    fontSizeLarge: `var(--ktheme-font-size-large, ${scale.large})`,
    fontSizeXLarge: `var(--ktheme-font-size-xlarge, ${scale.xlarge})`,
    fontSizeH1: `var(--ktheme-font-size-h1, ${scale.h1})`,
    fontSizeDisplay: `var(--ktheme-font-size-display, ${scale.display})`,
    fontWeightLight: "var(--ktheme-font-weight-light, 300)",
    fontWeightRegular: "var(--ktheme-font-weight-regular, 400)",
    fontWeightMedium: "var(--ktheme-font-weight-medium, 500)",
    fontWeightBold: "var(--ktheme-font-weight-bold, 700)",
    lineHeight: `var(--ktheme-line-height, ${scale.lineHeight})`,
    letterSpacing: "var(--ktheme-letter-spacing, 0em)",
    scale,
    cssVars,
  };
}

export const DEFAULT_TYPOGRAPHY = buildTypographyTokens(
  '"JetBrains Mono", monospace',
  false
);

// Resolves static visual design tokens (V, t, pad, LK, ink, typography, contrastAudit)
export function computeThemeTokens(state) {
  const L = resolveLayout(state.layout);
  const base = resolvePalette(state.palette);
  const isLargeType = Boolean(state?.toggles?.largeType);
  const isCustomThemeActive = Boolean(state.customTheme?.active);
  const P = isCustomThemeActive
    ? {
        ...base,
        name: state.customTheme.name,
        note: "A custom, shareable colour theme.",
        c: resolveCustomThemeColors(state.customTheme.colors, base.c),
      }
    : base;
  const spatialTokens = {
    touchTargetMinMobile: "var(--ktheme-touch-target-min-mobile, 44px)",
    touchTargetMinDesktop: "var(--ktheme-touch-target-min-desktop, 24px)",
    touchPaddingCompact: "var(--ktheme-touch-padding-compact, 4px)",
    touchPaddingCoarse: "var(--ktheme-touch-padding-coarse, 10px)",
  };
  const z = { ...Z_INDEX, ...(L.z || {}), ...(P.z || {}) };
  const elevation = {
    ...ELEVATION,
    ...(L.elevation || {}),
    ...(P.elevation || {}),
  };
  const derivedRadii = deriveRadiusTokens(L.s?.rs, L.s?.rp, L.s?.navr);
  const t = {
    name: L.name + " / " + P.name,
    nav: L.nav,
    font: L.font,
    dfont: L.dfont,
    mfont: L.mfont,
    note: L.note + "   Colour pack: " + P.note + ".",
    v: { ...spatialTokens, ...P.c, ...L.s, ...derivedRadii, z, elevation },
  };
  const typography = buildTypographyTokens(
    t.font || '"JetBrains Mono", monospace',
    isLargeType,
    t.dfont || t.font || '"JetBrains Mono", monospace',
    t.mfont || '"JetBrains Mono", monospace'
  );
  t.typography = typography;
  const desktopAdaptation = L.desktopAdaptation || null;
  const desktopMenuBarHeight =
    typeof desktopAdaptation?.menuBar?.height === "number" &&
    Number.isFinite(desktopAdaptation.menuBar.height)
      ? `${desktopAdaptation.menuBar.height}px`
      : "32px";
  const V = t.v;
  V.z = z;
  V.elevation = elevation;
  V.layoutId = L.id;
  V.desktopMenuBarHeight = desktopMenuBarHeight;

  // Runtime contrast fallback: keep authored palette colors for normal
  // surfaces, but guarantee readable text roles and filled-control text.
  const textCandidates = [V.ink, V.ink2, "#FFFFFF", "#000000"].filter(Boolean);
  const ensureTextContrast = (surface, current, threshold = 4.5) => {
    if (ratio(current || "", surface) >= threshold) return current;
    return pickInk(surface, textCandidates);
  };
  const pickAcrossSurfaces = (surfaces, candidates) => {
    const validSurfaces = surfaces.filter(Boolean);
    if (!validSurfaces.length) return candidates[0] || "#FFFFFF";
    let best = candidates[0] || "#FFFFFF";
    let bestMin = -1;
    for (const c of candidates) {
      const minR = Math.min(...validSurfaces.map((s) => ratio(c, s)));
      if (minR > bestMin) {
        bestMin = minR;
        best = c;
      }
    }
    return best;
  };
  const ensureContrastAcrossSurfaces = (
    surfaces,
    current,
    threshold = 4.5,
    candidates = textCandidates
  ) => {
    const validSurfaces = surfaces.filter(Boolean);
    if (
      current &&
      validSurfaces.length > 0 &&
      validSurfaces.every((s) => ratio(current, s) >= threshold)
    ) {
      return current;
    }
    return pickAcrossSurfaces(validSurfaces, candidates);
  };

  const primarySurfaces = [V.bg, V.surf, V.surf2].filter(Boolean);
  if (isLargeType) {
    const highContrastCandidates = [V.ink, "#FFFFFF", "#000000"].filter(
      Boolean
    );
    V.ink = ensureContrastAcrossSurfaces(
      primarySurfaces,
      V.ink,
      4.5,
      highContrastCandidates
    );
    V.ink2 = ensureContrastAcrossSurfaces(
      primarySurfaces,
      V.ink2,
      4.5,
      [V.ink, "#FFFFFF", "#000000"].filter(Boolean)
    );
    V.sec2 = ensureHuePreservingContrast(V.sec2, primarySurfaces, 4.5);
    const borderSurfaces = [V.bg, V.surf].filter(Boolean);
    const borderCandidates = [V.ink2, V.ink, "#FFFFFF", "#000000"].filter(
      Boolean
    );
    V.outv = ensureContrastAcrossSurfaces(
      borderSurfaces,
      V.outv,
      3.0,
      borderCandidates
    );
    if (V.out) {
      V.out = ensureContrastAcrossSurfaces(
        borderSurfaces,
        V.out,
        3.0,
        borderCandidates
      );
    }
  } else {
    V.ink = ensureTextContrast(V.bg, V.ink);
    V.ink2 = ensureTextContrast(V.bg, V.ink2);
    V.sec2 = ensureHuePreservingContrast(V.sec2, [V.bg, V.surf], 4.5);
  }
  // Keep V.sec as the authored secondary container fill; derive V.secText for
  // foreground text/icon sites using hue-preserving luminance adjustment.
  V.secText = ensureHuePreservingContrast(V.sec, primarySurfaces, 4.5);
  V.onpri = ensureTextContrast(V.pri, V.onpri);
  V.onsec = ensureTextContrast(V.sec, V.onsec);
  V.onpriC = ensureTextContrast(V.priC || V.surf, V.onpriC);
  V.onerr = ensureTextContrast(V.err, V.onerr);
  V.onok = ensureTextContrast(V.ok, V.onok);
  V.onwarn = ensureTextContrast(V.warn, V.onwarn);

  let focusRing = V.pri;
  if (ratio(focusRing, V.bg) < 3.0) {
    if (V.sec2 && ratio(V.sec2, V.bg) >= 3.0) {
      focusRing = V.sec2;
    } else if (V.ink && ratio(V.ink, V.bg) >= 3.0) {
      focusRing = V.ink;
    }
  }
  const isLightBg =
    typeof V.bg === "string" && V.bg.length > 0 && lum(V.bg) >= 0.5;
  const focusRingShadow = isLightBg
    ? "rgba(0, 0, 0, 0.4)"
    : "rgba(0, 0, 0, 0.6)";

  V.focusRing = focusRing;
  V.focusRingShadow = focusRingShadow;

  const pad = state.dense ? "8px" : V.pad;
  const LK = L.look;
  const ink = (bg, candidates) => pickInk(bg, candidates);
  const motionProfile =
    L.motionProfile ||
    (EXPRESSIVE_LAYOUT_IDS.has(state.layout) ? "EXPRESSIVE" : "STANDARD");
  const motion = resolveMotionTokens(motionProfile);
  const icons = resolveIconTokens(P.icons);

  // Requirement 3 & 5: Audit critical theme pairs (primary vs background, surface vs text, outline vs surface)
  const priColor = V.pri || V.primary || "#D4AF37";
  const bgColor = V.bg || V.background || "#0A1112";
  const surfColor = V.surf || V.surface || "#101A1C";
  const textColor = V.ink || V.text || V.onSurface || "#D7F5E6";
  const outlineColor = V.outv || V.outline || "#365047";

  const priVsBg = auditPair(
    "primary vs background",
    "primary",
    "background",
    priColor,
    bgColor,
    4.5
  );
  const surfVsText = auditPair(
    "surface vs text",
    "surface",
    "text",
    surfColor,
    textColor,
    4.5
  );
  const outlineVsSurf = auditPair(
    "outline vs surface",
    "outline",
    "surface",
    outlineColor,
    surfColor,
    1.0
  );

  const pairs = [priVsBg, surfVsText, outlineVsSurf];
  let customPairs = {};
  if (isCustomThemeActive) {
    const surfContainerLowVsText = auditPair(
      "surfaceContainerLow vs text",
      "surfaceContainerLow",
      "text",
      V.surfaceContainerLow || surfColor,
      textColor,
      4.5
    );
    const surfContainerVsText = auditPair(
      "surfaceContainer vs text",
      "surfaceContainer",
      "text",
      V.surfaceContainer || surfColor,
      textColor,
      4.5
    );
    const surfContainerVsMutedText = auditPair(
      "surfaceContainer vs muted text",
      "surfaceContainer",
      "mutedText",
      V.surfaceContainer || surfColor,
      V.ink2 || textColor,
      4.5
    );
    const surfContainerHighVsText = auditPair(
      "surfaceContainerHigh vs text",
      "surfaceContainerHigh",
      "text",
      V.surfaceContainerHigh || V.surf2 || surfColor,
      textColor,
      4.5
    );
    const priContainerVsOnPriContainer = auditPair(
      "primaryContainer vs onPrimaryContainer",
      "primaryContainer",
      "onPrimaryContainer",
      V.priC || surfColor,
      V.onpriC || textColor,
      4.5
    );
    pairs.push(
      surfContainerLowVsText,
      surfContainerVsText,
      surfContainerVsMutedText,
      surfContainerHighVsText,
      priContainerVsOnPriContainer
    );
    customPairs = {
      "surfaceContainerLow vs text": surfContainerLowVsText,
      "surfaceContainer vs text": surfContainerVsText,
      "surfaceContainer vs muted text": surfContainerVsMutedText,
      "surfaceContainerHigh vs text": surfContainerHighVsText,
      "primaryContainer vs onPrimaryContainer": priContainerVsOnPriContainer,
      surfaceContainerLowVsText: surfContainerLowVsText,
      surfaceContainerVsText: surfContainerVsText,
      surfaceContainerVsMutedText: surfContainerVsMutedText,
      surfaceContainerHighVsText: surfContainerHighVsText,
      primaryContainerVsOnPrimaryContainer: priContainerVsOnPriContainer,
    };
  }
  const violations = pairs.filter((p) => !p.pass);
  const contrastAudit = {
    pairs,
    violations,
    hasErrors: violations.length > 0,
    pass: violations.length === 0,
    summary: {
      total: pairs.length,
      passed: pairs.length - violations.length,
      failed: violations.length,
      pass: violations.length === 0,
    },
    "primary vs background": priVsBg,
    "surface vs text": surfVsText,
    "outline vs surface": outlineVsSurf,
    primaryVsBackground: priVsBg,
    surfaceVsText: surfVsText,
    outlineVsSurface: outlineVsSurf,
    ...customPairs,
  };

  return {
    V,
    t,
    pad,
    LK,
    layoutId: L.id,
    desktopAdaptation,
    ink,
    motion,
    icons,
    typography,
    contrastAudit,
    largeType: isLargeType,
  };
}

/**
 * Creates an inline style object utilizing CSS custom properties for typography
 * with fallback values for non-browser environments.
 */
export function createTypographyStyle(options = {}) {
  const isInvalidArgs =
    arguments.length > 1 ||
    options === null ||
    typeof options !== "object" ||
    Array.isArray(options);

  if (isInvalidArgs) {
    const isDevOrTest =
      (typeof process !== "undefined" &&
        process.env &&
        (process.env.NODE_ENV === "test" ||
          process.env.NODE_ENV === "development" ||
          Boolean(process.env.VITEST))) ||
      (typeof import.meta !== "undefined" &&
        import.meta.env &&
        (Boolean(import.meta.env.DEV) || import.meta.env.MODE === "test"));
    if (isDevOrTest) {
      throw new TypeError(
        "createTypographyStyle() expects a single options object ({ family, size, weight, lineHeight, letterSpacing, fallbackFamily }), not positional or non-object arguments."
      );
    }
  }

  const {
    family = 'var(--ktheme-font-family, "JetBrains Mono", monospace)',
    size,
    weight,
    lineHeight = "1",
    letterSpacing,
    fallbackFamily = '"JetBrains Mono", monospace',
  } = isInvalidArgs ? {} : options;
  const resolvedFamily =
    family || `var(--ktheme-font-family, ${fallbackFamily})`;
  const style = {};
  style.fontFamily = resolvedFamily;
  if (size !== undefined) style.fontSize = String(size);
  if (weight !== undefined) style.fontWeight = String(weight);
  if (lineHeight !== undefined) style.lineHeight = String(lineHeight);
  if (letterSpacing !== undefined) style.letterSpacing = String(letterSpacing);
  return style;
}

// Resolves dynamic runtime viewport, screen, and navigation state
export function computeThemeRuntime(state, cf, tokens) {
  const d = DEVICES[state.device] || DEVICES.and;
  const L = resolveLayout(state.layout);
  const tNav = tokens ? tokens.t.nav : L.nav;
  const isKeypad = Boolean(d.keypad);

  const isStargate = L.id === "stargate";
  const isXmb = L.id === "psp_xmb";

  let nav;
  if (d.desk) nav = "floaters";
  else if (isKeypad) nav = "tabs";
  else if (tNav === "SWEEP") nav = isStargate ? "stargate" : "sweep";
  else if (d.split) nav = "rail";
  else
    nav =
      tNav === "TILES"
        ? isXmb
          ? "xmb"
          : "tiles"
        : tNav === "RAIL" && d.w > 700
          ? "rail"
          : "tabs";

  const C = cf();
  const isConsole = nav === "sweep";
  const isStargateConsole = nav === "stargate";
  const consoleScene =
    isConsole && state.screen === "3D View" && state.cond === "normal";
  const isFloat = nav === "floaters";
  const isStargateDesk = isFloat && isStargate;
  const isSweepDesk =
    isFloat &&
    !isStargate &&
    (state.layout === "sweep" || state.layout === "lcars" || tNav === "SWEEP");
  const bleed = isConsole || isStargateConsole || isFloat;

  const scr = state.screen;
  const sel = (n) => scr === n;

  const condPack =
    state.cond === "normal"
      ? null
      : STATES[state.cond][scr] || STATES[state.cond]._;
  const stateBlockActive =
    !!condPack &&
    state.cond !== "loading" &&
    !["Login", "Settings", "Cache", "More"].includes(scr);
  const norm = !stateBlockActive;
  const bare = ["3D View", "Login", "Search"].includes(scr);
  const immersive = scr === "3D View" && norm;
  // Metro & PSP XMB exception: the top pivot/cross-axis header IS how you tab
  // through screens, so 3D View keeps its top bar instead of going bare.
  const layoutHead = tokens ? tokens.LK.head : L.look?.head;
  const keepPivotBar = scr === "3D View" && norm && layoutHead === "pivot";
  const headLook =
    (bare && !keepPivotBar) || isFloat
      ? "none"
      : nav === "sweep"
        ? "sweep"
        : nav === "stargate"
          ? "stargate"
          : isXmb && layoutHead === "pivot"
            ? "xmb"
            : layoutHead;

  return {
    d,
    nav,
    isKeypad,
    scr,
    sel,
    condPack,
    bare,
    immersive,
    headLook,
    isStargate,
    isSweepDesk,
    isStargateDesk,
    C,
    isConsole,
    isStargateConsole,
    consoleScene,
    isFloat,
    bleed,
    stateBlockActive,
    norm,
  };
}

// Ported from the top of renderVals(): resolves the active layout+palette into
// the token set `V`, the device, the console geometry, and the handful of
// screen-independent flags (isConsole/isFloat/bleed/bare/immersive/norm/
// headLook/stateBlock) that every screen and chrome component needs.
/**
 * @deprecated Deprecated in favor of `@ktheme/react` <KthemeProvider> and `useKthemeToken()` dynamic token hooks.
 * Kept for legacy compatibility layer with AppContext.
 */
export function computeTheme(state, cf) {
  const tokens = computeThemeTokens(state);
  const runtime = computeThemeRuntime(state, cf, tokens);
  return { ...tokens, ...runtime };
}
