import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { CACHE_ROWS, cacheRows, cacheUsed } from "../data/content.js";
import Icon from "../components/Icon.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

export default function Cache() {
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const { V, t, LK = {} } = useTheme();

  const rows = cacheRows(state.cacheCleared);
  const totalUsed = cacheUsed(state.cacheCleared);
  const cacheLimit = state.prefs?.cacheLimit || 512;
  const freeSpace = Math.max(0, cacheLimit - totalUsed);

  const clearSection = (key, name) => {
    actions.clearCache(key, name);
  };

  const purgeAll = () => {
    actions.clearAllCache();
  };

  return (
    <ScreenContainer>
      {/* Cache Usage Hero Card */}
      <SurfacePanel
        accent={V.pri}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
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

          <ActionButton
            danger
            onClick={purgeAll}
            aria-label="Purge entire disk cache"
          >
            <Icon name="trash-2" size={13} />
            <span>PURGE ENTIRE CACHE</span>
          </ActionButton>
        </div>

        {/* Capacity Meter Bar — Discrete Segmented Chunky Ticks */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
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
            <span style={{ color: V.ink2 }}>{freeSpace} MB free</span>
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
      </SurfacePanel>

      {/* Itemized Cache Sections */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: LK.gap ?? "8px",
        }}
      >
        {rows.map(({ key, name, note, icon, mb }) => {
          const baseRow = CACHE_ROWS.find((r) => r.key === key);
          const rowMax = Math.max(baseRow?.mb || 100, mb, 1);
          const code = "SYS-04-" + key.toUpperCase();
          return (
            <SurfacePanel
              key={key}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                    {note}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                      {mb} MB occupied
                    </span>
                    <SegmentedMeter
                      value={mb}
                      max={rowMax}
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

              <ActionButton
                onClick={() => clearSection(key, name)}
                aria-label={`Clear ${name}`}
              >
                <Icon name="refresh-cw" size={13} />
                <span>CLEAR</span>
              </ActionButton>
            </SurfacePanel>
          );
        })}
      </div>
    </ScreenContainer>
  );
}
