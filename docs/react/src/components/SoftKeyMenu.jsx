import { useApp } from "../context/AppContext.jsx";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import { NAV_ALL, formatBadge, badgeAria } from "../data/content.js";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

// D237 (F1 piece 3a): the LSK destination menu — all 12 destinations in
// nav order, current screen marked. A dialog cannot carry it (both
// renderers' dialog buttons are toast-only by design), so it is its own
// sheet on the portal, which gives Escape + focus trap + return focus
// for free. Mirrors the vanilla sheet (docs/index.html) row for row.
export default function SoftKeyMenu() {
  const { state, actions } = useApp();
  const { V, t } = useThemeTokens();
  if (!state.softKeyMenu) return null;
  return (
    <AccessibleDialogPortal
      isOpen={state.softKeyMenu}
      onClose={actions.closeSoftKeyMenu}
      ariaLabelledby="skm-title"
      ariaDescribedby="skm-desc"
    >
      <div
        data-softkey-menu
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 999,
          background: "rgba(0,0,0,.62)",
          display: "flex",
          alignItems: "flex-end",
        }}
      >
        <div
          style={{
            width: "100%",
            maxHeight: "82%",
            overflowY: "auto",
            background: V.surf,
            borderTop: "1px solid " + V.pri,
            borderRadius: V.rl + " " + V.rl + " 0 0",
            padding: "18px 16px 22px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              marginBottom: "10px",
            }}
          >
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              GO TO
            </span>
            <span
              onClick={actions.closeSoftKeyMenu}
              role="button"
              tabIndex={0}
              aria-label="Close destination menu"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeSoftKeyMenu();
                }
              }}
              style={{
                position: "relative",
                font: "400 11px/1 " + t.font,
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              CLOSE
            </span>
          </div>
          <div
            id="skm-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            All screens
          </div>
          <div
            id="skm-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            D-pad moves · Center selects · RSK closes
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              marginTop: "14px",
            }}
          >
            {NAV_ALL.map((n) => {
              const current = n.id === state.screen;
              return (
                <div
                  key={n.id}
                  data-dest={n.id}
                  onClick={() => {
                    actions.closeSoftKeyMenu();
                    actions.setScreen(n.id);
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={"Go to " + badgeAria(n.id, n.badge)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.closeSoftKeyMenu();
                      actions.setScreen(n.id);
                    }
                  }}
                  style={{
                    flex: "none",
                    display: "flex",
                    alignItems: "center",
                    minHeight: "44px",
                    padding: "0 12px",
                    border: "1px solid " + (current ? V.pri : V.outv),
                    borderRadius: V.rs,
                    font: "600 12px/1 " + t.font,
                    letterSpacing: ".14em",
                    color: current ? V.pri : V.ink,
                    cursor: "pointer",
                    background: current
                      ? "rgba(108,255,154,.08)"
                      : "transparent",
                  }}
                >
                  <span>{n.id + (current ? " · CURRENT" : "")}</span>
                  {n.badge ? (
                    <span
                      aria-hidden="true"
                      style={{
                        marginLeft: "auto",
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
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
