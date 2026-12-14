import { useApp } from "../context/AppContext.jsx";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import { DIALOGS } from "../theme/dialogs.js";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `dialog` computation + its <sc-if> block — the 6 SL
// "system moment" sheets (llDialog, Permissions, Inventory offer, Teleport
// lure, Pay L$, Region restart).
export default function SystemDialog() {
  const { state, actions } = useApp();
  const { V, t } = useThemeTokens();
  const dlg =
    state.dialog &&
    (typeof state.dialog === "object" ? state.dialog : DIALOGS[state.dialog]);

  if (!dlg) return null;

  const btnBase = {
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.font,
    }),
    letterSpacing: ".14em",
    color: V.ink,
    textAlign: "center",
    padding: "0 8px",
    cursor: "pointer",
  };

  return (
    <AccessibleDialogPortal
      isOpen={!!dlg}
      onClose={() =>
        actions.dispatchIntent("DIALOG_CLOSE", { dialogKey: state.dialog })
      }
      ariaLabelledby="dialog-title"
      ariaDescribedby="dialog-desc"
    >
      <div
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
            <Icon name={dlg.icon} size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              {dlg.kind}
            </span>
            <span
              onClick={() =>
                actions.dispatchIntent("DIALOG_CLOSE", {
                  dialogKey: state.dialog,
                })
              }
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.dispatchIntent("DIALOG_CLOSE", {
                    dialogKey: state.dialog,
                  });
                }
              }}
              style={{
                position: "relative",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              CLOSE
            </span>
          </div>
          <div
            id="dialog-title"
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.35",
                family: t.font,
              }),
              color: V.ink,
            }}
          >
            {dlg.title}
          </div>
          <div
            id="dialog-desc"
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.65",
                family: t.font,
              }),
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {dlg.body}
          </div>
          {dlg.meta ? (
            <div
              style={{
                marginTop: "10px",
                border: "1px dashed " + V.outv,
                borderRadius: V.rs,
                padding: "9px",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.6",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {dlg.meta}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              marginTop: "14px",
            }}
          >
            {/* Every button closes the sheet and posts a toast via central intent dispatch */}
            {dlg.buttons.map((b, i) => (
              <div
                key={i}
                data-primary={b.primary ? "true" : undefined}
                onClick={() => {
                  actions.dispatchIntent("DIALOG_ACTION", {
                    dialogKey: state.dialog,
                    actionId: b.label,
                    label: b.label,
                    title: dlg.title,
                  });
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.dispatchIntent("DIALOG_ACTION", {
                      dialogKey: state.dialog,
                      actionId: b.label,
                      label: b.label,
                      title: dlg.title,
                    });
                  }
                }}
                style={{
                  ...btnBase,
                  ...(b.primary
                    ? { background: V.pri, color: V.onpri, borderColor: V.pri }
                    : b.dim
                      ? { color: V.ink2 }
                      : null),
                }}
              >
                {b.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
