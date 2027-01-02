import { useEffect, useRef, useState } from "react";
import {
  useAppActions,
  useAppStateContext,
  useSync,
} from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { resolveLayout } from "../theme/layouts.js";
import { resolvePalette } from "../theme/palettes.js";
import { DEVICES } from "../theme/constants.js";
import { HEAD, LANDMARKS_DATA } from "../data/content.js";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import KInteractive from "./KInteractive.jsx";
import PivotHeader from "./PivotHeader.jsx";
import XmbHeader from "./XmbHeader.jsx";
import SoundSheet from "./SoundSheet.jsx";
import {
  CHAMFER_MODES,
  chamferClipPath,
  retroBevelRaised,
  resolveChromeProfile,
  stargateHeaderChromeStyle,
} from "../theme/look.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const HEADER_COLLAPSE_WIDTH_PX = 420;
export const HEADER_COLLAPSE_FONT_SCALE = 1.3;

export function shouldCollapseHeaderActions(
  viewportWidth = 393,
  fontScale = 1
) {
  return (
    viewportWidth < HEADER_COLLAPSE_WIDTH_PX ||
    fontScale > HEADER_COLLAPSE_FONT_SCALE
  );
}

export function resolveHeaderSoundIndicator({
  audioMuted = false,
  parcelAudioStatus = "stopped",
  voiceStatus = "idle",
  voicePttActive = false,
} = {}) {
  const hasError = parcelAudioStatus === "error" || voiceStatus === "failed";
  if (hasError) {
    return {
      state: "error",
      icon: "alert-circle",
      label: "Sound controls (error)",
      shortText: "Sound · Error",
      indicatorTone: "error",
    };
  }
  if (audioMuted) {
    return {
      state: "muted",
      icon: "volume-x",
      label: "Sound controls (master muted)",
      shortText: "Sound · Muted",
      indicatorTone: "error",
    };
  }
  if (
    voicePttActive ||
    voiceStatus === "connected" ||
    voiceStatus === "connecting"
  ) {
    return {
      state: "voice",
      icon: "mic",
      label: "Sound controls (voice active)",
      shortText: "Sound · Voice",
      indicatorTone: "ok",
    };
  }
  if (parcelAudioStatus === "playing" || parcelAudioStatus === "loading") {
    return {
      state: "music",
      icon: "radio",
      label: "Sound controls (music playing)",
      shortText: "Sound · Music",
      indicatorTone: "pri",
    };
  }
  return {
    state: "idle",
    icon: "volume-2",
    label: "Sound controls",
    shortText: "Sound",
    indicatorTone: null,
  };
}

function getHeaderIcons(scr, actions) {
  if (scr === "Friends") {
    return [
      {
        icon: "user-plus",
        label: "ADD FRIEND",
        pick: () => actions?.openSearch?.("Friends", "SEARCH"),
      },
      {
        icon: "search",
        label: "SEARCH",
        pick: () => actions?.openSearch?.("Friends", "SEARCH"),
      },
    ];
  }
  if (scr === "Diagnostics") {
    return [
      {
        icon: "refresh-cw",
        label: "RE-RUN PROBE",
        pick: () => actions?.notify?.("RE-RUN PROBE — 48ms"),
      },
    ];
  }
  return null;
}

function SubScreenBackLeading({ subScreenBack, V, t, targetMin, variant }) {
  if (!subScreenBack) return null;
  const isRetro = variant === "retro";
  const isSweep = variant === "sweep";
  const isRule = variant === "rule";
  const isEditorial = variant === "editorial";
  const isStargate = variant === "stargate";
  const stargateHeader = stargateHeaderChromeStyle(V, {
    layoutId: isStargate ? "stargate" : undefined,
  });

  const sweepRadius = V.rs ?? "999px";
  const radius =
    isRetro || isRule || isStargate
      ? "0px"
      : isSweep
        ? sweepRadius
        : isEditorial
          ? "2px"
          : V.rs;

  const backStyle = isRetro
    ? {
        flex: "none",
        width: targetMin,
        height: targetMin,
        minWidth: targetMin,
        minHeight: targetMin,
        borderRadius: "0px",
        background: V.surf,
        color: V.ink,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        ...retroBevelRaised(),
      }
    : isSweep
      ? {
          flex: "none",
          width: targetMin,
          height: targetMin,
          minWidth: targetMin,
          minHeight: targetMin,
          borderRadius: sweepRadius,
          background: V.sec,
          color: V.onsec || V.bg,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
        }
      : {
          flex: "none",
          width: targetMin,
          height: targetMin,
          minWidth: targetMin,
          minHeight: targetMin,
          border: "1px solid " + V.outv,
          borderRadius: radius,
          background: V.surf,
          color: V.pri,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          ...(isStargate ? stargateHeader.backButton : null),
        };

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "6px",
      }}
    >
      <KInteractive
        as="button"
        data-testid="more_back_button"
        onClick={subScreenBack.onBack}
        label={subScreenBack.label || "Back to More"}
        title={subScreenBack.label || "Back to More"}
        className={isRetro ? "retro-bevel-btn" : undefined}
        style={backStyle}
      >
        <Icon name="arrow-left" size={16} />
      </KInteractive>
      {subScreenBack.returnTab && subScreenBack.onReturnTab ? (
        <KInteractive
          as="button"
          data-testid="more_return_tab_chip"
          onClick={subScreenBack.onReturnTab}
          label={`Return to ${subScreenBack.returnTab}`}
          title={`Return to ${subScreenBack.returnTab}`}
          className={isRetro ? "retro-bevel-btn" : undefined}
          style={{
            flex: "none",
            minHeight: targetMin,
            padding: "0 8px",
            borderRadius: radius,
            border: isRetro ? undefined : "1px solid " + V.outv,
            background: isRetro ? V.surf : V.surf2 || V.surf,
            color: isRetro ? V.ink : V.ink,
            display: "inline-flex",
            alignItems: "center",
            gap: "4px",
            cursor: "pointer",
            whiteSpace: "nowrap",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".06em",
            textTransform: "uppercase",
            ...(isRetro ? retroBevelRaised() : {}),
            ...(isStargate ? stargateHeader.returnChip : null),
          }}
        >
          <span>{subScreenBack.returnTab}</span>
        </KInteractive>
      ) : null}
    </div>
  );
}

function HeaderActionSlots({
  scr,
  state,
  actions,
  V,
  t,
  targetMin,
  openThemeStudio,
  collapseSecondary,
  variant = "stack",
}) {
  const [openMenu, setOpenMenu] = useState(null);
  const [localSoundSheetOpen, setLocalSoundSheetOpen] = useState(false);
  const menuContainerRef = useRef(null);

  useEffect(() => {
    if (!openMenu) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
      }
    };
    const handlePointerDown = (event) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target)
      ) {
        setOpenMenu(null);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [openMenu]);

  const isRetro = variant === "retro";
  const isSweep = variant === "sweep";
  const isRule = variant === "rule";
  const isEditorial = variant === "editorial";
  const isStargate = variant === "stargate";
  const stargateHeader = stargateHeaderChromeStyle(V, {
    layoutId: isStargate ? "stargate" : undefined,
  });

  const showLink = scr === "Chat";
  const headerIcons = getHeaderIcons(scr, actions);
  const audioMuted = Boolean(state?.toggles?.audioMuted);
  const parcelAudioStatus = state?.parcelAudio?.status || "stopped";
  const voiceStatus = state?.voice?.status || "idle";
  const voicePttActive = Boolean(state?.voice?.pttActive);
  const soundIndicator = resolveHeaderSoundIndicator({
    audioMuted,
    parcelAudioStatus,
    voiceStatus,
    voicePttActive,
  });
  const hasSharedSoundSheet =
    typeof actions?.setSoundSheetOpen === "function" &&
    typeof state?.soundSheetOpen === "boolean";
  const soundSheetOpen = hasSharedSoundSheet
    ? state.soundSheetOpen
    : localSoundSheetOpen;
  const setSoundSheetOpen = (nextOpen) => {
    if (hasSharedSoundSheet) {
      actions.setSoundSheetOpen(nextOpen);
    } else {
      setLocalSoundSheetOpen(nextOpen);
    }
  };
  const balanceText = `L$ ${Number(
    state?.lindenBalance ?? 0
  ).toLocaleString()}`;

  const sweepRadius = V.rs ?? "999px";
  const radius =
    isRetro || isRule || isStargate
      ? "0px"
      : isSweep
        ? sweepRadius
        : isEditorial
          ? "2px"
          : V.rs;

  const soundBadgeColor =
    soundIndicator.indicatorTone === "error"
      ? V.err || "#ef4444"
      : soundIndicator.indicatorTone === "ok"
        ? V.ok || V.pri
        : soundIndicator.indicatorTone === "pri"
          ? V.pri
          : null;

  const accountMenuActions = [
    {
      id: "linden-balance",
      icon: "wallet",
      label: `Open L$ Transactions (${balanceText})`,
      shortText: balanceText,
      onClick: () => actions?.setScreen?.("Transactions"),
    },
    {
      id: "appearance",
      icon: "palette",
      label: "Open Theme Studio",
      shortText: "Appearance",
      onClick: () => openThemeStudio?.(),
    },
    {
      id: "teleport",
      icon: "zap",
      label: "Open Teleport History",
      shortText: "Teleport history",
      onClick: () => actions?.setScreen?.("Teleport"),
    },
    {
      id: "account-hub",
      icon: "user",
      label: "Open Account Profile",
      shortText: "Profile",
      onClick: () => actions?.setScreen?.("Profile"),
    },
  ];

  const iconBtnStyle = (isPrimary = false) => {
    if (isRetro) {
      return {
        flex: "none",
        width: targetMin,
        height: targetMin,
        minWidth: targetMin,
        minHeight: targetMin,
        borderRadius: "0px",
        background: V.surf,
        color: V.ink,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        ...retroBevelRaised(),
      };
    }
    if (isSweep) {
      return {
        flex: "none",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        minWidth: targetMin,
        minHeight: targetMin,
        width: targetMin,
        height: targetMin,
        background: isPrimary ? V.pri : V.sec,
        color: isPrimary ? V.onpri || V.bg : V.onsec || V.bg,
        borderRadius: sweepRadius,
        cursor: "pointer",
      };
    }
    if (isStargate) {
      return {
        flex: "none",
        minWidth: targetMin,
        minHeight: targetMin,
        width: targetMin,
        height: targetMin,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        cursor: "pointer",
        ...(isPrimary
          ? stargateHeader.primaryIconButton
          : stargateHeader.iconButton),
      };
    }
    return {
      flex: "none",
      minWidth: targetMin,
      minHeight: targetMin,
      width: targetMin,
      height: targetMin,
      border: "1px solid " + V.outv,
      borderRadius: radius,
      background: isPrimary ? V.pri : V.surf,
      color: isPrimary ? V.onpri || V.bg : V.pri,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      cursor: "pointer",
    };
  };

  const renderLinkPill = () => {
    if (!showLink) return null;
    if (isRetro) {
      return (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            height: "28px",
            padding: "0 8px",
            background: V.surf,
            ...retroBevelRaised(),
          }}
        >
          <span
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "0px",
              background: V.ok,
            }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".1em",
              color: V.ok,
            }}
          >
            LINK
          </span>
        </div>
      );
    }
    if (isSweep) {
      return (
        <span
          style={{
            display: "flex",
            alignItems: "center",
            flex: "none",
            height: "18px",
            padding: "0 8px",
            background: V.ok,
            color: V.onok || V.bg,
            borderRadius: sweepRadius,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".12em",
            textTransform: "uppercase",
          }}
        >
          LINK
        </span>
      );
    }
    if (isStargate) {
      return (
        <div
          data-testid="topbar_link_badge"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            height: "26px",
            padding: "0 8px",
            ...stargateHeader.linkPill,
          }}
        >
          <span
            style={{
              width: "5px",
              height: "5px",
              background: V.ok,
              ...stargateHeader.linkDot,
            }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".15em",
              color: V.ok,
            }}
          >
            LINK
          </span>
        </div>
      );
    }
    if (isRule) {
      return (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            height: "26px",
            padding: "0 8px",
            border: "1px solid " + V.ok,
            borderRadius: "0px",
            background: V.surf,
          }}
        >
          <span style={{ width: "5px", height: "5px", background: V.ok }} />
          <span
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".15em",
              color: V.ok,
            }}
          >
            LINK
          </span>
        </div>
      );
    }
    if (isEditorial) {
      return (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "5px",
            height: "24px",
            padding: "0 8px",
            border: "1px solid " + V.ok,
            borderRadius: "2px",
          }}
        >
          <span
            style={{
              width: "5px",
              height: "5px",
              borderRadius: "2px",
              background: V.ok,
            }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".1em",
              color: V.ok,
            }}
          >
            LINK
          </span>
        </div>
      );
    }
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          height: "32px",
          padding: "0 12px",
          border: "1px solid " + V.ok,
          borderRadius: V.rs,
          background: V.surf,
        }}
      >
        <span
          style={{
            width: "6px",
            height: "6px",
            borderRadius: V.rs,
            background: V.ok,
          }}
        />
        <span
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            letterSpacing: ".2em",
            color: V.ok,
          }}
        >
          LINK
        </span>
      </div>
    );
  };

  const iconSize = isSweep || isRule || isEditorial || isStargate ? 16 : 18;

  const popoverMenuStyle = {
    position: "absolute",
    top: "calc(100% + 4px)",
    right: 0,
    zIndex: 40,
    minWidth: "184px",
    padding: "4px",
    display: "flex",
    flexDirection: "column",
    gap: "4px",
    background: V.surf,
    color: V.ink,
    border: isRetro ? undefined : "1px solid " + V.outv,
    borderRadius: isRetro || isRule || isStargate ? "0px" : V.rs,
    boxShadow: "0 8px 24px rgba(0,0,0,0.32)",
    ...(isRetro ? retroBevelRaised() : {}),
    ...(isStargate ? stargateHeader.popoverMenu : null),
  };

  const menuItemStyle = {
    width: "100%",
    minHeight: targetMin,
    padding: "6px 10px",
    display: "flex",
    alignItems: "center",
    gap: "8px",
    background: "transparent",
    color: V.ink,
    border: "none",
    borderRadius: isRetro || isRule || isStargate ? "0px" : V.rs,
    textAlign: "left",
    cursor: "pointer",
    ...createTypographyStyle({
      weight: "500",
      size: "var(--ktheme-font-size-small, 12px)",
      lineHeight: "1.2",
      family: t.font,
    }),
    ...(isStargate ? stargateHeader.menuItem : null),
  };

  return (
    <div
      ref={menuContainerRef}
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: !collapseSecondary
          ? "4px"
          : isSweep || isRule || isEditorial || isStargate
            ? "6px"
            : "8px",
        position: "relative",
      }}
    >
      {renderLinkPill()}
      {headerIcons
        ? headerIcons.map((hi) => (
            <KInteractive
              as="button"
              key={hi.icon}
              onClick={hi.pick}
              label={hi.label}
              className={isRetro ? "retro-bevel-btn" : undefined}
              style={iconBtnStyle(false)}
            >
              <Icon name={hi.icon} size={iconSize} />
            </KInteractive>
          ))
        : null}
      {/* Slot 1: Unified Sound & Voice control */}
      <KInteractive
        as="button"
        data-testid="topbar_sound_button"
        data-sound-state={soundIndicator.state}
        aria-haspopup="dialog"
        aria-expanded={soundSheetOpen}
        onClick={() => {
          setOpenMenu(null);
          setSoundSheetOpen(!soundSheetOpen);
        }}
        label={soundIndicator.label}
        title={soundIndicator.label}
        className={isRetro ? "retro-bevel-btn" : undefined}
        style={{
          ...iconBtnStyle(false),
          position: "relative",
          color:
            soundIndicator.indicatorTone === "error"
              ? V.err || "#ef4444"
              : iconBtnStyle(false).color,
        }}
      >
        <Icon name={soundIndicator.icon} size={16} />
        {soundBadgeColor ? (
          <span
            aria-hidden="true"
            data-testid="topbar_sound_indicator"
            style={{
              position: "absolute",
              top: "5px",
              right: "5px",
              width: "6px",
              height: "6px",
              borderRadius:
                isRetro || isRule || isStargate
                  ? "0px"
                  : isSweep
                    ? sweepRadius
                    : "999px",
              background: soundBadgeColor,
              ...(isStargate ? stargateHeader.soundIndicator : null),
            }}
          />
        ) : null}
      </KInteractive>
      {/* Slot 2: Notifications */}
      <KInteractive
        as="button"
        data-testid="topbar_action_notifications"
        onClick={() => {
          setOpenMenu(null);
          setSoundSheetOpen(false);
          actions?.setScreen?.("Notices");
        }}
        label="Open Notifications"
        title="Notifications"
        className={isRetro ? "retro-bevel-btn" : undefined}
        style={iconBtnStyle(false)}
      >
        <Icon name="bell" size={16} />
      </KInteractive>
      {/* Slot 3: Account & Overflow (L$ balance, Appearance, Teleport history, Profile) */}
      <KInteractive
        as="button"
        data-testid="topbar_action_account"
        aria-haspopup="menu"
        aria-expanded={openMenu === "account"}
        onClick={() => {
          setSoundSheetOpen(false);
          setOpenMenu((prev) => (prev === "account" ? null : "account"));
        }}
        label="Account & More"
        title="Account & More"
        className={isRetro ? "retro-bevel-btn" : undefined}
        style={iconBtnStyle(true)}
      >
        <Icon name="user" size={16} />
      </KInteractive>
      {openMenu === "account" ? (
        <div
          role="menu"
          data-testid="topbar_account_menu"
          aria-label="Account and appearance menu"
          style={popoverMenuStyle}
        >
          {accountMenuActions.map((item) => (
            <KInteractive
              as="button"
              key={item.id}
              role="menuitem"
              data-testid={`topbar_account_${item.id}`}
              label={item.label}
              onClick={() => {
                item.onClick();
                setOpenMenu(null);
              }}
              style={menuItemStyle}
            >
              <Icon name={item.icon} size={15} />
              <span>{item.shortText}</span>
            </KInteractive>
          ))}
        </div>
      ) : null}
      <SoundSheet
        open={soundSheetOpen}
        onClose={() => setSoundSheetOpen(false)}
      />
    </div>
  );
}

// Ported from the five header <sc-if> blocks (hasHeader/isSweepHead/
// isPivotHead/isRuleHead/isPressHead) plus the shared title/subtitle lookup.
export default function Header({
  subScreenBack = null,
  viewportWidth,
  fontScale,
} = {}) {
  const { state } = useAppStateContext();
  const { lastSyncedAt } = useSync();
  const {
    headLook,
    condPack,
    scr,
    isConsole,
    isStargateConsole,
    layoutId,
    LK,
    V,
  } = useTheme();
  const resolvedLayoutId = layoutId || state.layout;
  const chromeProfile = resolveChromeProfile(resolvedLayoutId, LK, V);

  const L = resolveLayout(state.layout);
  const P = resolvePalette(state.palette);
  const headMap = HEAD(
    L.name,
    P.name,
    {
      cleared: state.cacheCleared,
      limit: state.prefs?.cacheLimit,
      loc: state.prefs?.cacheLoc,
    },
    {
      lindenBalance: state.lindenBalance,
      exchangeRate: state.exchangeRate,
      lastSyncedAt,
    }
  );
  const [rawTitle, rawSubtitle] = headMap[scr] || ["", ""];
  const title = rawTitle;
  const subtitle = condPack ? condPack.sub || null : rawSubtitle;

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
  const collapseSecondary = shouldCollapseHeaderActions(
    effectiveViewportWidth,
    effectiveFontScale
  );

  const showFavorites = shouldShowFavoritesBar(
    scr,
    state?.toggles?.showFavoritesOnChat
  );

  if (
    headLook === "stargate" ||
    (headLook === "sweep" && chromeProfile === "STARGATE_COMMAND")
  ) {
    // StargateCommandFrame draws its own telemetry header on console viewports;
    // suppress the redundant StargateHead while keeping FavoritesBar available.
    if (isStargateConsole) {
      return showFavorites ? <FavoritesBar headLook="stargate" /> : null;
    }
    return (
      <>
        <StargateHead
          title={title}
          subtitle={subtitle}
          scr={scr}
          subScreenBack={subScreenBack}
          collapseSecondary={collapseSecondary}
        />
        {showFavorites && <FavoritesBar headLook="stargate" />}
      </>
    );
  }
  if (headLook === "none" || headLook === "sweep") {
    // "sweep" head only renders outside the console frame (isSweepHead requires
    // !isConsole && !isStargateConsole); console shells draw their own header.
    if (headLook === "sweep" && !isConsole && !isStargateConsole) {
      return (
        <>
          <SweepHead
            title={title}
            subtitle={subtitle}
            scr={scr}
            subScreenBack={subScreenBack}
            collapseSecondary={collapseSecondary}
          />
          {showFavorites && <FavoritesBar headLook="sweep" />}
        </>
      );
    }
    return null;
  }
  if (
    headLook === "xmb" ||
    (headLook === "pivot" && chromeProfile === "PSP_XMB")
  ) {
    return (
      <>
        <XmbHeader subtitle={subtitle} subScreenBack={subScreenBack} />
        {showFavorites && <FavoritesBar headLook="xmb" />}
      </>
    );
  }
  if (headLook === "pivot") {
    return (
      <>
        <PivotHeader subtitle={subtitle} subScreenBack={subScreenBack} />
        {showFavorites && <FavoritesBar headLook="pivot" />}
      </>
    );
  }
  if (headLook === "rule") {
    return (
      <>
        <RuleHead
          title={title}
          subtitle={subtitle}
          scr={scr}
          subScreenBack={subScreenBack}
          collapseSecondary={collapseSecondary}
        />
        {showFavorites && <FavoritesBar headLook="rule" />}
      </>
    );
  }
  if (headLook === "editorial") {
    return (
      <>
        <EditorialHead
          title={title}
          subtitle={subtitle}
          scr={scr}
          subScreenBack={subScreenBack}
          collapseSecondary={collapseSecondary}
        />
        {showFavorites && <FavoritesBar headLook="editorial" />}
      </>
    );
  }
  if (headLook === "titlebar") {
    return (
      <>
        <TitlebarHead
          title={title}
          subtitle={subtitle}
          scr={scr}
          subScreenBack={subScreenBack}
          collapseSecondary={collapseSecondary}
        />
        {showFavorites && <FavoritesBar headLook="titlebar" />}
      </>
    );
  }
  return (
    <>
      <StackHead
        title={title}
        subtitle={subtitle}
        scr={scr}
        subScreenBack={subScreenBack}
        collapseSecondary={collapseSecondary}
        chromeProfile={chromeProfile}
      />
      {showFavorites && <FavoritesBar headLook="stack" />}
    </>
  );
}

export function shouldShowFavoritesBar(scr, showFavoritesOnChat = false) {
  return scr !== "Chat" || Boolean(showFavoritesOnChat);
}

export function FavoritesBar({
  headLook = "stack",
  landmarks: landmarksProp,
  onTeleport,
}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t } = useTheme();
  const isTitlebarHead = headLook === "titlebar";
  const isStargateHead = headLook === "stargate";
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  const sourceLandmarks = Array.isArray(landmarksProp)
    ? landmarksProp
    : Array.isArray(state?.landmarks)
      ? state.landmarks
      : LANDMARKS_DATA;

  const pinnedLandmarks = sourceLandmarks.filter((lm) => lm && lm.pinned);
  if (pinnedLandmarks.length === 0) return null;

  const handleTeleport = (lm) => {
    const region = lm.region || lm.name;
    if (onTeleport) {
      onTeleport(region, lm.coords, lm);
    } else if (actions?.teleportToRegion) {
      actions.teleportToRegion(region, lm.coords);
    }
  };

  const containerPadding = isTitlebarHead
    ? "2px 8px 6px"
    : isStargateHead
      ? "6px 10px"
      : headLook === "pivot"
        ? "0 16px 10px 24px"
        : headLook === "editorial"
          ? "8px 18px"
          : headLook === "sweep"
            ? "0 12px 8px"
            : "0 16px 8px";

  const sweepRadius = V.rs ?? "999px";
  const chipRadius =
    isTitlebarHead || isStargateHead
      ? "0px"
      : headLook === "sweep"
        ? sweepRadius
        : headLook === "pivot" || headLook === "rule"
          ? "0px"
          : headLook === "editorial"
            ? "2px"
            : V.rs || "4px";
  const stargateChipClipPath = isStargateHead
    ? chamferClipPath("6px", CHAMFER_MODES.SYMMETRIC_FOUR_CORNER)
    : undefined;

  return (
    <div
      role="region"
      aria-label="Pinned landmark favorites"
      data-testid="header-favorites-bar"
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "6px",
        padding: containerPadding,
        overflowX: "auto",
        minWidth: 0,
      }}
    >
      {pinnedLandmarks.map((lm) => {
        const tooltip = lm.coords
          ? `${lm.name} (${lm.region || lm.name} ${lm.coords})`
          : lm.name;
        return (
          <KInteractive
            as="button"
            key={lm.id || lm.name}
            onClick={() => handleTeleport(lm)}
            label={`Teleport to ${lm.name}`}
            title={tooltip}
            className={isTitlebarHead ? "retro-bevel-btn" : ""}
            style={{
              flex: "0 0 auto",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              minWidth: targetMin,
              minHeight: targetMin,
              maxWidth: state?.device === "desk" ? "200px" : "180px",
              padding: state?.device === "desk" ? "0 10px" : "0 12px",
              borderRadius: chipRadius,
              background:
                headLook === "sweep" || isStargateHead
                  ? V.surf2 || V.surf || "transparent"
                  : V.surf || "transparent",
              color: V.ink,
              border: isTitlebarHead
                ? undefined
                : isStargateHead
                  ? "1px solid " + (V.pri || V.outv)
                  : "1px solid " + (V.outv || V.ink2),
              ...(stargateChipClipPath
                ? { clipPath: stargateChipClipPath }
                : null),
              cursor: "pointer",
              overflow: "hidden",
              ...(isTitlebarHead ? retroBevelRaised() : null),
            }}
          >
            <Icon
              name="map-pin"
              size={13}
              aria-hidden="true"
              style={{ color: V.pri, flexShrink: 0 }}
            />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.2",
                  family: t?.font || "sans-serif",
                }),
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                letterSpacing: ".04em",
              }}
            >
              {lm.name}
            </span>
          </KInteractive>
        );
      })}
    </div>
  );
}

function TitlebarHead({
  title,
  subtitle,
  scr,
  subScreenBack,
  collapseSecondary,
}) {
  const { V, t } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  return (
    <div
      style={{
        flex: "none",
        margin: "6px 8px 4px",
        background: V.surf,
        ...retroBevelRaised(),
      }}
    >
      <div
        data-testid="retro-os-titlebar"
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          minHeight: "44px",
          padding: "4px 6px 4px 10px",
          background: V.pri,
          color: V.onpri,
        }}
      >
        <SubScreenBackLeading
          subScreenBack={subScreenBack}
          V={V}
          t={t}
          targetMin={targetMin}
          variant="retro"
        />
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-base, 15px)",
              lineHeight: "1.15",
              family: t.dfont,
            }),
            letterSpacing: V.tls,
            color: V.onpri,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
        </Heading>
        <HeaderActionSlots
          scr={scr}
          state={state}
          actions={actions}
          V={V}
          t={t}
          targetMin={targetMin}
          openThemeStudio={openThemeStudio}
          collapseSecondary={collapseSecondary}
          variant="retro"
        />
      </div>
      {subtitle ? (
        <div
          style={{
            padding: "5px 10px",
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.35",
              family: t.font,
            }),
            color: V.ink2,
            background: V.surf2,
            borderTop: "1px solid " + V.outv,
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

function StackHead({
  title,
  subtitle,
  scr,
  subScreenBack,
  collapseSecondary,
  chromeProfile,
}) {
  const { V, t, LK, layoutId } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const resolvedProfile =
    chromeProfile || resolveChromeProfile(layoutId || state?.layout, LK, V);
  const isPolished = resolvedProfile === "BOTTOM_DOCK";
  const isOrbital = resolvedProfile === "ORBITAL_HUD";
  const isCompact = resolvedProfile === "COMPACT_DOCK";
  const isWinamp = resolvedProfile === "WINAMP_CLASSIC";
  const isMacAqua = resolvedProfile === "MAC_AQUA";

  const containerStyle = isOrbital
    ? {
        flex: "none",
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        margin: "8px 12px 4px",
        padding: "10px 14px",
        borderRadius: "20px",
        border: "1px solid " + (V.pri || V.outv),
        backgroundColor: V.surfaceContainerLow || V.surf,
        backgroundImage:
          "linear-gradient(165deg, rgba(255,255,255,.12) 0%, rgba(0,0,0,.08) 100%)",
        backdropFilter: "blur(14px) saturate(145%)",
        WebkitBackdropFilter: "blur(14px) saturate(145%)",
        boxShadow:
          "0 6px 20px rgba(0,0,0,.26), inset 0 1px 0 " +
          (V.pri || "rgba(255,255,255,.35)"),
      }
    : isMacAqua
      ? {
          flex: "none",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
          padding: "10px 16px 8px",
          backgroundColor: V.surfaceContainer || V.surf,
          backgroundImage:
            "repeating-linear-gradient(180deg, rgba(255,255,255,.08) 0 1px, rgba(0,0,0,.04) 1px 2px)",
          borderBottom: "1px solid " + V.outv,
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.55)",
        }
      : isWinamp
        ? {
            flex: "none",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
            padding: "8px 12px 6px",
            backgroundColor: V.surfaceContainerLowest || V.bg || V.surf,
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,.08) 0%, rgba(0,0,0,.24) 100%)",
            borderBottom: "2px solid " + V.outv,
            boxShadow:
              "inset 0 1px 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.65)",
          }
        : isPolished
          ? {
              flex: "none",
              display: "flex",
              flexDirection: "column",
              gap: "4px",
              padding: "12px 16px 8px",
              backgroundColor: V.surfaceContainerLow || V.surf,
              backgroundImage:
                "linear-gradient(180deg, rgba(255,255,255,.08) 0%, rgba(0,0,0,.03) 100%)",
              borderBottom: "1px solid " + V.outv,
              backdropFilter: "blur(10px) saturate(125%)",
              WebkitBackdropFilter: "blur(10px) saturate(125%)",
            }
          : isCompact
            ? {
                flex: "none",
                display: "flex",
                flexDirection: "column",
                gap: "2px",
                padding: "6px 12px 4px",
                borderBottom: "1px solid " + V.outv,
              }
            : {
                flex: "none",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
                padding: "12px 16px 8px",
              };

  return (
    <div
      data-header-profile={resolvedProfile}
      data-chrome-profile={resolvedProfile}
      style={{ position: "relative", zIndex: 30, ...containerStyle }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: isCompact ? "6px" : "8px",
          minWidth: 0,
        }}
      >
        <SubScreenBackLeading
          subScreenBack={subScreenBack}
          V={V}
          t={t}
          targetMin={targetMin}
          variant="stack"
        />
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            ...createTypographyStyle({
              weight: "700",
              size: isCompact
                ? "var(--ktheme-font-size-large, 18px)"
                : isWinamp
                  ? "var(--ktheme-font-size-base, 16px)"
                  : "var(--ktheme-font-size-xlarge, 24px)",
              lineHeight: "1.05",
              family: t.dfont,
            }),
            letterSpacing: isWinamp ? ".12em" : V.tls,
            textTransform: isWinamp ? "uppercase" : undefined,
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <HeaderActionSlots
          scr={scr}
          state={state}
          actions={actions}
          V={V}
          t={t}
          targetMin={targetMin}
          openThemeStudio={openThemeStudio}
          collapseSecondary={collapseSecondary}
          variant="stack"
        />
      </div>
      {subtitle ? (
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.4",
              family: t.font,
            }),
            color: V.ink2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            ...(isWinamp
              ? {
                  padding: "3px 6px",
                  background: V.bg,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs || "0px",
                  boxShadow: "inset 0 1px 3px rgba(0,0,0,.6)",
                }
              : null),
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

function StargateHead({
  title,
  subtitle,
  scr,
  subScreenBack,
  collapseSecondary,
}) {
  const { V, t } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  return (
    <div
      data-testid="stargate-chevron-header"
      data-header-profile="STARGATE_COMMAND"
      data-chrome-profile="STARGATE_COMMAND"
      style={{
        flex: "none",
        display: "flex",
        flexDirection: "column",
        gap: "4px",
        padding: "8px 12px 6px",
        backgroundColor: V.surf,
        borderBottom: "2px solid " + (V.pri || V.outv),
        boxShadow: "inset 0 2px 0 " + (V.pri || V.outv),
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          minWidth: 0,
        }}
      >
        <span
          aria-hidden="true"
          style={{
            flex: "none",
            width: "12px",
            height: "14px",
            background: V.pri,
            clipPath: "polygon(0 0, 100% 50%, 0 100%, 28% 50%)",
          }}
        />
        <SubScreenBackLeading
          subScreenBack={subScreenBack}
          V={V}
          t={t}
          targetMin={targetMin}
          variant="stargate"
        />
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-large, 18px)",
              lineHeight: "1.05",
              family: t.dfont || t.font,
            }),
            letterSpacing: ".14em",
            textTransform: "uppercase",
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <HeaderActionSlots
          scr={scr}
          state={state}
          actions={actions}
          V={V}
          t={t}
          targetMin={targetMin}
          openThemeStudio={openThemeStudio}
          collapseSecondary={collapseSecondary}
          variant="stargate"
        />
      </div>
      {subtitle ? (
        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.35",
              family: t.font,
            }),
            letterSpacing: ".06em",
            color: V.ink2,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {subtitle}
        </div>
      ) : null}
    </div>
  );
}

function SweepHead({ title, subtitle, scr, subScreenBack, collapseSecondary }) {
  const { V, t } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const sweepRadius = V.rs ?? "999px";

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "10px 12px 6px 4px",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: "18px",
            padding: "0 10px",
            background: V.sec2,
            borderRadius: `${sweepRadius} 0 0 ${sweepRadius}`,
            flex: "none",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            color: V.bg,
            letterSpacing: ".12em",
            textTransform: "uppercase",
          }}
        >
          LINKPOINT
        </span>
        <SubScreenBackLeading
          subScreenBack={subScreenBack}
          V={V}
          t={t}
          targetMin={targetMin}
          variant="sweep"
        />
        <span
          style={{ flex: 1, minWidth: 0, height: "6px", background: V.surf2 }}
        />
        <Heading
          level={1}
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-large, 18px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".12em",
            color: V.pri,
            flex: "0 1 auto",
            minWidth: 0,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            textTransform: "uppercase",
          }}
        >
          {title}
        </Heading>
        <HeaderActionSlots
          scr={scr}
          state={state}
          actions={actions}
          V={V}
          t={t}
          targetMin={targetMin}
          openThemeStudio={openThemeStudio}
          collapseSecondary={collapseSecondary}
          variant="sweep"
        />
        <span
          style={{
            width: "36px",
            height: "18px",
            background: V.pri,
            borderRadius: `0 ${sweepRadius} ${sweepRadius} 0`,
            flex: "none",
          }}
        />
      </div>
      <div
        style={{
          flex: "none",
          padding: "0 12px 8px",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.4",
            family: t.font,
          }),
          letterSpacing: ".06em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
    </>
  );
}

function RuleHead({ title, subtitle, scr, subScreenBack, collapseSecondary }) {
  const { V, t } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  return (
    <div style={{ flex: "none", padding: "16px 16px 4px" }}>
      <div style={{ height: "1px", background: V.pri }} />
      <div style={{ height: "3px", borderBottom: "1px solid " + V.pri }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 0 8px",
        }}
      >
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-start",
          }}
        >
          <SubScreenBackLeading
            subScreenBack={subScreenBack}
            V={V}
            t={t}
            targetMin={targetMin}
            variant="rule"
          />
        </div>
        <Heading
          level={1}
          style={{
            flex: "0 1 auto",
            minWidth: 0,
            textAlign: "center",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-base, 15px)",
              lineHeight: "1.1",
              family: t.dfont,
            }),
            letterSpacing: V.tls,
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <div
          style={{
            flex: "1 1 0",
            display: "flex",
            alignItems: "center",
            justifyContent: "flex-end",
          }}
        >
          <HeaderActionSlots
            scr={scr}
            state={state}
            actions={actions}
            V={V}
            t={t}
            targetMin={targetMin}
            openThemeStudio={openThemeStudio}
            collapseSecondary={collapseSecondary}
            variant="rule"
          />
        </div>
      </div>
      <div
        style={{
          textAlign: "center",
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.4",
            family: t.font,
          }),
          letterSpacing: ".16em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
      <div style={{ height: "1px", background: V.outv, marginTop: "12px" }} />
    </div>
  );
}

function EditorialHead({
  title,
  subtitle,
  scr,
  subScreenBack,
  collapseSecondary,
}) {
  const { V, t } = useTheme();
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { openThemeStudio } = useShell();
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  return (
    <div
      style={{
        flex: "none",
        padding: "18px 18px 10px",
        borderBottom: "2px solid " + V.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <SubScreenBackLeading
          subScreenBack={subScreenBack}
          V={V}
          t={t}
          targetMin={targetMin}
          variant="editorial"
        />
        <Heading
          level={1}
          style={{
            flex: 1,
            minWidth: 0,
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-h1, 28px)",
              lineHeight: "1.12",
              family: t.font,
            }),
            letterSpacing: "-.01em",
            color: V.ink,
            textTransform: "capitalize",
          }}
        >
          {title}
        </Heading>
        <HeaderActionSlots
          scr={scr}
          state={state}
          actions={actions}
          V={V}
          t={t}
          targetMin={targetMin}
          openThemeStudio={openThemeStudio}
          collapseSecondary={collapseSecondary}
          variant="editorial"
        />
      </div>
      <div
        style={{
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-small, 12px)",
            lineHeight: "1.5",
            family: t.font,
          }),
          color: V.ink2,
          marginTop: "6px",
          maxWidth: "46ch",
        }}
      >
        {subtitle}
      </div>
    </div>
  );
}
