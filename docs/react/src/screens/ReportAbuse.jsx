import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const ABUSE_CATEGORIES = [
  "Harassment",
  "Disturbing the Peace",
  "Fraud / Griefing",
  "Disclosure",
];

export default function ReportAbuse() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [category, setCategory] = useState("Harassment");
  const [suspect, setSuspect] = useState("");
  const [details, setDetails] = useState("");
  const [includeSnapshot, setIncludeSnapshot] = useState(true);

  const handleSubmit = () => {
    const target = suspect.trim() || "Unknown Resident";
    actions.notify(`Submitted ${category} abuse report for ${target}`);
    setSuspect("");
    setDetails("");
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.warn}
        style={{ display: "flex", flexDirection: "column", gap }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="flag" size={18} style={{ color: V.warn || V.pri }} />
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
              Report Abuse
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
                fontFamily: t.mfont,
              }}
            >
              Location: Da Boom &lt;128, 128, 25&gt;
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
          {ABUSE_CATEGORIES.map((cat) => (
            <ActionButton
              key={cat}
              compact
              primary={category === cat}
              onClick={() => setCategory(cat)}
            >
              {cat}
            </ActionButton>
          ))}
        </div>
      </SurfacePanel>

      <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
        <FormInput
          type="text"
          value={suspect}
          onChange={(e) => setSuspect(e.target.value)}
          placeholder="Suspect resident or object name..."
          aria-label="Suspect resident or object"
        />
        <FormInput
          type="text"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe incident details..."
          aria-label="Abuse report details"
        />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap,
            flexWrap: "wrap",
          }}
        >
          <ActionButton
            compact
            primary={includeSnapshot}
            onClick={() => setIncludeSnapshot((v) => !v)}
          >
            {includeSnapshot ? "SNAPSHOT ATTACHED" : "NO SNAPSHOT"}
          </ActionButton>
          <ActionButton primary onClick={handleSubmit}>
            SUBMIT REPORT
          </ActionButton>
        </div>
      </SurfacePanel>
    </ScreenContainer>
  );
}
