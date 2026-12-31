import { useEffect, useRef, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isRail` <sc-if> block — the left rail (Navy Gold, Rule &
// Rail packs, or any pack on a split/tablet-width device).
export default function RailNav() {
  const { state, actions } = useApp();
  const { V, t, nav, immersive, layoutId } = useTheme();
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

  if (nav !== "rail" || immersive) return null;

  const isCompact = (layoutId || state.layout) === "compact";

  const handleKeyDown = (index, e) => {
    let nextIndex = null;
    if (e.key === "ArrowDown") {
      nextIndex = (index + 1) % NAV_ALL.length;
    } else if (e.key === "ArrowUp") {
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
      aria-label="Rail Navigation"
      data-rail-mode={isCompact ? "compact" : "standard"}
      data-chrome-profile={isCompact ? "COMPACT_DOCK" : "LEFT_RAIL"}
      style={{
        flex: "none",
        width: isCompact ? "68px" : "104px",
        background: V.surf,
        borderRight: (isCompact ? "2px solid " : "1px solid ") + V.outv,
        display: "flex",
        flexDirection: "column",
        gap: isCompact ? "3px" : "5px",
        padding: isCompact ? "6px 4px" : "12px 8px",
        overflowY: "auto",
        minHeight: 0,
        maxHeight: "100%",
        overscrollBehavior: "contain",
      }}
    >
      <div
        style={{
          flexShrink: 0,
          ...createTypographyStyle({
            weight: "700",
            size: isCompact
              ? "var(--ktheme-font-size-small, 12px)"
              : "var(--ktheme-font-size-body, 13px)",
            lineHeight: "1.15",
            family: t.dfont,
          }),
          letterSpacing: isCompact ? ".12em" : ".2em",
          color: V.pri,
          textAlign: isCompact ? "center" : "left",
          padding: isCompact ? "4px 2px 8px" : "2px 6px 14px",
        }}
      >
        {isCompact ? (
          "LP"
        ) : (
          <>
            LINK
            <br />
            POINT
          </>
        )}
      </div>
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
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: isCompact ? "3px" : "5px",
              minHeight: isCompact ? "44px" : undefined,
              padding: isCompact ? "6px 2px" : "10px 4px",
              cursor: "pointer",
              border: "none",
              borderRadius: isCompact ? V.rs || "4px" : V.navr,
              font: "inherit",
              color: active ? V.onpriC : V.ink2,
              background: active ? V.priC : "transparent",
              boxShadow:
                isCompact && active ? "inset 2px 0 0 " + V.pri : undefined,
              width: "100%",
            }}
          >
            <Icon name={n.icon} size={isCompact ? 18 : 20} />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: isCompact ? ".04em" : ".1em",
              }}
            >
              {n.label}
            </span>
          </KInteractive>
        );
      })}
    </nav>
  );
}
