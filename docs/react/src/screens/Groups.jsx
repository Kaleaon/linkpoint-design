import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import { GROUPS_DATA } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

export default function Groups() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Groups") || "GROUPS";

  const [groups, setGroups] = useState(GROUPS_DATA);
  const [selectedGroupId, setSelectedGroupId] = useState(GROUPS_DATA[0].id);

  const selectedGroup =
    groups.find((g) => g.id === selectedGroupId) || groups[0];

  const setActiveTag = (groupId) => {
    setGroups((prev) =>
      prev.map((g) => ({
        ...g,
        activeTag: g.id === groupId,
      }))
    );
    const g = groups.find((grp) => grp.id === groupId);
    actions.notify(`Active group title set to: [${g?.title} · ${g?.name}]`);
  };

  const toggleNotices = (groupId) => {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId ? { ...g, noticesEnabled: !g.noticesEnabled } : g
      )
    );
  };

  const openGroupChat = (group) => {
    actions.setTab("Chat", "GROUP");
    actions.setChip(group.name);
    actions.setScreen("Chat");
  };

  const activeGroup = groups.find((g) => g.activeTag);

  return (
    <ScreenContainer>
      {/* Active Group Title Header */}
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
              <Icon name="shield" size={22} />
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
                  color: V.ink2,
                  letterSpacing: ".1em",
                }}
              >
                ACTIVE GROUP TITLE TAG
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
                {activeGroup
                  ? `${activeGroup.title} · ${activeGroup.name}`
                  : "None (No Tag Displayed)"}
              </div>
            </div>
          </div>

          <ActionButton
            primary
            onClick={() => actions.notify("Opened Create Group dialog")}
            aria-label="Create new group"
          >
            <Icon name="plus" size={14} />
            <span>CREATE GROUP (L$ 100)</span>
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* GROUPS SUB-VIEW */}
      {curSub === "GROUPS" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "8px",
          }}
        >
          {groups.map((group) => {
            const isActiveTag = group.activeTag;
            return (
              <SurfacePanel
                key={group.id}
                accent={isActiveTag ? V.pri : undefined}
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
                    <div
                      style={{
                        width: "38px",
                        height: "38px",
                        borderRadius: V.rs,
                        background: V.surf2,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        color: V.pri,
                        border: "1px solid " + V.outv,
                      }}
                    >
                      <Icon name="users" size={20} />
                    </div>
                    <div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-medium, 14px)",
                            lineHeight: "1.2",
                            family: t.dfont,
                          }),
                          color: V.ink,
                        }}
                      >
                        {group.name}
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
                        {group.charter}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          alignItems: "center",
                          marginTop: "4px",
                        }}
                      >
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont,
                            }),
                            padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                            borderRadius: V.rs,
                            background: V.surf2,
                            color: V.pri,
                            border: "1px solid " + V.outv,
                          }}
                        >
                          Role: {group.role} ({group.title})
                        </span>
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.mfont,
                            }),
                            padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                            borderRadius: V.rs,
                            background: V.surf2,
                            color: V.ink2,
                            border: "1px solid " + V.outv,
                          }}
                        >
                          👥 {group.members} members
                        </span>
                        {group.unreadNotices > 0 && (
                          <span
                            style={{
                              ...createTypographyStyle({
                                weight: "700",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont,
                              }),
                              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              background: V.pri,
                              color: ink(V.pri, [V.bg, V.onpri, V.ink]),
                            }}
                          >
                            🔔 {group.unreadNotices} Notices
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Actions row */}
                <div
                  style={{
                    display: "flex",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    borderTop: "1px solid " + V.outv,
                    paddingTop: "8px",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                  }}
                >
                  <ActionButton
                    primary
                    onClick={() => openGroupChat(group)}
                    aria-label={`Open chat for ${group.name}`}
                  >
                    <Icon name="message-square" size={13} />
                    <span>GROUP CHAT</span>
                  </ActionButton>

                  <ActionButton
                    primary={isActiveTag}
                    onClick={() => setActiveTag(group.id)}
                    aria-label="Activate group title tag"
                  >
                    <Icon name="shield" size={13} />
                    <span>
                      {isActiveTag ? "ACTIVE TITLE" : "ACTIVATE TITLE"}
                    </span>
                  </ActionButton>

                  <ActionButton
                    onClick={() => {
                      setSelectedGroupId(group.id);
                      actions.setTab("Groups", "ROLES");
                    }}
                    aria-label={`View roles for ${group.name}`}
                  >
                    <Icon name="award" size={13} />
                    <span>ROLES & ABILITIES</span>
                  </ActionButton>

                  <ActionButton
                    onClick={() => toggleNotices(group.id)}
                    aria-label="Toggle group notices"
                  >
                    <Icon
                      name={group.noticesEnabled ? "bell" : "bell-off"}
                      size={13}
                    />
                    <span>
                      {group.noticesEnabled ? "NOTICES ON" : "NOTICES MUTED"}
                    </span>
                  </ActionButton>
                </div>
              </SurfacePanel>
            );
          })}
        </div>
      )}

      {/* ROLES SUB-VIEW */}
      {curSub === "ROLES" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <ActionButton
              onClick={() => actions.setTab("Groups", "GROUPS")}
              aria-label="Back to groups"
            >
              <Icon name="arrow-left" size={14} />
              <span>BACK TO GROUPS</span>
            </ActionButton>

            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink,
              }}
            >
              {selectedGroup.name} — Roles & Powers
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK.gap ?? "8px",
            }}
          >
            {selectedGroup.roles.map((r, i) => (
              <SurfacePanel
                key={i}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.2",
                        family: t.dfont,
                      }),
                      color: V.ink,
                    }}
                  >
                    {r.name}
                  </div>
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.mfont,
                      }),
                      color: V.pri,
                    }}
                  >
                    {r.count} assigned
                  </span>
                </div>

                <div
                  style={{
                    display: "flex",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    flexWrap: "wrap",
                  }}
                >
                  {r.powers.map((p, pi) => (
                    <span
                      key={pi}
                      style={{
                        ...createTypographyStyle({
                          weight: "500",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.2",
                          family: t.font,
                        }),
                        padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                        borderRadius: V.rs,
                        background: V.surf2,
                        color: V.ink,
                        border: "1px solid " + V.outv,
                      }}
                    >
                      ✓ {p}
                    </span>
                  ))}
                </div>
              </SurfacePanel>
            ))}
          </div>
        </div>
      )}
    </ScreenContainer>
  );
}
