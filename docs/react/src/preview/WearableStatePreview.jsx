import { useMemo, useState } from "react";
import wearableContract from "../../../wearable-component-states.v1.json";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { PALETTES } from "../theme/palettes.js";

const LTR_SAMPLES = {
  peerName: "Aria Chen",
  "avatar.displayName": "Kaelen Vance",
  activeRoutineName: "Morning Grid",
  "routine.name": "Evening Studio",
  regionName: "Caledon Oxbridge",
  senderName: "Nova Lin",
  outfitName: "Formal Cobalt",
};

const FRESHNESS_MODE_AGES = {
  fresh: { label: "Fresh (12s)", ageText: "12s" },
  aging: { label: "Aging (2m)", ageText: "2m" },
  stale: { label: "Stale (12m)", ageText: "12m" },
  empty: { label: "Empty", ageText: null },
};

function formatCueLabel(tier, ageText) {
  if (!tier) return "";
  return tier.cueLabel.replace("{age}", ageText || "0s");
}

function formatThresholdRange(tier) {
  const minSec = Math.round(tier.minAgeMs / 1000);
  if (tier.maxAgeMs === null) {
    return `>= ${Math.round(minSec / 60)}m`;
  }
  const maxSec = Math.round(tier.maxAgeMs / 1000);
  if (maxSec < 120) {
    return `${minSec}s–${maxSec}s`;
  }
  return `${Math.round(minSec / 60)}m–${Math.round(maxSec / 60)}m`;
}

function IsolatedDynamicName({ value, slot }) {
  return (
    <bdi
      data-bidi-slot={slot}
      style={{
        unicodeBidi: "isolate",
        fontWeight: 600,
      }}
    >
      {value}
    </bdi>
  );
}

export default function WearableStatePreview() {
  const { state } = useApp();
  const { V, t } = useTheme();

  const [isConnected, setIsConnected] = useState(true);
  const [snapshotMode, setSnapshotMode] = useState("fresh");
  const [bidiMode, setBidiMode] = useState("ltr");
  const [selectedScreen, setSelectedScreen] = useState("Overview");

  const screens = wearableContract.connectionStates.screens;
  const tiers = wearableContract.snapshotFreshness.tiers;
  const emptyStates = wearableContract.snapshotFreshness.emptyStates;
  const roles = wearableContract.semanticActionTokens.roles;
  const bidiSlots = wearableContract.bidiIsolation.slots;

  const activeScreenRule = useMemo(
    () => screens.find((s) => s.screen === selectedScreen) || screens[0],
    [screens, selectedScreen]
  );

  const activeTier = useMemo(
    () => tiers.find((item) => item.tier === snapshotMode) || null,
    [tiers, snapshotMode]
  );

  const slotValues = useMemo(() => {
    const map = {};
    for (const entry of bidiSlots) {
      map[entry.slot] =
        bidiMode === "mixed"
          ? entry.sampleMixedScript
          : LTR_SAMPLES[entry.slot] || entry.sampleMixedScript;
    }
    return map;
  }, [bidiSlots, bidiMode]);

  const paletteName = PALETTES[state.palette]?.name || state.palette;
  const offlineGated =
    !isConnected && activeScreenRule.disableMutationsWhenOffline;
  const showOfflineBanner =
    !isConnected && activeScreenRule.showDisconnectedHintWhenOffline;

  const resolveRoleColors = (roleKey) => {
    const def = roles[roleKey] || roles.positive;
    return {
      bg: V[def.containerToken] || V.ok,
      fg: V[def.contentToken] || V.onok,
    };
  };

  const pillStyle = (active) => ({
    padding: "6px 10px",
    minHeight: "34px",
    border: "1px solid " + (active ? V.pri : V.outv),
    borderRadius: V.rs,
    background: active ? V.pri : V.bg,
    color: active ? V.onpri : V.ink,
    fontFamily: t.font,
    fontSize: "var(--ktheme-font-size-micro, 11px)",
    fontWeight: active ? 700 : 500,
    cursor: "pointer",
    lineHeight: 1.2,
  });

  const cardStyle = {
    border: "1px solid " + V.outv,
    borderRadius: V.rl,
    background: V.surf,
    padding: "14px",
    display: "flex",
    flexDirection: "column",
    gap: "12px",
    minWidth: 0,
  };

  const watchBezelStyle = {
    width: "240px",
    height: "240px",
    borderRadius: "50%",
    border: "2px solid " + V.outv,
    background: V.bg,
    color: V.ink,
    padding: "24px 20px",
    margin: "0 auto",
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    textAlign: "center",
    overflow: "hidden",
    flexShrink: 0,
  };

  const actionButtonStyle = (roleKey, disabled) => {
    const colors = resolveRoleColors(roleKey);
    return {
      padding: "6px 12px",
      minHeight: "32px",
      borderRadius: "999px",
      border: "1px solid " + (disabled ? V.outv : colors.bg),
      background: disabled ? V.surf2 : colors.bg,
      color: disabled ? V.ink2 : colors.fg,
      fontFamily: t.font,
      fontSize: "var(--ktheme-font-size-micro, 11px)",
      fontWeight: 700,
      cursor: disabled ? "not-allowed" : "pointer",
      opacity: disabled ? 0.65 : 1,
      maxWidth: "100%",
    };
  };

  const renderFreshnessPill = (surface) => {
    if (!activeTier) return null;
    const bg = V[activeTier.statusToken] || V.ok;
    const fg = V[activeTier.onStatusToken] || V.onok;
    const ageText = FRESHNESS_MODE_AGES[snapshotMode]?.ageText || "0s";
    return (
      <span
        data-testid={`wear-freshness-${surface.toLowerCase()}`}
        style={{
          display: "inline-flex",
          alignItems: "center",
          padding: "2px 8px",
          borderRadius: "999px",
          background: bg,
          color: fg,
          fontSize: "var(--ktheme-font-size-micro, 10px)",
          fontWeight: 700,
          lineHeight: 1.3,
          maxWidth: "100%",
        }}
      >
        {formatCueLabel(activeTier, ageText)}
      </span>
    );
  };

  const renderWatchScreenBody = () => {
    if (selectedScreen === "Overview") {
      if (snapshotMode === "empty") {
        const empty = emptyStates.Overview;
        return (
          <>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-small, 12px)",
                fontWeight: 700,
                color: V.ink,
              }}
            >
              {empty.headline}
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                color: V.ink2,
                lineHeight: 1.3,
              }}
            >
              {empty.body}
            </div>
            <button
              type="button"
              disabled={offlineGated}
              style={actionButtonStyle("positive", offlineGated)}
            >
              {empty.primaryAction}
            </button>
          </>
        );
      }
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              color: V.ink,
            }}
          >
            <IsolatedDynamicName
              slot="regionName"
              value={slotValues.regionName}
            />
          </div>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              color: V.ink2,
            }}
          >
            Routine:{" "}
            <IsolatedDynamicName
              slot="activeRoutineName"
              value={slotValues.activeRoutineName}
            />
          </div>
          {renderFreshnessPill("Overview")}
          <button
            type="button"
            disabled={offlineGated}
            data-semantic-role="voiceLive"
            style={actionButtonStyle("voiceLive", offlineGated)}
          >
            Voice Live
          </button>
        </>
      );
    }

    if (selectedScreen === "IM Reply" || selectedScreen === "IM Thread") {
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink,
            }}
          >
            To:{" "}
            <IsolatedDynamicName slot="peerName" value={slotValues.peerName} />
          </div>
          {selectedScreen === "IM Thread" ? (
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                color: V.ink2,
              }}
            >
              From:{" "}
              <IsolatedDynamicName
                slot="senderName"
                value={slotValues.senderName}
              />
            </div>
          ) : null}
          <button
            type="button"
            disabled={offlineGated}
            data-semantic-role="confirm"
            style={actionButtonStyle("confirm", offlineGated)}
          >
            Send Reply
          </button>
        </>
      );
    }

    if (selectedScreen === "Radar") {
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink,
            }}
          >
            <IsolatedDynamicName
              slot="avatar.displayName"
              value={slotValues["avatar.displayName"]}
            />
          </div>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              color: V.ink2,
            }}
          >
            14m away
          </div>
          <button
            type="button"
            disabled={offlineGated}
            data-semantic-role="positive"
            style={actionButtonStyle("positive", offlineGated)}
          >
            Offer TP
          </button>
        </>
      );
    }

    if (selectedScreen === "Offers") {
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink,
            }}
          >
            Offer:{" "}
            <IsolatedDynamicName
              slot="senderName"
              value={slotValues.senderName}
            />
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <button
              type="button"
              disabled={offlineGated}
              data-semantic-role="confirm"
              style={actionButtonStyle("confirm", offlineGated)}
            >
              Accept
            </button>
            <button
              type="button"
              disabled={offlineGated}
              style={{
                padding: "6px 10px",
                minHeight: "32px",
                borderRadius: "999px",
                border: "1px solid " + V.outv,
                background: V.surf2,
                color: offlineGated ? V.ink2 : V.ink,
                fontFamily: t.font,
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                fontWeight: 600,
                cursor: offlineGated ? "not-allowed" : "pointer",
                opacity: offlineGated ? 0.65 : 1,
              }}
            >
              Decline
            </button>
          </div>
        </>
      );
    }

    if (selectedScreen === "Outfits") {
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink,
            }}
          >
            <IsolatedDynamicName
              slot="outfitName"
              value={slotValues.outfitName}
            />
          </div>
          <button
            type="button"
            disabled={offlineGated}
            data-semantic-role="active"
            style={actionButtonStyle("active", offlineGated)}
          >
            Active Outfit
          </button>
        </>
      );
    }

    if (selectedScreen === "Routines") {
      return (
        <>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink,
            }}
          >
            <IsolatedDynamicName
              slot="routine.name"
              value={slotValues["routine.name"]}
            />
          </div>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              color: V.ink2,
            }}
          >
            Active:{" "}
            <IsolatedDynamicName
              slot="activeRoutineName"
              value={slotValues.activeRoutineName}
            />
          </div>
          <button
            type="button"
            disabled={offlineGated}
            data-semantic-role="confirm"
            style={actionButtonStyle("confirm", offlineGated)}
          >
            Run Routine
          </button>
        </>
      );
    }

    return (
      <>
        <div
          style={{
            fontSize: "var(--ktheme-font-size-micro, 11px)",
            color: V.ink2,
          }}
        >
          Remote Snapshot Ready
        </div>
        <button
          type="button"
          disabled={offlineGated}
          data-semantic-role="positive"
          style={actionButtonStyle("positive", offlineGated)}
        >
          Capture
        </button>
      </>
    );
  };

  return (
    <section
      aria-label="Wearable State Contract Reference Preview"
      data-testid="wearable-state-preview"
      style={{
        width: "100%",
        height: "100%",
        overflowY: "auto",
        padding: "16px",
        boxSizing: "border-box",
        background: V.bg,
        color: V.ink,
        fontFamily: t.font,
        display: "flex",
        flexDirection: "column",
        gap: "16px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "8px",
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: "var(--ktheme-font-size-large, 16px)",
              fontWeight: 700,
              color: V.ink,
            }}
          >
            Wearable Companion State Contract Preview
          </h2>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              color: V.ink2,
            }}
          >
            Palette: <strong>{paletteName}</strong> · Model:{" "}
            <code>{wearableContract.connectionStates.companionModel}</code> ·
            Contract: <code>{wearableContract.id}</code>
          </div>
        </div>
      </div>

      {/* Interactive State Controls */}
      <div style={cardStyle}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: V.ink2,
              }}
            >
              Phone Link (isConnected)
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                aria-pressed={isConnected}
                onClick={() => setIsConnected(true)}
                style={pillStyle(isConnected)}
              >
                Connected
              </button>
              <button
                type="button"
                aria-pressed={!isConnected}
                onClick={() => setIsConnected(false)}
                style={pillStyle(!isConnected)}
              >
                Offline
              </button>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: V.ink2,
              }}
            >
              Snapshot Freshness (updatedAtMs)
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {Object.entries(FRESHNESS_MODE_AGES).map(([key, meta]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={snapshotMode === key}
                  onClick={() => setSnapshotMode(key)}
                  style={pillStyle(snapshotMode === key)}
                >
                  {meta.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: V.ink2,
              }}
            >
              Dynamic Name BiDi Mode
            </div>
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              <button
                type="button"
                aria-pressed={bidiMode === "ltr"}
                onClick={() => setBidiMode("ltr")}
                style={pillStyle(bidiMode === "ltr")}
              >
                LTR Names
              </button>
              <button
                type="button"
                aria-pressed={bidiMode === "mixed"}
                onClick={() => setBidiMode("mixed")}
                style={pillStyle(bidiMode === "mixed")}
              >
                Mixed RTL/LTR
              </button>
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: V.ink2,
            }}
          >
            Companion Sub-Screens ({screens.length})
          </div>
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            {screens.map((s) => (
              <button
                key={s.screen}
                type="button"
                aria-pressed={selectedScreen === s.screen}
                onClick={() => setSelectedScreen(s.screen)}
                style={pillStyle(selectedScreen === s.screen)}
              >
                {s.screen}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Watch Face Previews: Companion Screen + Tile */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
          gap: "16px",
        }}
      >
        <div style={cardStyle}>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              fontWeight: 700,
              color: V.ink,
            }}
          >
            Watch Screen · {selectedScreen}
          </div>

          <div
            style={watchBezelStyle}
            data-testid="wear-watch-screen-bezel"
            aria-label={`Wear OS ${selectedScreen} watch preview`}
          >
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: V.ink2,
              }}
            >
              {selectedScreen}
            </div>

            {showOfflineBanner ? (
              <div
                role="status"
                data-testid="wear-disconnected-banner"
                style={{
                  padding: "3px 8px",
                  borderRadius: V.rs,
                  background: V[activeScreenRule.offlineBannerToken] || V.warn,
                  color: V[activeScreenRule.offlineBannerOnToken] || V.onwarn,
                  fontSize: "var(--ktheme-font-size-micro, 10px)",
                  fontWeight: 700,
                  lineHeight: 1.25,
                }}
              >
                {wearableContract.connectionStates.disconnectedBannerCopy}
              </div>
            ) : null}

            {renderWatchScreenBody()}
          </div>

          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink2,
            }}
          >
            Gated controls:{" "}
            <code>{activeScreenRule.mutatingControls.join(", ")}</code> (
            {offlineGated ? "Disabled offline" : "Interactive"})
          </div>
        </div>

        <div style={cardStyle}>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              fontWeight: 700,
              color: V.ink,
            }}
          >
            Wear Tile · Presence Snapshot
          </div>

          <div
            style={watchBezelStyle}
            data-testid="wear-tile-bezel"
            aria-label="Wear OS Tile preview"
          >
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 10px)",
                fontWeight: 700,
                letterSpacing: "0.12em",
                textTransform: "uppercase",
                color: V.ink2,
              }}
            >
              Linkpoint Tile
            </div>

            {snapshotMode === "empty" ? (
              <>
                <div
                  style={{
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    fontWeight: 700,
                    color: V.ink,
                  }}
                >
                  {emptyStates.Tile.headline}
                </div>
                <div
                  style={{
                    fontSize: "var(--ktheme-font-size-micro, 10px)",
                    color: V.ink2,
                  }}
                >
                  {emptyStates.Tile.body}
                </div>
              </>
            ) : (
              <>
                <div
                  style={{
                    fontSize: "var(--ktheme-font-size-small, 12px)",
                    color: V.ink,
                  }}
                >
                  <IsolatedDynamicName
                    slot="regionName"
                    value={slotValues.regionName}
                  />
                </div>
                {renderFreshnessPill("Tile")}
                {!isConnected ? (
                  <span
                    style={{
                      fontSize: "var(--ktheme-font-size-micro, 10px)",
                      color: V.warn,
                      fontWeight: 600,
                    }}
                  >
                    Offline cache
                  </span>
                ) : null}
              </>
            )}
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "6px",
              fontSize: "var(--ktheme-font-size-micro, 10px)",
              color: V.ink2,
            }}
          >
            {tiers.map((tier) => (
              <span
                key={tier.tier}
                style={{
                  padding: "2px 6px",
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  background: V.bg,
                }}
              >
                <strong>{tier.tier}</strong> ({formatThresholdRange(tier)})
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Semantic Action Tokens + BiDi Isolation Registry */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: "16px",
        }}
      >
        <div style={cardStyle}>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              fontWeight: 700,
              color: V.ink,
            }}
          >
            Semantic Action Token Roles (&gt;={" "}
            {wearableContract.semanticActionTokens.minTextContrastRatio}:1)
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {Object.entries(roles).map(([roleName, def]) => {
              const bg = V[def.containerToken] || V.ok;
              const fg = V[def.contentToken] || V.onok;
              return (
                <div
                  key={roleName}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "10px",
                    padding: "8px 10px",
                    borderRadius: V.rs,
                    border: "1px solid " + V.outv,
                    background: V.bg,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "var(--ktheme-font-size-small, 12px)",
                        fontWeight: 700,
                        color: V.ink,
                      }}
                    >
                      {roleName} / {def.onRoleName}
                    </div>
                    <div
                      style={{
                        fontSize: "var(--ktheme-font-size-micro, 10px)",
                        color: V.ink2,
                      }}
                    >
                      {def.containerToken} / {def.contentToken} ·{" "}
                      {def.voiceOnly ? "Voice-Only" : "Non-Voice Actions"}
                    </div>
                  </div>
                  <span
                    style={{
                      padding: "4px 10px",
                      borderRadius: "999px",
                      background: bg,
                      color: fg,
                      fontSize: "var(--ktheme-font-size-micro, 11px)",
                      fontWeight: 700,
                      flexShrink: 0,
                    }}
                  >
                    {roleName}
                  </span>
                </div>
              );
            })}
          </div>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-micro, 11px)",
              color: V.ink2,
            }}
          >
            Forbidden for non-voice actions:{" "}
            <code>
              {wearableContract.semanticActionTokens.forbiddenNonVoiceTokens.join(
                ", "
              )}
            </code>
          </div>
        </div>

        <div style={cardStyle}>
          <div
            style={{
              fontSize: "var(--ktheme-font-size-small, 12px)",
              fontWeight: 700,
              color: V.ink,
            }}
          >
            Mandatory BiDi Isolation Registry ({bidiSlots.length} Slots)
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {bidiSlots.map((entry) => (
              <div
                key={entry.slot}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "8px",
                  padding: "6px 10px",
                  borderRadius: V.rs,
                  border: "1px solid " + V.outv,
                  background: V.bg,
                  fontSize: "var(--ktheme-font-size-micro, 11px)",
                }}
              >
                <div>
                  <code style={{ color: V.pri, fontWeight: 700 }}>
                    {entry.slot}
                  </code>{" "}
                  <span style={{ color: V.ink2 }}>
                    ({entry.surfaces.join(", ")})
                  </span>
                </div>
                <IsolatedDynamicName
                  slot={entry.slot}
                  value={slotValues[entry.slot]}
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
