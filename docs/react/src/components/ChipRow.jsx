import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { IM_CHIPS, GROUP_CHIPS, FRIEND_ROWS } from "../data/content.js";
import { TabGroup, TabList, Tab } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { stargateChipStyle } from "../theme/look.js";

// Ported from `chips`/`chipList`/`activeChip` — Chat's IM/GROUP thread picker.
// Local has no chip row (it's the single always-on nearby feed). The trailing
// "ALL (n)" chip opens the People picker (Friends/Nearby/Search tabs) for
// starting a thread with someone not already a chip (the chip row only ever
// shows existing threads) — it lands on the Friends tab, not a bare search box.
export default function ChipRow({ style }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK, scr, norm, layoutId } = useTheme();
  if (!norm || scr !== "Chat" || LK.chips === false) return null;

  const curTab = state.tabs.Chat;
  const chipList =
    curTab === "GROUP" ? GROUP_CHIPS : curTab === "IM" ? IM_CHIPS : [];
  if (!chipList.length) return null;
  const activeChip = chipList.includes(state.chip) ? state.chip : chipList[0];
  const activeIndex = chipList.indexOf(activeChip);
  const allContacts = FRIEND_ROWS.length + GROUP_CHIPS.length;

  const handleSelect = (index) => {
    if (chipList[index]) {
      actions.setChip(chipList[index]);
    }
  };

  const stargateInactive = stargateChipStyle(V, {
    layoutId,
    LK,
    active: false,
  });
  const stargateActive = stargateChipStyle(V, {
    layoutId,
    LK,
    active: true,
  });
  const stargateAll = stargateChipStyle(V, {
    layoutId,
    LK,
    dashed: true,
  });
  const isStargate = stargateInactive.active;

  const chipBase = {
    flex: "none",
    height: "44px",
    padding: "0 14px",
    display: "flex",
    alignItems: "center",
    gap: "6px",
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    background: V.surf,
    cursor: "pointer",
    color: V.ink2,
    ...(isStargate ? stargateInactive.chip : null),
  };

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        gap: "8px",
        padding: "10px 16px",
        overflowX: "auto",
        ...style,
      }}
    >
      <TabGroup
        activeIndex={activeIndex >= 0 ? activeIndex : 0}
        onSelect={handleSelect}
        id="chat-threads"
        style={{ display: "contents" }}
      >
        <TabList
          aria-label="Thread Selection"
          style={{ display: "flex", gap: "8px", flex: "none" }}
        >
          {chipList.map((n, index) => {
            const active = activeChip === n;
            const badge = n === "Kit Sandalwood" ? 2 : 0;
            return (
              <Tab
                key={n}
                index={index}
                aria-label={`Chat with ${n}`}
                style={{
                  ...chipBase,
                  ...(active
                    ? {
                        borderColor: V.pri,
                        background: V.priC,
                        color: V.onpriC,
                        ...(isStargate ? stargateActive.chip : null),
                      }
                    : null),
                }}
              >
                <span
                  style={{
                    width: "8px",
                    height: "8px",
                    borderRadius:
                      V.rIndicator ?? "var(--ktheme-r-indicator, 4px)",
                    flex: "none",
                    background: n === "Nyx Vaher" ? V.ok : V.ink2,
                    ...(active ? { boxShadow: "0 0 0 1px " + V.onpriC } : null),
                    ...(isStargate ? stargateInactive.indicator : null),
                  }}
                />
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: active && isStargate ? "700" : "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    whiteSpace: "nowrap",
                  }}
                >
                  {n}
                </span>
                {badge ? (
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
                      ...(isStargate ? stargateInactive.badge : null),
                    }}
                  >
                    {badge}
                  </span>
                ) : null}
              </Tab>
            );
          })}
        </TabList>
      </TabGroup>
      <div
        key="all"
        onClick={() => actions.openSearch("Chat")}
        role="button"
        tabIndex={0}
        aria-label={`View all ${allContacts} contacts`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            actions.openSearch("Chat");
          }
        }}
        style={{
          ...chipBase,
          borderStyle: "dashed",
          ...(isStargate ? stargateAll.chip : null),
        }}
      >
        <span
          style={{
            width: "8px",
            height: "8px",
            borderRadius: V.rIndicator ?? "var(--ktheme-r-indicator, 4px)",
            flex: "none",
            background: V.pri,
            ...(isStargate ? stargateAll.indicator : null),
          }}
        />
        <span
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1",
              family: t.font,
            }),
            whiteSpace: "nowrap",
          }}
        >
          {"ALL (" + allContacts + ")"}
        </span>
      </div>
    </div>
  );
}
