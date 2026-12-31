import { useState } from "react";
import { useThemeTokens } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import Icon from "./Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "./TabGroup.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export const CONTENT_READER_SHEETS = [
  {
    id: "notecard-viewer-sheet",
    label: "Notecard",
    androidSource: "NotecardViewerSheet.kt",
    icon: "file-text",
    meta: "Creator: Nyx Vaher · Modified today",
    body: "Welcome to Bay City Builders. Sandbox rez zones reset every 4 hours. Please keep script time under 0.5 ms per attachment.",
    primaryAction: "COPY TEXT",
  },
  {
    id: "texture-preview-sheet",
    label: "Texture",
    androidSource: "TexturePreviewSheet.kt",
    icon: "image",
    meta: "1024×1024 · JPEG2000 · Copy/Mod",
    body: "High-resolution architectural facade diffuse texture cached locally. Pinch or click zoom to inspect mip levels.",
    primaryAction: "SAVE SNAPSHOT",
  },
  {
    id: "landmark-detail-sheet",
    label: "Landmark",
    androidSource: "LandmarkDetailSheet.kt",
    icon: "compass",
    meta: "secondlife://Bay%20City%20-%20Hollywood/112/44/51",
    body: "Waterfront plaza and tramway hub in Bay City. Maturity rating: Adult. 18 residents currently in region.",
    primaryAction: "TELEPORT HERE",
  },
  {
    id: "script-output-sheet",
    label: "Script Log",
    androidSource: "ScriptOutputSheet.kt",
    icon: "terminal",
    meta: "Channel 0 / DEBUG_CHANNEL · 42 lines",
    body: "[08:14:22] door_controller.lsl: State ready (Mono 14.2 KB)\n[08:14:29] door_controller.lsl: Touch event from Ruth Resident",
    primaryAction: "COPY LOG",
  },
  {
    id: "object-inspect-sheet",
    label: "Object Info",
    androidSource: "ObjectInspectSheet.kt",
    icon: "box",
    meta: "Owner: Kit Sandalwood · 3 Land Impact",
    body: "Permissions: Copy, Modify, No-Transfer. Physics shape: Convex Hull. Contains 2 scripts and 1 configuration notecard.",
    primaryAction: "SHOW ON MAP",
  },
  {
    id: "group-notice-reader-sheet",
    label: "Group Notice",
    androidSource: "GroupNoticeReaderSheet.kt",
    icon: "bell",
    meta: "Bay City Builders · Attachment included",
    body: "Weekly build showcase starts Friday at 18:00 SLT. Claim the attached landmark to jump directly to the exhibition pier.",
    primaryAction: "CLAIM ATTACHMENT",
  },
  {
    id: "parcel-info-sheet",
    label: "Parcel Info",
    androidSource: "ParcelInfoSheet.kt",
    icon: "map",
    meta: "1,024 m² · General · Audio stream active",
    body: "Public access enabled. Object entry allowed for group members. Parcel music stream: ambient-synth-radio.ogg.",
    primaryAction: "COPY SLURL",
  },
];

// Interactive reference view for the Content Reader Sheet overlay archetype.
// Covers all 7 Android content reader sheets with typography scaling and utility actions.
export default function ContentReaderSheet({
  isOpen = true,
  inline = false,
  formFactor = "phone",
  initialSheetId = CONTENT_READER_SHEETS[0].id,
  onAction,
  onClose,
}) {
  const { V, t } = useThemeTokens();
  const [sheetId, setSheetId] = useState(initialSheetId);
  const [largeText, setLargeText] = useState(false);
  const [feedback, setFeedback] = useState("");

  const activeIndex = Math.max(
    0,
    CONTENT_READER_SHEETS.findIndex((s) => s.id === sheetId)
  );
  const sheet = CONTENT_READER_SHEETS[activeIndex];

  const isPhone = formFactor === "phone";
  const isTablet = formFactor === "tablet";

  const panelStyle = {
    width: isPhone ? "100%" : isTablet ? "480px" : "560px",
    maxWidth: "100%",
    maxHeight: isPhone ? "88vh" : isTablet ? "90vh" : "82vh",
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

  const body = (
    <section
      aria-label={`Content Reader Sheet: ${sheet.label}`}
      data-archetype="content-reader-sheet"
      data-form-factor={formFactor}
      style={panelStyle}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "10px",
          padding: "12px 16px",
          borderBottom: "1px solid " + V.outv,
        }}
      >
        <Icon name={sheet.icon} size={18} style={{ color: V.pri }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            id="content-reader-title"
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
            {sheet.label}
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
            {sheet.androidSource}
          </div>
        </div>
        <button
          type="button"
          aria-pressed={largeText}
          onClick={() => setLargeText((prev) => !prev)}
          style={{
            minHeight: "44px",
            padding: "0 10px",
            border: "1px solid " + (largeText ? V.pri : V.outv),
            borderRadius: V.rs,
            background: largeText ? V.priC : V.surf2,
            color: largeText ? V.onpriC : V.ink,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "600",
              size: "var(--ktheme-font-size-micro, 11px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          {largeText ? "Aa LARGE" : "Aa NORMAL"}
        </button>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Content Reader Sheet"
            style={{
              minWidth: "44px",
              minHeight: "44px",
              padding: "0 10px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.surf2,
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
            CLOSE
          </button>
        ) : null}
      </div>

      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const item = CONTENT_READER_SHEETS[idx];
          if (item) {
            setSheetId(item.id);
            setFeedback("");
          }
        }}
      >
        <TabList
          aria-label="Content Reader Sheet variants"
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "6px",
            padding: "8px 16px",
            borderBottom: "1px solid " + V.outv,
            background: V.surf2,
          }}
        >
          {CONTENT_READER_SHEETS.map((item, idx) => {
            const active = item.id === sheet.id;
            return (
              <Tab
                key={item.id}
                as="button"
                type="button"
                index={idx}
                style={{
                  minHeight: "44px",
                  padding: "0 10px",
                  border: "1px solid " + (active ? V.pri : V.outv),
                  borderRadius: V.rs,
                  background: active ? V.pri : V.surf,
                  color: active ? V.onpri : V.ink,
                  cursor: "pointer",
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 11px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              >
                {item.label}
              </Tab>
            );
          })}
        </TabList>

        <TabPanel
          index={activeIndex}
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          <div
            style={{
              padding: "8px 16px",
              borderBottom: "1px solid " + V.outv,
              background: V.bg,
              color: V.ink2,
              ...createTypographyStyle({
                weight: "500",
                size: "var(--ktheme-font-size-micro, 11px)",
                lineHeight: "1.3",
                family: t.font,
              }),
            }}
          >
            {sheet.meta}
          </div>

          <div
            style={{
              flex: 1,
              overflowY: "auto",
              padding: "16px",
              background: V.bg,
              color: V.ink,
              whiteSpace: "pre-wrap",
              ...createTypographyStyle({
                weight: "400",
                size: largeText
                  ? "var(--ktheme-font-size-large, 16px)"
                  : "var(--ktheme-font-size-body, 13px)",
                lineHeight: "1.6",
                family: t.font,
              }),
            }}
          >
            {sheet.body}
          </div>
        </TabPanel>
      </TabGroup>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "8px",
          padding: "10px 16px",
          borderTop: "1px solid " + V.outv,
          background: V.surf2,
        }}
      >
        <span
          role="status"
          style={{
            ...createTypographyStyle({
              weight: "500",
              size: "var(--ktheme-font-size-micro, 11px)",
              lineHeight: "1.2",
              family: t.font,
            }),
            color: V.pri,
          }}
        >
          {feedback || "Scrollable reader · Esc or backdrop dismisses"}
        </span>
        <button
          type="button"
          data-primary="true"
          onClick={() => {
            setFeedback(`${sheet.primaryAction} triggered`);
            if (onAction) onAction(sheet.id);
          }}
          style={{
            minHeight: "44px",
            padding: "0 14px",
            border: "1px solid " + V.pri,
            borderRadius: V.rs,
            background: V.pri,
            color: V.onpri,
            cursor: "pointer",
            ...createTypographyStyle({
              weight: "700",
              size: "var(--ktheme-font-size-micro, 11px)",
              lineHeight: "1",
              family: t.font,
            }),
          }}
        >
          {sheet.primaryAction}
        </button>
      </div>
    </section>
  );

  if (inline) return isOpen ? body : null;

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      ariaLabelledby="content-reader-title"
    >
      <div
        onClick={(e) => {
          if (e.target === e.currentTarget && onClose) onClose();
        }}
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 970,
          background: V.scrim || V.bg,
          display: "flex",
          alignItems: isPhone ? "flex-end" : "center",
          justifyContent: isTablet ? "flex-end" : "center",
          padding: isPhone ? 0 : "16px",
        }}
      >
        {body}
      </div>
    </AccessibleDialogPortal>
  );
}
