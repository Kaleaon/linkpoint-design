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
 */

import React, { useEffect, useMemo, useRef } from "react";
// The design mockup's ThemeContext is untyped JS; in typed consumers the
// same context shape is provided by @ktheme/react. Only the import is loose.
// @ts-ignore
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
    Math.round(c1.b + (c2.b - c1.b) * t),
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
  opts: LogoFrameOptions,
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
    opacity = 1,
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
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
    dashed: readonly number[] = [],
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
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
    dashed: readonly number[] = [],
  ): void => {
    ctx.globalAlpha = opacity;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, isTop ? Math.PI : 0, isTop ? Math.PI * 2 : Math.PI);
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
    const palette: ReadonlyArray<readonly [keyof LogoColours, keyof LogoColours]> =
      isTop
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
    ctx.beginPath();
    ctx.moveTo(baseVerts[0][0], baseVerts[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(baseVerts[i][0], baseVerts[i][1]);
    ctx.closePath();
    ctx.fillStyle = V.surf;
    ctx.fill();
    ctx.strokeStyle = isTop ? V.pri : V.sec;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.6;
    ctx.stroke();
    ctx.globalAlpha = 1.0;

    // Faces, back-face culled via the 2D cross product.
    for (let i = 0; i < 4; i++) {
      const v1 = baseVerts[i];
      const v2 = baseVerts[(i + 1) % 4];
      const cross = isTop
        ? (v1[0] - apex[0]) * (v2[1] - apex[1]) - (v1[1] - apex[1]) * (v2[0] - apex[0])
        : (v2[0] - apex[0]) * (v1[1] - apex[1]) - (v2[1] - apex[1]) * (v1[0] - apex[0]);
      if (cross > 0) {
        const faceAngle = rotation + (i * Math.PI) / 2 + Math.PI / 4;
        const [colorA, colorB] = getGradientColors(faceAngle, isTop);
        const midX = (v1[0] + v2[0]) / 2;
        const midY = (v1[1] + v2[1]) / 2;
        const grad = ctx.createLinearGradient(apex[0], apex[1], midX, midY);
        grad.addColorStop(0, colorA);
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

  // Z-Order 1: far motes (behind the crystal, y < 256).
  for (const m of MOTES) {
    const angle = time * 0.0005 * m.speed + m.angleOffset;
    const x = 256 + m.radiusX * Math.cos(angle);
    const y = 256 + m.radiusY * Math.sin(angle);
    if (y < 256) {
      const depthAlpha = Math.max(0.1, (y - (256 - m.radiusY)) / m.radiusY);
      ctx.beginPath();
      ctx.arc(x, y, m.size, 0, Math.PI * 2);
      ctx.fillStyle = m.usePri ? V.pri : V.sec2;
      ctx.globalAlpha = depthAlpha * 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  // Z-Order 2: far ring + axes.
  drawPolyline([[106, 256], [256, 190], [406, 256]], V.outv, 1.5, 0.6);
  drawPolyline([[82, 256], [256, 180], [430, 256]], V.outv, 1.5, 0.6);
  drawPolyline([[256, 20], [256, 492]], V.outv, 1.5, 0.6, [4, 6]);
  drawPolyline([[22, 256], [490, 256]], V.outv, 1.5, 0.6, [4, 6]);
  drawEllipseHalf(256, 256, 190, 76, V.sec2, 2, 0.16, true, [4, 12]);
  drawEllipseHalf(256, 256, 210, 84, V.outv, 1, 0.55, true);

  // Z-Order 3 + 4: bottom pyramid, then top pyramid.
  drawPyramid(false, gap, botRot);
  drawPyramid(true, gap, topRot);

  // Z-Order 4.5: core node.
  ctx.save();
  ctx.translate(256, 256);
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
  drawPolygon([[-14, 0], [0, -14], [14, 0], [0, 14]], V.ink, null, 0, 1);
  ctx.restore();

  // Z-Order 5: near motes (in front, y >= 256).
  for (const m of MOTES) {
    const angle = time * 0.0005 * m.speed + m.angleOffset;
    const x = 256 + m.radiusX * Math.cos(angle);
    const y = 256 + m.radiusY * Math.sin(angle);
    if (y >= 256) {
      const depthAlpha = Math.max(0.4, (y - 256) / m.radiusY);
      ctx.beginPath();
      ctx.arc(x, y, m.size + depthAlpha * 1.5, 0, Math.PI * 2);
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

  // Z-Order 6: near ring.
  drawEllipseHalf(256, 256, 190, 76, V.sec2, 2, 0.38, false, [4, 12]);
  drawEllipseHalf(256, 256, 210, 84, V.outv, 1, 1.0, false);
  drawPolyline([[406, 256], [256, 322], [106, 256]], V.outv, 1.5, 0.6);
  drawPolyline([[430, 256], [256, 332], [82, 256]], V.outv, 1.5, 0.6);

  // Lockup text (full variant only).
  if (opts.variant === "full") {
    const spaced = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
    ctx.textAlign = "center";
    ctx.fillStyle = V.pri;
    ctx.font = '800 38px "Inter", sans-serif';
    if (typeof spaced.letterSpacing === "string") spaced.letterSpacing = "10px";
    ctx.fillText("LINKPOINT", 256, 522);
    ctx.fillStyle = V.ink2;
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
  contextV: Record<string, string> | undefined,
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
  width = "100%",
  height = "auto",
  className = "",
  label = "Linkpoint logo",
}: LinkpointCanvasLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tokens = React.useContext(
    ThemeTokensContext as unknown as React.Context<{
      V?: Record<string, string>;
    } | null>,
  );

  const resolvedVariant: LogoVariant =
    variant ?? (showTitle === false ? "mark" : "full");
  const isStatic = staticFrame ?? animated === false;

  const colours = useMemo(
    () => resolveColours(theme, tokens?.V),
    [theme, tokens],
  );
  // The animation loop reads colours through this ref, so a theme switch in
  // the menu recolours the very next frame without restarting the cycle.
  const coloursRef = useRef(colours);
  coloursRef.current = colours;
  const variantRef = useRef(resolvedVariant);
  variantRef.current = resolvedVariant;
  const plateRef = useRef(plate);
  plateRef.current = plate;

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
      });

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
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
      drawLinkpointLogoFrame(
        ctx,
        coloursRef.current,
        accumulated + (now - lastStart),
        {
          variant: variantRef.current,
          plate: plateRef.current,
        },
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
      { threshold: 0.05 },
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
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!isStatic && !reducedMotion) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawLinkpointLogoFrame(ctx, colours, 0, {
      variant: resolvedVariant,
      plate,
    });
  }, [colours, isStatic, resolvedVariant, plate]);

  const renderHeight =
    resolvedVariant === "full" ? LOGO_FULL_HEIGHT : LOGO_MARK_HEIGHT;
  return (
    <div
      className={className}
      style={{ display: "flex", alignItems: "center", justifyContent: "center" }}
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
