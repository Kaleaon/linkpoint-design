import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, TABS_NAV_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive } from "../theme/look.js";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";

// Ported from the `isTabs` <sc-if> block — bottom tab bar (Terminal,
// Frutiger Aero, Press packs).
//
// D14: when Modern Glass pairs with a Liquid Glass colour pack, the HIG
// renders the tab bar as an inset floating capsule (Ktheme
// docs/liquid-glass.md — "tab bar as an inset floating capsule", functional
// layer, floating above content; blur radius 20 from the theme's
// effects.blur.radius). A renderer treatment, not a token: navr stays
// rail-only, and no layout value is retargeted. Any other layout/palette
// pairing keeps the flat top-ruled bar.
const LIQUID_GLASS_PALETTES = ["liquid_glass", "liquid_glass_dark"];

export default function BottomTabs({ children, style }) {
  const { state, actions } = useApp();
  const { V, t, nav, immersive } = useTheme();
  if (nav !== "tabs" || immersive) return null;
  const items = NAV_ALL.filter((n) => TABS_NAV_IDS.includes(n.id));

  const activeIndex = items.findIndex((n) => navActive(state.screen, n.id));

  const handleSelect = (index) => {
    if (items[index]) {
      actions.setScreen(items[index].id);
    }
  };

  const isCapsuleTabs =
    state.layout === "modern_glass" &&
    LIQUID_GLASS_PALETTES.includes(state.palette);

  // Pip-Boy selector keys: raised hardware keys (2px outline, drop ledge)
  // on a surf2 deck under a 3px rule; the active key lights its top lamp
  // strip in pri. Same treatment as the vanilla mockup's tab bar.
  const isPipboy = state.layout === "pipboy";

  return (
    <nav
      aria-label="Bottom Tabs Navigation"
      style={{
        flex: "none",
        display: "flex",
        background: isPipboy ? V.surf2 : V.surf,
        ...(isCapsuleTabs
          ? {
              // Inset floating capsule: pill ends, 12px off the frame edges
              // (the layout's own 12px gap), a full 1px outline instead of
              // the flat bar's top rule, the theme's 20px blur, and the
              // layout's soft-card lift + specular edge so it reads as
              // floating glass.
              border: "1px solid " + V.outv,
              borderRadius: "999px",
              margin: "0 12px 12px",
              paddingTop: "6px",
              paddingRight: "4px",
              paddingLeft: "4px",
              paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
              backdropFilter: "blur(20px)",
              WebkitBackdropFilter: "blur(20px)",
              boxShadow:
                "0 6px 20px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.30)",
            }
          : isPipboy
            ? {
                borderTop: "3px solid " + V.outv,
                paddingTop: "10px",
                paddingRight: "10px",
                paddingLeft: "10px",
                paddingBottom: "calc(12px + env(safe-area-inset-bottom, 0px))",
              }
            : {
                borderTop: "1px solid " + V.outv,
                paddingTop: "6px",
                paddingRight: "0px",
                paddingLeft: "0px",
                paddingBottom: "calc(10px + env(safe-area-inset-bottom, 0px))",
              }),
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
            gap: isPipboy ? "6px" : undefined,
          }}
        >
          {items.map((n, index) => {
            const active = navActive(state.screen, n.id);
            return (
              <Tab
                key={n.id}
                index={index}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: "4px",
                  minHeight: "64px",
                  padding: isPipboy ? "8px 0 7px" : "8px 0",
                  cursor: "pointer",
                  color: active ? V.pri : V.ink2,
                  position: "relative",
                  ...(isPipboy
                    ? {
                        border: "2px solid " + (active ? V.pri : V.outv),
                        borderRadius: V.navr,
                        background: active ? V.priC : V.surf,
                        color: active ? V.onpriC : V.ink2,
                        boxShadow: active
                          ? "inset 0 4px 0 " + V.pri
                          : "0 2px 0 rgba(0,0,0,.35)",
                      }
                    : null),
                }}
              >
                <Icon name={n.icon} size={22} />
                <span
                  style={{
                    font: "600 9px/1 " + t.font,
                    letterSpacing: ".14em",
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
                      font: "700 9px/16px " + t.font,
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
