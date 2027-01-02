import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  segLooks,
  retroBevelRaised,
  retroBevelInset,
  resolveTactileBevelStyle,
  stargateSegmentedBarStyle,
} from "../theme/look.js";
import { CSUB, subView, setSub } from "../theme/constants.js";
import { TabGroup, TabList, Tab, useTabContext } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import StargateChevronLockBar from "./StargateChevronLockBar.jsx";

// Ported from `segTabs`/`segWrap`/`hasSeg`. The labels come from CSUB — the one
// sub-view table the LCARS rail also renders — so a screen gains a tab strip by
// appearing there, not by being named here.
export default function SegmentedTabs({
  children,
  style: containerStyle,
  trailingSlot = null,
  highContrast = false,
  disabled = false,
}) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, nav, isFloat, norm, scr, layoutId } = useTheme();
  const parentTabContext = useTabContext();

  if (!norm) return null;
  const curSub = subView(state, scr);
  // 3D View is immersive with no header to hang a strip under — it carries its
  // CAM/GFX switch in-scene instead.
  if (!CSUB[scr] || scr === "3D View") return null;
  // Unread counts live here rather than in CSUB — CSUB is the label model, a
  // badge is a per-tab decoration that only Chat currently has.
  const SEG_BADGE = { Chat: { IM: 3, GROUP: 1 } };
  const tabs = CSUB[scr].map(([label]) => ({
    label,
    badge: (SEG_BADGE[scr] || {})[label],
  }));

  const activeIndex = tabs.findIndex((x) => x.label === curSub);

  const handleSelect = (index) => {
    if (tabs[index]) {
      setSub(actions, scr, tabs[index].label);
    }
  };

  const isTitlebarBevel = LK?.card === "bevel" && LK?.head === "titlebar";
  const segLook = LK.seg || "fill";
  const isSkeuomorphBevel =
    LK?.card === "bevel" && LK?.head === "stack" && segLook === "fill";
  const effectiveHighContrast = Boolean(highContrast || V?.highContrast);
  const effectiveDisabled = Boolean(disabled);
  const stargateSeg = stargateSegmentedBarStyle(V, {
    layoutId,
    LK,
    isFloat,
    highContrast: effectiveHighContrast,
  });
  const isStargateSeg = stargateSeg.active;
  const isConsoleMargin = nav === "sweep" || nav === "stargate";
  const skeuoRaisedBevel = isSkeuomorphBevel
    ? resolveTactileBevelStyle({
        polarity: "raised",
        V,
        highContrast: effectiveHighContrast,
        disabled: effectiveDisabled,
      })
    : null;
  const skeuoSunkenBevel = isSkeuomorphBevel
    ? resolveTactileBevelStyle({
        polarity: "sunken",
        V,
        highContrast: effectiveHighContrast,
        disabled: effectiveDisabled,
      })
    : null;
  const skeuoRadius = V.rControl || V.rs || "10px";
  const looks = segLooks(V, t.font);
  const base = isTitlebarBevel
    ? {
        ...looks[segLook],
        minHeight: "44px",
        background: V.surf,
        color: V.ink,
        letterSpacing: ".08em",
        ...retroBevelRaised(),
      }
    : isSkeuomorphBevel && skeuoRaisedBevel
      ? {
          ...looks[segLook],
          background: undefined,
          backgroundColor: V.surfaceContainer || V.surf,
          backgroundImage: skeuoRaisedBevel.backgroundImage,
          boxShadow: skeuoRaisedBevel.boxShadow,
          border: `${skeuoRaisedBevel.rimWidth}px solid ${V.outv}`,
          borderRadius: skeuoRadius,
          ...(effectiveDisabled
            ? { opacity: 0.55, cursor: "not-allowed" }
            : null),
        }
      : looks[segLook];
  const on = isTitlebarBevel
    ? {
        background: V.priC,
        color: V.onpriC,
        ...retroBevelInset(),
      }
    : isSkeuomorphBevel && skeuoSunkenBevel
      ? {
          background: undefined,
          backgroundColor: V.priC,
          color: V.onpriC,
          backgroundImage: skeuoSunkenBevel.backgroundImage,
          boxShadow: skeuoSunkenBevel.boxShadow,
          border: `${skeuoSunkenBevel.rimWidth}px solid ${V.pri}`,
          borderRadius: skeuoRadius,
        }
      : {
          background: V.priC,
          color: V.onpriC,
          borderBottom: "2px solid " + V.pri,
        };
  const onLook =
    segLook === "fill"
      ? { ...on, color: V.onpriC }
      : segLook === "pivot"
        ? {
            color: V.pri,
            fontWeight: 400,
            boxShadow: "inset 0 -2px 0 " + V.pri,
          }
        : {
            color: V.pri,
            boxShadow: "inset 0 -2px 0 " + V.pri,
            letterSpacing: V.tls,
          };

  const wrap = isFloat
    ? {
        flex: "none",
        display: "flex",
        flexWrap: "wrap",
        margin: 0,
        borderBottom: "1px solid " + V.outv,
        background: V.surf,
        ...(isStargateSeg ? stargateSeg.container : null),
        ...containerStyle,
      }
    : segLook === "fill"
      ? {
          flex: "none",
          display: "flex",
          margin: isConsoleMargin ? "12px 12px 10px 16px" : "2px 16px 10px",
          border:
            isSkeuomorphBevel && skeuoRaisedBevel
              ? `${skeuoRaisedBevel.rimWidth}px solid ${V.outv}`
              : "1px solid " + V.outv,
          borderRadius: isSkeuomorphBevel ? skeuoRadius : V.rs,
          ...(isSkeuomorphBevel ? { gap: "4px", padding: "2px" } : null),
          ...(isStargateSeg ? stargateSeg.container : null),
          // D201: scrolls horizontally (like the text/pivot branch) instead
          // of clipping — the five Offline Grid pills' min-content widths
          // exceed the strip under wide-font fill packs (LCARS 295 vs 271),
          // so CACHE was cut with no way to reach it.
          overflowX: "auto",
          overflowY: "hidden",
          ...containerStyle,
        }
      : {
          flex: "none",
          display: "flex",
          margin: "0 16px 8px",
          borderBottom: segLook === "text" ? "1px solid " + V.outv : "none",
          overflowX: "auto",
          ...containerStyle,
        };

  const hasTrailing = Boolean(trailingSlot);
  const tabListStyle = hasTrailing
    ? {
        ...wrap,
        flex: 1,
        minWidth: 0,
        margin: 0,
        ...(segLook === "text" || isFloat ? { borderBottom: "none" } : null),
      }
    : wrap;

  const rowContainerStyle = isFloat
    ? {
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "4px",
        margin: 0,
        paddingRight: "8px",
        borderBottom: "1px solid " + V.outv,
        background: V.surf,
        ...containerStyle,
      }
    : segLook === "fill"
      ? {
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          margin: isConsoleMargin ? "12px 12px 10px 16px" : "2px 16px 10px",
          ...containerStyle,
        }
      : {
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          margin: "0 16px 8px",
          borderBottom: segLook === "text" ? "1px solid " + V.outv : "none",
          ...containerStyle,
        };

  const tabListElement = (
    <TabList aria-label="View Filters" style={tabListStyle}>
      {tabs.map((x, index) => {
        const active = x.label === curSub;
        const style = {
          ...base,
          ...(isStargateSeg
            ? active
              ? stargateSeg.activeTab
              : stargateSeg.tab
            : active
              ? onLook
              : null),
          whiteSpace: "nowrap",
          ...(isFloat
            ? {
                minHeight: "28px",
                height: "28px",
                padding: "0 12px",
                flex: "none",
                borderRadius: isStargateSeg
                  ? "0px"
                  : isSkeuomorphBevel
                    ? skeuoRadius
                    : 0,
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".1em",
              }
            : null),
        };
        const tabLabelAndBadge = (
          <>
            <span
              style={{
                font: "inherit",
                letterSpacing: "inherit",
                whiteSpace: "nowrap",
              }}
            >
              {x.label}
            </span>
            {x.badge ? (
              <span
                style={{
                  minWidth: "18px",
                  height: "18px",
                  padding: "0 5px",
                  borderRadius: V.rBadge ?? "var(--ktheme-r-badge, 9px)",
                  background: V.bdg,
                  color: V.onbdg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  ...(isStargateSeg ? stargateSeg.badge : null),
                }}
              >
                {x.badge}
              </span>
            ) : null}
          </>
        );
        return (
          <Tab
            key={x.label}
            index={index}
            disabled={effectiveDisabled}
            aria-disabled={effectiveDisabled || undefined}
            data-tactile-bevel={
              isSkeuomorphBevel ? (active ? "sunken" : "raised") : undefined
            }
            data-stargate-chrome={isStargateSeg ? "true" : undefined}
            style={style}
          >
            {isStargateSeg ? (
              <span
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: isFloat ? "2px" : "3px",
                }}
              >
                <StargateChevronLockBar
                  active={active}
                  activeColor={stargateSeg.lockBar?.activeColor}
                  inactiveColor={stargateSeg.lockBar?.inactiveColor}
                  disabled={effectiveDisabled}
                  testId={`segmented-tab-lock-${x.label
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "-")}`}
                />
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                  }}
                >
                  {tabLabelAndBadge}
                </span>
              </span>
            ) : (
              tabLabelAndBadge
            )}
          </Tab>
        );
      })}
    </TabList>
  );

  const tabListContent = hasTrailing ? (
    <div data-testid="segmented-tabs-row" style={rowContainerStyle}>
      {tabListElement}
      <div
        data-testid="segmented-tabs-trailing-slot"
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "4px",
        }}
      >
        {trailingSlot}
      </div>
    </div>
  ) : (
    tabListElement
  );

  if (parentTabContext) {
    return (
      <>
        {tabListContent}
        {children}
      </>
    );
  }

  return (
    <TabGroup
      activeIndex={activeIndex >= 0 ? activeIndex : 0}
      onSelect={handleSelect}
      as={null}
    >
      {tabListContent}
      {children}
    </TabGroup>
  );
}
