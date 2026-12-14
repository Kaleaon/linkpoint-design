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

export function cardLooks(V, pad) {
  const surfC = V.surfaceContainer || V.surf;
  const surfLow = V.surfaceContainerLow || V.surf;
  return {
    box: {
      ...fullBorder("1px", V.outv),
      borderRadius: V.rs || V.rp,
      background: surfC,
      padding: pad,
    },
    flat: {
      ...sideBorder("Left", "4px", V.pri || "transparent"),
      borderRadius: "0px",
      background: surfLow,
      padding: pad,
    },
    soft: {
      ...fullBorder("1px", V.outv || "rgba(255,255,255,0.18)"),
      borderRadius: V.rp,
      background: surfLow,
      padding: pad,
      boxShadow:
        "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
      backdropFilter: "blur(12px)",
      WebkitBackdropFilter: "blur(12px)",
    },
    rule: {
      ...sideBorder("Top", "1px", V.outv),
      borderRadius: "0px",
      background: "transparent",
      padding: pad + " 2px",
    },
    quiet: {
      ...sideBorder("Bottom", "1px", V.outv),
      borderRadius: "0px",
      background: "transparent",
      padding: "4px 0 " + pad,
    },
    cap: {
      ...sideBorder("Left", "10px", V.sec2 || V.pri),
      borderRadius: "0 " + (V.rp || "22px") + " " + (V.rp || "22px") + " 0",
      background: surfC,
      padding: pad,
    },
    tonal: {
      border: "none",
      borderRadius: V.rp || "16px",
      background: V.surf2 || V.surf,
      padding: pad,
      boxShadow: "0 2px 8px rgba(0,0,0,.18)",
    },
    chamfer: {
      ...fullBorder("1px", V.pri || V.outv),
      borderRadius: "0px",
      background: surfC,
      padding: pad,
      clipPath:
        "polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))",
    },
  };
}

export function cardAccentStyle(cardKind, V, accent) {
  if (!accent) return null;
  if (cardKind === "box" || cardKind === "chamfer")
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
  return {
    boxShadow: "inset 4px 0 0 " + accent + ", 0 4px 16px rgba(0,0,0,.25)",
  };
}

export function panelLook(V, LK, pad, accent, layoutId) {
  const cardKind = LK?.card || "box";
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const isRetroOs = resolvedLayoutId === "retro_os";
  const looks = cardLooks(V, pad);
  const base = looks[cardKind] || looks.box;
  const acc = cardAccentStyle(cardKind, V, accent);
  if (isRetroOs) {
    return {
      ...base,
      ...acc,
      ...retroBevelRaised(),
      borderRadius: "0px",
    };
  }
  return { ...base, ...acc };
}

export function actionButtonStyle(V, font, a, cardKind, layoutId) {
  const resolvedLayoutId = layoutId || V?.layoutId;
  const isRetroOs = resolvedLayoutId === "retro_os" || cardKind === "retro_os";
  const isPill = V.rs === "999px";
  const isFlat = cardKind === "flat" && !isRetroOs;
  const isSharp = V.rs === "0px";
  const borderStyle = isRetroOs
    ? retroBevelRaised()
    : isFlat
      ? { borderWidth: 0, borderStyle: "none", borderColor: "transparent" }
      : { borderWidth: "1px", borderStyle: "solid", borderColor: V.outv };
  const base = {
    flex: 1,
    height: "44px",
    minHeight: "44px",
    ...borderStyle,
    borderRadius: isRetroOs ? "0px" : V.rs,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    font: "700 var(--ktheme-font-size-micro, 10px)/1 " + font,
    fontSize: "var(--ktheme-font-size-micro, 10px)",
    fontWeight: "700",
    lineHeight: "1",
    fontFamily: font,
    letterSpacing: isPill ? ".18em" : isSharp ? ".08em" : ".14em",
    textTransform: isPill || isSharp ? "uppercase" : "none",
    color: V.ink,
    cursor: "pointer",
  };
  if (a.primary)
    return {
      ...base,
      background: V.pri,
      color: V.onpri,
      ...(isRetroOs || isFlat ? null : { borderColor: V.pri }),
    };
  if (a.dim)
    return {
      ...base,
      background: isRetroOs ? V.surf : V.surfaceContainerHigh || V.surf2,
      color: V.err,
      ...(isRetroOs || isFlat ? null : { borderColor: V.err }),
    };
  return {
    ...base,
    background: isRetroOs ? V.surf : V.surfaceContainerHigh || V.surf2,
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
    pivot: { color: V.pri, fontWeight: 400 },
    text: { color: V.pri, boxShadow: "inset 0 -2px 0 " + V.pri },
  };
}

// Cache is reached from Settings and has no nav entry of its own, so it keeps the
// Settings/MORE item lit rather than leaving the whole nav unhighlighted.
export const navActive = (screen, id) =>
  screen === id || (id === "Settings" && screen === "Cache");
