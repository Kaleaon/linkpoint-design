import { useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";
import GestureStepEditorSheet from "../components/GestureStepEditorSheet.jsx";

export const INITIAL_GESTURES = [
  {
    id: "g-1",
    name: "Wave Hello",
    trigger: "/wave",
    key: "F2",
    replaceWith: "*waves warmly*",
    active: true,
    steps: [
      { id: "s-1", type: "animation", name: "express_wave", action: "start" },
      { id: "s-2", type: "chat", text: "Hello everyone!" },
      { id: "s-3", type: "wait", seconds: "1.5", waitMode: "time" },
    ],
  },
  {
    id: "g-2",
    name: "Applause",
    trigger: "/clap",
    key: "F3",
    replaceWith: "*applauds*",
    active: true,
    steps: [
      { id: "s-4", type: "animation", name: "express_clap", action: "start" },
      { id: "s-5", type: "sound", name: "applause_burst" },
    ],
  },
  {
    id: "g-3",
    name: "Dance Groove",
    trigger: "/dance",
    key: "F4",
    replaceWith: "",
    active: false,
    steps: [
      { id: "s-6", type: "animation", name: "dance_loop", action: "start" },
      { id: "s-7", type: "wait", seconds: "0.0", waitMode: "animation" },
    ],
  },
  {
    id: "g-4",
    name: "Bow Courteous",
    trigger: "/bow",
    key: "—",
    replaceWith: "*bows*",
    active: true,
    steps: [
      { id: "s-8", type: "animation", name: "express_bow", action: "start" },
      { id: "s-9", type: "chat", text: "Pleasure to meet you." },
    ],
  },
];

export default function Gestures({ formFactor: formFactorProp }) {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";
  const formFactor = formFactorProp || state?.device || "phone";
  const isTwoColumn = formFactor === "tablet" || formFactor === "desktop";

  const [gestures, setGestures] = useState(INITIAL_GESTURES);
  const [query, setQuery] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [editorState, setEditorState] = useState(null);

  const filtered = gestures.filter((g) => {
    if (activeOnly && !g.active) return false;
    const q = query.trim().toLowerCase();
    return (
      !q ||
      g.name.toLowerCase().includes(q) ||
      g.trigger.toLowerCase().includes(q)
    );
  });

  const toggleActive = (id) => {
    setGestures((prev) =>
      prev.map((g) => (g.id === id ? { ...g, active: !g.active } : g))
    );
  };

  const openCreateEditor = () => {
    setEditorState({
      mode: "create",
      gesture: {
        id: `g-${Date.now()}`,
        name: "",
        trigger: "",
        key: "—",
        replaceWith: "",
        active: true,
        steps: [],
      },
    });
  };

  const openEditEditor = (gesture) => {
    setEditorState({ mode: "edit", gesture });
  };

  const handleSaveGesture = (saved) => {
    if (editorState?.mode === "create") {
      setGestures((prev) => [saved, ...prev]);
      actions.notify(`Created gesture: ${saved.name}`);
    } else {
      setGestures((prev) => prev.map((g) => (g.id === saved.id ? saved : g)));
      actions.notify(`Saved gesture: ${saved.name}`);
    }
    setEditorState(null);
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap,
              flexWrap: "wrap",
            }}
          >
            <ActionButton primary onClick={openCreateEditor}>
              <Icon name="plus" size={14} /> NEW GESTURE
            </ActionButton>
            <ActionButton
              primary={activeOnly}
              onClick={() => setActiveOnly((v) => !v)}
            >
              {activeOnly ? "ACTIVE ONLY" : "SHOW ALL"}
            </ActionButton>
          </div>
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

      <div
        data-testid="gestures-grid"
        data-form-factor={formFactor}
        style={{
          display: isTwoColumn ? "grid" : "flex",
          gridTemplateColumns: isTwoColumn ? "1fr 1fr" : undefined,
          flexDirection: isTwoColumn ? undefined : "column",
          gap,
        }}
      >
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
                Trigger: {g.trigger} · Shortcut: {g.key} ·{" "}
                {(g.steps || []).length} steps
              </div>
              {g.replaceWith ? (
                <div
                  style={{
                    fontSize: "var(--ktheme-font-size-micro, 11px)",
                    color: V.ink2,
                  }}
                >
                  Replaces with: {g.replaceWith}
                </div>
              ) : null}
            </div>
            <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
              <ActionButton
                onClick={() => actions.notify(`Played gesture: ${g.name}`)}
              >
                PLAY
              </ActionButton>
              <ActionButton
                aria-label={`Edit ${g.name}`}
                onClick={() => openEditEditor(g)}
              >
                EDIT
              </ActionButton>
              <ActionButton
                primary={g.active}
                onClick={() => toggleActive(g.id)}
              >
                {g.active ? "ACTIVE" : "INACTIVE"}
              </ActionButton>
            </div>
          </SurfacePanel>
        ))}
      </div>

      {editorState ? (
        <GestureStepEditorSheet
          key={editorState.gesture.id}
          isOpen={true}
          formFactor={formFactor}
          mode={editorState.mode}
          initialGesture={editorState.gesture}
          onSave={handleSaveGesture}
          onClose={() => setEditorState(null)}
        />
      ) : null}
    </ScreenContainer>
  );
}
