import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import AccordionSection from "../components/AccordionSection.jsx";
import FormInput from "../components/FormInput.jsx";
import SearchCombobox from "../components/SearchCombobox.jsx";
import {
  isAppearanceSectionExpanded,
  isOutfitsWornGroupDefaultExpanded,
} from "../theme/declutterContracts.js";

const APPEARANCE_SLIDER_GROUPS = [
  {
    id: "body",
    title: "BODY",
    icon: "user",
    sliders: [
      { id: "height", label: "Height", defaultValue: 54 },
      { id: "body_thickness", label: "Body Thickness", defaultValue: 48 },
      { id: "body_fat", label: "Body Fat", defaultValue: 22 },
      { id: "hover", label: "Hover Offset", defaultValue: 50 },
    ],
  },
  {
    id: "torso",
    title: "TORSO",
    icon: "sliders-horizontal",
    sliders: [
      { id: "shoulder_width", label: "Shoulder Width", defaultValue: 52 },
      { id: "torso_length", label: "Torso Length", defaultValue: 50 },
      { id: "torso_muscles", label: "Torso Muscles", defaultValue: 44 },
      { id: "neck_thickness", label: "Neck Thickness", defaultValue: 46 },
    ],
  },
  {
    id: "head",
    title: "HEAD",
    icon: "eye",
    sliders: [
      { id: "head_size", label: "Head Size", defaultValue: 50 },
      { id: "head_stretch", label: "Head Stretch", defaultValue: 48 },
      { id: "egg_head", label: "Head Shape", defaultValue: 50 },
    ],
  },
];

const APPEARANCE_TEXTURE_SLOTS = [
  { id: "tex-upper", slot: "Upper Fabric", name: "Denim Weave 1024" },
  { id: "tex-lower", slot: "Lower Fabric", name: "Selvedge Indigo" },
  { id: "tex-head", slot: "Head Tattoo", name: "—" },
];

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
  const [headerOverflowOpen, setHeaderOverflowOpen] = useState(false);
  const [wornExpanded, setWornExpanded] = useState(() => ({
    body: isOutfitsWornGroupDefaultExpanded("body"),
    clothing: isOutfitsWornGroupDefaultExpanded("clothing"),
    attachments: isOutfitsWornGroupDefaultExpanded("attachments"),
  }));

  // Prototype APPEARANCE editor state
  const [appearanceSearch, setAppearanceSearch] = useState("");
  const [appearanceOverflowOpen, setAppearanceOverflowOpen] = useState(false);
  const [poseStandEnabled, setPoseStandEnabled] = useState(false);
  const [comparingBaseline, setComparingBaseline] = useState(false);
  const [hoverHeight, setHoverHeight] = useState(0);
  const DEFAULT_WEARABLE_TINT_HEX = "#ffffff"; // ktheme-ignore
  const [tintHex, setTintHex] = useState(DEFAULT_WEARABLE_TINT_HEX);
  const [sliderValues, setSliderValues] = useState(() => {
    const initial = {};
    for (const grp of APPEARANCE_SLIDER_GROUPS) {
      for (const s of grp.sliders) {
        initial[s.id] = s.defaultValue;
      }
    }
    return initial;
  });
  const [historyStack, setHistoryStack] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [appearanceManualOverrides, setAppearanceManualOverrides] = useState(
    {}
  );

  const handleAppearanceSearchChange = (nextQuery) => {
    setAppearanceSearch(nextQuery);
    setAppearanceManualOverrides({});
  };

  const handleSliderChange = (sliderId, nextValue) => {
    setHistoryStack((prev) => [...prev.slice(-19), { ...sliderValues }]);
    setRedoStack([]);
    setSliderValues((prev) => ({ ...prev, [sliderId]: nextValue }));
  };

  const handleUndo = () => {
    if (historyStack.length === 0) return;
    const prevSnapshot = historyStack[historyStack.length - 1];
    setHistoryStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [...prev, { ...sliderValues }]);
    setSliderValues(prevSnapshot);
    actions.notify("Undid shape adjustment");
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const nextSnapshot = redoStack[redoStack.length - 1];
    setRedoStack((prev) => prev.slice(0, -1));
    setHistoryStack((prev) => [...prev, { ...sliderValues }]);
    setSliderValues(nextSnapshot);
    actions.notify("Redid shape adjustment");
  };

  const handleResetNeutral = () => {
    const defaults = {};
    for (const grp of APPEARANCE_SLIDER_GROUPS) {
      for (const s of grp.sliders) {
        defaults[s.id] = s.defaultValue;
      }
    }
    setHistoryStack((prev) => [...prev.slice(-19), { ...sliderValues }]);
    setRedoStack([]);
    setSliderValues(defaults);
    setAppearanceOverflowOpen(false);
    actions.notify("Reset shape sliders to neutral defaults");
  };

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
      icon: "user",
      list: worn.body.filter(matchesWornItem),
    },
    {
      key: "clothing",
      title: "CLOTHING & LAYERS",
      icon: "shirt",
      list: worn.clothing.filter(matchesWornItem),
    },
    {
      key: "attachments",
      title: "ATTACHMENTS & WORN HUDS",
      icon: "layers",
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
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            marginTop: "4px",
            position: "relative",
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
            label="Force avatar texture rebake"
            onClick={() => actions.notify("Requested avatar texture rebake")}
            style={{
              padding: `0 ${pad}`,
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              whiteSpace: "nowrap",
            }}
          >
            <Icon name="refresh-cw" size={14} />
            REBAKE
          </ActionButton>
          <div style={{ position: "relative" }}>
            <ActionButton
              data-testid="outfits-header-overflow-btn"
              label="More outfit actions"
              aria-expanded={headerOverflowOpen}
              aria-haspopup="menu"
              onClick={() => setHeaderOverflowOpen((prev) => !prev)}
              style={{
                minHeight: "44px",
                minWidth: "44px",
                padding: `0 calc(${pad} * 0.6)`,
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                whiteSpace: "nowrap",
              }}
            >
              <Icon name="more-vertical" size={14} />
              MORE
            </ActionButton>
            {headerOverflowOpen && (
              <div
                role="menu"
                data-testid="outfits-header-overflow-menu"
                style={{
                  position: "absolute",
                  left: 0,
                  top: "48px",
                  zIndex: 30,
                  minWidth: "196px",
                  padding: `calc(${pad} * 0.5)`,
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  background: V.surf,
                  boxShadow: "0 6px 18px rgba(0, 0, 0, 0.35)",
                  display: "flex",
                  flexDirection: "column",
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <ActionButton
                  role="menuitem"
                  data-testid="outfits-overflow-detach-all"
                  label="Take off all attachments"
                  onClick={() => {
                    setWorn((w) => ({ ...w, attachments: [] }));
                    setHeaderOverflowOpen(false);
                    actions.notify("Detached all accessories & HUDs");
                  }}
                  style={{
                    minHeight: "44px",
                    justifyContent: "flex-start",
                    padding: `0 ${pad}`,
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon name="trash-2" size={14} />
                  DETACH ALL
                </ActionButton>
                <ActionButton
                  role="menuitem"
                  data-testid="outfits-overflow-reset-skeleton"
                  label="Reset avatar skeleton"
                  onClick={() => {
                    setHeaderOverflowOpen(false);
                    actions.notify("Avatar skeleton & mesh morphs reset");
                  }}
                  style={{
                    minHeight: "44px",
                    justifyContent: "flex-start",
                    padding: `0 ${pad}`,
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    whiteSpace: "nowrap",
                  }}
                >
                  <Icon name="refresh-cw" size={14} />
                  RESET SKELETON
                </ActionButton>
              </div>
            )}
          </div>
        </div>
      </SurfacePanel>

      {/* Search bar for WORN items and SAVED outfits */}
      {curSub !== "APPEARANCE" && (
        <SurfacePanel
          pad="6px 12px"
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            minHeight: "44px",
          }}
        >
          <Icon
            name="search"
            size={16}
            style={{ color: V.ink2, flex: "none" }}
          />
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
      )}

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
            visibleWornSections.map((sec) => {
              const hudCount = sec.list.filter((i) => i.hud).length;
              return (
                <SurfacePanel
                  key={sec.key}
                  pad={`0 ${pad}`}
                  style={{
                    overflow: "hidden",
                  }}
                >
                  <AccordionSection
                    id={sec.key}
                    title={sec.title}
                    icon={sec.icon}
                    count={sec.list.length}
                    hasActiveOverride={hudCount > 0}
                    activeBadgeText={`${hudCount} HUD`}
                    expanded={
                      Boolean(normalizedQuery) || Boolean(wornExpanded[sec.key])
                    }
                    testIdPrefix="outfits-worn"
                    onToggle={() =>
                      setWornExpanded((prev) => ({
                        ...prev,
                        [sec.key]: !prev[sec.key],
                      }))
                    }
                  >
                    <div style={{ display: "flex", flexDirection: "column" }}>
                      {sec.list.map((item, idx) => (
                        <div
                          key={item.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: LK?.gap || "var(--ktheme-gap, 8px)",
                            minHeight: "46px",
                            padding: `calc(${pad} * 0.65) 0`,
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
                              onClick={() =>
                                removeItem(sec.key, item.id, item.name)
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
                              {item.hud ? "DETACH" : "TAKE OFF"}
                            </ActionButton>
                          </div>
                        </div>
                      ))}
                    </div>
                  </AccordionSection>
                </SurfacePanel>
              );
            })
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

      {/* Sub-view: APPEARANCE prototype (declutter-contracts.v1.json appearanceEditors) */}
      {curSub === "APPEARANCE" && (
        <div
          data-testid="outfits-appearance-subview"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap ?? "10px",
          }}
        >
          {/* Compact Appearance Header: 1-tap Undo/Redo/Compare + Sync + Overflow */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
              }}
            >
              <ActionButton
                data-testid="outfits-appearance-undo"
                label="Undo shape edit"
                disabled={historyStack.length === 0}
                onClick={handleUndo}
                style={{
                  minHeight: "44px",
                  padding: `0 ${pad}`,
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <Icon name="undo-2" size={14} />
                UNDO
              </ActionButton>
              <ActionButton
                data-testid="outfits-appearance-redo"
                label="Redo shape edit"
                disabled={redoStack.length === 0}
                onClick={handleRedo}
                style={{
                  minHeight: "44px",
                  padding: `0 ${pad}`,
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <Icon name="redo-2" size={14} />
                REDO
              </ActionButton>
              <ActionButton
                data-testid="outfits-appearance-compare"
                label="Compare with baseline"
                onClick={() => {
                  setComparingBaseline((prev) => !prev);
                  actions.notify(
                    comparingBaseline
                      ? "Showing current edits"
                      : "Comparing baseline shape"
                  );
                }}
                style={{
                  minHeight: "44px",
                  padding: `0 ${pad}`,
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                  ...(comparingBaseline
                    ? { background: V.priC, color: V.onpriC }
                    : null),
                }}
              >
                <Icon name="eye" size={14} />
                COMPARE
              </ActionButton>
              <ActionButton
                variant="primary"
                data-testid="outfits-appearance-sync"
                label="Sync shape to grid"
                onClick={() =>
                  actions.notify("Synced shape parameters to grid")
                }
                style={{
                  minHeight: "44px",
                  padding: `0 ${pad}`,
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <Icon name="check" size={14} />
                SYNC
              </ActionButton>
              <div style={{ position: "relative" }}>
                <ActionButton
                  data-testid="outfits-appearance-overflow-btn"
                  label="More appearance utilities"
                  aria-expanded={appearanceOverflowOpen}
                  aria-haspopup="menu"
                  onClick={() => setAppearanceOverflowOpen((prev) => !prev)}
                  style={{
                    minHeight: "44px",
                    minWidth: "44px",
                    padding: `0 calc(${pad} * 0.6)`,
                  }}
                >
                  <Icon name="more-vertical" size={14} />
                </ActionButton>
                {appearanceOverflowOpen && (
                  <div
                    role="menu"
                    data-testid="outfits-appearance-overflow-menu"
                    style={{
                      position: "absolute",
                      right: 0,
                      top: "48px",
                      zIndex: 30,
                      minWidth: "200px",
                      padding: `calc(${pad} * 0.5)`,
                      borderRadius: V.rs,
                      border: "1px solid " + V.outv,
                      background: V.surf,
                      boxShadow: "0 6px 18px rgba(0, 0, 0, 0.35)",
                      display: "flex",
                      flexDirection: "column",
                      gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    }}
                  >
                    <ActionButton
                      role="menuitem"
                      data-testid="outfits-appearance-overflow-pose-stand"
                      label="Toggle pose stand"
                      onClick={() => {
                        setPoseStandEnabled((prev) => !prev);
                        setAppearanceOverflowOpen(false);
                        actions.notify(
                          poseStandEnabled
                            ? "Pose stand disabled"
                            : "Pose stand enabled"
                        );
                      }}
                      style={{
                        minHeight: "44px",
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="user" size={14} />
                      {poseStandEnabled ? "POSE STAND: ON" : "POSE STAND: OFF"}
                    </ActionButton>
                    <ActionButton
                      role="menuitem"
                      data-testid="outfits-appearance-overflow-reset"
                      label="Reset neutral shape"
                      onClick={handleResetNeutral}
                      style={{
                        minHeight: "44px",
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="refresh-cw" size={14} />
                      RESET NEUTRAL
                    </ActionButton>
                    <ActionButton
                      role="menuitem"
                      data-testid="outfits-appearance-overflow-save-new"
                      label="Save as new shape"
                      onClick={() => {
                        setAppearanceOverflowOpen(false);
                        actions.notify("Saved shape as new inventory item");
                      }}
                      style={{
                        minHeight: "44px",
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="copy" size={14} />
                      SAVE AS NEW
                    </ActionButton>
                    <ActionButton
                      role="menuitem"
                      data-testid="outfits-appearance-overflow-export-xml"
                      label="Export shape XML"
                      onClick={() => {
                        setAppearanceOverflowOpen(false);
                        actions.notify("Exported shape XML");
                      }}
                      style={{
                        minHeight: "44px",
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="download" size={14} />
                      EXPORT XML
                    </ActionButton>
                    <ActionButton
                      role="menuitem"
                      data-testid="outfits-appearance-overflow-import-xml"
                      label="Import shape XML"
                      onClick={() => {
                        setAppearanceOverflowOpen(false);
                        actions.notify("Opened shape XML import");
                      }}
                      style={{
                        minHeight: "44px",
                        justifyContent: "flex-start",
                        padding: `0 ${pad}`,
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      }}
                    >
                      <Icon name="upload" size={14} />
                      IMPORT XML
                    </ActionButton>
                  </div>
                )}
              </div>
            </div>

            {/* Search input that auto-expands matching slider accordions */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                padding: `0 ${pad}`,
                minHeight: "44px",
                borderRadius: V.rs,
                border: "1px solid " + V.outv,
                background: V.surf2,
              }}
            >
              <Icon name="search" size={15} style={{ color: V.ink2 }} />
              <FormInput
                type="search"
                value={appearanceSearch}
                onChange={(e) => handleAppearanceSearchChange(e.target.value)}
                placeholder="Search shape sliders (e.g. shoulder, hover)..."
                aria-label="Search shape sliders"
                data-testid="outfits-appearance-search"
                style={{
                  flex: 1,
                  minHeight: "40px",
                  background: "transparent",
                  border: "none",
                  outline: "none",
                  color: V.ink,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-body, 13px)",
                    lineHeight: "1.2",
                    family: t.font,
                  }),
                }}
              />
            </div>
          </SurfacePanel>

          {/* Shape slider category accordions */}
          {APPEARANCE_SLIDER_GROUPS.map((group, idx) => {
            const q = appearanceSearch.trim().toLowerCase();
            const matchingSliders = q
              ? group.sliders.filter(
                  (s) =>
                    s.label.toLowerCase().includes(q) ||
                    group.title.toLowerCase().includes(q)
                )
              : group.sliders;
            if (q && matchingSliders.length === 0) return null;

            const modifiedCount = group.sliders.filter(
              (s) => sliderValues[s.id] !== s.defaultValue
            ).length;
            const expanded = isAppearanceSectionExpanded({
              sectionId: `shape_${group.id}`,
              isActiveCategory: idx === 0,
              hasMatchingSearchResults:
                q.length > 0 && matchingSliders.length > 0,
              searchQuery: q,
              manualOverrides: appearanceManualOverrides,
            });

            return (
              <SurfacePanel key={group.id} pad={`0 ${pad}`}>
                <AccordionSection
                  id={group.id}
                  title={group.title}
                  icon={group.icon}
                  count={matchingSliders.length}
                  hasActiveOverride={modifiedCount > 0}
                  activeBadgeText={`${modifiedCount} edited`}
                  expanded={expanded}
                  testIdPrefix="appearance-shape"
                  onToggle={() =>
                    setAppearanceManualOverrides((prev) => ({
                      ...prev,
                      [`shape_${group.id}`]: !expanded,
                    }))
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    {matchingSliders.map((slider) => {
                      const val = comparingBaseline
                        ? slider.defaultValue
                        : sliderValues[slider.id];
                      return (
                        <label
                          key={slider.id}
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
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
                              {slider.label}
                            </span>
                            <span
                              style={{
                                ...createTypographyStyle({
                                  weight: "600",
                                  size: "var(--ktheme-font-size-micro, 10px)",
                                  lineHeight: "1",
                                  family: t.dfont,
                                }),
                                color: V.ink2,
                              }}
                            >
                              {val}%
                            </span>
                          </div>
                          <FormInput
                            type="range"
                            min={0}
                            max={100}
                            value={val}
                            aria-label={slider.label}
                            data-testid={`appearance-slider-${slider.id}`}
                            onChange={(e) =>
                              handleSliderChange(
                                slider.id,
                                Number(e.target.value)
                              )
                            }
                            style={{ width: "100%", accentColor: V.pri }}
                          />
                        </label>
                      );
                    })}
                  </div>
                </AccordionSection>
              </SurfacePanel>
            );
          })}

          {/* Hover Height accordion (collapsed by default when 0.00m) */}
          {(() => {
            const q = appearanceSearch.trim().toLowerCase();
            const matchesHover = q.length > 0 && "hover height".includes(q);
            const hoverExpanded = isAppearanceSectionExpanded({
              sectionId: "hoverHeight",
              hasMatchingSearchResults: matchesHover,
              searchQuery: q,
              hoverHeightMeters: hoverHeight,
              manualOverrides: appearanceManualOverrides,
            });
            const hoverNonZero = Math.abs(hoverHeight) > 0.004;
            return (
              <SurfacePanel pad={`0 ${pad}`}>
                <AccordionSection
                  id="hover-height"
                  title="HOVER HEIGHT"
                  icon="arrow-up-down"
                  hasActiveOverride={hoverNonZero}
                  activeBadgeText={`${
                    hoverHeight >= 0 ? "+" : ""
                  }${hoverHeight.toFixed(2)}m`}
                  expanded={hoverExpanded}
                  testIdPrefix="appearance-section"
                  onToggle={() =>
                    setAppearanceManualOverrides((prev) => ({
                      ...prev,
                      hoverHeight: !hoverExpanded,
                    }))
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <FormInput
                      type="range"
                      min={-2}
                      max={2}
                      step={0.01}
                      value={hoverHeight}
                      aria-label="Hover Height"
                      data-testid="appearance-hover-slider"
                      onChange={(e) => setHoverHeight(Number(e.target.value))}
                      style={{ width: "100%", accentColor: V.pri }}
                    />
                    <ActionButton
                      label="Reset hover height to 0.00m"
                      disabled={!hoverNonZero}
                      onClick={() => setHoverHeight(0)}
                      style={{ minHeight: "44px", alignSelf: "flex-start" }}
                    >
                      RESET 0.00M
                    </ActionButton>
                  </div>
                </AccordionSection>
              </SurfacePanel>
            );
          })()}

          {/* Wearable Tint accordion */}
          {(() => {
            const tintExpanded = isAppearanceSectionExpanded({
              sectionId: "wearableTint",
              searchQuery: appearanceSearch.trim(),
              hasMatchingSearchResults: appearanceSearch
                .trim()
                .toLowerCase()
                .includes("tint"),
              manualOverrides: appearanceManualOverrides,
            });
            return (
              <SurfacePanel pad={`0 ${pad}`}>
                <AccordionSection
                  id="wearable-tint"
                  title="WEARABLE TINT"
                  icon="palette"
                  hasActiveOverride={
                    tintHex.toLowerCase() !== DEFAULT_WEARABLE_TINT_HEX
                  }
                  activeBadgeText={tintHex.toUpperCase()}
                  expanded={tintExpanded}
                  testIdPrefix="appearance-section"
                  onToggle={() =>
                    setAppearanceManualOverrides((prev) => ({
                      ...prev,
                      wearableTint: !tintExpanded,
                    }))
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    <FormInput
                      type="color"
                      value={tintHex}
                      aria-label="Wearable tint color"
                      onChange={(e) => setTintHex(e.target.value)}
                      style={{
                        width: "44px",
                        height: "44px",
                        border: "none",
                        background: "transparent",
                      }}
                    />
                    <span style={{ color: V.ink, flex: 1 }}>
                      Active tint: {tintHex.toUpperCase()}
                    </span>
                    <ActionButton
                      label="Reset wearable tint"
                      disabled={
                        tintHex.toLowerCase() === DEFAULT_WEARABLE_TINT_HEX
                      }
                      onClick={() => setTintHex(DEFAULT_WEARABLE_TINT_HEX)}
                      style={{ minHeight: "44px" }}
                    >
                      RESET
                    </ActionButton>
                  </div>
                </AccordionSection>
              </SurfacePanel>
            );
          })()}

          {/* Texture Slots accordion */}
          {(() => {
            const texExpanded = isAppearanceSectionExpanded({
              sectionId: "textureSlots",
              searchQuery: appearanceSearch.trim(),
              hasMatchingSearchResults: appearanceSearch
                .trim()
                .toLowerCase()
                .includes("texture"),
              manualOverrides: appearanceManualOverrides,
            });
            return (
              <SurfacePanel pad={`0 ${pad}`}>
                <AccordionSection
                  id="texture-slots"
                  title="TEXTURE SLOTS"
                  icon="image"
                  count={APPEARANCE_TEXTURE_SLOTS.length}
                  expanded={texExpanded}
                  testIdPrefix="appearance-section"
                  onToggle={() =>
                    setAppearanceManualOverrides((prev) => ({
                      ...prev,
                      textureSlots: !texExpanded,
                    }))
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    }}
                  >
                    {APPEARANCE_TEXTURE_SLOTS.map((slot) => (
                      <div
                        key={slot.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          minHeight: "44px",
                        }}
                      >
                        <div>
                          <div
                            style={{
                              color: V.ink,
                              ...createTypographyStyle({
                                weight: "500",
                                size: "var(--ktheme-font-size-body, 13px)",
                                lineHeight: "1.2",
                                family: t.font,
                              }),
                            }}
                          >
                            {slot.slot}
                          </div>
                          <div
                            style={{
                              color: V.ink2,
                              ...createTypographyStyle({
                                weight: "400",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1.2",
                                family: t.dfont,
                              }),
                            }}
                          >
                            {slot.name}
                          </div>
                        </div>
                        <ActionButton
                          label={`Pick texture for ${slot.slot}`}
                          onClick={() =>
                            actions.notify(`Pick texture: ${slot.slot}`)
                          }
                          style={{ minHeight: "44px", padding: `0 ${pad}` }}
                        >
                          PICK
                        </ActionButton>
                      </div>
                    ))}
                  </div>
                </AccordionSection>
              </SurfacePanel>
            );
          })()}
        </div>
      )}
    </ScreenContainer>
  );
}
