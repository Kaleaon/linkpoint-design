import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";

// D274 (D252 piece 2b): the top-bar L$ pill — Android Root.kt
// HeaderActionIcons (testTag topbar_balance_pill): fully rounded,
// live balance text, pri on surf (the LINK pill's pair — Android's
// primaryContainer has no token here). Tapping opens the Balance &
// Payments dialog; the aria-label carries Android's onClickLabel.
export default function BalancePill() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const balance = state.lindenBalance;
  const fmt = (n) => "L$ " + Number(n).toLocaleString("en-US");
  return (
    <div
      onClick={() => actions.openBalanceDialog()}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          actions.openBalanceDialog();
        }
      }}
      role="button"
      tabIndex={0}
      aria-label={
        "L$ balance " +
        (balance == null ? "—" : fmt(balance)) +
        " — refresh balance and view payments"
      }
      style={{
        flex: "none",
        display: "inline-flex",
        alignItems: "center",
        minHeight: "44px",
        padding: "0 12px",
        borderRadius: "999px",
        border: "1px solid " + V.pri,
        background: V.surf,
        color: V.pri,
        font: "700 12px/1 " + t.font,
        letterSpacing: ".06em",
        cursor: "pointer",
        whiteSpace: "nowrap",
      }}
    >
      {balance == null ? "L$ —" : fmt(balance)}
    </div>
  );
}
