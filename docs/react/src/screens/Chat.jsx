import { useState, useMemo } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import {
  LOCAL_MSGS,
  IM_THREADS,
  GROUP_THREADS,
  IM_CHIPS,
  GROUP_CHIPS,
  GROUPS_DATA,
  GROUP_PARTICIPANTS,
  parseSlurl,
} from "../data/content.js";
import Icon from "../components/Icon.jsx";
import VoiceChatBar from "../components/VoiceChatBar.jsx";
import { TabPanel } from "../components/TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import {
  shouldShowChatAssistStrip,
  shouldShowVoiceChatBar,
} from "../theme/declutterContracts.js";
export function parseChannelPrefix(rawText) {
  const trimmed = (rawText || "").trim();
  if (!trimmed) {
    return { channel: null, text: "" };
  }
  const match = trimmed.match(/^\/(\d+)(?:\s+(.*))?$/s);
  if (!match) {
    return { channel: null, text: trimmed };
  }
  return {
    channel: Number.parseInt(match[1], 10),
    text: (match[2] || "").trim(),
  };
}

function LandmarkCard({ slurlData, state, actions, V, t }) {
  const { LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const [imgFailed, setImgFailed] = useState(false);
  const regionKey = slurlData.regionName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  const isSaved = !!state.pinned[regionKey];
  const isOffline = state.loginMode === "offline";

  return (
    <SurfacePanel
      pad="0"
      tone="recessed"
      style={{
        marginTop: "8px",
        minHeight: "128px",
        overflow: "hidden",
        display: "flex",
        flexDirection: "row",
      }}
    >
      <div
        style={{
          width: "96px",
          alignSelf: "stretch",
          flex: "none",
          position: "relative",
          background:
            "repeating-linear-gradient(135deg," +
            V.surf2 +
            " 0 8px, transparent 8px 16px)",
          borderRight: "1px solid " + V.outv,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        }}
      >
        {!imgFailed && slurlData.img ? (
          <img
            src={slurlData.img}
            alt={slurlData.regionName}
            onError={() => setImgFailed(true)}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
              color: V.pri,
            }}
          >
            <Icon name="map-pin" size={22} />
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
                letterSpacing: ".08em",
                textTransform: "uppercase",
              }}
            >
              {slurlData.rating}
            </span>
          </div>
        )}
      </div>

      <div
        style={{
          flex: 1,
          minWidth: 0,
          padding: `calc(${pad} * 0.65) ${pad}`,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        <div>
          <div
            style={{
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.2",
                family: t.font,
              }),
              color: V.ink,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {slurlData.regionName}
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
            {slurlData.coords} ·{" "}
            <span style={{ color: V.sec2 }}>{slurlData.avatars}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flexWrap: "wrap",
            marginTop: "8px",
          }}
        >
          <ActionButton
            as="button"
            compact
            variant={isOffline ? "default" : "primary"}
            label={`Teleport to ${slurlData.regionName}`}
            onClick={() =>
              actions.teleportToRegion(slurlData.regionName, slurlData.coords)
            }
            style={{
              flex: "none",
              minHeight: V.touchTargetMinDesktop,
              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".06em",
              cursor: isOffline ? "not-allowed" : "pointer",
              opacity: isOffline ? 0.7 : 1,
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <Icon name="zap" size={11} />
            TELEPORT
          </ActionButton>

          <ActionButton
            as="button"
            compact
            label={`View ${slurlData.regionName} on Map`}
            onClick={() => {
              actions.notify("Viewing " + slurlData.regionName + " on Map");
              actions.setScreen("Map");
            }}
            style={{
              flex: "none",
              minHeight: V.touchTargetMinDesktop,
              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <Icon name="map" size={11} />
            VIEW ON MAP
          </ActionButton>

          <ActionButton
            as="button"
            compact
            variant={isSaved ? "primary" : "default"}
            label={
              isSaved
                ? "Landmark saved"
                : `Save landmark ${slurlData.regionName}`
            }
            onClick={() => actions.saveLandmark(slurlData.regionName)}
            style={{
              flex: "none",
              minHeight: V.touchTargetMinDesktop,
              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
            }}
          >
            <Icon name={isSaved ? "check" : "bookmark"} size={11} />
            {isSaved ? "SAVED" : "SAVE LANDMARK"}
          </ActionButton>
        </div>
      </div>
    </SurfacePanel>
  );
}

function LureCard({ msg, state, actions, V, t }) {
  const { LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const response = state.lureState[msg.id || msg.ts];
  const isOffline = state.loginMode === "offline";

  return (
    <SurfacePanel
      pad="8px 10px"
      tone="recessed"
      accent={
        response === "accepted"
          ? V.pri
          : response === "declined"
            ? undefined
            : V.sec2
      }
      style={{
        marginTop: "8px",
        display: "flex",
        flexDirection: "column",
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
        <Icon name="zap" size={14} style={{ color: V.sec2 }} />
        <span
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1.2",
              family: t.dfont,
            }),
            color: V.sec2,
            letterSpacing: ".06em",
          }}
        >
          TELEPORT OFFER
        </span>
        {response && (
          <span
            style={{
              marginLeft: "auto",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
              borderRadius: V.rs,
              background: response === "accepted" ? V.pri : V.surf2,
              color: response === "accepted" ? V.onpri : V.ink2,
            }}
          >
            {response === "accepted" ? "✓ ACCEPTED" : "✗ DECLINED"}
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
          color: V.ink,
        }}
      >
        “{msg.lureMsg || "Come teleport to my location"}”
      </div>

      <div
        style={{
          ...createTypographyStyle({
            weight: "400",
            size: "var(--ktheme-font-size-micro, 10px)",
            lineHeight: "1.2",
            family: t.font,
          }),
          color: V.ink2,
        }}
      >
        Destination: {msg.lureRegion} {msg.lureCoords}
      </div>

      {!response ? (
        <div
          style={{
            display: "flex",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            marginTop: "2px",
          }}
        >
          <ActionButton
            as="button"
            compact
            variant={isOffline ? "default" : "primary"}
            label="Accept teleport lure"
            onClick={() =>
              actions.respondLure(
                msg.id || msg.ts,
                "accepted",
                msg.lureRegion,
                msg.lureCoords
              )
            }
            style={{
              minHeight: V.touchTargetMinDesktop,
              padding: `calc(${pad} * 0.5) ${pad}`,
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".06em",
              cursor: isOffline ? "not-allowed" : "pointer",
              opacity: isOffline ? 0.7 : 1,
            }}
          >
            ACCEPT LURE
          </ActionButton>
          <ActionButton
            as="button"
            compact
            label="Decline teleport lure"
            onClick={() =>
              actions.respondLure(
                msg.id || msg.ts,
                "declined",
                msg.lureRegion,
                msg.lureCoords
              )
            }
            style={{
              minHeight: V.touchTargetMinDesktop,
              padding: `calc(${pad} * 0.5) ${pad}`,
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
            }}
          >
            DECLINE
          </ActionButton>
        </div>
      ) : null}
    </SurfacePanel>
  );
}

export default function Chat() {
  const { state, actions } = useApp();
  const {
    V,
    t,
    bleed,
    pad = "var(--ktheme-pad, 12px)",
    C,
    nav,
    d,
    LK = {},
  } = useTheme();

  const [rosterOpen, setRosterOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [composeText, setComposeText] = useState("");
  const [chromeMenuOpen, setChromeMenuOpen] = useState(false);
  const [autoTranslateEnabled, setAutoTranslateEnabled] = useState(false);
  const [transcriptSearchOpen, setTranscriptSearchOpen] = useState(false);
  const [transcriptQuery, setTranscriptQuery] = useState("");
  const [isRecallingHistory, setIsRecallingHistory] = useState(false);

  const curTab = state.tabs.Chat;
  const chipList =
    curTab === "GROUP" ? GROUP_CHIPS : curTab === "IM" ? IM_CHIPS : [];
  const activeChip = chipList.includes(state.chip) ? state.chip : chipList[0];
  const source =
    curTab === "IM"
      ? IM_THREADS[activeChip]
      : curTab === "GROUP"
        ? GROUP_THREADS[activeChip]
        : LOCAL_MSGS;
  // Channel key + replier mirror the mockup (index.html:2664-2667); sent
  // messages append to the base thread exactly as the mockup does (2669).
  const channelKey =
    curTab === "LOCAL" || !curTab ? "LOCAL" : curTab + ":" + activeChip;
  const chatReplier =
    curTab === "IM"
      ? activeChip
      : curTab === "GROUP"
        ? (source.find((m) => !m.me && !m.sys) || {}).sender || "Marlowe Quill"
        : "Nyx Vaher";
  const sentMessages = state.chatSent?.[channelKey];
  const parsedMessages = useMemo(() => {
    const allMessages = sentMessages ? source.concat(sentMessages) : source;
    return allMessages.map((m) => ({
      msg: m,
      slurlData: m.isLure ? null : parseSlurl(m.text, m.linkUrl, m.linkTitle),
    }));
  }, [source, sentMessages]);

  // Plain Enter sends, like the mockup's composeKeyDown (index.html:3583);
  // whitespace-only or bare channel prefixes stay in the box.
  const parsedCompose = parseChannelPrefix(composeText);
  const activeChannelBadge =
    parsedCompose.channel !== null ? `/${parsedCompose.channel}` : "/1";

  const sendCompose = () => {
    const { channel, text } = parseChannelPrefix(composeText);
    if (!text) return;
    const outboundText =
      channel !== null && channel !== 0 ? `[/${channel}] ${text}` : text;
    actions.sendChat(channelKey, chatReplier, outboundText);
    setComposeText("");
  };

  const activeGroup = GROUPS_DATA.find((g) => g.name === activeChip) || {
    name: activeChip,
    role: "Member",
    roles: [],
  };

  const isOfficer =
    activeGroup.role === "Officer" ||
    activeGroup.role === "Founder / Owner" ||
    activeGroup.roles?.some(
      (r) =>
        r.name.toLowerCase().includes(activeGroup.role?.toLowerCase() || "") &&
        (r.powers.includes("Moderate Chat") ||
          r.powers.includes("Eject Members") ||
          r.powers.includes("All Abilities"))
    );

  const participants = GROUP_PARTICIPANTS[activeChip] || [
    {
      id: "p-self",
      name: "Ruth Resident",
      role: activeGroup.role || "Member",
      online: true,
      voice: true,
      isSelf: true,
    },
    {
      id: "p-other",
      name: "Marlowe Quill",
      role: "Member",
      online: true,
      voice: false,
    },
  ];

  const onlineCount = participants.filter((p) => p.online).length;
  const isMobile = !d?.desk && !d?.split && (d?.w ? d.w < 600 : true);

  const wrapBase = {
    width: "100%",
    display: "flex",
    justifyContent: "flex-start",
  };
  const headBase = {
    ...createTypographyStyle({
      weight: "400",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1.3",
      family: t.font,
    }),
    color: V.pri,
    marginBottom: "3px",
  };
  const textBase = {
    ...createTypographyStyle({
      weight: "400",
      size: "var(--ktheme-font-size-body, 13px)",
      lineHeight: "1.45",
      family: t.font,
    }),
    color: V.ink,
  };

  const chatBodyStyle = {
    flex: 1,
    minHeight: 0,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    background: bleed ? V.bg : undefined,
  };

  const composerStyle = {
    flex: "none",
    display: "flex",
    gap: LK?.gap || "var(--ktheme-gap, 8px)",
    borderTop: "1px solid " + V.outv,
    background: V.surf,
    padding: nav === "sweep" ? `${pad} ${pad} ${pad} 0` : pad,
    borderTopLeftRadius: nav === "sweep" ? V.rl : "0",
    borderTopRightRadius: nav === "sweep" ? V.rl : "0",
  };
  const composerFieldStyle = {
    flex: 1,
    minWidth: 0,
    minHeight: "44px",
    display: "flex",
    alignItems: "center",
    gap: LK?.gap || "var(--ktheme-gap, 8px)",
    padding: `0 ${pad}`,
    border: "1px solid " + V.outv,
    background: V.bg,
    borderRadius: nav === "sweep" ? "0 " + V.rs + " " + V.rs + " 0" : V.rs,
  };

  const voiceChannel =
    curTab === "IM"
      ? `Direct Voice · ${activeChip}`
      : curTab === "GROUP"
        ? `Group Voice · ${activeChip}`
        : "Spatial Voice · Heliotrope";
  const voiceSessionState =
    state?.voice?.status || state?.voiceSessionState || "idle";
  const showVoiceBar = shouldShowVoiceChatBar(
    state?.voice || {
      sessionState: voiceSessionState,
      pttActive: false,
    }
  );
  const mentionCandidates =
    curTab === "GROUP"
      ? participants.map((p) => p.name)
      : Array.from(
          new Set(
            LOCAL_MSGS.map((m) => m.sender).filter(
              (name) => Boolean(name) && name !== "System"
            )
          )
        );
  const mentionQueryMatch = composeText.match(/@([a-z0-9_]*)$/i);
  const mentionSuggestions = mentionQueryMatch
    ? mentionCandidates.filter((name) =>
        name.toLowerCase().includes(mentionQueryMatch[1].toLowerCase())
      )
    : [];
  const showAssistStrip = shouldShowChatAssistStrip({
    mentionSuggestions,
    isRecalling: isRecallingHistory,
  });

  return (
    <>
      {/* Chat top chrome bar: presence + search + single overflow menu */}
      <div
        data-testid="chat-top-chrome"
        style={{
          flex: "none",
          padding: bleed
            ? `calc(${pad} * 0.35) ${pad} calc(${pad} * 0.25)`
            : `calc(${pad} * 0.35) ${pad} calc(${pad} * 0.25)`,
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          position: "relative",
        }}
      >
        <span
          data-testid="chat-presence-pill"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
            minHeight: "32px",
            padding: `0 calc(${pad} * 0.65)`,
            borderRadius: V.rs,
            border: "1px solid " + V.outv,
            background: V.surf,
            color: V.ink,
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 10px)",
              lineHeight: "1",
              family: t.dfont,
            }),
            letterSpacing: ".06em",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "7px",
              height: "7px",
              borderRadius: "50%",
              background: V.ok || V.pri,
            }}
          />
          ONLINE
        </span>
        <div style={{ flex: 1 }} />
        <ActionButton
          compact
          type="button"
          data-testid="chat-search-btn"
          aria-label="Search chat transcript"
          aria-pressed={transcriptSearchOpen}
          onClick={() => setTranscriptSearchOpen((prev) => !prev)}
          style={{
            minHeight: "36px",
            padding: `0 calc(${pad} * 0.65)`,
            border: "1px solid " + (transcriptSearchOpen ? V.pri : V.outv),
            background: transcriptSearchOpen ? V.priC : V.surf,
            color: transcriptSearchOpen ? V.onpriC : V.ink,
          }}
        >
          <Icon name="search" size={14} />
        </ActionButton>
        {curTab === "GROUP" && (
          <ActionButton
            compact
            type="button"
            data-testid="toggle-roster-btn"
            onClick={() => setRosterOpen((prev) => !prev)}
            aria-label={
              rosterOpen
                ? "Close participant roster drawer"
                : "Open participant roster drawer"
            }
            aria-expanded={rosterOpen}
            style={{
              flex: "none",
              height: "36px",
              padding: `0 ${pad}`,
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              borderRadius: V.rs,
              border: "1px solid " + (rosterOpen ? V.pri : V.outv),
              background: rosterOpen ? V.priC : V.surf,
              color: rosterOpen ? V.pri : V.ink,
              cursor: "pointer",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.dfont,
              }),
              letterSpacing: ".06em",
            }}
          >
            <Icon name="users" size={14} />
            <span>ROSTER</span>
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.mfont,
                }),
                padding: `calc(${pad} * 0.25) calc(${pad} * 0.35)`,
                borderRadius: V.rs,
                background: rosterOpen ? V.pri : V.surf2,
                color: rosterOpen ? V.onpri : V.ink2,
              }}
            >
              {onlineCount}
            </span>
          </ActionButton>
        )}
        <div style={{ position: "relative" }}>
          <ActionButton
            compact
            type="button"
            data-testid="chat-chrome-overflow-btn"
            aria-label="Chat actions menu"
            aria-expanded={chromeMenuOpen}
            aria-haspopup="menu"
            onClick={() => setChromeMenuOpen((prev) => !prev)}
            style={{
              minHeight: "36px",
              minWidth: "36px",
              padding: `0 calc(${pad} * 0.5)`,
              border: "1px solid " + (chromeMenuOpen ? V.pri : V.outv),
              background: chromeMenuOpen ? V.priC : V.surf,
              color: chromeMenuOpen ? V.onpriC : V.ink,
            }}
          >
            <Icon name="more-vertical" size={14} />
          </ActionButton>
          {chromeMenuOpen && (
            <div
              role="menu"
              data-testid="chat-chrome-overflow-menu"
              style={{
                position: "absolute",
                right: 0,
                top: "40px",
                zIndex: 30,
                minWidth: "180px",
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
                as="button"
                compact
                role="menuitem"
                data-testid="chat-overflow-auto-translate"
                onClick={() => {
                  const next = !autoTranslateEnabled;
                  setAutoTranslateEnabled(next);
                  setChromeMenuOpen(false);
                  actions?.notify?.(
                    next ? "Auto-translate enabled" : "Auto-translate disabled"
                  );
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "36px",
                  padding: `0 calc(${pad} * 0.85)`,
                  border: "none",
                  borderRadius: V.rs,
                  background: autoTranslateEnabled ? V.priC : "transparent",
                  color: autoTranslateEnabled ? V.onpriC : V.ink,
                  cursor: "pointer",
                  textAlign: "left",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                <Icon name="languages" size={13} />
                <span>
                  {autoTranslateEnabled
                    ? "Auto-Translate: ON"
                    : "Auto-Translate"}
                </span>
              </ActionButton>
              <ActionButton
                as="button"
                compact
                role="menuitem"
                data-testid="chat-overflow-logs"
                onClick={() => {
                  setChromeMenuOpen(false);
                  actions?.notify?.("Opened chat logs");
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "flex-start",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  minHeight: "36px",
                  padding: `0 calc(${pad} * 0.85)`,
                  border: "none",
                  borderRadius: V.rs,
                  background: "transparent",
                  color: V.ink,
                  cursor: "pointer",
                  textAlign: "left",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                <Icon name="history" size={13} />
                <span>Chat Logs</span>
              </ActionButton>
            </div>
          )}
        </div>
      </div>

      {transcriptSearchOpen && (
        <div
          data-testid="chat-transcript-search-bar"
          style={{
            flex: "none",
            padding: `0 ${pad} calc(${pad} * 0.35)`,
          }}
        >
          <FormInput
            type="text"
            value={transcriptQuery}
            onChange={(e) => setTranscriptQuery(e.target.value)}
            placeholder="Filter messages…"
            aria-label="Filter chat transcript"
            style={{ width: "100%" }}
          />
        </div>
      )}

      {showVoiceBar && (
        <div
          style={{
            flex: "none",
            padding: bleed
              ? `calc(${pad} * 0.35) ${pad} calc(${pad} * 0.35)`
              : `calc(${pad} * 0.35) ${pad} calc(${pad} * 0.5)`,
            display: "flex",
            alignItems: "center",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <div style={{ flex: 1, minWidth: 0 }}>
            <VoiceChatBar
              channelName={voiceChannel}
              sessionState={voiceSessionState}
              pttActive={Boolean(state?.voice?.pttActive)}
              onOpenSoundSheet={() => actions?.setSoundSheetOpen?.(true)}
            />
          </div>
        </div>
      )}

      <div
        style={{
          flex: 1,
          minHeight: 0,
          position: "relative",
          display: "flex",
          flexDirection: "row",
          overflow: "hidden",
        }}
      >
        <TabPanel
          baseId={chipList.length ? "chat-threads" : undefined}
          index={
            chipList.length
              ? chipList.indexOf(activeChip) >= 0
                ? chipList.indexOf(activeChip)
                : 0
              : undefined
          }
          style={chatBodyStyle}
        >
          <ScreenContainer
            padding={bleed ? 0 : "8px 12px"}
            gap={bleed ? C.gap + "px" : LK?.gap ?? "6px"}
            style={{ background: bleed ? V.bg : undefined }}
          >
            {parsedMessages.map(({ msg: m, slurlData }, i) => {
              const acc = m.sys ? V.info : m.me ? V.pri : V.sec2;
              const align = bleed
                ? { display: "flex", width: "100%" }
                : {
                    ...wrapBase,
                    ...(m.me ? { justifyContent: "flex-end" } : null),
                  };
              const bubbleStyle = bleed
                ? {
                    flex: 1,
                    minWidth: 0,
                    overflow: "hidden",
                  }
                : {
                    maxWidth: "88%",
                  };
              const bubbleTone = bleed
                ? "default"
                : m.me
                  ? "primary"
                  : m.sys
                    ? "ghost"
                    : "default";
              const bubbleBorderStyle = !bleed && m.sys ? "dashed" : "default";
              const headStyle = bleed
                ? {
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: acc,
                    letterSpacing: ".06em",
                    marginBottom: "3px",
                  }
                : {
                    ...headBase,
                    ...(m.sys
                      ? { color: V.info }
                      : m.me
                        ? { color: V.onpriC }
                        : null),
                  };
              const textStyle = bleed
                ? { ...textBase, ...(m.sys ? { color: V.info } : null) }
                : {
                    ...textBase,
                    ...(m.sys
                      ? { color: V.info }
                      : m.me
                        ? { color: V.onpriC }
                        : null),
                  };

              return (
                <div key={i} style={align}>
                  <SurfacePanel
                    accent={
                      bleed ? acc : m.me ? V.pri : m.sys ? V.info : undefined
                    }
                    pad={bleed ? pad + " 12px " + pad + " 10px" : "8px 10px"}
                    tone={bubbleTone}
                    borderStyle={bubbleBorderStyle}
                    style={bubbleStyle}
                  >
                    <div style={headStyle}>
                      [{m.ts}] {m.sender}
                    </div>
                    <div style={textStyle}>{m.text}</div>

                    {m.isLure ? (
                      <LureCard
                        msg={m}
                        state={state}
                        actions={actions}
                        V={V}
                        t={t}
                      />
                    ) : slurlData ? (
                      <LandmarkCard
                        slurlData={slurlData}
                        state={state}
                        actions={actions}
                        V={V}
                        t={t}
                      />
                    ) : null}
                  </SurfacePanel>
                </div>
              );
            })}
            {state.chatTyping ? (
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.ink2,
                  padding: bleed
                    ? `calc(${pad} * 0.5) ${pad}`
                    : `calc(${pad} * 0.35) calc(${pad} * 0.25)`,
                }}
              >
                &gt; {state.chatTypingWho} is typing
                <span style={{ animation: "blink 1s steps(1) infinite" }}>
                  _
                </span>
              </div>
            ) : null}
          </ScreenContainer>
        </TabPanel>

        {curTab === "GROUP" && rosterOpen && (
          <>
            {isMobile && (
              <div
                data-testid="roster-backdrop"
                onClick={() => {
                  setRosterOpen(false);
                  setSelectedMember(null);
                }}
                style={{
                  position: "absolute",
                  inset: 0,
                  background: "rgba(0,0,0,0.5)",
                  zIndex: 20,
                }}
                aria-hidden="true"
              />
            )}
            <aside
              data-testid="participant-roster-drawer"
              aria-label="Group participant roster"
              style={
                isMobile
                  ? {
                      position: "absolute",
                      top: 0,
                      right: 0,
                      bottom: 0,
                      width: "82%",
                      maxWidth: "300px",
                      background: V.surf,
                      borderLeft: "1px solid " + V.outv,
                      zIndex: 25,
                      display: "flex",
                      flexDirection: "column",
                      boxShadow: "-4px 0 20px rgba(0,0,0,0.5)",
                    }
                  : {
                      width: "240px",
                      flex: "none",
                      background: V.surf,
                      borderLeft: "1px solid " + V.outv,
                      display: "flex",
                      flexDirection: "column",
                      zIndex: 5,
                    }
              }
            >
              {/* Drawer Header */}
              <div
                style={{
                  flex: "none",
                  padding: `${pad} ${pad}`,
                  borderBottom: "1px solid " + V.outv,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  background: V.bg,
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
                      color: V.ink,
                      letterSpacing: ".08em",
                    }}
                  >
                    PARTICIPANTS
                  </div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink2,
                      marginTop: "2px",
                    }}
                  >
                    {onlineCount} online · {participants.length} total
                  </div>
                </div>

                <ActionButton
                  compact
                  type="button"
                  data-testid="close-roster-btn"
                  onClick={() => {
                    setRosterOpen(false);
                    setSelectedMember(null);
                  }}
                  aria-label="Close participants drawer"
                  style={{
                    background: "transparent",
                    border: "none",
                    color: V.ink2,
                    cursor: "pointer",
                    padding: `calc(${pad} * 0.35)`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: V.rs,
                  }}
                >
                  <Icon name="x" size={15} />
                </ActionButton>
              </div>

              {/* Participant List */}
              <div
                style={{
                  flex: 1,
                  minHeight: 0,
                  overflowY: "auto",
                  display: "flex",
                  flexDirection: "column",
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                  padding: `calc(${pad} * 0.5)`,
                }}
              >
                {participants.map((member) => {
                  const isSelected = selectedMember?.id === member.id;
                  return (
                    <div
                      key={member.id}
                      style={{
                        position: "relative",
                        borderRadius: V.rs,
                        background: isSelected ? V.surf2 : "transparent",
                        border:
                          "1px solid " + (isSelected ? V.pri : "transparent"),
                      }}
                    >
                      <ActionButton
                        compact
                        type="button"
                        data-testid={`member-row-${member.name.replace(
                          /\s+/g,
                          "-"
                        )}`}
                        onClick={() =>
                          setSelectedMember(isSelected ? null : member)
                        }
                        aria-expanded={isSelected}
                        aria-label={`${member.name}, ${member.role}, ${
                          member.online ? "Online" : "Offline"
                        }${member.voice ? ", Voice active" : ""}`}
                        style={{
                          width: "100%",
                          padding: `calc(${pad} * 0.65) ${pad}`,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "flex-start",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          background: "transparent",
                          border: "none",
                          cursor: "pointer",
                          textAlign: "left",
                          textTransform: "none",
                          letterSpacing: "normal",
                          color: V.ink,
                        }}
                      >
                        {/* Online Indicator */}
                        <span
                          style={{
                            width: "8px",
                            height: "8px",
                            borderRadius: "50%",
                            flex: "none",
                            background: member.online
                              ? V.ok || "#22c55e"
                              : V.outv || "#64748b",
                          }}
                          title={member.online ? "Online" : "Offline"}
                        />

                        {/* Name and Role */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-small, 12px)",
                                lineHeight: "1.2",
                                family: t.font,
                              }),
                              color: V.ink,
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              display: "flex",
                              alignItems: "center",
                              gap: `calc(${
                                LK?.gap || "var(--ktheme-gap, 8px)"
                              } * 0.5)`,
                            }}
                          >
                            <span>{member.name}</span>
                            {member.isSelf && (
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
                                (You)
                              </span>
                            )}
                          </div>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: `calc(${
                                LK?.gap || "var(--ktheme-gap, 8px)"
                              } * 0.5)`,
                              marginTop: "3px",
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
                                letterSpacing: ".06em",
                                padding: `calc(${pad} * 0.25) calc(${pad} * 0.35)`,
                                borderRadius: V.rs,
                                background:
                                  member.role === "Founder / Owner"
                                    ? V.priC
                                    : V.surf2,
                                color:
                                  member.role === "Founder / Owner"
                                    ? V.pri
                                    : V.ink2,
                                textTransform: "uppercase",
                              }}
                            >
                              {member.role}
                            </span>
                          </div>
                        </div>

                        {/* Active Voice Indicator */}
                        {member.voice && (
                          <span
                            title="Active Voice"
                            data-testid={`voice-indicator-${member.name.replace(
                              /\s+/g,
                              "-"
                            )}`}
                            style={{
                              color: V.ok || "#22c55e",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              padding: `calc(${pad} * 0.25)`,
                              borderRadius: "50%",
                              background:
                                "color-mix(in srgb, var(--ktheme-ok, #22c55e) 15%, transparent)",
                            }}
                          >
                            <Icon name="mic" size={12} />
                          </span>
                        )}

                        <Icon
                          name={isSelected ? "chevron-up" : "more-vertical"}
                          size={13}
                          style={{ color: V.ink2, flex: "none" }}
                        />
                      </ActionButton>

                      {/* Inline Moderation Actions Menu */}
                      {isSelected && (
                        <div
                          role="menu"
                          data-testid="moderation-menu"
                          style={{
                            margin: "4px 8px 8px",
                            padding: `calc(${pad} * 0.5)`,
                            borderRadius: V.rs,
                            background: V.bg,
                            border: "1px solid " + V.outv,
                            display: "flex",
                            flexDirection: "column",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                            boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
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
                              padding: `calc(${pad} * 0.35) calc(${pad} * 0.5)`,
                              borderBottom: "1px solid " + V.outv,
                              marginBottom: "2px",
                            }}
                          >
                            MODERATION CONTROLS
                          </div>

                          {/* Mute action */}
                          <ActionButton
                            compact
                            type="button"
                            role="menuitem"
                            data-testid="moderation-mute-btn"
                            disabled={!isOfficer || member.isSelf}
                            onClick={() => {
                              actions.dispatchIntent(
                                "GROUP_MODERATION_ACTION",
                                {
                                  action: "mute",
                                  target: member.name,
                                  group: activeChip,
                                }
                              );
                              actions.notify(
                                `Muted ${member.name} in ${activeChip}`
                              );
                              setSelectedMember(null);
                            }}
                            aria-label={`Mute ${member.name}`}
                            style={{
                              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              borderRadius: V.rs,
                              border: "none",
                              background:
                                isOfficer && !member.isSelf
                                  ? V.surf2
                                  : "transparent",
                              color:
                                isOfficer && !member.isSelf ? V.ink : V.ink2,
                              cursor:
                                isOfficer && !member.isSelf
                                  ? "pointer"
                                  : "not-allowed",
                              opacity: isOfficer && !member.isSelf ? 1 : 0.5,
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.font,
                              }),
                              textAlign: "left",
                              textTransform: "none",
                              letterSpacing: "normal",
                            }}
                          >
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              }}
                            >
                              <Icon name="volume-x" size={13} />
                              <span>Mute Member</span>
                            </span>
                            {!isOfficer && (
                              <span
                                style={{
                                  ...createTypographyStyle({
                                    weight: "400",
                                    size: "var(--ktheme-font-size-micro, 10px)",
                                    lineHeight: "1",
                                    family: t.dfont,
                                  }),
                                  color: V.err || "#ef4444",
                                }}
                              >
                                OFFICER ONLY
                              </span>
                            )}
                          </ActionButton>

                          {/* Kick / Eject action */}
                          <ActionButton
                            compact
                            variant="danger"
                            type="button"
                            role="menuitem"
                            data-testid="moderation-kick-btn"
                            disabled={!isOfficer || member.isSelf}
                            onClick={() => {
                              actions.dispatchIntent(
                                "GROUP_MODERATION_ACTION",
                                {
                                  action: "kick",
                                  target: member.name,
                                  group: activeChip,
                                }
                              );
                              actions.notify(
                                `Ejected ${member.name} from ${activeChip}`
                              );
                              setSelectedMember(null);
                            }}
                            aria-label={`Kick ${member.name}`}
                            style={{
                              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              borderRadius: V.rs,
                              border: "none",
                              background:
                                isOfficer && !member.isSelf
                                  ? V.surf2
                                  : "transparent",
                              color:
                                isOfficer && !member.isSelf
                                  ? V.err || "#ef4444"
                                  : V.ink2,
                              cursor:
                                isOfficer && !member.isSelf
                                  ? "pointer"
                                  : "not-allowed",
                              opacity: isOfficer && !member.isSelf ? 1 : 0.5,
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.font,
                              }),
                              textAlign: "left",
                              textTransform: "none",
                              letterSpacing: "normal",
                            }}
                          >
                            <span
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              }}
                            >
                              <Icon name="user-x" size={13} />
                              <span>Kick Member</span>
                            </span>
                            {!isOfficer && (
                              <span
                                style={{
                                  ...createTypographyStyle({
                                    weight: "400",
                                    size: "var(--ktheme-font-size-micro, 10px)",
                                    lineHeight: "1",
                                    family: t.dfont,
                                  }),
                                  color: V.err || "#ef4444",
                                }}
                              >
                                OFFICER ONLY
                              </span>
                            )}
                          </ActionButton>

                          {/* View Profile action */}
                          <ActionButton
                            compact
                            type="button"
                            role="menuitem"
                            data-testid="moderation-profile-btn"
                            onClick={() => {
                              actions.dispatchIntent("NAVIGATE_SCREEN", {
                                screen: "Profile",
                                target: member.name,
                              });
                              actions.setScreen("Profile");
                              actions.notify(`Viewing profile: ${member.name}`);
                              setSelectedMember(null);
                            }}
                            aria-label={`View profile for ${member.name}`}
                            style={{
                              padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "flex-start",
                              gap: LK?.gap || "var(--ktheme-gap, 8px)",
                              borderRadius: V.rs,
                              border: "none",
                              background: V.surf2,
                              color: V.ink,
                              cursor: "pointer",
                              ...createTypographyStyle({
                                weight: "600",
                                size: "var(--ktheme-font-size-micro, 10px)",
                                lineHeight: "1",
                                family: t.font,
                              }),
                              textAlign: "left",
                              textTransform: "none",
                              letterSpacing: "normal",
                            }}
                          >
                            <Icon name="user" size={13} />
                            <span>View Profile</span>
                          </ActionButton>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          </>
        )}
      </div>

      {showAssistStrip && (
        <div
          data-testid="chat-composer-assist-strip"
          style={{
            flex: "none",
            display: "flex",
            alignItems: "center",
            gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
            padding: `calc(${pad} * 0.35) ${pad}`,
            borderTop: "1px solid " + V.outv,
            background: V.surf2,
            overflowX: "auto",
          }}
        >
          {mentionSuggestions.map((name) => (
            <ActionButton
              key={name}
              as="button"
              compact
              onClick={() =>
                setComposeText((prev) =>
                  prev.replace(/@[a-z0-9_]*$/i, `@${name} `)
                )
              }
              style={{
                padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                borderRadius: V.rs,
                border: "1px solid " + V.outv,
                background: V.surf,
                color: V.ink,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
              }}
            >
              @{name}
            </ActionButton>
          ))}
          {isRecallingHistory && (
            <ActionButton
              as="button"
              compact
              onClick={() => setIsRecallingHistory(false)}
              style={{
                marginLeft: "auto",
                padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                borderRadius: V.rs,
                border: "1px solid " + V.outv,
                background: V.surf,
                color: V.ink2,
                cursor: "pointer",
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.dfont,
                }),
              }}
            >
              HISTORY RECALL · ESC
            </ActionButton>
          )}
        </div>
      )}

      <div style={composerStyle}>
        <div style={composerFieldStyle}>
          <Icon name="smile" size={16} style={{ opacity: 0.55 }} />
          <FormInput
            type="text"
            value={composeText}
            onChange={(e) => setComposeText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                sendCompose();
              }
            }}
            placeholder={
              curTab === "LOCAL" || !curTab
                ? "say to local…"
                : "message " + activeChip + "…"
            }
            aria-label="Chat message"
            style={{
              flex: 1,
              minWidth: 0,
              border: "none",
              background: "transparent",
              ...createTypographyStyle({
                weight: "400",
                size: "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink,
            }}
          />
          <span
            data-testid="chat-channel-indicator"
            style={{
              marginLeft: "auto",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
              letterSpacing: ".1em",
            }}
          >
            {activeChannelBadge}
          </span>
        </div>
        <ActionButton
          variant="primary"
          label="Send message"
          onClick={sendCompose}
          style={{
            width: "48px",
            height: "44px",
            flex: "none",
            padding: 0,
          }}
        >
          <Icon name="send" size={19} />
        </ActionButton>
      </div>
    </>
  );
}
