import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import KInteractive from "./KInteractive.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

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
      {NAV_ALL.map((n) => {
        const active = navActive(state.screen, n.id);
        return (
          <KInteractive
            as="button"
            key={n.id}
            label={n.label}
            aria-current={active ? "page" : undefined}
            onClick={() => actions.setScreen(n.id)}
            style={{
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
