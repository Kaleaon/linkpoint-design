/**
 * LinkpointCanvasLogo — the canonical Linkpoint logo.
 *
 * Adopted 2026-11-25 at Joe's direction from his hand-built canvas component
 * (twin counter-rotating pyramids opening/closing on a 6 s cycle, glowing
 * pulsing core, orbiting motes, orbital rings, LINKPOINT / SECONDLIFE
 * COMMUNICATOR lockup). It supersedes the SVG LinkpointLogo.jsx as the
 * canonical mark; the geometry + colour-role spec for other platforms
 * (Kotlin/Compose) lives in docs/linkpoint-logo-spec.md.
 *
 * Theme-driven: every colour comes from the selected Ktheme via the design
 * system's ThemeContext (the same tokens the menu selects). Role mapping
 * (React V tokens): pri<-pri, priC<-priC, sec<-sec, sec2<-sec2,
 * outv<-outv, surf<-surf, ink<-ink, ink2<-ink2, bg<-bg. Switching the theme
 * in the menu recolours the logo on the next frame — no remount, no restart
 * of the animation cycle. A `theme` prop overrides the context (used by
 * @ktheme/react consumers and tests).
 *
 * Variants: "full" (mark + lockup, 512x580), "mark" (mark only, 512x512 —
 * icons, avatars, splash). `staticFrame` renders the aligned, closed
 * octahedron state once with no loop (icon/splash export, reduced motion).
 * Back-compat with the old SVG API: `animated={false}` == staticFrame,
 * `showTitle={false}` == variant "mark".
 *
 * Performance/accessibility: the rAF loop pauses when the tab is hidden or
 * the canvas is off-screen (visibilitychange + IntersectionObserver);
 * prefers-reduced-motion renders the static frame; DPR-aware backing store.
 *
 * Enhancement pass (2026-11-28): ambient aura + ground shadow that breathe
 * with the open/close cycle, 3-stop face gradients with a specular sweep and
 * edge bloom, gradient base caps with an inset diamond, rotating core halo
 * rings, mote trails + twinkle, ring node dots, glowing lockup with an
 * accent bar that widens as the crystal opens, an optional loading-progress
 * arc (splash/loading screens), and pointer parallax (differential depth
 * across the z-layers). All enhancements read only the same nine colour
 * roles and the same 6 s cycle math — the spec contract is unchanged.
 */

import React, { useEffect, useMemo, useRef } from "react";
// The design mockup's ThemeContext is untyped JS; in typed consumers the
// same context shape is provided by @ktheme/react. Only the import is loose.
// @ts-expect-error ThemeContext is untyped JS in the mockup app
import { ThemeTokensContext } from "../context/ThemeContext.jsx";

// === LOGO CORE START ===
// Pure, framework-free drawing core. Everything between the LOGO CORE
// markers is plain TypeScript with no React/DOM-library dependencies, so
// it can be lifted verbatim into tests and ported 1:1 to Compose Canvas.

export interface LogoColours {
  /** Primary accent — title text, top-pyramid hot gradient stop, core glow. */
  pri: string;
  /** Primary container — deep gradient stop paired with pri. */
  priC: string;
  /** Secondary (deep companion) — bottom gradient stops, top base-cap rim. */
  sec: string;
  /** Secondary bright — orbit ellipse, mote colour, gradient companion. */
  sec2: string;
  /** Outline variant — orbital rings and axis lines. */
  outv: string;
  /** Surface — pyramid base-cap fill (the visible inner floor). */
  surf: string;
  /** Ink — face strokes and the core diamond. */
  ink: string;
  /** Ink 2 — subtitle text. */
  ink2: string;
  /** Background — optional plate fill behind the mark. */
  bg: string;
}

export type LogoVariant = "full" | "mark";

export interface LogoFrameOptions {
  variant: LogoVariant;
  /** Fill the canvas with colours.bg before drawing (icon export). */
  plate: boolean;
  /** Aura/bloom strength multiplier, 0..1.5 (default 1). 0 = flat, spec-only. */
  glow?: number;
  /** Loading progress 0..1: draws a progress arc around the mark. Omit for none. */
  progress?: number;
  /** Pointer parallax in -1..1; layers shift by depth. Omit/0 = centred. */
  parallax?: { x: number; y: number };
  /**
   * Decorative frame around the mark. "lcars" = Sweep-console framing
   * (left rail of role-coloured segments, elbowed top/bottom bars, panel
   * label) for the LCARS themes. Omit/"none" = frameless (all other themes).
   */
  frame?: "none" | "lcars";
}

export const LOGO_FULL_HEIGHT = 580;
export const LOGO_MARK_HEIGHT = 512;
export const LOGO_WIDTH = 512;
export const LOGO_CYCLE_MS = 6000;

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): Rgb {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : { r: 0, g: 0, b: 0 };
}

export function rgbToHex(r: number, g: number, b: number): string {
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function lerpColor(c1: Rgb, c2: Rgb, t: number): string {
  return rgbToHex(
    Math.round(c1.r + (c2.r - c1.r) * t),
    Math.round(c1.g + (c2.g - c1.g) * t),
    Math.round(c1.b + (c2.b - c1.b) * t)
  );
}

/** WCAG contrast ratio between two hex colours (theme-adaptation checks). */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string): number => {
    const { r, g, b } = hexToRgb(hex);
    const f = (v: number): number => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** Mix a colour toward white (t=1) or black (negative t) for highlight/shade stops. */
export function shadeColor(c: Rgb, t: number): string {
  const target = t >= 0 ? 255 : 0;
  const k = Math.abs(t);
  return rgbToHex(
    Math.round(c.r + (target - c.r) * k),
    Math.round(c.g + (target - c.g) * k),
    Math.round(c.b + (target - c.b) * k)
  );
}

type Pt = readonly [number, number];

interface Mote {
  angleOffset: number;
  radiusX: number;
  radiusY: number;
  speed: number;
  size: number;
  usePri: boolean;
}

const MOTES: readonly Mote[] = Array.from({ length: 12 }, (_, i) => ({
  angleOffset: (i / 12) * Math.PI * 2,
  radiusX: i % 2 === 0 ? 190 : 210,
  radiusY: i % 2 === 0 ? 76 : 84,
  speed: i % 2 === 0 ? 1 : 1.2,
  size: i % 3 === 0 ? 3 : 2,
  usePri: i % 3 === 0,
}));

const easeInOut = (p: number): number => 0.5 - Math.cos(p * Math.PI) / 2;

/**
 * Draw one frame. `timeMs` is milliseconds since the cycle epoch; the
 * static frame is timeMs = 0 (rotation 0, gap 0, core at rest — the two
 * pyramids closed into the aligned octahedron).
 */
export function drawLinkpointLogoFrame(
  ctx: CanvasRenderingContext2D,
  V: LogoColours,
  timeMs: number,
  opts: LogoFrameOptions
): void {
  const renderWidth = LOGO_WIDTH;
  const renderHeight =
    opts.variant === "full" ? LOGO_FULL_HEIGHT : LOGO_MARK_HEIGHT;

  if (opts.plate) {
    ctx.fillStyle = V.bg;
    ctx.fillRect(0, 0, renderWidth, renderHeight);
  } else {
    ctx.clearRect(0, 0, renderWidth, renderHeight);
  }

  const glow = Math.max(0, Math.min(1.5, opts.glow ?? 1));
  const par = opts.parallax ?? { x: 0, y: 0 };
  const parFar = { x: par.x * 5, y: par.y * 3 };
  const parMid = { x: par.x * 10, y: par.y * 6 };
  const parNear = { x: par.x * 16, y: par.y * 9 };

  const rgbV: Record<keyof LogoColours, Rgb> = {
    pri: hexToRgb(V.pri),
    priC: hexToRgb(V.priC),
    sec: hexToRgb(V.sec),
    sec2: hexToRgb(V.sec2),
    outv: hexToRgb(V.outv),
    surf: hexToRgb(V.surf),
    ink: hexToRgb(V.ink),
    ink2: hexToRgb(V.ink2),
    bg: hexToRgb(V.bg),
  };

  const drawPolygon = (
    points: readonly Pt[],
    fill: string | null,
    stroke: string | null,
    strokeWidth = 1.5,
    opacity = 1
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++)
      ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = strokeWidth;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const drawPolyline = (
    points: readonly Pt[],
    stroke: string,
    strokeWidth = 1.5,
    opacity = 1,
    dashed: readonly number[] = []
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++)
      ctx.lineTo(points[i][0], points[i][1]);
    ctx.setLineDash(dashed as number[]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.lineJoin = "round";
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  };

  const drawEllipseHalf = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    stroke: string,
    strokeWidth: number,
    opacity: number,
    isTop: boolean,
    dashed: readonly number[] = []
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(
      cx,
      cy,
      rx,
      ry,
      0,
      isTop ? Math.PI : 0,
      isTop ? Math.PI * 2 : Math.PI
    );
    ctx.setLineDash(dashed as number[]);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = strokeWidth;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  };

  const getBaseVertices = (cyOffset: number, angle: number): Pt[] =>
    [0, 1, 2, 3].map((i) => {
      const ang = angle + (i * Math.PI) / 2;
      return [
        256 + 150 * Math.cos(ang),
        256 + cyOffset + 66 * Math.sin(ang), // project Z onto Y: isometric look
      ] as Pt;
    });

  const getGradientColors = (ang: number, isTop: boolean): [string, string] => {
    // Robust angle normalisation (JS % can return negatives).
    const shifted =
      (((ang - Math.PI / 4) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const segment = Math.floor(shifted / (Math.PI / 2)) % 4;
    const t = (shifted % (Math.PI / 2)) / (Math.PI / 2);
    const palette: ReadonlyArray<
      readonly [keyof LogoColours, keyof LogoColours]
    > = isTop
      ? [
          ["sec2", "sec"],
          ["pri", "priC"],
          ["priC", "surf"],
          ["sec", "surf"],
        ]
      : [
          ["sec", "surf"],
          ["pri", "sec2"],
          ["sec2", "priC"],
          ["surf", "sec"],
        ];
    const c1 = palette[segment];
    const c2 = palette[(segment + 1) % 4];
    return [
      lerpColor(rgbV[c1[0]], rgbV[c2[0]], t),
      lerpColor(rgbV[c1[1]], rgbV[c2[1]], t),
    ];
  };

  const drawPyramid = (isTop: boolean, gap: number, rotation: number): void => {
    const cyOffset = isTop ? -gap : gap;
    const apex: Pt = [256, 256 + cyOffset + (isTop ? -165 : 165)];
    const baseVerts = getBaseVertices(cyOffset, rotation);

    ctx.save();

    // Base cap — the inner floor visible while the halves are separated.
    // Gradient floor (lit centre -> surf edge) + an inset diamond that
    // rotates with the base, so the open crystal reads as machined, not flat.
    const capCx = 256;
    const capCy = 256 + cyOffset;
    const capGrad = ctx.createRadialGradient(
      capCx,
      capCy,
      4,
      capCx,
      capCy,
      150
    );
    capGrad.addColorStop(0, shadeColor(rgbV.surf, 0.22));
    capGrad.addColorStop(0.55, V.surf);
    capGrad.addColorStop(1, shadeColor(rgbV.surf, -0.25));
    ctx.beginPath();
    ctx.moveTo(baseVerts[0][0], baseVerts[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(baseVerts[i][0], baseVerts[i][1]);
    ctx.closePath();
    ctx.fillStyle = capGrad;
    ctx.fill();
    ctx.strokeStyle = isTop ? V.pri : V.sec;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1.0;
    const inset: Pt[] = baseVerts.map(
      (v) =>
        [capCx + (v[0] - capCx) * 0.55, capCy + (v[1] - capCy) * 0.55] as Pt
    );
    ctx.beginPath();
    ctx.moveTo(inset[0][0], inset[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(inset[i][0], inset[i][1]);
    ctx.closePath();
    ctx.strokeStyle = V.sec2;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.35;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Faces, back-face culled via the 2D cross product.
    for (let i = 0; i < 4; i++) {
      const v1 = baseVerts[i];
      const v2 = baseVerts[(i + 1) % 4];
      const cross = isTop
        ? (v1[0] - apex[0]) * (v2[1] - apex[1]) -
          (v1[1] - apex[1]) * (v2[0] - apex[0])
        : (v2[0] - apex[0]) * (v1[1] - apex[1]) -
          (v2[1] - apex[1]) * (v1[0] - apex[0]);
      if (cross > 0) {
        const faceAngle = rotation + (i * Math.PI) / 2 + Math.PI / 4;
        const [colorA, colorB] = getGradientColors(faceAngle, isTop);
        const midX = (v1[0] + v2[0]) / 2;
        const midY = (v1[1] + v2[1]) / 2;
        // 3-stop gradient: lit apex -> face colour -> deep base edge.
        const grad = ctx.createLinearGradient(apex[0], apex[1], midX, midY);
        grad.addColorStop(0, shadeColor(hexToRgb(colorA), 0.38));
        grad.addColorStop(0.45, colorA);
        grad.addColorStop(1, colorB);
        ctx.beginPath();
        ctx.moveTo(apex[0], apex[1]);
        if (isTop) {
          ctx.lineTo(v1[0], v1[1]);
          ctx.lineTo(v2[0], v2[1]);
        } else {
          ctx.lineTo(v2[0], v2[1]);
          ctx.lineTo(v1[0], v1[1]); // reversed: matches the bottom culling
        }
        ctx.closePath();
        ctx.fillStyle = grad;
        ctx.fill();
        // Specular sweep: a soft white sheen near the apex on faces turned
        // toward the light (deterministic from the face angle, no randomness).
        const light = Math.max(0, Math.cos(faceAngle - Math.PI / 4));
        if (light > 0.25 && glow > 0) {
          ctx.save();
          ctx.clip();
          const sheen = ctx.createLinearGradient(apex[0], apex[1], midX, midY);
          sheen.addColorStop(0, `rgba(255, 255, 255, ${0.22 * light * glow})`);
          sheen.addColorStop(0.5, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = sheen;
          ctx.fillRect(
            Math.min(apex[0], v1[0], v2[0]) - 2,
            Math.min(apex[1], v1[1], v2[1]) - 2,
            Math.abs(v2[0] - v1[0]) + Math.abs(apex[0] - midX) + 4,
            Math.abs(v2[1] - v1[1]) + Math.abs(apex[1] - midY) + 4
          );
          ctx.restore();
        }
        // Edge bloom under the ink stroke, so lit edges feel emissive.
        if (glow > 0) {
          ctx.strokeStyle = rgba(isTop ? V.pri : V.sec2, 0.22 * glow);
          ctx.lineWidth = 4;
          ctx.lineJoin = "round";
          ctx.stroke();
        }
        // Separation halo: a bg-coloured under-stroke guarantees the edge
        // reads on EVERY theme — including ones whose face gradients pass
        // through a stop close to the ink colour (pale sec2 on dark themes,
        // dark pri on light themes), where a bare ink stroke would vanish.
        ctx.strokeStyle = rgba(V.bg, 0.5);
        ctx.lineWidth = 3;
        ctx.lineJoin = "round";
        ctx.stroke();
        ctx.strokeStyle = V.ink;
        ctx.lineWidth = 1.5;
        ctx.lineJoin = "round";
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  // ---- Animation cycle (6000 ms) -------------------------------------------
  // Rotation is the trapezoidal integral of a velocity profile, so each
  // cycle totals exactly PI and the square bases align perfectly at rest.
  const time = timeMs;
  const t = (time % LOGO_CYCLE_MS) / LOGO_CYCLE_MS;
  const cycle = Math.floor(time / LOGO_CYCLE_MS);

  let cycleRotation = 0;
  if (t <= 0.15) {
    cycleRotation = 0; // dead stop
  } else if (t <= 0.35) {
    const tau = t - 0.15;
    cycleRotation = 5 * Math.PI * tau * tau; // linear acceleration
  } else if (t <= 0.65) {
    const tau = t - 0.35;
    cycleRotation = 0.2 * Math.PI + 2 * Math.PI * tau; // constant max speed
  } else if (t <= 0.85) {
    const tau = t - 0.65;
    cycleRotation = 0.8 * Math.PI + 2 * Math.PI * tau - 5 * Math.PI * tau * tau;
  } else {
    cycleRotation = Math.PI; // dead stop, exactly 180 degrees rotated
  }
  const totalRotation = cycle * Math.PI + cycleRotation;
  const topRot = totalRotation;
  const botRot = -totalRotation;

  let gap = 0;
  if (t <= 0.15 || t > 0.85) {
    gap = 0;
  } else if (t <= 0.35) {
    gap = 86 * easeInOut((t - 0.15) / 0.2);
  } else if (t <= 0.65) {
    gap = 86;
  } else {
    gap = 86 * (1 - easeInOut((t - 0.65) / 0.2));
  }

  // Core pulse (scale / opacity / rotation).
  let coreScale = 1;
  let coreOpacity = 0.8;
  let coreRot = 0;
  if (t <= 0.25) {
    // rest
  } else if (t <= 0.35) {
    const eased = easeInOut((t - 0.25) / 0.1);
    coreScale = 1 - 0.4 * eased;
    coreOpacity = 0.8 + 0.2 * eased;
    coreRot = Math.PI * eased;
  } else if (t <= 0.65) {
    coreScale = 0.6;
    coreOpacity = 1.0;
    coreRot = Math.PI;
  } else if (t <= 0.75) {
    const eased = easeInOut((t - 0.65) / 0.1);
    coreScale = 0.6 + 0.4 * eased;
    coreOpacity = 1.0 - 0.2 * eased;
    coreRot = Math.PI + Math.PI * eased;
  } else {
    coreRot = Math.PI * 2;
  }

  // Enhancement factors from the cycle: how open the crystal is, and how
  // contracted (charged) the core is. Both are pure functions of t.
  const openF = gap / 86; // 0 closed .. 1 fully open
  const chargeF = 1 - (coreScale - 0.6) / 0.4; // 0 at rest .. 1 fully contracted

  // Z-Order 0: ambient aura + ground shadow. The aura swells as the core
  // charges; the shadow tightens and darkens as the halves separate.
  if (glow > 0) {
    const aura = ctx.createRadialGradient(256, 256, 10, 256, 256, 245);
    aura.addColorStop(
      0,
      rgba(V.pri, (0.1 + 0.12 * chargeF + 0.05 * openF) * glow)
    );
    aura.addColorStop(0.55, rgba(V.sec, 0.06 * glow));
    aura.addColorStop(1, rgba(V.sec, 0));
    ctx.fillStyle = aura;
    ctx.fillRect(11, 11, 490, 490);
    ctx.save();
    ctx.translate(parMid.x, parMid.y);
    ctx.beginPath();
    ctx.ellipse(
      256,
      336 + gap * 0.12,
      168 - gap * 0.18,
      26 - gap * 0.05,
      0,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = `rgba(0, 0, 0, ${0.28 + 0.14 * openF})`;
    ctx.fill();
    ctx.restore();
  }

  // LCARS Sweep-console frame (z 0.5: above the aura/background glow,
  // below the mark — the frame bars are furniture, the glow stays behind
  // them). Per the Sweep contract (layouts.v1.json frame + labelling):
  // every filled segment carries a visible label naming a real screen;
  // only pure frame (elbows, bar fields) goes unlabelled. Segments are
  // flat, opaque palette colours with square corners; rounding lives on
  // bar end caps only. Labels use the condensed LCARS face (Antonio).
  // The logo lockup carries NO screen code — codes name screens, and a
  // brand mark must not collide with one (4010 is LOGIN).
  if (opts.frame === "lcars") {
    const LF = '"Antonio", "Inter", sans-serif';
    const rr = (
      x: number,
      y: number,
      w: number,
      h: number,
      r: number | number[],
      fill: string
    ): void => {
      ctx.save();
      ctx.beginPath();
      if (typeof ctx.roundRect === "function")
        ctx.roundRect(x, y, w, h, r as number);
      else ctx.rect(x, y, w, h);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    };
    const labelH = (text: string, x: number, y: number, size = 9): void => {
      ctx.save();
      ctx.fillStyle = V.bg;
      ctx.textAlign = "left";
      ctx.font = `700 ${size}px ${LF}`;
      ctx.fillText(text, x, y);
      ctx.restore();
    };
    const labelC = (text: string, cx: number, y: number, size = 9): void => {
      ctx.save();
      ctx.fillStyle = V.bg;
      ctx.textAlign = "center";
      ctx.font = `700 ${size}px ${LF}`;
      ctx.fillText(text, cx, y);
      ctx.restore();
    };
    const labelV = (text: string, cx: number, cy: number, size = 9): void => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-Math.PI / 2);
      ctx.fillStyle = V.bg;
      ctx.textAlign = "center";
      ctx.font = `700 ${size}px ${LF}`;
      ctx.fillText(text, 0, 3);
      ctx.restore();
    };
    // Rail: seven flat segments, each labelled with a real screen name.
    const segCols = [V.pri, V.sec2, V.sec, V.priC, V.sec2, V.pri, V.sec];
    const segH = [54, 30, 84, 44, 70, 36, 69];
    const segNames = [
      "3D VIEW",
      "MAP",
      "INVENTORY",
      "RADAR",
      "FRIENDS",
      "CHAT",
      "SETTINGS",
    ];
    let sy = 43;
    for (let i = 0; i < segH.length; i++) {
      rr(10, sy, 30, segH[i], 0, segCols[i]);
      labelV(segNames[i], 25, sy + segH[i] / 2);
      sy += segH[i] + 4;
    }
    // Elbows — the LCARS standard, NOT a circular arc: the elbow is the
    // band between a quarter ELLIPSE (outer radii = inner+rail across,
    // inner+bar down) and a quarter CIRCLE (the inner radius), the two
    // sharing one centre (Sweep frame rule: "inner + rail horizontally;
    // inner + bar vertically"). The band is therefore rail-thick
    // horizontally and bar-thick vertically. Logo scale: inner 14,
    // rail 30, bar 15 -> outer radii (44, 29), centres (54, 39) top and
    // (54, 458) bottom.
    const drawElbow = (
      cx: number,
      cy: number,
      flipY: 1 | -1,
      fill: string
    ): void => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, flipY);
      ctx.beginPath();
      ctx.ellipse(0, 0, 44, 29, 0, -Math.PI / 2, Math.PI, true);
      ctx.lineTo(-14, 0);
      ctx.arc(0, 0, 14, Math.PI, -Math.PI / 2, false);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.restore();
    };
    drawElbow(54, 39, 1, V.pri);
    drawElbow(54, 458, -1, V.sec2);
    // Top bar: pri field, rounded right end cap only; title left-aligned
    // (no code); a flat sec2 segment labelled with its screen, LOGIN.
    rr(40, 10, 462, 15, [0, 7.5, 7.5, 0], V.pri);
    rr(318, 10, 118, 15, 0, V.sec2);
    labelH("LINKPOINT", 54, 21.5, 10);
    labelC("LOGIN", 377, 21.5);
    // Bottom bar: sec2 field; flat pri segment labelled CHAT; the brand
    // readout as the bar's field text.
    rr(40, 472, 462, 15, [0, 7.5, 7.5, 0], V.sec2);
    rr(40, 472, 118, 15, 0, V.pri);
    labelC("CHAT", 99, 483);
    labelH("SECONDLIFE COMMUNICATOR", 170, 483);
    // Right-edge segments: flat, square, labelled like rail segments.
    rr(478, 118, 24, 54, 0, V.sec2);
    labelV("SEARCH", 490, 145, 8.5);
    rr(478, 330, 24, 54, 0, V.pri);
    labelV("PROFILE", 490, 357, 8.5);
  }

  // Z-Order 1: far motes (behind the crystal, y < 256), with short trails.
  for (const m of MOTES) {
    const angle = time * 0.0005 * m.speed + m.angleOffset;
    const x = 256 + parFar.x + m.radiusX * Math.cos(angle);
    const y = 256 + parFar.y + m.radiusY * Math.sin(angle);
    if (y < 256) {
      const depthAlpha = Math.max(0.1, (y - (256 - m.radiusY)) / m.radiusY);
      const trailA = angle - 0.38 * m.speed;
      ctx.beginPath();
      ctx.moveTo(
        256 + parFar.x + m.radiusX * Math.cos(trailA),
        256 + parFar.y + m.radiusY * Math.sin(trailA)
      );
      ctx.lineTo(x, y);
      ctx.strokeStyle = m.usePri ? V.pri : V.sec2;
      ctx.lineWidth = Math.max(0.75, m.size * 0.55);
      ctx.globalAlpha = depthAlpha * 0.28;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const twinkle = 0.85 + 0.3 * Math.sin(time * 0.003 + m.angleOffset * 7);
      ctx.beginPath();
      ctx.arc(x, y, m.size * twinkle, 0, Math.PI * 2);
      ctx.fillStyle = m.usePri ? V.pri : V.sec2;
      ctx.globalAlpha = depthAlpha * 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Z-Order 2: far ring + axes.
  ctx.save();
  ctx.translate(parFar.x, parFar.y);
  drawPolyline(
    [
      [106, 256],
      [256, 190],
      [406, 256],
    ],
    V.outv,
    1.5,
    0.6
  );
  drawPolyline(
    [
      [82, 256],
      [256, 180],
      [430, 256],
    ],
    V.outv,
    1.5,
    0.6
  );
  drawPolyline(
    [
      [256, 20],
      [256, 492],
    ],
    V.outv,
    1.5,
    0.6,
    [4, 6]
  );
  drawPolyline(
    [
      [22, 256],
      [490, 256],
    ],
    V.outv,
    1.5,
    0.6,
    [4, 6]
  );
  drawEllipseHalf(256, 256, 190, 76, V.sec2, 2, 0.16, true, [4, 12]);
  drawEllipseHalf(256, 256, 210, 84, V.outv, 1, 0.55, true);
  ctx.restore();

  // Z-Order 3 + 4: bottom pyramid, then top pyramid.
  ctx.save();
  ctx.translate(parMid.x, parMid.y);
  drawPyramid(false, gap, botRot);
  drawPyramid(true, gap, topRot);
  ctx.restore();

  // Z-Order 4.5: core halo — two dashed rings counter-rotating around the
  // core, swelling slightly as it charges. Drawn unscaled, beneath the core.
  if (glow > 0) {
    ctx.save();
    ctx.translate(256 + parMid.x, 256 + parMid.y);
    ctx.globalAlpha = 0.4 + 0.3 * chargeF;
    ctx.beginPath();
    ctx.arc(0, 0, 57 + 3 * chargeF, 0, Math.PI * 2);
    ctx.setLineDash([3, 9]);
    ctx.lineDashOffset = -time * 0.02;
    ctx.strokeStyle = V.pri;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 68 + 4 * chargeF, 0, Math.PI * 2);
    ctx.setLineDash([12, 18]);
    ctx.lineDashOffset = time * 0.013;
    ctx.strokeStyle = V.sec2;
    ctx.globalAlpha = 0.26 + 0.2 * chargeF;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Z-Order 4.6: core node.
  ctx.save();
  ctx.translate(256 + parMid.x, 256 + parMid.y);
  ctx.scale(coreScale, coreScale);
  ctx.rotate(coreRot);
  ctx.globalAlpha = coreOpacity;
  const coreGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, 45);
  coreGrad.addColorStop(0, "#ffffff"); // ktheme-ignore: white-hot core centre is a fixed highlight, not a theme colour
  coreGrad.addColorStop(0.35, rgba(V.pri, 0.9));
  coreGrad.addColorStop(1, rgba(V.sec, 0));
  ctx.beginPath();
  ctx.arc(0, 0, 45, 0, Math.PI * 2);
  ctx.fillStyle = coreGrad;
  // Glow intensifies as the core contracts (matches the drop-shadow feel).
  ctx.shadowBlur = Math.max(0, 20 * (1 - (coreScale - 0.6) / 0.4));
  ctx.shadowColor = V.pri;
  ctx.fill();
  ctx.shadowBlur = 0;
  // Diamond carries a faint bg outline so it separates from the white-hot
  // core centre on dark themes (where ink itself is near-white).
  drawPolygon(
    [
      [-14, 0],
      [0, -14],
      [14, 0],
      [0, 14],
    ],
    V.ink,
    rgba(V.bg, 0.55),
    1,
    1
  );
  // Inner jewel: a small pri diamond counter-set in the core diamond.
  ctx.save();
  ctx.rotate(-coreRot * 2);
  drawPolygon(
    [
      [-5.5, 0],
      [0, -5.5],
      [5.5, 0],
      [0, 5.5],
    ],
    V.pri,
    null,
    0,
    1
  );
  ctx.restore();
  ctx.restore();

  // Z-Order 5: near motes (in front, y >= 256), with trails + twinkle.
  for (const m of MOTES) {
    const angle = time * 0.0005 * m.speed + m.angleOffset;
    const x = 256 + parNear.x + m.radiusX * Math.cos(angle);
    const y = 256 + parNear.y + m.radiusY * Math.sin(angle);
    if (y >= 256) {
      const depthAlpha = Math.max(0.4, (y - 256) / m.radiusY);
      const trailA = angle - 0.38 * m.speed;
      ctx.beginPath();
      ctx.moveTo(
        256 + parNear.x + m.radiusX * Math.cos(trailA),
        256 + parNear.y + m.radiusY * Math.sin(trailA)
      );
      ctx.lineTo(x, y);
      ctx.strokeStyle = m.usePri ? V.pri : V.sec2;
      ctx.lineWidth = Math.max(0.75, m.size * 0.6);
      ctx.globalAlpha = depthAlpha * 0.35;
      ctx.stroke();
      ctx.globalAlpha = 1;
      const twinkle = 0.85 + 0.3 * Math.sin(time * 0.003 + m.angleOffset * 7);
      ctx.beginPath();
      ctx.arc(x, y, (m.size + depthAlpha * 1.5) * twinkle, 0, Math.PI * 2);
      ctx.fillStyle = m.usePri ? V.pri : V.sec2;
      ctx.globalAlpha = depthAlpha;
      ctx.fill();
      ctx.shadowBlur = 8;
      ctx.shadowColor = m.usePri ? V.pri : V.sec2;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;
    }
  }

  // Z-Order 6: near ring + node dots where the chevrons meet the orbit.
  ctx.save();
  ctx.translate(parNear.x, parNear.y);
  drawEllipseHalf(256, 256, 190, 76, V.sec2, 2, 0.38, false, [4, 12]);
  drawEllipseHalf(256, 256, 210, 84, V.outv, 1, 1.0, false);
  drawPolyline(
    [
      [406, 256],
      [256, 322],
      [106, 256],
    ],
    V.outv,
    1.5,
    0.6
  );
  drawPolyline(
    [
      [430, 256],
      [256, 332],
      [82, 256],
    ],
    V.outv,
    1.5,
    0.6
  );
  for (const [nx, ny] of [
    [106, 256],
    [406, 256],
    [82, 256],
    [430, 256],
  ] as Pt[]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = V.sec2;
    ctx.globalAlpha = 0.8;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // Loading progress arc (splash/loading variant): a track ring around the
  // mark with a pri arc + glowing head dot at the progress fraction.
  if (opts.progress !== undefined) {
    const p = Math.max(0, Math.min(1, opts.progress));
    ctx.save();
    ctx.beginPath();
    ctx.arc(256, 256, 236, 0, Math.PI * 2);
    ctx.strokeStyle = rgba(V.outv, 0.35);
    ctx.lineWidth = 5;
    ctx.stroke();
    if (p > 0) {
      const start = -Math.PI / 2;
      const end = start + p * Math.PI * 2;
      // On themes where pri sits close to bg, an ink underlay keeps the
      // arc legible (the arc is functional, not just decorative).
      if (contrastRatio(V.pri, V.bg) < 3) {
        ctx.beginPath();
        ctx.arc(256, 256, 236, start, end);
        ctx.strokeStyle = rgba(V.ink, 0.85);
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(256, 256, 236, start, end);
      ctx.strokeStyle = V.pri;
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.shadowBlur = 10 * glow;
      ctx.shadowColor = V.pri;
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(
        256 + 236 * Math.cos(end),
        256 + 236 * Math.sin(end),
        5,
        0,
        Math.PI * 2
      );
      ctx.fillStyle = V.ink;
      ctx.fill();
    }
    ctx.restore();
  }

  // Lockup text (full variant only).
  if (opts.variant === "full") {
    const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    ctx.textAlign = "center";
    ctx.fillStyle = V.pri;
    ctx.font = '800 38px "Inter", sans-serif';
    if (typeof spaced.letterSpacing === "string") spaced.letterSpacing = "10px";
    if (glow > 0) {
      ctx.shadowBlur = 14 * glow;
      ctx.shadowColor = V.pri;
    }
    // Legibility guard: on the rare theme whose pri sits close to its bg
    // (mid-blue on white in the legacy/fixture sets), outline the title in
    // whichever of ink/bg separates from pri best, behind the fill.
    if (contrastRatio(V.pri, V.bg) < 3.5) {
      const outline =
        contrastRatio(V.ink, V.pri) >= contrastRatio(V.bg, V.pri)
          ? V.ink
          : V.bg;
      ctx.shadowBlur = 0;
      ctx.strokeStyle = outline;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.strokeText("LINKPOINT", 256, 522);
      if (glow > 0) {
        ctx.shadowBlur = 14 * glow;
        ctx.shadowColor = V.pri;
      }
    }
    ctx.fillText("LINKPOINT", 256, 522);
    ctx.shadowBlur = 0;
    // Accent bar under the title: widens as the crystal opens.
    const barW = 44 + 84 * openF;
    const barGrad = ctx.createLinearGradient(
      256 - barW / 2,
      0,
      256 + barW / 2,
      0
    );
    barGrad.addColorStop(0, rgba(V.pri, 0));
    barGrad.addColorStop(0.5, rgba(V.pri, 0.9));
    barGrad.addColorStop(1, rgba(V.sec2, 0));
    ctx.fillStyle = barGrad;
    ctx.fillRect(256 - barW / 2, 531, barW, 2);
    // Subtitle guard: if the theme's ink2 fails on its own bg (lcars-tng's
    // onSurfaceVariant is #000000 on #000000), fall back to ink, the role
    // the theme guarantees for text on the background.
    ctx.fillStyle = contrastRatio(V.ink2, V.bg) >= 4.5 ? V.ink2 : V.ink;
    ctx.font = '500 13px "Inter", sans-serif';
    if (typeof spaced.letterSpacing === "string") spaced.letterSpacing = "5px";
    ctx.fillText("SECONDLIFE COMMUNICATOR", 256, 550);
    if (typeof spaced.letterSpacing === "string") spaced.letterSpacing = "0px";
  }
}

// === LOGO CORE END ===

export interface LinkpointCanvasLogoProps {
  /** "full" = mark + lockup (512x580); "mark" = mark only (512x512). */
  variant?: LogoVariant;
  /** Render the aligned closed state once, with no animation loop. */
  staticFrame?: boolean;
  /** Back-compat with the SVG logo API: animated={false} == staticFrame. */
  animated?: boolean;
  /** Back-compat with the SVG logo API: showTitle={false} == variant "mark". */
  showTitle?: boolean;
  /** Explicit colour roles; overrides the ThemeContext tokens. */
  theme?: Partial<LogoColours>;
  /** Fill the canvas with the theme background before drawing. */
  plate?: boolean;
  /** Loading progress 0..1 — draws the progress arc (splash/loading use). */
  progress?: number;
  /** Aura/bloom strength 0..1.5 (default 1). */
  glow?: number;
  /** Pointer parallax depth effect (default true; off when static/reduced). */
  interactive?: boolean;
  /** "lcars" frames the mark in Sweep-console framing (LCARS themes). */
  frame?: "none" | "lcars";
  width?: string | number;
  height?: string | number;
  className?: string;
  label?: string;
}

/** Fallback = Joe's original hand-tuned palette (the Ink Terminal pack). */
const FALLBACK_COLOURS: LogoColours = {
  // ktheme-ignore: this table IS colour data (Joe's original palette),
  // used only when neither a theme prop nor a ThemeContext is present.
  pri: "#6CFF9A", // ktheme-ignore
  priC: "#123B27", // ktheme-ignore
  sec: "#365047", // ktheme-ignore
  sec2: "#8AD0B0", // ktheme-ignore
  outv: "#365047", // ktheme-ignore
  surf: "#0D1B14", // ktheme-ignore
  ink: "#FFFFFF", // ktheme-ignore
  ink2: "#8AD0B0", // ktheme-ignore
  bg: "#050A08", // ktheme-ignore
};

function resolveColours(
  themeProp: Partial<LogoColours> | undefined,
  contextV: Record<string, string> | undefined
): LogoColours {
  const fromContext: Partial<LogoColours> = contextV
    ? {
        pri: contextV.pri,
        priC: contextV.priC,
        sec: contextV.sec,
        sec2: contextV.sec2,
        outv: contextV.outv,
        surf: contextV.surf,
        ink: contextV.ink,
        ink2: contextV.ink2,
        bg: contextV.bg,
      }
    : {};
  const merged: LogoColours = { ...FALLBACK_COLOURS };
  for (const key of Object.keys(merged) as Array<keyof LogoColours>) {
    if (fromContext[key]) merged[key] = fromContext[key] as string;
    if (themeProp && themeProp[key]) merged[key] = themeProp[key] as string;
  }
  return merged;
}

export default function LinkpointCanvasLogo({
  variant,
  staticFrame,
  animated,
  showTitle,
  theme,
  plate = false,
  progress,
  glow = 1,
  interactive = true,
  frame = "none",
  width = "100%",
  height = "auto",
  className = "",
  label = "Linkpoint logo",
}: LinkpointCanvasLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokens = React.useContext(
    ThemeTokensContext as unknown as React.Context<{
      V?: Record<string, string>;
    } | null>
  );

  const resolvedVariant: LogoVariant =
    variant ?? (showTitle === false ? "mark" : "full");
  const isStatic = staticFrame ?? animated === false;

  const colours = useMemo(
    () => resolveColours(theme, tokens?.V),
    [theme, tokens]
  );
  // The animation loop reads colours through this ref, so a theme switch in
  // the menu recolours the very next frame without restarting the cycle.
  const coloursRef = useRef(colours);
  coloursRef.current = colours;
  const variantRef = useRef(resolvedVariant);
  variantRef.current = resolvedVariant;
  const plateRef = useRef(plate);
  plateRef.current = plate;
  const progressRef = useRef(progress);
  progressRef.current = progress;
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const glowRef = useRef(glow);
  glowRef.current = glow;
  // Pointer parallax: target is set by pointer events; the loop eases the
  // current value toward it so the depth shift never jumps.
  const parTargetRef = useRef({ x: 0, y: 0 });
  const parCurrentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const renderHeight =
      resolvedVariant === "full" ? LOGO_FULL_HEIGHT : LOGO_MARK_HEIGHT;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = LOGO_WIDTH * dpr;
    canvas.height = renderHeight * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const drawStatic = () =>
      drawLinkpointLogoFrame(ctx, coloursRef.current, 0, {
        variant: variantRef.current,
        plate: plateRef.current,
        glow: glowRef.current,
        progress: progressRef.current,
        frame: frameRef.current,
      });

    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isStatic || reducedMotion) {
      drawStatic();
      return;
    }

    let rafId = 0;
    let running = false;
    let onScreen = false;
    // Elapsed cycle time accumulates across pause/resume, so hiding the tab
    // freezes the mark instead of restarting its cycle on return.
    let accumulated = 0;
    let lastStart = performance.now();

    const loop = (now: number) => {
      if (!running) return;
      const cur = parCurrentRef.current;
      const tgt = parTargetRef.current;
      cur.x += (tgt.x - cur.x) * 0.07;
      cur.y += (tgt.y - cur.y) * 0.07;
      drawLinkpointLogoFrame(
        ctx,
        coloursRef.current,
        accumulated + (now - lastStart),
        {
          variant: variantRef.current,
          plate: plateRef.current,
          glow: glowRef.current,
          progress: progressRef.current,
          frame: frameRef.current,
          parallax: { ...cur },
        }
      );
      rafId = requestAnimationFrame(loop);
    };
    const start = () => {
      if (running) return;
      running = true;
      lastStart = performance.now();
      rafId = requestAnimationFrame(loop);
    };
    const stop = () => {
      if (running) accumulated += performance.now() - lastStart;
      running = false;
      cancelAnimationFrame(rafId);
    };
    const sync = () => {
      if (onScreen && !document.hidden) start();
      else stop();
    };
    const observer = new IntersectionObserver(
      (entries) => {
        onScreen = entries.some((e) => e.isIntersecting);
        sync();
      },
      { threshold: 0.05 }
    );
    observer.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    sync();

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, [isStatic, resolvedVariant]);

  // Static / reduced-motion instances still recolour live on theme change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!isStatic && !reducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawLinkpointLogoFrame(ctx, colours, 0, {
      variant: resolvedVariant,
      plate,
      glow,
      progress,
      frame,
    });
  }, [colours, isStatic, resolvedVariant, plate, glow, progress, frame]);

  const renderHeight =
    resolvedVariant === "full" ? LOGO_FULL_HEIGHT : LOGO_MARK_HEIGHT;
  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || isStatic) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    parTargetRef.current = {
      x: Math.max(
        -1,
        Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1)
      ),
      y: Math.max(
        -1,
        Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1)
      ),
    };
  };

  return (
    <div
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onPointerMove={handlePointer}
      onPointerLeave={() => {
        parTargetRef.current = { x: 0, y: 0 };
      }}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={label}
        style={{
          width,
          height,
          maxWidth: `${LOGO_WIDTH}px`,
          aspectRatio: `${LOGO_WIDTH}/${renderHeight}`,
          display: "block",
          filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.5))",
        }}
      >
        {label}
      </canvas>
    </div>
  );
}
