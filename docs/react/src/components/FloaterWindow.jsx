import { memo, useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import KInteractive from "./KInteractive.jsx";
import DirectionalPad from "./DirectionalPad.jsx";
import ScreenBody from "./ScreenBody.jsx";
import FocusableScrollRegion from "./FocusableScrollRegion.jsx";
import {
  CHAMFER_MODES,
  chamferClipPath,
  floaterWindowChromeStyle,
  retroBevelRaised,
  resolveChromeProfile,
  resolveCyberpunkTacticalFrameColors,
  resolveHighContrastHairlineWidth,
  resolveStargateTacticalFrameColors,
  resolveTactileBevelStyle,
  stargateDesktopControlStyle,
  stargatePopoverStyle,
} from "../theme/look.js";
import CyberpunkTacticalFrameOverlay from "./CyberpunkTacticalFrameOverlay.jsx";
import StargateTacticalFrameOverlay from "./StargateTacticalFrameOverlay.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

const TASKBAR_SCROLL_PADDING = "40px";
const FLOATER_STEP_PX = 24;

function FloaterWindow({
  floater,
  rect,
  isActive,
  isTopZ,
  isShaded,
  zIndexOffset,
  rows,
  titleBarHeight,
  isTitlebarChrome: isTitlebarChromeProp,
  isSweepDesk,
  isStargateDesk = false,
  layoutId,
  highContrast = false,
  disabled = false,
  V,
  t,
  LK,
  ink,
  actions,
}) {
  const resolvedLayoutId = layoutId || LK?.layoutId || V?.layoutId;
  const chromeProfile = resolveChromeProfile(resolvedLayoutId, LK, V);
  const effectiveHighContrast = Boolean(highContrast || V?.highContrast);
  const effectiveDisabled = Boolean(disabled);
  const isTitlebarChrome =
    isTitlebarChromeProp ??
    (chromeProfile === "WIN95_CLASSIC" || LK?.head === "titlebar");
  const isLcarsDesk =
    chromeProfile === "LCARS_SPLIT_FRAME" ||
    (Boolean(isSweepDesk) &&
      !isStargateDesk &&
      chromeProfile !== "STARGATE_COMMAND");
  const isStargate =
    !isLcarsDesk &&
    (chromeProfile === "STARGATE_COMMAND" || Boolean(isStargateDesk));
  const stargateLayoutId = resolvedLayoutId || (isStargate ? "stargate" : null);
  const isCyberpunk = chromeProfile === "CYBERPUNK";
  const isSkeuomorph = chromeProfile === "SKEUOMORPH";
  const isWinamp = chromeProfile === "WINAMP_CLASSIC";
  const isMacAqua = chromeProfile === "MAC_AQUA";
  const isPspXmb = chromeProfile === "PSP_XMB";
  const isOrbital = chromeProfile === "ORBITAL_HUD";
  const isPolished = chromeProfile === "BOTTOM_DOCK";
  const isCompact = chromeProfile === "COMPACT_DOCK";
  const isArtDeco = chromeProfile === "LEFT_RAIL";
  const cyberpunkBorderWidth = resolveHighContrastHairlineWidth(
    effectiveHighContrast,
    1
  );
  const stargateBorderWidth = resolveHighContrastHairlineWidth(
    effectiveHighContrast,
    1.5
  );
  const artDecoBorderWidth = resolveHighContrastHairlineWidth(
    effectiveHighContrast,
    1
  );
  const titlebarBackground = isActive
    ? V.pri
    : isTitlebarChrome
      ? V.sec
      : V.surf2;
  const titlebarColor = isActive
    ? ink(V.pri, [V.onpri, V.bg, V.ink])
    : isTitlebarChrome
      ? ink(V.sec, [V.onsec, V.ink, V.bg])
      : V.ink2;
  const artDecoDividerColor = isActive ? titlebarColor : V.outv;
  const cyberpunkFrameColors = isCyberpunk
    ? resolveCyberpunkTacticalFrameColors({
        accentColor: isActive ? V.pri : V.outv,
        containerColor: isShaded ? titlebarBackground : V.surf,
        fallbackSurface: V.bg || V.surf,
        topSurfaceColor: titlebarBackground,
        highContrast: effectiveHighContrast,
      })
    : null;
  const stargateFrameColors = isStargate
    ? resolveStargateTacticalFrameColors({
        accentColor: isActive ? V.pri : V.outv,
        containerColor: isShaded ? titlebarBackground : V.surf,
        fallbackSurface: V.bg || V.surf,
        topSurfaceColor: titlebarBackground,
        highContrast: effectiveHighContrast,
      })
    : null;
  const showStargateNotches = !isShaded && rect.w >= 240;
  const headingId = `floater-heading-${String(floater.id)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")}`;
  const windowRef = useRef(null);
  const previewRef = useRef(null);
  const restoreFrameFocusRef = useRef(false);
  const toggleBtnRef = useRef(null);
  const popoverRef = useRef(null);
  const [controlsOpen, setControlsOpen] = useState(false);

  const closeControls = (restoreFocus = false) => {
    setControlsOpen(false);
    if (restoreFocus) {
      requestAnimationFrame(() => {
        toggleBtnRef.current?.focus();
      });
    }
  };

  useEffect(() => {
    if (!controlsOpen) return undefined;
    const handlePointerDownOutside = (e) => {
      if (
        popoverRef.current?.contains(e.target) ||
        toggleBtnRef.current?.contains(e.target)
      ) {
        return;
      }
      setControlsOpen(false);
    };
    document.addEventListener("pointerdown", handlePointerDownOutside);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDownOutside);
    };
  }, [controlsOpen]);

  // If keyboard focus entered via the preview list that unmounts when the
  // floater activates and swaps to <ScreenBody />, keep focus on the window
  // frame so it never drops to document.body.
  useEffect(() => {
    if (isActive && restoreFrameFocusRef.current) {
      restoreFrameFocusRef.current = false;
      const frame = windowRef.current;
      if (
        frame &&
        typeof document !== "undefined" &&
        !frame.contains(document.activeElement)
      ) {
        frame.focus();
      }
    }
  }, [isActive]);

  const handleFocus = (e) => {
    if (!isActive && previewRef.current?.contains(e.target)) {
      restoreFrameFocusRef.current = true;
    }
    if (!isActive || !isTopZ) {
      actions.flFocus(floater.id);
    }
  };

  const skeuoRaisedBevel = isSkeuomorph
    ? resolveTactileBevelStyle({
        polarity: "raised",
        V,
        highContrast: effectiveHighContrast,
        disabled: effectiveDisabled,
      })
    : null;
  const skeuoSunkenBevel = isSkeuomorph
    ? resolveTactileBevelStyle({
        polarity: "sunken",
        V,
        highContrast: effectiveHighContrast,
        disabled: effectiveDisabled,
      })
    : null;

  const controlButtonChrome = isTitlebarChrome
    ? {
        width: "28px",
        height: "28px",
        background: V.surf,
        color: V.ink,
        borderRadius: "0px",
        ...retroBevelRaised(),
      }
    : isSkeuomorph && skeuoRaisedBevel
      ? {
          border: `${skeuoRaisedBevel.rimWidth}px solid currentColor`,
          borderRadius: V.rControl || V.rs || "10px",
          backgroundImage: skeuoRaisedBevel.backgroundImage,
          boxShadow: skeuoRaisedBevel.boxShadow,
          opacity: effectiveDisabled ? 0.55 : 0.94,
        }
      : isMacAqua
        ? {
            border: "1px solid currentColor",
            borderRadius: "999px",
            backgroundImage:
              "linear-gradient(180deg, rgba(255,255,255,.45) 0%, rgba(255,255,255,.08) 50%, rgba(0,0,0,.12) 100%)",
            boxShadow: "inset 0 1px 0 rgba(255,255,255,.65)",
            opacity: 0.95,
          }
        : isWinamp
          ? {
              border: "1px solid currentColor",
              borderRadius: "2px",
              boxShadow:
                "inset 0 1px 0 rgba(255,255,255,.22), inset 1px 0 0 rgba(255,255,255,.16), inset 0 -1px 0 rgba(0,0,0,.60), inset -1px 0 0 rgba(0,0,0,.50)",
              opacity: 0.92,
            }
          : isStargate
            ? {
                border: "1px solid currentColor",
                ...stargateDesktopControlStyle(V, {
                  layoutId: stargateLayoutId,
                  LK,
                  variant: "compact",
                  opacity: 0.92,
                }),
              }
            : isCyberpunk
              ? {
                  border: `${cyberpunkBorderWidth}px solid currentColor`,
                  borderRadius: "0px",
                  clipPath: chamferClipPath(
                    "4px",
                    CHAMFER_MODES.ASYMMETRIC_TWO_CORNER
                  ),
                  background: "transparent",
                  opacity: 0.96,
                }
              : isArtDeco
                ? {
                    border: `${artDecoBorderWidth}px solid currentColor`,
                    borderRadius: "0px",
                    background: "transparent",
                    opacity: 0.94,
                  }
                : {
                    border: "1px solid currentColor",
                    borderRadius:
                      isLcarsDesk || isOrbital || isPspXmb ? "999px" : V.rs,
                    opacity: 0.85,
                  };

  const titlebarStyle = {
    flex: "none",
    height: titleBarHeight + "px",
    display: "flex",
    alignItems: "center",
    gap: isTitlebarChrome || isCompact ? "4px" : "7px",
    padding:
      isLcarsDesk || isStargate
        ? "0 5px 0 0"
        : isTitlebarChrome
          ? "0 3px 0 8px"
          : isCompact
            ? "0 4px 0 6px"
            : "0 5px 0 9px",
    background: titlebarBackground,
    color: titlebarColor,
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.dfont,
    }),
    letterSpacing:
      isTitlebarChrome || isCompact
        ? ".04em"
        : isCyberpunk || isArtDeco
          ? ".18em"
          : ".14em",
    ...(isCyberpunk || isArtDeco ? { textTransform: "uppercase" } : null),
    cursor: "move",
    userSelect: "none",
    touchAction: "none",
    ...(isMacAqua
      ? {
          backgroundImage:
            "repeating-linear-gradient(180deg, rgba(255,255,255,.14) 0 1px, rgba(0,0,0,.05) 1px 2px)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.50)",
        }
      : isTitlebarChrome
        ? effectiveHighContrast
          ? null
          : {
              backgroundImage: isActive
                ? "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.15) 100%)"
                : "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,.12) 100%)",
            }
        : isWinamp
          ? {
              backgroundImage:
                "linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(0,0,0,.28) 100%)",
              borderBottom: "1px solid " + V.outv,
            }
          : isPspXmb
            ? {
                backgroundImage:
                  "linear-gradient(135deg, rgba(255,255,255,.18) 0%, rgba(255,255,255,.04) 55%, rgba(255,255,255,.12) 100%)",
              }
            : isOrbital
              ? {
                  borderBottom: "1px solid " + (isActive ? V.pri : V.outv),
                }
              : isPolished
                ? {
                    backgroundImage:
                      "linear-gradient(180deg, rgba(255,255,255,.12) 0%, rgba(0,0,0,.04) 100%)",
                  }
                : isCyberpunk && cyberpunkFrameColors
                  ? {
                      borderBottom: `${cyberpunkBorderWidth}px solid ${cyberpunkFrameColors.topBorderColor}`,
                    }
                  : isArtDeco
                    ? {
                        borderBottom: `${artDecoBorderWidth}px solid ${artDecoDividerColor}`,
                        boxShadow: `inset 0 -${artDecoBorderWidth}px 0 ${titlebarBackground}, inset 0 -${
                          artDecoBorderWidth * 2
                        }px 0 ${artDecoDividerColor}`,
                      }
                    : isSkeuomorph && skeuoRaisedBevel
                      ? {
                          backgroundImage: skeuoRaisedBevel.backgroundImage,
                          boxShadow: skeuoRaisedBevel.boxShadow,
                          borderBottom: `${skeuoRaisedBevel.rimWidth}px solid ${
                            isActive ? V.pri : V.outv
                          }`,
                        }
                      : null),
  };

  return (
    <div
      ref={windowRef}
      data-floater-id={floater.id}
      data-chrome-profile={chromeProfile}
      onPointerDown={() => actions.flFocus(floater.id)}
      onFocus={handleFocus}
      onKeyDown={(e) => actions.flMove(floater.id, e)}
      tabIndex={0}
      role="region"
      aria-labelledby={headingId}
      style={{
        position: "absolute",
        left: rect.x + "px",
        top: rect.y + "px",
        width: rect.w + "px",
        height: (isShaded ? titleBarHeight : rect.h) + "px",
        zIndex: `calc(var(--ktheme-z-window, ${
          V.z?.window ?? 10
        }) + ${zIndexOffset})`,
        display: "flex",
        flexDirection: "column",
        background: V.surf,
        ...floaterWindowChromeStyle(V, LK, {
          isActive,
          isShaded,
          isSweepDesk: isLcarsDesk,
          isStargateDesk: isStargate,
          layoutId: resolvedLayoutId,
          highContrast: effectiveHighContrast,
          disabled: effectiveDisabled,
        }),
        overflow: isCyberpunk || controlsOpen ? "visible" : "hidden",
      }}
    >
      {isCyberpunk && cyberpunkFrameColors && (
        <CyberpunkTacticalFrameOverlay
          width={rect.w}
          height={isShaded ? titleBarHeight : rect.h}
          cutSize={isShaded ? 4 : 8}
          topZoneHeight={titleBarHeight}
          topBorderColor={cyberpunkFrameColors.topBorderColor}
          bottomBorderColor={cyberpunkFrameColors.bottomBorderColor}
          topTickColor={cyberpunkFrameColors.tickColor}
          bottomTickColor={cyberpunkFrameColors.bottomBorderColor}
          strokeWidth={cyberpunkBorderWidth}
          highContrast={effectiveHighContrast}
          insetPx={-cyberpunkBorderWidth}
        />
      )}
      {isStargate && stargateFrameColors && (
        <StargateTacticalFrameOverlay
          width={rect.w}
          height={isShaded ? titleBarHeight : rect.h}
          chamferSize={isShaded ? 4 : 6}
          showChevronNotches={showStargateNotches}
          topBorderColor={stargateFrameColors.topBorderColor}
          bottomBorderColor={stargateFrameColors.bottomBorderColor}
          chevronColor={stargateFrameColors.chevronColor}
          sideChevronColor={stargateFrameColors.sideChevronColor}
          strokeWidth={stargateBorderWidth}
          highContrast={effectiveHighContrast}
          insetPx={0}
        />
      )}
      <div
        data-floater-titlebar="true"
        onPointerDown={(e) => actions.flDrag(floater.id, e, "move")}
        onDoubleClick={() =>
          actions.dispatchIntent("FLOATER_SHADE", { id: floater.id })
        }
        style={titlebarStyle}
      >
        {isLcarsDesk && (
          <span
            data-testid="lcars-floater-badge"
            style={{
              display: "flex",
              alignItems: "center",
              height: "100%",
              padding: "0 8px",
              background: isActive ? V.sec : V.sec2,
              color: isActive ? V.onsec : ink(V.sec2, [V.bg, V.onsec, V.ink]),
              borderRadius: "20px 0 0 0",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".1em",
              flex: "none",
              marginRight: "4px",
            }}
          >
            {isActive ? "LCARS" : "SYS"}
          </span>
        )}
        {isStargate && (
          <span
            data-testid="stargate-floater-badge"
            style={{
              display: "flex",
              alignItems: "center",
              height: "100%",
              padding: "0 10px 0 8px",
              background: isActive ? V.sec : V.sec2,
              color: isActive
                ? ink(V.sec, [V.onsec, V.bg, V.ink])
                : ink(V.sec2, [V.bg, V.onsec, V.ink]),
              borderRadius: "0px",
              clipPath: "polygon(0 0, 100% 0, calc(100% - 6px) 100%, 0 100%)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".12em",
              flex: "none",
              marginRight: "4px",
            }}
          >
            {isActive ? "SGC" : "CHEV"}
          </span>
        )}
        {isStargate && (
          <svg
            aria-hidden="true"
            focusable="false"
            data-testid={`floater-stargate-chevron-badge-${floater.id}`}
            data-focused={isActive ? "true" : "false"}
            width="18"
            height="10"
            viewBox="0 0 18 10"
            style={{
              flex: "none",
              display: "block",
              color: titlebarColor,
            }}
          >
            <polygon
              data-chevron-badge-segment="0"
              points="2,1 6,1 8,9 0,9"
              fill={isActive ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={effectiveHighContrast ? "1.75" : "1.25"}
              strokeLinejoin="miter"
            />
            <polygon
              data-chevron-badge-segment="1"
              points="12,1 16,1 18,9 10,9"
              fill={isActive ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth={effectiveHighContrast ? "1.75" : "1.25"}
              strokeLinejoin="miter"
            />
          </svg>
        )}
        {isArtDeco && (
          <span
            aria-hidden="true"
            data-testid="art-deco-floater-badge"
            style={{
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              flex: "none",
              color: "currentColor",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: "0",
            }}
          >
            ◆
          </span>
        )}
        <Icon name={floater.icon} size={13} />
        <Heading
          level={isActive ? 1 : 2}
          id={headingId}
          style={{
            flex: 1,
            minWidth: 0,
            fontFamily: "inherit",
            letterSpacing: "inherit",
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {floater.title}
        </Heading>
        <KInteractive
          ref={toggleBtnRef}
          as="button"
          disabled={effectiveDisabled}
          aria-disabled={effectiveDisabled || undefined}
          data-testid={`floater-controls-toggle-${floater.id}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (effectiveDisabled) return;
            actions.flFocus(floater.id);
            setControlsOpen((v) => !v);
          }}
          aria-expanded={controlsOpen}
          aria-haspopup="dialog"
          label={`Move or resize ${floater.title} window`}
          aria-label={`Move or resize ${floater.title} window`}
          className={isTitlebarChrome ? "retro-bevel-btn" : undefined}
          style={{
            width:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            height:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...(isTitlebarChrome
              ? {
                  width: "28px",
                  height: "28px",
                  background: controlsOpen ? V.pri : V.surf,
                  color: controlsOpen
                    ? ink(V.pri, [V.onpri, V.bg, V.ink])
                    : V.ink,
                  borderRadius: "0px",
                  ...retroBevelRaised(),
                }
              : isSkeuomorph && skeuoRaisedBevel && skeuoSunkenBevel
                ? (() => {
                    const toggleBevel = controlsOpen
                      ? skeuoSunkenBevel
                      : skeuoRaisedBevel;
                    return {
                      border: `${toggleBevel.rimWidth}px solid currentColor`,
                      borderRadius: V.rControl || V.rs || "10px",
                      backgroundImage: toggleBevel.backgroundImage,
                      boxShadow: toggleBevel.boxShadow,
                      opacity: effectiveDisabled
                        ? 0.55
                        : controlsOpen
                          ? 1
                          : 0.94,
                    };
                  })()
                : isWinamp
                  ? {
                      ...controlButtonChrome,
                      opacity: controlsOpen ? 1 : 0.92,
                    }
                  : isStargate
                    ? {
                        ...controlButtonChrome,
                        opacity: controlsOpen ? 1 : 0.92,
                      }
                    : isArtDeco
                      ? {
                          border: `${artDecoBorderWidth}px solid currentColor`,
                          borderRadius: "0px",
                          opacity: controlsOpen ? 1 : 0.94,
                        }
                      : {
                          border: "1px solid currentColor",
                          borderRadius: isSweepDesk ? "999px" : V.rs,
                          opacity: controlsOpen ? 1 : 0.85,
                        }),
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: effectiveDisabled ? "not-allowed" : "pointer",
          }}
        >
          <Icon name="move" size={11} />
        </KInteractive>
        <KInteractive
          as="button"
          disabled={effectiveDisabled}
          aria-disabled={effectiveDisabled || undefined}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (effectiveDisabled) return;
            actions.dispatchIntent("FLOATER_SHADE", { id: floater.id });
          }}
          label={isShaded ? "Unshade (Expand)" : "Shade (Rollup)"}
          aria-label={isShaded ? "Unshade (Expand)" : "Shade (Rollup)"}
          className={isTitlebarChrome ? "retro-bevel-btn" : undefined}
          style={{
            width:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            height:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...controlButtonChrome,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: effectiveDisabled ? "not-allowed" : "pointer",
          }}
        >
          <Icon name={isShaded ? "chevron-down" : "chevron-up"} size={11} />
        </KInteractive>
        <KInteractive
          as="button"
          disabled={effectiveDisabled}
          aria-disabled={effectiveDisabled || undefined}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (effectiveDisabled) return;
            actions.dispatchIntent("FLOATER_MINIMIZE", { id: floater.id });
          }}
          label="Minimize"
          aria-label="Minimize"
          className={isTitlebarChrome ? "retro-bevel-btn" : undefined}
          style={{
            width:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            height:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...controlButtonChrome,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: effectiveDisabled ? "not-allowed" : "pointer",
          }}
        >
          &minus;
        </KInteractive>
        <KInteractive
          as="button"
          disabled={effectiveDisabled}
          aria-disabled={effectiveDisabled || undefined}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            if (effectiveDisabled) return;
            actions.dispatchIntent("FLOATER_CLOSE", { id: floater.id });
          }}
          label="Close"
          aria-label="Close"
          className={isTitlebarChrome ? "retro-bevel-btn" : undefined}
          style={{
            width:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            height:
              V.touchTargetMinDesktop ||
              "var(--ktheme-touch-target-min-desktop, 24px)",
            flex: "none",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...controlButtonChrome,
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: effectiveDisabled ? "not-allowed" : "pointer",
          }}
        >
          &times;
        </KInteractive>
      </div>
      {controlsOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label={`${floater.title} move and resize controls`}
          data-testid={`floater-controls-popover-${floater.id}`}
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              closeControls(true);
            }
          }}
          style={{
            position: "absolute",
            top: titleBarHeight + 4 + "px",
            right: "4px",
            zIndex: 30,
            padding: "8px",
            background: V.surf,
            color: V.ink,
            border: "1px solid " + V.outv,
            borderRadius: isSweepDesk ? "14px" : V.rs,
            boxShadow: "0 8px 24px rgba(0,0,0,0.45)",
            ...(isStargate
              ? stargatePopoverStyle(V, {
                  layoutId: stargateLayoutId,
                  LK,
                  variant: "hud",
                })
              : null),
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              borderBottom: "1px solid " + V.outv,
              paddingBottom: "4px",
            }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".08em",
                color: V.ink2,
              }}
            >
              MOVE &amp; RESIZE
            </span>
            <KInteractive
              as="button"
              onClick={() => closeControls(true)}
              label={`Close ${floater.title} position controls`}
              aria-label={`Close ${floater.title} position controls`}
              style={{
                width:
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)",
                height:
                  V.touchTargetMinDesktop ||
                  "var(--ktheme-touch-target-min-desktop, 24px)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: V.ink2,
                borderRadius: isSweepDesk ? "999px" : V.rs,
                ...(isStargate
                  ? stargateDesktopControlStyle(V, {
                      layoutId: stargateLayoutId,
                      LK,
                      variant: "compact",
                      borderColor: V.outv,
                    })
                  : null),
              }}
            >
              <Icon name="x" size={11} />
            </KInteractive>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "10px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  color: V.ink2,
                }}
              >
                MOVE
              </span>
              <DirectionalPad
                round={isSweepDesk}
                groupLabel={`Move ${floater.title} window`}
                testIdPrefix={`floater-move-${floater.id}`}
                onUp={() =>
                  actions.flMoveBy?.(
                    floater.id,
                    0,
                    -FLOATER_STEP_PX,
                    windowRef.current
                  )
                }
                onDown={() =>
                  actions.flMoveBy?.(
                    floater.id,
                    0,
                    FLOATER_STEP_PX,
                    windowRef.current
                  )
                }
                onLeft={() =>
                  actions.flMoveBy?.(
                    floater.id,
                    -FLOATER_STEP_PX,
                    0,
                    windowRef.current
                  )
                }
                onRight={() =>
                  actions.flMoveBy?.(
                    floater.id,
                    FLOATER_STEP_PX,
                    0,
                    windowRef.current
                  )
                }
                onReset={() => actions.flReset?.(floater.id, windowRef.current)}
                labels={{
                  up: `Move ${floater.title} up`,
                  down: `Move ${floater.title} down`,
                  left: `Move ${floater.title} left`,
                  right: `Move ${floater.title} right`,
                  reset: `Reset ${floater.title} position`,
                }}
              />
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  color: V.ink2,
                }}
              >
                RESIZE
              </span>
              <DirectionalPad
                round={isSweepDesk}
                groupLabel={`Resize ${floater.title} window`}
                testIdPrefix={`floater-resize-${floater.id}`}
                onUp={() =>
                  actions.flResizeBy?.(
                    floater.id,
                    0,
                    -FLOATER_STEP_PX,
                    windowRef.current
                  )
                }
                onDown={() =>
                  actions.flResizeBy?.(
                    floater.id,
                    0,
                    FLOATER_STEP_PX,
                    windowRef.current
                  )
                }
                onLeft={() =>
                  actions.flResizeBy?.(
                    floater.id,
                    -FLOATER_STEP_PX,
                    0,
                    windowRef.current
                  )
                }
                onRight={() =>
                  actions.flResizeBy?.(
                    floater.id,
                    FLOATER_STEP_PX,
                    0,
                    windowRef.current
                  )
                }
                onReset={() => actions.flReset?.(floater.id, windowRef.current)}
                labels={{
                  up: `Decrease ${floater.title} height`,
                  down: `Increase ${floater.title} height`,
                  left: `Decrease ${floater.title} width`,
                  right: `Increase ${floater.title} width`,
                  reset: `Reset ${floater.title} size`,
                }}
              />
            </div>
          </div>
        </div>
      )}
      {!isShaded && (
        <>
          {isStargate && (
            <div
              aria-hidden="true"
              data-testid={`floater-stargate-header-divider-${floater.id}`}
              style={{
                flex: "none",
                display: "flex",
                flexDirection: "column",
                background: V.surf,
              }}
            >
              <div
                data-testid={`floater-stargate-chevron-accent-${floater.id}`}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(7, minmax(0, 1fr))",
                  gap: "4px",
                  padding: "3px 8px",
                  height: "10px",
                  boxSizing: "border-box",
                }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
                  const activeChevron = isActive ? 4 : 1;
                  const segColor =
                    idx === activeChevron
                      ? V.pri
                      : idx < activeChevron
                        ? isActive
                          ? V.sec || V.pri
                          : V.outv
                        : V.surf2 || V.outv;
                  return (
                    <span
                      key={idx}
                      data-header-chevron-index={String(idx + 1)}
                      style={{
                        display: "block",
                        height: "100%",
                        background: segColor,
                        borderRadius: "0px",
                        clipPath:
                          "polygon(2px 0, calc(100% - 2px) 0, 100% 100%, 0 100%)",
                      }}
                    />
                  );
                })}
              </div>
              <div
                data-testid={`floater-stargate-divider-${floater.id}`}
                style={{
                  height: effectiveHighContrast ? "2px" : "1px",
                  width: "100%",
                  background: isActive ? V.pri : V.outv,
                }}
              />
            </div>
          )}
          {rows ? (
            <FocusableScrollRegion
              ref={previewRef}
              ariaLabel={`${floater.title} preview list`}
              style={{
                flex: 1,
                minHeight: 0,
                display: "flex",
                flexDirection: "column",
                gap: "1px",
                background: V.bg,
                scrollPaddingBottom: TASKBAR_SCROLL_PADDING,
              }}
            >
              {rows.map((row, i) => (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    minHeight: "26px",
                    padding: "0 10px",
                    background: V.surf,
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      color: V.ink,
                      overflow: "hidden",
                      whiteSpace: "nowrap",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {row.a}
                  </span>
                  <span
                    style={{
                      flex: "none",
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                    }}
                  >
                    {row.b}
                  </span>
                </div>
              ))}
            </FocusableScrollRegion>
          ) : (
            <div
              className="floater-window-body"
              style={{
                flex: 1,
                minWidth: 0,
                minHeight: 0,
                display: "flex",
                overflow: "hidden",
                background: V.surf,
                scrollPaddingBottom: TASKBAR_SCROLL_PADDING,
              }}
            >
              <ScreenBody as="div" />
            </div>
          )}
          <KInteractive
            as="button"
            onPointerDown={(e) => actions.flDrag(floater.id, e, "size")}
            onKeyDown={(e) => actions.flResize(floater.id, e)}
            label={`Resize ${floater.title} window — arrow keys resize it`}
            aria-label={`Resize ${floater.title} window — arrow keys resize it`}
            style={{
              position: "absolute",
              right: 0,
              bottom: 0,
              width:
                V.touchTargetMinDesktop ||
                "var(--ktheme-touch-target-min-desktop, 24px)",
              height:
                V.touchTargetMinDesktop ||
                "var(--ktheme-touch-target-min-desktop, 24px)",
              zIndex: 10,
              cursor: "nwse-resize",
              touchAction: "none",
              backgroundImage:
                "linear-gradient(135deg,transparent 0 52%," +
                (isActive ? V.pri : V.outv) +
                " 52% 100%)",
              backgroundSize: "15px 15px",
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right bottom",
            }}
          />
        </>
      )}
    </div>
  );
}

function areFloaterPropsEqual(prev, next) {
  if (
    prev.rect?.x !== next.rect?.x ||
    prev.rect?.y !== next.rect?.y ||
    prev.rect?.w !== next.rect?.w ||
    prev.rect?.h !== next.rect?.h
  ) {
    return false;
  }
  return (
    prev.floater === next.floater &&
    prev.isActive === next.isActive &&
    prev.isTopZ === next.isTopZ &&
    prev.isShaded === next.isShaded &&
    prev.zIndexOffset === next.zIndexOffset &&
    prev.rows === next.rows &&
    prev.titleBarHeight === next.titleBarHeight &&
    prev.isTitlebarChrome === next.isTitlebarChrome &&
    prev.isSweepDesk === next.isSweepDesk &&
    prev.isStargateDesk === next.isStargateDesk &&
    prev.layoutId === next.layoutId &&
    prev.highContrast === next.highContrast &&
    prev.disabled === next.disabled &&
    prev.V === next.V &&
    prev.t === next.t &&
    prev.LK === next.LK &&
    prev.ink === next.ink &&
    prev.actions === next.actions
  );
}

export default memo(FloaterWindow, areFloaterPropsEqual);
