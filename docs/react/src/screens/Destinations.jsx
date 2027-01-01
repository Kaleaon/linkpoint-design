import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const GUIDE_CATEGORIES = [
  "Editors' Picks",
  "Music",
  "Roleplay",
  "Art",
  "Shopping",
];

const MATURITY_FILTERS = ["All", "G", "M", "A"];

const DESTINATIONS_DATA = [
  {
    id: "dest-1",
    title: "Caledon Oxbridge University",
    region: "Caledon Oxbridge",
    coords: "<128, 128, 26>",
    category: "Editors' Picks",
    rating: "G",
    avatars: 34,
    summary:
      "Historic Victorian campus and new-resident orientation courtyard.",
  },
  {
    id: "dest-2",
    title: "Fogbound Blues Club",
    region: "Fogbound",
    coords: "<142, 96, 22>",
    category: "Music",
    rating: "M",
    avatars: 51,
    summary: "Live acoustic and blues sets hosted nightly on the boardwalk.",
  },
  {
    id: "dest-3",
    title: "New Babbage Clockwork Docks",
    region: "New Babbage",
    coords: "<88, 164, 31>",
    category: "Roleplay",
    rating: "M",
    avatars: 27,
    summary: "Steampunk canals, airships, and active narrative roleplay.",
  },
  {
    id: "dest-4",
    title: "Linden Endowment for the Arts",
    region: "LEA6",
    coords: "<120, 120, 24>",
    category: "Art",
    rating: "G",
    avatars: 19,
    summary:
      "Rotating interactive 3D sculptures and immersive shader galleries.",
  },
  {
    id: "dest-5",
    title: "Gridline Mesh Market",
    region: "Da Boom",
    coords: "<64, 190, 28>",
    category: "Shopping",
    rating: "A",
    avatars: 43,
    summary: "PBR materials, avatar attachments, and curated creator demos.",
  },
];

export default function Destinations() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [category, setCategory] = useState("Editors' Picks");
  const [maturity, setMaturity] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = DESTINATIONS_DATA.filter((d) => {
    if (maturity !== "All" && d.rating !== maturity) return false;
    if (category !== "Editors' Picks" && d.category !== category) return false;
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      d.title.toLowerCase().includes(q) ||
      d.region.toLowerCase().includes(q) ||
      d.summary.toLowerCase().includes(q)
    );
  });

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
                color: V.pri,
              }}
            >
              <Icon name="compass" size={18} />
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
                Destination Guide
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
                Curated Second Life & OpenSim regions · {filtered.length} shown
              </div>
            </div>
          </div>

          <ActionButton compact onClick={() => actions.setScreen("Map")}>
            OPEN WORLD MAP
          </ActionButton>
        </div>

        <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
          {GUIDE_CATEGORIES.map((cat) => (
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
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="search" size={16} style={{ color: V.ink2 }} />
          <FormInput
            type="text"
            placeholder="Search destination regions or keywords..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search destinations"
            style={{
              flex: 1,
              background: "transparent",
              border: "none",
              color: V.ink,
            }}
          />
          <div style={{ display: "flex", gap }}>
            {MATURITY_FILTERS.map((m) => (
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
        </div>
      </SurfacePanel>

      <div style={{ display: "flex", flexDirection: "column", gap }}>
        {filtered.map((dest) => (
          <SurfacePanel
            key={dest.id}
            style={{ display: "flex", flexDirection: "column", gap }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                gap,
                flexWrap: "wrap",
              }}
            >
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    color: V.ink,
                  }}
                >
                  {dest.title}
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1.3",
                      family: t.mfont,
                    }),
                    color: V.ink2,
                  }}
                >
                  {dest.region} {dest.coords} · Rating {dest.rating} ·{" "}
                  {dest.avatars} avatars online
                </div>
              </div>
              <div style={{ display: "flex", gap }}>
                <ActionButton
                  compact
                  onClick={() => {
                    actions.setScreen("Map");
                    actions.notify(`Centered map on ${dest.region}`);
                  }}
                >
                  MAP
                </ActionButton>
                <ActionButton
                  compact
                  primary
                  onClick={() =>
                    actions.notify(
                      `Teleporting to ${dest.title} (${dest.region})`
                    )
                  }
                >
                  TELEPORT
                </ActionButton>
              </div>
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.ink2,
              }}
            >
              {dest.summary}
            </div>
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
