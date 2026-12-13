import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  MORE_CATEGORIES,
  SCREEN_REGISTRY,
} from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import KInteractive from "../components/KInteractive.jsx";
import FocusableScrollRegion from "../components/FocusableScrollRegion.jsx";
import { retroBevelRaised } from "../theme/look.js";

// Categorized More hub exposing all secondary and system workflows under
// plain-language headings while inheriting active theme tokens (V, t, LK).
export default function MoreHub() {
  const { state, actions } = useApp();
  const { V, t, LK, pad } = useTheme();
  const isRetroOs = state.layout === "retro_os";
  const isSharp = V.rs === "0px";
  const gap = LK?.gap || "12px";

  const hubScreens = SCREEN_REGISTRY.filter((s) => s.inMoreHub);

  const handleOpen = (entry) => {
    if (entry.id === "Search") {
      actions.openSearch("More", "SEARCH");
    } else {
      actions.setScreen(entry.id);
    }
  };

  return (
    <FocusableScrollRegion
      ariaLabel="More screens directory"
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        padding: pad,
        background: V.bg,
      }}
    >
      {MORE_CATEGORIES.map((category) => {
        const entries = hubScreens.filter((s) => s.category === category);
        if (!entries.length) return null;
        const headingId =
          "more-cat-" + category.toLowerCase().replace(/[^a-z0-9]+/g, "-");
        return (
          <section
            key={category}
            aria-labelledby={headingId}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "8px",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                paddingBottom: "4px",
                borderBottom: "1px solid " + V.outv,
              }}
            >
              <Heading
                id={headingId}
                level={2}
                style={{
                  margin: 0,
                  font: "700 11px/1.2 " + t.dfont,
                  letterSpacing: ".16em",
                  textTransform: "uppercase",
                  color: V.pri,
                }}
              >
                {category}
              </Heading>
              <span
                style={{
                  font: "500 10px/1 " + t.font,
                  color: V.ink2,
                }}
              >
                {entries.length}
              </span>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(156px, 1fr))",
                gap,
              }}
            >
              {entries.map((entry) => (
                <KInteractive
                  as="button"
                  key={entry.id}
                  label={entry.label}
                  onClick={() => handleOpen(entry)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minHeight: "56px",
                    padding: "10px 12px",
                    width: "100%",
                    textAlign: "left",
                    cursor: "pointer",
                    background: V.surf,
                    color: V.ink,
                    border: isRetroOs
                      ? "2px solid " + V.outv
                      : "1px solid " + V.outv,
                    borderRadius: isSharp || isRetroOs ? "0px" : V.rp,
                    ...(isRetroOs ? retroBevelRaised() : null),
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "none",
                      width: "32px",
                      height: "32px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: isSharp || isRetroOs ? "0px" : V.rs,
                      background: V.surf2 || V.bg,
                      color: V.pri,
                    }}
                  >
                    <Icon name={entry.icon} size={18} />
                  </span>
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      gap: "2px",
                    }}
                  >
                    <span
                      style={{
                        font: "600 13px/1.2 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {entry.label}
                    </span>
                    <span
                      style={{
                        font: "400 10.5px/1.25 " + t.font,
                        color: V.ink2,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {entry.description}
                    </span>
                  </span>
                </KInteractive>
              ))}
            </div>
          </section>
        );
      })}
    </FocusableScrollRegion>
  );
}
