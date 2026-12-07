import { useApp } from "../context/AppContext.jsx";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import { DEVICES } from "../theme/constants.js";
import { DIALOGS } from "../theme/dialogs.js";

// D237 (F1 piece 3a): the flip soft-key strip — 32px, above the tab bar,
// labels per state (§4.6). A key legend, not a touch target: every action
// it names is reachable by D-pad focus, so it is aria-hidden. Mirrors the
// vanilla bar (docs/index.html) label for label.
export function softKeyLabels(state) {
  if (state.softKeyMenu) return { lsk: "SELECT", center: "OK", rsk: "CLOSE" };
  if (state.dialog) {
    const dlg =
      typeof state.dialog === "object" ? state.dialog : DIALOGS[state.dialog];
    const primary = dlg && (dlg.buttons || []).find((b) => b.primary);
    return {
      lsk: primary ? primary.label : "SELECT",
      center: "OK",
      rsk: "CANCEL",
    };
  }
  // D289 (D252 piece 2d): the payment modal names its data-primary on
  // the flip bar — Review on ENTRY, Back on CONFIRM, RETRY on the
  // failed branch, CLOSE on the not-payable branch (during loading
  // there is no primary yet, so the label stays REVIEW for the action
  // that is coming). Confirm Pay is never the LSK label. A text edit
  // in flight wins, as everywhere else.
  if (state.payTarget && !state.textEntry) {
    return {
      lsk:
        state.payStep === "confirm"
          ? "BACK"
          : state.payPriceState === "failed"
            ? "RETRY"
            : state.payPriceState === "notpayable"
              ? "CLOSE"
              : "REVIEW",
      center: "OK",
      rsk: "CANCEL",
    };
  }
  if (state.textEntry)
    return { lsk: "OPTIONS", center: "DONE", rsk: "CANCEL" };
  return { lsk: "OPTIONS", center: "OK", rsk: "BACK" };
}

export default function SoftKeyBar() {
  const { state } = useApp();
  const { V, t } = useThemeTokens();
  if (!DEVICES[state.device]?.keypad) return null;
  const keys = softKeyLabels(state);
  return (
    <div
      data-softkey-bar
      aria-hidden="true"
      style={{
        flex: "none",
        height: "32px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        padding: "0 10px",
        background: V.surf,
        borderTop: "1px solid " + V.outv,
        boxSizing: "border-box",
      }}
    >
      <span
        style={{
          font: "600 12px/1 " + t.font,
          letterSpacing: ".18em",
          color: V.ink2,
        }}
      >
        {keys.lsk}
      </span>
      <span
        style={{
          font: "600 12px/1 " + t.font,
          letterSpacing: ".18em",
          color: V.ink,
        }}
      >
        {keys.center}
      </span>
      <span
        style={{
          font: "600 12px/1 " + t.font,
          letterSpacing: ".18em",
          color: V.ink2,
        }}
      >
        {keys.rsk}
      </span>
    </div>
  );
}
