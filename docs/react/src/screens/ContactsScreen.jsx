import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "../components/TabGroup.jsx";

const CONTACT_SUB_VIEWS = [
  { id: "FRIENDS", label: "FRIENDS · 01" },
  { id: "GROUPS", label: "GROUPS · 02" },
  { id: "BLOCKED", label: "BLOCKED · 03" },
];

const CONTACT_SETS = ["All Sets", "Builders", "Roleplay", "Favorites"];

const INITIAL_GRID_FRIENDS = [
  {
    id: "fr-1",
    name: "Nyx Vaher",
    status: "Online",
    region: "Da Boom",
    set: "Builders",
    note: "Mesh lighting collaborator",
  },
  {
    id: "fr-2",
    name: "Kaelen Vance",
    status: "Online",
    region: "Ahern",
    set: "Roleplay",
    note: "RP sim co-lead",
  },
  {
    id: "fr-3",
    name: "Sera Lin",
    status: "Offline",
    region: "Last seen 2h ago",
    set: "Favorites",
    note: "Weekend concert organizer",
  },
];

const INITIAL_LOCAL_CONTACTS = [
  {
    id: "loc-1",
    name: "Milo Kestrel (On-Device)",
    slurl: "secondlife://Morris/128/128/35",
    set: "Builders",
    note: "PBR shader vendor contact",
  },
  {
    id: "loc-2",
    name: "Vespera Thorne (On-Device)",
    slurl: "secondlife://Caledon/92/144/24",
    set: "Roleplay",
    note: "Estate manager backup",
  },
];

const INITIAL_GROUPS = [
  {
    id: "grp-1",
    name: "Linkpoint Builders Guild",
    members: 142,
    role: "Officer",
    active: true,
  },
  {
    id: "grp-2",
    name: "OpenSim Explorers",
    members: 89,
    role: "Member",
    active: false,
  },
];

const INITIAL_BLOCKED = [
  {
    id: "blk-1",
    name: "Griefing Spambot 9000",
    reason: "Chat & particle spam",
    date: "Sep 14, 2026",
  },
];

export default function ContactsScreen() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [subTab, setSubTab] = useState("FRIENDS");
  const [selectedSet, setSelectedSet] = useState("All Sets");
  const [query, setQuery] = useState("");
  const [localContacts, setLocalContacts] = useState(INITIAL_LOCAL_CONTACTS);
  const [blocked, setBlocked] = useState(INITIAL_BLOCKED);

  const activeIndex = Math.max(
    0,
    CONTACT_SUB_VIEWS.findIndex((tab) => tab.id === subTab)
  );

  const q = query.trim().toLowerCase();
  const matchesQuery = (text) => !q || text.toLowerCase().includes(q);
  const matchesSet = (set) => selectedSet === "All Sets" || set === selectedSet;

  const filteredFriends = INITIAL_GRID_FRIENDS.filter(
    (f) => matchesSet(f.set) && matchesQuery(`${f.name} ${f.region} ${f.note}`)
  );
  const filteredLocal = localContacts.filter(
    (c) => matchesSet(c.set) && matchesQuery(`${c.name} ${c.note} ${c.slurl}`)
  );
  const filteredGroups = INITIAL_GROUPS.filter((g) =>
    matchesQuery(`${g.name} ${g.role}`)
  );
  const filteredBlocked = blocked.filter((b) =>
    matchesQuery(`${b.name} ${b.reason}`)
  );

  const openAddContactModal = () => {
    actions.setDialog({
      icon: "user-plus",
      kind: "CANONICAL MODAL EDITOR",
      title: "Add On-Device Contact",
      body: "Canonical ContactsScreen contract uses a modal sheet editor (converging Android inline form and Apple modal sheet) for creating or editing local contact notes and SLurls.",
      meta: `Active Contact Set: ${selectedSet}`,
      buttons: [
        {
          label: "SAVE SAMPLE CONTACT",
          primary: true,
          pick: () => {
            const nextId = `loc-${Date.now()}`;
            setLocalContacts((prev) => [
              {
                id: nextId,
                name: "Ari Solis (On-Device)",
                slurl: "secondlife://Da%20Boom/110/115/28",
                set: selectedSet === "All Sets" ? "Favorites" : selectedSet,
                note: "Added via modal sheet",
              },
              ...prev,
            ]);
            actions.notify("Saved on-device contact: Ari Solis");
          },
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  return (
    <ScreenContainer>
      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const tab = CONTACT_SUB_VIEWS[idx];
          if (tab) setSubTab(tab.id);
        }}
      >
        {/* Header Summary */}
        <SurfacePanel
          accent={V.pri}
          style={{ display: "flex", flexDirection: "column", gap }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              flexWrap: "wrap",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap }}>
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: V.rs,
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: V.pri,
                }}
              >
                <Icon name="users" size={18} />
              </div>
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-base, 15px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    color: V.ink,
                  }}
                >
                  Unified Contacts Directory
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
                  {INITIAL_GRID_FRIENDS.length} Grid Friends ·{" "}
                  {localContacts.length} On-Device · {INITIAL_GROUPS.length}{" "}
                  Groups
                </div>
              </div>
            </div>

            <ActionButton
              primary
              onClick={openAddContactModal}
              aria-label="Add on-device contact"
            >
              <Icon name="user-plus" size={14} />
              <span>ADD CONTACT</span>
            </ActionButton>
          </div>

          {/* Canonical Segmented Sub-Views */}
          <TabList
            aria-label="Contacts sub-views"
            style={{ display: "flex", gap, flexWrap: "wrap" }}
          >
            {CONTACT_SUB_VIEWS.map((tab, idx) => {
              const active = subTab === tab.id;
              return (
                <Tab
                  key={tab.id}
                  as={ActionButton}
                  index={idx}
                  primary={active}
                >
                  {tab.label}
                </Tab>
              );
            })}
          </TabList>
        </SurfacePanel>

        {/* Search & Contact Sets Filter */}
        <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
          <div style={{ display: "flex", alignItems: "center", gap }}>
            <Icon name="search" size={16} style={{ color: V.ink2 }} />
            <FormInput
              type="text"
              placeholder="Search friends, on-device contacts, groups, or notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search contacts directory"
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                color: V.ink,
              }}
            />
          </div>
          {subTab === "FRIENDS" && (
            <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
              {CONTACT_SETS.map((setName) => (
                <ActionButton
                  key={setName}
                  compact
                  primary={selectedSet === setName}
                  onClick={() => setSelectedSet(setName)}
                >
                  {setName}
                </ActionButton>
              ))}
            </div>
          )}
        </SurfacePanel>

        {/* FRIENDS SUB-VIEW: Two-Section Grid Friends + On-Device Contacts */}
        {subTab === "FRIENDS" && (
          <TabPanel
            index={0}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            <SurfacePanel
              style={{ display: "flex", flexDirection: "column", gap }}
            >
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  letterSpacing: ".12em",
                  color: V.pri,
                }}
              >
                GRID FRIENDS ({filteredFriends.length})
              </div>
              {filteredFriends.map((friend) => (
                <div
                  key={friend.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap,
                    paddingTop: "6px",
                    borderTop: "1px solid " + V.outv,
                  }}
                >
                  <div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-body, 13px)",
                          lineHeight: "1.2",
                          family: t.dfont,
                        }),
                        color: V.ink,
                      }}
                    >
                      {friend.name}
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
                      {friend.status} · {friend.region} · {friend.set} —{" "}
                      {friend.note}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap }}>
                    <ActionButton
                      compact
                      onClick={() =>
                        actions.notify(`Opened IM with ${friend.name}`)
                      }
                    >
                      IM
                    </ActionButton>
                    <ActionButton
                      compact
                      onClick={() => actions.setScreen("Profile")}
                    >
                      PROFILE
                    </ActionButton>
                  </div>
                </div>
              ))}
            </SurfacePanel>

            <SurfacePanel
              style={{ display: "flex", flexDirection: "column", gap }}
            >
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  letterSpacing: ".12em",
                  color: V.pri,
                }}
              >
                ON-DEVICE CONTACTS ({filteredLocal.length})
              </div>
              {filteredLocal.map((contact) => (
                <div
                  key={contact.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap,
                    paddingTop: "6px",
                    borderTop: "1px solid " + V.outv,
                  }}
                >
                  <div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-body, 13px)",
                          lineHeight: "1.2",
                          family: t.dfont,
                        }),
                        color: V.ink,
                      }}
                    >
                      {contact.name}
                    </div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1.3",
                          family: t.mfont,
                        }),
                        color: V.ink2,
                      }}
                    >
                      {contact.slurl} · {contact.note}
                    </div>
                  </div>
                  <ActionButton
                    compact
                    onClick={() => {
                      setLocalContacts((prev) =>
                        prev.filter((c) => c.id !== contact.id)
                      );
                      actions.notify(`Removed local contact: ${contact.name}`);
                    }}
                  >
                    REMOVE
                  </ActionButton>
                </div>
              ))}
            </SurfacePanel>
          </TabPanel>
        )}

        {/* GROUPS SUB-VIEW */}
        {subTab === "GROUPS" && (
          <TabPanel
            index={1}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            <SurfacePanel
              style={{ display: "flex", flexDirection: "column", gap }}
            >
              {filteredGroups.map((group) => (
                <div
                  key={group.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap,
                    paddingBottom: "6px",
                    borderBottom: "1px solid " + V.outv,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, color: V.ink }}>
                      {group.name} {group.active ? "· ACTIVE" : ""}
                    </div>
                    <div
                      style={{
                        fontSize: "var(--ktheme-font-size-micro, 11px)",
                        color: V.ink2,
                      }}
                    >
                      {group.members} members · Role: {group.role}
                    </div>
                  </div>
                  <ActionButton
                    compact
                    onClick={() => actions.setScreen("Groups")}
                  >
                    OPEN GROUP
                  </ActionButton>
                </div>
              ))}
            </SurfacePanel>
          </TabPanel>
        )}

        {/* BLOCKED SUB-VIEW */}
        {subTab === "BLOCKED" && (
          <TabPanel
            index={2}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            <SurfacePanel
              style={{ display: "flex", flexDirection: "column", gap }}
            >
              {filteredBlocked.length === 0 ? (
                <div
                  style={{
                    color: V.ink2,
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                  }}
                >
                  No blocked contacts.
                </div>
              ) : (
                filteredBlocked.map((entry) => (
                  <div
                    key={entry.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap,
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, color: V.ink }}>
                        {entry.name}
                      </div>
                      <div
                        style={{
                          fontSize: "var(--ktheme-font-size-micro, 11px)",
                          color: V.ink2,
                        }}
                      >
                        {entry.reason} · {entry.date}
                      </div>
                    </div>
                    <ActionButton
                      compact
                      onClick={() => {
                        setBlocked((prev) =>
                          prev.filter((b) => b.id !== entry.id)
                        );
                        actions.notify(`Unblocked ${entry.name}`);
                      }}
                    >
                      UNBLOCK
                    </ActionButton>
                  </div>
                ))
              )}
            </SurfacePanel>
          </TabPanel>
        )}
      </TabGroup>
    </ScreenContainer>
  );
}
