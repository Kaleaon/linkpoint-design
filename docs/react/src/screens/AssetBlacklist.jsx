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

const SCOPE_TABS = ["ALL", "TEMPORARY", "PERMANENT"];
const ASSET_TYPES = ["All Types", "Object", "Avatar", "Texture", "Sound"];

const INITIAL_BLACKLIST = [
  {
    id: "bl-1",
    name: "Giant Spinning Billboard",
    type: "Object",
    permanent: true,
    uuid: "8f12c9a1-4402-49b1-9012-772819ab0124",
    region: "Da Boom",
    date: "Sep 14, 2026",
  },
  {
    id: "bl-2",
    name: "Particle Lag Attachment",
    type: "Avatar",
    permanent: false,
    uuid: "2c9018ef-8812-4319-ba21-901827364599",
    region: "Ahern",
    date: "Today · 14:18",
  },
  {
    id: "bl-3",
    name: "Flickering Strobe Texture",
    type: "Texture",
    permanent: true,
    uuid: "6619a012-1192-4091-8812-551920da8192",
    region: "Morris",
    date: "Sep 08, 2026",
  },
  {
    id: "bl-4",
    name: "Looping Horn Emitter",
    type: "Sound",
    permanent: false,
    uuid: "d8102938-4412-4091-8812-771920da0192",
    region: "Da Boom",
    date: "Today · 13:55",
  },
];

export default function AssetBlacklist() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [scope, setScope] = useState("ALL");
  const [typeFilter, setTypeFilter] = useState("All Types");
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState(INITIAL_BLACKLIST);

  const activeIndex = Math.max(0, SCOPE_TABS.indexOf(scope));

  const filtered = entries.filter((item) => {
    if (scope === "TEMPORARY" && item.permanent) return false;
    if (scope === "PERMANENT" && !item.permanent) return false;
    if (typeFilter !== "All Types" && item.type !== typeFilter) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.name.toLowerCase().includes(q) ||
      item.uuid.toLowerCase().includes(q) ||
      item.region.toLowerCase().includes(q)
    );
  });

  const tempCount = entries.filter((e) => !e.permanent).length;

  const restoreEntry = (item) => {
    setEntries((prev) => prev.filter((e) => e.id !== item.id));
    actions.notify(`Restored ${item.type.toLowerCase()}: ${item.name}`);
  };

  const clearTemporary = () => {
    setEntries((prev) => prev.filter((e) => e.permanent));
    actions.notify(`Cleared ${tempCount} temporary derender entries`);
  };

  return (
    <ScreenContainer>
      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const next = SCOPE_TABS[idx];
          if (next) setScope(next);
        }}
      >
        <SurfacePanel
          accent={V.warn}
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
                  color: V.warn || V.pri,
                }}
              >
                <Icon name="eye-off" size={18} />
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
                  Asset Blacklist & Derender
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
                  {entries.length} local entries ({tempCount} temporary ·{" "}
                  {entries.length - tempCount} permanent)
                </div>
              </div>
            </div>

            <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
              <ActionButton
                compact
                onClick={() => actions.setScreen("Mute List")}
              >
                SERVER MUTE LIST
              </ActionButton>
              {tempCount > 0 && (
                <ActionButton compact onClick={clearTemporary}>
                  CLEAR TEMPORARY ({tempCount})
                </ActionButton>
              )}
            </div>
          </div>

          {/* Scope Segmented Tabs */}
          <TabList
            aria-label="Blacklist scope filter"
            style={{ display: "flex", gap, flexWrap: "wrap" }}
          >
            {SCOPE_TABS.map((s, idx) => (
              <Tab
                key={s}
                as={ActionButton}
                index={idx}
                primary={scope === s}
                compact
              >
                {s}
              </Tab>
            ))}
          </TabList>
        </SurfacePanel>

        {/* Search + Type Filter Chips */}
        <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
          <div style={{ display: "flex", alignItems: "center", gap }}>
            <Icon name="search" size={16} style={{ color: V.ink2 }} />
            <FormInput
              type="text"
              placeholder="Search derendered assets by name, UUID, or region..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search asset blacklist"
              style={{
                flex: 1,
                background: "transparent",
                border: "none",
                color: V.ink,
              }}
            />
          </div>
          <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
            {ASSET_TYPES.map((typeName) => (
              <ActionButton
                key={typeName}
                compact
                primary={typeFilter === typeName}
                onClick={() => setTypeFilter(typeName)}
              >
                {typeName}
              </ActionButton>
            ))}
          </div>
        </SurfacePanel>

        {/* Entries List */}
        <TabPanel
          index={activeIndex}
          style={{ display: "flex", flexDirection: "column", gap }}
        >
          {filtered.length === 0 ? (
            <SurfacePanel>
              <div
                style={{
                  color: V.ink2,
                  fontSize: "var(--ktheme-font-size-small, 12px)",
                }}
              >
                No blacklisted assets match the current filters.
              </div>
            </SurfacePanel>
          ) : (
            filtered.map((item) => (
              <SurfacePanel
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap,
                  flexWrap: "wrap",
                }}
              >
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
                    {item.name}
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
                    {item.type} · {item.permanent ? "Permanent" : "Temporary"} ·{" "}
                    {item.region} · {item.uuid}
                  </div>
                </div>
                <div style={{ display: "flex", gap }}>
                  <ActionButton
                    compact
                    onClick={() => actions.notify(`Copied UUID: ${item.uuid}`)}
                  >
                    COPY UUID
                  </ActionButton>
                  <ActionButton
                    compact
                    primary
                    onClick={() => restoreEntry(item)}
                  >
                    RESTORE
                  </ActionButton>
                </div>
              </SurfacePanel>
            ))
          )}
        </TabPanel>
      </TabGroup>
    </ScreenContainer>
  );
}
