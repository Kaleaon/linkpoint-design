import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import ActionButton from "./ActionButton.jsx";
import FormInput from "./FormInput.jsx";
import FormSelect from "./FormSelect.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const SHORTCUT_KEY_OPTIONS = [
  "—",
  "F2",
  "F3",
  "F4",
  "F5",
  "F6",
  "F7",
  "F8",
  "F9",
  "F10",
  "F11",
  "F12",
  "Ctrl+F2",
  "Ctrl+F3",
  "Shift+F2",
  "Shift+F3",
];

const STEP_META = {
  animation: { label: "Animation", icon: "sparkles" },
  sound: { label: "Sound", icon: "volume-2" },
  chat: { label: "Chat", icon: "message-square" },
  wait: { label: "Wait", icon: "clock" },
};

function createDefaultStep(type, index) {
  const id = `step-${type}-${Date.now()}-${index}`;
  switch (type) {
    case "animation":
      return { id, type: "animation", name: "express_wave", action: "start" };
    case "sound":
      return { id, type: "sound", name: "chime_soft" };
    case "chat":
      return { id, type: "chat", text: "Hello everyone!" };
    case "wait":
    default:
      return { id, type: "wait", seconds: "1.0", waitMode: "time" };
  }
}

export default function GestureStepEditorSheet({
  isOpen = false,
  inline = false,
  formFactor = "phone",
  mode = "edit",
  initialGesture,
  onSave,
  onClose,
}) {
  const { V, t } = useThemeTokens();
  const [name, setName] = useState(initialGesture?.name || "");
  const [trigger, setTrigger] = useState(initialGesture?.trigger || "");
  const [key, setKey] = useState(initialGesture?.key || "—");
  const [replaceWith, setReplaceWith] = useState(
    initialGesture?.replaceWith || ""
  );
  const [steps, setSteps] = useState(
    initialGesture?.steps ? initialGesture.steps.map((s) => ({ ...s })) : []
  );

  if (!isOpen) return null;

  const isPhone = formFactor === "phone";
  const isTablet = formFactor === "tablet";

  const addStep = (type) => {
    setSteps((prev) => [...prev, createDefaultStep(type, prev.length + 1)]);
  };

  const updateStep = (index, patch) => {
    setSteps((prev) =>
      prev.map((step, i) => (i === index ? { ...step, ...patch } : step))
    );
  };

  const moveStep = (index, delta) => {
    setSteps((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const removeStep = (index) => {
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    const trimmedName = name.trim() || "Untitled Gesture";
    if (onSave) {
      onSave({
        id: initialGesture?.id || `g-${Date.now()}`,
        name: trimmedName,
        trigger: trigger.trim() || "—",
        key,
        replaceWith: replaceWith.trim(),
        active: initialGesture?.active ?? true,
        steps,
      });
    }
  };

  const panelStyle = {
    width: isPhone ? "100%" : isTablet ? "560px" : "640px",
    maxWidth: "100%",
    maxHeight: isPhone ? "90vh" : "85vh",
    background: V.surf,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderTop: "2px solid " + V.pri,
    borderRadius: isPhone ? `${V.rp} ${V.rp} 0 0` : V.rp,
    display: "flex",
    flexDirection: "column",
    overflow: "hidden",
    boxSizing: "border-box",
  };

  const inputStyle = {
    width: "100%",
    minHeight: "44px",
    padding: "0 10px",
    boxSizing: "border-box",
    background: V.bg,
    color: V.ink,
    border: "1px solid " + V.outv,
    borderRadius: V.rs,
    ...createTypographyStyle({
      weight: "400",
      size: "var(--ktheme-font-size-small, 12px)",
      lineHeight: "1.2",
      family: t.font,
    }),
  };

  const content = (
    <section
      aria-label="Gesture Step Editor"
      data-archetype="gesture-step-editor-sheet"
      data-form-factor={formFactor}
      style={panelStyle}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "10px",
          padding: "12px 16px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Icon name="sparkles" size={18} style={{ color: V.pri }} />
          <div>
            <div
              id="gesture-editor-title"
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
              {mode === "create" ? "New Gesture" : "Edit Gesture"}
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
              }}
            >
              Second Life v2 Gesture Step Editor
            </div>
          </div>
        </div>
        {onClose ? (
          <ActionButton
            onClick={onClose}
            aria-label="Close Gesture Step Editor"
            style={{ minHeight: "44px", minWidth: "44px" }}
          >
            CLOSE
          </ActionButton>
        ) : null}
      </div>

      <div
        style={{
          flex: 1,
          overflowY: "auto",
          padding: "16px",
          display: "flex",
          flexDirection: "column",
          gap: "14px",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: isPhone ? "1fr" : "1fr 1fr",
            gap: "10px",
          }}
        >
          <label
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Gesture Name
            </span>
            <FormInput
              type="text"
              aria-label="Gesture name"
              placeholder="e.g. Wave Hello"
              value={name}
              onChange={(e) => setName(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Chat Trigger
            </span>
            <FormInput
              type="text"
              aria-label="Chat trigger"
              placeholder="/wave"
              value={trigger}
              onChange={(e) => setTrigger(e.target.value)}
              style={inputStyle}
            />
          </label>

          <label
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Shortcut Key
            </span>
            <FormSelect
              aria-label="Shortcut key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              style={{ minHeight: "44px", width: "100%" }}
            >
              {SHORTCUT_KEY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === "—" ? "None" : opt}
                </option>
              ))}
            </FormSelect>
          </label>

          <label
            style={{ display: "flex", flexDirection: "column", gap: "4px" }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 11px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              Replace With
            </span>
            <FormInput
              type="text"
              aria-label="Replace with"
              placeholder="Optional chat replacement"
              value={replaceWith}
              onChange={(e) => setReplaceWith(e.target.value)}
              style={inputStyle}
            />
          </label>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span
              style={{
                ...createTypographyStyle({
                  weight: "700",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.2",
                  family: t.font,
                }),
                color: V.ink,
              }}
            >
              Sequence Steps ({steps.length})
            </span>
            <div
              role="group"
              aria-label="Add gesture step"
              style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}
            >
              <ActionButton
                onClick={() => addStep("animation")}
                style={{ minHeight: "44px" }}
              >
                <Icon name="plus" size={14} /> ANIMATION
              </ActionButton>
              <ActionButton
                onClick={() => addStep("sound")}
                style={{ minHeight: "44px" }}
              >
                <Icon name="plus" size={14} /> SOUND
              </ActionButton>
              <ActionButton
                onClick={() => addStep("chat")}
                style={{ minHeight: "44px" }}
              >
                <Icon name="plus" size={14} /> CHAT
              </ActionButton>
              <ActionButton
                onClick={() => addStep("wait")}
                style={{ minHeight: "44px" }}
              >
                <Icon name="plus" size={14} /> WAIT
              </ActionButton>
            </div>
          </div>

          {steps.length === 0 ? (
            <div
              style={{
                padding: "16px",
                border: "1px dashed " + V.outv,
                borderRadius: V.rs,
                color: V.ink2,
                textAlign: "center",
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
              }}
            >
              No steps yet. Add Animation, Sound, Chat, or Wait steps above.
            </div>
          ) : (
            <div
              role="list"
              aria-label="Gesture steps"
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              {steps.map((step, index) => {
                const meta = STEP_META[step.type] || STEP_META.chat;
                return (
                  <div
                    key={step.id}
                    role="listitem"
                    data-step-type={step.type}
                    style={{
                      padding: "10px 12px",
                      border: "1px solid " + V.outv,
                      borderRadius: V.rs,
                      background: V.surf2,
                      display: "flex",
                      flexDirection: "column",
                      gap: "8px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "8px",
                        flexWrap: "wrap",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "6px",
                          color: V.ink,
                          ...createTypographyStyle({
                            weight: "700",
                            size: "var(--ktheme-font-size-micro, 11px)",
                            lineHeight: "1.2",
                            family: t.font,
                          }),
                        }}
                      >
                        <Icon
                          name={meta.icon}
                          size={14}
                          style={{ color: V.pri }}
                        />
                        <span>
                          {index + 1}. {meta.label}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <ActionButton
                          disabled={index === 0}
                          aria-label={`Move step ${index + 1} up`}
                          onClick={() => moveStep(index, -1)}
                          style={{ minHeight: "44px", minWidth: "44px" }}
                        >
                          <Icon name="arrow-up" size={14} />
                        </ActionButton>
                        <ActionButton
                          disabled={index === steps.length - 1}
                          aria-label={`Move step ${index + 1} down`}
                          onClick={() => moveStep(index, 1)}
                          style={{ minHeight: "44px", minWidth: "44px" }}
                        >
                          <Icon name="arrow-down" size={14} />
                        </ActionButton>
                        <ActionButton
                          danger
                          aria-label={`Remove step ${index + 1}`}
                          onClick={() => removeStep(index)}
                          style={{ minHeight: "44px", minWidth: "44px" }}
                        >
                          <Icon name="trash-2" size={14} />
                        </ActionButton>
                      </div>
                    </div>

                    {step.type === "animation" ? (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone ? "1fr" : "2fr 1fr",
                          gap: "8px",
                        }}
                      >
                        <FormInput
                          type="text"
                          aria-label={`Step ${index + 1} animation name`}
                          value={step.name}
                          onChange={(e) =>
                            updateStep(index, { name: e.target.value })
                          }
                          style={inputStyle}
                        />
                        <FormSelect
                          aria-label={`Step ${index + 1} animation action`}
                          value={step.action}
                          onChange={(e) =>
                            updateStep(index, { action: e.target.value })
                          }
                          style={{ minHeight: "44px" }}
                        >
                          <option value="start">Start</option>
                          <option value="stop">Stop</option>
                        </FormSelect>
                      </div>
                    ) : null}

                    {step.type === "sound" ? (
                      <FormInput
                        type="text"
                        aria-label={`Step ${index + 1} sound name`}
                        value={step.name}
                        onChange={(e) =>
                          updateStep(index, { name: e.target.value })
                        }
                        style={inputStyle}
                      />
                    ) : null}

                    {step.type === "chat" ? (
                      <FormInput
                        type="text"
                        aria-label={`Step ${index + 1} chat text`}
                        value={step.text}
                        onChange={(e) =>
                          updateStep(index, { text: e.target.value })
                        }
                        style={inputStyle}
                      />
                    ) : null}

                    {step.type === "wait" ? (
                      <div
                        style={{
                          display: "grid",
                          gridTemplateColumns: isPhone ? "1fr" : "1fr 2fr",
                          gap: "8px",
                        }}
                      >
                        <FormInput
                          type="text"
                          aria-label={`Step ${index + 1} wait seconds`}
                          value={step.seconds}
                          onChange={(e) =>
                            updateStep(index, { seconds: e.target.value })
                          }
                          style={inputStyle}
                        />
                        <FormSelect
                          aria-label={`Step ${index + 1} wait mode`}
                          value={step.waitMode}
                          onChange={(e) =>
                            updateStep(index, { waitMode: e.target.value })
                          }
                          style={{ minHeight: "44px" }}
                        >
                          <option value="time">Wait for time</option>
                          <option value="animation">Wait for animation</option>
                          <option value="both">
                            Wait for time & animation
                          </option>
                        </FormSelect>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
          gap: "8px",
          padding: "12px 16px",
          borderTop: "1px solid " + V.outv,
          background: V.surf2,
        }}
      >
        {onClose ? (
          <ActionButton onClick={onClose} style={{ minHeight: "44px" }}>
            CANCEL
          </ActionButton>
        ) : null}
        <ActionButton
          primary
          onClick={handleSave}
          style={{ minHeight: "44px" }}
        >
          SAVE GESTURE
        </ActionButton>
      </div>
    </section>
  );

  if (inline) return content;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabelledby="gesture-editor-title"
    >
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 980,
          background: "rgba(0, 0, 0, 0.55)",
          display: "flex",
          alignItems: isPhone ? "flex-end" : "center",
          justifyContent: "center",
          padding: isPhone ? "0" : "24px",
          boxSizing: "border-box",
        }}
      >
        {content}
      </div>
    </AccessibleDialogPortal>
  );
}
