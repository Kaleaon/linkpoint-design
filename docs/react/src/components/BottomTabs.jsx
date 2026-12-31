import { useApp } from "../context/AppContext.jsx";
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
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Ported from the `isTabs` <sc-if> block — bottom tab bar driven by shared
// layout chrome tokens (LK.card, V.navr) in docs/shared/look.js.
export default function BottomTabs({ children, style }) {
  const { state, actions } = useApp();
  const { V, t, LK, nav, immersive } = useTheme();
  if (nav !== "tabs" || immersive) return null;
  const items = NAV_ALL.filter((n) => TABS_NAV_IDS.includes(n.id));

  const activeIndex = items.findIndex((n) =>
    navActive(state.screen, n.id, TABS_NAV_IDS)
  );

  const handleSelect = (index) => {
    if (items[index]) {
      actions.setScreen(items[index].id);
    }
  };

  const resolvedLK = LK || resolveLayout(state.layout).look;
  const barStyle = bottomTabBarStyle(V, resolvedLK, state.layout);
  const chromeProfile = resolveChromeProfile(state.layout, resolvedLK, V);
  const isCrt = resolvedLK?.card === "crt";
  const isTitlebarBevel =
    chromeProfile === "WIN95_CLASSIC" ||
    (resolvedLK?.card === "bevel" && resolvedLK?.head === "titlebar");

  return (
    <nav
      aria-label="Bottom Tabs Navigation"
      data-chrome-profile={chromeProfile}
      style={{
        ...barStyle,
        ...style,
      }}
    >
      <TabGroup
        activeIndex={activeIndex >= 0 ? activeIndex : 0}
        onSelect={handleSelect}
        id="bottom-tabs"
        style={{ flex: 1, display: "flex", flexDirection: "column" }}
      >
        <TabList
          aria-label="Bottom Tabs Navigation"
          style={{
            flex: 1,
            minHeight: "64px",
            display: "flex",
            gap: barStyle.gap,
          }}
        >
          {items.map((n, index) => {
            const active = navActive(state.screen, n.id, TABS_NAV_IDS);
            return (
              <Tab
                key={n.id}
                index={index}
                style={bottomTabItemStyle(V, resolvedLK, active, state.layout)}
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
                      borderRadius: "8px",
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
              </Tab>
            );
          })}
        </TabList>
        {children || (
          <TabPanel
            index={activeIndex >= 0 ? activeIndex : 0}
            tabIndex={-1}
            style={{
              position: "absolute",
              width: "1px",
              height: "1px",
              padding: 0,
              margin: "-1px",
              overflow: "hidden",
              clip: "rect(0, 0, 0, 0)",
              whiteSpace: "nowrap",
              border: 0,
            }}
          >
            {items[activeIndex]?.label || "Active"} Screen
          </TabPanel>
        )}
      </TabGroup>
    </nav>
  );
}
