import { useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, formatBadge, badgeAria } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";

// Ported from the `isTiles` <sc-if> block — Metro's bottom tile strip.
export default function TileNav() {
  const { state, actions } = useApp();
  const { V, t, nav } = useTheme();

  // D228 (W16): the strip holds 12 tiles in a phone-width row — 559px of
  // min-content at 393px — so the last four sat out of view with no way to
  // reach them. The strip scrolls horizontally (D201 seg-strip precedent)
  // and the active tile scrolls into view on screen change — same idiom
  // as SegmentedTabs (D224): instant, minimal (nearest), guarded
  // scrollIntoView so jsdom (no scrollIntoView) cannot break the tests.
  // The hooks sit above the early return so the hook order holds when the
  // nav is not tiles; the effect no-ops then because no list rendered.
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector('[aria-pressed="true"]');
    if (active && typeof active.scrollIntoView === "function") {
      active.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
    }
  }, [state.screen, nav]);

  if (nav !== "tiles") return null;

  return (
    <nav
      ref={listRef}
      aria-label="Tile Navigation"
      style={{
        flex: "none",
        display: "flex",
        gap: "3px",
        background: V.bg,
        padding: "3px",
        overflowX: "auto",
        overflowY: "hidden",
      }}
    >
      {NAV_ALL.map((n) => {
        const active = navActive(state.screen, n.id);
        const bg = active ? V.pri : V.surf;
        const fg = active ? V.onpri : V.ink;
        return (
          <KInteractive
            as="button"
            key={n.id}
            onClick={() => actions.setScreen(n.id)}
            label={badgeAria("Go to " + n.id, n.badge)}
            aria-pressed={active}
            style={{
              flex: 1,
              height: "64px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "8px",
              cursor: "pointer",
              background: bg,
              color: fg,
              borderRadius: "0px",
              boxShadow: active ? "inset 0 0 0 2px " + V.onpri : "none",
              transition: "background .15s ease",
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
                    font: "700 9px/16px " + t.dfont,
                    textAlign: "center",
                    borderRadius: "0px",
                  }}
                >
                  {formatBadge(n.badge)}
                </span>
              ) : active ? (
                <span
                  style={{
                    width: "6px",
                    height: "6px",
                    borderRadius: "0px",
                    background: fg,
                  }}
                />
              ) : null}
            </div>
            <span
              style={{
                font: "300 11px/1 " + t.dfont,
                letterSpacing: ".02em",
                textTransform: "lowercase",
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
