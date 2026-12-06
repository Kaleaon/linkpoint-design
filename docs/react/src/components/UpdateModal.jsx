import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";

// D253 (M4, item 8): the app self-update popup — Android
// UpdateUiState at 93fcd098 (UpdateChecker / UpdateController /
// UpdateGate / UpdateInfo.kt). Four dialog states, all with
// Android's verbatim copy: AVAILABLE ("Update available" — "Linkpoint
// {tag} is ready to install." + the release name when it differs
// from the tag + "You're on v{current}. The new build downloads
// from the project's GitHub releases and installs over this one —
// your settings are kept."), DOWNLOADING (progress bar + "{percent}%
// of Linkpoint {tag}", not dismissible), PERMISSION ("Allow Linkpoint
// to install updates" — the "Allow from this source" detour), FAILED
// (the check error in the error colour). The portal owns Escape, the
// focus trap and focus return; closeUpdate refuses while downloading,
// so Escape / CLOSE / RSK are no-ops in flight. The updateState
// effect below moves focus to the new step's data-primary button when
// the focused button unmounts on a step change (the vanilla
// focusUpdatePrimary twin). The sample release is design-side, not a
// live check — v2.0.0.97 genuinely never shipped.
export default function UpdateModal() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const {
    updateOpen,
    updateState,
    updateRelease,
    updateProgress,
    updateError,
    viewerVersion,
  } = state;

  const isOpen = !!updateOpen;

  useEffect(() => {
    if (!isOpen) return;
    const schedule =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : (cb) => setTimeout(cb, 0);
    schedule(() => {
      const dlg =
        typeof document !== "undefined"
          ? document.querySelector("[data-update-modal]")
          : null;
      if (!dlg) return;
      const primaryEl = dlg.querySelector('[data-primary="true"]');
      if (primaryEl && typeof primaryEl.focus === "function")
        primaryEl.focus();
    });
  }, [isOpen, updateState]);

  if (!isOpen) return null;

  const isAvailable = updateState === "available";
  const isDownloading = updateState === "downloading";
  const isPermission = updateState === "permission";
  const isFailed = updateState === "failed";
  const rel = updateRelease || { tag: "", name: "", sizeText: "" };

  const title = isAvailable
    ? "Update available"
    : isDownloading
      ? "Downloading update"
      : isPermission
        ? "Allow Linkpoint to install updates"
        : isFailed
          ? "Update failed"
          : "Update";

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

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closeUpdate()}
      ariaLabelledby="update-dialog-title"
      ariaDescribedby="update-dialog-desc"
    >
      <div
        data-update-modal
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
            <Icon name="download" size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              APP UPDATE
            </span>
            <span
              onClick={() => actions.closeUpdate()}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeUpdate();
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
            id="update-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            {title}
          </div>
          <div
            id="update-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: isFailed ? V.err : V.ink2,
              marginTop: "8px",
            }}
          >
            {isAvailable
              ? "Linkpoint " + rel.tag + " is ready to install."
              : isDownloading
                ? updateProgress + "% of Linkpoint " + rel.tag
                : isPermission
                  ? "The update is downloaded, but Android needs your OK before Linkpoint can install it. Open Settings, turn on “Allow from this source” for Linkpoint, then come back here and tap Install."
                  : isFailed
                    ? updateError || ""
                    : ""}
          </div>
          {isAvailable && rel.name && rel.name !== rel.tag ? (
            <div
              style={{
                font: "400 12.5px/1.65 " + t.font,
                color: V.ink,
                marginTop: "4px",
              }}
            >
              {rel.name}
            </div>
          ) : null}
          {isAvailable ? (
            <div
              style={{
                font: "400 12.5px/1.65 " + t.font,
                color: V.ink2,
                marginTop: "8px",
              }}
            >
              {"You're on v" +
                viewerVersion +
                ". The new build downloads from the project's GitHub releases and installs over this one — your settings are kept."}
            </div>
          ) : null}
          {isDownloading ? (
            <>
              <div
                role="progressbar"
                aria-valuenow={updateProgress}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={updateProgress + "% of Linkpoint " + rel.tag}
                style={{
                  marginTop: "14px",
                  height: "6px",
                  borderRadius: "3px",
                  background: V.surf2,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: updateProgress + "%",
                    height: "100%",
                    background: V.pri,
                    borderRadius: "2px",
                  }}
                />
              </div>
              <div
                style={{
                  font: "400 11px/1.4 " + t.font,
                  color: V.ink2,
                  marginTop: "8px",
                }}
              >
                {rel.sizeText + " download"}
              </div>
            </>
          ) : null}
          {isAvailable ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              {keyBtn(
                "UPDATE NOW",
                () => actions.updateDownload(),
                true,
                false
              )}
              {keyBtn(
                "SKIP THIS VERSION",
                () => actions.updateSkip(),
                false,
                false
              )}
              {keyBtn("LATER", () => actions.closeUpdate(), false, false)}
            </div>
          ) : null}
          {isDownloading ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              {keyBtn("PLEASE WAIT", () => {}, true, true)}
            </div>
          ) : null}
          {isPermission ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              {keyBtn(
                "OPEN SETTINGS",
                () => actions.updateOpenSettings(),
                true,
                false
              )}
              {keyBtn(
                "INSTALL",
                () => actions.updateInstall(),
                false,
                false
              )}
              {keyBtn("LATER", () => actions.closeUpdate(), false, false)}
            </div>
          ) : null}
          {isFailed ? (
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "14px",
              }}
            >
              {keyBtn("RETRY", () => actions.updateRetry(), true, false)}
              {keyBtn("DISMISS", () => actions.closeUpdate(), false, false)}
            </div>
          ) : null}
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
