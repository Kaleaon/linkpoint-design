import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { PROFILE_BLOCKS } from "../data/content.js";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import Heading from "../components/Heading.jsx";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

// Ported from the `isProfile` <sc-if> block.
export default function Profile() {
  const {
    state,
    actions: { startIm, notify },
  } = useApp();
  const { LK } = useTheme();
  return (
    <ScreenContainer padding={0}>
      <div
        style={{
          position: "relative",
          height: "158px",
          background:
            "repeating-linear-gradient(135deg, var(--ktheme-surf2) 0 10px, var(--ktheme-surf) 10px 20px)",
          display: "flex",
          alignItems: "flex-end",
          padding: "12px",
        }}
      >
        <span
          style={{
            font: "400 10px/1 var(--ktheme-font, system-ui, sans-serif)",
            color: "var(--ktheme-ink2)",
          }}
        >
          profile banner — drop 2nd Life picture
        </span>
      </div>
      <div
        style={{
          padding: "0 16px",
          marginTop: "-36px",
          display: "flex",
          alignItems: "flex-end",
          gap: "12px",
        }}
      >
        <div
          style={{
            width: "76px",
            height: "76px",
            border: "1px solid var(--ktheme-outv)",
            background:
              "repeating-linear-gradient(45deg, var(--ktheme-surf2) 0 6px, var(--ktheme-surf) 6px 12px)",
          }}
        />
        <div style={{ paddingBottom: "6px" }}>
          <Heading
            level={1}
            style={{
              font: "600 17px/1.2 var(--ktheme-font, system-ui, sans-serif)",
            }}
          >
            Nyx Vaher
          </Heading>
          <div
            style={{
              font: "400 11px/1.3 var(--ktheme-font, system-ui, sans-serif)",
              color: "var(--ktheme-ink2)",
              marginTop: "4px",
            }}
          >
            nyx.vaher · online · Da Boom
          </div>
        </div>
      </div>
      <div style={{ display: "flex", gap: "8px", padding: "14px 16px" }}>
        <ActionButton
          primary
          flex={1}
          aria-label="Send IM"
          onClick={() => startIm("Nyx Vaher")}
        >
          <Icon name="message-square" size={16} />
          IM
        </ActionButton>
        <ActionButton
          flex={1}
          aria-label="Offer Teleport"
          onClick={() => notify("Nyx Vaher — TELEPORT OFFER SENT")}
        >
          <Icon name="zap" size={16} />
          OFFER TP
        </ActionButton>
        <ActionButton
          aria-label="More options"
          onClick={() => notify("Nyx Vaher — MORE OPTIONS")}
          style={{ width: "44px", padding: 0 }}
        >
          <Icon name="more-horizontal" size={18} />
        </ActionButton>
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK.gap ?? "12px",
          padding: "0 16px 16px",
        }}
      >
        {(
          PROFILE_BLOCKS[subView(state, "Profile")] ||
          PROFILE_BLOCKS["2ND LIFE"]
        ).map((pb) => (
          <SurfacePanel key={pb.label}>
            <Heading
              level={2}
              style={{
                font: "600 11px/1 var(--ktheme-font, system-ui, sans-serif)",
                letterSpacing: ".26em",
                color: "var(--ktheme-pri)",
                marginBottom: "8px",
              }}
            >
              {pb.label}
            </Heading>
            <div
              style={{
                font: "400 12px/1.65 var(--ktheme-font, system-ui, sans-serif)",
                color: "var(--ktheme-ink2)",
              }}
            >
              {pb.body}
            </div>
          </SurfacePanel>
        ))}
      </div>
    </ScreenContainer>
  );
}
