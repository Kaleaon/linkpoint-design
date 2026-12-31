import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const INITIAL_GESTURES = [
  { id: "g-1", name: "Wave Hello", trigger: "/wave", key: "F2", active: true },
  { id: "g-2", name: "Applause", trigger: "/clap", key: "F3", active: true },
  {
    id: "g-3",
    name: "Dance Groove",
    trigger: "/dance",
    key: "F4",
    active: false,
  },
  { id: "g-4", name: "Bow Courteous", trigger: "/bow", key: "—", active: true },
];

export default function Gestures() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const [gestures, setGestures] = useState(INITIAL_GESTURES);
  const [query, setQuery] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);

  const filtered = gestures.filter((g) => {
    if (activeOnly && !g.active) return false;
    const q = query.trim().toLowerCase();
    return !q || g.name.toLowerCase().includes(q) || g.trigger.includes(q);
  });

  const toggleActive = (id) => {
    setGestures((prev) =>
      prev.map((g) => (g.id === id ? { ...g, active: !g.active } : g))
    );
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.pri}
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
            <Icon name="sparkles" size={18} style={{ color: V.pri }} />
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
                Avatar Gestures
              </div>
              <div
                style={{
                  fontSize: "var(--ktheme-font-size-micro, 11px)",
                  color: V.ink2,
                }}
              >
                {gestures.filter((g) => g.active).length} active ·{" "}
                {gestures.length} total
              </div>
            </div>
          </div>
          <ActionButton
            compact
            primary={activeOnly}
            onClick={() => setActiveOnly((v) => !v)}
          >
            {activeOnly ? "ACTIVE ONLY" : "SHOW ALL"}
          </ActionButton>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="search" size={16} style={{ color: V.ink2 }} />
          <FormInput
            type="text"
            placeholder="Filter gestures by name or /trigger..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filter gestures"
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              color: V.ink,
            }}
          />
        </div>
      </SurfacePanel>

      <div style={{ display: "flex", flexDirection: "column", gap }}>
        {filtered.map((g) => (
          <SurfacePanel
            key={g.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: V.ink }}>{g.name}</div>
              <div
                style={{
                  fontSize: "var(--ktheme-font-size-micro, 11px)",
                  color: V.ink2,
                  fontFamily: t.mfont,
                }}
              >
                Trigger: {g.trigger} · Shortcut: {g.key}
              </div>
            </div>
            <div style={{ display: "flex", gap }}>
              <ActionButton
                compact
                onClick={() => actions.notify(`Played gesture: ${g.name}`)}
              >
                PLAY
              </ActionButton>
              <ActionButton
                compact
                primary={g.active}
                onClick={() => toggleActive(g.id)}
              >
                {g.active ? "ACTIVE" : "INACTIVE"}
              </ActionButton>
            </div>
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
