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
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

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

  const tab = TABS.some((x) => x.id === state.searchTab)
    ? state.searchTab
    : "FRIENDS";
  const q = (state.searchQuery || "").trim().toLowerCase();
  const friendNames = new Set(FRIEND_ROWS.map((r) => r[0]));

  const startIm = (name) => actions.startIm(name);

  let rows = null;
  let emptyText = "";

  if (tab === "FRIENDS") {
    const list = FRIEND_ROWS.filter(([n]) => !q || n.toLowerCase().includes(q));
    rows = list.map(([name, meta, online]) => (
      <SurfacePanel
        key={name}
        pad="10px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          role="option"
          aria-selected={false}
          tabIndex={0}
          onClick={() => startIm(name)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startIm(name);
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flex: 1,
            minWidth: 0,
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
        </div>
        <ActionButton
          compact
          variant={IM_CHIPS.includes(name) ? "primary" : "default"}
          label={`IM ${name}`}
          onClick={(e) => {
            e.stopPropagation();
            startIm(name);
          }}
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
      <SurfacePanel
        key={r.id || r.name}
        pad="10px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          role="option"
          aria-selected={false}
          tabIndex={0}
          onClick={() => startIm(r.name)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              startIm(r.name);
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
            {r.distance}m
          </div>
        </div>
        <ActionButton
          compact
          variant={IM_CHIPS.includes(r.name) ? "primary" : "default"}
          label={`IM ${r.name}`}
          onClick={(e) => {
            e.stopPropagation();
            startIm(r.name);
          }}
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
                pillOn,
                canAdd: !isFriend && !st,
                pick: !isFriend && !st ? () => actions.searchAdd(n) : () => {},
                ariaLabel: `${label} ${n}`,
              };
            });
    rows = results.map((sr) => (
      <SurfacePanel
        key={sr.name}
        pad="10px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          role="option"
          aria-selected={sr.pillOn}
          tabIndex={0}
          onClick={sr.pick}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              sr.pick();
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flex: 1,
            minWidth: 0,
            cursor: sr.canAdd ? "pointer" : "default",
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
        </div>
        <ActionButton
          variant={sr.pillOn ? "default" : "primary"}
          label={sr.ariaLabel}
          onClick={sr.pick}
          style={{
            padding: `0 ${pad}`,
            letterSpacing: ".14em",
            cursor: sr.canAdd ? "pointer" : "default",
            ...(sr.pillOn ? { color: V.ok } : null),
          }}
        >
          {sr.label}
        </ActionButton>
      </SurfacePanel>
    ));
    emptyText =
      q.length < 2
        ? "> type a name to search the grid"
        : "> no residents match";
  }

  const isLoading = state?.cond === "loading";
  const isSearchLoading =
    isLoading || state.asyncQueryState?.search?.status === "loading";
  const isSearchError =
    !isSearchLoading &&
    (state.asyncQueryState?.search?.status === "timeout" ||
      state.asyncQueryState?.search?.status === "error");
  const isSearchEmpty = !isSearchLoading && !isSearchError && rows.length === 0;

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
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          padding: `${pad} calc(${pad} * 1.35) ${pad}`,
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
            &gt; friends, who&apos;s nearby, or search the grid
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
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          padding: `0 calc(${pad} * 1.35) ${pad}`,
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
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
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

      <ScreenContainer
        id="search-results-list"
        role="listbox"
        aria-label="Resident search results"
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
          rows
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
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
      ) : null}
    </div>
  );
}
