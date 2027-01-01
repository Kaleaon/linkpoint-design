import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { DEVICES } from "../theme/constants.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";

const PRESENCE_OPTIONS = ["Online", "Away", "Busy"];

export function shouldCollapseChatTabUtilities(
  viewportWidth = 393,
  fontScale = 1.0
) {
  const safeWidth =
    typeof viewportWidth === "number" && Number.isFinite(viewportWidth)
      ? viewportWidth
      : 393;
  const safeScale =
    typeof fontScale === "number" && Number.isFinite(fontScale)
      ? fontScale
      : 1.0;
  return safeWidth < 430 || safeScale >= 1.3;
}

export default function ChatTabUtilityActions({
  curSub = "LOCAL",
  viewportWidth,
  fontScale,
}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const [presence, setPresence] = useState("Online");
  const [searchOpen, setSearchOpen] = useState(false);
  const [autoTranslate, setAutoTranslate] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const effectiveViewportWidth =
    typeof viewportWidth === "number"
      ? viewportWidth
      : state?.device && DEVICES[state.device]?.w
        ? DEVICES[state.device].w
        : 393;
  const effectiveFontScale =
    typeof fontScale === "number"
      ? fontScale
      : state?.toggles?.largeType
        ? 1.38
        : 1.0;

  const collapseUtilities = shouldCollapseChatTabUtilities(
    effectiveViewportWidth,
    effectiveFontScale
  );
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const isLocal = curSub === "LOCAL";

  const cyclePresence = () => {
    const next =
      PRESENCE_OPTIONS[
        (PRESENCE_OPTIONS.indexOf(presence) + 1) % PRESENCE_OPTIONS.length
      ];
    setPresence(next);
    actions?.showToast?.(`Presence: ${next}`);
  };

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      actions?.showToast?.(
        next
          ? "Local transcript search opened"
          : "Local transcript search closed"
      );
      return next;
    });
  };

  const toggleAutoTranslate = () => {
    setAutoTranslate((prev) => {
      const next = !prev;
      actions?.showToast?.(
        next ? "Auto-translate enabled" : "Auto-translate disabled"
      );
      return next;
    });
  };

  const openChatLogs = () => {
    actions?.showToast?.("Chat logs");
  };

  const buttonBaseStyle = {
    minWidth: targetMin,
    minHeight: targetMin,
    padding: state?.device === "desk" ? "0 6px" : "0 10px",
    borderRadius: V.rs,
    border: "1px solid " + V.outv,
    background: V.surf,
    color: V.ink,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "4px",
    cursor: "pointer",
    flex: "none",
    whiteSpace: "nowrap",
    ...createTypographyStyle({
      weight: "600",
      size: "var(--ktheme-font-size-small, 12px)",
      lineHeight: "1",
      family: t.font,
    }),
  };

  const presenceDotColor =
    presence === "Online" ? V.ok : presence === "Away" ? V.warn : V.err;

  return (
    <div
      data-testid="chat-tab-utility-actions"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
        gap: "4px",
        flex: "none",
      }}
    >
      {!collapseUtilities && (
        <>
          <button
            type="button"
            data-testid="presence-status-chip"
            aria-label={`Presence status: ${presence}`}
            title={`Presence: ${presence}`}
            onClick={cyclePresence}
            style={buttonBaseStyle}
          >
            <span
              aria-hidden="true"
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "4px",
                background: presenceDotColor,
                flex: "none",
              }}
            />
            <span>{presence}</span>
          </button>
          {isLocal && (
            <button
              type="button"
              data-testid="local-chat-search-button"
              aria-label="Search local chat transcript"
              aria-pressed={searchOpen}
              title="Search local chat"
              onClick={toggleSearch}
              style={{
                ...buttonBaseStyle,
                ...(searchOpen
                  ? {
                      borderColor: V.pri,
                      background: V.priC,
                      color: V.onpriC,
                    }
                  : null),
              }}
            >
              <Icon name="search" size={16} />
            </button>
          )}
        </>
      )}

      <button
        type="button"
        data-testid="chat-chrome-more-button"
        aria-label="Chat utility actions"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        title="Chat utility actions"
        onClick={() => setMenuOpen((prev) => !prev)}
        style={{
          ...buttonBaseStyle,
          ...(menuOpen
            ? {
                borderColor: V.pri,
                background: V.priC,
                color: V.onpriC,
              }
            : null),
        }}
      >
        <Icon name="more-vertical" size={16} />
      </button>

      {menuOpen && (
        <div
          role="menu"
          data-testid="chat-chrome-more-menu"
          aria-label="Chat actions"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            right: 0,
            zIndex: 30,
            minWidth: "184px",
            padding: "4px",
            borderRadius: V.rs,
            border: "1px solid " + V.outv,
            background: V.surf,
            boxShadow: "0 6px 20px rgba(0, 0, 0, 0.28)",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
          }}
        >
          {collapseUtilities && (
            <button
              type="button"
              role="menuitem"
              data-testid="chat-chrome-menu-presence"
              onClick={() => {
                cyclePresence();
                setMenuOpen(false);
              }}
              style={{
                ...buttonBaseStyle,
                width: "100%",
                justifyContent: "flex-start",
                border: "none",
                background: "transparent",
                padding: "0 10px",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "4px",
                  background: presenceDotColor,
                  flex: "none",
                }}
              />
              <span>Presence: {presence}</span>
            </button>
          )}
          {collapseUtilities && isLocal && (
            <button
              type="button"
              role="menuitem"
              data-testid="chat-chrome-menu-search"
              onClick={() => {
                toggleSearch();
                setMenuOpen(false);
              }}
              style={{
                ...buttonBaseStyle,
                width: "100%",
                justifyContent: "flex-start",
                border: "none",
                background: "transparent",
                padding: "0 10px",
              }}
            >
              <Icon name="search" size={15} />
              <span>{searchOpen ? "Hide search" : "Search transcript"}</span>
            </button>
          )}
          {isLocal && (
            <button
              type="button"
              role="menuitem"
              data-testid="local-chat-auto-translate-chip"
              onClick={() => {
                toggleAutoTranslate();
                setMenuOpen(false);
              }}
              style={{
                ...buttonBaseStyle,
                width: "100%",
                justifyContent: "flex-start",
                border: "none",
                background: "transparent",
                padding: "0 10px",
              }}
            >
              <Icon name="globe" size={15} />
              <span>
                {autoTranslate ? "Auto-translate: On" : "Auto-translate"}
              </span>
            </button>
          )}
          <button
            type="button"
            role="menuitem"
            data-testid="chat-open-logs-chip"
            onClick={() => {
              openChatLogs();
              setMenuOpen(false);
            }}
            style={{
              ...buttonBaseStyle,
              width: "100%",
              justifyContent: "flex-start",
              border: "none",
              background: "transparent",
              padding: "0 10px",
            }}
          >
            <Icon name="history" size={15} />
            <span>Chat logs</span>
          </button>
        </div>
      )}
    </div>
  );
}
