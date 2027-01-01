import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Icon from "../components/Icon.jsx";
import { TabGroup, TabList, Tab, TabPanel } from "../components/TabGroup.jsx";

const STUDIO_TABS = [
  { id: "AUTO RULES", label: "AUTO RULES · 01" },
  { id: "ROUTINES", label: "ROUTINES · 02" },
];

const INITIAL_RULES = [
  {
    id: "rule-1",
    name: "Auto-Mute Spam Flood",
    trigger: "Local chat > 6 lines / 3s",
    action: "Mute sender + notify",
    enabled: true,
  },
  {
    id: "rule-2",
    name: "Arrive Home Lighting",
    trigger: "Enter region Da Boom",
    action: "Apply Sunset EEP + Enable AO",
    enabled: true,
  },
  {
    id: "rule-3",
    name: "RLVa Safe Guard",
    trigger: "Relay force-TP request",
    action: "Require explicit approval",
    enabled: false,
  },
];

const INITIAL_ROUTINES = [
  {
    id: "rt-1",
    name: "Concert Mode",
    steps: "Switch to Evening Outfit -> Teleport to Fogbound -> Set Draw 64m",
    lastRun: "Yesterday",
  },
  {
    id: "rt-2",
    name: "Builder Studio Prep",
    steps: "Teleport Home -> Enable Grid Snap -> Open Build Tools",
    lastRun: "2 hours ago",
  },
];

export default function RoutinesAndRules() {
  const actions = useAppActions();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [activeTab, setActiveTab] = useState("AUTO RULES");
  const [killSwitch, setKillSwitch] = useState(false);
  const [rules, setRules] = useState(INITIAL_RULES);
  const [activeBanner, setActiveBanner] = useState(null);

  const activeIndex = Math.max(
    0,
    STUDIO_TABS.findIndex((tab) => tab.id === activeTab)
  );

  const toggleRule = (id) => {
    setRules((prev) =>
      prev.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const runRoutine = (routine) => {
    if (killSwitch) {
      actions.notify("Kill-switch is engaged — disengage to run routines");
      return;
    }
    setActiveBanner(`Running "${routine.name}"`);
    actions.notify(`Executed routine: ${routine.name}`);
  };

  return (
    <ScreenContainer>
      <TabGroup
        as={null}
        activeIndex={activeIndex}
        onSelect={(idx) => {
          const tab = STUDIO_TABS[idx];
          if (tab) setActiveTab(tab.id);
        }}
      >
        {/* Telemetry & Kill-Switch Header */}
        <SurfacePanel
          accent={killSwitch ? V.err : V.pri}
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
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: V.rs,
                  background: V.surf2,
                  border: "1px solid " + V.outv,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: killSwitch ? V.err : V.pri,
                }}
              >
                <Icon name="zap" size={18} />
              </div>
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
                  Routines & Automation Rules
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
                  {rules.filter((r) => r.enabled).length}/{rules.length} rules
                  active · {INITIAL_ROUTINES.length} quick routines
                </div>
              </div>
            </div>

            <ActionButton
              primary={killSwitch}
              onClick={() => {
                const next = !killSwitch;
                setKillSwitch(next);
                setActiveBanner(null);
                actions.notify(
                  next
                    ? "Automation kill-switch ENGAGED"
                    : "Automation kill-switch disengaged"
                );
              }}
            >
              {killSwitch ? "DISENGAGE KILL-SWITCH" : "EMERGENCY STOP"}
            </ActionButton>
          </div>

          {activeBanner && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: `calc(${pad} * 0.5) ${pad}`,
                borderRadius: V.rs,
                background: V.surf2,
                border: "1px solid " + V.outv,
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.ink,
              }}
            >
              <span>{activeBanner}</span>
              <ActionButton compact onClick={() => setActiveBanner(null)}>
                UNDO / DISMISS
              </ActionButton>
            </div>
          )}

          <TabList
            aria-label="Automation studio sections"
            style={{ display: "flex", gap, flexWrap: "wrap" }}
          >
            {STUDIO_TABS.map((tab, idx) => (
              <Tab
                key={tab.id}
                as={ActionButton}
                index={idx}
                primary={activeTab === tab.id}
                compact
              >
                {tab.label}
              </Tab>
            ))}
          </TabList>
        </SurfacePanel>

        {/* AUTO RULES TAB */}
        {activeTab === "AUTO RULES" && (
          <TabPanel
            index={0}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            {rules.map((rule) => (
              <SurfacePanel
                key={rule.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: V.ink }}>
                    {rule.name}
                  </div>
                  <div
                    style={{
                      fontSize: "var(--ktheme-font-size-micro, 11px)",
                      color: V.ink2,
                    }}
                  >
                    When: {rule.trigger} → {rule.action}
                  </div>
                </div>
                <ActionButton
                  compact
                  primary={rule.enabled && !killSwitch}
                  onClick={() => toggleRule(rule.id)}
                >
                  {rule.enabled ? "ENABLED" : "PAUSED"}
                </ActionButton>
              </SurfacePanel>
            ))}
          </TabPanel>
        )}

        {/* ROUTINES TAB */}
        {activeTab === "ROUTINES" && (
          <TabPanel
            index={1}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            {INITIAL_ROUTINES.map((routine) => (
              <SurfacePanel
                key={routine.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: V.ink }}>
                    {routine.name}
                  </div>
                  <div
                    style={{
                      fontSize: "var(--ktheme-font-size-micro, 11px)",
                      color: V.ink2,
                    }}
                  >
                    {routine.steps} · Last run: {routine.lastRun}
                  </div>
                </div>
                <ActionButton
                  compact
                  primary
                  onClick={() => runRoutine(routine)}
                >
                  RUN NOW
                </ActionButton>
              </SurfacePanel>
            ))}
          </TabPanel>
        )}
      </TabGroup>
    </ScreenContainer>
  );
}
