import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, formatBadge, badgeAria } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";

// Ported from the `isRail` <sc-if> block — the left rail (Navy Gold, Rule &
// Rail packs, or any pack on a split/tablet-width device).
export default function RailNav() {
  const { state, actions } = useApp();
  const { V, t, nav, immersive } = useTheme();
  if (nav !== "rail" || immersive) return null;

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
      }}
    >
      <div
        style={{
          font: "700 13px/1.15 " + t.dfont,
          letterSpacing: ".2em",
          color: V.pri,
          padding: "2px 6px 14px",
        }}
      >
        LINK
        <br />
        POINT
      </div>
      {NAV_ALL.map((n) => {
        const active = navActive(state.screen, n.id);
        return (
          <KInteractive
            as="button"
            key={n.id}
            label={badgeAria(n.label, n.badge)}
            aria-pressed={active}
            onClick={() => actions.setScreen(n.id)}
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "5px",
              padding: "10px 4px",
              cursor: "pointer",
              borderRadius: V.navr,
              color: active ? V.onpriC : V.ink2,
              background: active ? V.priC : undefined,
              width: "100%",
              position: "relative",
            }}
          >
            <Icon name={n.icon} size={20} />
            <span
              style={{ font: "600 8.5px/1 " + t.font, letterSpacing: ".1em" }}
            >
              {n.label}
            </span>
            {n.badge ? (
              <span
                style={{
                  position: "absolute",
                  top: "2px",
                  right: "18%",
                  minWidth: "16px",
                  height: "16px",
                  padding: "0 4px",
                  borderRadius: "8px",
                  background: V.bdg,
                  color: V.onbdg,
                  font: "700 9px/16px " + t.font,
                  textAlign: "center",
                }}
              >
                {formatBadge(n.badge)}
              </span>
            ) : null}
          </KInteractive>
        );
      })}
    </nav>
  );
}
