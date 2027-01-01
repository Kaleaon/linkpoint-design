import { useEffect, useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import { DIALOGS } from "../theme/dialogs.js";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import FormField from "./FormField.jsx";
import FormInput from "./FormInput.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { stargateDialogStyle } from "../theme/look.js";

export function validateCustomPaymentAmount(rawValue, availableBalance) {
  const trimmed = String(rawValue ?? "").trim();
  if (!trimmed) {
    return {
      valid: false,
      amount: null,
      exceedsBalance: false,
      error: "Enter a payment amount in L$.",
    };
  }
  if (/^-\d+(\.\d+)?$/.test(trimmed)) {
    return {
      valid: false,
      amount: null,
      exceedsBalance: false,
      error: "Amount must be a positive number.",
    };
  }
  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      amount: null,
      exceedsBalance: false,
      error: "Enter a valid whole number in L$.",
    };
  }
  const amount = Number(trimmed);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return {
      valid: false,
      amount: null,
      exceedsBalance: false,
      error: "Amount must be greater than L$ 0.",
    };
  }
  if (
    typeof availableBalance === "number" &&
    Number.isFinite(availableBalance) &&
    amount > availableBalance
  ) {
    return {
      valid: false,
      amount,
      exceedsBalance: true,
      error: `Exceeds available balance (L$ ${availableBalance.toLocaleString(
        "en-US"
      )}).`,
    };
  }
  return {
    valid: true,
    amount,
    exceedsBalance: false,
    error: "",
  };
}

// Ported from the `dialog` computation + its <sc-if> block — the 6 SL
// "system moment" sheets (llDialog, Permissions, Inventory offer, Teleport
// lure, Pay L$, Region restart).
export default function SystemDialog() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, layoutId } = useThemeTokens();
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customAmount, setCustomAmount] = useState("");
  const [validationError, setValidationError] = useState("");
  const customInputRef = useRef(null);

  const dlg =
    state.dialog &&
    (typeof state.dialog === "object" ? state.dialog : DIALOGS[state.dialog]);

  const isPaymentDialog = state.dialog === "Pay L$" || dlg?.kind === "PAYMENT";
  const availableBalance =
    typeof dlg?.balance === "number"
      ? dlg.balance
      : typeof state.lindenBalance === "number"
        ? state.lindenBalance
        : 4250;

  useEffect(() => {
    setShowCustomInput(false);
    setCustomAmount("");
    setValidationError("");
  }, [state.dialog]);

  useEffect(() => {
    if (showCustomInput && customInputRef.current) {
      customInputRef.current.focus();
    }
  }, [showCustomInput]);

  if (!dlg) return null;

  const liveValidation = customAmount.trim()
    ? validateCustomPaymentAmount(customAmount, availableBalance)
    : null;
  const exceedsBalance = Boolean(liveValidation?.exceedsBalance);

  const dialogKey =
    typeof state.dialog === "string"
      ? state.dialog
      : dlg.kind || dlg.title || "custom";

  const handleCustomSubmit = () => {
    const result = validateCustomPaymentAmount(customAmount, availableBalance);
    if (!result.valid) {
      setValidationError(result.error);
      return;
    }
    setValidationError("");
    actions.dispatchIntent("DIALOG_ACTION", {
      dialogKey,
      actionId: "CUSTOM_PAYMENT",
      label: `L$ ${result.amount.toLocaleString("en-US")}`,
      title: dlg.title,
      amount: result.amount,
    });
  };

  const handleTopUp = () => {
    actions.dispatchIntent("DIALOG_ACTION", {
      dialogKey,
      actionId: "TOP_UP_LINDEN",
      label: "TOP UP L$",
      title: dlg.title,
    });
  };

  const handleDialogButton = (b) => {
    if (
      isPaymentDialog &&
      typeof b.label === "string" &&
      b.label.trim().toUpperCase() === "OTHER AMOUNT"
    ) {
      setShowCustomInput(true);
      setValidationError("");
      if (customInputRef.current) {
        customInputRef.current.focus();
      }
      return;
    }
    const hasPick = typeof b.pick === "function";
    actions.dispatchIntent("DIALOG_ACTION", {
      dialogKey,
      actionId: b.label,
      label: b.label,
      title: dlg.title,
      ...(hasPick ? { suppressToast: true } : {}),
    });
    if (hasPick) {
      try {
        b.pick();
      } catch (err) {
        console.error("SystemDialog: error in button pick callback", err);
      }
    }
  };

  const stargateDialog = stargateDialogStyle(V, {
    layoutId: layoutId || state.layout,
    LK,
  });

  const btnBase = {
    flex: "1 1 40%",
    minHeight: "46px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    background: "transparent",
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.font,
    }),
    letterSpacing: ".14em",
    color: V.ink,
    textAlign: "center",
    padding: "0 8px",
    cursor: "pointer",
    ...stargateDialog.button,
  };

  const customHelperText = liveValidation?.valid
    ? `Available: L$ ${availableBalance.toLocaleString(
        "en-US"
      )} · Balance after: L$ ${(
        availableBalance - liveValidation.amount
      ).toLocaleString("en-US")}`
    : `Available balance: L$ ${availableBalance.toLocaleString("en-US")}`;

  return (
    <AccessibleDialogPortal
      isOpen={!!dlg}
      onClose={() => actions.dispatchIntent("DIALOG_CLOSE", { dialogKey })}
      ariaLabelledby="dialog-title"
      ariaDescribedby="dialog-desc"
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
          data-testid="system-dialog-sheet"
          style={{
            width: "100%",
            background: V.surf,
            borderTop: "1px solid " + V.pri,
            borderRadius: V.rl + " " + V.rl + " 0 0",
            padding: "18px 16px 22px",
            ...stargateDialog.sheet,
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
            <Icon name={dlg.icon} size={18} style={{ color: V.pri }} />
            <span
              style={{
                flex: 1,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".2em",
                color: V.pri,
              }}
            >
              {dlg.kind}
            </span>
            <span
              onClick={() =>
                actions.dispatchIntent("DIALOG_CLOSE", {
                  dialogKey,
                })
              }
              role="button"
              tabIndex={0}
              aria-label="Close dialog"
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.dispatchIntent("DIALOG_CLOSE", {
                    dialogKey,
                  });
                }
              }}
              style={{
                position: "relative",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              CLOSE
            </span>
          </div>
          <div
            id="dialog-title"
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.35",
                family: t.font,
              }),
              color: V.ink,
            }}
          >
            {dlg.title}
          </div>
          <div
            id="dialog-desc"
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.65",
                family: t.font,
              }),
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            {dlg.body}
          </div>
          {dlg.meta ? (
            <div
              data-testid="system-dialog-meta"
              style={{
                marginTop: "10px",
                border: "1px dashed " + V.outv,
                borderRadius: V.rs,
                padding: "9px",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.6",
                  family: t.font,
                }),
                color: V.ink2,
                ...stargateDialog.meta,
              }}
            >
              {dlg.meta}
            </div>
          ) : null}
          {isPaymentDialog && showCustomInput ? (
            <div
              data-testid="custom-payment-section"
              style={{
                marginTop: "12px",
                padding: "12px",
                border: "1px solid " + (exceedsBalance ? V.err : V.outv),
                borderRadius: V.rs,
                background: V.bg,
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                ...stargateDialog.input,
              }}
            >
              <FormField
                id="custom-payment-amount"
                label="CUSTOM AMOUNT (L$)"
                helperText={customHelperText}
                error={validationError}
              >
                <FormInput
                  ref={customInputRef}
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter L$ amount"
                  value={customAmount}
                  onChange={(e) => {
                    const nextVal = e.target.value;
                    setCustomAmount(nextVal);
                    if (validationError) {
                      const nextCheck = validateCustomPaymentAmount(
                        nextVal,
                        availableBalance
                      );
                      setValidationError(
                        nextCheck.valid ? "" : nextCheck.error
                      );
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCustomSubmit();
                    }
                  }}
                  style={{
                    minHeight: "44px",
                    height: "44px",
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "0 10px",
                    border: "1px solid " + (validationError ? V.err : V.outv),
                    borderRadius: V.rs,
                    background: V.surf,
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink,
                    ...stargateDialog.input,
                  }}
                />
              </FormField>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                }}
              >
                <button
                  type="button"
                  data-testid="custom-payment-submit"
                  onClick={handleCustomSubmit}
                  style={{
                    ...btnBase,
                    background: V.pri,
                    color: V.onpri,
                    borderColor: V.pri,
                  }}
                >
                  {liveValidation?.valid
                    ? `PAY L$ ${liveValidation.amount.toLocaleString("en-US")}`
                    : "PAY CUSTOM AMOUNT"}
                </button>
                <button
                  type="button"
                  data-testid="custom-payment-topup"
                  onClick={handleTopUp}
                  style={{
                    ...btnBase,
                    ...(exceedsBalance
                      ? {
                          borderColor: V.pri,
                          color: V.pri,
                        }
                      : null),
                  }}
                >
                  TOP UP L$
                </button>
              </div>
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
            {/* Every button closes the sheet and posts a toast via central intent dispatch */}
            {dlg.buttons.map((b, i) => {
              const isOtherAmountActive =
                isPaymentDialog &&
                showCustomInput &&
                typeof b.label === "string" &&
                b.label.trim().toUpperCase() === "OTHER AMOUNT";
              return (
                <div
                  key={i}
                  data-primary={b.primary ? "true" : undefined}
                  aria-expanded={
                    isPaymentDialog &&
                    typeof b.label === "string" &&
                    b.label.trim().toUpperCase() === "OTHER AMOUNT"
                      ? showCustomInput
                      : undefined
                  }
                  onClick={() => handleDialogButton(b)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleDialogButton(b);
                    }
                  }}
                  style={{
                    ...btnBase,
                    ...(b.primary
                      ? {
                          background: V.pri,
                          color: V.onpri,
                          borderColor: V.pri,
                        }
                      : isOtherAmountActive
                        ? { borderColor: V.pri, color: V.pri }
                        : b.dim
                          ? { color: V.ink2 }
                          : null),
                  }}
                >
                  {b.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
