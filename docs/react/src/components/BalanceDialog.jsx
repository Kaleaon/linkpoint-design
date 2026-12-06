import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";

// D274 (D252 piece 2b): the Balance & Payments dialog — Android
// BalanceAndPaymentsDialog (LindenPaymentModal.kt at f1b4c402).
// Balance card (Current Balance + Refresh, the pay modal's "Balance
// synced" acknowledgement) and the session PaymentNotice log; CLOSE
// is data-primary — no destructive action lives here, so Close is
// the safe default. The portal owns Escape, the focus trap and focus
// return; the effect below moves focus to CLOSE on open (the vanilla
// dialogFocusSync twin). Notice detail is a single-line ellipsis;
// Android allows two lines.
export default function BalanceDialog() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const { lindenBalance, paymentNotices, showBalanceDialog } = state;

  const isOpen = !!showBalanceDialog;

  useEffect(() => {
    if (!isOpen) return;
    const schedule =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : (cb) => setTimeout(cb, 0);
    schedule(() => {
      const dlg =
        typeof document !== "undefined"
          ? document.querySelector("[data-balance-modal]")
          : null;
      if (!dlg) return;
      const primaryEl = dlg.querySelector('[data-primary="true"]');
      if (primaryEl && typeof primaryEl.focus === "function")
        primaryEl.focus();
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const notices = paymentNotices || [];
  const fmt = (n) => "L$ " + Number(n).toLocaleString("en-US");

  const statusOf = (n) =>
    n.status === "FAILED"
      ? { label: "Failed", color: V.err, icon: "alert-triangle" }
      : n.status === "SENT"
        ? { label: "Sent", color: V.info, icon: "check" }
        : n.status === "RECEIVED"
          ? { label: "Received", color: V.ok, icon: "check" }
          : { label: "Confirmed", color: V.ok, icon: "check" };

  const signedOf = (n) =>
    n.direction === "OUTGOING"
      ? "-L$ " + Number(n.amount).toLocaleString("en-US")
      : n.direction === "INCOMING"
        ? "+L$ " + Number(n.amount).toLocaleString("en-US")
        : n.amount > 0
          ? "L$ " + Number(n.amount).toLocaleString("en-US")
          : "L$ —";

  const metaOf = (n) => {
    const st = statusOf(n);
    return (
      st.label +
      (!n.isResident && n.ownerName ? " · Owner: " + n.ownerName : "") +
      (n.balanceAfter != null ? " · Bal: " + fmt(n.balanceAfter) : "")
    );
  };

  const closeStyle = {
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.pri,
    borderRadius: V.rs,
    font: "700 11px/1 " + t.font,
    letterSpacing: ".14em",
    color: V.onpri,
    background: V.pri,
    textAlign: "center",
    padding: "0 8px",
    cursor: "pointer",
  };

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closeBalanceDialog()}
      ariaLabelledby="bal-dialog-title"
      ariaDescribedby="bal-dialog-desc"
    >
      <div
        data-balance-modal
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
            <Icon name="banknote" size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                font: "600 12px/1 " + t.font,
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              BALANCE &amp; PAYMENTS
            </span>
            <span
              onClick={() => actions.closeBalanceDialog()}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeBalanceDialog();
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
            id="bal-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            L$ Balance &amp; Payments
          </div>
          <div
            id="bal-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            Live Region Balance &amp; Session Transfers
          </div>

          <div
            style={{
              marginTop: "12px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.surf2,
              padding: "10px 12px",
            }}
          >
            <div
              style={{ display: "flex", alignItems: "center", gap: "10px" }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    font: "400 10px/1.4 " + t.font,
                    letterSpacing: ".14em",
                    color: V.ink2,
                  }}
                >
                  Current Balance
                </div>
                <div
                  style={{
                    font: "700 20px/1.2 " + t.font,
                    color: V.pri,
                  }}
                >
                  {lindenBalance == null ? "L$ —" : fmt(lindenBalance)}
                </div>
              </div>
              <span
                onClick={() => actions.refreshBalance()}
                role="button"
                tabIndex={0}
                aria-label="Refresh L$ balance"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.refreshBalance();
                  }
                }}
                style={{
                  width: "44px",
                  height: "44px",
                  flex: "none",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: V.pri,
                  cursor: "pointer",
                }}
              >
                <Icon name="refresh-cw" size={18} />
              </span>
            </div>
          </div>

          <div
            style={{
              font: "600 10px/1.4 " + t.font,
              letterSpacing: ".2em",
              color: V.ink2,
              marginTop: "14px",
            }}
          >
            Session Payment Notices ({notices.length})
          </div>
          {notices.length === 0 ? (
            <div
              style={{
                font: "400 12.5px/1.65 " + t.font,
                color: V.ink2,
                marginTop: "8px",
              }}
            >
              No L$ payment notices in this session yet.
            </div>
          ) : (
            notices.map((n) => {
              const st = statusOf(n);
              return (
                <div
                  key={n.id}
                  style={{
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: V.surf2,
                    padding: "8px 12px",
                    marginTop: "8px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      style={{
                        font: "600 12.5px/1.35 " + t.font,
                        color: V.ink,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {n.targetName || "—"}
                    </span>
                    <span
                      style={{
                        font: "700 13px/1.35 " + t.font,
                        color: n.status === "FAILED" ? V.err : V.pri,
                        flex: "none",
                      }}
                    >
                      {signedOf(n)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "8px",
                      marginTop: "4px",
                    }}
                  >
                    <span
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "4px",
                        font: "400 10.5px/1.4 " + t.font,
                        color: V.ink2,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                      }}
                    >
                      <Icon name={st.icon} size={14} style={{ color: st.color }} />
                      {metaOf(n)}
                    </span>
                    <span
                      style={{
                        font: "400 10.5px/1.4 " + t.font,
                        color: V.ink2,
                        flex: "none",
                      }}
                    >
                      {n.time || ""}
                    </span>
                  </div>
                  {n.detail ? (
                    <div
                      style={{
                        font: "400 11px/1.5 " + t.font,
                        color: V.ink2,
                        overflow: "hidden",
                        whiteSpace: "nowrap",
                        textOverflow: "ellipsis",
                        marginTop: "3px",
                      }}
                    >
                      {n.detail}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              marginTop: "14px",
            }}
          >
            <div
              onClick={() => actions.closeBalanceDialog()}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closeBalanceDialog();
                }
              }}
              role="button"
              tabIndex={0}
              data-primary="true"
              style={closeStyle}
            >
              CLOSE
            </div>
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
