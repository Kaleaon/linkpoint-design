import { useMemo, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { RADAR_AVATARS, RADAR_OBJECTS, COMPASS } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import ElevationBadge from "../components/ElevationBadge.jsx";
import KInteractive from "../components/KInteractive.jsx";
import RadarScope from "../components/RadarScope.jsx";
import AccordionSection from "../components/AccordionSection.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import {
  isRadarFilterStripDefaultExpanded,
  isRadarModerationDefaultExpanded,
  isRadarSecondaryActionsDefaultExpanded,
} from "../theme/declutterContracts.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";

const bandTone = (V, dm) =>
  dm <= 10 ? V.pri : dm <= 20 ? V.ok : dm <= 100 ? V.info : V.ink2;

export const RADAR_AVATAR_FILTERS = [
  { id: "ALL", label: "ALL" },
  { id: "CHAT", label: "CHAT (20m)" },
  { id: "FRIENDS", label: "FRIENDS" },
  { id: "SAME_ALT", label: "SAME ALT" },
];

export const RADAR_AVATAR_SORTS = [
  { id: "DISTANCE", label: "Distance" },
  { id: "NAME", label: "Name" },
  { id: "ALTITUDE", label: "Altitude" },
  { id: "FRIENDS", label: "Friends first" },
];

export const SAME_ALTITUDE_THRESHOLD_M = 5;
export const YOUNG_AVATAR_THRESHOLD_DAYS = 30;

export function formatSeenDuration(seconds) {
  if (typeof seconds !== "number" || seconds < 0) return null;
  if (seconds < 60) return "<1m";
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return minutes === 0 ? `${hours}h` : `${hours}h ${minutes}m`;
}

export function filterAndSortRadarAvatars(
  avatars,
  { query = "", filter = "ALL", sort = "DISTANCE" } = {}
) {
  const trimmed = query.trim().toLowerCase();
  const filtered = avatars.filter((avatar) => {
    if (trimmed) {
      const matchesName = avatar.name.toLowerCase().includes(trimmed);
      const matchesMeta = (avatar.meta || "").toLowerCase().includes(trimmed);
      if (!matchesName && !matchesMeta) return false;
    }
    switch (filter) {
      case "CHAT":
        return avatar.distance <= 20;
      case "FRIENDS":
        return Boolean(avatar.friend);
      case "SAME_ALT":
        return Math.abs(avatar.zDelta || 0) <= SAME_ALTITUDE_THRESHOLD_M;
      case "ALL":
      default:
        return true;
    }
  });

  return filtered.slice().sort((a, b) => {
    switch (sort) {
      case "NAME":
        return (
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" }) ||
          a.distance - b.distance
        );
      case "ALTITUDE":
        return (
          Math.abs(a.zDelta || 0) - Math.abs(b.zDelta || 0) ||
          a.distance - b.distance
        );
      case "FRIENDS": {
        const friendDiff = (b.friend ? 1 : 0) - (a.friend ? 1 : 0);
        return friendDiff !== 0 ? friendDiff : a.distance - b.distance;
      }
      case "DISTANCE":
      default:
        return (
          a.distance - b.distance ||
          a.name.localeCompare(b.name, undefined, { sensitivity: "base" })
        );
    }
  });
}

// Ported from the `isRadar` <sc-if> block: mode switch, scope (rings + blips),
// and the sorted list with tap-to-open actions / long-press moderator menu.
export default function Radar() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, bleed, pad = "var(--ktheme-pad, 12px)", LK = {} } = useTheme();
  const [overflowTarget, setOverflowTarget] = useState(null);
  const [filtersExpanded, setFiltersExpanded] = useState(() =>
    isRadarFilterStripDefaultExpanded()
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [avatarFilter, setAvatarFilter] = useState("ALL");
  const [avatarSort, setAvatarSort] = useState("DISTANCE");
  const [freezeOrder, setFreezeOrder] = useState(false);
  const [secondaryExpanded, setSecondaryExpanded] = useState(() =>
    isRadarSecondaryActionsDefaultExpanded()
  );
  const [moderationExpanded, setModerationExpanded] = useState(() =>
    isRadarModerationDefaultExpanded()
  );

  const objMode = state.rMode === "OBJ";
  const allItems = objMode ? RADAR_OBJECTS : RADAR_AVATARS;
  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    (avatarFilter !== "ALL" ? 1 : 0) +
    (avatarSort !== "DISTANCE" ? 1 : 0) +
    (freezeOrder ? 1 : 0);

  const rSrc = useMemo(() => {
    if (objMode) {
      return RADAR_OBJECTS.slice().sort((a, b) => a.distance - b.distance);
    }
    return filterAndSortRadarAvatars(RADAR_AVATARS, {
      query: searchQuery,
      filter: avatarFilter,
      sort: avatarSort,
    });
  }, [objMode, searchQuery, avatarFilter, avatarSort]);

  const openOverflow = (target) => {
    setSecondaryExpanded(isRadarSecondaryActionsDefaultExpanded());
    setModerationExpanded(isRadarModerationDefaultExpanded());
    setOverflowTarget(target);
  };

  const closeOverflow = () => {
    setOverflowTarget(null);
    setSecondaryExpanded(isRadarSecondaryActionsDefaultExpanded());
    setModerationExpanded(isRadarModerationDefaultExpanded());
  };

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: bleed
            ? `calc(${pad} * 0.5) ${pad} calc(${pad} * 0.65)`
            : `calc(${pad} * 0.25) calc(${pad} * 1.35) calc(${pad} * 0.65)`,
        }}
      >
        <span
          style={{
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".14em",
            color: V.pri,
          }}
        >
          {objMode
            ? "[TAC-02-8921] NEARBY OBJECT RADAR"
            : "[TAC-01-4472] SENSOR RANGE · CENSUS"}
        </span>
        <span
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.font,
            }),
            color: V.ink2,
            letterSpacing: ".06em",
          }}
        >
          {rSrc.length +
            (objMode
              ? " objects"
              : rSrc.length === allItems.length
                ? " avatars"
                : ` of ${allItems.length} avatars`) +
            " · " +
            rSrc.filter((x) => x.distance <= 20).length +
            " in chat range"}
        </span>
      </div>

      <RadarScope />

      {!objMode && (
        <div
          style={{
            flex: "none",
            padding: bleed ? `0 ${pad}` : `0 calc(${pad} * 1.35)`,
          }}
        >
          <AccordionSection
            id="filters"
            testIdPrefix="radar"
            title="FILTERS & UTILITIES"
            icon="sliders"
            expanded={filtersExpanded}
            onToggle={() => setFiltersExpanded((prev) => !prev)}
            count={activeFilterCount > 0 ? activeFilterCount : undefined}
            hasActiveOverride={activeFilterCount > 0}
            activeBadgeText={`${activeFilterCount} ACTIVE`}
          >
            <div
              data-testid="radar-filter-controls"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <SurfacePanel
                pad={`calc(${pad} * 0.45) ${pad}`}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "44px",
                }}
              >
                <Icon name="search" size={14} style={{ color: V.ink2 }} />
                <SearchCombobox
                  clearable={false}
                  resultCount={rSrc.length}
                  itemLabel="avatars"
                  placeholder="Filter nearby avatars..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  style={{
                    flex: 1,
                    background: "transparent",
                    border: "none",
                    color: V.ink,
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                  }}
                  ariaLabel="Filter nearby avatars"
                />
                {searchQuery && (
                  <ActionButton
                    compact
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear radar search"
                    style={{ minHeight: "44px" }}
                  >
                    <Icon name="x" size={12} />
                  </ActionButton>
                )}
              </SurfacePanel>

              <div
                role="group"
                aria-label="Radar avatar filters"
                data-testid="radar-filter-chip-strip"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {RADAR_AVATAR_FILTERS.map((f) => {
                  const active = avatarFilter === f.id;
                  return (
                    <ActionButton
                      key={f.id}
                      compact
                      primary={active}
                      data-testid={`radar-filter-${f.id.toLowerCase()}`}
                      aria-pressed={active}
                      onClick={() => setAvatarFilter(f.id)}
                      style={{ minHeight: "44px" }}
                    >
                      {f.label}
                    </ActionButton>
                  );
                })}
                <ActionButton
                  compact
                  primary={freezeOrder}
                  data-testid="radar-freeze-order"
                  aria-pressed={freezeOrder}
                  onClick={() => setFreezeOrder((prev) => !prev)}
                  label="Freeze radar order"
                  style={{ minHeight: "44px" }}
                >
                  {freezeOrder ? "ORDER FROZEN" : "FREEZE ORDER"}
                </ActionButton>
              </div>

              <div
                role="group"
                aria-label="Sort nearby avatars"
                data-testid="radar-sort-controls"
                style={{
                  display: "flex",
                  alignItems: "center",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".12em",
                    color: V.ink2,
                  }}
                >
                  SORT
                </span>
                {RADAR_AVATAR_SORTS.map((opt) => {
                  const active = avatarSort === opt.id;
                  return (
                    <ActionButton
                      key={opt.id}
                      compact
                      primary={active}
                      data-testid={`radar-sort-${opt.id.toLowerCase()}`}
                      aria-pressed={active}
                      onClick={() => setAvatarSort(opt.id)}
                      style={{ minHeight: "44px" }}
                    >
                      {opt.label}
                    </ActionButton>
                  );
                })}
              </div>
            </div>
          </AccordionSection>
        </div>
      )}

      <ScreenContainer
        id="radar-avatar-results"
        style={{
          background: bleed ? V.bg : "transparent",
          padding: bleed ? "0" : undefined,
        }}
      >
        {rSrc.length === 0 ? (
          <SurfacePanel
            style={{
              textAlign: "center",
              color: V.ink2,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            No nearby avatars match the current filter.
          </SurfacePanel>
        ) : null}
        {rSrc.map((r) => {
          const name = r.name,
            dm = r.distance,
            brg = r.bearing,
            zDelta = r.zDelta,
            meta = r.meta,
            icon = r.icon;
          const seenLabel = !objMode ? formatSeenDuration(r.seenSeconds) : null;
          const isYoung =
            !objMode &&
            typeof r.ageDays === "number" &&
            r.ageDays <= YOUNG_AVATAR_THRESHOLD_DAYS;
          const tone = bandTone(V, dm),
            open = state.rOpen === name,
            menu = state.rMenu === name,
            isOverflowOpen = Boolean(menu || overflowTarget?.name === name);
          const acts = objMode
            ? ["INSPECT", "TOUCH", "TRACK", "FOCUS"]
            : ["PROFILE", "IM", "TRACK", "TELEPORT TO", "OFFER TELEPORT"];
          const secondaryActs = objMode
            ? ["DERENDER"]
            : [
                "REQUEST TELEPORT",
                "FOLLOW",
                "LOOK AT",
                "WALK TO",
                "ADD FRIEND",
                "PAY L$",
                "MARK COLOR",
              ];
          const mods = objMode
            ? ["RETURN", "MUTE OWNER", "BLOCK", "REPORT"]
            : ["MUTE", "DERENDER", "FREEZE", "EJECT", "BAN", "REPORT"];
          const handleAction = (label) => {
            if (objMode) {
              switch (label) {
                case "INSPECT":
                  actions.notify("Inspecting object: " + name);
                  break;
                case "TOUCH":
                  actions.notify("Touched " + name);
                  break;
                case "DERENDER":
                  actions.notify("Derendered object: " + name);
                  break;
                case "TRACK":
                  actions.notify("Tracking object: " + name);
                  break;
                case "FOCUS":
                  actions.notify("Focused camera on: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            } else {
              switch (label) {
                case "PROFILE":
                  actions.setChip(name);
                  actions.setScreen("Profile");
                  break;
                case "IM":
                  actions.startIm(name);
                  break;
                case "TRACK":
                  actions.notify("Tracking avatar: " + name);
                  break;
                case "TELEPORT TO":
                  actions.teleportToAvatar(name);
                  break;
                case "REQUEST TELEPORT":
                  actions.notify("Teleport request sent to " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            }
          };

          const handleModeration = (label) => {
            if (objMode) {
              switch (label) {
                case "RETURN":
                  actions.notify("Returned object: " + name);
                  break;
                case "MUTE OWNER":
                  actions.notify("Muted owner of " + name);
                  break;
                case "BLOCK":
                  actions.notify("Blocked object: " + name);
                  break;
                case "REPORT":
                  actions.notify("Reported object: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            } else {
              switch (label) {
                case "MUTE":
                  actions.notify("Muted avatar: " + name);
                  break;
                case "DERENDER":
                  actions.notify("Derendered avatar: " + name);
                  break;
                case "FREEZE":
                  actions.notify("Froze avatar: " + name);
                  break;
                case "EJECT":
                  actions.notify("Ejected avatar: " + name);
                  break;
                case "BAN":
                  actions.notify("Banned avatar: " + name);
                  break;
                case "REPORT":
                  actions.notify("Reported avatar: " + name);
                  break;
                default:
                  actions.notify(label + " — " + name);
                  break;
              }
            }
          };

          return (
            <SurfacePanel
              key={r.id || name}
              pad={0}
              accent={open || menu ? tone : undefined}
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                padding: open || menu ? "0 0 8px" : "0",
              }}
            >
              <KInteractive
                onClick={() => actions.radarTap(name)}
                onMouseDown={() => actions.radarHold(name)}
                onMouseUp={actions.radarRelease}
                onMouseLeave={actions.radarRelease}
                label={name}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  padding: pad,
                  cursor: "pointer",
                }}
              >
                <Icon name={icon} size={22} style={{ color: V.pri }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.2",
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
                      marginTop: "3px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {COMPASS[Math.round(brg / 22.5) % 16] + " · " + meta}
                  </div>
                  {!objMode &&
                    (r.isTyping ||
                      r.isSitting ||
                      typeof r.ageDays === "number" ||
                      seenLabel) && (
                      <div
                        data-testid={`radar-status-badges-${r.id}`}
                        style={{
                          display: "flex",
                          flexWrap: "wrap",
                          gap: `calc(${
                            LK?.gap || "var(--ktheme-gap, 8px)"
                          } * 0.5)`,
                          marginTop: "4px",
                        }}
                      >
                        {r.isTyping && (
                          <span
                            style={{
                              padding: `calc(${pad} * 0.2) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              border: "1px solid " + V.pri,
                              color: V.pri,
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                            }}
                          >
                            TYPING
                          </span>
                        )}
                        {r.isSitting && (
                          <span
                            style={{
                              padding: `calc(${pad} * 0.2) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              border: "1px solid " + (V.info || V.outv),
                              color: V.info || V.ink2,
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                            }}
                          >
                            SITTING
                          </span>
                        )}
                        {typeof r.ageDays === "number" && (
                          <span
                            style={{
                              padding: `calc(${pad} * 0.2) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              border:
                                "1px solid " +
                                (isYoung ? V.warn || V.err : V.outv),
                              color: isYoung ? V.warn || V.err : V.ink2,
                              ...createTypographyStyle({
                                weight: isYoung ? "700" : "500",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                            }}
                          >
                            {r.ageDays}d
                          </span>
                        )}
                        {seenLabel && (
                          <span
                            style={{
                              padding: `calc(${pad} * 0.2) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              border: "1px solid " + V.outv,
                              color: V.ink2,
                              ...createTypographyStyle({
                                weight: "500",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                            }}
                          >
                            Seen {seenLabel}
                          </span>
                        )}
                      </div>
                    )}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    flex: "none",
                  }}
                >
                  <ElevationBadge zDelta={zDelta} />
                  <div
                    style={{
                      padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                      border: "1px solid " + tone,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: tone,
                    }}
                  >
                    {dm}m
                  </div>
                </div>
              </KInteractive>
              {open ? (
                <div
                  data-testid={
                    objMode
                      ? "radar-object-action-bar"
                      : "radar-avatar-action-bar"
                  }
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    padding: "0 " + pad,
                  }}
                >
                  {acts.map((label, i) => (
                    <ActionButton
                      key={i}
                      onClick={() => handleAction(label)}
                      label={label}
                    >
                      {label}
                    </ActionButton>
                  ))}
                  <ActionButton
                    data-testid="radar-action-more"
                    aria-expanded={isOverflowOpen}
                    onClick={() => {
                      if (isOverflowOpen) {
                        closeOverflow();
                      } else {
                        openOverflow({
                          name,
                          objMode,
                          secondaryActs,
                          mods,
                          handleAction,
                          handleModeration,
                        });
                      }
                    }}
                    label={`More actions for ${name}`}
                  >
                    MORE
                  </ActionButton>
                </div>
              ) : null}
              <AccessibleDialogPortal
                isOpen={isOverflowOpen}
                isModal={false}
                inline={true}
                closeOnEscape={true}
                onClose={closeOverflow}
                role="dialog"
                ariaLabel={`More actions for ${name}`}
                contentTestId="radar-overflow-sheet"
                contentStyle={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  margin: "0 " + pad,
                  padding: pad,
                  borderRadius: V.rs,
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".16em",
                      color: V.pri,
                    }}
                  >
                    {objMode ? "MORE OBJECT ACTIONS" : "MORE ACTIONS"} — {name}
                  </span>
                  <ActionButton
                    compact
                    onClick={closeOverflow}
                    label="Close more actions sheet"
                  >
                    <Icon name="x" size={13} />
                  </ActionButton>
                </div>
                <AccordionSection
                  id="secondary"
                  testIdPrefix="radar-overflow"
                  title={objMode ? "OBJECT ACTIONS" : "SECONDARY ACTIONS"}
                  count={secondaryActs.length}
                  expanded={secondaryExpanded}
                  onToggle={() => setSecondaryExpanded((prev) => !prev)}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    {secondaryActs.map((label, i) => (
                      <ActionButton
                        key={i}
                        onClick={() => {
                          handleAction(label);
                          closeOverflow();
                        }}
                        label={label}
                        style={{ minHeight: "44px" }}
                      >
                        {label}
                      </ActionButton>
                    ))}
                  </div>
                </AccordionSection>
                <AccordionSection
                  id="moderation"
                  testIdPrefix="radar-overflow"
                  title={objMode ? "OBJECT MODERATION" : "MODERATION"}
                  danger
                  count={mods.length}
                  expanded={moderationExpanded}
                  onToggle={() => setModerationExpanded((prev) => !prev)}
                >
                  <div
                    style={{
                      display: "flex",
                      flexWrap: "wrap",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    {mods.map((label, i) => (
                      <ActionButton
                        key={i}
                        danger
                        onClick={() => {
                          handleModeration(label);
                          closeOverflow();
                        }}
                        label={label}
                        style={{ minHeight: "44px" }}
                      >
                        {label}
                      </ActionButton>
                    ))}
                  </div>
                </AccordionSection>
              </AccessibleDialogPortal>
            </SurfacePanel>
          );
        })}
      </ScreenContainer>
    </>
  );
}
