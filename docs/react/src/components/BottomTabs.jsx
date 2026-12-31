import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, TABS_NAV_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import {
  navActive,
  bottomTabBarStyle,
  bottomTabItemStyle,
  resolveChromeProfile,
} from "../theme/look.js";
import { resolveLayout } from "../theme/layouts.js";
import { NavList, NavListItem } from "./NavList.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isTabs` <sc-if> block — bottom tab bar driven by shared
// layout chrome tokens (LK.card, V.navr) in docs/shared/look.js.
export default function BottomTabs({ children, style }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, nav, immersive } = useTheme();
  const items = NAV_ALL.filter((n) => TABS_NAV_IDS.includes(n.id));

  const isItemActive = (n) =>
    state.screen !== "Search" && navActive(state.screen, n.id, TABS_NAV_IDS);

  const activeIndex = items.findIndex((n) => isItemActive(n));

  if (nav !== "tabs" || immersive) return null;

  const resolvedLK = LK || resolveLayout(state.layout).look;
  const barStyle = bottomTabBarStyle(V, resolvedLK, state.layout);
  const chromeProfile = resolveChromeProfile(state.layout, resolvedLK, V);
  const isCrt = resolvedLK?.card === "crt";
  const isTitlebarBevel =
    chromeProfile === "WIN95_CLASSIC" ||
    (resolvedLK?.card === "bevel" && resolvedLK?.head === "titlebar");

  return (
    <NavList
      aria-label="Bottom Tabs Navigation"
      data-chrome-profile={chromeProfile}
      count={items.length}
      activeIndex={activeIndex}
      orientation="horizontal"
      style={{
        minHeight: "64px",
        ...barStyle,
        ...style,
      }}
    >
      {items.map((n, index) => {
        const active = isItemActive(n);
        const itemStyle = bottomTabItemStyle(
          V,
          resolvedLK,
          active,
          state.layout
        );
        const buttonReset = {
          font: "inherit",
          margin: 0,
          ...(itemStyle.border === undefined &&
          itemStyle.borderWidth === undefined
            ? { border: "none" }
            : null),
          ...(itemStyle.background === undefined &&
          itemStyle.backgroundColor === undefined
            ? { background: "transparent" }
            : null),
        };
        return (
          <NavListItem
            key={n.id}
            index={index}
            active={active}
            onClick={() => actions.setScreen(n.id)}
            style={{
              ...buttonReset,
              ...itemStyle,
            }}
          >
            <Icon name={n.icon} size={22} />
            <span
              style={{
                ...createTypographyStyle({
                  weight: isCrt || isTitlebarBevel ? "700" : "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: isTitlebarBevel ? ".06em" : ".14em",
              }}
            >
              {n.label}
            </span>
            {n.badge ? (
              <span
                style={{
                  position: "absolute",
                  top: "2px",
                  right: "24%",
                  minWidth: "16px",
                  height: "16px",
                  padding: "0 4px",
                  borderRadius: V.rBadge ?? "var(--ktheme-r-badge, 8px)",
                  background: V.bdg,
                  color: V.onbdg,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                  textAlign: "center",
                }}
              >
                {n.badge}
              </span>
            ) : null}
          </NavListItem>
        );
      })}
      {children || null}
    </NavList>
  );
}
