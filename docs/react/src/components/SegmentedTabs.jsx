import { useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { segLooks } from "../theme/look.js";
import { CSUB, subView, setSub } from "../theme/constants.js";
import { TabGroup, TabList, Tab, useTabContext } from "./TabGroup.jsx";

// Ported from `segTabs`/`segWrap`/`hasSeg`. The labels come from CSUB — the one
// sub-view table the LCARS rail also renders — so a screen gains a tab strip by
// appearing there, not by being named here.
export default function SegmentedTabs({ children, style: containerStyle }) {
  const { state, actions } = useApp();
  const { V, t, LK, nav, isFloat, norm, scr } = useTheme();
  const parentTabContext = useTabContext();
  const curSub = subView(state, scr);

  // D224: the fill strip scrolls horizontally (D201) but rests at
  // scrollLeft 0, so a non-leading active pill — Offline Grid CACHE
  // under LCARS, 295 vs 271 — can sit out of view when its screen opens.
  // Keep the active pill in view on screen change and on tab selection.
  // Instant, minimal (nearest): no animation, no scroll hijack — the
  // strip moves only far enough to reveal the pill (scroll-experience).
  // The hooks sit above the early returns so the hook order holds when
  // a screen has no strip (3D View, Login); the effect no-ops then
  // because no list rendered. The scrollIntoView guard is load-bearing
  // in jsdom, which does not implement it.
  const listRef = useRef(null);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const active = list.querySelector('[aria-selected="true"]');
    if (active && typeof active.scrollIntoView === "function") {
      active.scrollIntoView({ behavior: "auto", inline: "nearest", block: "nearest" });
    }
  }, [scr, curSub]);

  if (!norm) return null;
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

  const segLook = LK.seg || "fill";
  const looks = segLooks(V, t.font);
  const base = looks[segLook];
  const on = {
    background: V.priC,
    color: V.onpriC,
    borderBottom: "2px solid " + V.pri,
  };
  const onLook =
    segLook === "fill"
      ? { ...on, color: V.onpriC }
      : segLook === "pivot"
        ? { color: V.pri, fontWeight: 400 }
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
        ...containerStyle,
      }
    : segLook === "fill"
      ? {
          flex: "none",
          display: "flex",
          margin: nav === "sweep" ? "12px 12px 10px 16px" : "2px 16px 10px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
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

  const tabListContent = (
    <TabList aria-label="View Filters" style={wrap}>
      {tabs.map((x, index) => {
        const active = x.label === curSub;
        const style = {
          ...base,
          ...(active ? onLook : null),
          ...(isFloat
            ? {
                minHeight: "28px",
                height: "28px",
                padding: "0 12px",
                flex: "none",
                borderRadius: 0,
                font: "600 9.5px/1 " + t.font,
                letterSpacing: ".1em",
              }
            : null),
        };
        return (
          <Tab key={x.label} index={index} style={style}>
            <span style={{ font: "inherit", letterSpacing: "inherit" }}>
              {x.label}
            </span>
            {x.badge ? (
              <span
                style={{
                  minWidth: "18px",
                  height: "18px",
                  padding: "0 5px",
                  borderRadius: "9px",
                  background: V.bdg,
                  color: V.onbdg,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  font: "700 10px/1 " + t.font,
                }}
              >
                {x.badge}
              </span>
            ) : null}
          </Tab>
        );
      })}
    </TabList>
  );

  // The wrapper is display: contents, so it adds no box — the TabList
  // stays a direct flex child of the TabGroup column — and the ref gives
  // the D224 effect the strip to search for the active tab.
  const tabListWithRef = (
    <div ref={listRef} style={{ display: "contents" }}>
      {tabListContent}
    </div>
  );

  if (parentTabContext) {
    return (
      <>
        {tabListWithRef}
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
      {tabListWithRef}
      {children}
    </TabGroup>
  );
}
