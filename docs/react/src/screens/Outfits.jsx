import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";

const DEFAULT_WORN = {
  body: [
    {
      id: "w-shape",
      slot: "Shape",
      name: "Ruth Classic Shape v4",
      icon: "user",
      meta: "Body geometry",
    },
    {
      id: "w-skin",
      slot: "Skin",
      name: "Fair Toned Mesh Skin (Natural)",
      icon: "palette",
      meta: "Bakes-on-Mesh layer",
    },
    {
      id: "w-eyes",
      slot: "Eyes",
      name: "Deep Hazel Mesh Eyes",
      icon: "eye",
      meta: "Rigged mesh eyes",
    },
    {
      id: "w-hair",
      slot: "Hair",
      name: "Messy Shag Hair (Espresso)",
      icon: "scissors",
      meta: "Fitted mesh hair",
    },
    {
      id: "w-phys",
      slot: "Physics",
      name: "Subtle Mesh Body Physics",
      icon: "activity",
      meta: "Avatar physics",
    },
  ],
  clothing: [
    {
      id: "w-jkt",
      slot: "Jacket",
      name: "Distressed Leather Biker Jacket",
      icon: "shirt",
      meta: "Rigged mesh outerwear",
    },
    {
      id: "w-top",
      slot: "Shirt",
      name: "Vintage Band Tee (Black)",
      icon: "shirt",
      meta: "Upper body clothing",
    },
    {
      id: "w-pnt",
      slot: "Pants",
      name: "Slim-fit Selvedge Denim Jeans",
      icon: "scissors",
      meta: "Lower body clothing",
    },
    {
      id: "w-sho",
      slot: "Shoes",
      name: "Combat Lace-up Leather Boots",
      icon: "footprints",
      meta: "Footwear attachment",
    },
    {
      id: "w-und",
      slot: "Underwear",
      name: "Seamless Cotton Basics",
      icon: "shield",
      meta: "BOM underwear layer",
    },
  ],
  attachments: [
    {
      id: "w-att1",
      slot: "Nose",
      name: "Aviator Metal Sunglasses",
      icon: "glasses",
      meta: "Attachment point: Nose",
    },
    {
      id: "w-att2",
      slot: "R Wrist",
      name: "Silver Link Bracelet",
      icon: "watch",
      meta: "Attachment point: Right Wrist",
    },
    {
      id: "w-hud1",
      slot: "Center 2",
      name: "Firestorm AO HUD v4.2",
      icon: "person-standing",
      meta: "Screen HUD · 14 animations",
      hud: true,
    },
    {
      id: "w-hud2",
      slot: "Top Right",
      name: "Mesh Body Master Controller",
      icon: "layers",
      meta: "Screen HUD · Alpha & tint",
      hud: true,
    },
    {
      id: "w-hud3",
      slot: "Bottom Left",
      name: "Radar Proximity HUD",
      icon: "radar",
      meta: "Screen HUD · Scanner blips",
      hud: true,
    },
  ],
};

const SAVED_OUTFITS = [
  {
    id: "out-1",
    name: "Urban Casual v2",
    active: true,
    items: 12,
    summary: "Mesh body, biker jacket, jeans, combat boots",
    updated: "Today 14:10",
  },
  {
    id: "out-2",
    name: "Cyberpunk Tactical",
    active: false,
    items: 15,
    summary: "Carbon exo-suit, neon visor, tactical harness",
    updated: "Sep 12",
  },
  {
    id: "out-3",
    name: "Formal Eveningwear",
    active: false,
    items: 8,
    summary: "Midnight tuxedo, dress shoes, chronometer",
    updated: "Sep 08",
  },
  {
    id: "out-4",
    name: "Beach & Swimwear",
    active: false,
    items: 5,
    summary: "Boardshorts, mirrored sunglasses, sandals",
    updated: "Aug 29",
  },
  {
    id: "out-5",
    name: "Steampunk Airship Pilot",
    active: false,
    items: 14,
    summary: "Leather trench, brass goggles, pocket watch",
    updated: "Aug 15",
  },
];

export default function Outfits() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, bleed, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Outfits") || "WORN";
  const [worn, setWorn] = useState(DEFAULT_WORN);
  const [outfits, setOutfits] = useState(SAVED_OUTFITS);
  const [query, setQuery] = useState("");

  const removeItem = (cat, id, name) => {
    setWorn((prev) => ({
      ...prev,
      [cat]: prev[cat].filter((item) => item.id !== id),
    }));
    actions.notify(`Detached: ${name}`);
  };

  const wearOutfit = (outfit) => {
    setOutfits((prev) =>
      prev.map((o) => ({
        ...o,
        active: o.id === outfit.id,
      }))
    );
    actions.notify(`Worn outfit: ${outfit.name}`);
  };

  const addOutfit = (outfit) => {
    actions.notify(`Added items from ${outfit.name} to current look`);
  };

  const confirmDeleteOutfit = (outfit) => {
    actions.setDialog({
      icon: "trash-2",
      kind: "DELETE OUTFIT",
      title: `Delete "${outfit.name}"?`,
      body: "This removes the saved outfit from your lookbook. Your original inventory items will remain intact.",
      meta: `${outfit.items} items · ${outfit.summary}`,
      buttons: [
        {
          label: "DELETE OUTFIT",
          primary: true,
          pick: () => {
            setOutfits((prev) => prev.filter((item) => item.id !== outfit.id));
            actions.notify(`Deleted outfit: ${outfit.name}`);
          },
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const normalizedQuery = query.trim().toLowerCase();
  const matchesWornItem = (item) => {
    if (!normalizedQuery) return true;
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.slot.toLowerCase().includes(normalizedQuery) ||
      item.meta.toLowerCase().includes(normalizedQuery)
    );
  };
  const filteredWornSections = [
    {
      key: "body",
      title: "BODY & SHAPE",
      list: worn.body.filter(matchesWornItem),
    },
    {
      key: "clothing",
      title: "CLOTHING & LAYERS",
      list: worn.clothing.filter(matchesWornItem),
    },
    {
      key: "attachments",
      title: "ATTACHMENTS & WORN HUDS",
      list: worn.attachments.filter(matchesWornItem),
    },
  ];
  const visibleWornSections = normalizedQuery
    ? filteredWornSections.filter((sec) => sec.list.length > 0)
    : filteredWornSections;
  const filteredWornCount = filteredWornSections.reduce(
    (sum, sec) => sum + sec.list.length,
    0
  );

  const filteredOutfits = normalizedQuery
    ? outfits.filter(
        (o) =>
          o.name.toLowerCase().includes(normalizedQuery) ||
          o.summary.toLowerCase().includes(normalizedQuery)
      )
    : outfits;

  const totalWornCount =
    worn.body.length + worn.clothing.length + worn.attachments.length;
  const activeOutfit = outfits.find((o) => o.active) || outfits[0];

  return (
    <ScreenContainer
      padding={bleed ? "8px 0 16px" : "8px 16px 16px"}
      gap={LK?.gap ?? (bleed ? "6px" : "10px")}
    >
      {/* Active Outfit Header Card */}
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
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <Icon name="shirt" size={20} style={{ color: V.pri }} />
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
                {activeOutfit ? activeOutfit.name : "Current Appearance"}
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
                Active Outfit · {totalWornCount} worn items · 4 HUD attachments
              </div>
            </div>
          </div>
          <span
            style={{
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
              background: V.priC,
              color: V.onpriC,
              borderRadius: V.rs,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".1em",
              flex: "none",
            }}
          >
            ACTIVE
          </span>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            marginTop: "4px",
          }}
        >
          <ActionButton
            variant="primary"
            label="Save outfit as new"
            onClick={() =>
              actions.notify("Saved current appearance as new Outfit")
            }
            style={{
              padding: `0 ${pad}`,
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="save" size={14} />
            SAVE AS NEW
          </ActionButton>
          <ActionButton
            label="Take off all attachments"
            onClick={() => {
              setWorn((w) => ({ ...w, attachments: [] }));
              actions.notify("Detached all accessories & HUDs");
            }}
            style={{
              padding: `0 ${pad}`,
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="trash-2" size={14} />
            DETACH ALL
          </ActionButton>
          <ActionButton
            label="Reset avatar skeleton"
            onClick={() =>
              actions.notify("Avatar skeleton & mesh morphs reset")
            }
            style={{
              padding: `0 ${pad}`,
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="refresh-cw" size={14} />
            RESET SKELETON
          </ActionButton>
          <ActionButton
            label="Force avatar texture rebake"
            onClick={() =>
              actions.notify("Requested avatar texture rebake")
            }
            style={{
              padding: `0 ${pad}`,
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="refresh-cw" size={14} />
            REBAKE
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* Search bar for WORN items and SAVED outfits */}
      <SurfacePanel
        pad="6px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          minHeight: "44px",
        }}
      >
        <Icon name="search" size={16} style={{ color: V.ink2, flex: "none" }} />
        <SearchCombobox
          id="outfits-search-input"
          controlsId={
            curSub === "WORN" ? "outfits-worn-list" : "outfits-saved-list"
          }
          resultCount={
            curSub === "WORN" ? filteredWornCount : filteredOutfits.length
          }
          itemLabel={curSub === "WORN" ? "worn items" : "saved outfits"}
          placeholder={
            curSub === "WORN"
              ? "Filter worn items by name or slot..."
              : "Filter saved outfits by name or summary..."
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          ariaLabel="Filter outfits and worn items"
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
        />
        {query && (
          <ActionButton
            compact
            label="Clear outfit search"
            onClick={() => setQuery("")}
            style={{
              background: "transparent",
              border: "none",
              color: V.ink2,
              minHeight: "32px",
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.5)`,
            }}
          >
            CLEAR
          </ActionButton>
        )}
      </SurfacePanel>

      {/* Sub-view: WORN items */}
      {curSub === "WORN" && (
        <div
          id="outfits-worn-list"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap ?? "10px",
          }}
        >
          {visibleWornSections.length === 0 ? (
            <SurfacePanel
              style={{
                textAlign: "center",
                padding: `calc(${pad} * 1.5) ${pad}`,
                color: V.ink2,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
              }}
            >
              No worn items matching &ldquo;{query.trim()}&rdquo;
            </SurfacePanel>
          ) : (
            visibleWornSections.map((sec) => (
            <SurfacePanel
              key={sec.key}
              pad="0"
              style={{
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  padding: `${pad} ${pad}`,
                  background: V.surf2,
                  borderBottom: "1px solid " + V.outv,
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
                    letterSpacing: ".18em",
                    color: V.pri,
                  }}
                >
                  {sec.title}
                </span>
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  {sec.list.length} items
                </span>
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                {sec.list.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      minHeight: "46px",
                      padding: `calc(${pad} * 0.65) ${pad}`,
                      borderBottom:
                        idx < sec.list.length - 1
                          ? "1px solid " + V.outv
                          : "none",
                    }}
                  >
                    <Icon
                      name={item.icon}
                      size={18}
                      style={{
                        color: item.hud ? V.secText : V.pri,
                        flex: "none",
                      }}
                    />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        }}
                      >
                        <span
                          style={{
                            ...createTypographyStyle({
                              weight: "500",
                              size: "var(--ktheme-font-size-body, 13px)",
                              lineHeight: "1.2",
                              family: t.font,
                            }),
                            color: V.ink,
                          }}
                        >
                          {item.name}
                        </span>
                        {item.hud && (
                          <span
                            style={{
                              padding: `calc(${pad} * 0.25) calc(${pad} * 0.35)`,
                              background: V.sec2,
                              color: V.onsec,
                              borderRadius: V.rs,
                              ...createTypographyStyle({
                                weight: "700",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.dfont,
                              }),
                            }}
                          >
                            HUD
                          </span>
                        )}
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
                        {item.slot} · {item.meta}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: `calc(${
                          LK?.gap || "var(--ktheme-gap, 8px)"
                        } * 0.5)`,
                        flex: "none",
                      }}
                    >
                      {item.hud && (
                        <ActionButton
                          label={`Touch ${item.name}`}
                          onClick={() =>
                            actions.notify(`Touched HUD: ${item.name}`)
                          }
                          style={{
                            padding: `0 ${pad}`,
                            ...createTypographyStyle({
                              weight: "600",
                              size: "var(--ktheme-font-size-micro, 10px)",
                              lineHeight: "1",
                              family: t.dfont,
                            }),
                            letterSpacing: ".08em",
                          }}
                        >
                          TOUCH
                        </ActionButton>
                      )}
                      <ActionButton
                        variant="danger"
                        label={`Take off ${item.name}`}
                        onClick={() => removeItem(sec.key, item.id, item.name)}
                        style={{
                          padding: `0 ${pad}`,
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1",
                            family: t.dfont,
                          }),
                          letterSpacing: ".08em",
                        }}
                      >
                        {item.hud ? "DETACH" : "TAKE OFF"}
                      </ActionButton>
                    </div>
                  </div>
                ))}
              </div>
            </SurfacePanel>
          ))
          )}
        </div>
      )}

      {/* Sub-view: SAVED Outfits */}
      {curSub === "SAVED" && (
        <div
          id="outfits-saved-list"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap ?? "8px",
          }}
        >
          {filteredOutfits.length === 0 ? (
            <SurfacePanel
              style={{
                textAlign: "center",
                padding: `calc(${pad} * 1.5) ${pad}`,
                color: V.ink2,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.5",
                  family: t.font,
                }),
              }}
            >
              {normalizedQuery
                ? `No saved outfits matching "${query.trim()}"`
                : "No saved outfits"}
            </SurfacePanel>
          ) : (
            filteredOutfits.map((o) => (
            <SurfacePanel
              key={o.id}
              accent={o.active ? V.pri : undefined}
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
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <Icon
                    name="folder-heart"
                    size={20}
                    style={{ color: o.active ? V.pri : V.ink2 }}
                  />
                  <div>
                    <div
                      style={{
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-medium, 14px)",
                          lineHeight: "1.2",
                          family: t.dfont,
                        }),
                        color: V.ink,
                      }}
                    >
                      {o.name}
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
                      {o.items} items · {o.summary}
                    </div>
                  </div>
                </div>
                <span
                  style={{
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
                  {o.updated}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  marginTop: "4px",
                }}
              >
                <ActionButton
                  variant="primary"
                  label={o.active ? "Currently wearing" : `Wear ${o.name}`}
                  onClick={() => wearOutfit(o)}
                  style={{
                    padding: `0 ${pad}`,
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    ...(o.active
                      ? { background: V.priC, color: V.onpriC }
                      : null),
                  }}
                >
                  <Icon name={o.active ? "check" : "shirt"} size={13} />
                  {o.active ? "CURRENT" : "WEAR (REPLACE)"}
                </ActionButton>
                <ActionButton
                  label={`Add ${o.name} to current look`}
                  onClick={() => addOutfit(o)}
                  style={{
                    padding: `0 ${pad}`,
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                  }}
                >
                  <Icon name="plus" size={13} />
                  ADD TO LOOK
                </ActionButton>
                <ActionButton
                  label={`Rename ${o.name}`}
                  onClick={() =>
                    actions.notify(`Rename outfit dialog: ${o.name}`)
                  }
                  style={{ padding: `0 ${pad}` }}
                >
                  RENAME
                </ActionButton>
                <ActionButton
                  variant="danger"
                  label={`Delete ${o.name}`}
                  onClick={() => confirmDeleteOutfit(o)}
                  style={{
                    padding: `0 ${pad}`,
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                  }}
                >
                  <Icon name="trash-2" size={13} />
                  DELETE
                </ActionButton>
              </div>
            </SurfacePanel>
          ))
          )}
        </div>
      )}
    </ScreenContainer>
  );
}
