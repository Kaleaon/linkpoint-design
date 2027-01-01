import { Component } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import Icon from "./Icon.jsx";
import CrystalLoader from "./CrystalLoader.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export class GlobalErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    if (this.props.onCatch) {
      this.props.onCatch(error, errorInfo);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          aria-atomic="true"
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: "15px",
            padding: "34px 26px",
            textAlign: "center",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: "62px",
              height: "62px",
              flex: "none",
              borderRadius: "var(--ktheme-rp, 12px)",
              border: "1px solid var(--ktheme-err, #FF6C6C)",
              background:
                "color-mix(in srgb, var(--ktheme-err, #FF6C6C) 10%, transparent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "var(--ktheme-err, #FF6C6C)",
            }}
          >
            <Icon name="alert-triangle" size={28} />
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: "sans-serif",
              }),
              letterSpacing: ".18em",
              color: "var(--ktheme-err, #FF6C6C)",
            }}
          >
            Error:
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-base, 15px)",
                lineHeight: "1.3",
                family: "sans-serif",
              }),
              letterSpacing: ".1em",
              color: "var(--ktheme-err, #FF6C6C)",
            }}
          >
            SCREEN EXECUTION EXCEPTION
          </div>
          <div
            style={{
              maxWidth: "320px",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.6",
                family: "sans-serif",
              }),
              // D153: was hardcoded white .7 — unreadable on light palette
              // bgs (7/37 below 4.5). V.ink2 arrives as a prop from
              // ScreenBody (the boundary is a class, no hooks); fallback
              // is the default palette's ink2.
              color: this.props.ink2 || "var(--ktheme-ink2, #A7C8BC)",
            }}
          >
            {this.state.error?.message ||
              "An unexpected error occurred in viewer component tree."}
          </div>
          <div
            onClick={this.handleReset}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                this.handleReset();
              }
            }}
            style={{
              minHeight: "44px",
              padding: "0 22px",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "var(--ktheme-r-control, 8px)",
              background: "var(--ktheme-err, #FF6C6C)",
              color: "var(--ktheme-onerr, #FFFFFF)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: "sans-serif",
              }),
              letterSpacing: ".18em",
              cursor: "pointer",
              gap: "8px",
            }}
            role="button"
            aria-label="Retry component"
            tabIndex={0}
          >
            <Icon name="refresh-cw" size={14} />
            RETRY SCREEN EXECUTION
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

// Ported from the `stateBlock` computation + its <sc-if> template block —
// the shared loading/empty/error UI shown in place of a screen's normal body.
export default function StateBlock() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, condPack, stateBlockActive } = useTheme();
  if (!stateBlockActive || !condPack) return null;
  const isError = state.cond === "error" || state.recoveryState === "failed";
  const isLoading = state.cond === "loading";

  const handleAction = () => {
    if (isError) {
      actions?.setCond?.("normal");
      actions?.attemptReconnection?.(1);
    } else if (actions?.setCond) {
      actions.setCond("normal");
    }
  };

  return (
    <div
      data-testid="state-block"
      role={isError ? "alert" : "status"}
      aria-atomic="true"
      style={{
        flex: 1,
        minHeight: "320px",
        width: "100%",
        boxSizing: "border-box",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "15px",
        padding: "34px 26px",
        textAlign: "center",
      }}
    >
      {/* Loading swaps the lucide glyph for the crystal loader; empty/error keep the
          glyph, which carries the specific meaning (inbox, plug-zap, cloud-off, …). */}
      {isLoading ? (
        <CrystalLoader />
      ) : (
        <div
          aria-hidden="true"
          style={{
            width: "62px",
            height: "62px",
            flex: "none",
            borderRadius: V.rp,
            border: "1px solid " + (isError ? V.err : V.outv),
            background: V.surf,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: isError ? V.err : V.pri,
          }}
        >
          <Icon name={condPack.icon} size={26} />
        </div>
      )}
      {isError ? (
        <div
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".18em",
            color: V.err,
          }}
        >
          Error:
        </div>
      ) : null}
      <div
        style={{
          ...createTypographyStyle({
            weight: "700",
            size: "var(--ktheme-font-size-base, 15px)",
            lineHeight: "1.3",
            family: t.dfont,
          }),
          letterSpacing: V.tls,
          color: isError ? V.err : V.ink,
        }}
      >
        {condPack.title}
      </div>
      <div
        style={{
          maxWidth: "300px",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-small, 12px)",
            lineHeight: "1.7",
            family: t.font,
          }),
          color: V.ink2,
        }}
      >
        {condPack.body}
      </div>
      {condPack.bar ? (
        <div
          style={{
            width: "216px",
            height: "4px",
            borderRadius: V.rIndicator ?? "var(--ktheme-r-indicator, 2px)",
            background: V.surf2,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: Math.round(condPack.bar * 100) + "%",
              height: "100%",
              background: V.pri,
            }}
          />
        </div>
      ) : null}
      {condPack.log ? (
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.75",
              family: t.font,
            }),
            color: V.ink2,
            textAlign: "left",
            border: "1px dashed " + V.outv,
            borderRadius: V.rs,
            padding: "8px 10px",
            maxWidth: "300px",
          }}
        >
          {condPack.log.map((ln, i) => (
            <div key={i}>{ln}</div>
          ))}
        </div>
      ) : null}
      {condPack.btn ? (
        <button
          type="button"
          onClick={handleAction}
          style={{
            minHeight: "44px",
            padding: "0 22px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: isError ? V.err : V.pri,
            color: isError ? V.onerr || V.ink : V.onpri,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".18em",
            cursor: "pointer",
            border: "none",
          }}
          role="button"
          aria-label={condPack.btn}
          tabIndex={0}
        >
          {condPack.btn}
        </button>
      ) : null}
    </div>
  );
}
