import { useContext } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import ActionButton from "./ActionButton.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

const FALLBACK_V = {
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  err: "var(--ktheme-err)",
  rs: "4px",
  rl: "8px",
  z: {
    overlay: 100,
    modal: 500,
  },
};

/**
 * Structured worn-HUD management panel replacing mixed dropdown/inline button
 * rows. Each attached HUD row provides a clear visibility toggle, attachment
 * metadata, and dedicated Adjust and Detach actions with >= 44px touch targets.
 */
export default function WornHudPanel({
  isOpen = true,
  huds = [],
  hudOn = {},
  detachedIds = {},
  adjustingId = null,
  onToggleVisibility = () => {},
  onAdjust = () => {},
  onDetach = () => {},
  onReattach = () => {},
  onClose = () => {},
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = {
    ...FALLBACK_V,
    ...(ctx?.V || {}),
    z: { ...FALLBACK_V.z, ...(ctx?.V?.z || {}) },
  };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };

  const attachedHuds = huds.filter((h) => !detachedIds[h.id]);
  const detachedHuds = huds.filter((h) => !!detachedIds[h.id]);

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabel="Worn HUDs"
    >
      <div
        data-testid="worn-hud-panel-backdrop"
        onClick={onClose}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0,0,0,.55)",
          zIndex: V.z?.modal ?? 500,
        }}
      >
        <SurfacePanel
          data-testid="worn-hud-panel"
          pad="14px 16px 20px"
          accent={V.pri}
          onClick={(e) => e.stopPropagation()}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            borderRadius: (V.rl || "8px") + " " + (V.rl || "8px") + " 0 0",
            maxHeight: "62%",
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "9px",
              minHeight: "44px",
            }}
          >
            <Icon name="layers" size={17} style={{ color: V.pri }} />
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
              WORN HUDS
            </span>
            <KInteractive
              as="button"
              onClick={onClose}
              label="Done picking HUDs"
              data-testid="worn-hud-panel-done"
              style={{
                minHeight: "44px",
                minWidth: "44px",
                padding: "0 10px",
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.outv,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink,
                cursor: "pointer",
              }}
            >
              DONE
            </KInteractive>
          </div>

          <div
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.5",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            Toggle visibility, adjust placement, or detach worn HUD attachments.
          </div>

          <div
            role="list"
            aria-label="Attached HUDs"
            style={{ display: "flex", flexDirection: "column", gap: "8px" }}
          >
            {attachedHuds.map((h) => {
              const visible = !!hudOn[h.id];
              const isAdjusting = adjustingId === h.id;
              return (
                <div
                  key={h.id}
                  role="listitem"
                  data-testid={`worn-hud-row-${h.id}`}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    padding: "6px 8px",
                    borderRadius: V.rs,
                    background: V.surf2,
                    border: "1px solid " + (isAdjusting ? V.pri : V.outv),
                  }}
                >
                  <KInteractive
                    as="button"
                    role="switch"
                    aria-checked={visible}
                    aria-label={`Toggle visibility for ${h.name}`}
                    data-testid={`worn-hud-visibility-${h.id}`}
                    onClick={() => onToggleVisibility(h.id)}
                    style={{
                      minWidth: "44px",
                      minHeight: "44px",
                      flex: "none",
                      borderRadius: V.rs,
                      border: "1px solid " + (visible ? V.pri : V.outv),
                      background: visible ? V.pri : "transparent",
                      color: visible ? V.onpri : V.ink2,
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Icon name={visible ? "eye" : "eye-off"} size={16} />
                  </KInteractive>

                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-body, 13px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                        color: visible ? V.ink : V.ink2,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h.name}
                    </div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.3",
                          family: t.font,
                        }),
                        color: V.ink2,
                      }}
                    >
                      {visible ? "Visible" : "Hidden"} · {h.attach} · {h.w}×
                      {h.h}
                      px
                    </div>
                  </div>

                  <ActionButton
                    data-testid={`worn-hud-adjust-${h.id}`}
                    variant={isAdjusting ? "primary" : "default"}
                    label={`Adjust ${h.name}`}
                    onClick={() => onAdjust(h)}
                    style={{
                      minHeight: "44px",
                      minWidth: "44px",
                      padding: "0 10px",
                    }}
                  >
                    <Icon name="move" size={14} />
                    <span>Adjust</span>
                  </ActionButton>

                  <ActionButton
                    data-testid={`worn-hud-detach-${h.id}`}
                    danger
                    label={`Detach ${h.name}`}
                    onClick={() => onDetach(h)}
                    style={{
                      minHeight: "44px",
                      minWidth: "44px",
                      padding: "0 10px",
                      borderColor: V.err || V.outv,
                      color: V.err || V.ink,
                    }}
                  >
                    <Icon name="unlink" size={14} />
                    <span>Detach</span>
                  </ActionButton>
                </div>
              );
            })}
          </div>

          {detachedHuds.length > 0 ? (
            <div
              style={{
                marginTop: "6px",
                paddingTop: "8px",
                borderTop: "1px solid " + V.outv,
                display: "flex",
                flexDirection: "column",
                gap: "6px",
              }}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  letterSpacing: ".12em",
                  color: V.ink2,
                }}
              >
                DETACHED ({detachedHuds.length})
              </span>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {detachedHuds.map((h) => (
                  <ActionButton
                    key={h.id}
                    data-testid={`worn-hud-reattach-${h.id}`}
                    label={`Re-attach ${h.name}`}
                    onClick={() => onReattach(h)}
                    style={{ minHeight: "44px" }}
                  >
                    <Icon name="plus" size={14} />
                    <span>{h.name}</span>
                  </ActionButton>
                ))}
              </div>
            </div>
          ) : null}
        </SurfacePanel>
      </div>
    </AccessibleDialogPortal>
  );
}
