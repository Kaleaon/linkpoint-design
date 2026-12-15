import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import { panelLook } from "../theme/look.js";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";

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

  // D675 (mirror 596 / Android PR #848): per-grid web-storage
  // readout — same copy as vanilla. Clear-this, clear-all and
  // delete-grid stay distinct; shared fallback is shown openly.
  const wsMode = (state.webStorage || {}).mode || "isolated";
  const WS_COPY = {
    isolated: ["WEB STORAGE · PER-GRID STORE",
      "Media-on-a-prim and web panels for Agni use Agni's own cookie + local-storage store (14 cookies · 2.1 MB). Another grid's sessions never ride along, and switching grids never silently purges either store."],
    "clear-this": ["CLEAR THIS GRID ONLY",
      "Removes Agni's 14 cookies and 2.1 MB of web storage. Other grids keep theirs, and Agni stays in your grid list — clearing storage is not deleting the grid."],
    "clear-all": ["CLEAR ALL GRIDS ≠ DELETE GRID",
      "Clear-all empties every grid's web store (3 grids · 41 cookies · 5.8 MB) and keeps the grids themselves. Deleting a grid is a separate, named action that also removes its saved login — the two are never one button."],
    fallback: ["NO PER-GRID STORE · SHARED FALLBACK",
      "This platform offers no per-grid web store, so web panels share one profile. That is shown here, not hidden: cookies set on one grid may be visible on another until you clear them."],
  };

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
    font: "700 10.5px/1 " + t.dfont,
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
                  font: "700 9px/1 " + t.dfont,
                  letterSpacing: ".18em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SYS-04-5100] NON-VOLATILE VFS CACHE STORE
              </div>
              <div
                style={{
                  font: "700 15px/1.2 " + t.dfont,
                  color: V.ink,
                  marginTop: "2px",
                }}
              >
                Local Cache & Storage
              </div>
              <div
                style={{
                  font: "400 11px/1.3 " + t.font,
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
              font: "600 11.5px/1 " + (t.mfont || t.font),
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
                    font: "700 8.5px/1 " + t.dfont,
                    letterSpacing: ".14em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [{code}]
                </div>
                <div
                  style={{
                    font: "700 13px/1.2 " + t.dfont,
                    color: V.ink,
                    marginTop: "2px",
                  }}
                >
                  {name}
                </div>
                <div
                  style={{
                    font: "400 11px/1.3 " + t.font,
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
                      font: "600 11px/1 " + (t.mfont || t.font),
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

      {/* D675: per-grid web-storage readout, cyclable states. */}
      <div
        data-web-storage={wsMode}
        role="region"
        aria-label={"Web storage state: " + WS_COPY[wsMode][0] + ". " + WS_COPY[wsMode][1]}
        style={{
          display: "flex", flexDirection: "column", gap: "8px",
          border: "1px solid " + V.outv, borderRadius: V.rs,
          background: V.surf2, padding: "10px",
        }}
      >
        <div role="status" style={{ font: "700 10px/1.3 " + t.font, letterSpacing: ".08em", color: V.ink }}>
          {WS_COPY[wsMode][0]}
        </div>
        <div style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}>
          {WS_COPY[wsMode][1]}
        </div>
        <div style={{ font: "400 10px/1.5 " + t.font, color: V.ink2 }}>
          Scope and counts are stated before anything is cleared; a store that cannot be read shows as unknown, never as empty.
        </div>
        <button
          type="button"
          data-web-storage-cycle="true"
          aria-label="Show next web storage state"
          onClick={() => actions.cycleWebStorage()}
          style={{
            minHeight: "46px", display: "flex", alignItems: "center",
            justifyContent: "center", border: "1px solid " + V.outv,
            borderRadius: V.rs, background: "transparent",
            font: "700 10px/1 " + t.font, letterSpacing: ".08em",
            color: V.ink, cursor: "pointer",
          }}
        >
          NEXT STATE
        </button>
      </div>
    </div>
  );
}
