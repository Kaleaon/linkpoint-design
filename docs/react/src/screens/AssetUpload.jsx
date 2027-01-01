import { useState } from "react";
import { useAppActions } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";
import Icon from "../components/Icon.jsx";

const ASSET_KINDS = [
  { id: "texture", label: "Texture (PNG/TGA)", fee: 10 },
  { id: "sound", label: "Sound (WAV 10s)", fee: 10 },
  { id: "animation", label: "Animation (BVH)", fee: 10 },
  { id: "mesh", label: "Mesh (DAE/GLB)", fee: 11 },
];

export default function AssetUpload() {
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();
  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const [kindId, setKindId] = useState("texture");
  const [assetName, setAssetName] = useState("BrickWall_PBR_Albedo");
  const [queue, setQueue] = useState([
    {
      id: "q-1",
      name: "LanternGlow_Normal",
      kind: "Texture (PNG/TGA)",
      fee: 10,
    },
  ]);

  const activeKind = ASSET_KINDS.find((k) => k.id === kindId) || ASSET_KINDS[0];

  const handleUpload = () => {
    const cleanName = assetName.trim() || "Untitled Asset";
    setQueue((prev) => [
      {
        id: `q-${Date.now()}`,
        name: cleanName,
        kind: activeKind.label,
        fee: activeKind.fee,
      },
      ...prev,
    ]);
    actions.notify(`Queued upload "${cleanName}" (L$${activeKind.fee})`);
  };

  return (
    <ScreenContainer>
      <SurfacePanel
        accent={V.pri}
        style={{ display: "flex", flexDirection: "column", gap }}
      >
        <div style={{ display: "flex", alignItems: "center", gap }}>
          <Icon name="file-up" size={18} style={{ color: V.pri }} />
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
              Asset Upload Studio
            </div>
            <div
              style={{
                fontSize: "var(--ktheme-font-size-micro, 11px)",
                color: V.ink2,
              }}
            >
              Estimated upload fee: L${activeKind.fee} · Destination: My
              Inventory
            </div>
          </div>
        </div>

        <div style={{ display: "flex", gap, flexWrap: "wrap" }}>
          {ASSET_KINDS.map((k) => (
            <ActionButton
              key={k.id}
              compact
              primary={kindId === k.id}
              onClick={() => setKindId(k.id)}
            >
              {k.label}
            </ActionButton>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            gap,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <FormInput
            type="text"
            value={assetName}
            onChange={(e) => setAssetName(e.target.value)}
            placeholder="Asset name..."
            aria-label="Asset name"
            style={{ flex: 1, minWidth: "180px" }}
          />
          <ActionButton primary onClick={handleUpload}>
            UPLOAD (L${activeKind.fee})
          </ActionButton>
        </div>
      </SurfacePanel>

      <SurfacePanel style={{ display: "flex", flexDirection: "column", gap }}>
        <div
          style={{
            fontSize: "var(--ktheme-font-size-micro, 11px)",
            fontWeight: 700,
            color: V.pri,
            letterSpacing: ".12em",
          }}
        >
          RECENT UPLOAD QUEUE ({queue.length})
        </div>
        {queue.map((item) => (
          <div
            key={item.id}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              paddingTop: "6px",
              borderTop: "1px solid " + V.outv,
            }}
          >
            <div>
              <div style={{ fontWeight: 600, color: V.ink }}>{item.name}</div>
              <div
                style={{
                  fontSize: "var(--ktheme-font-size-micro, 11px)",
                  color: V.ink2,
                }}
              >
                {item.kind}
              </div>
            </div>
            <div
              style={{
                fontFamily: t.mfont,
                fontSize: "var(--ktheme-font-size-small, 12px)",
                color: V.pri,
              }}
            >
              L${item.fee}
            </div>
          </div>
        ))}
      </SurfacePanel>
    </ScreenContainer>
  );
}
