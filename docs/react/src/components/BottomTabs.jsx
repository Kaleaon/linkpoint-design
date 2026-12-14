import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { NAV_ALL, TABS_NAV_IDS } from "../data/content.js";
import Icon from "./Icon.jsx";
import { navActive, retroBevelRaised, retroBevelInset } from "../theme/look.js";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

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

  const isCapsuleTabs =
    state.layout === "modern_glass" &&
    LIQUID_GLASS_PALETTES.includes(state.palette);

  // Pip-Boy selector keys: chunky raised hardware keys (2px outline, top highlight,
  // 3px physical drop ledge) on a surf2 deck; the active key lights its top lamp
  // strip in pri with an unmistakable glowing active state.
  const isPipboy = state.layout === "pipboy";
  // Retro OS taskbar/tabs: authentic directional 3D bevels (raised when inactive,
  // inverted inset when active/pressed) with modernized >=64px ergonomic hit targets.
  const isRetroOs = state.layout === "retro_os";
  // Skeuomorph tactile beveled bar (opaque, zero backdrop blur)
  const isBevel = state.layout === "skeuomorph" || LK?.card === "bevel";
  // Frutiger Aero glossy bar (upper-half sheen + light translucency)
  const isGloss = state.layout === "frutiger_aero" || LK?.card === "gloss";

  return (
    <nav
      aria-label="Bottom Tabs Navigation"
      style={{
        flex: "none",
        display: "flex",
        backgroundColor: isPipboy || isBevel ? V.surf2 || V.surf : V.surf,
        ...(isCapsuleTabs
          ? {
              // Inset floating capsule: pill ends, 12px off the frame edges
              // (the layout's own 12px gap), a full 1px outline instead of
              // the flat bar's top rule, the theme's 20px blur, and the
              // layout's frosted-card lift + specular edge so it reads as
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
                boxShadow: "inset 0 2px 6px rgba(0,0,0,.45)",
              }
            : isRetroOs
              ? {
                  borderTop: "2px solid rgba(255,255,255,0.88)",
                  paddingTop: "6px",
                  paddingRight: "8px",
                  paddingLeft: "8px",
                  paddingBottom: "calc(8px + env(safe-area-inset-bottom, 0px))",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                }
              : isBevel
                ? {
                    borderTop: "1px solid " + V.outv,
                    backgroundImage:
                      "linear-gradient(180deg, rgba(255,255,255,.10) 0%, rgba(0,0,0,.14) 100%)",
                    paddingTop: "6px",
                    paddingRight: "6px",
                    paddingLeft: "6px",
                    paddingBottom:
                      "calc(10px + env(safe-area-inset-bottom, 0px))",
                    boxShadow:
                      "inset 0 1px 0 rgba(255,255,255,.32), 0 -2px 6px rgba(0,0,0,.22)",
                  }
                : isGloss
                  ? {
                      borderTop:
                        "1px solid " + (V.outv || "rgba(255,255,255,.28)"),
                      backgroundImage:
                        "linear-gradient(180deg, rgba(255,255,255,.24) 0%, rgba(255,255,255,.04) 48%, rgba(0,0,0,.04) 100%)",
                      paddingTop: "6px",
                      paddingRight: "4px",
                      paddingLeft: "4px",
                      paddingBottom:
                        "calc(10px + env(safe-area-inset-bottom, 0px))",
                      backdropFilter: "blur(6px) saturate(130%)",
                      WebkitBackdropFilter: "blur(6px) saturate(130%)",
                      boxShadow:
                        "inset 0 1px 0 rgba(255,255,255,.55), 0 -2px 10px rgba(0,0,0,.16)",
                    }
                  : {
                      borderTop: "1px solid " + V.outv,
                      paddingTop: "6px",
                      paddingRight: "0px",
                      paddingLeft: "0px",
                      paddingBottom:
                        "calc(10px + env(safe-area-inset-bottom, 0px))",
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
            gap: isPipboy
              ? "6px"
              : isRetroOs || isBevel || isGloss
                ? "4px"
                : undefined,
          }}
        >
          {items.map((n, index) => {
            const active = navActive(state.screen, n.id, TABS_NAV_IDS);
            return (
              <Tab
                key={n.id}
                index={index}
                style={{
                  flex: 1,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "4px",
                  minHeight: "64px",
                  padding: isPipboy
                    ? "9px 2px 7px"
                    : isRetroOs || isBevel || isGloss
                      ? "8px 4px"
                      : "8px 0",
                  cursor: "pointer",
                  color: active ? V.pri : V.ink2,
                  position: "relative",
                  ...(isPipboy
                    ? {
                        border: "2px solid " + (active ? V.pri : V.outv),
                        borderRadius: V.navr || "2px",
                        background: active ? V.priC : V.surf,
                        color: active ? V.onpriC : V.ink2,
                        transform: active ? "translateY(1px)" : undefined,
                        boxShadow: active
                          ? "inset 0 5px 0 " +
                            V.pri +
                            ", inset 0 -1px 0 rgba(0,0,0,.35), 0 0 8px rgba(0,0,0,.45)"
                          : "inset 0 1px 0 rgba(255,255,255,.16), 0 3px 0 rgba(0,0,0,.55)",
                      }
                    : isRetroOs
                      ? {
                          borderRadius: "0px",
                          background: active ? V.priC : V.surf,
                          color: active ? V.onpriC : V.ink,
                          ...(active ? retroBevelInset() : retroBevelRaised()),
                        }
                      : isBevel
                        ? {
                            borderRadius: V.navr || "8px",
                            border: active
                              ? "1px solid " + V.outv
                              : "1px solid transparent",
                            backgroundColor: active ? V.priC : "transparent",
                            backgroundImage: active
                              ? "linear-gradient(180deg, rgba(0,0,0,.10) 0%, rgba(255,255,255,.08) 100%)"
                              : undefined,
                            color: active ? V.onpriC : V.ink2,
                            boxShadow: active
                              ? "inset 0 2px 4px rgba(0,0,0,.32), inset 0 -1px 0 rgba(255,255,255,.25)"
                              : undefined,
                          }
                        : isGloss
                          ? {
                              borderRadius: V.navr || "12px",
                              backgroundColor: active ? V.priC : "transparent",
                              backgroundImage: active
                                ? "linear-gradient(180deg, rgba(255,255,255,.32) 0%, rgba(255,255,255,.04) 52%, rgba(0,0,0,.04) 100%)"
                                : undefined,
                              color: active ? V.onpriC : V.ink2,
                              boxShadow: active
                                ? "inset 0 1px 0 rgba(255,255,255,.60), 0 2px 6px rgba(0,0,0,.16)"
                                : undefined,
                            }
                          : null),
                }}
              >
                <Icon name={n.icon} size={22} />
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: isPipboy || isRetroOs ? "700" : "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    letterSpacing: isRetroOs ? ".06em" : ".14em",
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
