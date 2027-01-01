import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import {
  isParcelEstateDangerSection,
  isParcelEstateSectionDefaultExpanded,
} from "../theme/declutterContracts.js";
import AccordionSection from "../components/AccordionSection.jsx";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import TogglePillGroup from "../components/TogglePillGroup.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";

const INITIAL_PARCEL_FLAGS = [
  { id: "voice", name: "Voice Chat", ok: true },
  { id: "scripts", name: "Run Scripts", ok: true },
  { id: "fly", name: "Fly Enabled", ok: true },
  { id: "push", name: "Push Restricted", ok: true },
  { id: "safe", name: "Safe Area (No Damage)", ok: true },
  { id: "create", name: "Create Objects", ok: false },
  { id: "terraform", name: "Edit Terrain", ok: false },
];

const INITIAL_REGION_FLAGS = [
  { id: "block_terraform", name: "Block Terraform", ok: false },
  { id: "block_fly", name: "Block Fly", ok: false },
  { id: "allow_damage", name: "Allow Damage", ok: false },
  { id: "restrict_push", name: "Restrict Push", ok: true },
  { id: "allow_resell", name: "Allow Land Resell", ok: true },
  { id: "allow_parcel_changes", name: "Allow Parcel Changes", ok: true },
];

const INITIAL_ESTATE_FLAGS = [
  { id: "public_access", name: "Public Access", ok: true },
  { id: "direct_tp", name: "Allow Direct Teleport", ok: true },
  { id: "block_flyover", name: "Block Flyover", ok: false },
  { id: "allow_voice", name: "Allow Voice Chat", ok: true },
  { id: "deny_anonymous", name: "Deny Unverified Payment", ok: false },
  { id: "deny_age", name: "Deny Age-Unverified", ok: false },
];

const INITIAL_DEBUG_SWITCHES = [
  { id: "disable_scripts", name: "Disable Scripts", ok: false },
  { id: "disable_collisions", name: "Disable Collisions", ok: false },
  { id: "disable_physics", name: "Disable Physics", ok: false },
];

const INITIAL_RETURN_OPTIONS = [
  { id: "scripted_only", name: "Scripted Objects Only", ok: true },
  { id: "others_land", name: "On Others' Land Only", ok: false },
  { id: "all_estate", name: "All Estate Regions", ok: false },
];

const SECTION_IDS = [
  "parcel_prim_capacity",
  "parcel_ownership_access",
  "parcel_rights_flags",
  "parcel_media_stream",
  "parcel_shared_media",
  "estate_region_flags",
  "estate_flags",
  "estate_debug_switches",
  "estate_object_return",
];

function createInitialExpandedMap() {
  const map = {};
  for (const id of SECTION_IDS) {
    map[id] = isParcelEstateSectionDefaultExpanded(id);
  }
  return map;
}

const SECOND_LIFE_BUY_CURRENCY_URL = "https://secondlife.com/my/lindex/buy.php";
const PARCEL_SALE_PRICE = 2500;
const PARCEL_PASS_PRICE = 150;
const PARCEL_PASS_HOURS = 2;

export default function Parcel() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Parcel") || "GENERAL";

  const [expandedSections, setExpandedSections] = useState(
    createInitialExpandedMap
  );
  const toggleSection = (id) => {
    setExpandedSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const [parcelFlags, setParcelFlags] = useState(INITIAL_PARCEL_FLAGS);
  const [parcelFlagsDirty, setParcelFlagsDirty] = useState(false);

  const [regionFlags, setRegionFlags] = useState(INITIAL_REGION_FLAGS);
  const [regionFlagsDirty, setRegionFlagsDirty] = useState(false);

  const [estateFlags, setEstateFlags] = useState(INITIAL_ESTATE_FLAGS);
  const [estateFlagsDirty, setEstateFlagsDirty] = useState(false);

  const [debugSwitches, setDebugSwitches] = useState(INITIAL_DEBUG_SWITCHES);
  const [returnOptions, setReturnOptions] = useState(INITIAL_RETURN_OPTIONS);
  const [returnTarget, setReturnTarget] = useState("");

  const balance =
    typeof state.lindenBalance === "number" ? state.lindenBalance : 4250;
  const [parcelCommerceMode, setParcelCommerceMode] = useState("for_sale");
  const [parcelPurchased, setParcelPurchased] = useState(false);
  const [passActive, setPassActive] = useState(false);

  const openLindeXPortal = () => {
    if (typeof window !== "undefined" && typeof window.open === "function") {
      window.open(
        SECOND_LIFE_BUY_CURRENCY_URL,
        "_blank",
        "noopener,noreferrer"
      );
    }
    actions.notify("Opened official LindeX web portal");
  };

  const openBuyLandDialog = () => {
    const shortfall = Math.max(0, PARCEL_SALE_PRICE - balance);
    if (shortfall > 0) {
      actions.setDialog({
        icon: "alert-triangle",
        kind: "INSUFFICIENT L$ BALANCE",
        title: `Buy Land (L$ ${PARCEL_SALE_PRICE.toLocaleString()})`,
        body: `You need L$ ${shortfall.toLocaleString()} more to purchase this parcel (Available: L$ ${balance.toLocaleString()}).`,
        meta: `Official LindeX portal: ${SECOND_LIFE_BUY_CURRENCY_URL}`,
        buttons: [
          {
            label: "OPEN LINDEX PORTAL",
            primary: true,
            pick: openLindeXPortal,
          },
          { label: "CANCEL", dim: true },
        ],
      });
      return;
    }

    actions.setDialog({
      icon: "map-pin",
      kind: "PARCEL PURCHASE",
      title: `Buy Land for L$ ${PARCEL_SALE_PRICE.toLocaleString()}`,
      body: "Confirm purchase of this 4,096 m² parcel (Land Only). Estate covenant applies upon transfer.",
      meta: `Available Balance: L$ ${balance.toLocaleString()} · After Purchase: L$ ${(
        balance - PARCEL_SALE_PRICE
      ).toLocaleString()}`,
      buttons: [
        {
          label: `CONFIRM BUY LAND (L$ ${PARCEL_SALE_PRICE.toLocaleString()})`,
          primary: true,
          pick: () => {
            actions.setLindenBalance((b) => Math.max(0, b - PARCEL_SALE_PRICE));
            setParcelPurchased(true);
            actions.notify(
              `Land purchase confirmed (L$ ${PARCEL_SALE_PRICE.toLocaleString()})`
            );
          },
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const openBuyPassDialog = () => {
    const shortfall = Math.max(0, PARCEL_PASS_PRICE - balance);
    if (shortfall > 0) {
      actions.setDialog({
        icon: "alert-triangle",
        kind: "INSUFFICIENT L$ BALANCE",
        title: `Buy Parcel Pass (L$ ${PARCEL_PASS_PRICE.toLocaleString()})`,
        body: `You need L$ ${shortfall.toLocaleString()} more to buy a ${PARCEL_PASS_HOURS}h access pass (Available: L$ ${balance.toLocaleString()}).`,
        meta: `Official LindeX portal: ${SECOND_LIFE_BUY_CURRENCY_URL}`,
        buttons: [
          {
            label: "OPEN LINDEX PORTAL",
            primary: true,
            pick: openLindeXPortal,
          },
          { label: "CANCEL", dim: true },
        ],
      });
      return;
    }

    actions.setDialog({
      icon: "key",
      kind: "PARCEL ACCESS PASS",
      title: `Buy Access Pass (L$ ${PARCEL_PASS_PRICE.toLocaleString()})`,
      body: `Grant temporary parcel entry for ${PARCEL_PASS_HOURS} hours via ParcelBuyPass.`,
      meta: `Available Balance: L$ ${balance.toLocaleString()} · After Purchase: L$ ${(
        balance - PARCEL_PASS_PRICE
      ).toLocaleString()}`,
      buttons: [
        {
          label: `CONFIRM BUY PASS (L$ ${PARCEL_PASS_PRICE.toLocaleString()})`,
          primary: true,
          pick: () => {
            actions.setLindenBalance((b) => Math.max(0, b - PARCEL_PASS_PRICE));
            setPassActive(true);
            actions.notify(
              `Parcel pass purchased (L$ ${PARCEL_PASS_PRICE.toLocaleString()} for ${PARCEL_PASS_HOURS}h)`
            );
          },
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const saleStatusLabel = parcelPurchased
    ? "Owned by you"
    : parcelCommerceMode === "for_sale"
      ? `For sale · L$ ${PARCEL_SALE_PRICE.toLocaleString()}`
      : parcelCommerceMode === "pass_enabled"
        ? passActive
          ? `Access pass active (${PARCEL_PASS_HOURS}h)`
          : `Pass required · L$ ${PARCEL_PASS_PRICE.toLocaleString()} / ${PARCEL_PASS_HOURS}h`
        : "Not for sale";

  const parcelAudio = state.parcelAudio || {};
  const [localStreamPlaying, setLocalStreamPlaying] = useState(false);
  const [localStreamUrl, setLocalStreamUrl] = useState(
    "http://stream.sl-radio.net:8000/live"
  );
  const streamUrl =
    parcelAudio.url !== undefined ? parcelAudio.url : localStreamUrl;
  const streamPlaying =
    parcelAudio.status !== undefined
      ? parcelAudio.status === "playing" || parcelAudio.status === "loading"
      : localStreamPlaying;
  const setStreamUrl = (nextUrl) => {
    if (typeof actions.setParcelAudioUrl === "function") {
      actions.setParcelAudioUrl(nextUrl);
    } else {
      setLocalStreamUrl(nextUrl);
    }
  };
  const setStreamPlaying = (nextPlaying) => {
    if (typeof actions.setParcelAudioStatus === "function") {
      actions.setParcelAudioStatus(nextPlaying ? "playing" : "stopped", null);
    } else {
      setLocalStreamPlaying(nextPlaying);
    }
  };
  const [mediaUrl, setMediaUrl] = useState(
    "https://bay-city-builds.example/board"
  );

  const primUsed = 1240;
  const primCap = 1875;
  const primRatio = Math.min(1, primUsed / primCap);

  const activeParcelFlagCount = parcelFlags.filter((f) => f.ok).length;
  const activeRegionFlagCount = regionFlags.filter((f) => f.ok).length;
  const activeEstateFlagCount = estateFlags.filter((f) => f.ok).length;
  const activeDebugCount = debugSwitches.filter((f) => f.ok).length;
  const activeReturnOptionCount = returnOptions.filter((f) => f.ok).length;

  const renderToggleGrid = (items, onToggle, testIdPrefix) => (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
        gap: LK?.gap || "var(--ktheme-gap, 8px)",
      }}
    >
      {items.map((flag) => (
        <KInteractive
          key={flag.id}
          as="button"
          label={`${flag.name}: ${flag.ok ? "Enabled" : "Disabled"}`}
          aria-pressed={flag.ok}
          data-testid={`${testIdPrefix}-${flag.id}`}
          onClick={() => onToggle(flag.id)}
          style={{
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            minHeight: "44px",
            padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
            background: flag.ok ? V.priC || V.surf2 : V.surf2,
            border: "1px solid " + (flag.ok ? V.pri : V.outv),
            borderRadius: V.rs,
            cursor: "pointer",
            textAlign: "left",
          }}
        >
          <Icon
            name={flag.ok ? "check" : "x"}
            size={14}
            style={{ color: flag.ok ? V.ok || V.pri : V.ink2 }}
          />
          <span
            style={{
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1.2",
                family: t.font,
              }),
              color: flag.ok ? V.onpriC || V.ink : V.ink,
            }}
          >
            {flag.name}
          </span>
        </KInteractive>
      ))}
    </div>
  );

  return (
    <ScreenContainer>
      {/* Parcel Hero Card (Primary summary — always expanded per contract) */}
      <SurfacePanel
        accent={V.pri}
        data-testid="parcel-hero-panel"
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
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <Icon name="map-pin" size={24} style={{ color: V.pri }} />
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
                [ENV-01-7720] PARCEL DOMAIN &amp; BOUNDS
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
                Linden Public Park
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
                Da Boom &lt;128, 128, 26&gt; · 4,096 m²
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
            {curSub}
          </span>
        </div>

        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.6",
              family: t.font,
            }),
            color: V.ink2,
          }}
        >
          Historic green public reserve on the continent of Sansara. Open for
          public events, gatherings, and building exploration.
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <ActionButton
            primary
            label="Teleport here"
            onClick={() =>
              actions.teleportToRegion("Da Boom", "<128, 128, 26>")
            }
          >
            <Icon name="zap" size={14} />
            TELEPORT HERE
          </ActionButton>
          <ActionButton
            label="Create landmark"
            onClick={() => actions.saveLandmark("Linden Public Park")}
          >
            <Icon name="star" size={14} />
            LANDMARK
          </ActionButton>
          <ActionButton
            label="Region info"
            onClick={() =>
              actions.notify("Region: Da Boom · Server 2026.09 · Channel Main")
            }
          >
            <Icon name="info" size={14} />
            ABOUT REGION
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* Sub-view: GENERAL */}
      {curSub === "GENERAL" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          {/* Prim / Land Capacity */}
          <SurfacePanel
            accent={V.pri}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="parcel_prim_capacity"
              title="PARCEL PRIM CAPACITY"
              icon="layers"
              expanded={expandedSections.parcel_prim_capacity}
              onToggle={() => toggleSection("parcel_prim_capacity")}
              count={primUsed}
              hasActiveOverride={primRatio >= 0.6}
              activeBadgeText={`${Math.round(primRatio * 100)}%`}
              testIdPrefix="parcel-section"
            >
              <div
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
                      letterSpacing: ".16em",
                      color: V.sec2 || V.pri,
                    }}
                  >
                    [OPS-03-5512] RESOURCE ALLOCATION
                  </div>
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink,
                    }}
                  >
                    {primUsed} / {primCap} prims ({Math.round(primRatio * 100)}
                    %)
                  </span>
                </div>

                {/* Discrete Segmented Chunky Bar Meter */}
                <SegmentedMeter
                  value={primUsed}
                  max={primCap}
                  segments={24}
                  height={12}
                  gap={2}
                  label="Parcel prim capacity"
                  showReadout={false}
                />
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
                  {primCap - primUsed} prims available for rezzing on this
                  parcel.
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    marginTop: "4px",
                  }}
                >
                  {[
                    { label: "OWNER PRIMS", count: 840 },
                    { label: "GROUP PRIMS", count: 320 },
                    { label: "OTHERS PRIMS", count: 80 },
                    { label: "TEMP PRIMS", count: 0 },
                  ].map((p) => (
                    <div
                      key={p.label}
                      style={{
                        padding: `calc(${pad} * 0.65)`,
                        background: V.surf2,
                        borderRadius: V.rs,
                      }}
                    >
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1",
                            family: t.dfont,
                          }),
                          letterSpacing: ".1em",
                          color: V.ink2,
                        }}
                      >
                        {p.label}
                      </div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-medium, 14px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                          color: V.ink,
                          marginTop: "4px",
                        }}
                      >
                        {p.count}
                      </div>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    danger
                    label="Return others' prims"
                    onClick={() =>
                      actions.notify(
                        "Returned 80 unassociated prims to inventory"
                      )
                    }
                  >
                    RETURN OTHERS&apos; PRIMS
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Ownership & Group */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="parcel_ownership_access"
              title="OWNERSHIP & ACCESS"
              icon="shield"
              expanded={expandedSections.parcel_ownership_access}
              onToggle={() => toggleSection("parcel_ownership_access")}
              count={4}
              testIdPrefix="parcel-section"
            >
              <div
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
                    letterSpacing: ".16em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [SEC-02-4190] PARCEL TITLE &amp; ESTATE RECORDS
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  {[
                    { label: "PARCEL OWNER", value: "Governor Linden" },
                    {
                      label: "GROUP DEED",
                      value: "Linden Dept. of Public Works",
                    },
                    {
                      label: "SALE STATUS",
                      value: saleStatusLabel,
                      color:
                        parcelPurchased || passActive
                          ? V.ok || V.pri
                          : parcelCommerceMode === "not_for_sale"
                            ? V.ink
                            : V.pri,
                    },
                    { label: "SNAPSHOT ACCESS", value: "Public allowed" },
                  ].map((field) => (
                    <div key={field.label}>
                      <div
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
                        {field.label}
                      </div>
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-body, 13px)",
                            lineHeight: "1.3",
                            family: t.font,
                          }),
                          color: field.color || V.ink,
                          marginTop: "3px",
                        }}
                      >
                        {field.value}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Dynamic Land Commerce & Access Pass Actions */}
                <div
                  style={{
                    borderTop: "1px solid " + V.outv,
                    paddingTop: "10px",
                    display: "flex",
                    flexDirection: "column",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}
                  >
                    {[
                      { id: "for_sale", label: "FOR SALE" },
                      { id: "pass_enabled", label: "ACCESS PASS" },
                      { id: "not_for_sale", label: "NOT FOR SALE" },
                    ].map((mode) => (
                      <ActionButton
                        key={mode.id}
                        primary={parcelCommerceMode === mode.id}
                        onClick={() => setParcelCommerceMode(mode.id)}
                        aria-label={`Preview ${mode.label.toLowerCase()} state`}
                      >
                        <span>{mode.label}</span>
                      </ActionButton>
                    ))}
                  </div>

                  {parcelCommerceMode === "for_sale" && !parcelPurchased && (
                    <div
                      style={{
                        display: "flex",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        flexWrap: "wrap",
                      }}
                    >
                      <ActionButton
                        primary
                        onClick={openBuyLandDialog}
                        aria-label="Buy Land"
                      >
                        <Icon name="banknote" size={14} />
                        <span>
                          BUY LAND (L$ {PARCEL_SALE_PRICE.toLocaleString()})
                        </span>
                      </ActionButton>
                    </div>
                  )}

                  {parcelCommerceMode === "pass_enabled" && !passActive && (
                    <div
                      style={{
                        display: "flex",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        flexWrap: "wrap",
                      }}
                    >
                      <ActionButton
                        primary
                        onClick={openBuyPassDialog}
                        aria-label="Buy Parcel Pass"
                      >
                        <Icon name="key" size={14} />
                        <span>
                          BUY PASS (L$ {PARCEL_PASS_PRICE.toLocaleString()} ·{" "}
                          {PARCEL_PASS_HOURS}h)
                        </span>
                      </ActionButton>
                    </div>
                  )}
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Parcel Rules & Flags */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="parcel_rights_flags"
              title="RIGHTS & PARCEL FLAGS"
              icon="sliders"
              expanded={expandedSections.parcel_rights_flags}
              onToggle={() => toggleSection("parcel_rights_flags")}
              count={activeParcelFlagCount}
              hasActiveOverride={parcelFlagsDirty}
              activeBadgeText="Modified"
              testIdPrefix="parcel-section"
            >
              <div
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
                    letterSpacing: ".16em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [SEC-03-1204] SIMULATOR PERMISSIONS &amp; FLAGS
                </div>
                {renderToggleGrid(
                  parcelFlags,
                  (flagId) => {
                    setParcelFlags((prev) =>
                      prev.map((f) =>
                        f.id === flagId ? { ...f, ok: !f.ok } : f
                      )
                    );
                    setParcelFlagsDirty(true);
                  },
                  "parcel-flag"
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    primary
                    label="Apply parcel permissions"
                    onClick={() => {
                      setParcelFlagsDirty(false);
                      actions.notify(
                        `Applied ${activeParcelFlagCount} parcel permission flags`
                      );
                    }}
                  >
                    <Icon name="check" size={14} />
                    APPLY PERMISSIONS
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>
        </div>
      )}

      {/* Sub-view: MEDIA */}
      {curSub === "MEDIA" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          {/* Audio / Music Stream (Primary media section — expanded by default) */}
          <SurfacePanel
            accent={V.pri}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="parcel_media_stream"
              title="PARCEL AUDIO STREAM"
              icon="radio"
              expanded={expandedSections.parcel_media_stream}
              onToggle={() => toggleSection("parcel_media_stream")}
              hasActiveOverride={streamPlaying}
              activeBadgeText="Live"
              testIdPrefix="parcel-section"
            >
              <div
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
                      letterSpacing: ".16em",
                      color: V.sec2 || V.pri,
                    }}
                  >
                    [COM-02-1840] SPATIAL AUDIO STREAM
                  </div>
                  <span
                    style={{
                      padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                      background: streamPlaying ? V.ok || V.pri : V.surf2,
                      color: streamPlaying ? V.bg : V.ink2,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".08em",
                    }}
                  >
                    {streamPlaying ? "STREAMING LIVE" : "STOPPED"}
                  </span>
                </div>

                <div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginBottom: "4px",
                    }}
                  >
                    AUDIO URL
                  </div>
                  <FormInput
                    type="text"
                    aria-label="Audio URL"
                    value={streamUrl}
                    onChange={(e) => setStreamUrl(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      height: "36px",
                      padding: `0 ${pad}`,
                      background: V.bg,
                      color: V.ink,
                      border: "1px solid " + V.outv,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                    }}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    flexWrap: "wrap",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  }}
                >
                  <ActionButton
                    primary={!streamPlaying}
                    label={
                      streamPlaying ? "Stop audio stream" : "Play audio stream"
                    }
                    onClick={() => {
                      setStreamPlaying(!streamPlaying);
                      actions.notify(
                        streamPlaying
                          ? "Stream playback stopped"
                          : "Connecting to parcel audio stream..."
                      );
                    }}
                  >
                    <Icon name={streamPlaying ? "pause" : "play"} size={14} />
                    {streamPlaying ? "STOP STREAM" : "PLAY STREAM"}
                  </ActionButton>

                  <div
                    style={{
                      marginLeft: "auto",
                      display: "flex",
                      alignItems: "center",
                      gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    }}
                  >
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
                      VOL:
                    </span>
                    <TogglePillGroup
                      ariaLabel="Audio stream volume"
                      options={["Muted", "25%", "50%", "70%", "100%"].map(
                        (v) => ({
                          value: v,
                          label: v,
                          ariaLabel: `Volume ${v}`,
                        })
                      )}
                      value={state.prefs.volume}
                      onChange={(v) => actions.setPref("volume", v)}
                      compact
                      gap={`calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`}
                      buttonStyle={(_opt, on) => ({
                        padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                        background: on ? V.pri : V.surf2,
                        color: on ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
                        border: "1px solid " + (on ? V.pri : V.outv),
                        borderRadius: V.rs,
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.dfont,
                        }),
                        cursor: "pointer",
                      })}
                    />
                  </div>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Shared Media (MOAP) — Secondary media section, collapsed by default */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="parcel_shared_media"
              title="SHARED MEDIA (MOAP)"
              icon="monitor-play"
              expanded={expandedSections.parcel_shared_media}
              onToggle={() => toggleSection("parcel_shared_media")}
              hasActiveOverride={Boolean(mediaUrl.trim())}
              activeBadgeText="Configured"
              testIdPrefix="parcel-section"
            >
              <div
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
                    letterSpacing: ".16em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [MED-01-3310] SHARED MEDIA &amp; PRIM FACES
                </div>

                <div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginBottom: "4px",
                    }}
                  >
                    MEDIA URL
                  </div>
                  <FormInput
                    type="text"
                    aria-label="Media URL"
                    value={mediaUrl}
                    onChange={(e) => setMediaUrl(e.target.value)}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      height: "36px",
                      padding: `0 ${pad}`,
                      background: V.bg,
                      color: V.ink,
                      border: "1px solid " + V.outv,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                    }}
                  />
                </div>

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
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.3",
                        family: t.font,
                      }),
                      color: V.ink2,
                    }}
                  >
                    Dimensions: 512 × 512 · Texture face 2 · HTML5 WebGL
                  </div>
                  <ActionButton
                    label="Reload media"
                    onClick={() =>
                      actions.notify("Reloaded parcel shared media texture")
                    }
                  >
                    <Icon name="refresh-cw" size={13} />
                    RELOAD MEDIA
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>
        </div>
      )}

      {/* Sub-view: ESTATE (Contract-driven Estate Admin progressive disclosure prototype) */}
      {curSub === "ESTATE" && (
        <div
          data-testid="estate-admin-prototype"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          {/* Region Flags */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="estate_region_flags"
              title="REGION FLAGS & LIMITS"
              icon="globe"
              expanded={expandedSections.estate_region_flags}
              onToggle={() => toggleSection("estate_region_flags")}
              count={activeRegionFlagCount}
              hasActiveOverride={regionFlagsDirty}
              activeBadgeText="Modified"
              testIdPrefix="estate-section"
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {renderToggleGrid(
                  regionFlags,
                  (flagId) => {
                    setRegionFlags((prev) =>
                      prev.map((f) =>
                        f.id === flagId ? { ...f, ok: !f.ok } : f
                      )
                    );
                    setRegionFlagsDirty(true);
                  },
                  "estate-region-flag"
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    primary
                    label="Apply region settings"
                    onClick={() => {
                      setRegionFlagsDirty(false);
                      actions.notify("Applied region settings");
                    }}
                  >
                    <Icon name="check" size={14} />
                    APPLY REGION SETTINGS
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Estate Flags */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="estate_flags"
              title="ESTATE FLAGS & ACCESS"
              icon="shield"
              expanded={expandedSections.estate_flags}
              onToggle={() => toggleSection("estate_flags")}
              count={activeEstateFlagCount}
              hasActiveOverride={estateFlagsDirty}
              activeBadgeText="Modified"
              testIdPrefix="estate-section"
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {renderToggleGrid(
                  estateFlags,
                  (flagId) => {
                    setEstateFlags((prev) =>
                      prev.map((f) =>
                        f.id === flagId ? { ...f, ok: !f.ok } : f
                      )
                    );
                    setEstateFlagsDirty(true);
                  },
                  "estate-flag"
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    primary
                    label="Apply estate settings"
                    onClick={() => {
                      setEstateFlagsDirty(false);
                      actions.notify("Applied estate settings");
                    }}
                  >
                    <Icon name="check" size={14} />
                    APPLY ESTATE SETTINGS
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Debug Kill Switches (Danger Zone — collapsed by default) */}
          <SurfacePanel
            accent={V.err}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="estate_debug_switches"
              title="DEBUG KILL SWITCHES"
              icon="bug"
              danger={isParcelEstateDangerSection("estate_debug_switches")}
              expanded={expandedSections.estate_debug_switches}
              onToggle={() => toggleSection("estate_debug_switches")}
              count={activeDebugCount}
              hasActiveOverride={activeDebugCount > 0}
              activeBadgeText="Active"
              testIdPrefix="estate-section"
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {renderToggleGrid(
                  debugSwitches,
                  (flagId) => {
                    setDebugSwitches((prev) =>
                      prev.map((f) =>
                        f.id === flagId ? { ...f, ok: !f.ok } : f
                      )
                    );
                  },
                  "estate-debug-switch"
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "flex-end",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    danger
                    label="Apply debug switches"
                    onClick={() =>
                      actions.notify(
                        `Applied ${activeDebugCount} simulator debug kill switch(es)`
                      )
                    }
                  >
                    <Icon name="alert-triangle" size={14} />
                    APPLY DEBUG SWITCHES
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>

          {/* Danger Zone: Object Return & Estate Kick (Collapsed by default) */}
          <SurfacePanel
            accent={V.err}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <AccordionSection
              id="estate_object_return"
              title="DANGER ZONE · OBJECT RETURN & KICK"
              icon="alert-triangle"
              danger={isParcelEstateDangerSection("estate_object_return")}
              expanded={expandedSections.estate_object_return}
              onToggle={() => toggleSection("estate_object_return")}
              count={activeReturnOptionCount}
              hasActiveOverride={Boolean(returnTarget.trim())}
              activeBadgeText="Target"
              testIdPrefix="estate-section"
            >
              <div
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
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginBottom: "4px",
                    }}
                  >
                    RESIDENT NAME OR UUID
                  </div>
                  <FormInput
                    type="text"
                    aria-label="Object return resident target"
                    value={returnTarget}
                    onChange={(e) => setReturnTarget(e.target.value)}
                    placeholder="Resident name or UUID..."
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      height: "36px",
                      padding: `0 ${pad}`,
                      background: V.bg,
                      color: V.ink,
                      border: "1px solid " + V.outv,
                      borderRadius: V.rs,
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-small, 12px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                    }}
                  />
                </div>
                {renderToggleGrid(
                  returnOptions,
                  (optId) => {
                    setReturnOptions((prev) =>
                      prev.map((o) =>
                        o.id === optId ? { ...o, ok: !o.ok } : o
                      )
                    );
                  },
                  "estate-return-opt"
                )}
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "flex-end",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    marginTop: "4px",
                  }}
                >
                  <ActionButton
                    danger
                    label="Return resident objects"
                    onClick={() =>
                      actions.notify(
                        returnTarget.trim()
                          ? `Queued object return for ${returnTarget.trim()}`
                          : "Select a resident target before returning objects"
                      )
                    }
                  >
                    <Icon name="trash-2" size={14} />
                    RETURN OBJECTS
                  </ActionButton>
                  <ActionButton
                    danger
                    label="Kick resident from estate"
                    onClick={() =>
                      actions.notify(
                        returnTarget.trim()
                          ? `Requested estate kick for ${returnTarget.trim()}`
                          : "Select a resident target before kicking from estate"
                      )
                    }
                  >
                    <Icon name="alert-triangle" size={14} />
                    KICK FROM ESTATE
                  </ActionButton>
                </div>
              </div>
            </AccordionSection>
          </SurfacePanel>
        </div>
      )}
    </ScreenContainer>
  );
}
