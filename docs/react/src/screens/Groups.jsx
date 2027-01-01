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
import { AccordionSection } from "../components/AccordionSection.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import { isGroupNotificationRuleSectionDefaultExpanded } from "../theme/declutterContracts.js";

const DEFAULT_GROUP_NOTIFICATION_RULE = {
  deliveryMode: "ALL",
  quietHoursEnabled: true,
  quietHoursRange: "22:00 - 08:00",
  allowMentionsDuringQuiet: true,
  mutedSpamKeywords: ["giveaway", "freebie"],
  watchedKeywords: ["deploy"],
};

const DELIVERY_MODES = [
  {
    id: "ALL",
    label: "All messages",
    summary: "Notify for every notice and group chat message.",
  },
  {
    id: "MENTIONS_AND_KEYWORDS",
    label: "Mentions & keywords",
    summary: "Only alert on direct mentions or watched keywords.",
  },
  {
    id: "BATCHED_DIGEST",
    label: "Batched digest",
    summary: "Group messages into periodic digest summaries.",
  },
  {
    id: "MUTED",
    label: "Muted",
    summary: "Silence group alerts until unmuted.",
  },
];

export default function Groups() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Groups") || "GROUPS";

  const [groups, setGroups] = useState(GROUPS_DATA);
  const [selectedGroupId, setSelectedGroupId] = useState(GROUPS_DATA[0].id);
  const [rulesGroupId, setRulesGroupId] = useState(null);
  const [rulesByGroup, setRulesByGroup] = useState(() =>
    Object.fromEntries(
      GROUPS_DATA.map((g) => [g.id, { ...DEFAULT_GROUP_NOTIFICATION_RULE }])
    )
  );
  const [rulesSectionsExpanded, setRulesSectionsExpanded] = useState(() => ({
    quietHours: isGroupNotificationRuleSectionDefaultExpanded("quietHours"),
    mutedSpamKeywords:
      isGroupNotificationRuleSectionDefaultExpanded("mutedSpamKeywords"),
    watchedKeywords:
      isGroupNotificationRuleSectionDefaultExpanded("watchedKeywords"),
  }));

  const selectedGroup =
    groups.find((g) => g.id === selectedGroupId) || groups[0];
  const rulesGroup = groups.find((g) => g.id === rulesGroupId) || null;
  const activeGroupRule = rulesGroup
    ? rulesByGroup[rulesGroup.id] || DEFAULT_GROUP_NOTIFICATION_RULE
    : null;

  const openNotificationRules = (groupId) => {
    setRulesGroupId(groupId);
    setRulesSectionsExpanded({
      quietHours: isGroupNotificationRuleSectionDefaultExpanded("quietHours"),
      mutedSpamKeywords:
        isGroupNotificationRuleSectionDefaultExpanded("mutedSpamKeywords"),
      watchedKeywords:
        isGroupNotificationRuleSectionDefaultExpanded("watchedKeywords"),
    });
  };

  const updateGroupRule = (groupId, patch) => {
    setRulesByGroup((prev) => ({
      ...prev,
      [groupId]: {
        ...(prev[groupId] || DEFAULT_GROUP_NOTIFICATION_RULE),
        ...patch,
      },
    }));
  };

  const toggleRulesSection = (sectionId) => {
    setRulesSectionsExpanded((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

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

                  <ActionButton
                    onClick={() => openNotificationRules(group.id)}
                    aria-label={`Configure notification rules for ${group.name}`}
                    data-testid={`group-rules-btn-${group.id}`}
                  >
                    <Icon name="sliders-horizontal" size={13} />
                    <span>RULES</span>
                  </ActionButton>
                </div>
              </SurfacePanel>
            );
          })}

          {rulesGroup && activeGroupRule && (
            <SurfacePanel
              accent={V.pri}
              data-testid="group-notification-rules-sheet"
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
                    Notification Rules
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
                    }}
                  >
                    {rulesGroup.name}
                  </div>
                </div>
                <ActionButton
                  onClick={() => setRulesGroupId(null)}
                  aria-label="Close notification rules"
                  data-testid="group-rules-close-btn"
                >
                  <Icon name="x" size={13} />
                  <span>CLOSE</span>
                </ActionButton>
              </div>

              {/* Delivery Mode: expanded by default per declutter-contracts.v1.json */}
              <div
                data-testid="group-rules-section-deliveryMode"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    color: V.ink2,
                    letterSpacing: ".08em",
                  }}
                >
                  DELIVERY MODE
                </div>
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  {DELIVERY_MODES.map((mode) => {
                    const selected = activeGroupRule.deliveryMode === mode.id;
                    return (
                      <ActionButton
                        key={mode.id}
                        primary={selected}
                        aria-pressed={selected}
                        data-testid={`group-rules-mode-${mode.id}`}
                        onClick={() =>
                          updateGroupRule(rulesGroup.id, {
                            deliveryMode: mode.id,
                          })
                        }
                      >
                        {selected && <Icon name="check" size={13} />}
                        <span>{mode.label}</span>
                      </ActionButton>
                    );
                  })}
                </div>
              </div>

              {/* Quiet Hours: collapsed by default with schedule summary badge */}
              <AccordionSection
                id="quietHours"
                title="QUIET HOURS"
                icon="clock"
                expanded={Boolean(rulesSectionsExpanded.quietHours)}
                onToggle={() => toggleRulesSection("quietHours")}
                hasActiveOverride={Boolean(activeGroupRule.quietHoursEnabled)}
                activeBadgeText={activeGroupRule.quietHoursRange}
                testIdPrefix="group-rules"
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1.3",
                          family: t.font,
                        }),
                        color: V.ink,
                      }}
                    >
                      Schedule: {activeGroupRule.quietHoursRange}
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
                      }}
                    >
                      Local time ·{" "}
                      {activeGroupRule.allowMentionsDuringQuiet
                        ? "Mentions break through"
                        : "Mentions silenced"}
                    </div>
                  </div>
                  <FormSwitch
                    checked={Boolean(activeGroupRule.quietHoursEnabled)}
                    aria-label="Enable quiet hours"
                    data-testid="group-rules-quiet-hours-switch"
                    onChange={(enabled) =>
                      updateGroupRule(rulesGroup.id, {
                        quietHoursEnabled: enabled,
                      })
                    }
                  />
                </div>
              </AccordionSection>

              {/* Muted Spam Keywords: collapsed by default with keyword count badge */}
              <AccordionSection
                id="mutedSpamKeywords"
                title="MUTED SPAM KEYWORDS"
                icon="volume-x"
                expanded={Boolean(rulesSectionsExpanded.mutedSpamKeywords)}
                onToggle={() => toggleRulesSection("mutedSpamKeywords")}
                count={activeGroupRule.mutedSpamKeywords.length}
                hasActiveOverride={activeGroupRule.mutedSpamKeywords.length > 0}
                activeBadgeText={`${activeGroupRule.mutedSpamKeywords.length} active`}
                testIdPrefix="group-rules"
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  {activeGroupRule.mutedSpamKeywords.map((kw) => (
                    <span
                      key={kw}
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.mfont,
                        }),
                        padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                        borderRadius: V.rs,
                        background: V.surf2,
                        color: V.ink,
                        border: "1px solid " + V.outv,
                      }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </AccordionSection>

              {/* Watched Keywords: collapsed by default with keyword count badge */}
              <AccordionSection
                id="watchedKeywords"
                title="WATCHED KEYWORDS"
                icon="eye"
                expanded={Boolean(rulesSectionsExpanded.watchedKeywords)}
                onToggle={() => toggleRulesSection("watchedKeywords")}
                count={activeGroupRule.watchedKeywords.length}
                hasActiveOverride={activeGroupRule.watchedKeywords.length > 0}
                activeBadgeText={`${activeGroupRule.watchedKeywords.length} active`}
                testIdPrefix="group-rules"
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  {activeGroupRule.watchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.mfont,
                        }),
                        padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                        borderRadius: V.rs,
                        background: V.surf2,
                        color: V.pri,
                        border: "1px solid " + V.outv,
                      }}
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              </AccordionSection>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  borderTop: "1px solid " + V.outv,
                  paddingTop: "8px",
                }}
              >
                <ActionButton
                  primary
                  data-testid="group-rules-save-btn"
                  onClick={() => {
                    actions.notify(
                      `Saved notification rules for ${rulesGroup.name}`
                    );
                    setRulesGroupId(null);
                  }}
                >
                  <Icon name="check" size={13} />
                  <span>SAVE RULES</span>
                </ActionButton>
              </div>
            </SurfacePanel>
          )}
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
