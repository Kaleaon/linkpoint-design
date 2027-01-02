import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import { FMENU, FLOATERS } from "../theme/constants.js";
import KInteractive from "./KInteractive.jsx";
import StargateChevronStrip from "./StargateChevronStrip.jsx";
import { useMenuNavigation } from "../hooks/useMenuNavigation.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  menuDropdownChromeStyle,
  stargateDesktopControlStyle,
  stargateMenuTriggerStyle,
} from "../theme/look.js";
import {
  STARGATE_TELEMETRY,
  resolveActiveStargateDesktopTarget,
  resolveDesktopMenuStargateTelemetryLayout,
} from "../../../shared/stargateTelemetry.js";

const DEFAULT_MENU_BAR_HEIGHT = "32px";

// Ported from `fmBar`/`fmMenus` — the desktop-only File/Edit/View/World/
// Build/Help bar with Firestorm-style interactive menu commands.
export default function MenuBar() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const {
    V,
    t,
    d,
    LK,
    desktopAdaptation,
    ink,
    isFloat,
    isSweepDesk,
    isStargateDesk,
  } = useTheme();
  const { openThemeStudio } = useShell();
  const menuBarTokens = desktopAdaptation?.menuBar;
  const menuBarHeight =
    typeof menuBarTokens?.height === "number" &&
    Number.isFinite(menuBarTokens.height)
      ? `${menuBarTokens.height}px`
      : DEFAULT_MENU_BAR_HEIGHT;
  const stargateLayoutId = state.layout || (isStargateDesk ? "stargate" : null);

  const isLargeType = Boolean(state.largeType || state.toggles?.largeType);
  const stargateMenuLayout = isStargateDesk
    ? resolveDesktopMenuStargateTelemetryLayout({
        menuBarWidth: d?.w || 1440,
        fontScale: isLargeType ? 1.38 : 1.0,
        telemetry: STARGATE_TELEMETRY,
      })
    : null;
  const activeStargateTarget = isStargateDesk
    ? resolveActiveStargateDesktopTarget(state)
    : null;

  const handleMenuClick = (menuLabel, itemLabel) => {
    actions.setMenu(null);
    if (itemLabel === "Teleport Home") {
      actions.setScreen("Map");
      actions.notify("Teleporting Home...");
    } else if (itemLabel === "Preferences…") {
      actions.flFocus("Settings");
    } else if (itemLabel === "Appearance…") {
      actions.setScreen("Outfits");
    } else if (itemLabel === "Force Appearance Update (Rebake)") {
      actions.notify("Requested avatar texture rebake");
    } else if (itemLabel === "Reset Skeleton") {
      actions.notify("Avatar skeleton & mesh morphs reset");
    } else if (itemLabel === "About Linkpoint") {
      actions.notify("Linkpoint Viewer v2.0 (Firestorm Edition)");
    } else if (itemLabel === "Quit") {
      actions.setScreen("Login");
    } else {
      actions.notify(menuLabel + " > " + itemLabel);
    }
  };

  const resolvedMenus = FMENU.map((mm) => {
    const win = mm.items === "WINDOWS";
    const items = win
      ? FLOATERS.map((f) => [
          f.title,
          state.flOpen?.[f.id] && !state.flMin?.[f.id] ? "✓" : "",
        ])
      : mm.items;
    return {
      label: mm.label,
      items,
      win,
    };
  });

  const handleSelectItem = (menuLabel, item) => {
    const itemLabel = Array.isArray(item) ? item[0] : item?.label || item;
    const targetMenu = resolvedMenus.find((m) => m.label === menuLabel);
    if (targetMenu?.win) {
      const f = FLOATERS.find((x) => x.title === itemLabel);
      if (f) actions.flToggle(f.id);
      actions.setMenu(null);
    } else {
      handleMenuClick(menuLabel, itemLabel);
    }
  };

  const {
    menubarProps,
    getHeaderProps,
    getDropdownProps,
    getItemProps,
    focusedMenuIndex,
    focusedItemIndex,
  } = useMenuNavigation({
    menus: resolvedMenus,
    openMenu: state.menu,
    onOpenMenu: actions.setMenu,
    onSelect: handleSelectItem,
    ariaLabel: "Desktop Menu Bar",
  });

  if (!isFloat) return null;

  return (
    <header
      aria-label="Desktop Menu Bar"
      style={{
        flex: "none",
        display: "flex",
        alignItems: "stretch",
        height: menuBarHeight,
        padding: "0 8px",
        background: V.surf,
        borderBottom:
          (isSweepDesk || isStargateDesk ? "2px solid " : "1px solid ") +
          (isSweepDesk || isStargateDesk ? V.pri : V.outv),
        position: "relative",
        zIndex: V.z?.header ?? "var(--ktheme-z-header, 80)",
      }}
      onClick={() => state.menu && actions.setMenu(null)}
    >
      <div
        {...menubarProps}
        style={{
          display: "flex",
          alignItems: "stretch",
          height: "100%",
        }}
      >
        {resolvedMenus.map((mm, menuIdx) => {
          const open = state.menu === mm.label;
          const isHeaderFocused = focusedMenuIndex === menuIdx;
          const headerProps = getHeaderProps(menuIdx, mm.label);

          return (
            <div key={mm.label} style={{ position: "relative" }}>
              <KInteractive
                as="button"
                {...headerProps}
                label={mm.label}
                style={{
                  display: "flex",
                  alignItems: "center",
                  height: "100%",
                  padding: "0 10px",
                  cursor: "pointer",
                  background: open ? V.pri : "transparent",
                  color: open ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink,
                  ...createTypographyStyle({
                    weight: isSweepDesk || isStargateDesk ? "700" : "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: isSweepDesk || isStargateDesk ? t.dfont : t.font,
                  }),
                  letterSpacing:
                    menuBarTokens?.letterSpacing ||
                    (isSweepDesk || isStargateDesk ? ".12em" : ".04em"),
                  borderRadius: isSweepDesk ? "999px" : V.rs,
                  ...(isStargateDesk
                    ? stargateMenuTriggerStyle(V, {
                        layoutId: stargateLayoutId,
                        LK,
                        open,
                      })
                    : null),
                  textTransform:
                    menuBarTokens?.textTransform ||
                    (isSweepDesk || isStargateDesk
                      ? "uppercase"
                      : state.layout === "metro"
                        ? "lowercase"
                        : "none"),
                  outline:
                    isHeaderFocused && !open ? "1px solid " + V.pri : "none",
                  outlineOffset: "-2px",
                }}
              >
                {mm.label}
              </KInteractive>
              {open ? (
                <div
                  {...getDropdownProps(menuIdx, mm.label)}
                  style={{
                    position: "absolute",
                    left: 0,
                    top: menuBarHeight,
                    minWidth: "216px",
                    background: V.surf,
                    ...menuDropdownChromeStyle(V, LK, {
                      isSweepDesk,
                      isStargateDesk,
                      layoutId: state.layout,
                    }),
                    padding: "3px 0",
                    zIndex: V.z?.dropdown ?? "var(--ktheme-z-dropdown, 90)",
                    overflow: "hidden",
                  }}
                >
                  {mm.items.map((it, i) => {
                    const isItemFocused = focusedItemIndex === i;
                    const itemProps = getItemProps(menuIdx, i, it);

                    return (
                      <KInteractive
                        as="button"
                        key={i}
                        {...itemProps}
                        label={it[0] + (it[1] ? " " + it[1] : "")}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "10px",
                          width: "100%",
                          minHeight: "32px",
                          padding: "0 12px",
                          cursor: "pointer",
                          ...createTypographyStyle({
                            weight: "400",
                            size: "var(--ktheme-font-size-small, 12px)",
                            lineHeight: "1",
                            family: t.font,
                          }),
                          color: isItemFocused
                            ? ink(V.pri, [V.bg, V.onpri, V.ink])
                            : V.ink,
                          background: isItemFocused
                            ? V.priC || "rgba(255,255,255,0.12)"
                            : "transparent",
                          outline: isItemFocused
                            ? "1px solid " + V.pri
                            : "none",
                          outlineOffset: "-1px",
                          textAlign: "left",
                        }}
                      >
                        <span style={{ flex: 1, font: "inherit" }}>
                          {it[0]}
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
                            letterSpacing: ".06em",
                          }}
                        >
                          {it[1]}
                        </span>
                      </KInteractive>
                    );
                  })}
                </div>
              ) : null}
            </div>
          );
        })}
      </div>
      <div
        style={{
          marginLeft: "auto",
          display: "flex",
          alignItems: "center",
          gap: "12px",
          ...createTypographyStyle({
            weight: "500",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1",
            family: t.font,
          }),
          color: V.ink2,
          letterSpacing: ".06em",
        }}
      >
        {isStargateDesk && stargateMenuLayout?.showChevronStrip ? (
          <StargateChevronStrip
            compact
            screen={activeStargateTarget}
            stripWidth={stargateMenuLayout.stripWidth}
            showReadout={stargateMenuLayout.showReadout}
            readoutMaxWidth={stargateMenuLayout.readoutMaxWidth}
          />
        ) : null}
        <span>
          {`L$ ${(typeof state.lindenBalance === "number"
            ? state.lindenBalance
            : 4250
          ).toLocaleString(
            "en-US"
          )}   ·   Heliotrope (Adult)   ·   64 FPS   ·   14:32`}
        </span>
        <KInteractive
          as="button"
          label="Open Theme Studio"
          title="Theme Studio"
          onClick={(e) => {
            e.stopPropagation();
            openThemeStudio();
          }}
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
            flex: "none",
            minWidth: "24px",
            minHeight: "24px",
            height: "24px",
            padding: "0 8px",
            border: "1px solid " + V.outv,
            borderRadius: isSweepDesk ? "999px" : V.rs,
            ...(isStargateDesk
              ? stargateDesktopControlStyle(V, {
                  layoutId: stargateLayoutId,
                  LK,
                  variant: "compact",
                  borderColor: V.outv,
                })
              : null),
            background: V.pri,
            color: ink(V.pri, [V.bg, V.onpri, V.ink]),
            ...createTypographyStyle({
              weight: isSweepDesk || isStargateDesk ? "700" : "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: isSweepDesk || isStargateDesk ? t.dfont : t.font,
            }),
            letterSpacing: ".08em",
            cursor: "pointer",
          }}
        >
          <span aria-hidden="true">◈</span>
          <span>THEME</span>
        </KInteractive>
      </div>
    </header>
  );
}
