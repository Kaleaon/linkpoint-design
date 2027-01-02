import { useContext, useEffect, useState } from "react";
import { ThemeContext, ThemeTokensContext } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import Icon from "./Icon.jsx";
import KInteractive from "./KInteractive.jsx";
import SurfacePanel from "./SurfacePanel.jsx";
import { usePopupMenu } from "../hooks/usePopupMenu.js";

const FALLBACK_V = {
  pri: "var(--ktheme-pri)",
  onpri: "var(--ktheme-onpri)",
  surf: "var(--ktheme-surf)",
  surf2: "var(--ktheme-surf2)",
  bg: "var(--ktheme-bg)",
  outv: "var(--ktheme-outv)",
  ink: "var(--ktheme-ink)",
  ink2: "var(--ktheme-ink2)",
  err: "var(--ktheme-err)",
  rs: "4px",
  rl: "8px",
};

export const SOUND_NOTIFICATIONS_PANEL_KEY = "sound_notifications_panel";

export const SOUND_REFERENCE_CONTRACT = {
  minTouchTarget: "44px",
  defaultExpandedPanels: ["voice_sheet", "master_mixer"],
  defaultCollapsedPanels: [
    "parcel_music_stream",
    "local_3d_sounds",
    "local_ui_sounds",
    SOUND_NOTIFICATIONS_PANEL_KEY,
    "spoken_readout",
    "parcel_media",
    "audio_disk_caches",
  ],
  maxInlineRowActions: 2,
};

const DEFAULT_BOOKMARKS = [
  {
    id: "bm-1",
    label: "SomaFM Groove Salad Ambient Stream",
    url: "https://ice1.somafm.com/groovesalad-128-mp3",
  },
  {
    id: "bm-2",
    label: "Club Neon Late Night Synthwave",
    url: "https://streams.example.invalid/club-neon-hd",
  },
];

const DEFAULT_RECENT_TRACKS = [
  {
    id: "tr-1",
    title: "Midnight Skyline (Ambient Mix) — Synth Collective",
    meta: "Groove Salad · Heliotrope Plaza · 20:14",
  },
  {
    id: "tr-2",
    title: "Solaris Drift — Deep Space Radio",
    meta: "Club Neon · Bay City · 19:58",
  },
];

function SoundCollapsiblePanel({
  panelKey,
  title,
  subtitle,
  collapsible = true,
  expanded,
  onToggle,
  children,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || {
    font: "var(--ktheme-font, system-ui, sans-serif)",
    dfont: "var(--ktheme-display-font, monospace)",
  };
  const bodyId = `sound-panel-body-${panelKey}`;

  return (
    <SurfacePanel
      data-testid={`sound-panel-${panelKey}`}
      data-expanded={expanded ? "true" : "false"}
      pad="0"
      style={{
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          padding: "8px 12px",
          background: V.surf2,
          borderBottom: expanded ? "1px solid " + V.outv : "none",
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1.2",
                family: t.dfont,
              }),
              letterSpacing: ".1em",
              color: V.pri,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </div>
          {subtitle ? (
            <div
              data-testid={`sound-panel-subtitle-${panelKey}`}
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.25",
                  family: t.font,
                }),
                color: V.ink2,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {subtitle}
            </div>
          ) : null}
        </div>
        {collapsible ? (
          <KInteractive
            as="button"
            onClick={onToggle}
            aria-expanded={expanded}
            aria-controls={bodyId}
            data-testid={`sound-panel-toggle-${panelKey}`}
            label={expanded ? `Collapse ${title}` : `Expand ${title}`}
            style={{
              minWidth: SOUND_REFERENCE_CONTRACT.minTouchTarget,
              minHeight: SOUND_REFERENCE_CONTRACT.minTouchTarget,
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: V.rs,
              background: "transparent",
              border: "1px solid " + V.outv,
              color: V.ink,
              cursor: "pointer",
            }}
          >
            <Icon name={expanded ? "chevron-up" : "chevron-down"} size={16} />
          </KInteractive>
        ) : null}
      </div>
      {expanded ? (
        <div
          id={bodyId}
          data-testid={`sound-panel-body-${panelKey}`}
          style={{
            padding: "10px 12px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {children}
        </div>
      ) : null}
    </SurfacePanel>
  );
}

function CompactActionRow({
  rowTestId,
  title,
  subtitle,
  primaryIcon,
  primaryLabel,
  primaryTestId,
  onPrimaryAction,
  overflowLabel,
  overflowTestId,
  menuTestId,
  menuItems,
}) {
  const tokensCtx = useContext(ThemeTokensContext);
  const themeCtx = useContext(ThemeContext);
  const ctx = tokensCtx || themeCtx;
  const V = { ...FALLBACK_V, ...(ctx?.V || {}) };
  const t = ctx?.t || { font: "var(--ktheme-font, system-ui, sans-serif)" };
  const {
    isOpen: menuOpen,
    getTriggerProps,
    getMenuProps,
    getItemProps,
  } = usePopupMenu({
    items: menuItems,
    onSelect: (item) => item.onClick?.(),
    ariaLabel: `Audio actions for ${title}`,
    restoreFocusOnClose: true,
  });

  return (
    <div
      data-testid={rowTestId}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "6px",
        width: "100%",
        position: "relative",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.25",
              family: t.font,
            }),
            color: V.ink,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {title}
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
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          {subtitle}
        </div>
      </div>

      <KInteractive
        as="button"
        onClick={onPrimaryAction}
        data-testid={primaryTestId}
        label={primaryLabel}
        style={{
          minWidth: SOUND_REFERENCE_CONTRACT.minTouchTarget,
          minHeight: SOUND_REFERENCE_CONTRACT.minTouchTarget,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: V.rs,
          background: V.surf2,
          border: "1px solid " + V.outv,
          color: V.ink,
          cursor: "pointer",
        }}
      >
        <Icon name={primaryIcon} size={16} />
      </KInteractive>

      <div style={{ position: "relative" }}>
        <KInteractive
          as="button"
          {...getTriggerProps()}
          data-testid={overflowTestId}
          label={overflowLabel}
          style={{
            minWidth: SOUND_REFERENCE_CONTRACT.minTouchTarget,
            minHeight: SOUND_REFERENCE_CONTRACT.minTouchTarget,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: V.rs,
            background: "transparent",
            border: "1px solid " + V.outv,
            color: V.ink,
            cursor: "pointer",
          }}
        >
          <Icon name="more-vertical" size={16} />
        </KInteractive>

        {menuOpen ? (
          <div
            {...getMenuProps()}
            data-testid={menuTestId}
            style={{
              position: "absolute",
              right: 0,
              top: "100%",
              zIndex: 20,
              minWidth: "148px",
              padding: "4px",
              borderRadius: V.rs,
              background: V.surf,
              border: "1px solid " + V.outv,
              display: "flex",
              flexDirection: "column",
              gap: "4px",
            }}
          >
            {menuItems.map((item, idx) => (
              <KInteractive
                key={item.id}
                as="button"
                {...getItemProps(idx, item)}
                data-testid={item.testId}
                label={item.label}
                style={{
                  minHeight: SOUND_REFERENCE_CONTRACT.minTouchTarget,
                  width: "100%",
                  padding: "6px 10px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  borderRadius: V.rs,
                  background: "transparent",
                  border: "none",
                  color: item.destructive ? V.err : V.ink,
                  cursor: "pointer",
                  textAlign: "left",
                }}
              >
                <Icon name={item.icon} size={15} />
                <span>{item.label}</span>
              </KInteractive>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/**
 * Reference model for the Android Sound screen (`SoundScreen.kt`).
 * Keeps Voice and Master Audio expanded by default, collapses the remaining
 * seven panels with live summary subtitles, auto-expands deep-linked panels,
 * and limits bookmark / recent-track rows to one primary action + one overflow menu.
 */
export default function SoundMixerReference({
  initialTargetKey = null,
  bookmarks = DEFAULT_BOOKMARKS,
  recentTracks = DEFAULT_RECENT_TRACKS,
  onPlayBookmark = () => {},
  onRenameBookmark = () => {},
  onDeleteBookmark = () => {},
  onCopyTrack = () => {},
  onShareTrack = () => {},
  onSearchTrack = () => {},
}) {
  const [expandedPanels, setExpandedPanels] = useState(() => {
    const initial = {
      voice_sheet: true,
      master_mixer: true,
      parcel_music_stream: false,
      local_3d_sounds: false,
      local_ui_sounds: false,
      [SOUND_NOTIFICATIONS_PANEL_KEY]: false,
      spoken_readout: false,
      parcel_media: false,
      audio_disk_caches: false,
    };
    if (initialTargetKey && Object.hasOwn(initial, initialTargetKey)) {
      initial[initialTargetKey] = true;
    }
    return initial;
  });

  useEffect(() => {
    if (
      initialTargetKey &&
      Object.hasOwn(expandedPanels, initialTargetKey) &&
      !expandedPanels[initialTargetKey]
    ) {
      setExpandedPanels((prev) => ({ ...prev, [initialTargetKey]: true }));
    }
  }, [initialTargetKey, expandedPanels]);

  const togglePanel = (key) => {
    setExpandedPanels((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div
      data-testid="sound-mixer-reference"
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "10px",
        width: "100%",
      }}
    >
      <SoundCollapsiblePanel
        panelKey="voice_sheet"
        title="VOICE"
        subtitle="Connected · Spatial Voice"
        collapsible={false}
        expanded={expandedPanels.voice_sheet}
      >
        <div>
          Voice channel controls and mic mute stay pinned above the fold.
        </div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="master_mixer"
        title="WORLD AUDIO MASTER"
        subtitle="Master 80%"
        collapsible={false}
        expanded={expandedPanels.master_mixer}
      >
        <div>
          Master volume slider and mute button stay pinned above the fold.
        </div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="parcel_music_stream"
        title="PARCEL MUSIC STREAM"
        subtitle="Playing · 128 kbps"
        expanded={expandedPanels.parcel_music_stream}
        onToggle={() => togglePanel("parcel_music_stream")}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          {bookmarks.map((bm) => (
            <CompactActionRow
              key={bm.id}
              rowTestId={`sound_bookmark_row_${bm.id}`}
              title={bm.label}
              subtitle={bm.url}
              primaryIcon="play"
              primaryLabel={`Play ${bm.label}`}
              primaryTestId={`sound_bookmark_play_${bm.id}`}
              onPrimaryAction={() => onPlayBookmark(bm)}
              overflowLabel={`More actions for ${bm.label}`}
              overflowTestId={`sound_bookmark_more_${bm.id}`}
              menuTestId={`sound_bookmark_menu_${bm.id}`}
              menuItems={[
                {
                  id: "rename",
                  label: "Rename",
                  icon: "pencil",
                  testId: `sound_bookmark_rename_${bm.id}`,
                  onClick: () => onRenameBookmark(bm),
                },
                {
                  id: "delete",
                  label: "Delete",
                  icon: "trash-2",
                  destructive: true,
                  testId: `sound_bookmark_delete_${bm.id}`,
                  onClick: () => onDeleteBookmark(bm),
                },
              ]}
            />
          ))}
          {recentTracks.map((track) => (
            <CompactActionRow
              key={track.id}
              rowTestId={`sound_recent_track_row_${track.id}`}
              title={track.title}
              subtitle={track.meta}
              primaryIcon="copy"
              primaryLabel={`Copy ${track.title}`}
              primaryTestId={`sound_recent_track_copy_${track.id}`}
              onPrimaryAction={() => onCopyTrack(track)}
              overflowLabel={`More actions for ${track.title}`}
              overflowTestId={`sound_recent_track_more_${track.id}`}
              menuTestId={`sound_recent_track_menu_${track.id}`}
              menuItems={[
                {
                  id: "share",
                  label: "Share",
                  icon: "share-2",
                  testId: `sound_recent_track_share_${track.id}`,
                  onClick: () => onShareTrack(track),
                },
                {
                  id: "search",
                  label: "Search",
                  icon: "search",
                  testId: `sound_recent_track_search_${track.id}`,
                  onClick: () => onSearchTrack(track),
                },
              ]}
            />
          ))}
        </div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="local_3d_sounds"
        title="LOCAL & 3D SOUNDS"
        subtitle="3 active sources"
        expanded={expandedPanels.local_3d_sounds}
        onToggle={() => togglePanel("local_3d_sounds")}
      >
        <div>Ambient 3D sound volume, spatializer, and sound explorer.</div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="local_ui_sounds"
        title="UI & INTERACTION SOUNDS"
        subtitle="On · 75%"
        expanded={expandedPanels.local_ui_sounds}
        onToggle={() => togglePanel("local_ui_sounds")}
      >
        <div>UI chimes, category toggles, and interaction sound previews.</div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey={SOUND_NOTIFICATIONS_PANEL_KEY}
        title="NOTIFICATION ALERTS & TONES"
        subtitle="5 channels active"
        expanded={expandedPanels[SOUND_NOTIFICATIONS_PANEL_KEY]}
        onToggle={() => togglePanel(SOUND_NOTIFICATIONS_PANEL_KEY)}
      >
        <div data-testid="sound-notifications-controls">
          Notification channel toggles, ringtones, and DND overrides.
        </div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="spoken_readout"
        title="SPOKEN READOUT"
        subtitle="Off"
        expanded={expandedPanels.spoken_readout}
        onToggle={() => togglePanel("spoken_readout")}
      >
        <div>
          Text-to-speech readout volume, rate, and headset-only routing.
        </div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="parcel_media"
        title="PARCEL MEDIA"
        subtitle="No parcel media"
        expanded={expandedPanels.parcel_media}
        onToggle={() => togglePanel("parcel_media")}
      >
        <div>Parcel media playback, domain filter, and Cast controls.</div>
      </SoundCollapsiblePanel>

      <SoundCollapsiblePanel
        panelKey="audio_disk_caches"
        title="AUDIO DISK CACHES"
        subtitle="128 MB limit"
        expanded={expandedPanels.audio_disk_caches}
        onToggle={() => togglePanel("audio_disk_caches")}
      >
        <div>Local sound and streaming media disk cache controls.</div>
      </SoundCollapsiblePanel>
    </div>
  );
}
