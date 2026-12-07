import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

// D288 (D252 piece 2c): the SEND recipient picker — its own sheet, not
// a dialog: both renderers' dialog buttons are toast-only by design
// (D237), so a dialog cannot carry the per-resident picks. Mirrors the
// vanilla sheet (docs/index.html) row for row: the 6 friends in Friends
// order (Nyx + Kit first — the recent recipients), each labelled with
// its online/offline meta so the choice is recognition, not recall
// (recognition-pickers-and-palettes: 6 options = a visible list, no
// filter, no free text). Picking one opens the amount keypad for that
// resident; the keypad's confirm routes through the confirmed payment
// modal, never a one-tap send. The portal gives Escape + focus trap +
// return focus for free; the sheet is Transactions-local state, like
// BlockKeypad, so the global soft-key bar does not re-label for it.
export default function SendPicker({ open, recipients, onPick, onCancel }) {
  const { V, t } = useThemeTokens();
  if (!open) return null;
  return (
    <AccessibleDialogPortal
      isOpen={open}
      onClose={onCancel}
      ariaLabelledby="sp-title"
      ariaDescribedby="sp-desc"
    >
      <div
        data-send-picker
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
              SEND LINDEN DOLLARS
            </span>
            <span
              onClick={onCancel}
              role="button"
              tabIndex={0}
              aria-label="Close recipient picker"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onCancel();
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
            id="sp-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            Choose recipient
          </div>
          <div
            id="sp-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            Pick who to send L$ to — the amount keypad opens next, then
            the confirmed payment modal. D-pad moves · Center selects ·
            RSK closes
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              marginTop: "14px",
            }}
          >
            {(recipients || []).map(([name, meta]) => (
              <div
                key={name}
                data-recipient={name}
                onClick={() => onPick(name)}
                role="button"
                tabIndex={0}
                aria-label={"Send L$ to " + name}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPick(name);
                  }
                }}
                style={{
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  minHeight: "44px",
                  padding: "0 12px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  font: "600 12px/1 " + t.font,
                  letterSpacing: ".14em",
                  color: V.ink,
                  cursor: "pointer",
                  background: "transparent",
                }}
              >
                {name + " · " + meta}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
