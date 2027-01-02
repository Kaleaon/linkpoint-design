// Ported style-builder helpers from renderVals() — the per-layout-pack "look"
// treatments (card chrome, segmented-tab chrome, action buttons) shared by
// several screens/components.

const SIDES = ["Top", "Right", "Bottom", "Left"];

export function sideBorder(side, width, color) {
  const out = {};
  for (const s of SIDES) {
    const on = s === side;
    out["border" + s + "Style"] = on ? "solid" : "none";
    out["border" + s + "Width"] = on ? width : 0;
    out["border" + s + "Color"] = on ? color : "transparent";
  }
  return out;
}

export function fullBorder(width, color) {
  const out = {};
  for (const s of SIDES) {
    out["border" + s + "Style"] = "solid";
    out["border" + s + "Width"] = width;
    out["border" + s + "Color"] = color;
  }
  return out;
}

export function noBorder() {
  const out = {};
  for (const s of SIDES) {
    out["border" + s + "Style"] = "none";
    out["border" + s + "Width"] = 0;
    out["border" + s + "Color"] = "transparent";
  }
  return out;
}

export const CHAMFER_MODES = Object.freeze({
  SYMMETRIC_FOUR_CORNER: "SYMMETRIC_FOUR_CORNER",
  ASYMMETRIC_TWO_CORNER: "ASYMMETRIC_TWO_CORNER",
});

export function chamferClipPath(
  cut = "8px",
  mode = CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
) {
  const size = typeof cut === "number" ? `${cut}px` : String(cut || "8px");
  if (mode === CHAMFER_MODES.ASYMMETRIC_TWO_CORNER) {
    return `polygon(0 0, calc(100% - ${size}) 0, 100% ${size}, 100% 100%, ${size} 100%, 0 calc(100% - ${size}))`;
  }
  return `polygon(${size} 0, calc(100% - ${size}) 0, 100% ${size}, 100% calc(100% - ${size}), calc(100% - ${size}) 100%, ${size} 100%, 0 calc(100% - ${size}), 0 ${size})`;
}

// High Contrast 2px (2dp) stroke floor across Cyberpunk overlays and themed chrome.
export const HIGH_CONTRAST_STROKE_FLOOR_PX = 2;

export function resolveHighContrastHairlineWidth(
  highContrast,
  baseWidthPx = 1
) {
  const safeBase = Number.isFinite(baseWidthPx) ? Math.max(0, baseWidthPx) : 1;
  if (!highContrast || safeBase <= 0) return safeBase;
  return Math.max(safeBase, HIGH_CONTRAST_STROKE_FLOOR_PX);
}

// Centralized tonal border suppression rule (Android PR #7880):
// When tonal cards (Material 3) are active in normal contrast, flat solid
// default borders are suppressed unless explicitly opted in via allowOnTonal.
export function shouldSuppressTonalSurfaceBorder({
  cardKind,
  layoutId,
  highContrast = false,
  allowOnTonal = false,
  isSolidBorder = true,
} = {}) {
  const isTonal =
    cardKind === "tonal" || (!cardKind && layoutId === "material3");
  return isTonal && !highContrast && !allowOnTonal && isSolidBorder;
}

// Brutalist borderless opt-out rule (Android PR #7850):
// In Brutalist layout, disabling the default border requires either an
// explicit border or explicit allowBorderlessInBrutalist: true intent.
export function resolveBrutalistBorderPolicy({
  layoutId,
  useDefaultBorder = true,
  allowBorderlessInBrutalist = false,
  hasExplicitBorder = false,
} = {}) {
  const isBrutalist = layoutId === "brutalist";
  if (!isBrutalist) {
    return {
      renderBorder: Boolean(useDefaultBorder || hasExplicitBorder),
      requiresExplicitOptOut: false,
    };
  }
  if (useDefaultBorder || hasExplicitBorder) {
    return { renderBorder: true, requiresExplicitOptOut: false };
  }
  if (allowBorderlessInBrutalist) {
    return { renderBorder: false, requiresExplicitOptOut: false };
  }
  // Unannounced borderless Brutalist surface: force hard border and flag violation.
  return { renderBorder: true, requiresExplicitOptOut: true };
}

// Centralized themed border resolver aligning Android Modifier.themedBorder:
// suppresses flat solid borders on retro bevel chrome (unless allowOnRetroBevel)
// and on tonal surfaces in normal contrast (unless allowOnTonal), and enforces
// the High Contrast stroke floor on active borders.
export function resolveThemedBorderSpec({
  V = {},
  LK = {},
  layoutId,
  color,
  widthPx = 1,
  allowOnRetroBevel = false,
  allowOnTonal = false,
  highContrast = false,
  isSolidBorder = true,
} = {}) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isRetroBevel =
    cardKind === "bevel" &&
    (V?.rp === "0px" || V?.rs === "0px" || LK?.head === "titlebar");
  const suppressForRetroBevel =
    !allowOnRetroBevel && isRetroBevel && isSolidBorder;
  const suppressForTonal = shouldSuppressTonalSurfaceBorder({
    cardKind,
    layoutId: resolvedLayoutId,
    highContrast,
    allowOnTonal,
    isSolidBorder,
  });
  const resolvedColor = color || V.outv || "transparent";
  const resolvedWidthPx =
    suppressForRetroBevel || suppressForTonal || resolvedColor === "transparent"
      ? 0
      : resolveHighContrastHairlineWidth(highContrast, widthPx);
  return {
    widthPx: resolvedWidthPx,
    width: `${resolvedWidthPx}px`,
    color: resolvedWidthPx > 0 ? resolvedColor : "transparent",
    suppressed: resolvedWidthPx === 0,
    suppressedForRetroBevel: suppressForRetroBevel,
    suppressedForTonal: suppressForTonal,
  };
}

// Authentic Windows 98 / Retro OS directional 3D bevels:
// light top/left, dark bottom/right when raised; inverted inset when active/pressed.
// Uses translucent specular highlight/shadow so bevels stay decoupled from palette hues.
export const RETRO_BEVEL_LIGHT = "rgba(255, 255, 255, 0.88)";
export const RETRO_BEVEL_DARK = "rgba(0, 0, 0, 0.62)";

export function retroBevelRaised() {
  return {
    borderTopStyle: "solid",
    borderLeftStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderTopWidth: "2px",
    borderLeftWidth: "2px",
    borderRightWidth: "2px",
    borderBottomWidth: "2px",
    borderTopColor: RETRO_BEVEL_LIGHT,
    borderLeftColor: RETRO_BEVEL_LIGHT,
    borderRightColor: RETRO_BEVEL_DARK,
    borderBottomColor: RETRO_BEVEL_DARK,
    boxShadow:
      "inset 1px 1px 0 rgba(255, 255, 255, 0.45), inset -1px -1px 0 rgba(0, 0, 0, 0.28)",
  };
}

export function retroBevelInset() {
  return {
    borderTopStyle: "solid",
    borderLeftStyle: "solid",
    borderRightStyle: "solid",
    borderBottomStyle: "solid",
    borderTopWidth: "2px",
    borderLeftWidth: "2px",
    borderRightWidth: "2px",
    borderBottomWidth: "2px",
    borderTopColor: RETRO_BEVEL_DARK,
    borderLeftColor: RETRO_BEVEL_DARK,
    borderRightColor: RETRO_BEVEL_LIGHT,
    borderBottomColor: RETRO_BEVEL_LIGHT,
    boxShadow:
      "inset 1px 1px 0 rgba(0, 0, 0, 0.34), inset -1px -1px 0 rgba(255, 255, 255, 0.42)",
  };
}

export const CHROME_PROFILES = {
  polished: "BOTTOM_DOCK",
  orbital: "ORBITAL_HUD",
  compact: "COMPACT_DOCK",
  stargate: "STARGATE_COMMAND",
  winamp: "WINAMP_CLASSIC",
  psp_xmb: "PSP_XMB",
  mac_aqua: "MAC_AQUA",
  modern_glass: "LIQUID_GLASS",
  retro_os: "WIN95_CLASSIC",
  lcars: "LCARS_SPLIT_FRAME",
  sweep: "LCARS_SPLIT_FRAME",
  metro: "TOP_PIVOT",
  material3: "M3_EXPRESSIVE",
  pipboy: "PIP_BOY",
  skeuomorph: "SKEUOMORPH",
  frutiger_aero: "FRUTIGER_AERO",
  cyberpunk: "CYBERPUNK",
  brutalist: "BRUTALIST",
  swiss: "SWISS_GRID",
  press: "BOTTOM_EDITORIAL",
  terminal: "BOTTOM_TERMINAL",
  art_deco: "LEFT_RAIL",
};

export function resolveChromeProfile(layoutId, LK, V) {
  const resolvedId = layoutId || LK?.layoutId || V?.layoutId;
  if (resolvedId && CHROME_PROFILES[resolvedId]) {
    return CHROME_PROFILES[resolvedId];
  }
  const cardKind = LK?.card;
  if (cardKind === "frosted") return "LIQUID_GLASS";
  if (cardKind === "tonal") return "M3_EXPRESSIVE";
  if (cardKind === "crt") return "PIP_BOY";
  if (cardKind === "gloss") return "FRUTIGER_AERO";
  if (cardKind === "cap") return "LCARS_SPLIT_FRAME";
  if (cardKind === "flat") return "TOP_PIVOT";
  if (cardKind === "quiet") return "BOTTOM_EDITORIAL";
  if (cardKind === "rule") return "SWISS_GRID";
  if (cardKind === "chamfer") return "CYBERPUNK";
  if (cardKind === "bevel") {
    return LK?.head === "titlebar" || V?.rp === "0px" || V?.rs === "0px"
      ? "WIN95_CLASSIC"
      : "SKEUOMORPH";
  }
  if (cardKind === "soft") return "BOTTOM_DOCK";
  return "BOTTOM_TERMINAL";
}

export const STARGATE_CHAMFER_CLIPS = Object.freeze({
  panel: chamferClipPath("10px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  sheet:
    "polygon(12px 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%, 0 12px)",
  frame: chamferClipPath("10px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  hud: chamferClipPath("8px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  control: chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  compact: chamferClipPath("4px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  chevron: chamferClipPath("4px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  thumb: chamferClipPath("3px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
  trapezoidChevron: "polygon(12% 0%, 88% 0%, 100% 100%, 0% 100%)",
});

export function isStargateChrome(layoutId, LK, V) {
  return resolveChromeProfile(layoutId, LK, V) === "STARGATE_COMMAND";
}

export function stargateChamferStyle(V = {}, options = {}) {
  const {
    layoutId,
    LK,
    variant = "control",
    accentColor,
    borderWidth = "1px",
    borderStyle = "solid",
    withTopRule = false,
  } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const clipPath =
    STARGATE_CHAMFER_CLIPS[variant] || STARGATE_CHAMFER_CLIPS.control;
  const ruleColor = accentColor || V.pri || V.outv;
  return {
    borderRadius: "0px",
    clipPath,
    ...(accentColor
      ? { border: `${borderWidth} ${borderStyle} ${accentColor}` }
      : null),
    ...(withTopRule && ruleColor
      ? { boxShadow: `inset 0 2px 0 ${ruleColor}` }
      : null),
  };
}

export function stargateSwitchStyle(V = {}, options = {}) {
  const { layoutId, LK, isOn = false } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) {
    return { active: false, track: {}, thumb: {} };
  }
  const borderColor = isOn ? V.pri || V.outv : V.outv || V.pri;
  return {
    active: true,
    track: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
      ...(borderColor ? { border: `1px solid ${borderColor}` } : null),
      boxSizing: "border-box",
    },
    thumb: {
      top: "2px",
      left: "2px",
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
  };
}

export function stargateDialogStyle(V = {}, options = {}) {
  const { layoutId, LK } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) {
    return { active: false, sheet: {}, meta: {}, input: {}, button: {} };
  }
  const pri = V.pri || V.outv;
  return {
    active: true,
    sheet: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.sheet,
      ...(pri
        ? {
            borderTop: `2px solid ${pri}`,
            boxShadow: `inset 0 2px 0 ${pri}`,
          }
        : null),
    },
    meta: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
      ...(pri ? { border: `1px dashed ${pri}` } : null),
    },
    input: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
    },
    button: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      textTransform: "uppercase",
    },
  };
}

export function stargateToastStyle(V = {}, options = {}) {
  const { layoutId, LK } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const pri = V.pri || V.outv;
  return {
    borderRadius: "0px",
    clipPath: STARGATE_CHAMFER_CLIPS.control,
    ...(pri
      ? {
          border: `1px solid ${pri}`,
          boxShadow: `inset 0 2px 0 ${pri}, 0 8px 20px rgba(0,0,0,.35)`,
        }
      : null),
    letterSpacing: ".08em",
  };
}

export function stargateTaskbarControlStyle(V = {}, options = {}) {
  const { layoutId, LK, variant = "compact", active = false } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const clipPath =
    STARGATE_CHAMFER_CLIPS[variant] || STARGATE_CHAMFER_CLIPS.compact;
  return {
    borderRadius: "0px",
    clipPath,
    ...(active && (V.pri || V.outv) ? { borderColor: V.pri || V.outv } : null),
  };
}

export function stargateDesktopControlStyle(V = {}, options = {}) {
  const {
    layoutId,
    LK,
    variant = "compact",
    active = false,
    borderColor,
    opacity,
  } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const clipPath =
    STARGATE_CHAMFER_CLIPS[variant] || STARGATE_CHAMFER_CLIPS.compact;
  const resolvedBorder = borderColor || (active ? V.pri || V.outv : null);
  return {
    borderRadius: "0px",
    clipPath,
    ...(resolvedBorder ? { border: `1px solid ${resolvedBorder}` } : null),
    ...(typeof opacity === "number" ? { opacity } : null),
  };
}

export function stargateMenuTriggerStyle(V = {}, options = {}) {
  const { layoutId, LK, open = false, variant = "compact" } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const clipPath =
    STARGATE_CHAMFER_CLIPS[variant] || STARGATE_CHAMFER_CLIPS.compact;
  const accent = V.pri || V.outv;
  return {
    borderRadius: "0px",
    clipPath,
    ...(open && accent ? { border: `1px solid ${accent}` } : null),
  };
}

export function stargatePopoverStyle(V = {}, options = {}) {
  const { layoutId, LK, variant = "hud", accentColor } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const clipPath =
    STARGATE_CHAMFER_CLIPS[variant] || STARGATE_CHAMFER_CLIPS.hud;
  const accent = accentColor || V.pri || V.outv;
  return {
    borderRadius: "0px",
    clipPath,
    ...(accent
      ? {
          border: `1px solid ${accent}`,
          boxShadow: `inset 0 2px 0 ${accent}, 0 12px 32px rgba(0, 0, 0, 0.5)`,
        }
      : null),
  };
}

export function stargateSegmentedBarStyle(V = {}, options = {}) {
  const { layoutId, LK, isFloat = false, highContrast = false } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) {
    return {
      active: false,
      container: {},
      tab: {},
      activeTab: {},
      badge: {},
      lockBar: {},
    };
  }
  const pri = V.pri || V.outv;
  const outv = V.outv || pri;
  const bw = `${resolveHighContrastHairlineWidth(highContrast, 1)}px`;
  return {
    active: true,
    container: isFloat
      ? {
          borderRadius: "0px",
        }
      : {
          borderRadius: "0px",
          clipPath: STARGATE_CHAMFER_CLIPS.control,
          background: V.surf,
          ...(pri
            ? {
                border: `${bw} solid ${pri}`,
                boxShadow: `inset 0 2px 0 ${pri}`,
              }
            : null),
          gap: "4px",
          padding: "3px",
        },
    tab: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
      ...(outv ? { border: `${bw} solid ${outv}` } : null),
      textTransform: "uppercase",
      letterSpacing: ".1em",
      padding: isFloat ? "2px 10px" : "6px 10px",
    },
    activeTab: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
      ...(pri
        ? {
            border: `${bw} solid ${pri}`,
            boxShadow: `inset 0 2px 0 ${pri}`,
          }
        : null),
      background: V.priC,
      color: V.onpriC,
      textTransform: "uppercase",
      letterSpacing: ".1em",
      padding: isFloat ? "2px 10px" : "6px 10px",
    },
    badge: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
    lockBar: {
      activeColor: V.onpriC || V.pri,
      inactiveColor: V.ink2 || V.outv,
    },
  };
}

export function stargateHeaderChromeStyle(V = {}, options = {}) {
  const { layoutId, LK, highContrast = false } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) {
    return {
      active: false,
      backButton: {},
      returnChip: {},
      iconButton: {},
      primaryIconButton: {},
      linkPill: {},
      linkDot: {},
      soundIndicator: {},
      popoverMenu: {},
      menuItem: {},
    };
  }
  const pri = V.pri || V.outv;
  const outv = V.outv || pri;
  const ok = V.ok || pri;
  const bw = `${resolveHighContrastHairlineWidth(highContrast, 1)}px`;
  return {
    active: true,
    backButton: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(pri ? { border: `${bw} solid ${pri}` } : null),
      background: V.surf2 || V.surf,
      color: V.pri || V.ink,
    },
    returnChip: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(pri ? { border: `${bw} solid ${pri}` } : null),
      background: V.surf2 || V.surf,
      color: V.ink,
    },
    iconButton: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(outv ? { border: `${bw} solid ${outv}` } : null),
      background: V.surf2 || V.surf,
      color: V.pri || V.ink,
    },
    primaryIconButton: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(pri ? { border: `${bw} solid ${pri}` } : null),
      background: V.pri,
      color: V.onpri || V.bg,
    },
    linkPill: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
      ...(ok
        ? {
            border: `${bw} solid ${ok}`,
            boxShadow: `inset 0 2px 0 ${ok}`,
          }
        : null),
      background: V.surf2 || V.surf,
    },
    linkDot: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
    soundIndicator: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
    popoverMenu: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.hud,
      ...(pri
        ? {
            border: `${bw} solid ${pri}`,
            boxShadow: `inset 0 2px 0 ${pri}, 0 8px 24px rgba(0,0,0,0.38)`,
          }
        : null),
    },
    menuItem: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.compact,
    },
  };
}

export function stargateChipStyle(V = {}, options = {}) {
  const {
    layoutId,
    LK,
    active = false,
    dashed = false,
    highContrast = false,
  } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) {
    return {
      active: false,
      chip: {},
      indicator: {},
      badge: {},
    };
  }
  const pri = V.pri || V.outv;
  const outv = V.outv || pri;
  const bw = `${resolveHighContrastHairlineWidth(highContrast, 1)}px`;
  const borderColor = active || dashed ? pri : outv;
  const borderStyle = dashed ? "dashed" : "solid";
  return {
    active: true,
    chip: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(borderColor
        ? { border: `${bw} ${borderStyle} ${borderColor}` }
        : null),
      ...(active && pri ? { boxShadow: `inset 0 2px 0 ${pri}` } : null),
    },
    indicator: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
    badge: {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.chevron,
    },
  };
}

export function stargateToggleStyle(V = {}, options = {}) {
  const {
    layoutId,
    LK,
    active = false,
    variant = "segmented",
    highContrast = false,
  } = options || {};
  if (!isStargateChrome(layoutId, LK, V)) return {};
  const pri = V.pri || V.outv;
  const outv = V.outv || pri;
  const borderColor = active ? pri : outv;
  if (variant === "chip") {
    const bw = `${resolveHighContrastHairlineWidth(
      highContrast,
      active ? 2 : 1
    )}px`;
    return {
      borderRadius: "0px",
      clipPath: STARGATE_CHAMFER_CLIPS.control,
      ...(borderColor ? { border: `${bw} solid ${borderColor}` } : null),
      ...(active && pri ? { boxShadow: `inset 0 2px 0 ${pri}` } : null),
      textTransform: "uppercase",
    };
  }
  const bw = `${resolveHighContrastHairlineWidth(highContrast, 1)}px`;
  const sideStroke = borderColor ? `${bw} solid ${borderColor}` : "none";
  return {
    borderRadius: "0px",
    clipPath: STARGATE_CHAMFER_CLIPS.compact,
    borderTop: sideStroke,
    borderRight: sideStroke,
    borderLeft: sideStroke,
    borderBottom: active && pri ? `2px solid ${pri}` : sideStroke,
    ...(active && pri ? { boxShadow: `inset 0 2px 0 ${pri}` } : null),
    textTransform: "uppercase",
  };
}

function compactPadValue(pad) {
  if (typeof pad === "number")
    return Math.max(0, Math.round(pad * 0.75)) + "px";
  if (typeof pad === "string") {
    const m = pad.trim().match(/^(\d+(?:\.\d+)?)px$/);
    if (m) {
      const px = parseFloat(m[1]);
      return Math.max(0, Math.round(px * 0.75)) + "px";
    }
  }
  return pad;
}

export function cardLooks(V, pad, layoutIdOrOptions = {}) {
  const opts =
    typeof layoutIdOrOptions === "string"
      ? { layoutId: layoutIdOrOptions }
      : layoutIdOrOptions || {};
  const {
    layoutId,
    highContrast = false,
    disabled = false,
    allowOnTonal = false,
  } = opts;
  const surfC = V.surfaceContainer || V.surf;
  const surfLow = V.surfaceContainerLow || V.surf;
  const surfLowest = V.surfaceContainerLowest || V.bg || surfC;
  const resolvedId = layoutId || V?.layoutId;
  const profile = resolvedId ? CHROME_PROFILES[resolvedId] : null;
  const isWinamp = profile === "WINAMP_CLASSIC";
  const isSharpBevel = !isWinamp && (V.rp === "0px" || V.rs === "0px");
  const isStargate = profile === "STARGATE_COMMAND";
  const isCompact = profile === "COMPACT_DOCK";
  const isOrbital = profile === "ORBITAL_HUD";
  const isMacAqua = profile === "MAC_AQUA";
  const isPspXmb = profile === "PSP_XMB";
  const chamferBorderWidth = `${resolveHighContrastHairlineWidth(
    highContrast,
    1
  )}px`;
  const suppressTonalBorder = shouldSuppressTonalSurfaceBorder({
    cardKind: "tonal",
    highContrast,
    allowOnTonal,
  });
  const tonalBorderWidth = `${resolveHighContrastHairlineWidth(
    highContrast,
    1
  )}px`;
  const frosted = {
    ...fullBorder("1px", V.outv || "rgba(255,255,255,0.18)"),
    borderRadius: V.rp,
    backgroundColor: surfLow,
    padding: pad,
    boxShadow:
      "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
    backdropFilter: "blur(16px) saturate(160%)",
    WebkitBackdropFilter: "blur(16px) saturate(160%)",
  };
  const softBase = {
    ...fullBorder("1px", V.outv || "rgba(255,255,255,0.16)"),
    borderRadius: V.rp || "14px",
    backgroundColor: surfLow,
    backgroundImage:
      "linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(255,255,255,.02) 45%, rgba(0,0,0,.04) 100%)",
    padding: pad,
    boxShadow:
      "0 4px 14px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.22)",
    backdropFilter: "blur(10px) saturate(125%)",
    WebkitBackdropFilter: "blur(10px) saturate(125%)",
  };

  const soft = isOrbital
    ? {
        ...fullBorder("1px", V.pri || V.outv),
        borderRadius: V.rp || "20px",
        backgroundColor: surfLow,
        backgroundImage:
          "linear-gradient(165deg, rgba(255,255,255,.12) 0%, rgba(255,255,255,.02) 55%, rgba(0,0,0,.08) 100%)",
        padding: pad,
        boxShadow:
          "0 8px 24px rgba(0,0,0,.28), inset 0 1px 0 " +
          (V.pri || "rgba(255,255,255,.35)"),
        backdropFilter: "blur(14px) saturate(140%)",
        WebkitBackdropFilter: "blur(14px) saturate(140%)",
      }
    : isMacAqua
      ? {
          ...fullBorder("1px", V.outv || "rgba(0,0,0,0.22)"),
          borderRadius: V.rp || "10px",
          backgroundColor: surfC,
          backgroundImage:
            "repeating-linear-gradient(180deg, rgba(255,255,255,.07) 0 1px, rgba(0,0,0,.04) 1px 2px)",
          padding: pad,
          boxShadow:
            "0 4px 12px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(0,0,0,.10)",
        }
      : isPspXmb
        ? {
            ...fullBorder("1px", V.outv || "rgba(255,255,255,0.22)"),
            borderRadius: V.rp || "14px",
            backgroundColor: surfLow,
            backgroundImage:
              "linear-gradient(135deg, rgba(255,255,255,.16) 0%, rgba(255,255,255,.03) 48%, rgba(255,255,255,.10) 100%)",
            padding: pad,
            boxShadow:
              "0 4px 18px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.32)",
            backdropFilter: "blur(12px) saturate(135%)",
            WebkitBackdropFilter: "blur(12px) saturate(135%)",
          }
        : softBase;

  const box = isCompact
    ? {
        ...fullBorder("1px", V.outv),
        borderRadius: V.rs || "4px",
        backgroundColor: surfC,
        padding: compactPadValue(pad),
        boxShadow: "inset 2px 0 0 " + (V.pri || V.outv),
      }
    : {
        ...fullBorder("1px", V.outv),
        borderRadius: V.rs || V.rp,
        backgroundColor: surfC,
        padding: pad,
      };

  const bevel = isWinamp
    ? {
        ...fullBorder("1px", V.outv || "rgba(255,255,255,0.20)"),
        borderRadius: V.rp || V.rs || "0px",
        backgroundColor: surfLowest,
        backgroundImage:
          "linear-gradient(180deg, rgba(255,255,255,.06) 0%, rgba(0,0,0,.16) 100%)",
        padding: pad,
        boxShadow:
          "inset 0 2px 4px rgba(0,0,0,.65), inset 0 -1px 0 rgba(255,255,255,.18), 0 1px 0 rgba(255,255,255,.12)",
      }
    : isSharpBevel
      ? {
          ...retroBevelRaised(),
          borderRadius: "0px",
          backgroundColor: surfC,
          padding: pad,
        }
      : (() => {
          const tactileBevel = resolveTactileBevelStyle({
            polarity: "raised",
            dark: isDarkSurfaceTokens(V),
            highContrast,
            disabled,
          });
          const elevationShadow = highContrast
            ? null
            : "0 2px 5px rgba(0,0,0,.32), 0 1px 0 rgba(0,0,0,.22)";
          return {
            ...fullBorder(
              `${tactileBevel.rimWidth}px`,
              V.outv || "rgba(0,0,0,0.28)"
            ),
            borderRadius: V.rp,
            backgroundColor: surfC,
            backgroundImage: tactileBevel.backgroundImage,
            padding: pad,
            boxShadow:
              [elevationShadow, tactileBevel.insetShadow]
                .filter(Boolean)
                .join(", ") || "none",
          };
        })();

  const chamfer = isStargate
    ? {
        ...fullBorder(chamferBorderWidth, V.pri || V.outv),
        borderRadius: "0px",
        backgroundColor: surfC,
        backgroundImage:
          "linear-gradient(180deg, rgba(255,255,255,.07) 0%, rgba(0,0,0,.10) 100%)",
        padding: pad,
        clipPath: STARGATE_CHAMFER_CLIPS.panel,
        boxShadow: "inset 0 2px 0 " + (V.pri || V.outv),
      }
    : {
        ...fullBorder(chamferBorderWidth, V.pri || V.outv),
        borderRadius: "0px",
        backgroundColor: surfC,
        padding: pad,
        clipPath: chamferClipPath("8px", CHAMFER_MODES.ASYMMETRIC_TWO_CORNER),
      };

  return {
    box,
    crt: {
      ...fullBorder("1px", V.outv),
      borderRadius: V.rs || V.rp,
      backgroundColor: surfC,
      padding: pad,
    },
    flat: {
      ...sideBorder("Left", "4px", V.pri || "transparent"),
      borderRadius: "0px",
      backgroundColor: surfLow,
      padding: pad,
    },
    bevel,
    gloss: {
      ...fullBorder("1px", V.outv || "rgba(255,255,255,0.28)"),
      borderRadius: V.rp,
      backgroundColor: surfLow,
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.22) 0%, rgba(255,255,255,.06) 46%, rgba(255,255,255,0) 50%, rgba(0,0,0,.04) 100%)",
      padding: pad,
      boxShadow:
        "0 4px 14px rgba(0,0,0,.20), inset 0 1px 0 rgba(255,255,255,.55), inset 0 -1px 0 rgba(255,255,255,.14)",
      backdropFilter: "blur(6px) saturate(130%)",
      WebkitBackdropFilter: "blur(6px) saturate(130%)",
    },
    frosted,
    soft,
    rule: {
      ...sideBorder("Top", "1px", V.outv),
      borderRadius: "0px",
      backgroundColor: "transparent",
      padding: pad + " 2px",
    },
    quiet: {
      ...sideBorder("Bottom", "1px", V.outv),
      borderRadius: "0px",
      backgroundColor: "transparent",
      padding: "4px 0 " + pad,
    },
    cap: {
      ...sideBorder("Left", "10px", V.sec2 || V.pri),
      borderRadius: "0 " + (V.rp || "22px") + " " + (V.rp || "22px") + " 0",
      backgroundColor: surfC,
      padding: pad,
    },
    tonal: {
      ...(suppressTonalBorder
        ? { border: "none" }
        : fullBorder(tonalBorderWidth, V.outv)),
      borderRadius: V.rp || "16px",
      backgroundColor: V.surf2 || V.surf,
      padding: pad,
      boxShadow: "0 2px 8px rgba(0,0,0,.18)",
    },
    chamfer,
  };
}

export function cardAccentStyle(cardKind, V, accent, layoutId, options = {}) {
  if (!accent) return null;
  const resolvedId = layoutId || V?.layoutId;
  const profile = resolvedId ? CHROME_PROFILES[resolvedId] : null;
  if (profile === "WINAMP_CLASSIC") {
    return {
      borderTopColor: accent,
      borderRightColor: accent,
      borderBottomColor: accent,
      borderLeftColor: accent,
      boxShadow:
        "inset 3px 0 0 " +
        accent +
        ", inset 0 2px 4px rgba(0,0,0,.65), inset 0 -1px 0 rgba(255,255,255,.18)",
    };
  }
  if (profile === "MAC_AQUA") {
    return {
      boxShadow:
        "inset 4px 0 0 " +
        accent +
        ", 0 4px 12px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.55)",
    };
  }
  if (profile === "ORBITAL_HUD") {
    return {
      borderTopColor: accent,
      borderRightColor: accent,
      borderBottomColor: accent,
      borderLeftColor: accent,
      boxShadow: "inset 0 2px 0 " + accent + ", 0 8px 24px rgba(0,0,0,.28)",
    };
  }
  if (profile === "PSP_XMB") {
    return {
      boxShadow:
        "inset 4px 0 0 " +
        accent +
        ", 0 4px 18px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.32)",
    };
  }
  if (profile === "COMPACT_DOCK") {
    return {
      borderTopColor: accent,
      borderRightColor: accent,
      borderBottomColor: accent,
      borderLeftColor: accent,
      boxShadow: "inset 2px 0 0 " + accent,
    };
  }
  if (cardKind === "box" || cardKind === "crt" || cardKind === "chamfer")
    return {
      borderTopColor: accent,
      borderRightColor: accent,
      borderBottomColor: accent,
      borderLeftColor: accent,
    };
  if (cardKind === "flat" || cardKind === "cap")
    return { borderLeftColor: accent };
  if (cardKind === "quiet") return { borderBottomColor: accent };
  if (cardKind === "rule") return { borderTopColor: accent };
  if (cardKind === "tonal")
    return { outline: "2px solid " + accent, outlineOffset: "-2px" };
  if (cardKind === "bevel") {
    if (V?.rp === "0px" || V?.rs === "0px") return null;
    const highContrast = Boolean(options?.highContrast || V?.highContrast);
    const disabled = Boolean(options?.disabled);
    const tactileBevel = resolveTactileBevelStyle({
      polarity: "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    const elevationShadow = highContrast ? null : "0 2px 5px rgba(0,0,0,.32)";
    return {
      boxShadow: [
        "inset 4px 0 0 " + accent,
        elevationShadow,
        tactileBevel.insetShadow,
      ]
        .filter(Boolean)
        .join(", "),
    };
  }
  if (cardKind === "gloss")
    return {
      boxShadow:
        "inset 4px 0 0 " +
        accent +
        ", 0 4px 14px rgba(0,0,0,.20), inset 0 1px 0 rgba(255,255,255,.55)",
    };
  if (cardKind === "soft")
    return {
      boxShadow:
        "inset 3px 0 0 " +
        accent +
        ", 0 4px 14px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.22)",
    };
  return {
    boxShadow:
      "inset 4px 0 0 " +
      accent +
      ", 0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
  };
}

export function panelLook(V, LK, pad, accent, layoutIdOrOptions, maybeOptions) {
  let layoutId;
  let options = {};
  if (layoutIdOrOptions && typeof layoutIdOrOptions === "object") {
    options = layoutIdOrOptions;
    layoutId = options.layoutId || LK?.layoutId || V?.layoutId;
  } else {
    layoutId = layoutIdOrOptions || LK?.layoutId || V?.layoutId;
    if (maybeOptions && typeof maybeOptions === "object") {
      options = maybeOptions;
    }
  }

  const {
    highContrast = false,
    disabled = false,
    useDefaultBorder = true,
    allowBorderlessInBrutalist = false,
    allowOnTonal = false,
    hasExplicitBorder = false,
    tone = "default",
    elevation = "default",
    shape = "default",
    borderStyle = "default",
  } = options;
  const cardKind = LK?.card || "box";
  const looks = cardLooks(V, pad, {
    layoutId,
    highContrast,
    disabled,
    allowOnTonal,
  });
  const base = looks[cardKind] || looks.box;
  const acc = cardAccentStyle(cardKind, V, accent, layoutId, {
    highContrast,
    disabled,
  });
  const result = { ...base, ...acc };
  if (!useDefaultBorder) {
    const brutalistPolicy = resolveBrutalistBorderPolicy({
      layoutId,
      useDefaultBorder,
      allowBorderlessInBrutalist,
      hasExplicitBorder,
    });
    if (!brutalistPolicy.renderBorder) {
      Object.assign(result, noBorder());
    }
  }

  const isTransparentCard = cardKind === "rule" || cardKind === "quiet";
  const isFloating = elevation === "floating";

  // 1. Semantic surface tone (preserves backgroundImage gradients and transparent rule/quiet rules)
  if (tone === "primary") {
    result.backgroundColor = V.priC || V.pri || result.backgroundColor;
    if (V.onpriC || V.onpri) {
      result.color = V.onpriC || V.onpri;
    }
  } else if (tone === "ghost") {
    result.backgroundColor = "transparent";
  } else if (tone === "recessed") {
    if (!isTransparentCard || isFloating) {
      result.backgroundColor =
        V.bg || V.surfaceContainerLowest || V.surf || result.backgroundColor;
    }
  } else if (tone === "elevated") {
    if (!isTransparentCard || isFloating) {
      result.backgroundColor =
        V.surfaceContainerHigh || V.surf2 || V.surf || result.backgroundColor;
    }
  } else if (isFloating && isTransparentCard) {
    // Floating overlays on rule/quiet layouts need an opaque fill for legibility
    result.backgroundColor =
      V.surfaceContainer || V.surf || V.bg || result.backgroundColor;
  }

  // 2. Semantic elevation (respects shadowPolicy and composes cleanly with inset accent bars)
  if (isFloating) {
    const isSharpBevel =
      cardKind === "bevel" && (V?.rp === "0px" || V?.rs === "0px");
    const shadowPolicy =
      LK?.shadowPolicy ||
      (layoutId === "brutalist" || layoutId === "metro" || layoutId === "lcars"
        ? "none"
        : isSharpBevel
          ? "bevel"
          : "elevated");

    if (shadowPolicy === "bevel") {
      const bevelDrop = "3px 3px 0 rgba(0, 0, 0, 0.36)";
      result.boxShadow =
        result.boxShadow && result.boxShadow !== "none"
          ? result.boxShadow + ", " + bevelDrop
          : bevelDrop;
    } else if (shadowPolicy !== "none") {
      const floatingShadow =
        V?.elevation?.[3] || "0 8px 24px rgba(0, 0, 0, 0.32)";
      result.boxShadow =
        result.boxShadow && result.boxShadow !== "none"
          ? result.boxShadow + ", " + floatingShadow
          : floatingShadow;
    }
  }

  // 3. Semantic shape (flattens bottom corners only on rounded layouts; preserves sharp 0px and lcars cap)
  if (shape === "sheet") {
    const isSharpRadius =
      result.borderRadius === "0px" ||
      result.borderRadius === "0" ||
      result.borderRadius === 0;
    if (cardKind !== "cap" && !isSharpRadius) {
      const topRadius = V.rl || result.borderRadius;
      if (topRadius && topRadius !== "0px" && topRadius !== "0") {
        result.borderRadius = topRadius + " " + topRadius + " 0 0";
      }
    }
  }

  // 4. Semantic borderStyle (updates only active border sides; preserves single-side & retro bevels)
  if (borderStyle === "dashed") {
    let updatedAnySide = false;
    for (const side of SIDES) {
      const styleKey = "border" + side + "Style";
      if (result[styleKey] && result[styleKey] !== "none") {
        result[styleKey] = "dashed";
        updatedAnySide = true;
      }
    }
    if (!updatedAnySide && cardKind === "tonal") {
      result.outline = "1px dashed " + (accent || V.outv || "currentColor");
      result.outlineOffset = "-1px";
    }
  }

  return result;
}

export function actionButtonStyle(
  V,
  font,
  a,
  cardKind,
  layoutId,
  options = {}
) {
  const resolvedLayoutId = layoutId || V?.layoutId;
  const profile = resolvedLayoutId ? CHROME_PROFILES[resolvedLayoutId] : null;
  const isWinamp = profile === "WINAMP_CLASSIC";
  const isMacAqua = profile === "MAC_AQUA";
  const isOrbital = profile === "ORBITAL_HUD";
  const isStargate = profile === "STARGATE_COMMAND";
  const isCompact = profile === "COMPACT_DOCK";
  const isPspXmb = profile === "PSP_XMB";
  const isCyberpunk =
    profile === "CYBERPUNK" || (!profile && cardKind === "chamfer");
  const highContrast = Boolean(
    options?.highContrast || a?.highContrast || V?.highContrast
  );
  const disabled = Boolean(options?.disabled || a?.disabled);
  const isSharp = V.rs === "0px";
  const isSharpBevel = !isWinamp && cardKind === "bevel" && isSharp;
  const isBevel = !isWinamp && cardKind === "bevel" && !isSharp;
  const isGloss = cardKind === "gloss";
  const isPill = V.rs === "999px" || isMacAqua || isOrbital;
  const isFlat = cardKind === "flat";
  const tactileBevel = isBevel
    ? resolveTactileBevelStyle({
        polarity:
          options?.polarity === "sunken" || a?.pressed ? "sunken" : "raised",
        dark: isDarkSurfaceTokens(V),
        highContrast,
        disabled,
      })
    : null;
  const cyberpunkBorderWidth = `${resolveHighContrastHairlineWidth(
    highContrast,
    1
  )}px`;
  const borderStyle = isSharpBevel
    ? retroBevelRaised()
    : isFlat
      ? { borderWidth: 0, borderStyle: "none", borderColor: "transparent" }
      : isCyberpunk
        ? {
            borderWidth: cyberpunkBorderWidth,
            borderStyle: "solid",
            borderColor: V.pri || V.outv,
          }
        : isBevel
          ? {
              borderWidth: `${tactileBevel.rimWidth}px`,
              borderStyle: "solid",
              borderColor: V.outv,
            }
          : {
              borderWidth: "1px",
              borderStyle: "solid",
              borderColor: isStargate ? V.pri || V.outv : V.outv,
            };
  const base = {
    flex: 1,
    height: "44px",
    minHeight: "44px",
    ...borderStyle,
    borderRadius: isWinamp
      ? V.rControl || V.rs || "0px"
      : isMacAqua
        ? "999px"
        : isPspXmb
          ? V.rs || "12px"
          : isSharpBevel || isCyberpunk
            ? "0px"
            : V.rs,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    font: "700 var(--ktheme-font-size-micro, 10px)/1 " + font,
    fontSize: "var(--ktheme-font-size-micro, 10px)",
    fontWeight: "700",
    lineHeight: "1",
    fontFamily: font,
    letterSpacing: isCompact
      ? ".06em"
      : isCyberpunk
        ? ".16em"
        : isPill
          ? ".18em"
          : isSharp
            ? ".08em"
            : ".14em",
    textTransform:
      isPill || isSharp || isStargate || isWinamp || isCyberpunk
        ? "uppercase"
        : "none",
    color: V.ink,
    cursor: "pointer",
    ...(isWinamp
      ? {
          backgroundImage:
            "linear-gradient(180deg, rgba(255,255,255,.12) 0%, rgba(0,0,0,.22) 100%)",
          boxShadow:
            "inset 0 1px 0 rgba(255,255,255,.24), inset 0 -1px 0 rgba(0,0,0,.65)",
        }
      : isMacAqua
        ? {
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,.45) 0%, rgba(255,255,255,.10) 48%, rgba(0,0,0,.08) 100%)",
            boxShadow:
              "0 2px 6px rgba(0,0,0,.20), inset 0 1px 0 rgba(255,255,255,.70)",
          }
        : isStargate
          ? {
              clipPath: STARGATE_CHAMFER_CLIPS.control,
            }
          : isCyberpunk
            ? {
                clipPath: chamferClipPath(
                  "6px",
                  CHAMFER_MODES.ASYMMETRIC_TWO_CORNER
                ),
              }
            : isBevel
              ? {
                  backgroundImage: tactileBevel.backgroundImage,
                  boxShadow:
                    [
                      highContrast ? null : "0 2px 3px rgba(0,0,0,.32)",
                      tactileBevel.insetShadow,
                    ]
                      .filter(Boolean)
                      .join(", ") || "none",
                  ...(disabled
                    ? { cursor: "not-allowed", opacity: 0.6 }
                    : null),
                }
              : isGloss
                ? {
                    backgroundImage:
                      "linear-gradient(180deg, rgba(255,255,255,.32) 0%, rgba(255,255,255,.08) 48%, rgba(255,255,255,0) 52%, rgba(0,0,0,.06) 100%)",
                    boxShadow:
                      "0 2px 8px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.60)",
                  }
                : null),
  };
  if (a.primary)
    return {
      ...base,
      backgroundColor: V.pri,
      color: V.onpri,
      ...(isSharpBevel || isFlat ? null : { borderColor: V.pri }),
    };
  if (a.dim)
    return {
      ...base,
      backgroundColor: isSharpBevel
        ? V.surf
        : V.surfaceContainerHigh || V.surf2,
      color: V.err,
      ...(isSharpBevel || isFlat ? null : { borderColor: V.err }),
    };
  return {
    ...base,
    backgroundColor: isSharpBevel ? V.surf : V.surfaceContainerHigh || V.surf2,
  };
}

export function segLooks(V, font) {
  return {
    fill: {
      flex: 1,
      minHeight: "44px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "6px",
      padding: "12px 0",
      cursor: "pointer",
      background: V.surfaceContainer || V.surf,
      color: V.ink2,
      font: "600 var(--ktheme-font-size-small, 12px)/1 " + font,
      fontSize: "var(--ktheme-font-size-small, 12px)",
      fontWeight: "600",
      lineHeight: "1",
      fontFamily: font,
      letterSpacing: ".22em",
      borderRadius: V.rs === "999px" ? "999px" : "0",
    },
    pivot: {
      flex: "none",
      display: "flex",
      alignItems: "baseline",
      justifyContent: "flex-start",
      gap: "8px",
      padding: "8px 20px 14px 0",
      cursor: "pointer",
      background: "transparent",
      color: V.ink2,
      font: "300 var(--ktheme-font-size-h1, 28px)/1 " + font,
      fontSize: "var(--ktheme-font-size-h1, 28px)",
      fontWeight: "300",
      lineHeight: "1",
      fontFamily: font,
      textTransform: "lowercase",
      letterSpacing: "-.02em",
    },
    text: {
      flex: "none",
      minHeight: "44px",
      display: "flex",
      alignItems: "center",
      justifyContent: "flex-start",
      gap: "6px",
      padding: "13px 20px 11px 0",
      cursor: "pointer",
      background: "transparent",
      color: V.ink2,
      font: "600 var(--ktheme-font-size-small, 12px)/1 " + font,
      fontSize: "var(--ktheme-font-size-small, 12px)",
      fontWeight: "600",
      lineHeight: "1",
      fontFamily: font,
      letterSpacing: undefined,
    },
  };
}

export function segOnLooks(V) {
  return {
    fill: { background: undefined }, // filled in by caller with `on` shared style
    pivot: {
      color: V.pri,
      fontWeight: 400,
      boxShadow: "inset 0 -2px 0 " + V.pri,
    },
    text: { color: V.pri, boxShadow: "inset 0 -2px 0 " + V.pri },
  };
}

export function bottomTabBarStyle(V, LK, layoutId, options = {}) {
  const highContrast = Boolean(options?.highContrast || V?.highContrast);
  const disabled = Boolean(options?.disabled);
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const profile = resolveChromeProfile(resolvedLayoutId, LK, V);
  const isCrt = profile === "PIP_BOY" || cardKind === "crt";
  const isTitlebarBevel =
    profile === "WIN95_CLASSIC" ||
    (cardKind === "bevel" && LK?.head === "titlebar");
  const isWinamp = profile === "WINAMP_CLASSIC";
  const isFrosted =
    profile === "LIQUID_GLASS" ||
    cardKind === "frosted" ||
    (!LK?.card && resolvedLayoutId === "modern_glass");
  const isPolished = profile === "BOTTOM_DOCK";
  const isOrbital = profile === "ORBITAL_HUD";
  const isMacAqua = profile === "MAC_AQUA";
  const isCompact = profile === "COMPACT_DOCK";
  const isTonal =
    profile === "M3_EXPRESSIVE" ||
    cardKind === "tonal" ||
    (!LK?.card && resolvedLayoutId === "material3");
  const isBevel = !isWinamp && !isTitlebarBevel && cardKind === "bevel";
  const isGloss = profile === "FRUTIGER_AERO" || cardKind === "gloss";

  const base = {
    flex: "none",
    display: "flex",
    backgroundColor: isCrt || isBevel ? V.surf2 || V.surf : V.surf,
  };

  if (isFrosted) {
    return {
      ...base,
      gap: "4px",
      border: "1px solid " + V.outv,
      borderRadius: "999px",
      margin: "0 12px 12px",
      paddingTop: "6px",
      paddingRight: "4px",
      paddingLeft: "4px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(20px)",
      WebkitBackdropFilter: "blur(20px)",
      boxShadow:
        "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
    };
  }
  if (isPolished) {
    return {
      ...base,
      gap: "4px",
      borderTop: "1px solid " + V.outv,
      borderLeft: "1px solid " + V.outv,
      borderRight: "1px solid " + V.outv,
      borderRadius: "18px 18px 0 0",
      margin: "0 8px",
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(0,0,0,.04) 100%)",
      paddingTop: "6px",
      paddingRight: "6px",
      paddingLeft: "6px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(12px) saturate(130%)",
      WebkitBackdropFilter: "blur(12px) saturate(130%)",
      boxShadow:
        "0 -4px 16px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.24)",
    };
  }
  if (isOrbital) {
    return {
      ...base,
      gap: "6px",
      border: "1px solid " + (V.pri || V.outv),
      borderRadius: "24px",
      margin: "0 14px 10px",
      backgroundImage:
        "linear-gradient(165deg, rgba(255,255,255,.12) 0%, rgba(0,0,0,.08) 100%)",
      paddingTop: "6px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(14px) saturate(145%)",
      WebkitBackdropFilter: "blur(14px) saturate(145%)",
      boxShadow:
        "0 8px 24px rgba(0,0,0,.30), inset 0 1px 0 " +
        (V.pri || "rgba(255,255,255,.35)"),
    };
  }
  if (isMacAqua) {
    return {
      ...base,
      gap: "6px",
      borderTop: "1px solid " + V.outv,
      borderLeft: "1px solid " + V.outv,
      borderRight: "1px solid " + V.outv,
      borderRadius: "14px 14px 0 0",
      backgroundColor: V.surfaceContainer || V.surf,
      backgroundImage:
        "repeating-linear-gradient(180deg, rgba(255,255,255,.08) 0 1px, rgba(0,0,0,.04) 1px 2px)",
      paddingTop: "6px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.52), 0 -3px 10px rgba(0,0,0,.16)",
    };
  }
  if (isWinamp) {
    return {
      ...base,
      gap: "3px",
      backgroundColor: V.surfaceContainerLowest || V.bg || V.surf2 || V.surf,
      borderTop: "2px solid " + V.outv,
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.08) 0%, rgba(0,0,0,.28) 100%)",
      paddingTop: "5px",
      paddingRight: "6px",
      paddingLeft: "6px",
      paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.16), inset 0 -2px 4px rgba(0,0,0,.65)",
    };
  }
  if (isCompact) {
    return {
      ...base,
      gap: "2px",
      borderTop: "2px solid " + V.outv,
      paddingTop: "4px",
      paddingRight: "4px",
      paddingLeft: "4px",
      paddingBottom: "calc(6px + env(safe-area-inset-bottom, 0px))",
    };
  }
  if (isCrt) {
    return {
      ...base,
      gap: "6px",
      borderTop: "3px solid " + V.outv,
      paddingTop: "10px",
      paddingRight: "10px",
      paddingLeft: "10px",
      paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
      boxShadow: "inset 0 2px 6px rgba(0,0,0,.45)",
    };
  }
  if (isTitlebarBevel) {
    return {
      ...base,
      gap: "4px",
      borderTop: "2px solid " + RETRO_BEVEL_LIGHT,
      paddingTop: "6px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
    };
  }
  if (isBevel) {
    const tactileBevel = resolveTactileBevelStyle({
      polarity: "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    const elevationShadow = highContrast ? null : "0 -2px 6px rgba(0,0,0,.22)";
    return {
      ...base,
      gap: "4px",
      borderTop: `${tactileBevel.rimWidth}px solid ${V.outv}`,
      backgroundImage: tactileBevel.backgroundImage,
      paddingTop: "6px",
      paddingRight: "6px",
      paddingLeft: "6px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      boxShadow:
        [elevationShadow, tactileBevel.insetShadow]
          .filter(Boolean)
          .join(", ") || "none",
    };
  }
  if (isGloss) {
    return {
      ...base,
      gap: "4px",
      borderTop: "1px solid " + (V.outv || "rgba(255,255,255,.28)"),
      backgroundImage:
        "linear-gradient(180deg, rgba(255,255,255,.24) 0%, rgba(255,255,255,.04) 48%, rgba(0,0,0,.04) 100%)",
      paddingTop: "6px",
      paddingRight: "4px",
      paddingLeft: "4px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
      backdropFilter: "blur(6px) saturate(130%)",
      WebkitBackdropFilter: "blur(6px) saturate(130%)",
      boxShadow:
        "inset 0 1px 0 rgba(255,255,255,.55), 0 -2px 10px rgba(0,0,0,.16)",
    };
  }
  if (isTonal) {
    return {
      ...base,
      gap: "4px",
      backgroundColor: V.surf2 || V.surf,
      borderTop: "none",
      paddingTop: "8px",
      paddingRight: "8px",
      paddingLeft: "8px",
      paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
    };
  }
  return {
    ...base,
    borderTop: "1px solid " + V.outv,
    paddingTop: "6px",
    paddingRight: "0px",
    paddingLeft: "0px",
    paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
  };
}

export function bottomTabItemStyle(V, LK, active, layoutId, options = {}) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const profile = resolveChromeProfile(resolvedLayoutId, LK, V);
  const isCrt = profile === "PIP_BOY" || cardKind === "crt";
  const isTitlebarBevel =
    profile === "WIN95_CLASSIC" ||
    (cardKind === "bevel" && LK?.head === "titlebar");
  const isWinamp = profile === "WINAMP_CLASSIC";
  const isFrosted =
    profile === "LIQUID_GLASS" ||
    cardKind === "frosted" ||
    (!LK?.card && resolvedLayoutId === "modern_glass");
  const isPolished = profile === "BOTTOM_DOCK";
  const isOrbital = profile === "ORBITAL_HUD";
  const isMacAqua = profile === "MAC_AQUA";
  const isCompact = profile === "COMPACT_DOCK";
  const isTonal =
    profile === "M3_EXPRESSIVE" ||
    cardKind === "tonal" ||
    (!LK?.card && resolvedLayoutId === "material3");
  const isBevel = !isWinamp && !isTitlebarBevel && cardKind === "bevel";
  const isGloss = profile === "FRUTIGER_AERO" || cardKind === "gloss";

  const base = {
    flex: 1,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    minHeight: "64px",
    padding: "8px 0",
    cursor: "pointer",
    color: active ? V.pri : V.ink2,
    position: "relative",
  };

  if (isPolished) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "12px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? "inset 0 -2px 0 " + V.pri : undefined,
    };
  }
  if (isOrbital) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "999px",
      border: active ? "1px solid " + V.pri : "1px solid transparent",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? "inset 0 1px 0 " + V.pri : undefined,
    };
  }
  if (isMacAqua) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "999px",
      border: active ? "1px solid " + V.pri : "1px solid transparent",
      backgroundColor: active ? V.priC : "transparent",
      backgroundImage: active
        ? "linear-gradient(180deg, rgba(255,255,255,.42) 0%, rgba(255,255,255,.08) 50%, rgba(0,0,0,.10) 100%)"
        : undefined,
      color: active ? V.onpriC : V.ink2,
      boxShadow: active
        ? "inset 0 1px 0 rgba(255,255,255,.65), 0 2px 6px rgba(0,0,0,.20)"
        : undefined,
    };
  }
  if (isWinamp) {
    return {
      ...base,
      minHeight: "56px",
      padding: "6px 4px",
      borderRadius: V.rNav || V.navr || V.rs || "0px",
      border: "1px solid " + (active ? V.pri : V.outv),
      backgroundColor: active ? V.priC : V.surf,
      backgroundImage: active
        ? "linear-gradient(180deg, rgba(0,0,0,.22) 0%, rgba(255,255,255,.06) 100%)"
        : "linear-gradient(180deg, rgba(255,255,255,.08) 0%, rgba(0,0,0,.20) 100%)",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active
        ? "inset 0 3px 0 " + V.pri + ", inset 0 2px 5px rgba(0,0,0,.55)"
        : "inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.55)",
    };
  }
  if (isCompact) {
    return {
      ...base,
      minHeight: "52px",
      padding: "4px 2px",
      gap: "2px",
      borderRadius: V.rs || "4px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? "inset 0 2px 0 " + V.pri : undefined,
    };
  }
  if (isCrt) {
    return {
      ...base,
      padding: "9px 2px 7px",
      border: "2px solid " + (active ? V.pri : V.outv),
      borderRadius: V.navr || "2px",
      background: active ? V.priC : V.surf,
      color: active ? V.onpriC : V.ink2,
      transform:
        active && !options.reducedMotion ? "translateY(1px)" : undefined,
      boxShadow: active
        ? "inset 0 5px 0 " +
          V.pri +
          ", inset 0 -1px 0 rgba(0,0,0,.35), 0 0 8px rgba(0,0,0,.45)"
        : "inset 0 1px 0 rgba(255,255,255,.16), 0 3px 0 rgba(0,0,0,.55)",
    };
  }
  if (isTitlebarBevel) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "0px",
      background: active ? V.priC : V.surf,
      color: active ? V.onpriC : V.ink,
      ...(active ? retroBevelInset() : retroBevelRaised()),
    };
  }
  if (isBevel) {
    const highContrast = Boolean(options?.highContrast || V?.highContrast);
    const disabled = Boolean(options?.disabled);
    const tactileBevel = resolveTactileBevelStyle({
      polarity: active ? "sunken" : "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "8px",
      border: active
        ? `${tactileBevel.rimWidth}px solid ${V.outv}`
        : `${tactileBevel.rimWidth}px solid transparent`,
      backgroundColor: active ? V.priC : "transparent",
      backgroundImage: active ? tactileBevel.backgroundImage : undefined,
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? tactileBevel.boxShadow : undefined,
      ...(disabled ? { cursor: "not-allowed", opacity: 0.6 } : null),
    };
  }
  if (isGloss) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "12px",
      backgroundColor: active ? V.priC : "transparent",
      backgroundImage: active
        ? "linear-gradient(180deg, rgba(255,255,255,.32) 0%, rgba(255,255,255,.04) 52%, rgba(0,0,0,.04) 100%)"
        : undefined,
      color: active ? V.onpriC : V.ink2,
      boxShadow: active
        ? "inset 0 1px 0 rgba(255,255,255,.60), 0 2px 6px rgba(0,0,0,.16)"
        : undefined,
    };
  }
  if (isTonal) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: V.navr || "999px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? "inset 0 -2px 0 " + V.pri : undefined,
    };
  }
  if (isFrosted) {
    return {
      ...base,
      padding: "8px 4px",
      borderRadius: "999px",
      background: active ? V.priC : "transparent",
      color: active ? V.onpriC : V.ink2,
      boxShadow: active ? "inset 0 -2px 0 " + V.pri : undefined,
    };
  }
  return {
    ...base,
    boxShadow: active ? "inset 0 2px 0 " + V.pri : undefined,
  };
}

export const TACTILE_BEVEL_TOKENS = Object.freeze({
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

function isLightSurfaceColor(hex) {
  if (typeof hex !== "string") return false;
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.5;
}

function isDarkSurfaceTokens(V) {
  if (typeof V?.light === "boolean") return !V.light;
  return !isLightSurfaceColor(V?.surf || V?.bg);
}

export function resolveTactileBevelStyle({
  polarity = "raised",
  dark,
  highContrast = false,
  disabled = false,
  V = null,
} = {}) {
  const resolvedPolarity = polarity === "sunken" ? "sunken" : "raised";
  const isDark =
    typeof dark === "boolean" ? dark : V ? isDarkSurfaceTokens(V) : true;
  const alphas =
    TACTILE_BEVEL_TOKENS[resolvedPolarity][isDark ? "dark" : "light"];
  const alphaScale = highContrast
    ? TACTILE_BEVEL_TOKENS.highContrastAlphaScale
    : disabled
      ? TACTILE_BEVEL_TOKENS.disabledAlphaScale
      : 1;
  const rimWidth = highContrast
    ? Math.max(
        TACTILE_BEVEL_TOKENS.normalRimWidth,
        TACTILE_BEVEL_TOKENS.highContrastRimWidthFloor
      )
    : TACTILE_BEVEL_TOKENS.normalRimWidth;
  const topSheen = +(alphas.topSheen * alphaScale).toFixed(4);
  const bottomSheen = +(alphas.bottomSheen * alphaScale).toFixed(4);
  const topArc = +(alphas.topArc * alphaScale).toFixed(4);
  const bottomArc = +(alphas.bottomArc * alphaScale).toFixed(4);

  const isSunken = resolvedPolarity === "sunken";
  const topColor = isSunken ? "0,0,0" : "255,255,255";
  const bottomColor = isSunken ? "255,255,255" : "0,0,0";
  const backgroundImage =
    alphaScale > 0
      ? `linear-gradient(180deg, rgba(${topColor},${topSheen}) 0%, rgba(${topColor},0) 50%, rgba(${bottomColor},${bottomSheen}) 100%)`
      : "none";
  const insetShadow =
    alphaScale > 0
      ? `inset 0 1px 0 rgba(${topColor},${topArc}), inset 0 -1px 0 rgba(${bottomColor},${bottomArc})`
      : null;

  return {
    polarity: resolvedPolarity,
    dark: isDark,
    highContrast: Boolean(highContrast),
    disabled: Boolean(disabled),
    alphaScale,
    rimWidth,
    topSheen,
    bottomSheen,
    topArc,
    bottomArc,
    backgroundImage,
    insetShadow,
    boxShadow: insetShadow || "none",
  };
}

export function floaterWindowChromeStyle(V, LK, options = {}) {
  const {
    isActive = false,
    isShaded = false,
    isSweepDesk = false,
    isStargateDesk = false,
    layoutId,
    highContrast = false,
    disabled = false,
  } = options;
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const profile = resolveChromeProfile(resolvedLayoutId, LK, V);
  const isStargate =
    !isSweepDesk && (isStargateDesk || profile === "STARGATE_COMMAND");
  const isLcarsSweep =
    !isStargate && (profile === "LCARS_SPLIT_FRAME" || isSweepDesk);

  if (profile === "SKEUOMORPH") {
    const bevel = resolveTactileBevelStyle({
      polarity: "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    const elevationShadow = highContrast
      ? null
      : isActive
        ? "0 14px 36px rgba(0,0,0,0.5)"
        : "0 6px 18px rgba(0,0,0,.28)";
    const boxShadow =
      [elevationShadow, bevel.insetShadow].filter(Boolean).join(", ") || "none";
    return {
      border: `${bevel.rimWidth}px solid ${isActive ? V.pri : V.outv}`,
      borderRadius: isShaded ? V.rs || "10px" : V.rp || "12px",
      backgroundImage: bevel.backgroundImage,
      boxShadow,
    };
  }

  if (isStargate) {
    const cut = isShaded ? "6px" : "12px";
    return {
      border: "2px solid " + (isActive ? V.pri : V.outv),
      borderRadius: "0px",
      clipPath: chamferClipPath(cut, CHAMFER_MODES.SYMMETRIC_FOUR_CORNER),
      boxShadow: isActive
        ? "0 12px 32px rgba(0,0,0,.55), inset 0 2px 0 " + V.pri
        : "0 4px 14px rgba(0,0,0,.35)",
    };
  }
  if (profile === "CYBERPUNK") {
    const cut = isShaded ? "4px" : "8px";
    const borderWidth = resolveHighContrastHairlineWidth(highContrast, 1);
    return {
      border: `${borderWidth}px solid ${isActive ? V.pri : V.outv}`,
      borderRadius: "0px",
      clipPath: chamferClipPath(cut, CHAMFER_MODES.ASYMMETRIC_TWO_CORNER),
      boxShadow: isActive ? "inset 0 1px 0 " + (V.pri || V.outv) : "none",
    };
  }
  if (profile === "WINAMP_CLASSIC") {
    const borderWidth = resolveHighContrastHairlineWidth(highContrast, 1.5);
    return {
      border: `${borderWidth}px solid ${isActive ? V.pri : V.outv}`,
      borderRadius: "2px",
      boxShadow: isActive
        ? "inset 0 1px 0 rgba(255,255,255,.22), inset 1px 0 0 rgba(255,255,255,.18), inset 0 -1px 0 rgba(0,0,0,.70), inset -1px 0 0 rgba(0,0,0,.60)"
        : "inset 0 1px 0 rgba(255,255,255,.16), inset 1px 0 0 rgba(255,255,255,.12), inset 0 -1px 0 rgba(0,0,0,.60), inset -1px 0 0 rgba(0,0,0,.50)",
    };
  }
  if (profile === "PSP_XMB") {
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: isShaded ? V.rs || "10px" : V.rp || "14px",
      backdropFilter: "blur(12px) saturate(135%)",
      WebkitBackdropFilter: "blur(12px) saturate(135%)",
      boxShadow: isActive
        ? "0 14px 36px rgba(0,0,0,.44), inset 0 1px 0 rgba(255,255,255,.32)"
        : "0 6px 18px rgba(0,0,0,.28), inset 0 1px 0 rgba(255,255,255,.22)",
    };
  }
  if (profile === "MAC_AQUA") {
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: isShaded ? "8px" : V.rp || "10px",
      boxShadow: isActive
        ? "0 16px 38px rgba(0,0,0,.38), inset 0 1px 0 rgba(255,255,255,.55)"
        : "0 6px 16px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.40)",
    };
  }
  if (profile === "ORBITAL_HUD") {
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: isShaded ? "16px" : V.rp || "20px",
      backdropFilter: "blur(14px) saturate(145%)",
      WebkitBackdropFilter: "blur(14px) saturate(145%)",
      boxShadow: isActive
        ? "0 16px 42px rgba(0,0,0,.52), inset 0 1px 0 " + V.pri
        : "0 6px 20px rgba(0,0,0,.30)",
    };
  }
  if (profile === "BOTTOM_DOCK") {
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: isShaded ? V.rs || "10px" : V.rp || "14px",
      backdropFilter: "blur(10px) saturate(125%)",
      WebkitBackdropFilter: "blur(10px) saturate(125%)",
      boxShadow: isActive
        ? "0 14px 36px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.24)"
        : "0 5px 16px rgba(0,0,0,.24)",
    };
  }
  if (profile === "COMPACT_DOCK") {
    return {
      border: "1px solid " + (isActive ? V.pri : V.outv),
      borderRadius: V.rs || "4px",
      boxShadow: isActive
        ? "0 8px 22px rgba(0,0,0,.45), inset 2px 0 0 " + V.pri
        : "0 3px 10px rgba(0,0,0,.28)",
    };
  }
  if (profile === "LEFT_RAIL") {
    const outerBorderWidth = resolveHighContrastHairlineWidth(
      highContrast,
      isActive ? 2 : 1
    );
    const innerRuleWidth = resolveHighContrastHairlineWidth(highContrast, 1);
    const outerBorderColor = isActive
      ? tokenOf(V, "pri", "var(--ktheme-pri, #d4af37)")
      : tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const innerGapColor = tokenOf(V, "bg", "var(--ktheme-bg, #0a1112)");
    const innerRuleColor = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const elevationShadow = isActive
      ? "0 14px 36px rgba(0,0,0,.48)"
      : "0 6px 18px rgba(0,0,0,.30)";
    const steppedInset = `inset 0 0 0 3px ${innerGapColor}, inset 0 0 0 ${
      3 + innerRuleWidth
    }px ${innerRuleColor}`;
    return {
      border: `${outerBorderWidth}px solid ${outerBorderColor}`,
      borderRadius: "0px",
      boxShadow: `${elevationShadow}, ${steppedInset}`,
    };
  }
  const shadowPolicy =
    LK?.shadowPolicy ||
    (LK?.head === "titlebar"
      ? "bevel"
      : isLcarsSweep ||
          resolvedLayoutId === "brutalist" ||
          resolvedLayoutId === "metro" ||
          resolvedLayoutId === "lcars"
        ? "none"
        : "elevated");

  if (shadowPolicy === "bevel") {
    return {
      ...retroBevelRaised(),
      borderRadius: "0px",
      boxShadow: isActive
        ? "3px 3px 0 rgba(0,0,0,.45), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)"
        : "2px 2px 0 rgba(0,0,0,.32), inset 1px 1px 0 rgba(255,255,255,.45), inset -1px -1px 0 rgba(0,0,0,.28)",
    };
  }

  const boxShadow =
    shadowPolicy === "none"
      ? "none"
      : isActive
        ? "0 18px 48px rgba(0,0,0,.65)"
        : "0 6px 18px rgba(0,0,0,.34)";

  const lcarsBorderWidth = highContrast ? HIGH_CONTRAST_STROKE_FLOOR_PX : 0;

  return {
    border:
      (isLcarsSweep ? `${lcarsBorderWidth}px solid ` : "1px solid ") +
      (isActive ? V.pri : V.outv),
    borderRadius: isLcarsSweep
      ? isShaded
        ? "22px"
        : "22px 22px 14px 14px"
      : isShaded
        ? V.rs
        : V.rp,
    boxShadow,
  };
}

export function menuDropdownChromeStyle(V, LK, options = {}) {
  const { isSweepDesk = false, isStargateDesk = false, layoutId } = options;
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const profile = resolveChromeProfile(resolvedLayoutId, LK, V);
  const isStargate =
    !isSweepDesk && (isStargateDesk || profile === "STARGATE_COMMAND");
  const isLcarsSweep =
    !isStargate && (profile === "LCARS_SPLIT_FRAME" || isSweepDesk);

  const shadowPolicy =
    LK?.shadowPolicy ||
    (LK?.head === "titlebar"
      ? "bevel"
      : isLcarsSweep ||
          resolvedLayoutId === "brutalist" ||
          resolvedLayoutId === "metro" ||
          resolvedLayoutId === "lcars"
        ? "none"
        : "elevated");

  if (shadowPolicy === "bevel") {
    return {
      ...retroBevelRaised(),
      borderRadius: "0px",
      boxShadow:
        "2px 2px 0 rgba(0, 0, 0, 0.45), inset 1px 1px 0 rgba(255, 255, 255, 0.45), inset -1px -1px 0 rgba(0, 0, 0, 0.28)",
    };
  }

  return {
    border: "1px solid " + V.pri,
    borderRadius: isStargate ? "0px" : V.rp,
    boxShadow:
      isLcarsSweep || shadowPolicy === "none"
        ? "none"
        : "0 14px 34px rgba(0,0,0,.55)",
    ...(isStargate
      ? {
          clipPath: STARGATE_CHAMFER_CLIPS.hud,
        }
      : null),
  };
}

// Cache is reached from Settings and has no nav entry of its own, so it keeps the
// Settings/MORE item lit rather than leaving the whole nav unhighlighted.
export const navActive = (screen, id) =>
  screen === id || (id === "Settings" && screen === "Cache");

function tokenOf(V, key, fallback) {
  return (V && V[key]) || fallback;
}

// ---------------------------------------------------------------------------
// Canonical Chrome Enum Style Builders (docs/skin-contracts.v1.json)
//   - SliderTrackStyle:  7 values
//   - LoginHeaderStyle: 22 values
//   - PreviewCardChrome: 15 values
// ---------------------------------------------------------------------------

export const SLIDER_TRACK_STYLE_BUILDERS = Object.freeze({
  ROUNDED: (V) => ({
    accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-track-height": "8px",
    "--lp-slider-track-radius": "999px",
    "--lp-slider-track-bg": tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)"),
    "--lp-slider-track-border": `1px solid ${tokenOf(
      V,
      "outv",
      "var(--ktheme-outv, #365047)"
    )}`,
    "--lp-slider-thumb-size": "20px",
    "--lp-slider-thumb-radius": "999px",
    "--lp-slider-thumb-bg": tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-thumb-border": `2px solid ${tokenOf(
      V,
      "onpri",
      "var(--ktheme-onpri, #0a1112)"
    )}`,
  }),
  SHARP: (V) => ({
    accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-track-height": "6px",
    "--lp-slider-track-radius": "0px",
    "--lp-slider-track-bg": tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)"),
    "--lp-slider-track-border": `1px solid ${tokenOf(
      V,
      "outv",
      "var(--ktheme-outv, #365047)"
    )}`,
    "--lp-slider-thumb-size": "18px",
    "--lp-slider-thumb-radius": "0px",
    "--lp-slider-thumb-bg": tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-thumb-border": `2px solid ${tokenOf(
      V,
      "ink",
      "var(--ktheme-ink, #d7f5e6)"
    )}`,
  }),
  HAIRLINE: (V) => ({
    accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-track-height": "2px",
    "--lp-slider-track-radius": "0px",
    "--lp-slider-track-bg": tokenOf(V, "outv", "var(--ktheme-outv, #365047)"),
    "--lp-slider-track-border": "none",
    "--lp-slider-thumb-size": "16px",
    "--lp-slider-thumb-radius": "0px",
    "--lp-slider-thumb-bg": tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-thumb-border": `1px solid ${tokenOf(
      V,
      "bg",
      "var(--ktheme-bg, #0a1112)"
    )}`,
  }),
  TACTILE_GROOVE: (V) => ({
    accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-track-height": "10px",
    "--lp-slider-track-radius": "2px",
    "--lp-slider-track-bg": tokenOf(V, "bg", "var(--ktheme-bg, #0a1112)"),
    "--lp-slider-track-border": `2px solid ${tokenOf(
      V,
      "outv",
      "var(--ktheme-outv, #365047)"
    )}`,
    "--lp-slider-thumb-size": "20px",
    "--lp-slider-thumb-radius": "2px",
    "--lp-slider-thumb-bg": tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    "--lp-slider-thumb-border": `2px solid ${tokenOf(
      V,
      "pri",
      "var(--ktheme-pri, #6cff9a)"
    )}`,
  }),
  CHAMFERED: (V) => ({
    accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-track-height": "8px",
    "--lp-slider-track-radius": "0px",
    "--lp-slider-track-bg": tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)"),
    "--lp-slider-track-border": `1px solid ${tokenOf(
      V,
      "pri",
      "var(--ktheme-pri, #6cff9a)"
    )}`,
    "--lp-slider-thumb-size": "20px",
    "--lp-slider-thumb-radius": "0px",
    "--lp-slider-thumb-bg": tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    "--lp-slider-thumb-border": `1px solid ${tokenOf(
      V,
      "onpri",
      "var(--ktheme-onpri, #0a1112)"
    )}`,
  }),
  SEGMENTED_BLOCKS: (V) => {
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    return {
      accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
      "--lp-slider-track-height": "10px",
      "--lp-slider-track-radius": "2px",
      "--lp-slider-track-bg": `repeating-linear-gradient(90deg, ${surf2} 0 10px, ${outv} 10px 12px)`,
      "--lp-slider-track-border": `1px solid ${outv}`,
      "--lp-slider-thumb-size": "18px",
      "--lp-slider-thumb-radius": "2px",
      "--lp-slider-thumb-bg": tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
      "--lp-slider-thumb-border": `2px solid ${tokenOf(
        V,
        "bg",
        "var(--ktheme-bg, #0a1112)"
      )}`,
    };
  },
  SEGMENTED_PILLS: (V) => {
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    return {
      accentColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
      "--lp-slider-track-height": "10px",
      "--lp-slider-track-radius": "999px",
      "--lp-slider-track-bg": `repeating-linear-gradient(90deg, ${surf2} 0 14px, ${outv} 14px 16px)`,
      "--lp-slider-track-border": `1px solid ${outv}`,
      "--lp-slider-thumb-size": "20px",
      "--lp-slider-thumb-radius": "999px",
      "--lp-slider-thumb-bg": tokenOf(
        V,
        "sec2",
        tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
      ),
      "--lp-slider-thumb-border": `2px solid ${tokenOf(
        V,
        "bg",
        "var(--ktheme-bg, #0a1112)"
      )}`,
    };
  },
});

export function sliderTrackStyle(styleName, V = {}, options = {}) {
  const key = Object.prototype.hasOwnProperty.call(
    SLIDER_TRACK_STYLE_BUILDERS,
    styleName
  )
    ? styleName
    : "ROUNDED";
  const minHeight = options.device === "desk" ? "24px" : "44px";
  return {
    ...SLIDER_TRACK_STYLE_BUILDERS[key](V),
    minHeight,
    cursor: "pointer",
  };
}

function makeLoginHeader(containerStyle, fadeStyle) {
  return {
    hidden: false,
    containerStyle: {
      position: "absolute",
      left: 0,
      right: 0,
      top: 0,
      pointerEvents: "none",
      ...containerStyle,
    },
    fadeStyle: fadeStyle || null,
  };
}

export const LOGIN_HEADER_STYLE_BUILDERS = Object.freeze({
  NONE: () => ({
    hidden: true,
    containerStyle: { display: "none" },
    fadeStyle: null,
  }),
  LCARS_ELBOW: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #ff9900)");
    const sec2 = tokenOf(V, "sec2", pri);
    const bg = tokenOf(V, "bg", "var(--ktheme-bg, #000000)");
    return makeLoginHeader(
      {
        height: "52px",
        background: `linear-gradient(90deg, ${pri} 0 42%, ${bg} 42% 45%, ${sec2} 45% 82%, ${bg} 82% 85%, ${pri} 85% 100%)`,
        borderBottomLeftRadius: "28px",
        borderBottom: `6px solid ${bg}`,
      },
      null
    );
  },
  EDITORIAL_RULES: (V) => {
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    return makeLoginHeader(
      {
        height: "64px",
        background: surf,
        borderTop: `3px solid ${outv}`,
        borderBottom: `1px solid ${outv}`,
        boxShadow: `inset 0 -4px 0 ${tokenOf(
          V,
          "bg",
          "var(--ktheme-bg, #0a1112)"
        )}, inset 0 -5px 0 ${outv}`,
      },
      null
    );
  },
  TERMINAL_BANNER: (V) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const bg = tokenOf(V, "bg", "var(--ktheme-bg, #0a1112)");
    return makeLoginHeader(
      {
        height: "84px",
        background: `repeating-linear-gradient(0deg, ${surf} 0 3px, ${surf2} 3px 6px)`,
        borderBottom: `2px solid ${pri}`,
      },
      {
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        height: "110px",
        pointerEvents: "none",
        background: `linear-gradient(180deg, transparent 0%, ${bg} 92%)`,
      }
    );
  },
  ORBITAL_BEACON: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const bg = tokenOf(V, "bg", "var(--ktheme-bg, #0a1112)");
    return makeLoginHeader(
      {
        height: "96px",
        background: `radial-gradient(ellipse at 50% 0%, ${pri} 0%, ${surf} 48%, ${bg} 100%)`,
        opacity: 0.45,
      },
      {
        position: "absolute",
        left: "24%",
        right: "24%",
        top: "10px",
        height: "4px",
        borderRadius: "999px",
        pointerEvents: "none",
        background: pri,
      }
    );
  },
  PIP_BOY_CONSOLE: (V) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        height: "72px",
        background: `repeating-linear-gradient(0deg, ${surf} 0 2px, ${surf2} 2px 4px)`,
        borderBottom: `2px solid ${pri}`,
        boxShadow: `inset 0 0 0 2px ${outv}`,
      },
      null
    );
  },
  STARGATE_CHEVRONS: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        height: "68px",
        background: `linear-gradient(90deg, ${surf2} 0%, ${pri} 50%, ${surf2} 100%)`,
        opacity: 0.35,
        clipPath: "polygon(0 0, 100% 0, 96% 100%, 4% 100%)",
        borderBottom: `2px solid ${outv}`,
      },
      null
    );
  },
  LIQUID_GLASS_PILL: (V) => {
    const surfLow = tokenOf(
      V,
      "surfaceContainerLow",
      tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)")
    );
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        left: "16px",
        right: "16px",
        top: "12px",
        height: "52px",
        borderRadius: "999px",
        backgroundColor: surfLow,
        border: `1px solid ${outv}`,
        boxShadow:
          "0 6px 20px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.32)",
        backdropFilter: "blur(16px) saturate(160%)",
        WebkitBackdropFilter: "blur(16px) saturate(160%)",
      },
      null
    );
  },
  M3_EXPRESSIVE_PILL: (V) => {
    const priC = tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)");
    return makeLoginHeader(
      {
        left: "16px",
        right: "16px",
        top: "12px",
        height: "56px",
        borderRadius: "28px",
        background: priC,
        opacity: 0.55,
      },
      null
    );
  },
  WINAMP_DECK: (V) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    return makeLoginHeader(
      {
        height: "44px",
        background: `repeating-linear-gradient(180deg, ${surf2} 0 2px, ${surf} 2px 4px)`,
        ...retroBevelRaised(),
        borderBottomColor: pri,
      },
      null
    );
  },
  WIN95_TITLEBAR: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #000080)");
    const priC = tokenOf(V, "priC", "var(--ktheme-priC, #1084d0)");
    return makeLoginHeader(
      {
        height: "36px",
        background: `linear-gradient(90deg, ${pri} 0%, ${priC} 100%)`,
        borderBottom: `2px solid ${RETRO_BEVEL_DARK}`,
        boxShadow: `inset 0 1px 0 ${RETRO_BEVEL_LIGHT}`,
      },
      null
    );
  },
  FRUTIGER_AERO_GLOSS: (V) => {
    const surfLow = tokenOf(
      V,
      "surfaceContainerLow",
      tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)")
    );
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        height: "88px",
        backgroundColor: surfLow,
        backgroundImage:
          "linear-gradient(180deg, rgba(255,255,255,.30) 0%, rgba(255,255,255,.08) 46%, rgba(255,255,255,0) 50%, rgba(0,0,0,.05) 100%)",
        borderBottom: `1px solid ${outv}`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.55)",
      },
      null
    );
  },
  PSP_XMB_DOT: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const bg = tokenOf(V, "bg", "var(--ktheme-bg, #0a1112)");
    return makeLoginHeader(
      {
        height: "80px",
        background: `linear-gradient(180deg, ${surf} 0%, ${bg} 100%)`,
      },
      {
        position: "absolute",
        left: "20%",
        right: "20%",
        top: "26px",
        height: "2px",
        pointerEvents: "none",
        background: `linear-gradient(90deg, transparent 0%, ${pri} 50%, transparent 100%)`,
      }
    );
  },
  MAC_AQUA_TITLEBAR: (V) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #e8edf2)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #d4dde6)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #99a8b8)");
    return makeLoginHeader(
      {
        height: "48px",
        backgroundImage: `repeating-linear-gradient(180deg, ${surf} 0 2px, ${surf2} 2px 4px)`,
        borderBottom: `1px solid ${outv}`,
        boxShadow: "inset 0 1px 0 rgba(255,255,255,.65)",
      },
      null
    );
  },
  SWISS_GRID_RULE: (V) => {
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    return makeLoginHeader(
      {
        height: "48px",
        background: "transparent",
        borderBottom: `1px solid ${outv}`,
      },
      {
        position: "absolute",
        left: 0,
        width: "34%",
        top: 0,
        height: "4px",
        pointerEvents: "none",
        background: pri,
      }
    );
  },
  BRUTALIST_BLOCK: (V) => {
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    return makeLoginHeader(
      {
        height: "48px",
        background: surf2,
        border: `1px solid ${outv}`,
        boxSizing: "border-box",
        borderRadius: "0px",
      },
      null
    );
  },
  SKEUOMORPH_BEZEL: (V, LK, options = {}) => {
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    const highContrast = Boolean(options?.highContrast || V?.highContrast);
    const disabled = Boolean(options?.disabled);
    const tactileBevel = resolveTactileBevelStyle({
      polarity: "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    const elevationShadow = highContrast ? null : "0 2px 6px rgba(0,0,0,.28)";
    return makeLoginHeader(
      {
        height: "64px",
        backgroundColor: surf2,
        backgroundImage: tactileBevel.backgroundImage,
        borderBottom: `${tactileBevel.rimWidth}px solid ${outv}`,
        boxShadow:
          [elevationShadow, tactileBevel.insetShadow]
            .filter(Boolean)
            .join(", ") || "none",
      },
      null
    );
  },
  CYBERPUNK_HUD: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    return makeLoginHeader(
      {
        height: "64px",
        background: `linear-gradient(135deg, ${surf2} 0 70%, ${pri} 70% 100%)`,
        opacity: 0.32,
        borderBottom: `2px solid ${pri}`,
        clipPath:
          "polygon(0 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%)",
      },
      null
    );
  },
  DOCK_PILL: (V) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        left: "20px",
        right: "20px",
        top: "10px",
        height: "44px",
        borderRadius: "22px",
        background: surf,
        border: `1px solid ${outv}`,
        boxShadow: "0 4px 14px rgba(0,0,0,.18)",
      },
      null
    );
  },
  COMPACT_STRIP: (V) => {
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        height: "24px",
        background: surf2,
        borderBottom: `1px solid ${outv}`,
      },
      null
    );
  },
  ART_DECO_RULE: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #d4af37)");
    const outv = tokenOf(V, "outv", "var(--ktheme-outv, #365047)");
    return makeLoginHeader(
      {
        height: "54px",
        background: "transparent",
        borderTop: `2px solid ${pri}`,
        borderBottom: `1px solid ${outv}`,
      },
      {
        position: "absolute",
        left: "28%",
        right: "28%",
        top: "8px",
        height: "2px",
        pointerEvents: "none",
        background: pri,
      }
    );
  },
  METRO_PIVOT: (V) => {
    const pri = tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)");
    return makeLoginHeader(
      {
        height: "10px",
        background: pri,
        borderRadius: "0px",
      },
      null
    );
  },
});

export function loginHeaderStyle(styleName, V = {}, LK = {}, options = {}) {
  const key = Object.prototype.hasOwnProperty.call(
    LOGIN_HEADER_STYLE_BUILDERS,
    styleName
  )
    ? styleName
    : "NONE";
  return {
    styleName: key,
    ...LOGIN_HEADER_STYLE_BUILDERS[key](V, LK, options),
  };
}

export const PREVIEW_CARD_CHROME_BUILDERS = Object.freeze({
  STANDARD: (V, active) => ({
    borderRadius: tokenOf(V, "rp", "var(--ktheme-rp, 12px)"),
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
  }),
  LIQUID_GLASS: (V, active) => ({
    borderRadius: "18px",
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    backgroundColor: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(
          V,
          "surfaceContainerLow",
          tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)")
        ),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow:
      "0 6px 18px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.32)",
    backdropFilter: "blur(14px) saturate(150%)",
    WebkitBackdropFilter: "blur(14px) saturate(150%)",
  }),
  BEVEL_3D: (V, active) => ({
    ...(active ? retroBevelInset() : retroBevelRaised()),
    borderRadius: "0px",
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
  }),
  FRUTIGER_AERO_GLOSS: (V, active) => ({
    borderRadius: "16px",
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    backgroundColor: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    backgroundImage:
      "linear-gradient(180deg, rgba(255,255,255,.24) 0%, rgba(255,255,255,.06) 46%, rgba(255,255,255,0) 50%, rgba(0,0,0,.04) 100%)",
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow:
      "0 4px 12px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.52)",
  }),
  SWISS_HAIRLINE: (V, active) => ({
    borderRadius: "0px",
    borderTop: `2px solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    borderRight: "none",
    borderBottom: `1px solid ${tokenOf(
      V,
      "outv",
      "var(--ktheme-outv, #365047)"
    )}`,
    borderLeft: "none",
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
  }),
  ART_DECO_STEPPED: (V, active) => ({
    borderRadius: "0px",
    border: `${active ? "2px" : "1px"} solid ${tokenOf(
      V,
      "pri",
      "var(--ktheme-pri, #d4af37)"
    )}`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow: `inset 0 0 0 3px ${tokenOf(
      V,
      "bg",
      "var(--ktheme-bg, #0a1112)"
    )}, inset 0 0 0 4px ${tokenOf(V, "outv", "var(--ktheme-outv, #365047)")}`,
  }),
  BRUTALIST_FRAME: (V, active) => ({
    borderRadius: "0px",
    border: `1px solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)")
    }`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow: "none",
  }),
  SKEUOMORPH_TACTILE: (V, active, options = {}) => {
    const highContrast = Boolean(options?.highContrast || V?.highContrast);
    const disabled = Boolean(options?.disabled);
    const tactileBevel = resolveTactileBevelStyle({
      polarity: active ? "sunken" : "raised",
      dark: isDarkSurfaceTokens(V),
      highContrast,
      disabled,
    });
    const borderWidth = Math.max(active ? 2 : 1, tactileBevel.rimWidth);
    const elevationShadow = highContrast ? null : "0 2px 6px rgba(0,0,0,.30)";
    return {
      borderRadius: "12px",
      border: `${borderWidth}px solid ${
        active
          ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
          : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
      }`,
      backgroundColor: active
        ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
        : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
      backgroundImage: tactileBevel.backgroundImage,
      color: active
        ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
        : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
      boxShadow:
        [elevationShadow, tactileBevel.insetShadow]
          .filter(Boolean)
          .join(", ") || "none",
      ...(disabled ? { cursor: "not-allowed", opacity: 0.6 } : null),
    };
  },
  CYBERPUNK_CHAMFER: (V, active) => ({
    borderRadius: "0px",
    border: `${active ? "2px" : "1px"} solid ${tokenOf(
      V,
      "pri",
      "var(--ktheme-pri, #6cff9a)"
    )}`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    clipPath:
      "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
  }),
  STARGATE_COMMAND: (V, active) => ({
    borderRadius: "2px",
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    borderLeftWidth: "4px",
    borderLeftColor: tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)"),
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    clipPath: "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)",
  }),
  LCARS_CAP: (V, active) => ({
    borderRadius: "0 20px 20px 0",
    border: "none",
    borderLeft: `10px solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #ff9900)")
        : tokenOf(V, "sec2", tokenOf(V, "pri", "var(--ktheme-pri, #ff9900)"))
    }`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
  }),
  MAC_AQUA_PINSTRIPE: (V, active) => {
    const surf = tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)");
    const surf2 = tokenOf(V, "surf2", "var(--ktheme-surf2, #1b2a2d)");
    return {
      borderRadius: "10px",
      border: `${active ? "2px" : "1px"} solid ${
        active
          ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
          : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
      }`,
      backgroundColor: active
        ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
        : surf,
      backgroundImage: active
        ? undefined
        : `repeating-linear-gradient(180deg, ${surf} 0 2px, ${surf2} 2px 4px)`,
      color: active
        ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
        : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
      boxShadow: "inset 0 1px 0 rgba(255,255,255,.45)",
    };
  },
  CRT_TERMINAL: (V, active) => ({
    borderRadius: "2px",
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow: "inset 0 2px 6px rgba(0,0,0,.40)",
  }),
  METRO_FLAT: (V, active) => ({
    borderRadius: "0px",
    border: "none",
    borderLeft: `4px solid ${tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")}`,
    background: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    boxShadow: "none",
  }),
  PSP_XMB_FROSTED: (V, active) => ({
    borderRadius: "14px",
    border: `${active ? "2px" : "1px"} solid ${
      active
        ? tokenOf(V, "pri", "var(--ktheme-pri, #6cff9a)")
        : tokenOf(V, "outv", "var(--ktheme-outv, #365047)")
    }`,
    backgroundColor: active
      ? tokenOf(V, "priC", "var(--ktheme-priC, #1b2a2d)")
      : tokenOf(V, "surf", "var(--ktheme-surf, #101a1c)"),
    backgroundImage:
      "linear-gradient(135deg, rgba(255,255,255,.12) 0%, rgba(255,255,255,0) 55%, rgba(255,255,255,.08) 100%)",
    color: active
      ? tokenOf(V, "onpriC", "var(--ktheme-onpriC, #d7ffe4)")
      : tokenOf(V, "ink", "var(--ktheme-ink, #d7f5e6)"),
    backdropFilter: "blur(10px)",
    WebkitBackdropFilter: "blur(10px)",
  }),
});

export function previewCardChromeStyle(
  chromeName,
  V = {},
  active = false,
  options = {}
) {
  const key = Object.prototype.hasOwnProperty.call(
    PREVIEW_CARD_CHROME_BUILDERS,
    chromeName
  )
    ? chromeName
    : "STANDARD";
  return PREVIEW_CARD_CHROME_BUILDERS[key](V, active, options);
}

// Attach to globalThis for browser script tag / x-dc inclusion
if (typeof globalThis !== "undefined") {
  const api = {
    CHROME_PROFILES,
    resolveChromeProfile,
    STARGATE_CHAMFER_CLIPS,
    isStargateChrome,
    stargateChamferStyle,
    stargateSwitchStyle,
    stargateDialogStyle,
    stargateToastStyle,
    stargateTaskbarControlStyle,
    stargateDesktopControlStyle,
    stargateMenuTriggerStyle,
    stargatePopoverStyle,
    sideBorder,
    fullBorder,
    noBorder,
    CHAMFER_MODES,
    chamferClipPath,
    HIGH_CONTRAST_STROKE_FLOOR_PX,
    resolveHighContrastHairlineWidth,
    shouldSuppressTonalSurfaceBorder,
    resolveBrutalistBorderPolicy,
    resolveThemedBorderSpec,
    RETRO_BEVEL_LIGHT,
    RETRO_BEVEL_DARK,
    retroBevelRaised,
    retroBevelInset,
    cardLooks,
    cardAccentStyle,
    panelLook,
    actionButtonStyle,
    segLooks,
    segOnLooks,
    bottomTabBarStyle,
    bottomTabItemStyle,
    TACTILE_BEVEL_TOKENS,
    resolveTactileBevelStyle,
    floaterWindowChromeStyle,
    menuDropdownChromeStyle,
    navActive,
    SLIDER_TRACK_STYLE_BUILDERS,
    sliderTrackStyle,
    LOGIN_HEADER_STYLE_BUILDERS,
    loginHeaderStyle,
    PREVIEW_CARD_CHROME_BUILDERS,
    previewCardChromeStyle,
  };
  globalThis.LinkpointLook = api;
  if (typeof window !== "undefined") {
    window.LinkpointLook = api;
  }
}
