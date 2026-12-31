import { useEffect, useRef, useState } from "react";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import DirectionalPad from "./DirectionalPad.jsx";
import ScreenBody from "./ScreenBody.jsx";
import FocusableScrollRegion from "./FocusableScrollRegion.jsx";
import { floaterWindowChromeStyle, retroBevelRaised } from "../theme/look.js";
import { createTypographyStyle } from "../theme/computeTheme.js";

const TASKBAR_SCROLL_PADDING = "40px";
const FLOATER_STEP_PX = 24;

export default function FloaterWindow({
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
  V,
  t,
  LK,
  ink,
  actions,
}) {
  const isTitlebarChrome = isTitlebarChromeProp ?? LK?.head === "titlebar";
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

  return (
    <div
      ref={windowRef}
      data-floater-id={floater.id}
      onPointerDown={() => actions.flFocus(floater.id)}
      onFocus={handleFocus}
      onKeyDown={(e) => actions.flMove(floater.id, e)}
      tabIndex={0}
      role="region"
      aria-label={floater.title}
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
          isSweepDesk,
          layoutId: t?.nav === "TILES" ? "metro" : undefined,
        }),
        overflow: controlsOpen ? "visible" : "hidden",
      }}
    >
      <div
        onPointerDown={(e) => actions.flDrag(floater.id, e, "move")}
        onDoubleClick={() =>
          actions.dispatchIntent("FLOATER_SHADE", { id: floater.id })
        }
        style={{
          flex: "none",
          height: titleBarHeight + "px",
          display: "flex",
          alignItems: "center",
          gap: isTitlebarChrome ? "4px" : "7px",
          padding: isSweepDesk
            ? "0 5px 0 0"
            : isTitlebarChrome
              ? "0 3px 0 8px"
              : "0 5px 0 9px",
          background: isActive ? V.pri : isTitlebarChrome ? V.sec : V.surf2,
          color: isActive
            ? ink(V.pri, [V.onpri, V.bg, V.ink])
            : isTitlebarChrome
              ? ink(V.sec, [V.onsec, V.ink, V.bg])
              : V.ink2,
          ...createTypographyStyle({
            weight: "700",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.dfont,
          }),
          letterSpacing: isTitlebarChrome ? ".04em" : ".14em",
          cursor: "move",
          userSelect: "none",
          touchAction: "none",
        }}
      >
        {isSweepDesk && (
          <span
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
        <Icon name={floater.icon} size={13} />
        <span
          style={{
            flex: 1,
            minWidth: 0,
            font: "inherit",
            letterSpacing: "inherit",
            overflow: "hidden",
            whiteSpace: "nowrap",
            textOverflow: "ellipsis",
          }}
        >
          {floater.title}
        </span>
        <KInteractive
          ref={toggleBtnRef}
          as="button"
          data-testid={`floater-controls-toggle-${floater.id}`}
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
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
            cursor: "pointer",
          }}
        >
          <Icon name="move" size={11} />
        </KInteractive>
        <KInteractive
          as="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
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
            ...(isTitlebarChrome
              ? {
                  width: "28px",
                  height: "28px",
                  background: V.surf,
                  color: V.ink,
                  borderRadius: "0px",
                  ...retroBevelRaised(),
                }
              : {
                  border: "1px solid currentColor",
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  opacity: 0.85,
                }),
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: "pointer",
          }}
        >
          <Icon name={isShaded ? "chevron-down" : "chevron-up"} size={11} />
        </KInteractive>
        <KInteractive
          as="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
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
            ...(isTitlebarChrome
              ? {
                  width: "28px",
                  height: "28px",
                  background: V.surf,
                  color: V.ink,
                  borderRadius: "0px",
                  ...retroBevelRaised(),
                }
              : {
                  border: "1px solid currentColor",
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  opacity: 0.85,
                }),
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: "pointer",
          }}
        >
          &minus;
        </KInteractive>
        <KInteractive
          as="button"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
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
            ...(isTitlebarChrome
              ? {
                  width: "28px",
                  height: "28px",
                  background: V.surf,
                  color: V.ink,
                  borderRadius: "0px",
                  ...retroBevelRaised(),
                }
              : {
                  border: "1px solid currentColor",
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  opacity: 0.85,
                }),
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            cursor: "pointer",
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
              <ScreenBody />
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
