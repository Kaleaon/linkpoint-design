import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { subView } from "../theme/constants.js";
import Icon from "../components/Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import FormInput from "../components/FormInput.jsx";

const INITIAL_MUTED_AVATARS = [
  {
    id: "av-block-1",
    name: "Griefing Spambot 9000",
    uuid: "4f2a9c11-9921-48ac-ba12-001928374610",
    date: "Sep 14, 2026",
    flags: { chat: true, voice: true, particles: true, offers: true },
  },
  {
    id: "av-block-2",
    name: "Rezday Confetti Bot",
    uuid: "11928301-8172-4029-bb12-901827364512",
    date: "Sep 09, 2026",
    flags: { chat: true, voice: false, particles: true, offers: false },
  },
  {
    id: "av-block-3",
    name: "Marrow Ashdown",
    uuid: "88210391-2219-4812-9901-192837465019",
    date: "Aug 28, 2026",
    flags: { chat: false, voice: true, particles: false, offers: false },
  },
];

const INITIAL_MUTED_OBJECTS = [
  {
    id: "obj-block-1",
    name: "Noisy Emitter Prim",
    uuid: "48fa9102-1200-41ab-8812-701920daeb41",
    owner: "Unknown Resident",
    reason: "Muted looping object sounds",
    date: "Sep 11, 2026",
  },
  {
    id: "obj-block-2",
    name: "Annoying Vendor Script",
    uuid: "99120481-2219-48ac-0012-771920182930",
    owner: "Commercial Promo Corp",
    reason: "Muted repetitive channel 0 local chat spam",
    date: "Sep 02, 2026",
  },
  {
    id: "obj-block-3",
    name: "Roadside Ad Board",
    uuid: "771920da-1102-4112-9901-881920192837",
    owner: "Mainland Ads Ltd",
    reason: "Muted popup offers & particle beams",
    date: "Aug 30, 2026",
  },
];

const INITIAL_MUTED_SOUNDS = [
  {
    id: "snd-block-1",
    uuid: "d8102938-4412-4091-8812-771920da0192",
    name: "High Pitch Horn Loop",
    date: "Sep 10, 2026",
  },
  {
    id: "snd-block-2",
    uuid: "bb291029-1928-4412-ba01-112938475610",
    name: "Ear Exploder Scream",
    date: "Aug 24, 2026",
  },
];

export default function MuteList() {
  const { state, actions } = useApp();
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const curSub = subView(state, "Mute List") || "ALL";

  const [avatars, setAvatars] = useState(INITIAL_MUTED_AVATARS);
  const [objects, setObjects] = useState(INITIAL_MUTED_OBJECTS);
  const [sounds, setSounds] = useState(INITIAL_MUTED_SOUNDS);
  const [query, setQuery] = useState("");

  const unblockAvatar = (id, name) => {
    setAvatars((prev) => prev.filter((a) => a.id !== id));
    actions.notify(`Unmuted resident: ${name}`);
  };

  const unblockObject = (id, name) => {
    setObjects((prev) => prev.filter((o) => o.id !== id));
    actions.notify(`Unmuted object: ${name}`);
  };

  const unblockSound = (id, name) => {
    setSounds((prev) => prev.filter((s) => s.id !== id));
    actions.notify(`Unmuted sound UUID: ${name}`);
  };

  const toggleFlag = (avId, flagKey) => {
    setAvatars((prev) =>
      prev.map((a) => {
        if (a.id === avId) {
          const updatedFlags = { ...a.flags, [flagKey]: !a.flags[flagKey] };
          return { ...a, flags: updatedFlags };
        }
        return a;
      })
    );
  };

  const openAddBlockModal = (type) => {
    actions.setDialog({
      icon: "shield-alert",
      kind: "BLOCK ENTITY",
      title: `Block New ${
        type === "AVATARS" || type === "RESIDENTS" || type === "ALL"
          ? "Resident"
          : type === "OBJECTS"
            ? "Object"
            : "Sound"
      }`,
      body: `Enter resident name or target UUID to immediately suppress all communications:`,
      meta: `Type: ${type} · Privacy Policy: Client-Side Block List`,
      buttons: [
        {
          label: "BLOCK BY NAME...",
          primary: true,
          pick: () => actions.notify(`Added new block rule`),
        },
        { label: "CANCEL", dim: true },
      ],
    });
  };

  const totalBlocked = avatars.length + objects.length + sounds.length;

  return (
    <ScreenContainer>
      {/* Header Banner */}
      <SurfacePanel
        accent={V.warn}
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
                color: V.warn || "#f59e0b",
                border: "1px solid " + V.outv,
                flexShrink: 0,
              }}
            >
              <Icon name="volume-x" size={22} />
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
                Block & Mute Manager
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
                {totalBlocked} total entries · {avatars.length} residents ·{" "}
                {objects.length} objects · {sounds.length} sounds
              </div>
            </div>
          </div>

          <ActionButton
            primary
            onClick={() => openAddBlockModal(curSub)}
            aria-label="Add new block rule"
          >
            <Icon name="plus" size={14} />
            <span>
              BLOCK{" "}
              {curSub === "AVATARS" || curSub === "RESIDENTS" || curSub === "ALL"
                ? "RESIDENT..."
                : curSub === "OBJECTS"
                  ? "OBJECT..."
                  : "SOUND..."}
            </span>
          </ActionButton>
        </div>
      </SurfacePanel>

      {/* Filter / Search Bar */}
      <SurfacePanel
        pad="6px 12px"
        style={{
          display: "flex",
          alignItems: "center",
          gap: LK?.gap || "var(--ktheme-gap, 8px)",
          minHeight: "44px",
        }}
      >
        <Icon name="search" size={16} style={{ color: V.ink2 }} />
        <FormInput
          type="text"
          placeholder="Search blocked entities by name or UUID..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            flex: 1,
            background: "transparent",
            border: "none",
            color: V.ink,
            ...createTypographyStyle({
              weight: "400",
              size: "var(--ktheme-font-size-small, 12px)",
              lineHeight: "1.4",
              family: t.font,
            }),
          }}
          aria-label="Search blocked entities"
        />
        {query && (
          <ActionButton
            compact
            onClick={() => setQuery("")}
            style={{
              background: "transparent",
              border: "none",
              color: V.ink2,
              cursor: "pointer",
              padding: `calc(${pad} * 0.35)`,
            }}
            aria-label="Clear search"
          >
            <Icon name="x" size={14} />
          </ActionButton>
        )}
      </SurfacePanel>

      {/* AVATARS / RESIDENTS SUB-VIEW */}
      {(curSub === "ALL" || curSub === "RESIDENTS" || curSub === "AVATARS") && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "8px",
          }}
        >
          {avatars.length === 0 ? (
            <div
              style={{
                padding: `calc(${pad} * 2)`,
                textAlign: "center",
                color: V.ink2,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
              }}
            >
              No residents are currently blocked.
            </div>
          ) : (
            avatars
              .filter(
                (a) =>
                  !query.trim() ||
                  a.name.toLowerCase().includes(query.toLowerCase()) ||
                  a.uuid.includes(query)
              )
              .map((av) => (
                <SurfacePanel
                  key={av.id}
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
                        alignItems: "flex-start",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                          color: V.warn || "#f59e0b",
                          border: "1px solid " + V.outv,
                        }}
                      >
                        <Icon name="user-x" size={18} />
                      </div>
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
                          {av.name}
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
                            marginTop: "2px",
                          }}
                        >
                          {av.uuid}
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
                          Blocked on: {av.date}
                        </div>
                      </div>
                    </div>

                    <ActionButton
                      onClick={() => unblockAvatar(av.id, av.name)}
                      aria-label={`Unmute ${av.name}`}
                    >
                      <Icon name="volume-2" size={13} />
                      <span>UNMUTE</span>
                    </ActionButton>
                  </div>

                  {/* Granular Block Flags */}
                  <div
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      flexWrap: "wrap",
                      borderTop: "1px solid " + V.outv,
                      paddingTop: "8px",
                      ...createTypographyStyle({
                        weight: "500",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
                      color: V.ink,
                    }}
                  >
                    {[
                      { key: "chat", label: "Text Chat" },
                      { key: "voice", label: "Voice" },
                      { key: "particles", label: "Particles" },
                      { key: "offers", label: "Inventory Offers" },
                    ].map(({ key, label }) => (
                      <label
                        key={key}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: LK?.gap || "var(--ktheme-gap, 8px)",
                          cursor: "pointer",
                          userSelect: "none",
                          minHeight: "44px",
                        }}
                      >
                        <FormInput
                          type="checkbox"
                          checked={av.flags[key]}
                          onChange={() => toggleFlag(av.id, key)}
                          style={{ accentColor: V.pri, cursor: "pointer" }}
                        />
                        <span>{label}</span>
                      </label>
                    ))}
                  </div>
                </SurfacePanel>
              ))
          )}
        </div>
      )}

      {/* OBJECTS SUB-VIEW */}
      {(curSub === "ALL" || curSub === "OBJECTS") && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "8px",
          }}
        >
          {objects.length === 0 ? (
            <div
              style={{
                padding: `calc(${pad} * 2)`,
                textAlign: "center",
                color: V.ink2,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
              }}
            >
              No objects are currently blocked.
            </div>
          ) : (
            objects
              .filter(
                (o) =>
                  !query.trim() ||
                  o.name.toLowerCase().includes(query.toLowerCase()) ||
                  o.uuid.includes(query)
              )
              .map((obj) => (
                <SurfacePanel
                  key={obj.id}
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
                        alignItems: "flex-start",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                          color: V.ink2,
                          border: "1px solid " + V.outv,
                        }}
                      >
                        <Icon name="box" size={18} />
                      </div>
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
                          {obj.name}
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
                            marginTop: "2px",
                          }}
                        >
                          UUID: {obj.uuid}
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
                          Owner: {obj.owner} · {obj.reason}
                        </div>
                      </div>
                    </div>

                    <ActionButton
                      onClick={() => unblockObject(obj.id, obj.name)}
                      aria-label={`Unblock ${obj.name}`}
                    >
                      <Icon name="check" size={13} />
                      <span>UNBLOCK</span>
                    </ActionButton>
                  </div>
                </SurfacePanel>
              ))
          )}
        </div>
      )}

      {/* SOUNDS SUB-VIEW */}
      {(curSub === "ALL" || curSub === "SOUNDS") && (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: LK.gap ?? "8px",
          }}
        >
          {sounds.length === 0 ? (
            <div
              style={{
                padding: `calc(${pad} * 2)`,
                textAlign: "center",
                color: V.ink2,
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-body, 13px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
              }}
            >
              No audio sounds are currently muted.
            </div>
          ) : (
            sounds
              .filter(
                (s) =>
                  !query.trim() ||
                  s.name.toLowerCase().includes(query.toLowerCase()) ||
                  s.uuid.includes(query)
              )
              .map((snd) => (
                <SurfacePanel
                  key={snd.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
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
                        color: V.ink2,
                        border: "1px solid " + V.outv,
                      }}
                    >
                      <Icon name="volume-x" size={18} />
                    </div>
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
                        {snd.name}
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
                          marginTop: "2px",
                        }}
                      >
                        UUID: {snd.uuid}
                      </div>
                    </div>
                  </div>

                  <ActionButton
                    onClick={() => unblockSound(snd.id, snd.name)}
                    aria-label={`Unmute sound ${snd.name}`}
                  >
                    <Icon name="volume-2" size={13} />
                    <span>UNMUTE</span>
                  </ActionButton>
                </SurfacePanel>
              ))
          )}
        </div>
      )}
    </ScreenContainer>
  );
}
