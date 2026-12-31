import { useEffect } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { DETAIL, RADAR_AVATARS } from "../data/content.js";
import Icon from "./Icon.jsx";
import RadarScope from "./RadarScope.jsx";
import { SkeletonDetail } from "./Skeletons.jsx";
import Heading from "./Heading.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { DECLUTTER_CONTRACTS } from "../theme/declutterContracts.js";

// Ported from the `isSplit` <sc-if> block — the 44% detail pane shown next to
// the main screen on split (tablet/foldable) devices. Per
// docs/declutter-contracts.v1.json the pane starts collapsed behind a toggle
// rail on every screen (Chat's Thread Context included); screens with detail
// data keep their detail rows, the rest get the radar/map pane (shared
// RadarScope + MINI position readout).
// D222 (W12 piece 2): the radar/map pane has a scope switch — the header's
// ⌘K chip and the ⌘K / Ctrl+K shortcut cycle both → radar → map → both.
export default function SplitDetail({
  defaultOpen,
  sidePaneVisible: sidePaneVisibleProp,
  onToggleSidePane,
} = {}) {
  const { V, t, d, isFloat, scr } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();

  const isSplit = d.split && !isFloat && scr !== "Login";
  const isLoading = state?.cond === "loading";
  const dd = DETAIL[scr];
  const isChatScreen = scr === "Chat";
  // One pane, one visibility: the declutter split-pane state and Chat's
  // side-pane state are kept in sync by togglePane so either toggle (rail,
  // header, ScreenBody prop) drives the same open/collapsed pane.
  const isOpen =
    defaultOpen !== undefined
      ? Boolean(defaultOpen)
      : state?.splitPaneVisible !== undefined
        ? Boolean(state.splitPaneVisible)
        : Boolean(DECLUTTER_CONTRACTS.splitPane.defaultVisible);
  const sidePaneVisible =
    sidePaneVisibleProp !== undefined
      ? Boolean(sidePaneVisibleProp)
      : Boolean(state?.sidePaneVisible);
  const togglePane = () => {
    const next = !isOpen;
    if (typeof actions?.setSplitPaneVisible === "function") {
      actions.setSplitPaneVisible(next);
    } else if (typeof actions?.toggleSplitPaneVisible === "function") {
      actions.toggleSplitPaneVisible();
    }
    if (typeof actions?.setSidePaneVisible === "function") {
      actions.setSidePaneVisible(next);
    } else if (sidePaneVisible !== next) {
      const flip = onToggleSidePane || actions?.toggleSidePaneVisible;
      if (flip) flip();
    }
  };
  const paneMode = state?.paneMode || "both";
  const cyclePaneMode = actions.cyclePaneMode;
  const paneTitle =
    paneMode === "radar" ? "RADAR" : paneMode === "map" ? "MAP" : "RADAR · MAP";
  const paneModeAria =
    "Switch pane scope, currently showing " +
    (paneMode === "radar"
      ? "radar only"
      : paneMode === "map"
        ? "map only"
        : "radar and map") +
    ". Activate to switch, or press Command K";

  // D222: ⌘K / Ctrl+K cycles the pane scope while the radar/map pane is
  // mounted. Typing fields keep the key (never hijack text entry). The
  // effect lives here, not in App, so the shortcut only exists when the
  // pane does — the RadialPieMenu window-keydown pattern (D42).
  useEffect(() => {
    if (!isSplit || !isOpen || isLoading || dd || !cyclePaneMode) return;
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && (e.key === "k" || e.key === "K")) {
        const tg = e.target;
        if (
          tg &&
          (tg.tagName === "INPUT" ||
            tg.tagName === "TEXTAREA" ||
            tg.tagName === "SELECT" ||
            tg.isContentEditable)
        )
          return;
        e.preventDefault();
        cyclePaneMode();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isSplit, isOpen, isLoading, dd, cyclePaneMode]);

  if (!isSplit) return null;

  if (!isOpen) {
    return (
      <div
        data-testid="split-pane-collapsed-rail"
        style={{
          flex: "none",
          width: "48px",
          minWidth: "48px",
          borderLeft: "1px solid " + V.outv,
          background: V.surf,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          paddingTop: "12px",
        }}
      >
        {isChatScreen ? (
          <div
            role="button"
            tabIndex={0}
            data-testid="chat-side-pane-toggle"
            aria-expanded={false}
            aria-label="Expand chat thread context"
            onClick={togglePane}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                togglePane();
              }
            }}
            style={{
              minWidth: "48px",
              minHeight: "48px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: V.ink,
              cursor: "pointer",
            }}
          >
            <Icon name="chevron-left" size={20} />
          </div>
        ) : (
          <button
            type="button"
            data-testid="split-pane-toggle-btn"
            aria-expanded={false}
            aria-label="Expand split detail pane"
            onClick={togglePane}
            style={{
              minWidth: "40px",
              minHeight: "44px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              color: V.pri,
              cursor: "pointer",
            }}
          >
            <Icon name="chevron-left" size={18} />
          </button>
        )}
      </div>
    );
  }

  if (isLoading) {
    return (
      <div
        style={{
          flex: "none",
          width: "44%",
          minHeight: "320px",
          display: "flex",
        }}
      >
        <SkeletonDetail style={{ minHeight: "320px" }} />
      </div>
    );
  }

  if (!dd) {
    // Radar/map pane: spatial awareness beside any screen without detail.
    const inChat = RADAR_AVATARS.filter((a) => a.distance <= 20).length;
    const countText =
      RADAR_AVATARS.length + " avatars · " + inChat + " in chat range";
    const draw = state?.prefs?.draw || "128m";
    const rows = [
      ["REGION", "Da Boom"],
      ["POSITION", "<128, 128, 26>"],
      ["HEADING", "214° · SW"],
      ["DRAW", draw],
    ];
    return (
      <div
        style={{
          flex: "none",
          width: "44%",
          minHeight: "320px",
          borderLeft: "1px solid " + V.outv,
          background: V.surf,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            flex: "none",
            padding: "14px 16px 10px",
            borderBottom: "1px solid " + V.outv,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <Heading
              level={2}
              style={{
                flex: 1,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              {paneTitle}
            </Heading>
            <div
              role="button"
              tabIndex={0}
              aria-label={paneModeAria}
              onClick={cyclePaneMode}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  cyclePaneMode();
                }
              }}
              style={{
                flex: "none",
                minHeight: "44px",
                minWidth: "44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 12px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              ⌘K
            </div>
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.4",
                family: t.font,
              }),
              color: V.ink2,
              marginTop: "4px",
            }}
          >
            {countText}
          </div>
        </div>
        <div
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: "auto",
            padding: "12px 14px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {paneMode !== "map" && <RadarScope />}
          {paneMode !== "radar" &&
            rows.map(([head, body], i) => (
              <div
                key={i}
                style={{
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  padding: "10px",
                  background: V.bg,
                }}
              >
                <Heading
                  level={3}
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.pri,
                  }}
                >
                  {head}
                </Heading>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.5",
                      family: t.font,
                    }),
                    color: V.ink,
                    marginTop: "4px",
                  }}
                >
                  {body}
                </div>
              </div>
            ))}
        </div>
        {paneMode !== "radar" && (
          <div
            style={{
              flex: "none",
              display: "flex",
              gap: "8px",
              padding: "12px",
              borderTop: "1px solid " + V.outv,
            }}
          >
            <div
              style={{
                flex: 1,
                minHeight: "42px",
                display: "flex",
                alignItems: "center",
                padding: "0 12px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {"minimap · north up · draw distance " + draw}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid={isChatScreen ? "chat-thread-context-pane" : undefined}
      style={{
        flex: "none",
        width: "44%",
        minHeight: "320px",
        borderLeft: "1px solid " + V.outv,
        background: V.surf,
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          flex: "none",
          padding: "14px 16px 10px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Heading
            level={2}
            style={{
              flex: 1,
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1.2",
                family: t.font,
              }),
              color: V.ink,
            }}
          >
            {dd.title}
          </Heading>
          {isChatScreen ? (
            <div
              role="button"
              tabIndex={0}
              data-testid="chat-side-pane-toggle"
              aria-expanded={true}
              aria-label="Collapse chat thread context"
              onClick={togglePane}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  togglePane();
                }
              }}
              style={{
                flex: "none",
                minHeight: "48px",
                minWidth: "48px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              <Icon name="chevron-right" size={18} />
            </div>
          ) : (
            <button
              type="button"
              data-testid="split-pane-toggle-btn"
              aria-expanded={true}
              aria-label="Collapse split detail pane"
              onClick={togglePane}
              style={{
                flex: "none",
                minHeight: "44px",
                minWidth: "44px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                color: V.ink2,
                cursor: "pointer",
              }}
            >
              <Icon name="chevron-right" size={16} />
            </button>
          )}
        </div>
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.4",
              family: t.font,
            }),
            color: V.ink2,
            marginTop: "4px",
          }}
        >
          {dd.sub}
        </div>
      </div>
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: "auto",
          padding: "12px 14px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {dd.rows.map(([head, body], i) => (
          <div
            key={i}
            style={{
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              padding: "10px",
              background: V.bg,
            }}
          >
            <Heading
              level={3}
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.3",
                  family: t.font,
                }),
                color: V.pri,
              }}
            >
              {head}
            </Heading>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
                color: V.ink,
                marginTop: "4px",
              }}
            >
              {body}
            </div>
          </div>
        ))}
        {isChatScreen && Array.isArray(dd.quickActions) && (
          <div
            data-testid="chat-context-quick-actions"
            style={{
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              padding: "10px",
              background: V.bg,
            }}
          >
            <Heading
              level={3}
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.3",
                  family: t.font,
                }),
                color: V.pri,
              }}
            >
              QUICK ACTIONS
            </Heading>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "8px",
                marginTop: "8px",
              }}
            >
              {dd.quickActions.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  data-testid={"chat-context-action-" + act.id}
                  onClick={() => {
                    if (act.screen && actions?.screenPick) {
                      actions.screenPick(act.screen);
                    } else if (actions?.notify) {
                      actions.notify(act.label);
                    }
                  }}
                  style={{
                    minHeight: "48px",
                    minWidth: "48px",
                    padding: "0 12px",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: V.surf,
                    color: V.ink,
                    cursor: "pointer",
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                  }}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      {!isChatScreen && (
        <div
          style={{
            flex: "none",
            display: "flex",
            gap: "8px",
            padding: "12px",
            borderTop: "1px solid " + V.outv,
          }}
        >
          <div
            style={{
              flex: 1,
              minHeight: "42px",
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.bg,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
            }}
          >
            reply · ↩ sends
          </div>
          <div
            style={{
              width: "44px",
              height: "42px",
              borderRadius: V.rs,
              background: V.pri,
              color: V.onpri,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Icon name="send" size={18} />
          </div>
        </div>
      )}
    </div>
  );
}
