import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

// D300 (D252 piece 2c follow-up): the BUY picker — its own sheet, not
// a dialog: both renderers' dialog buttons are toast-only by design
// (D237), so a dialog cannot carry the package picks. The old
// buyLindenDollars setDialog was doubly dead: SystemDialog dispatches
// DIALOG_ACTION and never calls b.pick, AND its picks called an
// undefined setBalance (the live setter is actions.setLindenBalance,
// as openBuyKeypad already uses) — so the hero BUY L$ button led to a
// toast-only dialog and the buy keypad was unreachable. Mirrors the
// SendPicker sheet (D288): the two LindeX packages as real rows plus
// the custom-amount keypad row, 44px rows, D-pad / keyboard navigable.
// Buying credits the shared balance directly on pick — the mockup's
// simulated purchase, same as the old picks intended; the D252
// confirm step governs sends (irreversible transfer), not this
// simulated buy. The portal gives Escape + focus trap + return focus
// for free; the sheet is Transactions-local state, like BlockKeypad,
// so the global soft-key bar does not re-label for it.
export default function BuyPicker({ open, onPick, onCancel }) {
  const { V, t } = useThemeTokens();
  if (!open) return null;
  const rows = [
    { key: "1000", label: "L$ 1,000 ($4.02)", amount: 1000 },
    { key: "2500", label: "L$ 2,500 ($10.06)", amount: 2500 },
    { key: "custom", label: "CUSTOM AMOUNT (KEYPAD)...", amount: "custom" },
  ];
  return (
    <AccessibleDialogPortal
      isOpen={open}
      onClose={onCancel}
      ariaLabelledby="bp-title"
      ariaDescribedby="bp-desc"
    >
      <div
        data-buy-picker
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
              BUY LINDEN DOLLARS
            </span>
            <span
              onClick={onCancel}
              role="button"
              tabIndex={0}
              aria-label="Close buy picker"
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
            id="bp-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            Choose a package
          </div>
          <div
            id="bp-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            LindeX Exchange Rate: ~248.5 L$/USD · Billing on file: Visa
            (...4412). D-pad moves · Center selects · RSK closes
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "6px",
              marginTop: "14px",
            }}
          >
            {rows.map((r) => (
              <div
                key={r.key}
                data-buy-option={r.key}
                onClick={() => onPick(r.amount)}
                role="button"
                tabIndex={0}
                aria-label={
                  r.amount === "custom"
                    ? "Buy a custom amount via keypad"
                    : "Buy " + r.label
                }
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onPick(r.amount);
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
                {r.label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
