import { memo } from "react";
import {
  useAppActions,
  useAppStateContext,
  useInteraction,
} from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { useTelemetryTick } from "../hooks/useTelemetryTick.js";
import { NAV_ALL, NAV_ALL_IDS, HEAD } from "../data/content.js";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import {
  CBTN,
  CSUB,
  CPAD,
  CPADR,
  subView,
  setSub,
} from "../theme/constants.js";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import A11yControl from "./A11yControl.jsx";
import KInteractive from "./KInteractive.jsx";
import DirectionalPad from "./DirectionalPad.jsx";
import ScreenBody from "./ScreenBody.jsx";
import { navActive } from "../theme/look.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { useRovingNav } from "../hooks/useRovingNav.js";
import * as KthemeReact from "@ktheme/react";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  MOTION_CONTRACTS,
  formatCubicBezier,
} from "../../../shared/motionContracts.js";

const STANDARD_MOTION = MOTION_CONTRACTS.profiles.STANDARD;
const REDUCED_MOTION = MOTION_CONTRACTS.profiles.REDUCED;
const CONTRACT_SETTLE_DURATION = `${STANDARD_MOTION.settleMs}ms`;
const CONTRACT_PRESS_DURATION = `${STANDARD_MOTION.pressMs}ms`;
const CONTRACT_SETTLE_EASING = formatCubicBezier(STANDARD_MOTION.curves.settle);
const CONTRACT_REDUCED_DURATION = `${REDUCED_MOTION.settleMs}ms`;
const CONTRACT_REDUCED_EASING = formatCubicBezier(REDUCED_MOTION.curves.settle);

const useFallbackMotionTokens = () => {
  const reducedMotion = usePrefersReducedMotion();
  const duration = CONTRACT_SETTLE_DURATION;
  const easing = CONTRACT_SETTLE_EASING;
  const durationReduced = CONTRACT_REDUCED_DURATION;
  const easingReduced = CONTRACT_REDUCED_EASING;
  const activeDuration = reducedMotion ? durationReduced : duration;
  const activeEasing = reducedMotion ? easingReduced : easing;
  const transition = (property = "all", overrideDuration, overrideEasing) => {
    if (
      reducedMotion &&
      MOTION_CONTRACTS.reducedMotionPolicy.spatial.mode === "INSTANT"
    ) {
      return "none";
    }
    const d = overrideDuration || activeDuration;
    const e = overrideEasing || activeEasing;
    return `${property} ${d} ${e}`;
  };
  return {
    duration,
    easing,
    durationReduced,
    easingReduced,
    reducedMotion,
    transition,
  };
};

const useMotionTokens =
  typeof KthemeReact?.useMotionTokens === "function"
    ? KthemeReact.useMotionTokens
    : useFallbackMotionTokens;

// The 3D View's sim/location — shared by the in-scene region tag and the
// console's own top bar so the two never disagree.
const SIM_NAME = "Heliotrope";
const SIM_COORD = { x: 128, y: 64, z: 42 };

// Bounded scene parallax. The old formula translated the horizon layers
// by -cHdg * 0.9 with cHdg starting at 214 and accumulating without bound:
// the layers began ~193px off-centre (past their overhang, so the scene
// read as an empty gradient) and wandered further with every drag. Now
// the heading wraps to [-180, 180) and scales so the shift can never
// exceed the layers' overhang, and pitch scales down with it.
export function parShift(hdg, pitch) {
  const wh = ((((hdg + 180) % 360) + 360) % 360) - 180;
  const p = Math.max(-70, Math.min(70, pitch || 0));
  return { x: -wh * 0.22, y: p * 0.18 };
}

// Fit the console rail into its column. Segment heights keep their
// varying-thickness pattern (LCARS: thickness changes at every turn) but
// scale down together when the pattern's natural total exceeds the
// column height for this device — previously the wide pattern totalled
// ~924px against a ~690px tablet column, pushing L$, MUTED and MORE
// off-device and unreachable. Floors keep segments tappable; the
// terminator absorbs whatever slack remains (minHeight 0).
export function fitRailHeights(availH, armH, navHs, subH, subCount, gap) {
  let gapPx = gap,
    arm = armH;
  // navHs is the repeating thickness pattern; the column holds 12 items.
  const NAV_COUNT = 12;
  const count = 1 + NAV_COUNT + subCount + 1; // arm + nav + subs + terminator
  const navSum = (hs) =>
    Array.from({ length: NAV_COUNT }, (_, i) => hs[i % hs.length]).reduce(
      (x, y) => x + y,
      0
    );
  const total = (g, a, hs, sh) =>
    a + navSum(hs) + sh * subCount + g * (count - 1);
  let hs = navHs.slice(),
    sh = subH;
  if (total(gapPx, arm, hs, sh) <= availH)
    return { gapPx, armH: arm, navHs: hs, subH: sh };
  const scale =
    (availH - arm - gapPx * (count - 1)) / (navSum(navHs) + subH * subCount);
  hs = navHs.map((h) => Math.max(36, Math.round(h * scale)));
  sh = Math.max(24, Math.round(subH * scale));
  if (total(gapPx, arm, hs, sh) > availH) gapPx = 2;
  if (total(gapPx, arm, hs, sh) > availH) arm = Math.min(arm, 28);
  if (total(gapPx, arm, hs, sh) > availH) {
    const s2 =
      (availH - arm - gapPx * (count - 1)) / (navSum(hs) + sh * subCount);
    hs = hs.map((h) => Math.max(30, Math.round(h * s2)));
    sh = Math.max(22, Math.round(sh * s2));
  }
  return { gapPx, armH: arm, navHs: hs, subH: sh };
}

const ConsoleTopTelemetryBar = memo(function ConsoleTopTelemetryBar({
  consoleScene,
  isAdvanced,
  paused,
  V,
  t,
  C,
  ink,
}) {
  const tick = useTelemetryTick({ paused });
  const cfNetWrap = {
    position: "absolute",
    left: C.rail + C.gap * 3 + "px",
    right: (C.wide ? 104 : 66) + C.gap * 3 + "px",
    top: (C.wide ? 10 : 6) + "px",
    height: (C.wide ? 22 : 16) + "px",
    display: "flex",
    overflow: "hidden",
    zIndex: 3,
  };
  const items = consoleScene
    ? isAdvanced
      ? [
          { label: "LOC", value: SIM_COORD.x + "," + SIM_COORD.y },
          { label: "HEIGHT", value: SIM_COORD.z + "M" },
          { label: "PING", value: 24 + (tick % 19) + "MS" },
        ]
      : [
          { label: "POSITION", value: SIM_COORD.x + "," + SIM_COORD.y },
          { label: "ALTITUDE", value: SIM_COORD.z + "m" },
          { label: "RESPONSE", value: "Good" },
        ]
    : isAdvanced
      ? [
          { label: "PING", value: 24 + (tick % 19) + "MS" },
          {
            label: "SPEED",
            value: (1.1 + (tick % 8) * 0.15).toFixed(1) + "MB/S",
          },
          { label: "LAG", value: ((tick % 6) * 0.08).toFixed(2) + "S" },
        ]
      : [
          { label: "RESPONSE", value: "Good" },
          {
            label: "SPEED",
            value: (1.1 + (tick % 8) * 0.15).toFixed(1) + " MB/s",
          },
          { label: "DELAY", value: ((tick % 6) * 0.08).toFixed(2) + "s" },
        ];
  const last = items.length - 1;
  const cfNet = items.map((n, i) => {
    const bg = [V.sec2, V.surf2, V.sec][i % 3];
    return {
      ...n,
      style: {
        flex: "0 1 auto",
        minWidth: "0",
        overflow: "hidden",
        display: "flex",
        alignItems: "baseline",
        gap: "5px",
        height: (C.wide ? 22 : 16) + "px",
        padding: "0 " + (C.wide ? 10 : 7) + "px",
        background: bg,
        marginLeft: i === 0 ? 0 : "2px",
        borderRadius:
          i === 0 ? "999px 0 0 999px" : i === last ? "0 999px 999px 0" : "0",
        color: ink(bg, [V.bg, V.onsec, V.ink]),
      },
      labelStyle: {
        flex: "0 1 auto",
        minWidth: "0",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        font: "700 " + (C.wide ? 9 : 7.5) + "px/1 " + t.dfont,
        letterSpacing: ".14em",
        textTransform: "uppercase",
      },
      valStyle: {
        minWidth: "0",
        overflow: "hidden",
        textOverflow: "ellipsis",
        whiteSpace: "nowrap",
        font: "700 " + (C.wide ? 11 : 9) + "px/1 " + t.dfont,
        letterSpacing: ".02em",
        textTransform: "uppercase",
      },
    };
  });

  return (
    <div style={cfNetWrap}>
      {cfNet.map((n, i) => (
        <div key={i} style={n.style}>
          <span style={n.labelStyle}>{n.label}</span>
          <span style={n.valStyle}>{n.value}</span>
        </div>
      ))}
    </div>
  );
});

const ConsoleFooterTelemetry = memo(function ConsoleFooterTelemetry({
  cReason,
  isAdvanced,
  paused,
  V,
  t,
  C,
}) {
  const tick = useTelemetryTick({ paused });
  return (
    <span
      style={{
        flex: 1,
        minWidth: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "10px",
        padding: "0 12px",
        background: V.surf,
        color: V.ink2,
        borderRadius: "0 999px 999px 0",
        font: "600 " + (C.wide ? 12 : 10) + "px/1 " + t.dfont,
        letterSpacing: ".08em",
        textTransform: "uppercase",
        overflow: "hidden",
        whiteSpace: "nowrap",
      }}
    >
      <span>
        {cReason ||
          (isAdvanced
            ? "SIM " +
              (21.4 + (tick % 13) * 0.1).toFixed(1) +
              "ms · PKT " +
              ((tick % 7) * 0.1).toFixed(1) +
              "% · FPS " +
              (58 - (tick % 5))
            : "Server: " +
              (21.4 + (tick % 13) * 0.1).toFixed(1) +
              "ms · Loss: " +
              ((tick % 7) * 0.1).toFixed(1) +
              "% · FPS: " +
              (58 - (tick % 5)))}
      </span>
      <span>
        {isAdvanced
          ? "AGENTS " + (11 + (tick % 4))
          : "Avatars: " + (11 + (tick % 4))}
      </span>
    </span>
  );
});

// Ported from the `isConsole` block (lines ~140-222 of the source template)
// plus the matching `cf*`/`consoleNav`/`cdock`/`cfPad`/`cfFly` computations in
// renderVals(). This is the LCARS-manifesto "sweep console" frame: the swept
// elbow IS the chrome (bar -> curve -> rail), rail segments ARE the nav
// buttons, and every screen (not just 3D View) renders inside the elbow.
export default function ConsoleFrame() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, C, ink, consoleScene } = useTheme();
  const { openThemeStudio } = useShell();
  const motion = useMotionTokens();
  const prefersReducedMotion = usePrefersReducedMotion();
  const reducedMotion = motion?.reducedMotion ?? prefersReducedMotion;
  const telemetryPaused = Boolean(
    state.telemetryPaused ?? state.toggles?.telemetryPaused
  );
  const isAdvanced = state.prefs?.telemetryVerbosity === "advanced";
  const railSubCount = NAV_ALL.some((n) =>
    navActive(state.screen, n.id, NAV_ALL_IDS)
  )
    ? (CSUB[state.screen] || []).length
    : 0;
  const railFit = fitRailHeights(
    C.availH,
    C.wide ? 42 : 32,
    C.wide
      ? [94, 56, 70, 46, 58, 46, 52, 46]
      : [58, 46, 52, 46, 48, 46, 50, 46],
    C.wide ? 34 : 30,
    railSubCount,
    C.gap
  );

  const cfBar = {
    position: "absolute",
    left: 0,
    top: 0,
    right: (C.wide ? 108 : 70) + "px",
    height: C.bar + "px",
    background: V.pri,
    // True quarter-ellipse outer elbow (rx = C.rail, ry = C.bar)
    borderRadius: C.rail + "px 0 0 0 / " + C.bar + "px 0 0 0",
    opacity: 1,
    boxShadow: "none",
    zIndex: 2,
  };
  const cfBarEnd = {
    position: "absolute",
    right: 0,
    top: 0,
    width: (C.wide ? 104 : 66) + "px",
    height: C.bar + "px",
    background: V.sec2,
    // 999px pill rounding on outer right end cap only; flush 0px inner seam
    borderRadius: "0 999px 999px 0",
    opacity: 1,
    boxShadow: "none",
    zIndex: 2,
  };
  const cfBarGap = {
    position: "absolute",
    right: (C.wide ? 108 : 70) + "px",
    top: 0,
    width: C.gap + "px",
    height: C.bar + "px",
    background: V.bg,
    opacity: 1,
    zIndex: 2,
  };
  const L = resolveLayout(state.layout);
  const P = resolvePalette(state.palette);
  const headMap = HEAD(L.name, P.name, {
    cleared: state.cacheCleared,
    limit: state.prefs.cacheLimit,
    loc: state.prefs.cacheLoc,
  });
  const cfTitleText = consoleScene
    ? SIM_NAME
    : (headMap[state.screen] || ["", ""])[0];
  const cfTitle = {
    position: "absolute",
    right: (C.wide ? 128 : 84) + "px",
    left: C.rail + C.gap + "px",
    top: 0,
    height: C.bar + "px",
    boxSizing: "border-box",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "flex-end",
    padding: `0 0 ${C.wide ? 11 : 7}px 0`,
    fontWeight: 700,
    fontSize: (C.wide ? 36 : 24) + "px",
    lineHeight: 1,
    fontFamily: t.dfont,
    letterSpacing: ".05em",
    overflow: "hidden",
    zIndex: 3,
    color: ink(V.pri, [V.bg, V.onpri, V.ink]),
    textTransform: "uppercase",
    whiteSpace: "nowrap",
  };
  // The plate is the frame's fixed identifier: centred in its end cap
  // (bottom-anchoring left its digits half-clipped against the scene
  // panel) and layered above the scene so nothing can paint over it.
  const cfPlate = {
    position: "absolute",
    right: 0,
    top: 0,
    height: C.bar + "px",
    width: (C.wide ? 104 : 66) + "px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 3,
    overflow: "hidden",
    font: "600 " + (C.wide ? 13 : 10) + "px/1 " + t.dfont,
    letterSpacing: ".08em",
    textTransform: "uppercase",
    color: ink(V.sec2, [V.bg, V.onsec, V.ink]),
    whiteSpace: "nowrap",
  };
  // Telemetry row, LCARS-style, following the manifesto's three-tier font
  // scale (lcars-terminal.de/tutorial/guideline/font_size.gif): Main Title
  // size is the big bold cfTitle above (sim name on 3D View, screen name
  // elsewhere); this row is Normal Data size, the small supporting
  // readouts underneath it. Rule (matches cdock/cfFoot below): a row of
  // segments is ONE bar — rounding lives only on the two outer ends,
  // square joints between segments — sitting in the extra headroom
  // `cf().bar` reserves above the (bottom-anchored) title so it can never
  // collide with a long screen name.
  const cfCurveFill = {
    position: "absolute",
    left: C.rail + "px",
    top: C.bar + "px",
    width: C.cur + "px",
    height: C.cur + "px",
    background: V.pri,
    opacity: 1,
    zIndex: 2,
  };
  // Quarter-circle inner elbow cut (r = C.cur), concentric with content corner (r = C.cur - C.gap)
  const cfCurveCut = {
    position: "absolute",
    left: C.rail + "px",
    top: C.bar + "px",
    width: C.cur + "px",
    height: C.cur + "px",
    background: V.bg,
    borderRadius: C.cur + "px 0 0 0",
    opacity: 1,
    zIndex: 2,
  };
  const cfRailCol = {
    position: "absolute",
    left: 0,
    top: C.bar + "px",
    width: C.rail + "px",
    bottom: C.foot + C.gap + "px",
    display: "flex",
    flexDirection: "column",
    gap: railFit.gapPx + "px",
    opacity: 1,
    zIndex: 2,
  };
  const cfArm = {
    flex: "none",
    boxSizing: "border-box",
    height: railFit.armH + "px",
    width: C.rail + "px",
    background: V.pri,
    color: ink(V.pri, [V.bg, V.onpri, V.ink]),
    display: "flex",
    alignItems: "center",
    padding: "0 0 0 10px",
    font: "700 " + (C.wide ? 12 : 10) + "px/1.05 " + t.dfont,
    letterSpacing: ".14em",
    textTransform: "uppercase",
    opacity: 1,
  };

  const consoleNav = buildConsoleNav({
    state,
    actions,
    V,
    t,
    C,
    ink,
    motion,
    reducedMotion,
    railFit,
  });

  const interactiveNavIndices = {};
  let interactiveNavCount = 0;
  let activeNavIdx = -1;
  consoleNav.forEach((n, i) => {
    if (n.label || n.code) {
      interactiveNavIndices[i] = interactiveNavCount;
      if (n.on) {
        activeNavIdx = interactiveNavCount;
      }
      interactiveNavCount += 1;
    }
  });

  const consoleRoving = useRovingNav({
    count: interactiveNavCount,
    activeIndex: activeNavIdx,
    orientation: "vertical",
  });

  const mainStyle = {
    position: "absolute",
    left: C.rail + C.gap + "px",
    top: C.bar + C.gap + "px",
    right: C.gap + "px",
    bottom: C.foot + C.gap * 2 + "px",
    ...(consoleScene
      ? {}
      : {
          display: "flex",
          minWidth: 0,
          borderRadius: C.rad + "px 0 0 0",
          overflow: "hidden",
          background: V.surf,
          zIndex: V.z?.card ?? "var(--ktheme-z-card, 1)",
        }),
  };

  return (
    <div
      style={{
        position: "relative",
        flex: 1,
        width: "100%",
        height: "100%",
        overflow: "hidden",
        background: V.bg,
      }}
    >
      <header aria-label="Console Header">
        <div style={cfBar} />
        <div style={cfBarEnd} />
        <div style={cfBarGap} />
        <ConsoleTopTelemetryBar
          consoleScene={consoleScene}
          isAdvanced={isAdvanced}
          paused={telemetryPaused}
          V={V}
          t={t}
          C={C}
          ink={ink}
        />
        <Heading level={1} style={cfTitle}>
          {cfTitleText || state.screen || "Linkpoint"}
        </Heading>
        {/* Fixed frame identifier end-cap also serves as the docked LCARS Theme Studio trigger. */}
        <KInteractive
          as="button"
          onClick={openThemeStudio}
          label="Open Theme Studio"
          title="Theme Studio"
          style={{
            ...cfPlate,
            cursor: "pointer",
            gap: "4px",
          }}
        >
          <span aria-hidden="true">◈</span>
          <span>4471-00</span>
        </KInteractive>
        <div style={cfCurveFill} />
        <div style={cfCurveCut} />
      </header>

      <nav aria-label="Console Navigation" style={cfRailCol}>
        <div style={cfArm}>LINKPOINT</div>
        {consoleNav.map((n, i) => {
          if (!n.label && !n.code) {
            return <div key={i} aria-hidden="true" style={n.style} />;
          }
          const navIdx = interactiveNavIndices[i];
          return (
            <KInteractive
              as="button"
              key={i}
              ref={consoleRoving.setItemRef(navIdx)}
              onClick={n.pick}
              onKeyDown={(e) => consoleRoving.handleKeyDown(navIdx, e)}
              onFocus={() => consoleRoving.setFocusedIndex(navIdx)}
              label={n.label || "Nav item"}
              aria-current={n.on ? "page" : n.sOn ? "true" : undefined}
              tabIndex={consoleRoving.getTabIndex(navIdx)}
              style={{
                marginTop: 0,
                marginRight: 0,
                marginBottom: 0,
                ...n.style,
              }}
            >
              {n.code ? <span style={n.codeStyle}>{n.code}</span> : null}
              <span style={{ font: "inherit", letterSpacing: "inherit" }}>
                {n.label}
              </span>
            </KInteractive>
          );
        })}
      </nav>

      <main
        id="main-content"
        tabIndex={-1}
        aria-label="Main Content"
        style={mainStyle}
      >
        {consoleScene ? (
          <>
            <ConsoleScene />
            <div
              onMouseDown={actions.holdStart}
              onMouseUp={actions.holdEnd}
              onMouseLeave={actions.holdEnd}
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: C.dock + "px",
                display: "flex",
                gap: C.gap + "px",
                zIndex: state.cEdit
                  ? V.z?.modal ?? "var(--ktheme-z-modal, 500)"
                  : V.z?.base ?? "var(--ktheme-z-base, 0)",
              }}
            >
              {state.cDock.map((k, i) => {
                const b = CBTN[k],
                  lit = !!state.cTog[k],
                  dis = !!b.off;
                const bg = dis
                  ? V.surf
                  : lit
                    ? V.pri
                    : P.light
                      ? V.sec2
                      : V.surf2;
                return (
                  <A11yControl
                    key={k}
                    onClick={() => actions.cPress(k)}
                    onMouseDown={actions.holdStart}
                    onMouseUp={actions.holdEnd}
                    onMouseLeave={actions.holdEnd}
                    disabled={dis}
                    aria-label={k}
                    style={{
                      position: "relative",
                      flex: "1 1 0",
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      background: bg,
                      color: dis ? V.ink2 : ink(bg, [V.bg, V.onpri, V.ink]),
                      opacity: dis ? 0.72 : 1,
                      cursor: dis ? "not-allowed" : "pointer",
                      borderRadius:
                        i === 0
                          ? "999px 0 0 999px"
                          : i === state.cDock.length - 1 && !state.cEdit
                            ? "0 999px 999px 0"
                            : "0",
                      animation: state.cEdit
                        ? reducedMotion
                          ? "none"
                          : "wig .42s ease-in-out infinite"
                        : "none",
                      animationDelay: (i % 4) * 0.07 + "s",
                    }}
                  >
                    <Icon name={b.icon} size={19} />
                    {C.wide ? (
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1",
                            family: t.dfont,
                          }),
                          letterSpacing: ".12em",
                        }}
                      >
                        {b.label}
                      </span>
                    ) : null}
                    {state.cEdit ? (
                      <A11yControl
                        as="span"
                        onClick={(e) => {
                          e.stopPropagation();
                          actions.removeDockSlot(k);
                        }}
                        aria-label={"Remove " + k}
                        style={{
                          position: "absolute",
                          right: "3px",
                          top: "3px",
                          width: "24px",
                          height: "24px",
                          borderRadius: "12px",
                          background: V.err,
                          color: ink(V.err, [V.bg, V.ink]),
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-body, 13px)",
                            lineHeight: "1.2",
                            family: t.dfont,
                          }),
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                      >
                        &minus;
                      </A11yControl>
                    ) : null}
                  </A11yControl>
                );
              })}
              {state.cEdit ? (
                <A11yControl
                  onClick={actions.addSlot}
                  aria-label="Add slot"
                  style={{
                    flex: "0 0 " + (C.wide ? 84 : 56) + "px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: V.surf,
                    border: "2px dashed " + V.outv,
                    color: V.ink2,
                    cursor: "pointer",
                    borderRadius: "0 999px 999px 0",
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-xlarge, 24px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                  }}
                >
                  +
                </A11yControl>
              ) : null}
            </div>
          </>
        ) : (
          <ScreenBody as="div" />
        )}
      </main>

      <footer
        aria-label="Console Status"
        style={{
          position: "absolute",
          left: C.rail + C.gap + "px",
          right: C.gap + "px",
          bottom: C.gap + "px",
          height: C.foot + "px",
          display: "flex",
          gap: C.gap + "px",
          opacity: 1,
          zIndex: 2,
        }}
      >
        <KInteractive
          as="button"
          onClick={() =>
            actions.toggleTelemetryPaused
              ? actions.toggleTelemetryPaused()
              : actions.toggleSetting("telemetryPaused")
          }
          aria-pressed={telemetryPaused}
          label={
            telemetryPaused ? "Resume live telemetry" : "Pause live telemetry"
          }
          title={
            telemetryPaused ? "Resume live telemetry" : "Pause live telemetry"
          }
          style={{
            flex: "none",
            height: "100%",
            minWidth: (C.wide ? 82 : 64) + "px",
            padding: "0 " + (C.wide ? 10 : 8) + "px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            border: "none",
            borderRadius: "0",
            background: telemetryPaused ? V.pri : V.sec2,
            color: ink(telemetryPaused ? V.pri : V.sec2, [
              V.bg,
              V.onpri,
              V.onsec,
              V.ink,
            ]),
            cursor: "pointer",
            font: "700 " + (C.wide ? 10 : 9) + "px/1 " + t.dfont,
            letterSpacing: ".1em",
            textTransform: "uppercase",
            whiteSpace: "nowrap",
          }}
        >
          <Icon
            name={telemetryPaused ? "play" : "pause"}
            size={C.wide ? 12 : 10}
          />
          <span>{telemetryPaused ? "RESUME" : "PAUSE"}</span>
        </KInteractive>
        <ConsoleFooterTelemetry
          cReason={state.cReason}
          isAdvanced={isAdvanced}
          paused={telemetryPaused}
          V={V}
          t={t}
          C={C}
        />
      </footer>

      {state.cEdit ? (
        <>
          <A11yControl
            onClick={actions.endEdit}
            aria-label="Cancel edit"
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,.66)",
              zIndex: V.z?.overlay ?? "var(--ktheme-z-overlay, 100)",
            }}
          />
          <div
            style={{
              position: "absolute",
              left: C.rail + C.gap + "px",
              right: C.gap + "px",
              bottom: C.foot + C.dock + C.gap * 3 + "px",
              zIndex: V.z?.popover ?? "var(--ktheme-z-popover, 600)",
              display: "flex",
              alignItems: "center",
              gap: "12px",
              height: "44px",
              padding: "0 14px",
              background: V.surf,
              color: V.ink2,
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".12em",
            }}
          >
            <span>DOCK EDIT — MINUS REMOVES, PLUS ADDS</span>
            <A11yControl
              as="span"
              onClick={actions.endEdit}
              aria-label="Finish editing dock"
              style={{
                marginLeft: "auto",
                height: "44px",
                display: "flex",
                alignItems: "center",
                padding: "5px 16px",
                background: V.pri,
                color: ink(V.pri, [V.bg, V.onpri, V.ink]),
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".16em",
                cursor: "pointer",
              }}
            >
              DONE
            </A11yControl>
          </div>
        </>
      ) : null}
    </div>
  );
}

function buildConsoleNav({
  state,
  actions,
  V,
  t,
  C,
  ink,
  motion,
  reducedMotion,
  railFit,
}) {
  const hs =
    railFit?.navHs ||
    (C.wide
      ? [94, 56, 70, 46, 58, 46, 52, 46]
      : [58, 46, 52, 46, 48, 46, 50, 46]);
  const tint = [V.sec2, V.surf2, V.sec, V.surf2, V.sec2, V.sec, V.surf2, V.sec];
  const isReduced = reducedMotion ?? motion?.reducedMotion ?? false;
  // Nav transition runs on the contracted STANDARD settle/press tokens from
  // docs/shared/motionContracts.js and collapses to "none" under reducedMotionPolicy.spatial.
  const navTransition = isReduced
    ? "none"
    : motion?.transition
      ? motion.transition(
          "background",
          "var(--ktheme-motion-duration-fast, " + CONTRACT_PRESS_DURATION + ")",
          "var(--ktheme-motion-easing, " + CONTRACT_SETTLE_EASING + ")"
        )
      : `background var(--ktheme-motion-duration-fast, ${CONTRACT_PRESS_DURATION}) var(--ktheme-motion-easing, ${CONTRACT_SETTLE_EASING})`;
  const items = NAV_ALL.map((n, i) => {
    const on = navActive(state.screen, n.id, NAV_ALL_IDS);
    const bg =
      state.cFlash === n.id ? V.priC : on ? V.pri : tint[i % tint.length];
    const fg = ink(bg, [V.bg, V.onpri, V.ink]);
    return {
      label: n.label,
      code: "0" + (i + 1) + "-" + (4471 + i * 17),
      pick: () => actions.cTap(n.id),
      on,
      sOn: false,
      codeStyle: {
        position: "absolute",
        left: "8px",
        top: "5px",
        ...createTypographyStyle({
          weight: "500",
          size: "var(--ktheme-font-size-micro, 10px)",
          lineHeight: "1",
          family: t.font,
        }),
        color: ink(bg, [V.bg, V.ink]),
      },
      style: {
        position: "relative",
        flex: "none",
        boxSizing: "border-box",
        borderTop: "none",
        borderRight: "none",
        borderBottom: "none",
        borderLeft: on ? "4px solid " + fg : "none",
        height: hs[i % hs.length] + "px",
        width: C.rail + "px",
        marginLeft: 0,
        background: bg,
        color: fg,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "flex-end",
        padding: "0 8px 5px 0",
        cursor: "pointer",
        font: "700 " + (C.wide ? 11 : 10) + "px/1 " + t.dfont,
        letterSpacing: ".1em",
        transition: navTransition,
      },
    };
  });
  const at = items.findIndex((x) => x.on);
  const subActive = subView(state, state.screen);
  const sub = (CSUB[state.screen] || []).map(([label, code]) => {
    const sOn = subActive === label;
    const sbg = sOn ? V.sec : V.surf2;
    const sfg = ink(sbg, [V.ink, V.bg]);
    return {
      label,
      code,
      on: false,
      sOn,
      pick: () => setSub(actions, state.screen, label),
      codeStyle: {
        position: "absolute",
        left: "7px",
        top: "4px",
        ...createTypographyStyle({
          weight: "500",
          size: "var(--ktheme-font-size-micro, 10px)",
          lineHeight: "1",
          family: t.font,
        }),
        color: ink(sbg, [V.ink2, V.bg]),
      },
      style: {
        position: "relative",
        flex: "none",
        boxSizing: "border-box",
        borderTop: "none",
        borderRight: "none",
        borderBottom: "none",
        borderLeft: sOn ? "3px solid " + sfg : "none",
        height: (railFit?.subH || (C.wide ? 34 : 30)) + "px",
        width: C.rail - 26 + "px",
        marginLeft: "26px",
        background: sbg,
        color: sfg,
        display: "flex",
        alignItems: "flex-end",
        justifyContent: "flex-end",
        padding: "0 7px 4px 0",
        cursor: "pointer",
        ...createTypographyStyle({
          weight: "700",
          size: "var(--ktheme-font-size-micro, 10px)",
          lineHeight: "1",
          family: t.dfont,
        }),
        letterSpacing: ".08em",
      },
    };
  });
  if (at >= 0 && sub.length) items.splice(at + 1, 0, ...sub);
  return items.concat([
    {
      label: "",
      code: "",
      pick: () => {},
      on: false,
      codeStyle: { display: "none" },
      style: {
        // Absorbs whatever slack the fit left; never the reason the rail
        // overflows (it used to be a fixed 26px on top of a full column).
        flex: "1 1 auto",
        minHeight: "0px",
        width: C.rail + "px",
        background: V.outv,
        borderRadius: "0 0 0 " + C.rad + "px",
        marginTop: "auto",
      },
    },
  ]);
}

// Ported from the `consoleScene` block: the parallax world view, region
// readout, movement pad and fly controls that only appear on the Sweep
// Console pack's 3D View screen (cond === "normal").
const ConsoleScene = memo(function ConsoleScene() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { cHdg, cPitch, cDrag } = useInteraction();
  const { V, t, C, ink } = useTheme();
  const motion = useMotionTokens();
  const prefersReducedMotion = usePrefersReducedMotion();
  const reducedMotion = motion?.reducedMotion ?? prefersReducedMotion;
  const isAdvanced = state.prefs?.telemetryVerbosity === "advanced";

  const cfScene = {
    position: "absolute",
    left: 0,
    top: 0,
    right: 0,
    bottom: C.dock + C.gap + "px",
    borderRadius: C.rad + "px 0 0 0",
    overflow: "hidden",
    cursor: "grab",
    background:
      "linear-gradient(180deg," +
      V.sky1 +
      " 0%," +
      V.sky2 +
      " 46%," +
      V.gnd +
      " 46%," +
      V.gnd2 +
      " 100%)",
  };
  // Same literal as the floater hills (FloatersDesktop.jsx) and the vanilla
  // console hills: left + transform at .35s ease-out. The motion token
  // cannot express this — its duration is 300ms (pinned by splitTheme) and
  // transition() takes a single property, so the tokenised form ran the
  // hills at 300ms on `left` only while their vertical shift (translateY)
  // snapped instantly on pitch changes. ease-out IS the token easing
  // (cubic-bezier(0, 0, 0.58, 1)), so only duration + coverage change.
  const parallaxTransition =
    reducedMotion || cDrag
      ? "none"
      : "left .35s ease-out, transform .35s ease-out";
  // Two hill layers at two rates = real parallax, offsets bounded by
  // parShift to inside each layer's overhang (far 140% wide at -20%,
  // near 120% at -10%), so the scene can never expose a flat edge.
  const par = reducedMotion ? { x: 0, y: 0 } : parShift(cHdg, cPitch);
  const cfHillFar = {
    position: "absolute",
    left: "calc(-20% + " + (par.x * 0.45).toFixed(1) + "px)",
    bottom: "34%",
    width: "140%",
    height: "96px",
    background: V.surf,
    clipPath:
      "polygon(0 100%,14% 38%,31% 62%,52% 12%,74% 54%,100% 30%,100% 100%)",
    transform: "translateY(" + (par.y * 0.5).toFixed(1) + "px)",
    transition: parallaxTransition,
  };
  const cfHillNear = {
    position: "absolute",
    left: "calc(-10% + " + par.x.toFixed(1) + "px)",
    bottom: "37%",
    width: "120%",
    height: "70px",
    background: V.gnd2,
    opacity: 0.9,
    clipPath: "polygon(0 100%,18% 44%,44% 70%,68% 22%,100% 58%,100% 100%)",
    transform: "translateY(" + par.y.toFixed(1) + "px)",
    transition: parallaxTransition,
  };
  const palLight = !!resolvePalette(state.palette).light;
  // The console scene has one readout strip, so 3D View's CAM/GFX sub-views swap
  // what it reports rather than adding a second strip to the LCARS frame.
  const regionRead =
    state.screen === "3D View" && subView(state, "3D View") === "GFX"
      ? isAdvanced
        ? "GFX · DRAW " +
          state.prefs.draw.toUpperCase() +
          " · " +
          state.prefs.quality.toUpperCase() +
          " · " +
          state.prefs.fps.toUpperCase() +
          " · SHADOWS " +
          (state.toggles.shadows ? "ON" : "OFF") +
          " · " +
          (state.toggles.battery ? "SAVER" : "FULL")
        : "Graphics · View: " +
          state.prefs.draw +
          " · " +
          state.prefs.quality +
          " · " +
          state.prefs.fps +
          " · Shadows: " +
          (state.toggles.shadows ? "On" : "Off") +
          " · " +
          (state.toggles.battery ? "Saver" : "Full")
      : isAdvanced
        ? SIM_NAME.toUpperCase() +
          " · " +
          SIM_COORD.x +
          "," +
          SIM_COORD.y +
          "," +
          SIM_COORD.z +
          " · HDG " +
          String(Math.round(((cHdg % 360) + 360) % 360)).padStart(3, "0") +
          "° " +
          (cPitch > 2 ? "DN" : cPitch < -2 ? "UP" : "LVL")
        : SIM_NAME +
          " · Location: <" +
          SIM_COORD.x +
          ", " +
          SIM_COORD.y +
          ", " +
          SIM_COORD.z +
          "> · Facing: " +
          String(Math.round(((cHdg % 360) + 360) % 360)).padStart(3, "0") +
          "° (" +
          (cPitch > 2 ? "Down" : cPitch < -2 ? "Up" : "Level") +
          ")";

  return (
    <div
      onMouseDown={actions.sceneDown}
      onMouseMove={actions.sceneMove}
      onMouseUp={actions.sceneUp}
      onMouseLeave={actions.sceneUp}
      style={cfScene}
    >
      <div style={cfHillFar} />
      <div style={cfHillNear} />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "55%",
          width: "14px",
          height: "34px",
          marginLeft: "-7px",
          background: V.pri,
          borderRadius: "7px",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "55%",
          width: "62px",
          height: "10px",
          margin: "26px 0 0 -31px",
          background: "rgba(0,0,0,.36)",
          borderRadius: "50%",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: (C.wide ? 28 : 16) + "px",
          top: "16px",
          display: "flex",
          alignItems: "center",
          height: "26px",
          padding: "0 12px",
          // Light palettes put a near-white sky behind this chip, so the
          // chip inverts (ink ground, bg text) to stay readable.
          background: palLight ? V.ink : V.surf,
          color: palLight ? V.bg : V.ink2,
          font: "500 " + (C.wide ? 12 : 10) + "px/1 " + t.font,
          letterSpacing: ".08em",
          borderLeft: "6px solid " + V.sec2,
          maxWidth: "calc(100% - 32px)",
          whiteSpace: "nowrap",
          overflow: "hidden",
        }}
      >
        {regionRead}
      </div>

      {state.cPad ? (
        <div
          style={{
            position: "absolute",
            left: (C.wide ? 24 : 14) + "px",
            bottom: (C.wide ? 24 : 14) + "px",
            display: "flex",
            alignItems: "flex-start",
            gap: C.gap + "px",
          }}
        >
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3," + (C.wide ? 52 : 46) + "px)",
              gridTemplateRows: "repeat(3," + (C.wide ? 52 : 46) + "px)",
              gap: C.gap + "px",
            }}
          >
            {CPAD.map((p, i) => {
              if (!p.k)
                return (
                  <div
                    key={i}
                    style={{ background: "transparent", pointerEvents: "none" }}
                  />
                );
              const active = p.k === "cam" ? false : state.cHeld === p.k;
              // Light palettes: surf2 sits a shade off the pale sky/ground
              // and the pad washed out — sec2 is the saturated frame tint.
              const base = p.k === "cam" ? V.sec : palLight ? V.sec2 : V.surf2;
              const bg = active ? V.pri : base;
              return (
                <div
                  key={i}
                  onMouseDown={() => actions.cHold(p.k)}
                  onMouseUp={() => actions.cHold("")}
                  onMouseLeave={() => actions.cHold("")}
                  role="button"
                  tabIndex={0}
                  aria-label={
                    p.k === "cam"
                      ? state.cCam === "ORBIT"
                        ? "Orbit Camera"
                        : "Mouse Camera"
                      : p.k
                  }
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.cHold(p.k);
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.cHold("");
                    }
                  }}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "2px",
                    cursor: "pointer",
                    background: bg,
                    color: ink(bg, [V.bg, V.onpri, V.ink]),
                    borderRadius: CPADR[i] || "0",
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".08em",
                  }}
                >
                  {p.icon ? <Icon name={p.icon} size={19} /> : null}
                  {p.k === "cam" ? (
                    <span>{state.cCam === "ORBIT" ? "ORBIT" : "MOUSE"}</span>
                  ) : null}
                </div>
              );
            })}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {(() => {
              const mk = (on, bg) => ({
                width: (C.wide ? 60 : 52) + "px",
                height: (C.wide ? 44 : 46) + "px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                background: on ? V.pri : bg,
                color: ink(on ? V.pri : bg, [V.bg, V.onpri, V.ink]),
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".14em",
              });
              return (
                <>
                  <div
                    onMouseDown={actions.flyUpDown}
                    onMouseUp={actions.flyRelease}
                    onMouseLeave={actions.flyRelease}
                    role="button"
                    tabIndex={0}
                    aria-label="Fly Up"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.flyUpDown();
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.flyRelease();
                      }
                    }}
                    style={{
                      ...mk(state.cHeld === "up", V.sec),
                      borderRadius: "0 " + C.rad + "px 0 0",
                    }}
                  >
                    UP
                  </div>
                  <div
                    onMouseDown={actions.flyDnDown}
                    onMouseUp={actions.flyRelease}
                    onMouseLeave={actions.flyRelease}
                    role="button"
                    tabIndex={0}
                    aria-label="Fly Down"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.flyDnDown();
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.flyRelease();
                      }
                    }}
                    style={mk(state.cHeld === "dn", V.sec)}
                  >
                    DN
                  </div>
                  <A11yControl
                    onClick={actions.toggleRun}
                    aria-label="Toggle run"
                    style={mk(state.cRun, palLight ? V.sec : V.surf2)}
                  >
                    RUN
                  </A11yControl>
                  <A11yControl
                    onClick={actions.togglePad}
                    aria-label="Hide move pad"
                    style={{
                      ...mk(false, V.sec2),
                      borderRadius: "0 0 " + C.rad + "px 0",
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                    }}
                  >
                    HIDE
                  </A11yControl>
                </>
              );
            })()}
          </div>
        </div>
      ) : (
        <A11yControl
          onClick={actions.togglePad}
          aria-label="Show move pad"
          style={{
            position: "absolute",
            left: (C.wide ? 24 : 14) + "px",
            bottom: (C.wide ? 24 : 14) + "px",
            display: "flex",
            alignItems: "center",
            height: "44px",
            padding: "0 14px",
            background: V.surf2,
            color: ink(V.surf2, [V.ink, V.bg]),
            cursor: "pointer",
            borderLeft: "6px solid " + V.sec2,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".16em",
          }}
        >
          MOVE PAD
        </A11yControl>
      )}

      <div
        data-testid="console-camera-pad"
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        style={{
          position: "absolute",
          right: (C.wide ? 24 : 14) + "px",
          bottom: (C.wide ? 24 : 14) + "px",
          padding: "6px",
          background: palLight ? V.ink : V.surf,
          border: "1px solid " + V.outv,
          borderRadius: V.rp || V.rs,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "4px",
        }}
      >
        <span
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".12em",
            color: palLight ? V.bg : V.ink2,
          }}
        >
          CAM
        </span>
        <DirectionalPad
          buttonSize={C.wide ? "32px" : "28px"}
          iconSize={14}
          gap={C.gap + "px"}
          groupLabel="Console camera orbit controls"
          testIdPrefix="console-camera"
          onUp={() => actions.orbitCamera?.(0, -10)}
          onDown={() => actions.orbitCamera?.(0, 10)}
          onLeft={() => actions.orbitCamera?.(-15, 0)}
          onRight={() => actions.orbitCamera?.(15, 0)}
          onReset={() => actions.resetCamera?.()}
          labels={{
            up: "Orbit camera up",
            down: "Orbit camera down",
            left: "Orbit camera left",
            right: "Orbit camera right",
            reset: "Reset camera",
          }}
        />
      </div>
    </div>
  );
});
