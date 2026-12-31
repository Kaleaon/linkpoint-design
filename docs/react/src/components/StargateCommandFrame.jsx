import { useRef } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { useTelemetryTick } from "../hooks/useTelemetryTick.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { NAV_ALL, NAV_ALL_IDS, HEAD } from "../data/content.js";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import { navActive } from "../theme/look.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import ScreenBody from "./ScreenBody.jsx";
import StargateChevronStrip from "./StargateChevronStrip.jsx";

const SIM_NAME = "Heliotrope";
const FRAME_CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))";
const ITEM_CHAMFER_CLIP =
  "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))";

export default function StargateCommandFrame() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, d, ink } = useTheme();
  const { openThemeStudio } = useShell();
  const tick = useTelemetryTick();
  const reducedMotion = usePrefersReducedMotion();
  const dockRefs = useRef([]);

  const wide = (d?.w || 412) >= 700;
  const isAdvanced = state.prefs?.telemetryVerbosity === "advanced";
  const L = resolveLayout(state.layout);
  const P = resolvePalette(state.palette);
  const headMap = HEAD(L.name, P.name, {
    cleared: state.cacheCleared,
    limit: state.prefs?.cacheLimit,
    loc: state.prefs?.cacheLoc,
  });

  const screenTitle =
    state.screen === "3D View"
      ? SIM_NAME
      : (headMap[state.screen] || [state.screen, ""])[0];

  const telemetryReadout = isAdvanced
    ? `SIM ${(21.4 + (tick % 13) * 0.1).toFixed(1)}MS · PING ${
        24 + (tick % 19)
      }MS · FPS ${58 - (tick % 5)}`
    : `${SIM_NAME} · Response: Good · FPS ${58 - (tick % 5)}`;

  const handleDockKeyDown = (index, e) => {
    let nextIndex = null;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % NAV_ALL.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + NAV_ALL.length) % NAV_ALL.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = NAV_ALL.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const target = dockRefs.current[nextIndex];
      if (target) target.focus();
    }
  };

  return (
    <div
      data-testid="stargate-command-frame"
      data-chrome-profile="STARGATE_COMMAND"
      style={{
        position: "relative",
        flex: 1,
        width: "100%",
        height: "100%",
        minWidth: 0,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        gap: wide ? "8px" : "6px",
        padding: wide ? "8px" : "6px",
        boxSizing: "border-box",
        overflow: "hidden",
        background: V.bg,
        color: V.ink,
      }}
    >
      <header
        aria-label="Stargate Command Telemetry"
        data-testid="stargate-telemetry-header"
        style={{
          flex: "none",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          padding: wide ? "8px 12px" : "6px 8px",
          background: V.surf,
          border: "1px solid " + V.pri,
          borderRadius: "0px",
          clipPath: FRAME_CHAMFER_CLIP,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minWidth: 0,
          }}
        >
          <span
            data-testid="stargate-plate"
            style={{
              flex: "none",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              height: "28px",
              padding: "0 8px",
              background: V.pri,
              color: ink(V.pri, [V.onpri, V.bg, V.ink]),
              borderRadius: "0px",
              clipPath: ITEM_CHAMFER_CLIP,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".14em",
              textTransform: "uppercase",
              whiteSpace: "nowrap",
            }}
          >
            SGC-07
          </span>

          <div
            style={{
              flex: 1,
              minWidth: 0,
              display: "flex",
              flexDirection: "column",
              gap: "2px",
            }}
          >
            <div
              data-testid="stargate-screen-title"
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: wide ? "16px" : "14px",
                  lineHeight: "1.1",
                  family: t.dfont,
                }),
                letterSpacing: ".1em",
                textTransform: "uppercase",
                color: V.ink,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {screenTitle}
            </div>
            <div
              data-testid="stargate-sim-telemetry"
              style={{
                ...createTypographyStyle({
                  weight: "500",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.1",
                  family: t.font,
                }),
                letterSpacing: ".06em",
                color: V.ink2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {telemetryReadout}
            </div>
          </div>

          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            style={{
              flex: "none",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "4px",
              minWidth: "44px",
              minHeight: "44px",
              padding: "0 10px",
              background: V.sec,
              color: ink(V.sec, [V.onsec, V.bg, V.ink]),
              border: "1px solid " + V.sec,
              borderRadius: V.rs,
              clipPath: ITEM_CHAMFER_CLIP,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".1em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">◈</span>
            <span>{wide ? "THEME" : "UI"}</span>
          </KInteractive>
        </div>

        <StargateChevronStrip tick={tick} />
      </header>

      <div
        data-testid="stargate-viewport"
        style={{
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: V.surf,
          border: "1px solid " + V.pri,
          borderRadius: "0px",
          clipPath: FRAME_CHAMFER_CLIP,
        }}
      >
        <ScreenBody />
      </div>

      <nav
        aria-label="Stargate Tactical Navigation"
        data-testid="stargate-tactical-dock"
        style={{
          flex: "none",
          display: "grid",
          gridTemplateColumns: `repeat(${NAV_ALL.length}, minmax(0, 1fr))`,
          gap: wide ? "6px" : "4px",
          padding: wide ? "6px 8px" : "4px 6px",
          background: V.surf,
          border: "1px solid " + V.pri,
          borderRadius: "0px",
          clipPath: FRAME_CHAMFER_CLIP,
          overflow: "hidden",
        }}
      >
        {NAV_ALL.map((item, index) => {
          const active = navActive(state.screen, item.id, NAV_ALL_IDS);
          const bg = active ? V.pri : V.surf2;
          const color = active
            ? ink(V.pri, [V.onpri, V.bg, V.ink])
            : ink(V.surf2, [V.ink, V.bg]);

          return (
            <KInteractive
              key={item.id}
              ref={(el) => {
                dockRefs.current[index] = el;
              }}
              as="button"
              onClick={() => actions.setScreen(item.id)}
              onKeyDown={(e) => handleDockKeyDown(index, e)}
              label={item.fullLabel || item.label}
              aria-current={active ? "page" : undefined}
              data-dock-item={item.id}
              style={{
                display: "flex",
                flexDirection: wide ? "row" : "column",
                alignItems: "center",
                justifyContent: "center",
                gap: wide ? "6px" : "3px",
                minWidth: 0,
                minHeight: "48px",
                padding: wide ? "6px 8px" : "4px 2px",
                background: bg,
                color,
                border: "1px solid " + (active ? V.pri : V.outv),
                borderRadius: "0px",
                clipPath: ITEM_CHAMFER_CLIP,
                cursor: "pointer",
                overflow: "hidden",
                transition: reducedMotion
                  ? "none"
                  : "background-color 150ms ease, color 150ms ease, border-color 150ms ease",
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".08em",
                textTransform: "uppercase",
              }}
            >
              <Icon name={item.icon} size={wide ? 17 : 16} />
              <span
                style={{
                  maxWidth: "100%",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  font: "inherit",
                  letterSpacing: "inherit",
                }}
              >
                {item.label}
              </span>
            </KInteractive>
          );
        })}
      </nav>
    </div>
  );
}
