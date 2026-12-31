import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import {
  LANDMARKS_DATA,
  checkRegionHealth,
  parseSlurl,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import BlockKeypad from "../components/BlockKeypad.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import TeleportRecoverySheet from "../components/TeleportRecoverySheet.jsx";

const TELEPORT_HISTORY = [
  {
    id: "hist-1",
    region: "Da Boom",
    coords: "<128, 128, 26>",
    timestamp: "Current Region",
    duration: "active",
    slurl: "secondlife://Da%20Boom/128/128/26",
  },
  {
    id: "hist-2",
    region: "Bay City — Hollywood",
    coords: "<112, 44, 51>",
    timestamp: "2 hours ago",
    duration: "45 min stay",
    slurl: "secondlife://Bay%20City%20—%20Hollywood/112/44/51",
  },
  {
    id: "hist-3",
    region: "Ahern",
    coords: "<128, 128, 28>",
    timestamp: "Yesterday 18:20",
    duration: "20 min stay",
    slurl: "secondlife://Ahern/128/128/28",
  },
  {
    id: "hist-4",
    region: "Sansara Ridge",
    coords: "<64, 180, 42>",
    timestamp: "3 days ago",
    duration: "1h 10m stay",
    slurl: "secondlife://Sansara%20Ridge/64/180/42",
  },
];

export default function Teleport() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Teleport") || "LANDMARK";

  const [slurlInput, setSlurlInput] = useState("");
  const [category, setCategory] = useState("ALL");
  const [history, setHistory] = useState(TELEPORT_HISTORY);
  const [localLandmarks, setLocalLandmarks] = useState(LANDMARKS_DATA);
  const landmarks = Array.isArray(state?.landmarks)
    ? state.landmarks
    : localLandmarks;
  const [keypadConfig, setKeypadConfig] = useState(null);
  const [showShareMenu, setShowShareMenu] = useState(false);

  const activeRegionName = state.currentRegion?.name || "Da Boom";
  const activeRegionCoords = state.currentRegion?.coords || "<128, 128, 26>";
  const activeSlurl = `secondlife://${encodeURIComponent(
    activeRegionName
  )}/128/128/26`;

  const handleSlurlTeleport = (e) => {
    e?.preventDefault();
    if (!slurlInput.trim()) return;
    const raw = slurlInput.trim();
    const parsed = parseSlurl(raw);
    if (parsed) {
      actions.teleportToRegion(parsed.regionName, parsed.coords);
    } else {
      actions.teleportToRegion(raw);
    }
  };

  const openCoordKeypad = () => {
    setKeypadConfig({
      title: "SIM COORDINATE VECTOR",
      subtitle: "Enter X, Y, or Z vector coordinates (e.g. 128)",
      systemCode: "NAV-01-COORD",
      initialValue: "128",
      unit: "<XYZ>",
      unitPosition: "suffix",
      presets: [64, 128, 192, 256],
      max: 512,
      onConfirm: (val) => {
        setSlurlInput((prev) =>
          prev ? `${prev}/${val}` : `secondlife://Da%20Boom/${val}/${val}/26`
        );
        actions.notify(`Coordinate vector set: ${val}`);
        setKeypadConfig(null);
      },
      onCancel: () => setKeypadConfig(null),
    });
  };

  const triggerTeleport = (regionName, coords) => {
    actions.teleportToRegion(regionName, coords);
  };

  const togglePin = (lmId) => {
    if (actions?.toggleLandmarkPin) {
      actions.toggleLandmarkPin(lmId);
    } else {
      setLocalLandmarks((prev) =>
        prev.map((lm) => (lm.id === lmId ? { ...lm, pinned: !lm.pinned } : lm))
      );
    }
  };

  const categories = [
    "ALL",
    "Favorites",
    "Build Sites",
    "Social",
    "Nature",
    "Clubs",
  ];

  const filteredLandmarks = landmarks.filter(
    (lm) => category === "ALL" || lm.category === category
  );

  return (
    <ScreenContainer>
      {/* SLURL Teleport Resolver Bar */}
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
            <Icon name="zap" size={20} style={{ color: V.pri }} />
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
                [NAV-01-8012] SPATIAL COORDINATE BEACONS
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
                Places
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
                Current region:{" "}
                <span style={{ color: V.ink, fontWeight: 600 }}>
                  {state.currentRegion?.name || "Da Boom"}{" "}
                  {state.currentRegion?.coords || "<128, 128, 26>"}
                </span>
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
              onClick={() => actions.teleportHome()}
              aria-label="Teleport home"
            >
              <Icon name="home" size={13} />
              <span>TELEPORT HOME</span>
            </ActionButton>

            <ActionButton
              onClick={() =>
                actions.setHomeRegion(
                  state.currentRegion?.name || "Da Boom",
                  state.currentRegion?.coords || "<128, 128, 26>"
                )
              }
              aria-label="Set home here"
            >
              <Icon name="map-pin" size={13} />
              <span>SET HOME HERE</span>
            </ActionButton>

            <ActionButton
              data-testid="places-share-button"
              onClick={() => setShowShareMenu((v) => !v)}
              aria-label="Share SLURL or QR"
            >
              <Icon name="share-2" size={13} />
              <span>SHARE</span>
            </ActionButton>
          </div>
        </div>

        {showShareMenu && (
          <div
            role="dialog"
            aria-label="Share place"
            data-testid="places-share-menu"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              padding: pad,
              borderRadius: V.rs,
              background: V.surf2,
              border: "1px solid " + V.outv,
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <ActionButton
                compact
                onClick={() => {
                  actions.notify(`Copied SLURL: ${activeSlurl}`);
                  setShowShareMenu(false);
                }}
                aria-label="Copy SLURL"
              >
                <Icon name="copy" size={13} />
                <span>COPY SLURL</span>
              </ActionButton>
              <ActionButton
                compact
                onClick={() => {
                  actions.notify(
                    `Showing QR for ${activeRegionName} ${activeRegionCoords}`
                  );
                  setShowShareMenu(false);
                }}
                aria-label="Show QR"
              >
                <Icon name="qr-code" size={13} />
                <span>SHOW QR</span>
              </ActionButton>
              <ActionButton
                compact
                onClick={() => {
                  actions.notify("Opened QR scanner");
                  setShowShareMenu(false);
                }}
                aria-label="Scan QR"
              >
                <Icon name="scan-line" size={13} />
                <span>SCAN QR</span>
              </ActionButton>
            </div>
            <ActionButton
              compact
              onClick={() => setShowShareMenu(false)}
              aria-label="Close share menu"
            >
              <Icon name="x" size={13} />
            </ActionButton>
          </div>
        )}

        {/* SLURL Input Bar */}
        <form
          onSubmit={handleSlurlTeleport}
          style={{
            display: "flex",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              flex: 1,
              minWidth: "220px",
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              background: V.surf2,
              padding: `0 ${pad}`,
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              minHeight: "44px",
            }}
          >
            <Icon name="link" size={15} style={{ color: V.ink2 }} />
            <FormInput
              type="text"
              placeholder="Enter SLURL (e.g. secondlife://Hollywood/112/44/51) or region..."
              value={slurlInput}
              onChange={(e) => setSlurlInput(e.target.value)}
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
              aria-label="SLURL input"
            />
            {slurlInput && (
              <ActionButton
                compact
                type="button"
                onClick={() => setSlurlInput("")}
                style={{
                  background: "transparent",
                  border: "none",
                  color: V.ink2,
                  cursor: "pointer",
                }}
                aria-label="Clear input"
              >
                <Icon name="x" size={13} />
              </ActionButton>
            )}
          </div>

          <ActionButton
            type="button"
            onClick={openCoordKeypad}
            aria-label="Open coordinate numeric keypad"
          >
            <Icon name="grid" size={13} />
            <span>KEYPAD COORDS</span>
          </ActionButton>

          <ActionButton primary type="submit" aria-label="Teleport to SLURL">
            <Icon name="send" size={13} />
            <span>RESOLVE &amp; TELEPORT</span>
          </ActionButton>
        </form>
      </SurfacePanel>

      {/* Teleport Error Recovery Sheet */}
      <TeleportRecoverySheet />

      {/* LANDMARK SUB-VIEW */}
      {curSub === "LANDMARK" && (
        <>
          {/* Category Pills */}
          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              overflowX: "auto",
              paddingBottom: "2px",
            }}
          >
            {categories.map((cat) => {
              const active = category === cat;
              return (
                <ActionButton
                  compact
                  primary={active}
                  key={cat}
                  onClick={() => setCategory(cat)}
                  style={{
                    minHeight: "36px",
                    padding: `0 ${pad}`,
                    borderRadius: V.rs,
                    background: active ? V.pri : V.surf2,
                    color: active ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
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
                  {cat.toUpperCase()}
                </ActionButton>
              );
            })}
          </div>

          {/* Landmarks List */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK.gap ?? "8px",
            }}
          >
            {filteredLandmarks.map((lm) => {
              const health = checkRegionHealth(lm.region, lm.coords);
              const statusColor =
                health.status === "offline"
                  ? V.err
                  : health.status === "full"
                    ? V.warn || V.err
                    : V.ok || V.pri;
              const statusLabel =
                health.status === "offline"
                  ? "OFFLINE"
                  : health.status === "full"
                    ? "FULL"
                    : "ONLINE";

              return (
                <SurfacePanel
                  key={lm.id}
                  accent={lm.pinned ? V.pri : undefined}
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
                          color: V.pri,
                          border: "1px solid " + V.outv,
                        }}
                      >
                        <Icon name="map-pin" size={18} />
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
                          [NAV-01-LMK]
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
                          {lm.name}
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
                          {lm.region} {lm.coords} · {lm.notes}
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
                                family: t.mfont || t.font,
                              }),
                              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              background: V.surf2,
                              color: V.ink2,
                              border: "1px solid " + V.outv,
                            }}
                          >
                            {lm.maturity}
                          </span>
                          <span
                            style={{
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              background: V.surf2,
                              color: V.pri,
                              border: "1px solid " + V.outv,
                            }}
                          >
                            👥 {lm.avatars} in region
                          </span>
                          <span
                            data-testid={`region-status-${lm.id}`}
                            style={{
                              ...createTypographyStyle({
                                weight: "700",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.mfont || t.font,
                              }),
                              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                              borderRadius: V.rs,
                              background: V.surf2,
                              color: statusColor,
                              border: "1px solid " + statusColor,
                              letterSpacing: ".08em",
                            }}
                          >
                            {statusLabel}
                          </span>
                        </div>
                      </div>
                    </div>

                    <ActionButton
                      compact
                      onClick={() => togglePin(lm.id)}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: lm.pinned ? V.pri : V.ink2,
                        cursor: "pointer",
                        padding: `calc(${pad} * 0.35)`,
                      }}
                      aria-label={lm.pinned ? "Unpin landmark" : "Pin landmark"}
                    >
                      <Icon name="pin" size={16} />
                    </ActionButton>
                  </div>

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
                      onClick={() => triggerTeleport(lm.region, lm.coords)}
                      aria-label={`Teleport to ${lm.name}`}
                    >
                      <Icon name="zap" size={13} />
                      <span>TELEPORT</span>
                    </ActionButton>

                    <ActionButton
                      onClick={() => {
                        actions.notify(`Viewing ${lm.region} on World Map`);
                        actions.setScreen("Map");
                      }}
                      aria-label={`Show ${lm.name} on map`}
                    >
                      <Icon name="map" size={13} />
                      <span>SHOW ON MAP</span>
                    </ActionButton>

                    <ActionButton
                      onClick={() =>
                        actions.notify(`Copied SLURL: ${lm.slurl}`)
                      }
                      aria-label="Copy SLURL"
                    >
                      <Icon name="copy" size={13} />
                      <span>COPY SLURL</span>
                    </ActionButton>
                  </div>
                </SurfacePanel>
              );
            })}
          </div>
        </>
      )}

      {/* HISTORY SUB-VIEW */}
      {curSub === "HISTORY" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "8px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: `0 calc(${pad} * 0.35)`,
            }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                color: V.ink2,
                letterSpacing: ".08em",
              }}
            >
              RECENT TELEPORT LOCATIONS ({history.length})
            </span>
            <ActionButton
              onClick={() => {
                setHistory([]);
                actions.notify("Teleport history cleared");
              }}
              aria-label="Clear teleport history"
            >
              <Icon name="trash-2" size={12} />
              <span>CLEAR HISTORY</span>
            </ActionButton>
          </div>

          {history.length === 0 ? (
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
              Teleport history is empty.
            </div>
          ) : (
            history.map((h) => (
              <SurfacePanel
                key={h.id}
                accent={h.timestamp === "Current Region" ? V.pri : undefined}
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
                      color: V.pri,
                      border: "1px solid " + V.outv,
                    }}
                  >
                    <Icon name="history" size={18} />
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
                      [NAV-01-HIST]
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
                      {h.region}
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
                      {h.coords} · {h.timestamp} ({h.duration})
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
                    onClick={() => triggerTeleport(h.region, h.coords)}
                    aria-label={`Teleport to ${h.region}`}
                  >
                    <Icon name="zap" size={13} />
                    <span>TELEPORT</span>
                  </ActionButton>
                </div>
              </SurfacePanel>
            ))
          )}
        </div>
      )}

      {/* Block-Matrix Numeric Keypad Modal */}
      {keypadConfig && <BlockKeypad {...keypadConfig} />}
    </ScreenContainer>
  );
}
