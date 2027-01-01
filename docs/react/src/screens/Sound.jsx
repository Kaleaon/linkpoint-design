import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const INITIAL_CHANNELS = [
  { id: "master", label: "Master Volume", value: 80, muted: false },
  { id: "voice", label: "Spatial Voice", value: 75, muted: false },
  { id: "parcel", label: "Parcel Music Stream", value: 60, muted: false },
  { id: "ambient", label: "Ambient & World SFX", value: 55, muted: false },
  { id: "ui", label: "UI Feedback Sounds", value: 40, muted: false },
];

export default function Sound() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const [channels, setChannels] = useState(INITIAL_CHANNELS);
  const [streamPlaying, setStreamPlaying] = useState(true);

  const updateVolume = (id, value) => {
    setChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, value: Number(value) } : c))
    );
  };

  const toggleMute = (id) => {
    setChannels((prev) =>
      prev.map((c) => (c.id === id ? { ...c, muted: !c.muted } : c))
    );
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.pri}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap,
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="volume-2" size={18} style={{ color: V.pri }} />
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
              Audio & Media Mixer
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              Parcel stream: SL Radio Live (
              {streamPlaying ? "Playing" : "Paused"})
            </div>
          </div>
        </div>
        <ActionButton
          compact
          primary={streamPlaying}
          onClick={() => {
            setStreamPlaying((v) => !v);
            actions.notify(
              streamPlaying ? "Paused parcel stream" : "Resumed parcel stream"
            );
          }}
        >
          {streamPlaying ? "PAUSE STREAM" : "PLAY STREAM"}
        </ActionButton>
      </SurfacePanel>

      <div style={{ display: "flex", flexDirection: "column", gap }}>
        {channels.map((ch) => (
          <SurfacePanel
            key={ch.id}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap,
              }}
            >
              <span
                style={{
                  fontWeight: 600,
                  fontSize: "var(--ktheme-font-size-small, 12px)",
                  color: V.ink,
                }}
              >
                {ch.label} ({ch.muted ? "Muted" : `${ch.value}%`})
              </span>
              <ActionButton
                compact
                primary={ch.muted}
                onClick={() => toggleMute(ch.id)}
              >
                {ch.muted ? "UNMUTE" : "MUTE"}
              </ActionButton>
            </div>
            <FormInput
              type="range"
              min={0}
              max={100}
              value={ch.muted ? 0 : ch.value}
              onChange={(e) => updateVolume(ch.id, e.target.value)}
              aria-label={ch.label}
            />
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
