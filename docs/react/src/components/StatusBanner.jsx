import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import SurfacePanel from "./SurfacePanel.jsx";

const FALLBACK_V = {
  err: "var(--ktheme-err, #CF6679)",
  pri: "var(--ktheme-pri, #6CFF9A)",
  ink: "var(--ktheme-ink, #E7FFF2)",
  ink2: "var(--ktheme-ink2, #A7C8BC)",
  surf2: "var(--ktheme-surf2, #16241F)",
  outv: "var(--ktheme-outv, #2B463B)",
  rs: "var(--ktheme-rs, 4px)",
};

/**
 * StatusBanner: Shared live-region primitive for inline error banners and
 * async/recovery status panels.
 *
 * - Maps severity="error" -> role="alert" (ARIA19)
 * - Maps severity="status" -> role="status" (ARIA22)
 * - Keeps its live-region wrapper mounted even when inactive/empty so screen
 *   readers (NVDA, JAWS, VoiceOver, TalkBack) reliably announce the first
 *   transition into an error or status state.
 * - Provides a non-color "Error:" text cue for error severity (WCAG 1.4.1 / G14).
 */
export function StatusBanner({
  id,
  severity = "status",
  variant = "inline",
  active,
  title,
  message,
  icon,
  badge,
  badgeStyle,
  actions,
  children,
  align = "center",
  pad: padOverride,
  style,
  panelStyle,
  className = "",
  ...props
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = ctx?.V || FALLBACK_V;
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, system-ui, sans-serif)",
  };
  const LK = ctx?.LK || {};
  const pad = ctx?.pad || "var(--ktheme-pad, 12px)";

  const isError = severity === "error";
  const role = isError ? "alert" : "status";
  const ariaLive = isError ? "assertive" : "polite";
  const hasContent = Boolean(title || message || children || actions);
  const isVisible = active !== undefined ? Boolean(active) : hasContent;
  const accentColor = isError
    ? V.err || "var(--ktheme-err, #FF6C6C)"
    : V.pri || "var(--ktheme-pri, #6CFF9A)";

  const formatMessage = (text) => {
    if (!text) return null;
    if (!isError) return text;
    return /^error:/i.test(String(text).trim())
      ? String(text).trim()
      : `Error: ${text}`;
  };

  if (variant === "panel") {
    return (
      <div
        id={id}
        role={isVisible ? role : undefined}
        aria-live={ariaLive}
        aria-atomic="true"
        data-status-banner="true"
        data-severity={severity}
        data-variant="panel"
        className={className}
        style={isVisible ? style : { minHeight: 0 }}
        {...props}
      >
        {isVisible ? (
          <SurfacePanel
            accent={accentColor}
            pad={padOverride || (align === "center" ? "20px 16px" : "14px")}
            style={{
              background: V.surf2 || FALLBACK_V.surf2,
              textAlign: align,
              display: "flex",
              flexDirection: "column",
              alignItems: align === "center" ? "center" : "stretch",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...panelStyle,
            }}
          >
            {icon && align === "center" ? (
              <div
                aria-hidden="true"
                style={{
                  width: "44px",
                  height: "44px",
                  borderRadius: V.rs || FALLBACK_V.rs,
                  border: "1px solid " + accentColor,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: accentColor,
                }}
              >
                <Icon name={icon} size={22} />
              </div>
            ) : null}

            {badge ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {title ? (
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      letterSpacing: ".18em",
                      color: isError ? accentColor : V.pri,
                    }}
                  >
                    {title}
                  </div>
                ) : null}
                <div style={badgeStyle}>{badge}</div>
              </div>
            ) : title || message ? (
              <div>
                {title ? (
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.3",
                        family: t.dfont || t.font,
                      }),
                      color: V.ink || FALLBACK_V.ink,
                    }}
                  >
                    {title}
                  </div>
                ) : null}
                {message ? (
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.5",
                        family: t.font,
                      }),
                      color: V.ink2 || FALLBACK_V.ink2,
                      marginTop: title ? "4px" : 0,
                      maxWidth: align === "center" ? "280px" : undefined,
                    }}
                  >
                    {formatMessage(message)}
                  </div>
                ) : null}
              </div>
            ) : null}

            {badge && message ? (
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.ink2 || FALLBACK_V.ink2,
                }}
              >
                {formatMessage(message)}
              </div>
            ) : null}

            {children}
            {actions}
          </SurfacePanel>
        ) : null}
      </div>
    );
  }

  return (
    <div
      id={id}
      role={isVisible ? role : undefined}
      aria-live={ariaLive}
      aria-atomic="true"
      data-status-banner="true"
      data-severity={severity}
      data-variant="inline"
      className={className}
      style={
        isVisible
          ? {
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.4",
                family: t.font,
              }),
              color: isError ? accentColor : V.ink2 || FALLBACK_V.ink2,
              border: "1px solid " + (isError ? accentColor : V.outv),
              borderRadius: V.rs || FALLBACK_V.rs,
              padding: padOverride || `calc(${pad} * 0.5)`,
              display: "flex",
              alignItems: "flex-start",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...style,
            }
          : { minHeight: 0 }
      }
      {...props}
    >
      {isVisible ? (
        <>
          {icon ? (
            <Icon
              name={icon}
              size={14}
              aria-hidden="true"
              style={{ color: accentColor, marginTop: "1px", flexShrink: 0 }}
            />
          ) : null}
          <div style={{ flex: 1, minWidth: 0 }}>
            {title ? (
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  marginBottom: message ? "2px" : 0,
                }}
              >
                {title}
              </div>
            ) : null}
            {message ? <span>{formatMessage(message)}</span> : null}
            {children}
          </div>
          {actions}
        </>
      ) : null}
    </div>
  );
}

export default StatusBanner;
