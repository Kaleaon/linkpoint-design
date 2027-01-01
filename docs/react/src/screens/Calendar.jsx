import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import Icon from "../components/Icon.jsx";

const INITIAL_EVENTS = [
  {
    id: "ev-1",
    title: "Acoustic Sunset Live",
    region: "Fogbound",
    time: "18:00 SLT",
    rating: "M",
    reminded: true,
  },
  {
    id: "ev-2",
    title: "PBR Materials Workshop",
    region: "Caledon Oxbridge",
    time: "19:30 SLT",
    rating: "G",
    reminded: false,
  },
  {
    id: "ev-3",
    title: "Midnight Steampunk Ball",
    region: "New Babbage",
    time: "21:00 SLT",
    rating: "M",
    reminded: false,
  },
];

export default function Calendar() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [events, setEvents] = useState(INITIAL_EVENTS);
  const [maturity, setMaturity] = useState("All");

  const filtered = events.filter(
    (e) => maturity === "All" || e.rating === maturity
  );

  const toggleReminder = (id) => {
    setEvents((prev) =>
      prev.map((e) => (e.id === id ? { ...e, reminded: !e.reminded } : e))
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
          <Icon name="clock" size={18} style={{ color: V.pri }} />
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
              In-World Events Calendar
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              {filtered.length} upcoming events · SLT schedule
            </div>
          </div>
        </div>
        <div style={{ display: "flex", gap }}>
          {["All", "G", "M", "A"].map((m) => (
            <ActionButton
              key={m}
              compact
              primary={maturity === m}
              onClick={() => setMaturity(m)}
            >
              {m}
            </ActionButton>
          ))}
        </div>
      </SurfacePanel>

      <div style={{ display: "flex", flexDirection: "column", gap }}>
        {filtered.map((ev) => (
          <SurfacePanel
            key={ev.id}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              flexWrap: "wrap",
            }}
          >
            <div>
              <div style={{ fontWeight: 700, color: V.ink }}>{ev.title}</div>
              <div
                style={{
                  fontSize: "var(--ktheme-font-size-micro, 11px)",
                  color: V.ink2,
                }}
              >
                {ev.time} · {ev.region} · Rating {ev.rating}
              </div>
            </div>
            <div style={{ display: "flex", gap }}>
              <ActionButton
                compact
                primary={ev.reminded}
                onClick={() => toggleReminder(ev.id)}
              >
                {ev.reminded ? "REMINDED" : "REMIND ME"}
              </ActionButton>
              <ActionButton
                compact
                onClick={() => actions.notify(`Teleporting to ${ev.region}`)}
              >
                TELEPORT
              </ActionButton>
            </div>
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
