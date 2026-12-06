import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import FormInput from "./FormInput.jsx";
import FormSwitch from "./FormSwitch.jsx";
import { LAYOUTS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import {
  BUG_REPORT_EMAIL,
  BUG_MAX_TITLE,
  BUG_MAX_NOTES,
  BUG_REDACTION_LINE,
  bugCanSaveSnapshot,
  bugReportSubject,
  bugReportBody,
  buildBugMailto,
  bugReportCanSend,
} from "../data/bugreport.js";

// D254 (M5 piece 1, item 8): the manual bug-report flow — Android
// BugReportUi.kt at main ("Report a Bug" panel + CrashDetectedDialog).
// A stateful flow modal like PaymentModal / UpdateModal, NOT a
// DIALOGS entry. Compose state: two fields + two attach toggles;
// sent state: the composed email with a real mailto: anchor — the
// user's mail app sends it, the mockup never claims to have sent
// mail itself. The transport is EMAIL (C3, Joe Dec 4 2026), never
// GitHub. The portal owns Escape, the focus trap and focus return;
// the bugSent effect below moves focus to the new step's
// data-primary button when the focused button unmounts on a step
// change (the vanilla focusBugPrimary twin). The scene figures are
// the mockup's sample scene (1,204 objects, 812 drawn).
export default function BugReportModal() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const {
    bugOpen,
    bugTitle,
    bugNotes,
    bugScene,
    bugSnap,
    bugSent,
    viewerVersion,
    loginGrid,
    layout,
    palette,
  } = state;

  const isOpen = !!bugOpen;
  const canSend = bugReportCanSend(bugTitle, bugNotes);
  // D255 (M5 piece 2): SAVE SNAPSHOT is Android's manual-panel submit
  // — it captures the composed report into the Captured Reports list
  // instead of sending mail, under Android's rule (title, or scene,
  // or snapshot). A secondary button, never data-primary: sending
  // mail stays the primary action.
  const canSave = bugCanSaveSnapshot(bugTitle, bugScene, bugSnap);

  const gridLabel =
    (actions.allGrids().find((g) => g.key === loginGrid) || {}).label ||
    "Agni (Main)";
  const layoutName = (LAYOUTS[layout] || {}).name || "Terminal";
  const paletteName = (PALETTES[palette] || {}).name || "Ink Terminal";
  const subject = bugReportSubject(bugTitle);
  const body = bugReportBody(
    bugTitle,
    bugNotes,
    bugScene,
    bugSnap,
    viewerVersion,
    gridLabel,
    layoutName,
    paletteName
  );
  const mailto = buildBugMailto(
    bugTitle,
    bugNotes,
    bugScene,
    bugSnap,
    viewerVersion,
    gridLabel,
    layoutName,
    paletteName
  );

  useEffect(() => {
    if (!isOpen) return;
    const schedule =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : (cb) => setTimeout(cb, 0);
    schedule(() => {
      const dlg =
        typeof document !== "undefined"
          ? document.querySelector("[data-bugreport-modal]")
          : null;
      if (!dlg) return;
      const primaryEl = dlg.querySelector('[data-primary="true"]');
      if (primaryEl && typeof primaryEl.focus === "function")
        primaryEl.focus();
    });
  }, [isOpen, bugSent]);

  if (!isOpen) return null;

  const btnBase = {
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    font: "700 11px/1 " + t.font,
    letterSpacing: ".14em",
    color: V.ink,
    textAlign: "center",
    padding: "0 8px",
    cursor: "pointer",
  };
  const btnStyle = (primary, disabled) => ({
    ...btnBase,
    ...(primary
      ? { background: V.pri, color: V.onpri, borderColor: V.pri }
      : null),
    ...(disabled ? { opacity: 0.5, cursor: "default" } : null),
  });
  const keyBtn = (text, onClick, primary, disabled, style) => (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      role="button"
      tabIndex={0}
      data-primary={primary ? "true" : undefined}
      aria-disabled={disabled ? "true" : undefined}
      style={style || btnStyle(primary, disabled)}
    >
      {text}
    </div>
  );
  const fieldLabel = {
    font: "600 10px/1.4 " + t.font,
    letterSpacing: ".2em",
    color: V.ink2,
    marginTop: "14px",
  };
  const inputStyle = {
    width: "100%",
    boxSizing: "border-box",
    height: "44px",
    padding: "0 8px",
    marginTop: "8px",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    background: V.bg,
    font: "400 12px/1 " + t.font,
    color: V.ink,
  };

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closeBugReport()}
      ariaLabelledby="bugreport-dialog-title"
      ariaDescribedby="bugreport-dialog-desc"
    >
      <div
        data-bugreport-modal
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
            <Icon name="bug" size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              REPORT A BUG
            </span>
            <span
              onClick={() => actions.closeBugReport()}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeBugReport();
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
            id="bugreport-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            {bugSent ? "Report ready" : "Report a Bug"}
          </div>
          <div
            id="bugreport-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {bugSent
              ? "Your email app opens with the report addressed to " +
                BUG_REPORT_EMAIL +
                "."
              : "Sends to Tinker's collection by email — never to GitHub."}
          </div>
          {bugSent ? (
            <>
              <div
                style={{
                  marginTop: "14px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.surf2,
                  padding: "14px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <span
                    style={{
                      font: "400 11px/1.4 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    To
                  </span>
                  <span
                    data-bugreport-to
                    style={{
                      font: "500 12.5px/1.4 " + t.font,
                      color: V.ink,
                    }}
                  >
                    {BUG_REPORT_EMAIL}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    marginTop: "8px",
                  }}
                >
                  <span
                    style={{
                      font: "400 11px/1.4 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    Subject
                  </span>
                  <span
                    data-bugreport-subject
                    style={{
                      font: "500 12.5px/1.4 " + t.font,
                      color: V.ink,
                      textAlign: "right",
                    }}
                  >
                    {subject}
                  </span>
                </div>
                <div
                  data-bugreport-body
                  style={{
                    marginTop: "10px",
                    maxHeight: "160px",
                    overflowY: "auto",
                    whiteSpace: "pre-wrap",
                    font: "400 11.5px/1.6 " + t.font,
                    color: V.ink,
                  }}
                >
                  {body}
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "14px",
                }}
              >
                <a
                  href={mailto}
                  data-bugreport-mailto
                  data-primary="true"
                  style={{
                    ...btnStyle(true, false),
                    textDecoration: "none",
                  }}
                >
                  OPEN IN EMAIL APP
                </a>
                {keyBtn("DONE", () => actions.closeBugReport(), false, false)}
              </div>
            </>
          ) : (
            <>
              <div style={fieldLabel}>Short summary</div>
              <FormInput
                value={bugTitle}
                onChange={(e) =>
                  actions.setBugTitle(
                    String(e.target.value || "").slice(0, BUG_MAX_TITLE)
                  )
                }
                type="text"
                placeholder="What broke, in a few words"
                aria-label="Short summary"
                style={inputStyle}
              />
              <div style={fieldLabel}>
                Steps to reproduce &amp; what happened
              </div>
              <textarea
                value={bugNotes}
                onChange={(e) =>
                  actions.setBugNotes(
                    String(e.target.value || "").slice(0, BUG_MAX_NOTES)
                  )
                }
                rows={3}
                placeholder="What you were doing, what happened, what you expected"
                aria-label="Steps to reproduce and what happened"
                style={{
                  ...inputStyle,
                  height: "auto",
                  minHeight: "88px",
                  padding: "10px 8px",
                  font: "400 12px/1.5 " + t.font,
                  resize: "vertical",
                }}
              />
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  minHeight: "44px",
                  marginTop: "10px",
                  cursor: "pointer",
                }}
                onClick={() => actions.setBugScene(!bugScene)}
              >
                <FormSwitch
                  checked={bugScene}
                  onChange={(v) => actions.setBugScene(v)}
                  aria-label="Attach Full 3D Scene Report"
                />
                <span
                  style={{
                    flex: 1,
                    font: "400 12px/1.4 " + t.font,
                    color: V.ink,
                  }}
                >
                  Attach Full 3D Scene Report
                  <span
                    style={{
                      display: "block",
                      font: "400 11px/1.4 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    Includes all region objects, attachments, faces, active render
                    filters, shaders &amp; mesh anomalies.
                  </span>
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  minHeight: "44px",
                  cursor: "pointer",
                }}
                onClick={() => actions.setBugSnap(!bugSnap)}
              >
                <FormSwitch
                  checked={bugSnap}
                  onChange={(v) => actions.setBugSnap(v)}
                  aria-label="Attach Viewport / Photo Snapshot"
                />
                <span
                  style={{
                    flex: 1,
                    font: "400 12px/1.4 " + t.font,
                    color: V.ink,
                  }}
                >
                  Attach Viewport / Photo Snapshot
                  <span
                    style={{
                      display: "block",
                      font: "400 11px/1.4 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    A screenshot of the 3D view, attached to the email.
                  </span>
                </span>
              </div>
              <div
                style={{
                  font: "400 11px/1.6 " + t.font,
                  color: V.ink2,
                  marginTop: "10px",
                }}
              >
                {BUG_REDACTION_LINE}
              </div>
              {!canSend ? (
                <div
                  aria-live="polite"
                  style={{
                    font: "400 12px/1.6 " + t.font,
                    color: V.ink2,
                    marginTop: "12px",
                  }}
                >
                  Add a summary or steps to send.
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
                {keyBtn("CANCEL", () => actions.closeBugReport(), false, false)}
                {keyBtn(
                  "SAVE SNAPSHOT",
                  () => actions.saveBugSnapshot(),
                  false,
                  !canSave
                )}
                {keyBtn(
                  "SEND VIA EMAIL",
                  () => actions.sendBugReportEmail(),
                  true,
                  !canSend
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
