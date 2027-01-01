import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import AccessibleDialogPortal from "../components/AccessibleDialogPortal.jsx";
import { validateCustomPaymentAmount } from "../components/SystemDialog.jsx";

export const PAY_PRICE_HIDE = -1;
export const PAY_PRICE_DEFAULT = -2;
const DEFAULT_FAST_PAY_BUTTONS = [1, 5, 10, 20];

export function resolveObjectPayPrices(payPrices) {
  const defaultPayPrice =
    typeof payPrices?.defaultPayPrice === "number"
      ? payPrices.defaultPayPrice
      : PAY_PRICE_DEFAULT;
  const rawButtons = Array.isArray(payPrices?.buttons)
    ? payPrices.buttons.slice(0, 4)
    : DEFAULT_FAST_PAY_BUTTONS;

  const fastPayButtons = rawButtons
    .map((val, idx) => {
      if (val === PAY_PRICE_HIDE) return null;
      if (val === PAY_PRICE_DEFAULT) return DEFAULT_FAST_PAY_BUTTONS[idx] ?? 1;
      return typeof val === "number" && val > 0 ? val : null;
    })
    .filter((val) => val !== null);

  return {
    allowCustomAmount: defaultPayPrice !== PAY_PRICE_HIDE,
    suggestedCustomAmount: defaultPayPrice > 0 ? defaultPayPrice : null,
    fastPayButtons,
  };
}

function formatNextOwnerPerms(nextPerms) {
  if (!nextPerms) return "No-Mod / No-Copy / No-Trans";
  return [
    nextPerms.mod ? "Mod" : "No-Mod",
    nextPerms.copy ? "Copy" : "No-Copy",
    nextPerms.trans ? "Trans" : "No-Trans",
  ].join(" / ");
}

const NEARBY_OBJECTS = [
  {
    id: "obj-lamp",
    uuid: "7c9a128e-f542-4b21-9963-8a0df4729c11",
    name: "Sunset Lamp v3",
    prims: 4,
    landImpact: 3.2,
    distance: 6,
    bearing: "NE · 45°",
    zDelta: "+0m",
    owner: "Kit Sandalwood",
    creator: "Kit Sandalwood",
    group: "Da Boom Artisans",
    pos: "<128.42, 128.10, 26.50>",
    rot: "<0.0°, 0.0°, 41.2°>",
    scale: "<0.40m, 0.40m, 1.20m>",
    scripted: true,
    scriptsCount: 1,
    cpuTime: "0.021 ms",
    memory: "64 KB",
    channel: "-142",
    perms: { mod: true, copy: true, trans: false },
    nextPerms: { mod: true, copy: true, trans: false },
    physical: false,
    phantom: false,
    temporary: false,
    sale: {
      forSale: true,
      saleType: "Copy",
      price: 150,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: 25,
      buttons: [25, 75, 150, 500],
    },
    icon: "box",
  },
  {
    id: "obj-door",
    uuid: "a18ef402-39bd-49e0-8110-39401bf57aa2",
    name: "Roof Access Door",
    prims: 12,
    landImpact: 8.5,
    distance: 12,
    bearing: "N · 5°",
    zDelta: "+12m",
    owner: "Da Boom Parcel",
    creator: "Governor Linden",
    group: "Linden Public Works",
    pos: "<128.00, 140.00, 38.50>",
    rot: "<0.0°, 0.0°, 0.0°>",
    scale: "<1.20m, 0.15m, 2.40m>",
    scripted: true,
    scriptsCount: 1,
    cpuTime: "0.038 ms",
    memory: "64 KB",
    channel: "0",
    perms: { mod: false, copy: true, trans: false },
    nextPerms: { mod: false, copy: true, trans: false },
    physical: false,
    phantom: false,
    temporary: false,
    sale: {
      forSale: false,
      saleType: "None",
      price: 0,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: PAY_PRICE_DEFAULT,
      buttons: [10, PAY_PRICE_DEFAULT, 50, PAY_PRICE_HIDE],
    },
    icon: "door-closed",
  },
  {
    id: "obj-fountain",
    uuid: "20948bdf-1082-41ce-8381-19ab7401df39",
    name: "Linden Public Particle Fountain",
    prims: 1,
    landImpact: 1.0,
    distance: 14,
    bearing: "ESE · 115°",
    zDelta: "-2m",
    owner: "Linden Department of Public Works",
    creator: "Michael Linden",
    group: "Linden Public Works",
    pos: "<142.10, 118.40, 24.00>",
    rot: "<0.0°, 0.0°, 90.0°>",
    scale: "<2.50m, 2.50m, 0.80m>",
    scripted: true,
    scriptsCount: 1,
    cpuTime: "0.185 ms",
    memory: "64 KB",
    channel: "None",
    perms: { mod: false, copy: false, trans: false },
    nextPerms: { mod: false, copy: false, trans: false },
    physical: false,
    phantom: true,
    temporary: false,
    sale: {
      forSale: false,
      saleType: "None",
      price: 0,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: PAY_PRICE_HIDE,
      buttons: [5, 25, 100, PAY_PRICE_HIDE],
    },
    icon: "sparkles",
  },
  {
    id: "obj-orb",
    uuid: "e4920412-9921-42ab-ba01-729019dfaa55",
    name: "Parcel Security Orb v2",
    prims: 2,
    landImpact: 2.0,
    distance: 22,
    bearing: "SW · 220°",
    zDelta: "+8m",
    owner: "Marlowe Quill",
    creator: "Marlowe Quill",
    group: "Bay City Builders",
    pos: "<112.50, 110.20, 34.00>",
    rot: "<0.0°, 0.0°, 180.0°>",
    scale: "<0.30m, 0.30m, 0.30m>",
    scripted: true,
    scriptsCount: 2,
    cpuTime: "0.142 ms",
    memory: "128 KB",
    channel: "-9901",
    perms: { mod: true, copy: false, trans: false },
    nextPerms: { mod: false, copy: false, trans: false },
    physical: false,
    phantom: true,
    temporary: false,
    sale: {
      forSale: true,
      saleType: "Contents",
      price: 399,
      deliveryFolder: "Received Items / Parcel Security Orb v2",
    },
    payPrices: {
      defaultPayPrice: PAY_PRICE_DEFAULT,
      buttons: [100, 250, 500, 1000],
    },
    icon: "shield-alert",
  },
  {
    id: "obj-chair",
    uuid: "45f920da-7714-469b-8f3a-128472901baa",
    name: "Lounge Chair Deluxe (Mesh)",
    prims: 8,
    landImpact: 4.8,
    distance: 31,
    bearing: "SSW · 195°",
    zDelta: "+1m",
    owner: "Nyx Vaher",
    creator: "Nyx Vaher",
    group: "None",
    pos: "<120.00, 102.50, 27.20>",
    rot: "<0.0°, 0.0°, 30.0°>",
    scale: "<0.90m, 1.40m, 0.85m>",
    scripted: true,
    scriptsCount: 1,
    cpuTime: "0.012 ms",
    memory: "64 KB",
    channel: "-12",
    perms: { mod: true, copy: true, trans: false },
    nextPerms: { mod: true, copy: true, trans: false },
    physical: false,
    phantom: false,
    temporary: false,
    sale: {
      forSale: true,
      saleType: "Original",
      price: 220,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: 50,
      buttons: [20, 50, 100, 250],
    },
    icon: "armchair",
  },
  {
    id: "obj-plat",
    uuid: "b218490a-1142-49da-a213-9038174aa912",
    name: "Rezzing Platform 64m",
    prims: 128,
    landImpact: 128.0,
    distance: 58,
    bearing: "WNW · 295°",
    zDelta: "+45m",
    owner: "Ruth Resident",
    creator: "Ruth Resident",
    group: "Bay City Builders",
    pos: "<70.00, 160.00, 71.00>",
    rot: "<0.0°, 0.0°, 0.0°>",
    scale: "<64.00m, 64.00m, 0.50m>",
    scripted: false,
    scriptsCount: 0,
    cpuTime: "0.000 ms",
    memory: "0 KB",
    channel: "None",
    perms: { mod: true, copy: true, trans: true },
    nextPerms: { mod: true, copy: true, trans: true },
    physical: false,
    phantom: false,
    temporary: false,
    sale: {
      forSale: false,
      saleType: "None",
      price: 0,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: PAY_PRICE_DEFAULT,
      buttons: [
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
      ],
    },
    icon: "layers",
  },
  {
    id: "obj-temp",
    uuid: "98fa1092-4912-411a-8812-781920daeb41",
    name: "Temp Build Alignment Guide",
    prims: 1,
    landImpact: 1.0,
    distance: 64,
    bearing: "NW · 315°",
    zDelta: "+46m",
    owner: "Ruth Resident",
    creator: "Ruth Resident",
    group: "None",
    pos: "<68.00, 164.00, 72.00>",
    rot: "<0.0°, 0.0°, 0.0°>",
    scale: "<1.00m, 1.00m, 1.00m>",
    scripted: false,
    scriptsCount: 0,
    cpuTime: "0.000 ms",
    memory: "0 KB",
    channel: "None",
    perms: { mod: true, copy: true, trans: true },
    nextPerms: { mod: true, copy: true, trans: true },
    physical: false,
    phantom: true,
    temporary: true,
    sale: {
      forSale: false,
      saleType: "None",
      price: 0,
      deliveryFolder: "Objects",
    },
    payPrices: {
      defaultPayPrice: PAY_PRICE_DEFAULT,
      buttons: [
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
        PAY_PRICE_DEFAULT,
      ],
    },
    icon: "trash-2",
  },
];

export default function Objects() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Objects") || "NEARBY";

  const [filter, setFilter] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState(NEARBY_OBJECTS[0].id);
  const [trackedId, setTrackedId] = useState(null);
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [customPayAmount, setCustomPayAmount] = useState("");
  const [customPayError, setCustomPayError] = useState("");
  const [buyModalOpen, setBuyModalOpen] = useState(false);

  const selectedObj =
    NEARBY_OBJECTS.find((o) => o.id === selectedId) || NEARBY_OBJECTS[0];
  const currentBalance =
    typeof state.lindenBalance === "number" ? state.lindenBalance : 4250;
  const resolvedPayPrices = resolveObjectPayPrices(selectedObj.payPrices);
  const saleInfo = selectedObj.sale || {
    forSale: false,
    saleType: "None",
    price: 0,
    deliveryFolder: "Objects",
  };

  const openPayModal = () => {
    setCustomPayAmount(
      resolvedPayPrices.suggestedCustomAmount
        ? String(resolvedPayPrices.suggestedCustomAmount)
        : ""
    );
    setCustomPayError("");
    setPayModalOpen(true);
  };

  const executePayObject = (amount) => {
    if (currentBalance < amount) {
      actions.notify("Insufficient L$ balance");
      return;
    }
    actions.setLindenBalance((b) => Math.max(0, b - amount));
    setPayModalOpen(false);
    setCustomPayError("");
    actions.notify(
      `Paid L$ ${amount.toLocaleString("en-US")} to ${selectedObj.name} (${
        selectedObj.owner
      })`
    );
  };

  const handleCustomPaySubmit = () => {
    const result = validateCustomPaymentAmount(customPayAmount, currentBalance);
    if (!result.valid) {
      setCustomPayError(result.error);
      return;
    }
    executePayObject(result.amount);
  };

  const executeBuyObject = () => {
    if (!saleInfo.forSale) {
      actions.notify(`${selectedObj.name} is not listed for sale`);
      return;
    }
    if (currentBalance < saleInfo.price) {
      actions.notify("Insufficient L$ balance");
      return;
    }
    actions.setLindenBalance((b) => Math.max(0, b - saleInfo.price));
    setBuyModalOpen(false);
    actions.notify(
      `Purchased ${selectedObj.name} (${
        saleInfo.saleType
      }) for L$ ${saleInfo.price.toLocaleString("en-US")} — delivered to ${
        saleInfo.deliveryFolder
      }`
    );
  };

  const filteredObjects = NEARBY_OBJECTS.filter((obj) => {
    if (query.trim()) {
      const q = query.toLowerCase();
      if (
        !obj.name.toLowerCase().includes(q) &&
        !obj.owner.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filter === "SCRIPTED") return obj.scripted;
    if (filter === "PHYSICAL") return obj.physical;
    if (filter === "PHANTOM") return obj.phantom;
    if (filter === "TEMP") return obj.temporary;
    if (filter === "MINE") return obj.owner === "Ruth Resident";
    return true;
  });

  const inspectObject = (obj) => {
    setSelectedId(obj.id);
    actions.setTab("Objects", "INSPECT");
  };

  const toggleTrack = (id, name) => {
    if (trackedId === id) {
      setTrackedId(null);
      actions.notify(`Stopped tracking ${name}`);
    } else {
      setTrackedId(id);
      actions.notify(`Beacon active: Tracking ${name} in-world`);
    }
  };

  return (
    <ScreenContainer>
      {curSub === "NEARBY" && (
        <>
          {/* Summary / Search Header */}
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
                <Icon name="box" size={20} style={{ color: V.pri }} />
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
                    [OPS-04-8921] OBJECT REGISTRATION DIRECTORY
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
                    Nearby Objects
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
                    {NEARBY_OBJECTS.length} objects in draw distance (96m) ·{" "}
                    {NEARBY_OBJECTS.reduce((acc, o) => acc + o.prims, 0)} total
                    prims
                  </div>
                </div>
              </div>

              {/* Search Box */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  padding: `0 ${pad}`,
                  minHeight: "44px",
                }}
              >
                <Icon name="search" size={15} style={{ color: V.ink2 }} />
                <FormInput
                  type="text"
                  placeholder="Filter by name or owner..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  style={{
                    background: "transparent",
                    border: "none",
                    color: V.ink,
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1.4",
                      family: t.font,
                    }),
                    width: "150px",
                  }}
                  aria-label="Filter objects"
                />
                {query && (
                  <ActionButton
                    compact
                    onClick={() => setQuery("")}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: V.ink2,
                      cursor: "pointer",
                      padding: `calc(${pad} * 0.35)`,
                    }}
                    aria-label="Clear filter"
                  >
                    <Icon name="x" size={13} />
                  </ActionButton>
                )}
              </div>
            </div>

            {/* Filter Chips */}
            <div
              style={{
                display: "flex",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                overflowX: "auto",
                paddingBottom: "2px",
              }}
            >
              {["ALL", "SCRIPTED", "MINE", "PHYSICAL", "PHANTOM", "TEMP"].map(
                (f) => {
                  const active = filter === f;
                  return (
                    <ActionButton
                      compact
                      primary={active}
                      key={f}
                      onClick={() => setFilter(f)}
                      style={{
                        minHeight: "36px",
                        padding: `0 ${pad}`,
                        borderRadius: V.rs,
                        background: active ? V.pri : V.surf2,
                        color: active
                          ? ink(V.pri, [V.bg, V.onpri, V.ink])
                          : V.ink2,
                        border: "1px solid " + (active ? V.pri : V.outv),
                        ...createTypographyStyle({
                          weight: "700",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.dfont,
                        }),
                        letterSpacing: ".08em",
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {f}
                    </ActionButton>
                  );
                }
              )}
            </div>
          </SurfacePanel>

          {/* Objects List */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK.gap ?? "8px",
            }}
          >
            {filteredObjects.length === 0 ? (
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
                No nearby objects match your filter.
              </div>
            ) : (
              filteredObjects.map((obj) => {
                const isTracked = trackedId === obj.id;
                return (
                  <SurfacePanel
                    key={obj.id}
                    accent={isTracked ? V.pri : undefined}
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
                            width: "36px",
                            height: "36px",
                            borderRadius: V.rs,
                            background: V.surf2,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            color: obj.scripted ? V.pri : V.ink2,
                            border: "1px solid " + V.outv,
                          }}
                        >
                          <Icon name={obj.icon || "box"} size={18} />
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
                              letterSpacing: ".14em",
                              color: V.sec2 || V.pri,
                            }}
                          >
                            [OBJ-
                            {obj.id
                              .replace("obj-", "")
                              .slice(0, 4)
                              .toUpperCase()}
                            ]
                          </div>
                          <div
                            style={{
                              ...createTypographyStyle({
                                weight: "700",
                                size: "var(--ktheme-font-size-body, 13px)",
                                lineHeight: "1.2",
                                family: t.dfont,
                              }),
                              color: V.ink,
                              marginTop: "1px",
                            }}
                          >
                            {obj.name}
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
                            Owner:{" "}
                            <span style={{ color: V.ink }}>{obj.owner}</span> ·{" "}
                            {obj.prims} prims ({obj.landImpact} LI)
                          </div>
                          <div
                            style={{
                              display: "flex",
                              gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              alignItems: "center",
                              marginTop: "4px",
                              flexWrap: "wrap",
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
                                color: V.ink2,
                                border: "1px solid " + V.outv,
                              }}
                            >
                              {obj.distance}m · {obj.bearing} · {obj.zDelta}
                            </span>
                            {obj.scripted && (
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
                                ⚡ {obj.cpuTime}
                              </span>
                            )}
                            {obj.temporary && (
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
                                  color: V.warn || "#f59e0b",
                                  border: "1px solid " + V.outv,
                                }}
                              >
                                TEMP
                              </span>
                            )}
                            {obj.phantom && (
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
                                PHANTOM
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Distance pill badge */}
                      <span
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1",
                            family: t.mfont,
                          }),
                          color: V.pri,
                          padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                          borderRadius: V.rs,
                          background: V.surf2,
                          border: "1px solid " + V.outv,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {obj.distance}m
                      </span>
                    </div>

                    {/* Action buttons row */}
                    <div
                      style={{
                        display: "flex",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        flexWrap: "wrap",
                        borderTop: "1px solid " + V.outv,
                        paddingTop: "8px",
                      }}
                    >
                      <ActionButton
                        primary
                        onClick={() => actions.notify(`Touched ${obj.name}`)}
                        aria-label={`Touch ${obj.name}`}
                      >
                        <Icon name="hand" size={13} />
                        <span>TOUCH</span>
                      </ActionButton>

                      <ActionButton
                        onClick={() => actions.notify(`Sitting on ${obj.name}`)}
                        aria-label={`Sit on ${obj.name}`}
                      >
                        <Icon name="armchair" size={13} />
                        <span>SIT</span>
                      </ActionButton>

                      <ActionButton
                        onClick={() => inspectObject(obj)}
                        aria-label={`Inspect ${obj.name}`}
                      >
                        <Icon name="info" size={13} />
                        <span>INSPECT</span>
                      </ActionButton>

                      <ActionButton
                        primary={isTracked}
                        onClick={() => toggleTrack(obj.id, obj.name)}
                        aria-label={`Track ${obj.name}`}
                      >
                        <Icon name="radar" size={13} />
                        <span>{isTracked ? "TRACKING" : "TRACK"}</span>
                      </ActionButton>

                      <ActionButton
                        onClick={() =>
                          actions.notify(`Took ${obj.name} to Inventory`)
                        }
                        aria-label={`Take ${obj.name}`}
                      >
                        <Icon name="archive" size={13} />
                        <span>TAKE</span>
                      </ActionButton>

                      {obj.owner === "Ruth Resident" && (
                        <ActionButton
                          danger
                          onClick={() => actions.notify(`Derezzed ${obj.name}`)}
                          aria-label={`Derez ${obj.name}`}
                        >
                          <Icon name="trash-2" size={13} />
                          <span>DEREZ</span>
                        </ActionButton>
                      )}
                    </div>
                  </SurfacePanel>
                );
              })
            )}
          </div>
        </>
      )}

      {curSub === "INSPECT" && (
        <>
          {/* Back button and quick switcher */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <ActionButton
              onClick={() => actions.setTab("Objects", "NEARBY")}
              aria-label="Back to nearby objects"
            >
              <Icon name="arrow-left" size={14} />
              <span>BACK TO NEARBY</span>
            </ActionButton>

            <span
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Inspecting {selectedObj.name}
            </span>
          </div>

          {/* Object Header Card */}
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
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div
                style={{
                  width: "44px",
                  height: "44px",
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
                <Icon name="box" size={24} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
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
                  [ENG-02-3104] PRIM ARCHITECTURE INSPECTOR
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
                  {selectedObj.name}
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.mfont || t.font,
                    }),
                    color: V.ink2,
                    marginTop: "2px",
                    wordBreak: "break-all",
                  }}
                >
                  UUID: {selectedObj.uuid}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                flexWrap: "wrap",
                borderTop: "1px solid " + V.outv,
                paddingTop: "8px",
              }}
            >
              <ActionButton
                primary
                onClick={() => actions.notify(`Touched ${selectedObj.name}`)}
                aria-label={`Touch ${selectedObj.name}`}
              >
                <Icon name="hand" size={13} />
                <span>TOUCH OBJECT</span>
              </ActionButton>

              <ActionButton
                onClick={() => {
                  if (saleInfo.forSale) {
                    setBuyModalOpen(true);
                  } else {
                    actions.notify(`${selectedObj.name} is not for sale`);
                  }
                }}
                disabled={!saleInfo.forSale}
                aria-label={
                  saleInfo.forSale
                    ? `Buy ${selectedObj.name} for L$ ${saleInfo.price}`
                    : `${selectedObj.name} is not for sale`
                }
                data-testid="objects-buy-trigger"
              >
                <Icon name="shopping-bag" size={13} />
                <span>
                  {saleInfo.forSale
                    ? `BUY OBJECT (L$ ${saleInfo.price.toLocaleString(
                        "en-US"
                      )})`
                    : "BUY OBJECT"}
                </span>
              </ActionButton>

              <ActionButton
                onClick={openPayModal}
                aria-label={`Pay ${selectedObj.name}`}
                data-testid="objects-pay-trigger"
              >
                <Icon name="banknote" size={13} />
                <span>PAY L$...</span>
              </ActionButton>

              <ActionButton
                onClick={() =>
                  actions.notify(`${selectedObj.name} — scripts reset`)
                }
                aria-label={`Reset scripts of ${selectedObj.name}`}
              >
                <Icon name="refresh-cw" size={13} />
                <span>RESET SCRIPTS</span>
              </ActionButton>

              <ActionButton
                onClick={() => actions.notify(`Derendered ${selectedObj.name}`)}
                aria-label={`Derender ${selectedObj.name}`}
              >
                <Icon name="eye-off" size={13} />
                <span>DERENDER</span>
              </ActionButton>
            </div>
          </SurfacePanel>

          {/* Details Grid */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: LK.gap ?? "10px",
            }}
          >
            {/* Ownership Card */}
            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div>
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
                  [ENG-02-OWNR]
                </div>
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
                    marginTop: "2px",
                  }}
                >
                  OWNERSHIP &amp; CREATION
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Owner:</span>
                  <span style={{ fontWeight: 600, color: V.ink }}>
                    {selectedObj.owner}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Creator:</span>
                  <span style={{ fontWeight: 600, color: V.ink }}>
                    {selectedObj.creator}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Group:</span>
                  <span style={{ fontWeight: 600, color: V.ink }}>
                    {selectedObj.group}
                  </span>
                </div>
              </div>
            </SurfacePanel>

            {/* Transform & Spatial Card */}
            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div>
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
                  [ENG-02-XFRM]
                </div>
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
                    marginTop: "2px",
                  }}
                >
                  TRANSFORM &amp; GEOMETRY
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Position:</span>
                  <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                    {selectedObj.pos}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Rotation:</span>
                  <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                    {selectedObj.rot}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Scale:</span>
                  <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                    {selectedObj.scale}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Prims / Land Impact:</span>
                  <span style={{ fontWeight: 600, color: V.ink }}>
                    {selectedObj.prims} prims · {selectedObj.landImpact} LI
                  </span>
                </div>
              </div>
            </SurfacePanel>

            {/* Permissions Matrix */}
            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div>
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
                  [ENG-02-PERM]
                </div>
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
                    marginTop: "2px",
                  }}
                >
                  PERMISSIONS MATRIX
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: V.ink2 }}>Your Rights:</span>
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      fontFamily: t.mfont || t.font,
                      fontSize: "var(--ktheme-font-size-micro, 10px)",
                    }}
                  >
                    <span
                      style={{
                        color: selectedObj.perms.mod
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      MOD
                    </span>
                    <span
                      style={{
                        color: selectedObj.perms.copy
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      COPY
                    </span>
                    <span
                      style={{
                        color: selectedObj.perms.trans
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      TRANS
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ color: V.ink2 }}>Next Owner:</span>
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      fontFamily: t.mfont || t.font,
                      fontSize: "var(--ktheme-font-size-micro, 10px)",
                    }}
                  >
                    <span
                      style={{
                        color: selectedObj.nextPerms.mod
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      MOD
                    </span>
                    <span
                      style={{
                        color: selectedObj.nextPerms.copy
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      COPY
                    </span>
                    <span
                      style={{
                        color: selectedObj.nextPerms.trans
                          ? V.ok || "#22c55e"
                          : V.ink2,
                      }}
                    >
                      TRANS
                    </span>
                  </div>
                </div>
              </div>
            </SurfacePanel>

            {/* Script Telemetry Card */}
            <SurfacePanel
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div>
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
                  [ENG-02-LSL]
                </div>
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
                    marginTop: "2px",
                  }}
                >
                  SCRIPT ENGINE &amp; RUNTIME
                </div>
              </div>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Active Scripts:</span>
                  <span style={{ fontWeight: 600, color: V.ink }}>
                    {selectedObj.scriptsCount} running
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                  }}
                >
                  <div
                    style={{ display: "flex", justifyContent: "space-between" }}
                  >
                    <span style={{ color: V.ink2 }}>CPU Frame Time:</span>
                    <span
                      style={{ fontFamily: t.mfont || t.font, color: V.pri }}
                    >
                      {selectedObj.cpuTime}
                    </span>
                  </div>
                  <SegmentedMeter
                    value={Math.round(
                      (parseFloat(selectedObj.cpuTime) || 0.05) * 1000
                    )}
                    max={250}
                    segments={16}
                    height={6}
                    gap={2}
                    label="Script CPU Frame Time"
                  />
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Script Memory:</span>
                  <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                    {selectedObj.memory}
                  </span>
                </div>
                <div
                  style={{ display: "flex", justifyContent: "space-between" }}
                >
                  <span style={{ color: V.ink2 }}>Listen Channel:</span>
                  <span style={{ fontFamily: t.mfont || t.font, color: V.ink }}>
                    {selectedObj.channel}
                  </span>
                </div>
              </div>
            </SurfacePanel>
          </div>
        </>
      )}

      <AccessibleDialogPortal
        isOpen={payModalOpen}
        onClose={() => setPayModalOpen(false)}
        ariaLabelledby="object-pay-modal-title"
        ariaDescribedby="object-pay-modal-desc"
      >
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,.64)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: `calc(${pad} * 1.25)`,
          }}
        >
          <section
            data-testid="object-pay-modal"
            style={{
              width: "100%",
              maxWidth: "460px",
              background: V.surf,
              color: V.ink,
              border: "1px solid " + V.outv,
              borderTop: "2px solid " + V.pri,
              borderRadius: V.rl,
              padding: `calc(${pad} * 1.25)`,
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 1.25)`,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon name="banknote" size={18} style={{ color: V.pri }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  id="object-pay-modal-title"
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
                  Pay {selectedObj.name}
                </div>
                <div
                  id="object-pay-modal-desc"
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
                  Owner: {selectedObj.owner} · Balance: L${" "}
                  {currentBalance.toLocaleString("en-US")}
                </div>
              </div>
            </div>

            {resolvedPayPrices.fastPayButtons.length > 0 && (
              <div
                data-testid="object-pay-fast-buttons"
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {resolvedPayPrices.fastPayButtons.map((amount, idx) => (
                  <ActionButton
                    key={`${amount}-${idx}`}
                    primary={idx === 0}
                    disabled={amount > currentBalance}
                    onClick={() => executePayObject(amount)}
                    data-testid={`object-fast-pay-${amount}`}
                  >
                    <span>PAY L$ {amount.toLocaleString("en-US")}</span>
                  </ActionButton>
                ))}
              </div>
            )}

            {resolvedPayPrices.allowCustomAmount ? (
              <div
                data-testid="object-pay-custom-section"
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  paddingTop: LK?.gap || "var(--ktheme-gap, 8px)",
                  borderTop: "1px solid " + V.outv,
                }}
              >
                <label
                  htmlFor="object-custom-pay-input"
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.2",
                      family: t.font,
                    }),
                    letterSpacing: ".12em",
                    color: V.ink2,
                  }}
                >
                  CUSTOM AMOUNT (L$)
                </label>
                <div
                  style={{
                    display: "flex",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    alignItems: "center",
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <FormInput
                      id="object-custom-pay-input"
                      data-testid="object-custom-pay-input"
                      type="text"
                      inputMode="numeric"
                      aria-label="Custom payment amount in L$"
                      placeholder="Enter L$ amount"
                      value={customPayAmount}
                      onChange={(e) => {
                        setCustomPayAmount(e.target.value);
                        if (customPayError) setCustomPayError("");
                      }}
                      style={{
                        width: "100%",
                        minHeight: "44px",
                        boxSizing: "border-box",
                        background: V.surf2,
                        color: V.ink,
                        border: "1px solid " + V.outv,
                        borderRadius: V.rs,
                        padding: `0 ${pad}`,
                        ...createTypographyStyle({
                          weight: "500",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1.4",
                          family: t.mfont || t.font,
                        }),
                      }}
                    />
                  </div>
                  <ActionButton
                    primary
                    onClick={handleCustomPaySubmit}
                    data-testid="object-custom-pay-submit"
                  >
                    <span>PAY CUSTOM</span>
                  </ActionButton>
                </div>
                {customPayError && (
                  <div
                    role="alert"
                    data-testid="object-custom-pay-error"
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 11px)",
                        lineHeight: "1.3",
                        family: t.font,
                      }),
                      color: V.err || V.warn,
                    }}
                  >
                    {customPayError}
                  </div>
                )}
              </div>
            ) : (
              <div
                data-testid="object-pay-custom-hidden"
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.ink2,
                }}
              >
                Custom amount hidden by object script (PAY_HIDE).
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <ActionButton onClick={() => setPayModalOpen(false)}>
                <span>CANCEL</span>
              </ActionButton>
            </div>
          </section>
        </div>
      </AccessibleDialogPortal>

      <AccessibleDialogPortal
        isOpen={buyModalOpen}
        onClose={() => setBuyModalOpen(false)}
        ariaLabelledby="object-buy-modal-title"
        ariaDescribedby="object-buy-modal-desc"
      >
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            background: "rgba(0,0,0,.64)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: `calc(${pad} * 1.25)`,
          }}
        >
          <section
            data-testid="object-buy-modal"
            style={{
              width: "100%",
              maxWidth: "460px",
              background: V.surf,
              color: V.ink,
              border: "1px solid " + V.outv,
              borderTop: "2px solid " + V.warn,
              borderRadius: V.rl,
              padding: `calc(${pad} * 1.25)`,
              display: "flex",
              flexDirection: "column",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 1.25)`,
              boxSizing: "border-box",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon name="shopping-bag" size={18} style={{ color: V.warn }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  id="object-buy-modal-title"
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
                  Confirm In-World Object Purchase
                </div>
                <div
                  id="object-buy-modal-desc"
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
                  ObjectBuy · explicit confirmation required
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
                padding: pad,
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.outv,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Object</span>
                <span style={{ fontWeight: 600, color: V.ink }}>
                  {selectedObj.name}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Owner</span>
                <span style={{ color: V.ink }}>{selectedObj.owner}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Sale Type</span>
                <span style={{ color: V.ink }}>{saleInfo.saleType}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Next-Owner Perms</span>
                <span style={{ color: V.ink }}>
                  {formatNextOwnerPerms(selectedObj.nextPerms)}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Delivery Folder</span>
                <span style={{ color: V.ink }}>{saleInfo.deliveryFolder}</span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  paddingTop: `calc(${
                    LK?.gap || "var(--ktheme-gap, 8px)"
                  } * 0.75)`,
                  borderTop: "1px solid " + V.outv,
                }}
              >
                <span style={{ color: V.ink2 }}>Price</span>
                <span style={{ fontWeight: 700, color: V.warn }}>
                  L$ {saleInfo.price.toLocaleString("en-US")}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Current Balance</span>
                <span style={{ color: V.ink }}>
                  L$ {currentBalance.toLocaleString("en-US")}
                </span>
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <span style={{ color: V.ink2 }}>Resulting Balance</span>
                <span
                  style={{
                    fontWeight: 600,
                    color:
                      currentBalance >= saleInfo.price
                        ? V.ink
                        : V.err || V.warn,
                  }}
                >
                  {currentBalance >= saleInfo.price
                    ? `L$ ${(currentBalance - saleInfo.price).toLocaleString(
                        "en-US"
                      )}`
                    : "Insufficient L$ balance"}
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                flexWrap: "wrap",
              }}
            >
              <ActionButton onClick={() => setBuyModalOpen(false)}>
                <span>CANCEL</span>
              </ActionButton>
              <ActionButton
                primary
                disabled={currentBalance < saleInfo.price}
                onClick={executeBuyObject}
                data-testid="object-buy-confirm"
              >
                <Icon name="shopping-bag" size={13} />
                <span>
                  BUY OBJECT (L$ {saleInfo.price.toLocaleString("en-US")})
                </span>
              </ActionButton>
            </div>
          </section>
        </div>
      </AccessibleDialogPortal>
    </ScreenContainer>
  );
}
