import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import TogglePillGroup from "../components/TogglePillGroup.jsx";
import SegmentedMeter from "../components/SegmentedMeter.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";

export default function Parcel() {
  const { state, actions } = useApp();
  const { V, t, LK = {}, ink, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Parcel") || "GENERAL";

  const parcelAudio = state.parcelAudio || {};
  const [localStreamPlaying, setLocalStreamPlaying] = useState(false);
  const [localStreamUrl, setLocalStreamUrl] = useState(
    "http://stream.sl-radio.net:8000/live"
  );
  const streamUrl =
    parcelAudio.url !== undefined ? parcelAudio.url : localStreamUrl;
  const streamPlaying =
    parcelAudio.status !== undefined
      ? parcelAudio.status === "playing" || parcelAudio.status === "loading"
      : localStreamPlaying;
  const setStreamUrl = (nextUrl) => {
    if (typeof actions.setParcelAudioUrl === "function") {
      actions.setParcelAudioUrl(nextUrl);
    } else {
      setLocalStreamUrl(nextUrl);
    }
  };
  const setStreamPlaying = (nextPlaying) => {
    if (typeof actions.setParcelAudioStatus === "function") {
      actions.setParcelAudioStatus(nextPlaying ? "playing" : "stopped", null);
    } else {
      setLocalStreamPlaying(nextPlaying);
    }
  };
  const [mediaUrl, setMediaUrl] = useState(
    "https://bay-city-builds.example/board"
  );

  const primUsed = 1240;
  const primCap = 1875;
  const primRatio = Math.min(1, primUsed / primCap);

  return (
    <ScreenContainer>
      {/* Parcel Hero Card */}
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
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <Icon name="map-pin" size={24} style={{ color: V.pri }} />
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
                [ENV-01-7720] PARCEL DOMAIN & BOUNDS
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
                Linden Public Park
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1.3",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginTop: "2px",
                }}
              >
                Da Boom &lt;128, 128, 26&gt; · 4,096 m²
              </div>
            </div>
          </div>
          <span
            style={{
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
              background: V.priC,
              color: V.onpriC,
              borderRadius: V.rs,
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".1em",
              flex: "none",
            }}
          >
            GENERAL
          </span>
        </div>

        <div
          style={{
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.6",
              family: t.font,
            }),
            color: V.ink2,
          }}
        >
          Historic green public reserve on the continent of Sansara. Open for
          public events, gatherings, and building exploration.
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
          }}
        >
          <ActionButton
            primary
            label="Teleport here"
            onClick={() =>
              actions.teleportToRegion("Da Boom", "<128, 128, 26>")
            }
          >
            <Icon name="zap" size={14} />
            TELEPORT HERE
          </ActionButton>
          <ActionButton
            label="Create landmark"
            onClick={() => actions.saveLandmark("Linden Public Park")}
          >
            <Icon name="star" size={14} />
            LANDMARK
          </ActionButton>
          <ActionButton
            label="Region info"
            onClick={() =>
              actions.notify("Region: Da Boom · Server 2026.09 · Channel Main")
            }
          >
            <Icon name="info" size={14} />
            ABOUT REGION
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* Sub-view: GENERAL */}
      {curSub === "GENERAL" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          {/* Prim / Land Capacity */}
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
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <Icon name="layers" size={16} style={{ color: V.pri }} />
                <div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".16em",
                      color: V.sec2 || V.pri,
                    }}
                  >
                    [OPS-03-5512] RESOURCE ALLOCATION
                  </div>
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".14em",
                      color: V.pri,
                    }}
                  >
                    PARCEL PRIM CAPACITY
                  </span>
                </div>
              </div>
              <span
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink,
                }}
              >
                {primUsed} / {primCap} prims ({Math.round(primRatio * 100)}%)
              </span>
            </div>

            {/* Discrete Segmented Chunky Bar Meter */}
            <SegmentedMeter
              value={primUsed}
              max={primCap}
              segments={24}
              height={12}
              gap={2}
              label="Parcel prim capacity"
              showReadout={false}
            />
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
              {primCap - primUsed} prims available for rezzing on this parcel.
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                marginTop: "4px",
              }}
            >
              {[
                { label: "OWNER PRIMS", count: 840 },
                { label: "GROUP PRIMS", count: 320 },
                { label: "OTHERS PRIMS", count: 80 },
                { label: "TEMP PRIMS", count: 0 },
              ].map((p) => (
                <div
                  key={p.label}
                  style={{
                    padding: `calc(${pad} * 0.65)`,
                    background: V.surf2,
                    borderRadius: V.rs,
                  }}
                >
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".1em",
                      color: V.ink2,
                    }}
                  >
                    {p.label}
                  </div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-medium, 14px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      color: V.ink,
                      marginTop: "4px",
                    }}
                  >
                    {p.count}
                  </div>
                </div>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                marginTop: "4px",
              }}
            >
              <ActionButton
                danger
                label="Return others' prims"
                onClick={() =>
                  actions.notify("Returned 80 unassociated prims to inventory")
                }
              >
                RETURN OTHERS&apos; PRIMS
              </ActionButton>
            </div>
          </SurfacePanel>

          {/* Ownership & Group */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".16em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SEC-02-4190] PARCEL TITLE &amp; ESTATE RECORDS
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".14em",
                  color: V.pri,
                  marginTop: "2px",
                }}
              >
                OWNERSHIP &amp; ACCESS
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  PARCEL OWNER
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                    marginTop: "3px",
                  }}
                >
                  Governor Linden
                </div>
              </div>
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  GROUP DEED
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                    marginTop: "3px",
                  }}
                >
                  Linden Dept. of Public Works
                </div>
              </div>
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  SALE STATUS
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                    marginTop: "3px",
                  }}
                >
                  Not for sale
                </div>
              </div>
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  SNAPSHOT ACCESS
                </div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-body, 13px)",
                      lineHeight: "1.3",
                      family: t.font,
                    }),
                    color: V.ink,
                    marginTop: "3px",
                  }}
                >
                  Public allowed
                </div>
              </div>
            </div>
          </SurfacePanel>

          {/* Parcel Rules & Flags */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".16em",
                  color: V.sec2 || V.pri,
                }}
              >
                [SEC-03-1204] SIMULATOR PERMISSIONS &amp; FLAGS
              </div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".14em",
                  color: V.pri,
                  marginTop: "2px",
                }}
              >
                PARCEL FLAGS
              </div>
            </div>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              {[
                { name: "Voice Chat", ok: true },
                { name: "Run Scripts", ok: true },
                { name: "Fly Enabled", ok: true },
                { name: "Push Restricted", ok: true },
                { name: "Safe Area (No Damage)", ok: true },
                { name: "Create Objects", ok: false },
                { name: "Edit Terrain", ok: false },
              ].map((flag) => (
                <div
                  key={flag.name}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: LK?.gap || "var(--ktheme-gap, 8px)",
                    padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                    background: V.surf2,
                    borderRadius: V.rs,
                  }}
                >
                  <Icon
                    name={flag.ok ? "check" : "x"}
                    size={14}
                    style={{ color: flag.ok ? V.ok || V.pri : V.ink2 }}
                  />
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      color: V.ink,
                    }}
                  >
                    {flag.name}
                  </span>
                </div>
              ))}
            </div>
          </SurfacePanel>
        </div>
      )}

      {/* Sub-view: MEDIA */}
      {curSub === "MEDIA" && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "10px",
          }}
        >
          {/* Audio / Music Stream */}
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
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <Icon name="radio" size={18} style={{ color: V.pri }} />
                <div>
                  <div
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".16em",
                      color: V.sec2 || V.pri,
                    }}
                  >
                    [COM-02-1840] SPATIAL AUDIO STREAM
                  </div>
                  <span
                    style={{
                      ...createTypographyStyle({
                        weight: "700",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.dfont,
                      }),
                      letterSpacing: ".14em",
                      color: V.pri,
                    }}
                  >
                    PARCEL AUDIO STREAM
                  </span>
                </div>
              </div>
              <span
                style={{
                  padding: `calc(${pad} * 0.25) calc(${pad} * 0.5)`,
                  background: streamPlaying ? V.ok || V.pri : V.surf2,
                  color: streamPlaying ? V.bg : V.ink2,
                  borderRadius: V.rs,
                  ...createTypographyStyle({
                    weight: "700",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.dfont,
                  }),
                  letterSpacing: ".08em",
                }}
              >
                {streamPlaying ? "STREAMING LIVE" : "STOPPED"}
              </span>
            </div>

            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginBottom: "4px",
                }}
              >
                AUDIO URL
              </div>
              <FormInput
                type="text"
                aria-label="Audio URL"
                value={streamUrl}
                onChange={(e) => setStreamUrl(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "36px",
                  padding: `0 ${pad}`,
                  background: V.bg,
                  color: V.ink,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <ActionButton
                primary={!streamPlaying}
                label={
                  streamPlaying ? "Stop audio stream" : "Play audio stream"
                }
                onClick={() => {
                  setStreamPlaying(!streamPlaying);
                  actions.notify(
                    streamPlaying
                      ? "Stream playback stopped"
                      : "Connecting to parcel audio stream..."
                  );
                }}
              >
                <Icon name={streamPlaying ? "pause" : "play"} size={14} />
                {streamPlaying ? "STOP STREAM" : "PLAY STREAM"}
              </ActionButton>

              <div
                style={{
                  marginLeft: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                }}
              >
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "500",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
                    color: V.ink2,
                  }}
                >
                  VOL:
                </span>
                <TogglePillGroup
                  ariaLabel="Audio stream volume"
                  options={["Muted", "25%", "50%", "70%", "100%"].map((v) => ({
                    value: v,
                    label: v,
                    ariaLabel: `Volume ${v}`,
                  }))}
                  value={state.prefs.volume}
                  onChange={(v) => actions.setPref("volume", v)}
                  compact
                  gap={`calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`}
                  buttonStyle={(_opt, on) => ({
                    padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
                    background: on ? V.pri : V.surf2,
                    color: on ? ink(V.pri, [V.bg, V.onpri, V.ink]) : V.ink2,
                    border: "1px solid " + (on ? V.pri : V.outv),
                    borderRadius: V.rs,
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    cursor: "pointer",
                  })}
                />
              </div>
            </div>
          </SurfacePanel>

          {/* Shared Media (MOAP) */}
          <SurfacePanel
            style={{
              display: "flex",
              flexDirection: "column",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
              <Icon name="monitor-play" size={18} style={{ color: V.pri }} />
              <div>
                <div
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".16em",
                    color: V.sec2 || V.pri,
                  }}
                >
                  [MED-01-3310] SHARED MEDIA &amp; PRIM FACES
                </div>
                <span
                  style={{
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.dfont,
                    }),
                    letterSpacing: ".14em",
                    color: V.pri,
                  }}
                >
                  SHARED MEDIA (MOAP)
                </span>
              </div>
            </div>

            <div>
              <div
                style={{
                  ...createTypographyStyle({
                    weight: "500",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                  color: V.ink2,
                  marginBottom: "4px",
                }}
              >
                MEDIA URL
              </div>
              <FormInput
                type="text"
                aria-label="Media URL"
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  height: "36px",
                  padding: `0 ${pad}`,
                  background: V.bg,
                  color: V.ink,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
              }}
            >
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
                Dimensions: 512 × 512 · Texture face 2 · HTML5 WebGL
              </div>
              <ActionButton
                label="Reload media"
                onClick={() =>
                  actions.notify("Reloaded parcel shared media texture")
                }
              >
                <Icon name="refresh-cw" size={13} />
                RELOAD MEDIA
              </ActionButton>
            </div>
          </SurfacePanel>
        </div>
      )}
    </ScreenContainer>
  );
}
