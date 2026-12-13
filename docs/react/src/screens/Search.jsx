import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import {
  FRIEND_ROWS,
  RADAR_AVATARS,
  SEARCH_STRANGERS,
  IM_CHIPS,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import { SkeletonCardList } from "../components/Skeletons.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

const TABS = [
  { id: "FRIENDS", label: "FRIENDS", icon: "users" },
  { id: "NEARBY", label: "NEARBY", icon: "radar" },
  { id: "SEARCH", label: "SEARCH", icon: "search" },
];

// Ported/extended from the `isSearchScreen` <sc-if> block. This is the
// picker a real SL viewer shows when you go to start a conversation: your
// friends list, who's nearby right now, and a grid-wide name search — not
// just a bare text box. Reached from Friends' header icons (opens straight
// to SEARCH) and Chat's "ALL (n)" chip (opens on FRIENDS, see searchFrom).
export default function Search() {
  const { state, actions } = useApp();
  const { V, t, headLook, isFloat, isConsole } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger = headLook === "none" && !isFloat && !isConsole;
  const targetMin = state?.device === "desk" ? "24px" : "44px";

  const tab = TABS.some((x) => x.id === state.searchTab)
    ? state.searchTab
    : "FRIENDS";
  const q = (state.searchQuery || "").trim().toLowerCase();
  const friendNames = new Set(FRIEND_ROWS.map((r) => r[0]));

  const startIm = (name) => actions.startIm(name);

  const imPillStyle = (known) => ({
    display: "flex",
    alignItems: "center",
    gap: "6px",
    height: "30px",
    padding: "0 12px",
    borderRadius: V.rs,
    border: "1px solid " + V.pri,
    background: known ? V.pri : "transparent",
    color: known ? V.onpri : V.pri,
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.font,
    }),
    letterSpacing: ".14em",
    cursor: "pointer",
    flex: "none",
  });

  let rows = null;
  let emptyText = "";

  if (tab === "FRIENDS") {
    const list = FRIEND_ROWS.filter(([n]) => !q || n.toLowerCase().includes(q));
    rows = list.map(([name, meta, online]) => (
      <div
        key={name}
        onClick={() => startIm(name)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 12px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
          cursor: "pointer",
        }}
      >
        <Icon
          name={online ? "circle-dot" : "circle"}
          size={20}
          style={{ color: online ? V.ok : V.ink2, flex: "none" }}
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
            {name}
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
            {meta}
          </div>
        </div>
        <div
          onClick={(e) => {
            e.stopPropagation();
            startIm(name);
          }}
          style={imPillStyle(IM_CHIPS.includes(name))}
        >
          IM
        </div>
      </div>
    ));
    emptyText = q
      ? "> no friends match “" + state.searchQuery + "”"
      : "> no friends yet";
  } else if (tab === "NEARBY") {
    const list = RADAR_AVATARS.filter(
      (r) => !q || r.name.toLowerCase().includes(q)
    )
      .slice()
      .sort((a, b) => a.distance - b.distance);
    rows = list.map((r) => (
      <div
        key={r.id || r.name}
        onClick={() => startIm(r.name)}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 12px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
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
            {r.name}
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
            {r.meta}
          </div>
        </div>
        <div
          style={{
            padding: "4px 8px",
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
          {r.distance}m
        </div>
        <div
          role="button"
          tabIndex={0}
          aria-label={`IM ${r.name}`}
          onClick={(e) => {
            e.stopPropagation();
            startIm(r.name);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              e.stopPropagation();
              startIm(r.name);
            }
          }}
          style={imPillStyle(IM_CHIPS.includes(r.name))}
        >
          IM
        </div>
      </div>
    ));
    emptyText = q
      ? "> nobody nearby matches “" + state.searchQuery + "”"
      : "> nobody in range right now";
  } else {
    const results =
      q.length < 2
        ? []
        : [...FRIEND_ROWS.map((r) => r[0]), ...SEARCH_STRANGERS]
            .filter((n) => n.toLowerCase().includes(q))
            .map((n) => {
              const isFriend = friendNames.has(n);
              const st = state.searchState[n];
              const label = isFriend
                ? "FRIEND"
                : st === "sending"
                  ? "…"
                  : st === "sent"
                    ? "OFFERED"
                    : "ADD";
              const pillOn = isFriend || st === "sent";
              return {
                name: n,
                id: n.toLowerCase().replace(/\s+/g, "-").slice(0, 8),
                label,
                pick: !isFriend && !st ? () => actions.searchAdd(n) : () => {},
                pickKey:
                  !isFriend && !st
                    ? (e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          actions.searchAdd(n);
                        }
                      }
                    : () => {},
                ariaLabel: `${label} ${n}`,
                style: {
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  height: "44px",
                  padding: "0 12px",
                  borderRadius: V.rs,
                  border: "1px solid " + (pillOn ? V.ok : V.pri),
                  background: pillOn ? "transparent" : V.pri,
                  color: pillOn ? V.ok : V.onpri,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  letterSpacing: ".14em",
                  cursor: !isFriend && !st ? "pointer" : "default",
                },
              };
            });
    rows = results.map((sr) => (
      <div
        key={sr.name}
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "10px 12px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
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
            {sr.name}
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
            resident · {sr.id}
          </div>
        </div>
        <div
          role="button"
          tabIndex={0}
          aria-label={sr.ariaLabel}
          onClick={sr.pick}
          onKeyDown={sr.pickKey}
          style={sr.style}
        >
          {sr.label}
        </div>
      </div>
    ));
    emptyText =
      q.length < 2
        ? "> type a name to search the grid"
        : "> no residents match";
  }

  const isLoading = state?.cond === "loading";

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
          gap: "8px",
          padding: "14px 16px 10px",
        }}
      >
        <div
          onClick={() => actions.setScreen(state.searchFrom || "Friends")}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              actions.setScreen(state.searchFrom || "Friends");
            }
          }}
          role="button"
          tabIndex={0}
          aria-label="Go back"
          style={{
            width: "44px",
            height: "44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: V.pri,
            cursor: "pointer",
          }}
        >
          <Icon name="chevron-left" size={22} />
        </div>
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
            PEOPLE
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
            &gt; friends, who's nearby, or search the grid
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

      <div
        style={{
          flex: "none",
          display: "flex",
          gap: "8px",
          padding: "0 16px 10px",
        }}
      >
        {TABS.map((tb) => {
          const on = tab === tb.id;
          return (
            <div
              key={tb.id}
              onClick={() => actions.setSearchTab(tb.id)}
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                height: "38px",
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
              <Icon name={tb.icon} size={14} />
              {tb.label}
            </div>
          );
        })}
      </div>

      <div
        style={{
          flex: "none",
          margin: "0 16px 10px",
          height: "44px",
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "0 12px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf,
        }}
      >
        <Icon name="search" size={16} style={{ color: V.ink2 }} />
        <SearchCombobox
          controlsId="search-results-list"
          resultCount={rows.length}
          itemLabel="residents"
          ariaLabel="Filter or search residents by name"
          value={state.searchQuery}
          onChange={(e) => actions.setSearchQuery(e.target.value)}
          placeholder={
            tab === "SEARCH" ? "resident name (min 2 chars)" : "filter by name"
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

      <div
        id="search-results-list"
        style={{
          flex: 1,
          minHeight: "300px",
          overflowY: "auto",
          padding: "0 16px 16px",
          display: "flex",
          flexDirection: "column",
          gap: "8px",
        }}
      >
        {isLoading || state.asyncQueryState?.search?.status === "loading" ? (
          <SkeletonCardList style={{ minHeight: "300px" }} />
        ) : state.asyncQueryState?.search?.status === "timeout" ||
          state.asyncQueryState?.search?.status === "error" ? (
          <div
            style={{
              border: "1px solid " + (V.err || "#FF6C6C"),
              borderRadius: V.rs,
              background: V.surf2,
              padding: "20px 16px",
              textAlign: "center",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "12px",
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
                High grid server load prevented search query from completing.
                Centralized recovery injected.
              </div>
            </div>
            <div
              onClick={() => {
                actions.runAsyncQuery(
                  "search",
                  () => new Promise((resolve) => setTimeout(resolve, 300))
                );
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.runAsyncQuery(
                    "search",
                    () => new Promise((resolve) => setTimeout(resolve, 300))
                  );
                }
              }}
              style={{
                padding: "0 20px",
                height: "44px",
                borderRadius: V.rs,
                background: V.pri,
                color: V.onpri,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".14em",
                cursor: "pointer",
              }}
              role="button"
              aria-label="Retry Search"
              tabIndex={0}
            >
              <Icon name="refresh-cw" size={14} />
              RETRY SEARCH
            </div>
          </div>
        ) : (
          <>
            {rows}
            {rows.length === 0 ? (
              <div
                style={{
                  padding: "40px 0",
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
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
