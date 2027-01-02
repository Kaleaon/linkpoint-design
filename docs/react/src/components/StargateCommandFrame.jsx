import { useRef } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { useTelemetryTick } from "../hooks/useTelemetryTick.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { NAV_ALL, NAV_ALL_IDS, HEAD } from "../data/content.js";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import { CHAMFER_MODES, chamferClipPath, navActive } from "../theme/look.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  STARGATE_HEADER_CHEVRON_MODE,
  STARGATE_TELEMETRY,
  formatTrapezoidChevronClipPath,
  resolveStargateHeaderAvailableWidth,
  resolveStargateHeaderChevronLayout,
} from "../../../shared/stargateTelemetry.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import ScreenBody from "./ScreenBody.jsx";
import StargateChevronStrip from "./StargateChevronStrip.jsx";

const SIM_NAME = "Heliotrope";
const RAIL_BASE_WIDTH_PX = 88;
const FRAME_CHAMFER_CLIP = chamferClipPath(
  "10px",
  CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
);
const ITEM_CHAMFER_CLIP = chamferClipPath(
  "6px",
  CHAMFER_MODES.SYMMETRIC_FOUR_CORNER
);
const LOCK_BAR_CLIP = formatTrapezoidChevronClipPath(
  STARGATE_TELEMETRY.notchTipInsetDp
);

export default function StargateCommandFrame() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, d, ink } = useTheme();
  const { openThemeStudio } = useShell();
  const tick = useTelemetryTick();
  const reducedMotion = usePrefersReducedMotion();
  const navRefs = useRef([]);

  const viewportWidth = d?.w || 412;
  const viewportHeight = d?.h || 892;
  const wide = viewportWidth >= 700;
  const isLargeType = Boolean(state.largeType || state.toggles?.largeType);
  const fontScale = isLargeType ? 1.38 : 1.0;
  const collapseHeaderToSingleLine = Boolean(
    isLargeType || state.dense || viewportHeight <= 600
  );

  const headerAvailableWidth = resolveStargateHeaderAvailableWidth({
    viewportWidth,
    useStartRail: wide,
    railWidth: RAIL_BASE_WIDTH_PX,
    dividerThickness: 2,
    fontScale,
  });
  const chevronLayout = resolveStargateHeaderChevronLayout({
    collapseHeaderToSingleLine,
    availableWidth: headerAvailableWidth,
    fontScale,
    telemetry: STARGATE_TELEMETRY,
  });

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

  const handleNavKeyDown = (index, e, isVertical) => {
    let nextIndex = null;
    if (isVertical ? e.key === "ArrowDown" : e.key === "ArrowRight") {
      nextIndex = (index + 1) % NAV_ALL.length;
    } else if (isVertical ? e.key === "ArrowUp" : e.key === "ArrowLeft") {
      nextIndex = (index - 1 + NAV_ALL.length) % NAV_ALL.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = NAV_ALL.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const target = navRefs.current[nextIndex];
      if (target) target.focus();
    }
  };

  const isFullRow =
    chevronLayout.mode === STARGATE_HEADER_CHEVRON_MODE.FULL_ROW;
  const isCompactInline =
    chevronLayout.mode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_INLINE;
  const isCompactHairline =
    chevronLayout.mode === STARGATE_HEADER_CHEVRON_MODE.COMPACT_HAIRLINE;

  const railWidthPx = Math.round(RAIL_BASE_WIDTH_PX * fontScale);

  const headerSection = (
    <header
      aria-label="Stargate Command Telemetry"
      data-testid="stargate-telemetry-header"
      data-header-chevron-mode={chevronLayout.mode}
      style={{
        flex: "none",
        display: "flex",
        flexDirection: "column",
        gap: isFullRow ? "6px" : "4px",
        padding: wide ? "8px 12px" : "6px 8px",
        background: V.surf,
        border: "1px solid " + V.pri,
        borderRadius: "0px",
        clipPath: FRAME_CHAMFER_CLIP,
      }}
    >
      {isCompactHairline ? (
        <StargateChevronStrip
          screen={state.screen}
          mode={chevronLayout.mode}
          stripWidth={chevronLayout.stripWidth}
          stripHeight={chevronLayout.stripHeight}
          showReadout
        />
      ) : null}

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
          {isFullRow ? (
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
          ) : null}
        </div>

        {isCompactInline ? (
          <StargateChevronStrip
            screen={state.screen}
            mode={chevronLayout.mode}
            stripWidth={chevronLayout.stripWidth}
            stripHeight={chevronLayout.stripHeight}
            showReadout
            readoutMaxWidth={chevronLayout.readoutMaxWidth}
          />
        ) : null}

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
            borderRadius: "0px",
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

      {isFullRow ? (
        <StargateChevronStrip
          screen={state.screen}
          mode={chevronLayout.mode}
          stripWidth={chevronLayout.stripWidth}
          stripHeight={chevronLayout.stripHeight}
          showReadout
        />
      ) : null}
    </header>
  );

  const viewportSection = (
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
  );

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
        flexDirection: wide ? "row" : "column",
        gap: wide ? "8px" : "6px",
        padding: wide ? "8px" : "6px",
        boxSizing: "border-box",
        overflow: "hidden",
        background: V.bg,
        color: V.ink,
      }}
    >
      {wide ? (
        <>
          <nav
            aria-label="Stargate Tactical Navigation"
            data-testid="stargate-tactical-rail"
            style={{
              flex: "none",
              width: `${railWidthPx}px`,
              display: "flex",
              flexDirection: "column",
              alignItems: "stretch",
              gap: "6px",
              padding: "8px 6px",
              background: V.surf,
              border: "1px solid " + V.pri,
              borderRadius: "0px",
              clipPath: FRAME_CHAMFER_CLIP,
              overflowY: "auto",
              overflowX: "hidden",
              boxSizing: "border-box",
            }}
          >
            <div
              data-testid="stargate-rail-header"
              style={{
                flex: "none",
                textAlign: "center",
                padding: "2px 0",
                color: V.pri,
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.1",
                  family: t.dfont,
                }),
                letterSpacing: ".18em",
                textTransform: "uppercase",
                userSelect: "none",
              }}
            >
              SGC
            </div>
            <div
              aria-hidden="true"
              style={{
                flex: "none",
                height: "1px",
                background: V.outv,
                borderRadius: "0px",
              }}
            />
            {NAV_ALL.map((item, index) => {
              const active = navActive(state.screen, item.id, NAV_ALL_IDS);
              const bg = active ? V.pri : V.surf2;
              const color = active
                ? ink(V.pri, [V.onpri, V.bg, V.ink])
                : ink(V.surf2, [V.ink, V.bg]);
              const lockBarColor = active ? color : V.outv;

              return (
                <KInteractive
                  key={item.id}
                  ref={(el) => {
                    navRefs.current[index] = el;
                  }}
                  as="button"
                  onClick={() => actions.setScreen(item.id)}
                  onKeyDown={(e) => handleNavKeyDown(index, e, true)}
                  label={item.fullLabel || item.label}
                  aria-current={active ? "page" : undefined}
                  data-dock-item={item.id}
                  style={{
                    flex: "none",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "4px",
                    minWidth: "44px",
                    minHeight: "52px",
                    padding: "6px 4px",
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
                  <span
                    aria-hidden="true"
                    data-testid={`stargate-chevron-lock-${item.id}`}
                    data-lock-active={active ? "true" : "false"}
                    style={{
                      display: "block",
                      width: "26px",
                      height: "3px",
                      background: lockBarColor,
                      borderRadius: "0px",
                      clipPath: LOCK_BAR_CLIP,
                    }}
                  />
                  <Icon name={item.icon} size={17} />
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

          <div
            style={{
              flex: 1,
              minWidth: 0,
              minHeight: 0,
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            {headerSection}
            {viewportSection}
          </div>
        </>
      ) : (
        <>
          {headerSection}
          {viewportSection}
          <nav
            aria-label="Stargate Tactical Navigation"
            data-testid="stargate-tactical-dock"
            style={{
              flex: "none",
              display: "grid",
              gridTemplateColumns: `repeat(${NAV_ALL.length}, minmax(0, 1fr))`,
              gap: "4px",
              padding: "4px 6px",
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
                    navRefs.current[index] = el;
                  }}
                  as="button"
                  onClick={() => actions.setScreen(item.id)}
                  onKeyDown={(e) => handleNavKeyDown(index, e, false)}
                  label={item.fullLabel || item.label}
                  aria-current={active ? "page" : undefined}
                  data-dock-item={item.id}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "3px",
                    minWidth: 0,
                    minHeight: "48px",
                    padding: "4px 2px",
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
                  <Icon name={item.icon} size={16} />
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
        </>
      )}
    </div>
  );
}
