import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import { navActive } from "../theme/look.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import ScreenBody from "./ScreenBody.jsx";

const CHEVRON_COUNT = 7;

// Dedicated Stargate Command tactical console frame (STARGATE_COMMAND).
// Replaces LCARS ConsoleFrame for the `stargate` layout with a 7-chevron
// telemetry strip, angular chamfered command rail, and tactical viewport.
export default function StargateFrame() {
  const { state, actions } = useApp();
  const { V, t, d, ink } = useTheme();
  const { openThemeStudio } = useShell();
  const reducedMotion = usePrefersReducedMotion();
  const buttonRefs = useRef([]);

  const activeIndex = NAV_ALL.findIndex((n) =>
    navActive(state.screen, n.id, NAV_ALL_IDS)
  );
  const [focusedIndex, setFocusedIndex] = useState(
    activeIndex >= 0 ? activeIndex : 0
  );

  useEffect(() => {
    if (activeIndex >= 0) {
      setFocusedIndex(activeIndex);
    }
  }, [activeIndex]);

  const isWide = (d?.w ?? 393) >= 700;
  const activeChevron = activeIndex >= 0 ? activeIndex % CHEVRON_COUNT : 0;

  const handleKeyDown = (index, e) => {
    let nextIndex = null;
    if (e.key === "ArrowDown" || (!isWide && e.key === "ArrowRight")) {
      nextIndex = (index + 1) % NAV_ALL.length;
    } else if (e.key === "ArrowUp" || (!isWide && e.key === "ArrowLeft")) {
      nextIndex = (index - 1 + NAV_ALL.length) % NAV_ALL.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = NAV_ALL.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      setFocusedIndex(nextIndex);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      data-testid="stargate-console-frame"
      data-chrome-profile="STARGATE_COMMAND"
      style={{
        position: "relative",
        flex: 1,
        width: "100%",
        height: "100%",
        minHeight: 0,
        minWidth: 0,
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        background: V.bg,
        color: V.ink,
      }}
    >
      {/* 7-chevron telemetry strip */}
      <div
        data-testid="stargate-chevron-strip"
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
          padding: "6px 10px",
          background: V.surf,
          borderBottom: "2px solid " + (V.pri || V.outv),
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "4px",
            minWidth: 0,
          }}
        >
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont || t.font,
              }),
              letterSpacing: ".16em",
              textTransform: "uppercase",
              color: V.pri,
              marginRight: "6px",
              whiteSpace: "nowrap",
            }}
          >
            SGC // CHEVRON
          </span>
          <div
            aria-hidden="true"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "3px",
            }}
          >
            {Array.from({ length: CHEVRON_COUNT }, (_, idx) => {
              const locked = idx <= activeChevron;
              return (
                <span
                  key={idx}
                  data-chevron-index={idx + 1}
                  data-chevron-locked={locked ? "true" : "false"}
                  style={{
                    width: isWide ? "18px" : "12px",
                    height: "10px",
                    background: locked ? V.pri : V.surf2 || V.bg,
                    border: "1px solid " + (locked ? V.pri : V.outv),
                    clipPath: "polygon(0 0, 100% 0, 82% 100%, 18% 100%)",
                    transition: reducedMotion
                      ? "none"
                      : "background 150ms ease",
                  }}
                />
              );
            })}
          </div>
        </div>
        <KInteractive
          as="button"
          onClick={openThemeStudio}
          label="Open Theme Studio"
          title="Theme Studio"
          style={{
            flex: "none",
            minWidth: "44px",
            minHeight: "32px",
            padding: "0 10px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "4px",
            background: V.pri,
            color: ink ? ink(V.pri, [V.onpri, V.bg, V.ink]) : V.onpri,
            border: "1px solid " + V.pri,
            clipPath:
              "polygon(6px 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%, 0 6px)",
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont || t.font,
            }),
            letterSpacing: ".12em",
            textTransform: "uppercase",
          }}
        >
          <span aria-hidden="true">◈</span>
          <span>CHV-7</span>
        </KInteractive>
      </div>

      {/* Main tactical body + chamfered command dock */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          minWidth: 0,
          display: "flex",
          flexDirection: isWide ? "row" : "column",
          overflow: "hidden",
        }}
      >
        {isWide ? (
          <nav
            aria-label="Stargate Command Navigation"
            data-testid="stargate-command-nav"
            style={{
              flex: "none",
              width: "92px",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              padding: "8px 6px",
              background: V.surf,
              borderRight: "2px solid " + (V.pri || V.outv),
              overflowY: "auto",
              minHeight: 0,
            }}
          >
            {NAV_ALL.map((n, index) => {
              const active = navActive(state.screen, n.id, NAV_ALL_IDS);
              return (
                <KInteractive
                  as="button"
                  key={n.id}
                  ref={(el) => {
                    buttonRefs.current[index] = el;
                  }}
                  label={n.label}
                  aria-current={active ? "page" : undefined}
                  tabIndex={index === focusedIndex ? 0 : -1}
                  onClick={() => actions.setScreen(n.id)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onFocus={() => setFocusedIndex(index)}
                  style={{
                    flexShrink: 0,
                    minHeight: "44px",
                    padding: "6px 4px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "3px",
                    background: active ? V.pri : V.surf2 || V.bg,
                    color: active ? V.onpri : V.ink,
                    border: "1px solid " + (active ? V.pri : V.outv),
                    clipPath:
                      "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
                    cursor: "pointer",
                    transition: reducedMotion
                      ? "none"
                      : "background 150ms ease",
                  }}
                >
                  <Icon name={n.icon} size={17} />
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont || t.font,
                      }),
                      letterSpacing: ".08em",
                      textTransform: "uppercase",
                    }}
                  >
                    {n.label}
                  </span>
                </KInteractive>
              );
            })}
          </nav>
        ) : null}

        <div
          style={{
            flex: 1,
            minHeight: 0,
            minWidth: 0,
            display: "flex",
            overflow: "hidden",
            background: V.bg,
          }}
        >
          <ScreenBody />
        </div>

        {!isWide ? (
          <nav
            aria-label="Stargate Command Navigation"
            data-testid="stargate-command-nav"
            style={{
              flex: "none",
              display: "flex",
              gap: "4px",
              padding: "6px 6px calc(8px + env(safe-area-inset-bottom, 0px))",
              background: V.surf,
              borderTop: "2px solid " + (V.pri || V.outv),
              overflowX: "auto",
              overflowY: "hidden",
            }}
          >
            {NAV_ALL.map((n, index) => {
              const active = navActive(state.screen, n.id, NAV_ALL_IDS);
              return (
                <KInteractive
                  as="button"
                  key={n.id}
                  ref={(el) => {
                    buttonRefs.current[index] = el;
                  }}
                  label={n.label}
                  aria-current={active ? "page" : undefined}
                  tabIndex={index === focusedIndex ? 0 : -1}
                  onClick={() => actions.setScreen(n.id)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onFocus={() => setFocusedIndex(index)}
                  style={{
                    flex: "0 0 auto",
                    minWidth: "60px",
                    minHeight: "48px",
                    padding: "6px 8px",
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "3px",
                    background: active ? V.pri : V.surf2 || V.bg,
                    color: active ? V.onpri : V.ink,
                    border: "1px solid " + (active ? V.pri : V.outv),
                    clipPath:
                      "polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)",
                    cursor: "pointer",
                    transition: reducedMotion
                      ? "none"
                      : "background 150ms ease",
                  }}
                >
                  <Icon name={n.icon} size={17} />
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont || t.font,
                      }),
                      letterSpacing: ".08em",
                      textTransform: "uppercase",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {n.label}
                  </span>
                </KInteractive>
              );
            })}
          </nav>
        ) : null}
      </div>
    </div>
  );
}
