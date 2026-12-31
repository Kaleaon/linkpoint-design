import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isTiles` <sc-if> block — Metro's bottom tile strip.
export default function TileNav() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, nav } = useTheme();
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

  useEffect(() => {
    if (nav !== "tiles" || activeIndex < 0) return;
    const el = buttonRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({
        behavior: reducedMotion ? "instant" : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [state.screen, activeIndex, reducedMotion, nav]);

  if (nav !== "tiles") return null;

  const handleKeyDown = (index, e) => {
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
      setFocusedIndex(nextIndex);
      buttonRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <nav
      aria-label="Tile Navigation"
      style={{
        flex: "none",
        display: "flex",
        gap: "3px",
        background: V.bg,
        padding: "3px",
        overflowX: "auto",
        overflowY: "hidden",
        scrollSnapType: "x proximity",
      }}
    >
      {NAV_ALL.map((n, index) => {
        const active = navActive(state.screen, n.id, NAV_ALL_IDS);
        const bg = active ? V.pri : V.surf;
        const fg = active ? V.onpri : V.ink;
        return (
          <KInteractive
            as="button"
            key={n.id}
            ref={(el) => {
              buttonRefs.current[index] = el;
            }}
            onClick={() => actions.setScreen(n.id)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onFocus={() => setFocusedIndex(index)}
            label={"Go to " + n.id}
            aria-current={active ? "page" : undefined}
            tabIndex={index === focusedIndex ? 0 : -1}
            style={{
              flex: "0 0 auto",
              minWidth: "68px",
              scrollSnapAlign: "start",
              height: "64px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "8px",
              cursor: "pointer",
              background: bg,
              color: fg,
              borderRadius: V.navr ?? V.rs ?? "0px",
              boxShadow: active ? "inset 0 0 0 2px " + V.onpri : "none",
              transition: reducedMotion ? "none" : "background .15s ease",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <Icon name={n.icon} size={18} />
              {n.badge ? (
                <span
                  style={{
                    minWidth: "16px",
                    height: "16px",
                    padding: "0 4px",
                    background: active ? V.onpri : V.bdg || V.pri,
                    color: active ? V.pri : V.onbdg || "#ffffff",
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    textAlign: "center",
                    borderRadius: V.rBadge ?? "var(--ktheme-r-badge, 0px)",
                  }}
                >
                  {n.badge}
                </span>
              ) : active ? (
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius:
                      V.rIndicator ?? "var(--ktheme-r-indicator, 0px)",
                    background: fg,
                  }}
                />
              ) : null}
            </div>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "300",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".02em",
                textTransform: "lowercase",
                whiteSpace: "nowrap",
              }}
            >
              {n.tile}
            </span>
          </KInteractive>
        );
      })}
    </nav>
  );
}
