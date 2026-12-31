import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import { navActive } from "../theme/look.js";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";

// Dedicated PSP XMB Cross Media Bar navigation (PSP_XMB).
// Replaces Metro TileNav for `psp_xmb` with rounded frosted icon medallions,
// silk-wave backdrop, dot-axis indicator, and layout font (t.font).
export default function XmbNav() {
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
    if (nav !== "xmb" || activeIndex < 0) return;
    const el = buttonRefs.current[activeIndex];
    if (el && typeof el.scrollIntoView === "function") {
      el.scrollIntoView({
        behavior: reducedMotion ? "instant" : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    }
  }, [state.screen, activeIndex, reducedMotion, nav]);

  if (nav !== "xmb") return null;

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
      aria-label="XMB Cross Media Navigation"
      data-testid="psp-xmb-nav"
      data-chrome-profile="PSP_XMB"
      style={{
        flex: "none",
        display: "flex",
        flexDirection: "column",
        gap: "6px",
        padding: "8px 10px calc(10px + env(safe-area-inset-bottom, 0px))",
        backgroundColor: V.surfaceContainerLow || V.surf,
        backgroundImage:
          "linear-gradient(135deg, rgba(255,255,255,.14) 0%, rgba(255,255,255,.02) 50%, rgba(255,255,255,.10) 100%)",
        borderTop: "1px solid " + (V.outv || "rgba(255,255,255,.22)"),
        backdropFilter: "blur(12px) saturate(135%)",
        WebkitBackdropFilter: "blur(12px) saturate(135%)",
        fontFamily: t.font,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          overflowX: "auto",
          overflowY: "hidden",
          scrollSnapType: "x proximity",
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
              onClick={() => actions.setScreen(n.id)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onFocus={() => setFocusedIndex(index)}
              label={"Go to " + n.id}
              aria-current={active ? "page" : undefined}
              tabIndex={index === focusedIndex ? 0 : -1}
              style={{
                flex: "0 0 auto",
                minWidth: "64px",
                minHeight: "56px",
                scrollSnapAlign: "center",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "4px",
                padding: "6px 10px",
                cursor: "pointer",
                borderRadius: V.navr || "14px",
                border: "1px solid " + (active ? V.pri : V.outv),
                background: active ? V.priC : "transparent",
                color: active ? V.onpriC : V.ink2,
                boxShadow: active
                  ? "0 4px 12px rgba(0,0,0,.22), inset 0 1px 0 rgba(255,255,255,.35)"
                  : "none",
                transition: reducedMotion
                  ? "none"
                  : "background 180ms ease, transform 180ms ease",
                transform:
                  active && !reducedMotion ? "translateY(-1px)" : undefined,
                position: "relative",
              }}
            >
              <Icon name={n.icon} size={20} />
              <span
                style={{
                  ...createTypographyStyle({
                    weight: active ? "600" : "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.1",
                    family: t.font,
                  }),
                  letterSpacing: ".04em",
                  whiteSpace: "nowrap",
                }}
              >
                {n.label}
              </span>
              {n.badge ? (
                <span
                  style={{
                    position: "absolute",
                    top: "4px",
                    right: "6px",
                    minWidth: "16px",
                    height: "16px",
                    padding: "0 4px",
                    borderRadius: V.rBadge ?? "var(--ktheme-r-badge, 8px)",
                    background: V.bdg || V.pri,
                    color: V.onbdg || V.onpri,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
                    textAlign: "center",
                  }}
                >
                  {n.badge}
                </span>
              ) : null}
            </KInteractive>
          );
        })}
      </div>
      {/* Horizontal dot-axis indicator */}
      <div
        aria-hidden="true"
        data-testid="psp-xmb-dot-axis"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: "5px",
        }}
      >
        {NAV_ALL.map((n, idx) => {
          const active = idx === activeIndex;
          return (
            <span
              key={n.id}
              style={{
                width: active ? "14px" : "5px",
                height: "5px",
                borderRadius: V.rIndicator ?? "var(--ktheme-r-indicator, 4px)",
                background: active ? V.pri : V.outv,
                transition: reducedMotion ? "none" : "width 180ms ease",
              }}
            />
          );
        })}
      </div>
    </nav>
  );
}
