import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import { panelLook } from "../theme/look.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

export default function Cache() {
  const { state, actions } = useApp();
  const { V, t, LK, bleed, pad, ink } = useTheme();
  const cardStyle = (accent) => panelLook(V, LK, pad, accent);

  const [cacheUsage, setCacheUsage] = useState({
    textures: 112,
    inventory: 42,
    audio: 18,
    vfs: 12,
  });

  const totalUsed = Object.values(cacheUsage).reduce((a, b) => a + b, 0);
  const cacheLimit = state.prefs?.cacheLimit || 512;
  const ratio = Math.min(1, totalUsed / cacheLimit);

  const clearSection = (sec, name) => {
    setCacheUsage((prev) => ({ ...prev, [sec]: 0 }));
    actions.notify(`Cleared ${name} (${cacheUsage[sec]} MB freed)`);
  };

  const purgeAll = () => {
    setCacheUsage({ textures: 0, inventory: 0, audio: 0, vfs: 0 });
    actions.purgeDiskCache();
    actions.notify("Entire disk cache purged. Will rebuild on relog.");
  };

  const actBtn = (primary = false, danger = false) => ({
    minHeight: "44px",
    padding: "0 12px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "6px",
    cursor: "pointer",
    background: primary ? V.pri : danger ? V.err || "#dc2626" : V.surf2,
    color: primary
      ? ink(V.pri, [V.bg, V.onpri, V.ink])
      : danger
        ? V.onerr || "var(--onerr, #fff)"
        : V.ink,
    border:
      "1px solid " + (primary ? V.pri : danger ? V.err || "#dc2626" : V.outv),
    borderRadius: V.rs,
    ...createTypographyStyle({
      weight: "700",
      size: "var(--ktheme-font-size-micro, 10px)",
      lineHeight: "1",
      family: t.dfont,
    }),
    letterSpacing: ".1em",
    whiteSpace: "nowrap",
  });

  return (
    <div
      style={{
        flex: 1,
        minHeight: 0,
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        gap: bleed ? "6px" : "10px",
        padding: bleed ? "8px 0 16px" : "8px 16px 16px",
      }}
    >
      {/* Cache Usage Hero Card */}
      <div
        style={{
          ...cardStyle(V.pri),
          display: "flex",
          flexDirection: "column",
          gap: "12px",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "40px",
                height: "40px",
                borderRadius: V.rs,
                background: V.surf2,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.pri,
                border: "1px solid " + V.outv,
                flexShrink: 0,
              }}
            >
              <Icon name="hard-drive" size={22} />
            </div>
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SYS-04-5100] NON-VOLATILE VFS CACHE STORE
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-base, 15px)",
                    lineHeight: "1.2",
                    family: t.dfont,
                  }),
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                Local Cache & Storage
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
                  marginTop: "2px",
                }}
              >
                Location: {state.prefs?.cacheLoc || "Internal flash storage"} ·
                Max limit: {cacheLimit} MB
              </div>
            </div>
          </div>

          <KInteractive
            as="button"
            onClick={purgeAll}
            style={actBtn(false, true)}
            aria-label="Purge entire disk cache"
          >
            <Icon name="trash-2" size={13} />
            <span>PURGE ENTIRE CACHE</span>
          </KInteractive>
        </div>

        {/* Capacity Meter Bar — Discrete Segmented Chunky Ticks */}
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.mfont || t.font,
              }),
            }}
          >
            <span style={{ color: V.ink }}>{totalUsed} MB used</span>
            <span style={{ color: V.ink2 }}>
              {cacheLimit - totalUsed} MB free
            </span>
          </div>
          <SegmentedMeter
            value={totalUsed}
            max={cacheLimit}
            segments={24}
            height={12}
            gap={2}
            label="Cache capacity meter"
            showReadout={false}
          />
        </div>
      </div>

      {/* Itemized Cache Sections */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: bleed ? "4px" : "8px",
        }}
      >
        {[
          {
            key: "textures",
            code: "SYS-04-TXTR",
            name: "Texture & Mesh Asset Cache",
            desc: "Cached diffuse, normal, and specular maps for in-world 3D rendering",
            icon: "image",
          },
          {
            key: "inventory",
            code: "SYS-04-INVT",
            name: "Inventory Hierarchy & Skeleton",
            desc: "Local cache of personal inventory folder hierarchy and item metadata",
            icon: "folder",
          },
          {
            key: "audio",
            code: "SYS-04-AUD0",
            name: "Sound Effects & Audio Cache",
            desc: "Cached spatial sound loops, gesture audio clips, and UI chimes",
            icon: "volume-2",
          },
          {
            key: "vfs",
            code: "SYS-04-VFST",
            name: "Virtual File System (VFS) Temp Data",
            desc: "Temporary client buffers, region terrain tiles, and object geometry indices",
            icon: "layers",
          },
        ].map(({ key, code, name, desc, icon }) => (
          <div
            key={key}
            style={{
              ...cardStyle(),
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                minWidth: 0,
                flex: 1,
              }}
            >
              <div
                style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: V.rs,
                  background: V.surf2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: V.pri,
                  border: "1px solid " + V.outv,
                }}
              >
                <Icon name={icon} size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".14em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [{code}]
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.2",
                      family: t.dfont,
                    }),
                    color: V.ink,
                    marginTop: "2px",
                  }}
                >
                  {name}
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
                    marginTop: "2px",
                  }}
                >
                  {desc}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    marginTop: "4px",
                  }}
                >
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.mfont || t.font,
                      }),
                      color: V.pri,
                    }}
                  >
                    {cacheUsage[key]} MB occupied
                  </span>
                  <SegmentedMeter
                    value={cacheUsage[key]}
                    max={200}
                    segments={10}
                    height={6}
                    gap={2}
                    label={`${name} usage`}
                    showReadout={false}
                    style={{ width: "90px" }}
                  />
                </div>
              </div>
            </div>

            <KInteractive
              as="button"
              onClick={() => clearSection(key, name)}
              style={actBtn(false)}
              aria-label={`Clear ${name}`}
            >
              <Icon name="refresh-cw" size={13} />
              <span>CLEAR</span>
            </KInteractive>
          </div>
        ))}
      </div>
    </div>
  );
}
