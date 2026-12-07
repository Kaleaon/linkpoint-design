import { useEffect } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import FormInput from "./FormInput.jsx";
import Icon from "./Icon.jsx";
import {
  PAY_MAX_DESCRIPTION_BYTES,
  payAllowCustom,
  payEvaluate,
  paySanitizeDigits,
  payVisiblePresets,
} from "../data/payment.js";

// D252 (P5): the confirmed L$ payment modal — Android
// LindenPaymentModal.kt at f1b4c402. Two steps, ENTRY then CONFIRM:
// MoneyTransferRequest is never sent on a single tap. ENTRY collects
// the amount (preset chips + custom input + note); CONFIRM shows the
// exact summary (recipient/object, owner, exact amount, balance after,
// note) and is the only step that can send. Review / Confirm are
// disabled (aria-disabled + 0.5 opacity, the D245 ToS-gate idiom)
// until payEvaluate says valid — structural prevention. data-primary
// sits on Review in ENTRY and on Back in CONFIRM: the destructive
// Confirm is never the LSK / Enter default
// (forgiveness-confirmation-and-prevention). The portal owns Escape,
// the focus trap and focus return; the payStep effect below moves
// focus to the new step's data-primary button when the focused button
// unmounts on a step change (the vanilla focusPayPrimary twin).
export default function PaymentModal() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const {
    payTarget,
    payStep,
    payPreset,
    payCustom,
    payNote,
    payError,
    payPriceState,
    lindenBalance,
  } = state;

  const isOpen = !!payTarget;

  useEffect(() => {
    if (!isOpen) return;
    const schedule =
      typeof requestAnimationFrame === "function"
        ? requestAnimationFrame
        : (cb) => setTimeout(cb, 0);
    schedule(() => {
      const dlg =
        typeof document !== "undefined"
          ? document.querySelector("[data-payment-modal]")
          : null;
      if (!dlg) return;
      const primaryEl = dlg.querySelector('[data-primary="true"]');
      if (primaryEl && typeof primaryEl.focus === "function")
        primaryEl.focus();
    });
  }, [isOpen, payStep]);

  if (!isOpen) return null;

  const target = payTarget;
  const isObject = target.kind === "object";
  const isConfirm = payStep === "confirm";
  const ev = payEvaluate(
    target,
    payPreset,
    payCustom,
    lindenBalance,
    null
  );
  const presets = payVisiblePresets(target);
  const customVisible = payAllowCustom(target);
  const ready = !isObject || payPriceState === "ready";
  const fmt = (n) => "L$ " + Number(n).toLocaleString("en-US");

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

  const summaryRows = [
    {
      label: isObject ? "Object" : "Recipient",
      value: target.name,
      emphasize: false,
    },
    ...(isObject
      ? [{ label: "Owner", value: target.owner || "—", emphasize: false }]
      : []),
    { label: "Exact Amount", value: fmt(ev.amount || 0), emphasize: true },
    {
      label: "Balance After",
      value:
        lindenBalance == null || ev.amount == null
          ? "L$ —"
          : fmt(lindenBalance - ev.amount),
      emphasize: false,
    },
    ...(target.kind === "resident" && (payNote || "").trim()
      ? [{ label: "Note", value: (payNote || "").trim(), emphasize: false }]
      : []),
  ];

  const errorText = payError || ev.error;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      onClose={() => actions.closePayment()}
      ariaLabelledby="pay-dialog-title"
      ariaDescribedby="pay-dialog-desc"
    >
      <div
        data-payment-modal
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
            boxSizing: "border-box",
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
              {isConfirm ? "CONFIRM L$ PAYMENT" : "PAYMENT"}
            </span>
            <span
              onClick={() => actions.closePayment()}
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.closePayment();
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
            id="pay-dialog-title"
            style={{ font: "600 15px/1.35 " + t.font, color: V.ink }}
          >
            {isConfirm ? "Confirm L$ Payment" : "Pay L$"}
          </div>
          <div
            id="pay-dialog-desc"
            style={{
              font: "400 12.5px/1.65 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {isObject ? "In-World Object Payment" : "Resident Transfer"}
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
                  {isObject ? "Object" : "Recipient"}
                </div>
                <div
                  style={{
                    font: "600 15px/1.35 " + t.font,
                    color: V.ink,
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {target.name}
                </div>
              </div>
              <div style={{ textAlign: "right", flex: "none" }}>
                <div
                  style={{
                    font: "400 10px/1.4 " + t.font,
                    letterSpacing: ".14em",
                    color: V.ink2,
                  }}
                >
                  Your Balance
                </div>
                <div
                  style={{
                    font: "700 14px/1.35 " + t.font,
                    color: V.pri,
                  }}
                >
                  {lindenBalance == null
                    ? "L$ —"
                    : fmt(lindenBalance)}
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
            {isObject ? (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  marginTop: "8px",
                  paddingTop: "8px",
                  borderTop: "1px solid " + V.outv,
                }}
              >
                <span
                  style={{
                    font: "400 11px/1.4 " + t.font,
                    color: V.ink2,
                  }}
                >
                  Owner
                </span>
                <span
                  style={{
                    font: "500 12.5px/1.4 " + t.font,
                    color: V.ink,
                  }}
                >
                  {target.owner || "—"}
                </span>
              </div>
            ) : null}
          </div>

          {isObject && payPriceState === "loading" ? (
            <div
              style={{
                font: "400 12.5px/1.65 " + t.font,
                color: V.ink2,
                marginTop: "14px",
              }}
            >
              Loading vendor prices…
            </div>
          ) : null}
          {isObject && payPriceState === "failed" ? (
            <>
              <div
                aria-live="polite"
                style={{
                  font: "400 12.5px/1.65 " + t.font,
                  color: V.ink2,
                  marginTop: "14px",
                }}
              >
                The region did not report pay options for this object.
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "14px",
                }}
              >
                {keyBtn("RETRY", () => actions.retryPayPrice(), true, false)}
                {keyBtn("CLOSE", () => actions.closePayment(), false, false)}
              </div>
            </>
          ) : null}
          {isObject && payPriceState === "notpayable" ? (
            <>
              <div
                aria-live="polite"
                style={{
                  font: "400 12.5px/1.65 " + t.font,
                  color: V.ink2,
                  marginTop: "14px",
                }}
              >
                This object has hidden all L$ payment buttons and custom
                input.
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginTop: "14px",
                }}
              >
                {keyBtn("CLOSE", () => actions.closePayment(), true, false)}
              </div>
            </>
          ) : null}

          {!isConfirm && ready ? (
            <>
              {presets.length > 0 ? (
                <>
                  <div
                    style={{
                      font: "600 10px/1.4 " + t.font,
                      letterSpacing: ".2em",
                      color: V.ink2,
                      marginTop: "14px",
                    }}
                  >
                    {isObject ? "Vendor Amounts" : "Quick Amounts"}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: "8px",
                      marginTop: "8px",
                    }}
                  >
                    {presets.map((amt) => {
                      const selected =
                        payPreset === amt && (payCustom || "") === "";
                      return (
                        <div
                          key={amt}
                          onClick={() => actions.setPayPreset(amt)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              actions.setPayPreset(amt);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          aria-pressed={selected ? "true" : "false"}
                          aria-label={`Pay L$ ${amt}`}
                          style={{
                            flex: "1 1 22%",
                            minHeight: "44px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            border:
                              "1px solid " + (selected ? V.pri : V.outv),
                            borderRadius: V.rs,
                            font: "700 12px/1 " + t.font,
                            color: selected ? V.onpri : V.ink,
                            background: selected ? V.pri : "transparent",
                            cursor: "pointer",
                            textAlign: "center",
                            padding: "0 4px",
                          }}
                        >
                          {"L$ " + amt}
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : null}
              {customVisible ? (
                <>
                  <div
                    style={{
                      font: "600 10px/1.4 " + t.font,
                      letterSpacing: ".2em",
                      color: V.ink2,
                      marginTop: "14px",
                    }}
                  >
                    Custom L$ Amount
                  </div>
                  <FormInput
                    value={payCustom}
                    onChange={(e) =>
                      actions.setPayCustom(
                        paySanitizeDigits(e.target.value)
                      )
                    }
                    type="text"
                    inputMode="numeric"
                    placeholder="Enter positive L$ integer"
                    aria-label="Custom L$ amount"
                    style={{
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
                    }}
                  />
                </>
              ) : null}
              {target.kind === "resident" ? (
                <>
                  <div
                    style={{
                      font: "600 10px/1.4 " + t.font,
                      letterSpacing: ".2em",
                      color: V.ink2,
                      marginTop: "14px",
                    }}
                  >
                    Payment note (optional)
                  </div>
                  <FormInput
                    value={payNote}
                    onChange={(e) =>
                      actions.setPayNote(
                        String(e.target.value || "").slice(
                          0,
                          PAY_MAX_DESCRIPTION_BYTES
                        )
                      )
                    }
                    type="text"
                    placeholder="Add a note for the recipient"
                    aria-label="Payment note (optional)"
                    style={{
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
                    }}
                  />
                </>
              ) : null}
              {errorText ? (
                <div
                  aria-live="polite"
                  style={{
                    font: "400 12px/1.6 " + t.font,
                    color: V.err,
                    marginTop: "12px",
                  }}
                >
                  {errorText}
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
                {keyBtn("CANCEL", () => actions.closePayment(), false, false)}
                {keyBtn(
                  ev.amount != null
                    ? "Review " + fmt(ev.amount)
                    : "Review Payment",
                  () => actions.reviewPayment(),
                  true,
                  !ev.valid
                )}
              </div>
            </>
          ) : null}

          {isConfirm ? (
            <>
              <div
                style={{
                  marginTop: "14px",
                  border: "1px solid " + V.pri,
                  borderRadius: V.rs,
                  background: V.surf2,
                  padding: "14px",
                }}
              >
                <div
                  style={{
                    font: "700 11px/1.4 " + t.font,
                    letterSpacing: ".14em",
                    color: V.pri,
                  }}
                >
                  Please confirm exact payment details
                </div>
                {summaryRows.map((r) => (
                  <div
                    key={r.label}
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
                      {r.label}
                    </span>
                    <span
                      style={
                        r.emphasize
                          ? { font: "700 15px/1.35 " + t.font, color: V.pri }
                          : { font: "500 12.5px/1.35 " + t.font, color: V.ink }
                      }
                    >
                      {r.value}
                    </span>
                  </div>
                ))}
              </div>
              {errorText ? (
                <div
                  aria-live="polite"
                  style={{
                    font: "400 12px/1.6 " + t.font,
                    color: V.err,
                    marginTop: "12px",
                  }}
                >
                  {errorText}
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
                {keyBtn("BACK", () => actions.backToPayEntry(), true, false)}
                {keyBtn(
                  "Confirm Pay " + fmt(ev.amount || 0),
                  () => actions.confirmPayment(),
                  false,
                  !ev.valid
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
