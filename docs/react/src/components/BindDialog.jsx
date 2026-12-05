import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import {
  GAMEPAD_ACTIONS,
  GAMEPAD_BUTTONS,
  GAMEPAD_LABELS,
  GAMEPAD_PRESETS,
  chordLabelFromEvent,
} from "../data/gamepad.js";

// D248 (A4 piece 3): the bind dialog — Android's capture AlertDialog +
// Binding Conflict AlertDialog (ControlsSettingsScreen.kt). One portal,
// two contents: the capture sheet (keyboard slot: press a key, with
// Bind Esc / Bind Tab / Clear Binding / Cancel; gamepad slot: the
// 16-button picker grid — Android's VisualGamepadButtonPickerGrid) and
// the conflict sheet (Overwrite / Cancel). Capture follows Android's
// handleKeyEvent semantics: Escape cancels (the portal owns it),
// Tab navigates the dialog's buttons, Enter/Space on a focused dialog
// button activate it, a modifier-only press is ignored, every other
// key is the chord. The portal traps focus, returns focus to the chip
// that opened the dialog, and closes on Escape — the
// modal-accessibility skill's four rules.
export default function BindDialog() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const { bindTarget, bindConflict, keyBindings, gamepadBindings } = state;

  const isOpen = !!bindTarget;

  useEffect(() => {
    if (!bindTarget || bindTarget.slot === "pad" || bindConflict) return;
    const handler = (e) => {
      if (e.key === "Tab") return;
      if (e.key === "Escape" || e.key === "Esc") return;
      const ae =
        typeof document !== "undefined" ? document.activeElement : null;
      const dlg = ae && ae.closest ? ae.closest('[role="dialog"]') : null;
      if (
        (e.key === "Enter" || e.key === " ") &&
        dlg &&
        ae &&
        ae.getAttribute("role") === "button"
      ) {
        return;
      }
      const label = chordLabelFromEvent(e);
      if (!label) return;
      e.preventDefault();
      e.stopPropagation();
      actions.captureKeyChord(label);
    };
    window.addEventListener("keydown", handler, true);
    return () => window.removeEventListener("keydown", handler, true);
  }, [bindTarget, bindConflict, actions]);

  if (!isOpen) return null;

  const action = GAMEPAD_ACTIONS.find((a) => a.key === bindTarget.action);
  const label = action ? action.label : bindTarget.action;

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

  const keyBtn = (text, onClick, primary) => (
    <div
      key={text}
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
      style={{
        ...btnBase,
        ...(primary
          ? { background: V.pri, color: V.onpri, borderColor: V.pri }
          : null),
      }}
    >
      {text}
    </div>
  );

  const close = () => {
    if (bindConflict) actions.resolveConflict(false);
    else actions.closeBind();
  };

  let icon = "keyboard";
  let kind = "REBIND";
  let title = "";
  let body = "";
  let meta = null;
  let buttons = null;

  if (bindConflict) {
    const conflicting = GAMEPAD_ACTIONS.find(
      (a) => a.key === bindConflict.conflicting
    );
    const inputDesc =
      bindConflict.kind === "key"
        ? bindConflict.input
        : GAMEPAD_LABELS[bindConflict.input] || bindConflict.input;
    icon = "alert-triangle";
    kind = "BINDING CONFLICT";
    title = "Binding Conflict";
    body = `${inputDesc} is already assigned to “${conflicting ? conflicting.label : bindConflict.conflicting}”. Reassign it?`;
    buttons = [
      keyBtn("Overwrite", () => actions.resolveConflict(true), true),
      keyBtn("Cancel", () => actions.resolveConflict(false), false),
    ];
  } else if (bindTarget.slot === "pad") {
    const gb = gamepadBindings || {};
    const cur = Object.keys(gb).find((b) => gb[b] === bindTarget.action);
    const curBtn = cur ? GAMEPAD_BUTTONS.find((x) => x.id === cur) : null;
    const stdBtn = Object.keys(
      GAMEPAD_PRESETS["SL Standard"].bindings
    ).find(
      (k) => GAMEPAD_PRESETS["SL Standard"].bindings[k] === bindTarget.action
    );
    const stdName = stdBtn
      ? (GAMEPAD_BUTTONS.find((x) => x.id === stdBtn) || {}).name || stdBtn
      : "Unbound";
    icon = "gamepad";
    kind = "REBIND";
    title = `Rebind ${label} (Controller Button)`;
    body =
      "Press any button on your Bluetooth or USB controller, or pick a button visually below.";
    meta = `Current: ${curBtn ? curBtn.name : "Unbound"} · SL Default: ${stdName}`;
    buttons = [
      ...GAMEPAD_BUTTONS.map((b) => {
        const owner = gb[b.id];
        const ownerAction = owner
          ? GAMEPAD_ACTIONS.find((a) => a.key === owner)
          : null;
        return (
          <div
            key={b.id}
            onClick={() => actions.bindPadButton(b.id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.bindPadButton(b.id);
              }
            }}
            role="button"
            tabIndex={0}
            aria-label={`${b.name}: ${ownerAction ? ownerAction.label : "Unbound"}`}
            style={{
              flex: "1 1 22%",
              minHeight: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              font: "700 11px/1 " + t.font,
              color: V.ink,
              textAlign: "center",
              padding: "0 4px",
              cursor: "pointer",
              background: owner ? V.surf2 : "transparent",
            }}
          >
            {b.glyph + (ownerAction ? " · " + ownerAction.short : "")}
          </div>
        );
      }),
      keyBtn("Clear Binding", () => actions.clearBinding(), false),
      keyBtn("Cancel", () => actions.closeBind(), false),
    ];
  } else {
    const slotName = bindTarget.slot === 0 ? "Primary" : "Alt";
    const chords = (keyBindings || {})[bindTarget.action] || [null, null];
    icon = "keyboard";
    kind = "REBIND";
    title = `Rebind ${label} (${slotName} Key)`;
    body =
      "Press any hardware key or modifier chord (Ctrl / Alt / Shift + Key). Press Esc to cancel or Tab to navigate dialog actions.";
    meta = `Listening for hardware input… · Current: ${chords[bindTarget.slot] || "Unbound"}`;
    buttons = [
      keyBtn("Bind Esc", () => actions.bindEsc(), false),
      keyBtn("Bind Tab", () => actions.bindTab(), false),
      keyBtn("Clear Binding", () => actions.clearBinding(), false),
      keyBtn("Cancel", () => actions.closeBind(), false),
    ];
  }

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={close}
      ariaLabelledby="bind-dialog-title"
      ariaDescribedby="bind-dialog-desc"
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
            <Icon name={icon} size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              {kind}
            </span>
            <span
              onClick={close}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  close();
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
            id="bind-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            {title}
          </div>
          <div
            id="bind-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {body}
          </div>
          {meta ? (
            <div
              style={{
                marginTop: "10px",
                border: "1px dashed " + V.outv,
                borderRadius: V.rs,
                padding: "9px",
                font: "400 11px/1.6 " + t.font,
                color: V.ink2,
              }}
            >
              {meta}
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
            {buttons}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
