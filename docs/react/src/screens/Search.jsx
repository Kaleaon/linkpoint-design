import { useMemo, useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import {
  FRIEND_ROWS,
  RADAR_AVATARS,
  SEARCH_STRANGERS,
  IM_CHIPS,
  DIRECTORY_PLACES,
  DIRECTORY_EVENTS,
  DIRECTORY_GROUPS,
  DIRECTORY_LAND_SALES,
  DIRECTORY_CLASSIFIEDS,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive, { KButton } from "../components/KInteractive.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "../components/TabGroup.jsx";
import { SkeletonCardList } from "../components/Skeletons.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

const DIRECTORY_TABS = [
  { id: "PLACES", label: "PLACES", icon: "map-pin" },
  { id: "PEOPLE", label: "PEOPLE", icon: "users" },
  { id: "EVENTS", label: "EVENTS", icon: "calendar" },
  { id: "GROUPS", label: "GROUPS", icon: "shield" },
  { id: "LAND SALES", label: "LAND SALES", icon: "map" },
  { id: "CLASSIFIEDS", label: "CLASSIFIEDS", icon: "tag" },
];

const PEOPLE_SUB_TABS = [
  { id: "FRIENDS", label: "FRIENDS", icon: "users" },
  { id: "NEARBY", label: "NEARBY", icon: "radar" },
  { id: "SEARCH", label: "GRID", icon: "search" },
];

const MATURITY_RATINGS = [
  { id: "PG", label: "PG" },
  { id: "Moderate", label: "MODERATE" },
  { id: "Adult", label: "ADULT" },
];

const SORT_OPTIONS = {
  PLACES: [
    { id: "dwell", label: "TRAFFIC ↓" },
    { id: "name", label: "NAME A–Z" },
  ],
  EVENTS: [
    { id: "soonest", label: "SOONEST" },
    { id: "name", label: "NAME A–Z" },
  ],
  GROUPS: [
    { id: "members", label: "MEMBERS ↓" },
    { id: "name", label: "NAME A–Z" },
  ],
  "LAND SALES": [
    { id: "price", label: "PRICE ↑" },
    { id: "area", label: "AREA ↓" },
    { id: "sqm", label: "L$/m² ↑" },
  ],
  CLASSIFIEDS: [
    { id: "fee", label: "LISTING L$ ↓" },
    { id: "name", label: "NAME A–Z" },
  ],
};

const PAGE_SIZE = 5;

function resolveTabState(rawTab) {
  if (rawTab === "FRIENDS" || rawTab === "NEARBY" || rawTab === "SEARCH") {
    return { directoryTab: "PEOPLE", peopleSub: rawTab };
  }
  if (DIRECTORY_TABS.some((tb) => tb.id === rawTab)) {
    return { directoryTab: rawTab, peopleSub: "FRIENDS" };
  }
  return { directoryTab: "PEOPLE", peopleSub: "FRIENDS" };
}

function maturityTone(rating, V) {
  if (rating === "Adult") return V.err || "#FF6C6C";
  if (rating === "Moderate") return V.sec2 || V.pri;
  return V.ok || V.pri;
}

// Firestorm-style 6-tab directory search (PLACES, PEOPLE, EVENTS, GROUPS,
// LAND SALES, CLASSIFIEDS — no Websearch/CEF). Preserves existing entry
// points from Friends (SEARCH), Chat (FRIENDS), and MoreHub (SEARCH) by
// nesting FRIENDS / NEARBY / GRID as sub-filters under PEOPLE.
export default function Search() {
  const { state, actions } = useApp();
  const {
    V,
    t,
    headLook,
    isFloat,
    isConsole,
    isStargateConsole,
    LK = {},
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger =
    headLook === "none" && !isFloat && !isConsole && !isStargateConsole;
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const tightGap = `calc(${gap} * 0.75)`;

  const { directoryTab, peopleSub } = resolveTabState(state.searchTab);
  const [maturities, setMaturities] = useState({
    PG: true,
    Moderate: true,
    Adult: true,
  });
  const [categoryByTab, setCategoryByTab] = useState({});
  const [sortByTab, setSortByTab] = useState({});
  const [page, setPage] = useState(1);
  const [selectedItem, setSelectedItem] = useState(null);
  const [joinedGroups, setJoinedGroups] = useState({});

  const activeDirectoryTabIndex = Math.max(
    0,
    DIRECTORY_TABS.findIndex((tb) => tb.id === directoryTab)
  );
  const q = (state.searchQuery || "").trim().toLowerCase();
  const friendNames = useMemo(() => new Set(FRIEND_ROWS.map((r) => r[0])), []);

  const activeCategory = categoryByTab[directoryTab] || "ALL";
  const sortList = SORT_OPTIONS[directoryTab] || [];
  const activeSort = sortByTab[directoryTab] || sortList[0]?.id || "name";
  const activeSortObj =
    sortList.find((o) => o.id === activeSort) || sortList[0];

  const categories = useMemo(() => {
    const source =
      directoryTab === "PLACES"
        ? DIRECTORY_PLACES.map((x) => x.category)
        : directoryTab === "EVENTS"
          ? DIRECTORY_EVENTS.map((x) => x.category)
          : directoryTab === "GROUPS"
            ? DIRECTORY_GROUPS.map((x) => x.category)
            : directoryTab === "LAND SALES"
              ? DIRECTORY_LAND_SALES.map((x) => x.landType)
              : directoryTab === "CLASSIFIEDS"
                ? DIRECTORY_CLASSIFIEDS.map((x) => x.category)
                : [];
    return ["ALL", ...Array.from(new Set(source))];
  }, [directoryTab]);

  const toggleMaturity = (rating) => {
    setMaturities((prev) => {
      const next = { ...prev, [rating]: !prev[rating] };
      if (!next.PG && !next.Moderate && !next.Adult) return prev;
      return next;
    });
    setPage(1);
  };

  const cycleSort = () => {
    if (sortList.length < 2) return;
    const idx = sortList.findIndex((o) => o.id === activeSort);
    const next = sortList[(idx + 1) % sortList.length];
    setSortByTab((prev) => ({ ...prev, [directoryTab]: next.id }));
    setPage(1);
  };

  const selectDirectoryTab = (tabId) => {
    actions.setSearchTab(tabId === "PEOPLE" ? peopleSub : tabId);
    setSelectedItem(null);
    setPage(1);
  };

  const selectPeopleSub = (subId) => {
    actions.setSearchTab(subId);
    setSelectedItem(null);
    setPage(1);
  };

  const startIm = (name) => actions.startIm(name);

  const triggerTeleport = (item) => {
    if (typeof actions.teleportToRegion === "function") {
      actions.teleportToRegion(item.region, item.coords);
    } else if (typeof actions.notify === "function") {
      actions.notify(
        `Teleporting to ${item.region} ${item.coords || ""}`.trim()
      );
    }
  };

  const toggleJoinGroup = (group) => {
    const joined = !joinedGroups[group.id];
    setJoinedGroups((prev) => ({ ...prev, [group.id]: joined }));
    if (typeof actions.notify === "function") {
      actions.notify(
        joined ? `Joined group: ${group.name}` : `Left group: ${group.name}`
      );
    }
  };

  const { items, emptyText } = useMemo(() => {
    const matchesQuery = (fields) =>
      !q ||
      fields.some((f) =>
        String(f || "")
          .toLowerCase()
          .includes(q)
      );

    if (directoryTab === "PEOPLE") {
      if (peopleSub === "FRIENDS") {
        const list = FRIEND_ROWS.filter(([n, meta]) =>
          matchesQuery([n, meta])
        ).map(([name, meta, online]) => ({
          kind: "person",
          sub: "FRIENDS",
          id: `friend-${name}`,
          name,
          meta,
          online,
          isFriend: true,
        }));
        return {
          items: list,
          emptyText: q
            ? `> no friends match “${state.searchQuery}”`
            : "> no friends yet",
        };
      }
      if (peopleSub === "NEARBY") {
        const list = RADAR_AVATARS.filter((r) => matchesQuery([r.name, r.meta]))
          .slice()
          .sort((a, b) => a.distance - b.distance)
          .map((r) => ({
            kind: "person",
            sub: "NEARBY",
            id: r.id || `nearby-${r.name}`,
            name: r.name,
            meta: r.meta,
            distance: r.distance,
            isFriend: friendNames.has(r.name),
          }));
        return {
          items: list,
          emptyText: q
            ? `> nobody nearby matches “${state.searchQuery}”`
            : "> nobody in range right now",
        };
      }
      const list =
        q.length < 2
          ? []
          : [...FRIEND_ROWS.map((r) => r[0]), ...SEARCH_STRANGERS]
              .filter((n) => n.toLowerCase().includes(q))
              .map((n) => ({
                kind: "person",
                sub: "SEARCH",
                id: `grid-${n}`,
                shortId: n.toLowerCase().replace(/\s+/g, "-").slice(0, 8),
                name: n,
                meta: "Second Life / OpenSim resident",
                isFriend: friendNames.has(n),
              }));
      return {
        items: list,
        emptyText:
          q.length < 2
            ? "> type a name to search the grid"
            : "> no residents match",
      };
    }

    if (directoryTab === "PLACES") {
      const list = DIRECTORY_PLACES.filter(
        (p) =>
          maturities[p.maturity] &&
          (activeCategory === "ALL" || p.category === activeCategory) &&
          matchesQuery([p.name, p.region, p.category, p.description])
      )
        .slice()
        .sort((a, b) =>
          activeSort === "name"
            ? a.name.localeCompare(b.name)
            : b.dwell - a.dwell
        )
        .map((p) => ({ ...p, kind: "place" }));
      return {
        items: list,
        emptyText: "> no places match the active filters",
      };
    }

    if (directoryTab === "EVENTS") {
      const list = DIRECTORY_EVENTS.filter(
        (ev) =>
          maturities[ev.maturity] &&
          (activeCategory === "ALL" || ev.category === activeCategory) &&
          matchesQuery([
            ev.name,
            ev.creator,
            ev.region,
            ev.category,
            ev.description,
          ])
      )
        .slice()
        .sort((a, b) =>
          activeSort === "name"
            ? a.name.localeCompare(b.name)
            : a.sortOrder - b.sortOrder
        )
        .map((ev) => ({ ...ev, kind: "event" }));
      return {
        items: list,
        emptyText: "> no upcoming events match the active filters",
      };
    }

    if (directoryTab === "GROUPS") {
      const list = DIRECTORY_GROUPS.filter(
        (g) =>
          maturities[g.maturity] &&
          (activeCategory === "ALL" || g.category === activeCategory) &&
          matchesQuery([g.name, g.category, g.charter, g.founder])
      )
        .slice()
        .sort((a, b) =>
          activeSort === "name"
            ? a.name.localeCompare(b.name)
            : b.members - a.members
        )
        .map((g) => ({ ...g, kind: "group" }));
      return {
        items: list,
        emptyText: "> no groups match the active filters",
      };
    }

    if (directoryTab === "LAND SALES") {
      const list = DIRECTORY_LAND_SALES.filter(
        (l) =>
          maturities[l.maturity] &&
          (activeCategory === "ALL" || l.landType === activeCategory) &&
          matchesQuery([l.name, l.region, l.landType, l.description])
      )
        .slice()
        .sort((a, b) => {
          if (activeSort === "area") return b.area - a.area;
          if (activeSort === "sqm") return a.pricePerSqm - b.pricePerSqm;
          return a.price - b.price;
        })
        .map((l) => ({ ...l, kind: "land" }));
      return {
        items: list,
        emptyText: "> no land parcels match the active filters",
      };
    }

    const list = DIRECTORY_CLASSIFIEDS.filter(
      (c) =>
        maturities[c.maturity] &&
        (activeCategory === "ALL" || c.category === activeCategory) &&
        matchesQuery([c.name, c.creator, c.region, c.category, c.description])
    )
      .slice()
      .sort((a, b) =>
        activeSort === "name"
          ? a.name.localeCompare(b.name)
          : b.priceForListing - a.priceForListing
      )
      .map((c) => ({ ...c, kind: "classified" }));
    return {
      items: list,
      emptyText: "> no classifieds match the active filters",
    };
  }, [
    directoryTab,
    peopleSub,
    q,
    state.searchQuery,
    friendNames,
    maturities,
    activeCategory,
    activeSort,
  ]);

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = items.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const isLoading = state?.cond === "loading";
  const isSearchLoading =
    isLoading || state.asyncQueryState?.search?.status === "loading";
  const isSearchError =
    !isSearchLoading &&
    (state.asyncQueryState?.search?.status === "timeout" ||
      state.asyncQueryState?.search?.status === "error");
  const isSearchEmpty =
    !isSearchLoading && !isSearchError && items.length === 0;
  const isDirectoryTab = directoryTab !== "PEOPLE";

  const renderBadge = (text, color) => (
    <span
      style={{
        padding: `calc(${pad} * 0.2) calc(${pad} * 0.5)`,
        border: "1px solid " + color,
        borderRadius: V.rs,
        ...createTypographyStyle({
          weight: "700",
          size: "var(--ktheme-font-size-micro, 10px)",
          lineHeight: "1.1",
          family: t.font,
        }),
        color,
        letterSpacing: ".08em",
        flex: "none",
      }}
    >
      {text}
    </span>
  );

  const renderRow = (item) => {
    const isSelected = selectedItem?.id === item.id;
    if (item.kind === "person") {
      if (item.sub === "FRIENDS") {
        return (
          <SurfacePanel
            key={item.id}
            pad="10px 12px"
            accent={isSelected ? V.pri : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap,
            }}
          >
            <div
              role="option"
              aria-selected={isSelected}
              tabIndex={0}
              onClick={() => setSelectedItem(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedItem(item);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap,
                flex: 1,
                minWidth: 0,
                cursor: "pointer",
              }}
            >
              <Icon
                name={item.online ? "circle-dot" : "circle"}
                size={20}
                style={{ color: item.online ? V.ok : V.ink2, flex: "none" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  {item.name}
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink2,
                    marginTop: "1px",
                  }}
                >
                  {item.meta}
                </div>
              </div>
            </div>
            <ActionButton
              compact
              variant={IM_CHIPS.includes(item.name) ? "primary" : "default"}
              label={`IM ${item.name}`}
              onClick={() => startIm(item.name)}
              style={{
                height: "30px",
                padding: `0 ${pad}`,
                letterSpacing: ".14em",
                flex: "none",
              }}
            >
              IM
            </ActionButton>
          </SurfacePanel>
        );
      }

      if (item.sub === "NEARBY") {
        return (
          <SurfacePanel
            key={item.id}
            pad="10px 12px"
            accent={isSelected ? V.pri : undefined}
            style={{
              display: "flex",
              alignItems: "center",
              gap,
            }}
          >
            <div
              role="option"
              aria-selected={isSelected}
              tabIndex={0}
              onClick={() => setSelectedItem(item)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedItem(item);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                gap,
                flex: 1,
                minWidth: 0,
                cursor: "pointer",
              }}
            >
              <Icon
                name="circle-user-round"
                size={20}
                style={{ color: V.sec2, flex: "none" }}
              />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  {item.name}
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink2,
                    marginTop: "1px",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.meta}
                </div>
              </div>
              <div
                style={{
                  padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  flex: "none",
                }}
              >
                {item.distance}m
              </div>
            </div>
            <ActionButton
              compact
              variant={IM_CHIPS.includes(item.name) ? "primary" : "default"}
              label={`IM ${item.name}`}
              onClick={() => startIm(item.name)}
              style={{
                height: "30px",
                padding: `0 ${pad}`,
                letterSpacing: ".14em",
                flex: "none",
              }}
            >
              IM
            </ActionButton>
          </SurfacePanel>
        );
      }

      const st = state.searchState[item.name];
      const label = item.isFriend
        ? "FRIEND"
        : st === "sending"
          ? "…"
          : st === "sent"
            ? "OFFERED"
            : "ADD";
      const pillOn = item.isFriend || st === "sent";
      const canAdd = !item.isFriend && !st;
      return (
        <SurfacePanel
          key={item.id}
          pad="10px 12px"
          accent={isSelected ? V.pri : undefined}
          style={{
            display: "flex",
            alignItems: "center",
            gap,
          }}
        >
          <div
            role="option"
            aria-selected={isSelected}
            tabIndex={0}
            onClick={() => setSelectedItem(item)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedItem(item);
              }
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap,
              flex: 1,
              minWidth: 0,
              cursor: "pointer",
            }}
          >
            <Icon
              name="circle-user-round"
              size={22}
              style={{ color: V.sec2, flex: "none" }}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-body, 13px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                {item.name}
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginTop: "1px",
                }}
              >
                resident · {item.shortId}
              </div>
            </div>
          </div>
          <ActionButton
            variant={pillOn ? "default" : "primary"}
            label={`${label} ${item.name}`}
            onClick={(e) => {
              e.stopPropagation();
              if (canAdd) actions.searchAdd(item.name);
            }}
            style={{
              padding: `0 ${pad}`,
              letterSpacing: ".14em",
              cursor: canAdd ? "pointer" : "default",
              ...(pillOn ? { color: V.ok } : null),
            }}
          >
            {label}
          </ActionButton>
        </SurfacePanel>
      );
    }

    const subtitle =
      item.kind === "place"
        ? `${item.region} · ${
            item.category
          } · ${item.dwell.toLocaleString()} traffic`
        : item.kind === "event"
          ? `${item.date} · ${item.region} · ${
              item.cover > 0 ? `L$${item.cover}` : "Free"
            }`
          : item.kind === "group"
            ? `${item.members.toLocaleString()} members · ${item.category} · ${
                item.fee > 0 ? `L$${item.fee} fee` : "Open"
              }`
            : item.kind === "land"
              ? `${item.region} · ${
                  item.landType
                } · ${item.area.toLocaleString()} m² · L$${item.price.toLocaleString()}`
              : `${item.category} · ${item.region} · L$${item.priceForListing} listing`;

    const iconName =
      item.kind === "place"
        ? "map-pin"
        : item.kind === "event"
          ? "calendar"
          : item.kind === "group"
            ? "shield"
            : item.kind === "land"
              ? "map"
              : "tag";

    const isJoined = item.kind === "group" && !!joinedGroups[item.id];

    return (
      <SurfacePanel
        key={item.id}
        pad="10px 12px"
        accent={isSelected ? V.pri : undefined}
        style={{
          display: "flex",
          alignItems: "center",
          gap,
        }}
      >
        <div
          role="option"
          aria-selected={isSelected}
          tabIndex={0}
          onClick={() => setSelectedItem(item)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setSelectedItem(item);
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap,
            flex: 1,
            minWidth: 0,
            cursor: "pointer",
          }}
        >
          <Icon
            name={iconName}
            size={18}
            style={{ color: V.pri, flex: "none" }}
          />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: tightGap,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-body, 13px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                {item.name}
              </span>
              {renderBadge(
                item.maturity.toUpperCase(),
                maturityTone(item.maturity, V)
              )}
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.35",
                  family: t.font,
                }),
                color: V.ink2,
                marginTop: "2px",
              }}
            >
              {subtitle}
            </div>
          </div>
        </div>
        {item.kind === "group" ? (
          <ActionButton
            compact
            variant={isJoined ? "default" : "primary"}
            label={`${isJoined ? "Leave" : "Join"} ${item.name}`}
            onClick={() => toggleJoinGroup(item)}
            style={{
              height: "30px",
              padding: `0 ${pad}`,
              letterSpacing: ".12em",
              flex: "none",
              ...(isJoined ? { color: V.ok } : null),
            }}
          >
            {isJoined ? "JOINED" : "JOIN"}
          </ActionButton>
        ) : (
          <ActionButton
            compact
            variant="primary"
            label={`Teleport to ${item.name}`}
            onClick={() => triggerTeleport(item)}
            style={{
              height: "30px",
              padding: `0 ${pad}`,
              letterSpacing: ".12em",
              flex: "none",
            }}
          >
            TP
          </ActionButton>
        )}
      </SurfacePanel>
    );
  };

  const renderDetailDrawer = () => {
    if (!selectedItem) return null;
    const isPerson = selectedItem.kind === "person";
    const isGroup = selectedItem.kind === "group";
    const isJoined = isGroup && !!joinedGroups[selectedItem.id];
    const personStatus = isPerson ? state.searchState[selectedItem.name] : null;
    const canAddFriend = isPerson && !selectedItem.isFriend && !personStatus;
    const addFriendLabel = selectedItem.isFriend
      ? "FRIEND"
      : personStatus === "sending"
        ? "SENDING…"
        : personStatus === "sent"
          ? "OFFERED"
          : "ADD FRIEND";

    return (
      <SurfacePanel
        accent={V.pri}
        pad="12px 14px"
        style={{
          margin: "0 16px 12px",
          background: V.surf2 || V.surf,
          display: "flex",
          flexDirection: "column",
          gap,
        }}
        role="region"
        aria-label={`Details for ${selectedItem.name}`}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: tightGap,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-medium, 14px)",
                    lineHeight: "1.25",
                    family: t.dfont,
                  }),
                  color: V.ink,
                }}
              >
                {selectedItem.name}
              </span>
              {selectedItem.maturity
                ? renderBadge(
                    selectedItem.maturity.toUpperCase(),
                    maturityTone(selectedItem.maturity, V)
                  )
                : null}
            </div>
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
                marginTop: "2px",
              }}
            >
              {isPerson
                ? selectedItem.meta
                : isGroup
                  ? `Founder: ${
                      selectedItem.founder
                    } · ${selectedItem.members.toLocaleString()} members · ${
                      selectedItem.fee > 0
                        ? `L$${selectedItem.fee} enrollment`
                        : "Free to join"
                    }`
                  : `${selectedItem.region} ${
                      selectedItem.coords || ""
                    }`.trim()}
            </div>
          </div>
          <ActionButton
            compact
            label="Close details"
            onClick={() => setSelectedItem(null)}
            style={{
              height: "28px",
              padding: `0 calc(${pad} * 0.75)`,
              flex: "none",
            }}
          >
            CLOSE
          </ActionButton>
        </div>
        {selectedItem.description || selectedItem.charter ? (
          <div
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.45",
                family: t.font,
              }),
              color: V.ink,
            }}
          >
            {selectedItem.description || selectedItem.charter}
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap,
            alignItems: "center",
          }}
        >
          {isPerson ? (
            <>
              <ActionButton
                variant="primary"
                label={`IM ${selectedItem.name}`}
                onClick={() => startIm(selectedItem.name)}
                style={{ padding: `0 ${pad}`, letterSpacing: ".12em" }}
              >
                IM
              </ActionButton>
              <ActionButton
                label={`${addFriendLabel} ${selectedItem.name}`}
                onClick={() => {
                  if (canAddFriend) actions.searchAdd(selectedItem.name);
                }}
                style={{
                  padding: `0 ${pad}`,
                  letterSpacing: ".12em",
                  ...(selectedItem.isFriend || personStatus === "sent"
                    ? { color: V.ok }
                    : null),
                }}
              >
                {addFriendLabel}
              </ActionButton>
            </>
          ) : isGroup ? (
            <ActionButton
              variant={isJoined ? "default" : "primary"}
              label={`${isJoined ? "Leave" : "Join"} Group ${
                selectedItem.name
              }`}
              onClick={() => toggleJoinGroup(selectedItem)}
              style={{
                padding: `0 ${pad}`,
                letterSpacing: ".12em",
                ...(isJoined ? { color: V.ok } : null),
              }}
            >
              {isJoined ? "JOINED GROUP" : "JOIN GROUP"}
            </ActionButton>
          ) : (
            <>
              <ActionButton
                variant="primary"
                label={`Teleport to ${selectedItem.region}`}
                onClick={() => triggerTeleport(selectedItem)}
                style={{ padding: `0 ${pad}`, letterSpacing: ".12em" }}
              >
                TELEPORT
              </ActionButton>
              <ActionButton
                label={`Copy SLURL for ${selectedItem.name}`}
                onClick={() => {
                  if (typeof actions.notify === "function") {
                    actions.notify(
                      `Copied SLURL: secondlife://${encodeURIComponent(
                        selectedItem.region
                      )}`
                    );
                  }
                }}
                style={{ padding: `0 ${pad}`, letterSpacing: ".12em" }}
              >
                COPY SLURL
              </ActionButton>
            </>
          )}
        </div>
      </SurfacePanel>
    );
  };

  return (
    <div
      style={{
        flex: 1,
        minHeight: "400px",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap,
          padding: `${pad} calc(${pad} * 1.35) ${pad}`,
        }}
      >
        <KButton
          onClick={() => actions.setScreen(state.searchFrom || "Friends")}
          label="Go back"
          style={{
            width: "44px",
            height: "44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            padding: 0,
            color: V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="chevron-left" size={22} />
        </KButton>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-large, 18px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".16em",
              color: V.pri,
            }}
          >
            DIRECTORY
          </div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.3",
                family: t.font,
              }),
              color: V.ink2,
              marginTop: "2px",
            }}
          >
            &gt; places, people, events, groups, land sales &amp; classifieds
          </div>
        </div>
        {showBareThemeTrigger ? (
          <KInteractive
            as="button"
            onClick={openThemeStudio}
            label="Open Theme Studio"
            title="Theme Studio"
            style={{
              flex: "none",
              minWidth: targetMin,
              minHeight: targetMin,
              width: targetMin,
              height: targetMin,
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.pri,
              color: V.onpri || V.bg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "var(--ktheme-font-size-large, 18px)",
              cursor: "pointer",
            }}
          >
            <span aria-hidden="true">◈</span>
          </KInteractive>
        ) : null}
      </div>

      {/* Six Firestorm directory tabs */}
      <TabGroup
        baseId="search-directory-tabs"
        activeIndex={activeDirectoryTabIndex}
        onSelect={(idx) => {
          if (DIRECTORY_TABS[idx]) selectDirectoryTab(DIRECTORY_TABS[idx].id);
        }}
        style={{
          flex: 1,
          minHeight: 0,
          display: "flex",
          flexDirection: "column",
        }}
      >
        <TabList
          aria-label="Directory categories"
          style={{
            flex: "none",
            display: "flex",
            flexWrap: "wrap",
            gap: tightGap,
            padding: `0 calc(${pad} * 1.35) ${pad}`,
          }}
        >
          {DIRECTORY_TABS.map((tb, idx) => {
            const on = directoryTab === tb.id;
            return (
              <Tab
                key={tb.id}
                index={idx}
                as="button"
                type="button"
                style={{
                  flex: "1 1 auto",
                  minWidth: "88px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: tightGap,
                  height: "34px",
                  padding: `0 calc(${pad} * 0.7)`,
                  borderRadius: V.rs,
                  border: "1px solid " + (on ? V.pri : V.outv),
                  background: on ? V.priC : V.surf,
                  color: on ? V.onpriC : V.ink2,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".1em",
                  cursor: "pointer",
                }}
              >
                <Icon name={tb.icon} size={13} />
                {tb.label}
              </Tab>
            );
          })}
        </TabList>

        {/* PEOPLE sub-filters: FRIENDS, NEARBY, GRID */}
        {directoryTab === "PEOPLE" ? (
          <div
            role="group"
            aria-label="People scope"
            style={{
              flex: "none",
              display: "flex",
              gap,
              padding: `0 calc(${pad} * 1.35) ${pad}`,
            }}
          >
            {PEOPLE_SUB_TABS.map((sub) => {
              const on = peopleSub === sub.id;
              return (
                <KInteractive
                  key={sub.id}
                  as="button"
                  aria-pressed={on}
                  onClick={() => selectPeopleSub(sub.id)}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: tightGap,
                    height: "32px",
                    borderRadius: V.rs,
                    border: "1px solid " + (on ? V.pri : V.outv),
                    background: on ? V.priC : V.surf,
                    color: on ? V.onpriC : V.ink2,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    letterSpacing: ".12em",
                    cursor: "pointer",
                  }}
                >
                  <Icon name={sub.icon} size={13} />
                  {sub.label}
                </KInteractive>
              );
            })}
          </div>
        ) : null}

        {/* Search box */}
        <div
          style={{
            flex: "none",
            margin: "0 16px 8px",
            height: "44px",
            display: "flex",
            alignItems: "center",
            gap,
            padding: `0 ${pad}`,
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            background: V.surf,
          }}
        >
          <Icon name="search" size={16} style={{ color: V.ink2 }} />
          <SearchCombobox
            controlsId="search-results-list"
            popupRole="listbox"
            resultCount={items.length}
            itemLabel={
              directoryTab === "PEOPLE"
                ? "residents"
                : directoryTab.toLowerCase()
            }
            ariaLabel={
              directoryTab === "PEOPLE"
                ? "Filter or search residents by name"
                : `Search ${directoryTab.toLowerCase()}`
            }
            value={state.searchQuery}
            onChange={(e) => {
              actions.setSearchQuery(e.target.value);
              setPage(1);
            }}
            placeholder={
              directoryTab === "PEOPLE"
                ? peopleSub === "SEARCH"
                  ? "resident name (min 2 chars)"
                  : "filter by name"
                : `search ${directoryTab.toLowerCase()}...`
            }
            style={{
              flex: 1,
              minWidth: 0,
              border: "none",
              background: "transparent",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink,
            }}
          />
        </div>

        {/* Maturity rating chips + Category & Sort controls for directory tabs */}
        {isDirectoryTab ? (
          <div
            style={{
              flex: "none",
              display: "flex",
              flexDirection: "column",
              gap: tightGap,
              margin: "0 16px 10px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: tightGap,
              }}
            >
              <div
                role="group"
                aria-label="Maturity rating filters"
                style={{ display: "flex", flexWrap: "wrap", gap: tightGap }}
              >
                {MATURITY_RATINGS.map((m) => {
                  const on = !!maturities[m.id];
                  const tone = maturityTone(m.id, V);
                  return (
                    <KInteractive
                      key={m.id}
                      as="button"
                      aria-pressed={on}
                      onClick={() => toggleMaturity(m.id)}
                      style={{
                        height: "28px",
                        padding: `0 calc(${pad} * 0.75)`,
                        borderRadius: V.rs,
                        border: "1px solid " + (on ? tone : V.outv),
                        background: on ? V.priC : V.surf,
                        color: on ? tone : V.ink2,
                        ...createTypographyStyle({
                          weight: "700",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
                        letterSpacing: ".1em",
                        cursor: "pointer",
                      }}
                    >
                      {m.label}
                    </KInteractive>
                  );
                })}
              </div>

              {activeSortObj ? (
                <KInteractive
                  as="button"
                  label={`Sort ${directoryTab.toLowerCase()}: ${
                    activeSortObj.label
                  }`}
                  onClick={cycleSort}
                  style={{
                    height: "28px",
                    padding: `0 calc(${pad} * 0.75)`,
                    borderRadius: V.rs,
                    border: "1px solid " + V.outv,
                    background: V.surf,
                    color: V.ink,
                    display: "flex",
                    alignItems: "center",
                    gap: tightGap,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    letterSpacing: ".08em",
                    cursor: "pointer",
                  }}
                >
                  <Icon name="arrow-up-down" size={12} />
                  SORT: {activeSortObj.label}
                </KInteractive>
              ) : null}
            </div>

            <div
              role="group"
              aria-label={`Filter ${directoryTab.toLowerCase()} category`}
              style={{ display: "flex", flexWrap: "wrap", gap: tightGap }}
            >
              {categories.map((cat) => {
                const on = activeCategory === cat;
                return (
                  <KInteractive
                    key={cat}
                    as="button"
                    aria-pressed={on}
                    onClick={() => {
                      setCategoryByTab((prev) => ({
                        ...prev,
                        [directoryTab]: cat,
                      }));
                      setPage(1);
                    }}
                    style={{
                      height: "26px",
                      padding: `0 calc(${pad} * 0.7)`,
                      borderRadius: V.rs,
                      border: "1px solid " + (on ? V.pri : V.outv),
                      background: on ? V.priC : V.surf,
                      color: on ? V.onpriC : V.ink2,
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      letterSpacing: ".08em",
                      cursor: "pointer",
                    }}
                  >
                    {cat === "ALL" ? "ALL" : cat.toUpperCase()}
                  </KInteractive>
                );
              })}
            </div>
          </div>
        ) : null}

        {renderDetailDrawer()}

        <TabPanel
          index={activeDirectoryTabIndex}
          style={{
            flex: 1,
            minHeight: 0,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <ScreenContainer
            id="search-results-list"
            role="listbox"
            aria-label={
              directoryTab === "PEOPLE"
                ? "Resident search results"
                : `${directoryTab.toLowerCase()} search results`
            }
            padding={isSearchError || isSearchEmpty ? 0 : "0 16px 16px"}
            gap={LK?.gap ?? "8px"}
            style={
              isSearchError || isSearchEmpty
                ? { minHeight: 0, flex: "none" }
                : { minHeight: "300px" }
            }
          >
            {isSearchLoading ? (
              <SkeletonCardList style={{ minHeight: "300px" }} />
            ) : isSearchError || isSearchEmpty ? null : (
              pageItems.map(renderRow)
            )}
          </ScreenContainer>

          {isSearchError ? (
            <ScreenContainer
              padding="0 16px 16px"
              gap={LK?.gap ?? "8px"}
              style={{ minHeight: "300px" }}
            >
              <SurfacePanel
                accent={V.err || "#FF6C6C"}
                pad="20px 16px"
                style={{
                  background: V.surf2,
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap,
                }}
              >
                <div
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: V.rs,
                    border: "1px solid " + (V.err || "#FF6C6C"),
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: V.err || "#FF6C6C",
                  }}
                >
                  <Icon name="wifi-off" size={22} />
                </div>
                <div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.3",
                        family: t.dfont,
                      }),
                      color: V.ink,
                    }}
                  >
                    SEARCH QUERY TIMEOUT
                  </div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1.5",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginTop: "4px",
                      maxWidth: "280px",
                    }}
                  >
                    High grid server load prevented search query from
                    completing. Centralized recovery injected.
                  </div>
                </div>
                <ActionButton
                  variant="primary"
                  label="Retry Search"
                  onClick={() => {
                    actions.runAsyncQuery(
                      "search",
                      () => new Promise((resolve) => setTimeout(resolve, 300))
                    );
                  }}
                  style={{
                    padding: `0 calc(${pad} * 1.35)`,
                    gap,
                    letterSpacing: ".14em",
                  }}
                >
                  <Icon name="refresh-cw" size={14} />
                  RETRY SEARCH
                </ActionButton>
              </SurfacePanel>
            </ScreenContainer>
          ) : isSearchEmpty ? (
            <div
              style={{
                padding: `calc(${pad} * 2) 16px`,
                textAlign: "center",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              {emptyText}
            </div>
          ) : !isSearchLoading && totalPages > 1 ? (
            <div
              style={{
                flex: "none",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap,
                padding: `calc(${pad} * 0.5) 16px 16px`,
              }}
            >
              <ActionButton
                compact
                label="Previous page"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ height: "30px", padding: `0 calc(${pad} * 0.85)` }}
              >
                PREV
              </ActionButton>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  letterSpacing: ".1em",
                }}
              >
                PAGE {safePage} OF {totalPages} · {items.length} RESULTS
              </div>
              <ActionButton
                compact
                label="Next page"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{ height: "30px", padding: `0 calc(${pad} * 0.85)` }}
              >
                NEXT
              </ActionButton>
            </div>
          ) : null}
        </TabPanel>
      </TabGroup>
    </div>
  );
}
