import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import AccordionSection from "../components/AccordionSection.jsx";
import { isFriendCardDisclosureDefaultExpanded } from "../theme/declutterContracts.js";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Radar from "./Radar.jsx";

const INITIAL_FRIENDS = [
  {
    id: "fr-1",
    name: "Nyx Vaher",
    uuid: "4f2a9c11-1920-41ab-8812-701928374611",
    online: true,
    location: "Da Boom <128, 128, 26>",
    status: "Building roof trusses · typing...",
    rights: { seeOnline: true, seeOnMap: true, modifyObjects: true },
  },
  {
    id: "fr-2",
    name: "Kit Sandalwood",
    uuid: "8b71ee02-4412-491a-9901-281920384756",
    online: true,
    location: "Bay City — Hollywood <112, 44, 51>",
    status: "Voice active · inspecting UV alignment",
    rights: { seeOnline: true, seeOnMap: true, modifyObjects: false },
  },
  {
    id: "fr-3",
    name: "Marlowe Quill",
    uuid: "22c4a5de-8819-4029-ba12-119283746501",
    online: true,
    location: "Da Boom <112, 110, 34>",
    status: "Working on security script v2",
    rights: { seeOnline: true, seeOnMap: false, modifyObjects: false },
  },
  {
    id: "fr-4",
    name: "Sable Ashgrove",
    uuid: "661928da-0012-48ac-ba99-882190384729",
    online: false,
    location: "Offline",
    status: "Seen 2 days ago in Sansara",
    rights: { seeOnline: true, seeOnMap: true, modifyObjects: false },
  },
  {
    id: "fr-5",
    name: "Tamsin Reed",
    uuid: "77210398-1192-4412-8801-441293847561",
    online: false,
    location: "Offline",
    status: "Seen 5 days ago in Ahern",
    rights: { seeOnline: true, seeOnMap: false, modifyObjects: false },
  },
  {
    id: "fr-6",
    name: "Oren Fairweather",
    uuid: "99120384-5512-4019-9912-881920384712",
    online: false,
    location: "Offline",
    status: "Seen 1 week ago in Kitely Hub",
    rights: { seeOnline: false, seeOnMap: false, modifyObjects: false },
  },
];

export default function Friends() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Friends") || "ALL";

  const [friends, setFriends] = useState(INITIAL_FRIENDS);
  const [query, setQuery] = useState("");
  const [friendReqDismissed, setFriendReqDismissed] = useState(false);
  const [expandedCards, setExpandedCards] = useState({});

  const toggleRight = (friendId, rightKey) => {
    setFriends((prev) =>
      prev.map((f) => {
        if (f.id === friendId) {
          const updated = { ...f.rights, [rightKey]: !f.rights[rightKey] };
          actions.notify(`Updated permissions for ${f.name}`);
          return { ...f, rights: updated };
        }
        return f;
      })
    );
  };

  const offerTeleport = (friend) => {
    actions.notify(`Teleport offer sent to ${friend.name}`);
  };

  const requestTeleport = (friend) => {
    actions.notify(`Teleport request sent to ${friend.name}`);
  };

  const startIM = (friend) => {
    actions.setTab("Chat", "IM");
    actions.setChip(friend.name);
    actions.setScreen("Chat");
  };

  const onlineFriends = friends.filter((f) => f.online);
  const displayFriends = friends
    .filter((f) =>
      curSub === "ALL"
        ? true
        : curSub === "ONLINE"
          ? f.online
          : curSub === "OFFLINE"
            ? !f.online
            : true
    )
    .filter(
      (f) => !query.trim() || f.name.toLowerCase().includes(query.toLowerCase())
    );

  if (curSub === "NEARBY") {
    return <Radar />;
  }

  return (
    <ScreenContainer>
      {/* Header Banner */}
      <SurfacePanel
        accent={V.pri}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: V.rs,
                background: V.surf2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.pri,
                border: "1px solid " + V.outv,
                flexShrink: 0,
              }}
            >
              <Icon name="users" size={22} />
            </div>
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [COM-03-9120] RESIDENT CONTACT DIRECTORY
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-base, 15px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                Friends List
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
                {onlineFriends.length} online · {friends.length} total contacts
              </div>
            </div>
          </div>

          <ActionButton
            primary
            onClick={() => {
              actions.setScreen("Search");
              actions.setTab("Search", "FRIENDS");
            }}
            aria-label="Find and add residents"
          >
            <Icon name="user-plus" size={14} />
            <span>ADD FRIEND...</span>
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* Pending Friend Request Banner */}
      {!friendReqDismissed && (
        <SurfacePanel
          accent={V.pri}
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              justifyContent: "space-between",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon
                name="user-plus"
                size={20}
                style={{ color: V.pri, marginTop: "2px" }}
              />
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    color: V.ink,
                  }}
                >
                  Friend Request: Kit Sandalwood
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink2,
                    marginTop: "2px",
                  }}
                >
                  “met you at the Bay City build jam” · offers mutual friendship
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <ActionButton
                primary
                onClick={() => {
                  setFriendReqDismissed(true);
                  actions.notify("Accepted friend request from Kit Sandalwood");
                }}
                aria-label="Accept friend request"
              >
                <span>ACCEPT</span>
              </ActionButton>

              <ActionButton
                onClick={() => {
                  setFriendReqDismissed(true);
                  actions.notify("Declined friend request");
                }}
                aria-label="Decline friend request"
              >
                <span>DECLINE</span>
              </ActionButton>
            </div>
          </div>
        </SurfacePanel>
      )}

      {/* Filter / Search Bar */}
      <SurfacePanel
        pad="6px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          minHeight: "44px",
        }}
      >
        <Icon name="search" size={16} style={{ color: V.ink2 }} />
        <SearchCombobox
          resultCount={displayFriends.length}
          itemLabel="friends"
          placeholder="Filter friends by name..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
          clearLabel="Clear filter"
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            color: V.ink,
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.4",
              family: t.font,
            }),
          }}
          ariaLabel="Search friends"
          landmarkLabel="Filter friends"
        />
      </SurfacePanel>

      {/* Friends List */}
      <div
        id="friends-results-list"
        role="region"
        aria-label="Friends list"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK.gap ?? "8px",
        }}
      >
        {displayFriends.length === 0 ? (
          <div
            style={{
              padding: `calc(${pad} * 2)`,
              textAlign: "center",
              color: V.ink2,
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1.4",
                family: t.font,
              }),
            }}
          >
            No friends found matching your criteria.
          </div>
        ) : (
          <ul
            aria-label="Friends"
            style={{
              listStyle: "none",
              margin: 0,
              padding: 0,
              display: "flex",
              flexDirection: "column",
              gap: LK.gap ?? "8px",
            }}
          >
            {displayFriends.map((f) => {
              const cardExpanded = Object.prototype.hasOwnProperty.call(
                expandedCards,
                f.id
              )
                ? Boolean(expandedCards[f.id])
                : isFriendCardDisclosureDefaultExpanded();
              const grantedRightsCount =
                (f.rights.seeOnline ? 1 : 0) +
                (f.rights.seeOnMap ? 1 : 0) +
                (f.rights.modifyObjects ? 1 : 0);
              return (
                <SurfacePanel
                  as="li"
                  key={f.id}
                  accent={f.online ? V.ok : undefined}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      justifyContent: "space-between",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        minWidth: 0,
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          width: "36px",
                          height: "36px",
                          borderRadius: V.rs,
                          background: V.surf2,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          color: f.online ? V.ok || "#22c55e" : V.ink2,
                          border: "1px solid " + V.outv,
                          position: "relative",
                        }}
                      >
                        <Icon name="user" size={18} />
                        {f.online && (
                          <span
                            style={{
                              position: "absolute",
                              bottom: "2px",
                              right: "2px",
                              width: "8px",
                              height: "8px",
                              borderRadius: "50%",
                              background: V.ok || "#22c55e",
                            }}
                          />
                        )}
                      </div>

                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            ...createTypographyStyle({
                              weight: "700",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.dfont,
                            }),
                            letterSpacing: ".14em",
                            color: V.sec2 || V.pri,
                          }}
                        >
                          [FRN-{f.id.replace("fr-", "").padStart(3, "0")}]
                        </div>
                        <div
                          style={{
                            ...createTypographyStyle({
                              weight: "700",
                              size: "var(--ktheme-font-size-medium, 14px)",
                              lineHeight: "1.2",
                              family: t.dfont,
                            }),
                            color: V.ink,
                            marginTop: "1px",
                          }}
                        >
                          {f.name}
                        </div>
                        <div
                          style={{
                            ...createTypographyStyle({
                              weight: "400",
                              size: "var(--ktheme-font-size-small, 12px)",
                              lineHeight: "1.3",
                              family: t.font,
                            }),
                            color: V.ink2,
                            marginTop: "2px",
                          }}
                        >
                          {f.status}
                        </div>
                        {f.online && (
                          <div
                            style={{
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont,
                              }),
                              color: V.pri,
                              marginTop: "3px",
                            }}
                          >
                            📍 {f.location}
                          </div>
                        )}
                      </div>
                    </div>

                    <ActionButton
                      primary={f.online}
                      data-testid={`friend-card-im-${f.id}`}
                      onClick={() => startIM(f)}
                      aria-label={`Instant Message ${f.name}`}
                      style={{ minHeight: "44px", flexShrink: 0 }}
                    >
                      <Icon name="message-square" size={13} />
                      <span>IM</span>
                    </ActionButton>
                  </div>

                  <AccordionSection
                    id={f.id}
                    testIdPrefix="friend-card"
                    title="PERMISSIONS & ACTIONS"
                    expanded={cardExpanded}
                    onToggle={() =>
                      setExpandedCards((prev) => ({
                        ...prev,
                        [f.id]: !cardExpanded,
                      }))
                    }
                    count={
                      grantedRightsCount > 0 ? grantedRightsCount : undefined
                    }
                    hasActiveOverride={grantedRightsCount > 0}
                    activeBadgeText={`${grantedRightsCount}/3 RIGHTS`}
                  >
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      {/* Second Life Permissions Matrix Badges */}
                      <div
                        data-testid={`friend-card-permissions-${f.id}`}
                        style={{
                          display: "flex",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          alignItems: "center",
                          flexWrap: "wrap",
                        }}
                      >
                        <ActionButton
                          compact
                          onClick={() => toggleRight(f.id, "seeOnline")}
                          title={
                            f.rights.seeOnline
                              ? "Can see when you are online"
                              : "Cannot see when you are online"
                          }
                          style={{
                            minHeight: "44px",
                            padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                            borderRadius: V.rs,
                            background: f.rights.seeOnline
                              ? V.surf2
                              : "transparent",
                            border:
                              "1px solid " +
                              (f.rights.seeOnline ? V.pri : V.outv),
                            color: f.rights.seeOnline ? V.pri : V.ink2,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont,
                            }),
                          }}
                          aria-label="Toggle see online right"
                        >
                          <Icon name="eye" size={12} />
                          <span>ONLINE</span>
                        </ActionButton>

                        <ActionButton
                          compact
                          onClick={() => toggleRight(f.id, "seeOnMap")}
                          title={
                            f.rights.seeOnMap
                              ? "Can find you on the map"
                              : "Cannot find you on the map"
                          }
                          style={{
                            minHeight: "44px",
                            padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                            borderRadius: V.rs,
                            background: f.rights.seeOnMap
                              ? V.surf2
                              : "transparent",
                            border:
                              "1px solid " +
                              (f.rights.seeOnMap ? V.pri : V.outv),
                            color: f.rights.seeOnMap ? V.pri : V.ink2,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont,
                            }),
                          }}
                          aria-label="Toggle see on map right"
                        >
                          <Icon name="map-pin" size={12} />
                          <span>MAP</span>
                        </ActionButton>

                        <ActionButton
                          compact
                          onClick={() => toggleRight(f.id, "modifyObjects")}
                          title={
                            f.rights.modifyObjects
                              ? "Can modify your objects"
                              : "Cannot modify your objects"
                          }
                          style={{
                            minHeight: "44px",
                            padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                            borderRadius: V.rs,
                            background: f.rights.modifyObjects
                              ? V.surf2
                              : "transparent",
                            border:
                              "1px solid " +
                              (f.rights.modifyObjects
                                ? V.ok || "#22c55e"
                                : V.outv),
                            color: f.rights.modifyObjects
                              ? V.ok || "#22c55e"
                              : V.ink2,
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont,
                            }),
                          }}
                          aria-label="Toggle edit objects right"
                        >
                          <Icon name="edit" size={12} />
                          <span>EDIT</span>
                        </ActionButton>
                      </div>

                      {/* Secondary Actions Row */}
                      <div
                        data-testid={`friend-card-actions-${f.id}`}
                        style={{
                          display: "flex",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          borderTop: "1px solid " + V.outv,
                          paddingTop: "8px",
                          flexWrap: "wrap",
                          justifyContent: "flex-end",
                        }}
                      >
                        {f.online && (
                          <ActionButton
                            onClick={() => offerTeleport(f)}
                            aria-label={`Offer teleport to ${f.name}`}
                            style={{ minHeight: "44px" }}
                          >
                            <Icon name="send" size={13} />
                            <span>OFFER TELEPORT</span>
                          </ActionButton>
                        )}

                        {f.online && (
                          <ActionButton
                            onClick={() => requestTeleport(f)}
                            aria-label={`Request teleport from ${f.name}`}
                            style={{ minHeight: "44px" }}
                          >
                            <Icon name="map-pin" size={13} />
                            <span>REQUEST TELEPORT</span>
                          </ActionButton>
                        )}

                        <ActionButton
                          onClick={() => {
                            actions.setChip(f.name);
                            actions.setScreen("Profile");
                          }}
                          aria-label={`View profile for ${f.name}`}
                          style={{ minHeight: "44px" }}
                        >
                          <Icon name="user" size={13} />
                          <span>PROFILE</span>
                        </ActionButton>

                        <ActionButton
                          onClick={() => {
                            const currentBalance =
                              typeof state.lindenBalance === "number"
                                ? state.lindenBalance
                                : 4250;
                            const payFriend = (amount) => {
                              if (currentBalance >= amount) {
                                actions.setLindenBalance((b) =>
                                  Math.max(0, b - amount)
                                );
                                actions.notify(
                                  `Paid L$ ${amount} to ${f.name}`
                                );
                              } else {
                                actions.notify("Insufficient L$ balance");
                              }
                            };
                            actions.setDialog({
                              icon: "banknote",
                              kind: "PAY RESIDENT",
                              title: `Pay ${f.name}`,
                              body: "Send Linden Dollars directly to this resident:",
                              meta: `Current Balance: L$ ${currentBalance.toLocaleString(
                                "en-US"
                              )}`,
                              buttons: [
                                {
                                  label: "PAY L$ 50",
                                  pick: () => payFriend(50),
                                },
                                {
                                  label: "PAY L$ 100",
                                  primary: true,
                                  pick: () => payFriend(100),
                                },
                                { label: "CANCEL", dim: true },
                              ],
                            });
                          }}
                          aria-label={`Pay ${f.name}`}
                          style={{ minHeight: "44px" }}
                        >
                          <Icon name="banknote" size={13} />
                          <span>PAY L$...</span>
                        </ActionButton>
                      </div>
                    </div>
                  </AccordionSection>
                </SurfacePanel>
              );
            })}
          </ul>
        )}
      </div>
    </ScreenContainer>
  );
}
