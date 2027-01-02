import { useState, useCallback } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { resolveChromeProfile, stargateDialogStyle } from "../theme/look.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

/**
 * BlockKeypad — Authentic 24th-century LCARS block-matrix numeric keypad.
 * Provides tactile numeric input for Linden Dollar payments, sim coordinates,
 * and quantity adjustments with flush rectangular buttons, structural gaps,
 * and digital readout telemetry.
 */
export default function BlockKeypad({
  title = "ENTER VALUE",
  subtitle,
  systemCode = "OPS-03-KEYPAD",
  initialValue = "",
  unit = "L$",
  unitPosition = "prefix", // "prefix" | "suffix"
  presets = [100, 250, 500, 1000],
  allowDecimal = false,
  max,
  onConfirm,
  onCancel,
}) {
  const { V, t, LK, layoutId, pad, ink } = useTheme();
  const [value, setValue] = useState(String(initialValue || ""));

  const handleDigit = useCallback(
    (digit) => {
      setValue((prev) => {
        if (digit === "." && prev.includes(".")) return prev;
        if (prev === "0" && digit !== ".") return String(digit);
        const next = prev + digit;
        if (max != null && Number(next) > max) return prev;
        return next;
      });
    },
    [max]
  );

  const handleBackspace = useCallback(() => {
    setValue((prev) => (prev.length > 1 ? prev.slice(0, -1) : ""));
  }, []);

  const handleClear = useCallback(() => {
    setValue("");
  }, []);

  const handlePreset = useCallback((preset) => {
    setValue(String(preset));
  }, []);

  // Container-scoped keyboard navigation & direct numeric typing
  const handleContainerKeyDown = useCallback(
    (e) => {
      if (e.defaultPrevented) return;
      if (e.key >= "0" && e.key <= "9") {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === "." && allowDecimal) {
        e.preventDefault();
        handleDigit(".");
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Enter") {
        const isInteractiveTarget =
          e.target instanceof Element &&
          Boolean(
            e.target.closest(
              'button, [role="button"], a[href], input, select, textarea'
            )
          );
        if (!isInteractiveTarget) {
          e.preventDefault();
          const currentNum = Number(value) || 0;
          if (currentNum > 0 && onConfirm) onConfirm(currentNum);
        }
      }
    },
    [handleDigit, handleBackspace, onConfirm, value, allowDecimal]
  );

  const numVal = Number(value) || 0;
  const chromeProfile = resolveChromeProfile(layoutId, LK, V);
  const isLcars = chromeProfile === "LCARS_SPLIT_FRAME";
  const stargateDialog = stargateDialogStyle(V, { layoutId, LK });
  const controlRadius = V.rControl ?? "var(--ktheme-r-control, 4px)";
  const btnRadius = isLcars ? "0px" : controlRadius;
  const dfontVar = `var(--ktheme-display-font, ${
    t?.dfont || t?.font || '"JetBrains Mono", monospace'
  })`;
  const fontVar = `var(--ktheme-font-family, ${
    t?.font || '"JetBrains Mono", monospace'
  })`;
  const mfontVar = `var(--ktheme-mono-font, ${
    t?.mfont || '"JetBrains Mono", monospace'
  })`;

  const keyStyle = {
    flex: 1,
    minHeight:
      V.touchTargetMinMobile || "var(--ktheme-touch-target-min-mobile, 44px)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: V.surf2,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderRadius: btnRadius,
    font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-large, 18px)/1 ${dfontVar}`,
    fontFamily: dfontVar,
    fontSize: "var(--ktheme-font-size-large, 18px)",
    fontWeight: "var(--ktheme-font-weight-bold, 700)",
    lineHeight: "1",
    cursor: "pointer",
    userSelect: "none",
    transition: "background 0.1s ease",
    ...stargateDialog.button,
  };

  const actionBtn = (primary = false, danger = false) => ({
    flex: 1,
    minHeight:
      V.touchTargetMinMobile || "var(--ktheme-touch-target-min-mobile, 44px)",
    padding: "0 16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    cursor: "pointer",
    background: primary ? V.pri : danger ? V.err || "#dc2626" : V.surf2,
    color: primary
      ? ink(V.pri, [V.bg, V.onpri, V.ink])
      : danger
        ? V.onerr || "var(--ktheme-onerr, #fff)"
        : V.ink,
    border:
      "1px solid " + (primary ? V.pri : danger ? V.err || "#dc2626" : V.outv),
    borderRadius: isLcars ? (primary ? "0 22px 22px 0" : "0px") : V.rs,
    font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-small, 12px)/1 ${dfontVar}`,
    fontFamily: dfontVar,
    fontSize: "var(--ktheme-font-size-small, 12px)",
    fontWeight: "var(--ktheme-font-weight-bold, 700)",
    lineHeight: "1",
    letterSpacing: ".14em",
    whiteSpace: "nowrap",
    ...stargateDialog.button,
  });

  return (
    <AccessibleDialogPortal
      isOpen={true}
      isModal={true}
      closeOnEscape={true}
      onClose={onCancel}
      ariaLabel={title}
      role="dialog"
    >
      <div
        onKeyDown={handleContainerKeyDown}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: V.z?.modal ?? "var(--ktheme-z-modal, 500)",
          background: "rgba(0,0,0,0.72)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px",
          backdropFilter: "blur(6px)",
          WebkitBackdropFilter: "blur(6px)",
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget && onCancel) onCancel();
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "360px",
            background: V.surf,
            border: isLcars ? "none" : "1px solid " + V.outv,
            borderLeft: isLcars ? "6px solid " + V.pri : undefined,
            borderRadius: isLcars ? "0px" : V.rp,
            boxShadow: "0 12px 36px rgba(0,0,0,0.45)",
            padding: pad,
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            ...stargateDialog.sheet,
          }}
        >
          {/* Header with LCARS alphanumeric subsystem code */}
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <div>
              <div
                style={{
                  font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-small, 9px)/1 ${dfontVar}`,
                  fontFamily: dfontVar,
                  fontSize: "var(--ktheme-font-size-small, 9px)",
                  fontWeight: "var(--ktheme-font-weight-bold, 700)",
                  lineHeight: "1",
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                  textTransform: "uppercase",
                }}
              >
                [{systemCode}]
              </div>
              <div
                style={{
                  font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-base, 15px)/1.2 ${dfontVar}`,
                  fontFamily: dfontVar,
                  fontSize: "var(--ktheme-font-size-base, 15px)",
                  fontWeight: "var(--ktheme-font-weight-bold, 700)",
                  lineHeight: "1.2",
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                {title}
              </div>
              {subtitle && (
                <div
                  style={{
                    font: `var(--ktheme-font-weight-regular, 400) var(--ktheme-font-size-small, 12px)/1.3 ${fontVar}`,
                    fontFamily: fontVar,
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    fontWeight: "var(--ktheme-font-weight-regular, 400)",
                    lineHeight: "1.3",
                    color: V.ink2,
                    marginTop: "2px",
                  }}
                >
                  {subtitle}
                </div>
              )}
            </div>
            <KInteractive
              as="button"
              onClick={onCancel}
              style={{
                width: "44px",
                height: "44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "transparent",
                border: "none",
                color: V.ink2,
                cursor: "pointer",
              }}
              aria-label="Close keypad"
            >
              <Icon name="x" size={18} />
            </KInteractive>
          </div>

          {/* Glowing Readout Display Well */}
          <div
            style={{
              padding: "12px 14px",
              background: V.bg || "#000",
              border: "1px solid " + V.outv,
              borderLeft: "4px solid " + (V.ok || V.pri),
              borderRadius: isLcars ? "0px" : controlRadius,
              display: "flex",
              alignItems: "baseline",
              justifyContent: "space-between",
              ...stargateDialog.input,
            }}
          >
            <span
              style={{
                font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-small, 12px)/1 ${dfontVar}`,
                fontFamily: dfontVar,
                fontSize: "var(--ktheme-font-size-small, 12px)",
                fontWeight: "var(--ktheme-font-weight-bold, 700)",
                lineHeight: "1",
                letterSpacing: ".12em",
                color: V.ink2,
              }}
            >
              {unitPosition === "prefix" ? unit : "AMOUNT"}
            </span>
            <div
              style={{ display: "flex", alignItems: "baseline", gap: "4px" }}
            >
              <span
                style={{
                  font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-h1, 28px)/1 ${mfontVar}`,
                  fontFamily: mfontVar,
                  fontSize: "var(--ktheme-font-size-h1, 28px)",
                  fontWeight: "var(--ktheme-font-weight-bold, 700)",
                  lineHeight: "1",
                  color: V.pri,
                  letterSpacing: ".04em",
                }}
              >
                {value || "0"}
              </span>
              {unitPosition === "suffix" && (
                <span
                  style={{
                    font: `var(--ktheme-font-weight-medium, 600) var(--ktheme-font-size-small, 12px)/1 ${fontVar}`,
                    fontFamily: fontVar,
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    fontWeight: "var(--ktheme-font-weight-medium, 600)",
                    lineHeight: "1",
                    color: V.ink2,
                  }}
                >
                  {unit}
                </span>
              )}
            </div>
          </div>

          {/* Quick Amount Presets */}
          {presets && presets.length > 0 && (
            <div style={{ display: "flex", gap: "4px" }}>
              {presets.map((p) => (
                <KInteractive
                  key={p}
                  as="button"
                  onClick={() => handlePreset(p)}
                  style={{
                    flex: 1,
                    minHeight:
                      V.touchTargetMinMobile ||
                      "var(--ktheme-touch-target-min-mobile, 44px)",
                    background: Number(value) === p ? V.pri : V.surf2,
                    color:
                      Number(value) === p
                        ? ink(V.pri, [V.bg, V.onpri, V.ink])
                        : V.ink,
                    border:
                      "1px solid " + (Number(value) === p ? V.pri : V.outv),
                    borderRadius: isLcars ? "0px" : controlRadius,
                    font: `var(--ktheme-font-weight-bold, 700) var(--ktheme-font-size-small, 12px)/1 ${dfontVar}`,
                    fontFamily: dfontVar,
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    fontWeight: "var(--ktheme-font-weight-bold, 700)",
                    lineHeight: "1",
                    letterSpacing: ".08em",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    ...stargateDialog.button,
                  }}
                >
                  +{p}
                </KInteractive>
              ))}
            </div>
          )}

          {/* 4x3 Block Matrix Keypad */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div style={{ display: "flex", gap: "4px" }}>
              {["7", "8", "9"].map((d) => (
                <KInteractive
                  key={d}
                  as="button"
                  data-primary={d === "7" ? "true" : undefined}
                  onClick={() => handleDigit(d)}
                  style={keyStyle}
                >
                  {d}
                </KInteractive>
              ))}
            </div>
            <div style={{ display: "flex", gap: "4px" }}>
              {["4", "5", "6"].map((d) => (
                <KInteractive
                  key={d}
                  as="button"
                  onClick={() => handleDigit(d)}
                  style={keyStyle}
                >
                  {d}
                </KInteractive>
              ))}
            </div>
            <div style={{ display: "flex", gap: "4px" }}>
              {["1", "2", "3"].map((d) => (
                <KInteractive
                  key={d}
                  as="button"
                  onClick={() => handleDigit(d)}
                  style={keyStyle}
                >
                  {d}
                </KInteractive>
              ))}
            </div>
            <div style={{ display: "flex", gap: "4px" }}>
              {allowDecimal ? (
                <KInteractive
                  as="button"
                  onClick={() => handleDigit(".")}
                  style={keyStyle}
                >
                  .
                </KInteractive>
              ) : (
                <KInteractive
                  as="button"
                  onClick={handleClear}
                  style={{
                    ...keyStyle,
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    letterSpacing: ".1em",
                    color: V.err || "#dc2626",
                  }}
                >
                  CLR
                </KInteractive>
              )}
              <KInteractive
                as="button"
                onClick={() => handleDigit("0")}
                style={keyStyle}
              >
                0
              </KInteractive>
              <KInteractive
                as="button"
                onClick={handleBackspace}
                style={{
                  ...keyStyle,
                  fontSize: "var(--ktheme-font-size-medium, 14px)",
                  color: V.ink2,
                }}
                aria-label="Backspace"
              >
                <Icon name="delete" size={18} />
              </KInteractive>
            </div>
          </div>

          {/* Actions Footer */}
          <div style={{ display: "flex", gap: "6px", marginTop: "4px" }}>
            <KInteractive
              as="button"
              onClick={onCancel}
              style={actionBtn(false)}
            >
              CANCEL
            </KInteractive>
            <KInteractive
              as="button"
              onClick={() => {
                if (numVal > 0 && onConfirm) onConfirm(numVal);
              }}
              style={actionBtn(true)}
              disabled={numVal <= 0}
            >
              CONFIRM
            </KInteractive>
          </div>
        </div>
      </div>
    </AccessibleDialogPortal>
  );
}
