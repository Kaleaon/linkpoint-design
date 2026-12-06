import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { LAYOUTS } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import {
  BUG_CRASH_NOTES_MAX,
  BUG_CRASH_SENTENCE,
  BUG_REPORT_EMAIL,
  bugFormatTime,
  bugIsValidEndpoint,
  bugReportBody,
  bugReportSubject,
  bugSeverityLabel,
  buildBugMailto,
} from "../data/bugreport.js";

// D256 (M5 piece 3): CrashDetectedDialog — Android BugReportUi.kt's
// CrashDetectedDialog. A stateful flow modal like BugReportModal /
// PaymentModal / UpdateModal, NOT a DIALOGS entry. Compose state:
// optional notes (1000 cap) + the sanitized stack-trace toggle; sent
// state: the composed email with a real mailto: anchor — the user's
// mail app sends it, the mockup never claims to have sent mail itself.
// The transport is EMAIL (C3, Joe Dec 4 2026), never GitHub; the
// GitHub truncation notice has no counterpart here (no URL-length trim
// on the mailto path). The portal owns Escape, the focus trap and
// focus return; closing by any path dismisses the prompt per Android
// (the report flips PENDING to DISMISSED and stays in the list). The
// primary is the err pair (Android's error-container button); the
// crashSent effect below moves focus to the new step's data-primary
// button when the focused button unmounts on a step change (the
// vanilla focusCrashPrimary twin).
export default function CrashDialog() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const {
    crashOpen,
    crashNotes,
    crashShowTrace,
    crashSaveNotice,
    crashSent,
    pendingCrash,
    viewerVersion,
    loginGrid,
    layout,
    palette,
    bugEndpoint,
  } = state;

  const isOpen = !!crashOpen;
  const rep = pendingCrash || null;

  const gridLabel =
    (actions.allGrids().find((g) => g.key === loginGrid) || {}).label ||
    "Agni (Main)";
  const layoutName = (LAYOUTS[layout] || {}).name || "Terminal";
  const paletteName = (PALETTES[palette] || {}).name || "Ink Terminal";
  const subject = rep ? bugReportSubject(rep.title) : "";
  const body = rep
    ? bugReportBody(
        rep.title,
        crashNotes,
        rep.hasScene,
        rep.hasSnapshot,
        viewerVersion,
        gridLabel,
        layoutName,
        paletteName
      )
    : "";
  const mailto = rep
    ? buildBugMailto(
        rep.title,
        crashNotes,
        rep.hasScene,
        rep.hasSnapshot,
        viewerVersion,
        gridLabel,
        layoutName,
        paletteName
      )
    : "";
  const attachments = rep
    ? [
        rep.hasScene
          ? "Full 3D Scene (" +
            rep.sceneDrawnCount +
            "/" +
            rep.sceneObjectCount +
            " objs)"
          : null,
        rep.hasSnapshot
          ? "Snapshot (" + rep.snapshotWidthPx + "x" + rep.snapshotHeightPx + ")"
          : null,
      ].filter(Boolean)
    : [];
  const canUpload = bugIsValidEndpoint(bugEndpoint);
  const traceText =
    rep && rep.stackTrace && rep.stackTrace.trim()
      ? rep.stackTrace
      : rep
        ? rep.message
        : "";

  useEffect(() => {
    if (!isOpen) return;
    const schedule =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : (cb) => setTimeout(cb, 0);
    schedule(() => {
      const dlg =
        typeof document !== "undefined"
          ? document.querySelector("[data-crash-modal]")
          : null;
      if (!dlg) return;
      const primaryEl = dlg.querySelector('[data-primary="true"]');
      if (primaryEl && typeof primaryEl.focus === "function")
        primaryEl.focus();
    });
  }, [isOpen, crashSent]);

  if (!isOpen || !rep) return null;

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
      ? { background: V.err, color: V.onerr, borderColor: V.err }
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

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closeCrashDialog()}
      ariaLabelledby="crash-dialog-title"
      ariaDescribedby="crash-dialog-desc"
    >
      <div
        data-crash-modal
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
            borderTop: "1px solid " + V.err,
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
            <Icon name="bug" size={18} style={{ color: V.err }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.err,
              }}
            >
              PREVIOUS CRASH DETECTED
            </span>
            <span
              onClick={() => actions.closeCrashDialog()}
              role="button"
              tabIndex={0}
              aria-label="Dismiss crash report"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeCrashDialog();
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
            id="crash-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            {crashSent ? "Report ready" : "Previous Crash Detected"}
          </div>
          <div
            id="crash-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {bugSeverityLabel(rep.severity) + " · " + bugFormatTime(rep.timestampMs)}
          </div>
          {crashSent ? (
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
                    style={{ font: "400 11px/1.4 " + t.font, color: V.ink2 }}
                  >
                    To
                  </span>
                  <span
                    data-crash-to
                    style={{ font: "500 12.5px/1.4 " + t.font, color: V.ink }}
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
                    style={{ font: "400 11px/1.4 " + t.font, color: V.ink2 }}
                  >
                    Subject
                  </span>
                  <span
                    data-crash-subject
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
                  data-crash-body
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
                  data-crash-mailto
                  data-primary="true"
                  onClick={() => actions.sendCrashEmail()}
                  style={{
                    flex: "1 1 40%",
                    minHeight: "46px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid " + V.err,
                    borderRadius: V.rs,
                    font: "700 11px/1 " + t.font,
                    letterSpacing: ".14em",
                    color: V.onerr,
                    background: V.err,
                    textAlign: "center",
                    padding: "0 8px",
                    cursor: "pointer",
                    textDecoration: "none",
                  }}
                >
                  OPEN IN EMAIL APP
                </a>
                {keyBtn(
                  "DONE",
                  () => actions.closeCrashDialogNoDismiss(),
                  true,
                  false,
                  btnStyle(true, false)
                )}
              </div>
            </>
          ) : (
            <>
              <div
                style={{
                  font: "600 13px/1.35 " + t.font,
                  color: V.ink,
                  marginTop: "14px",
                }}
              >
                {rep.title}
              </div>
              <div
                style={{
                  font: "400 12.5px/1.65 " + t.font,
                  color: V.ink2,
                  marginTop: "8px",
                }}
              >
                {BUG_CRASH_SENTENCE}
              </div>
              <div
                style={{
                  font: "600 10px/1.4 " + t.font,
                  letterSpacing: ".2em",
                  color: V.ink2,
                  marginTop: "14px",
                }}
              >
                What were you doing? (optional)
              </div>
              <textarea
                value={crashNotes}
                onChange={(e) =>
                  actions.setCrashNotes(
                    String(e.target.value || "").slice(0, BUG_CRASH_NOTES_MAX)
                  )
                }
                rows={3}
                placeholder="What you were doing when it crashed"
                aria-label="What were you doing? (optional)"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  minHeight: "88px",
                  padding: "10px 8px",
                  marginTop: "8px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  color: V.ink,
                  font: "400 12px/1.5 " + t.font,
                  resize: "vertical",
                }}
              />
              <div
                onClick={() => actions.setCrashShowTrace(!crashShowTrace)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.setCrashShowTrace(!crashShowTrace);
                  }
                }}
                role="button"
                tabIndex={0}
                style={{
                  minHeight: "48px",
                  display: "flex",
                  alignItems: "center",
                  font: "700 11px/1 " + t.font,
                  letterSpacing: ".14em",
                  color: V.pri,
                  cursor: "pointer",
                  marginTop: "6px",
                }}
              >
                {crashShowTrace
                  ? "Hide Sanitized Stack Trace"
                  : "Inspect Sanitized Stack Trace"}
              </div>
              {crashShowTrace ? (
                <div
                  style={{
                    maxHeight: "160px",
                    overflowY: "auto",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: V.bg,
                    padding: "8px",
                    font: "400 10px/1.5 " + t.font,
                    color: V.ink,
                    whiteSpace: "pre-wrap",
                  }}
                >
                  {traceText}
                </div>
              ) : null}
              {attachments.length > 0 ? (
                <div
                  style={{
                    font: "400 11px/1.5 " + t.font,
                    color: V.pri,
                    marginTop: "10px",
                  }}
                >
                  {"Included diagnostics: " + attachments.join(" · ")}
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
                {keyBtn(
                  "SEND BUG REPORT",
                  () => actions.sendCrashReport(),
                  true,
                  false
                )}
                {keyBtn(
                  "SAVE TO DOWNLOADS",
                  () => actions.saveCrashReport(),
                  false,
                  false
                )}
                {keyBtn(
                  "SHARE",
                  () => actions.shareCrashReport(),
                  false,
                  false
                )}
                {canUpload
                  ? keyBtn(
                      "UPLOAD",
                      () => actions.uploadCrashReport(),
                      false,
                      false
                    )
                  : null}
                {keyBtn(
                  "COPY MARKDOWN",
                  () => actions.copyCrashReport(),
                  false,
                  false
                )}
                {keyBtn(
                  "NOT NOW",
                  () => actions.closeCrashDialog(),
                  false,
                  false
                )}
              </div>
              {state.crashSaveNotice ? (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                    marginTop: "10px",
                    font: "400 12px/1.5 " + t.font,
                    color: V.pri,
                  }}
                >
                  <span aria-hidden="true">{"\u2713"}</span>
                  {state.crashSaveNotice}
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
