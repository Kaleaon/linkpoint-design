import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isTiles` <sc-if> block — Metro's bottom tile strip.
export default function TileNav() {
  const { state, actions } = useApp();
  const { V, t, nav } = useTheme();
  const reducedMotion = usePrefersReducedMotion();
  if (nav !== "tiles") return null;

  return (
    <nav
      aria-label="Tile Navigation"
      style={{
        flex: "none",
        display: "flex",
        gap: "3px",
        background: V.bg,
        padding: "3px",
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
            label={"Go to " + n.id}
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
                    borderRadius: "0px",
                  }}
                >
                  {n.badge}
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
                ...createTypographyStyle({
                  weight: "300",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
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
