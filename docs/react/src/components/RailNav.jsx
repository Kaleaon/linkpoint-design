import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, NAV_ALL_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isRail` <sc-if> block — the left rail (Navy Gold, Rule &
// Rail packs, or any pack on a split/tablet-width device).
export default function RailNav() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, nav, immersive } = useTheme();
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
      style={{
        flex: "none",
        width: "104px",
        background: V.surf,
        borderRight: "1px solid " + V.outv,
        display: "flex",
        flexDirection: "column",
        gap: "5px",
        padding: "12px 8px",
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
            size: "var(--ktheme-font-size-body, 13px)",
            lineHeight: "1.15",
            family: t.dfont,
          }),
          letterSpacing: ".2em",
          color: V.pri,
          padding: "2px 6px 14px",
        }}
      >
        LINK
        <br />
        POINT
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
              gap: "5px",
              padding: "10px 4px",
              cursor: "pointer",
              border: "none",
              borderRadius: V.navr,
              font: "inherit",
              color: active ? V.onpriC : V.ink2,
              background: active ? V.priC : "transparent",
              width: "100%",
            }}
          >
            <Icon name={n.icon} size={20} />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".1em",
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
