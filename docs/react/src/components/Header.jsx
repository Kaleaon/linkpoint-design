import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { LAYOUTS, resolveLayout } from "../theme/layouts.js";
import { PALETTES } from "../theme/palettes.js";
import { HEAD } from "../data/content.js";
import Icon from "./Icon.jsx";
import Heading from "./Heading.jsx";
import KInteractive from "./KInteractive.jsx";
import PivotHeader from "./PivotHeader.jsx";
import { retroBevelRaised } from "../theme/look.js";

// Ported from the five header <sc-if> blocks (hasHeader/isSweepHead/
// isPivotHead/isRuleHead/isPressHead) plus the shared title/subtitle lookup.
export default function Header() {
  const { state } = useApp();
  const { V, t, headLook, condPack, scr, isConsole } = useTheme();

  const L = resolveLayout(state.layout);
  const P = PALETTES[state.palette] || PALETTES.ink;
  const headMap = HEAD(
    L.name,
    P.name,
    {
      cleared: state.cacheCleared,
      limit: state.prefs.cacheLimit,
      loc: state.prefs.cacheLoc,
    },
    {
      lindenBalance: state.lindenBalance,
      exchangeRate: state.exchangeRate,
      lastSyncedAt: state.lastSyncedAt,
    }
  );
  const [rawTitle, rawSubtitle] = headMap[scr] || ["", ""];
  const title = rawTitle;
  const subtitle = condPack ? condPack.sub || null : rawSubtitle;

  if (headLook === "none" || headLook === "sweep") {
    // "sweep" head only renders outside the console frame (isSweepHead requires
    // !isConsole); when isConsole is true the console chrome draws its own title.
    if (headLook === "sweep" && !isConsole)
      return <SweepHead title={title} subtitle={subtitle} scr={scr} />;
    return null;
  }
  if (headLook === "pivot")
    return <PivotHeader subtitle={subtitle} />;
  if (headLook === "rule")
    return <RuleHead title={title} subtitle={subtitle} scr={scr} />;
  if (headLook === "editorial")
    return <EditorialHead title={title} subtitle={subtitle} scr={scr} />;
  return <StackHead title={title} subtitle={subtitle} scr={scr} />;
}

function StackHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { state, actions } = useApp();
  const isRetroOs = state.layout === "retro_os";
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  if (isRetroOs) {
    return (
      <div
        style={{
          flex: "none",
          margin: "6px 8px 4px",
          background: V.surf,
          ...retroBevelRaised(),
        }}
      >
        <div
          data-testid="retro-os-titlebar"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            minHeight: "44px",
            padding: "4px 6px 4px 10px",
            background: V.pri,
            color: V.onpri,
          }}
        >
          <Heading
            level={1}
            style={{
              flex: 1,
              minWidth: 0,
              font: "700 15px/1.15 " + t.dfont,
              letterSpacing: V.tls,
              color: V.onpri,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </Heading>
          {showLink ? (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "5px",
                height: "28px",
                padding: "0 8px",
                background: V.surf,
                ...retroBevelRaised(),
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "0px",
                  background: V.ok,
                }}
              />
              <span
                style={{
                  font: "700 10px/1 " + t.font,
                  letterSpacing: ".1em",
                  color: V.ok,
                }}
              >
                LINK
              </span>
            </div>
          ) : null}
          {headerIcons
            ? headerIcons.map((hi) => (
                <KInteractive
                  as="button"
                  key={hi.icon}
                  onClick={hi.pick}
                  label={hi.label}
                  className="retro-bevel-btn"
                  style={{
                    width: "44px",
                    height: "44px",
                    borderRadius: "0px",
                    background: V.surf,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: V.ink,
                    cursor: "pointer",
                    ...retroBevelRaised(),
                  }}
                >
                  <Icon name={hi.icon} size={18} />
                </KInteractive>
              ))
            : null}
        </div>
        {subtitle ? (
          <div
            style={{
              padding: "5px 10px",
              font: "400 11px/1.35 " + t.font,
              color: V.ink2,
              background: V.surf2,
              borderTop: "1px solid " + V.outv,
            }}
          >
            {subtitle}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div
      style={{
        flex: "none",
        display: "flex",
        alignItems: "center",
        gap: "12px",
        padding: "12px 16px 8px",
      }}
    >
      <div style={{ flex: 1, minWidth: 0 }}>
        <Heading
          level={1}
          style={{
            font: "700 21px/1.05 " + t.dfont,
            letterSpacing: V.tls,
            color: V.pri,
          }}
        >
          {title}
        </Heading>
        <div
          style={{
            font: "400 11px/1.4 " + t.font,
            color: V.ink2,
            marginTop: "4px",
          }}
        >
          {subtitle}
        </div>
      </div>
      {showLink ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            height: "32px",
            padding: "0 12px",
            border: "1px solid " + V.ok,
            borderRadius: V.rs,
            background: V.surf,
          }}
        >
          <span
            style={{
              width: "6px",
              height: "6px",
              borderRadius: "3px",
              background: V.ok,
            }}
          />
          <span
            style={{
              font: "600 10px/1 " + t.font,
              letterSpacing: ".2em",
              color: V.ok,
            }}
          >
            LINK
          </span>
        </div>
      ) : null}
      {headerIcons
        ? headerIcons.map((hi) => (
            <KInteractive
              as="button"
              key={hi.icon}
              onClick={hi.pick}
              label={hi.label}
              style={{
                width: "44px",
                height: "44px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.surf,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: V.pri,
                cursor: "pointer",
              }}
            >
              <Icon name={hi.icon} size={18} />
            </KInteractive>
          ))
        : null}
    </div>
  );
}

function SweepHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { actions } = useApp();
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <>
      <div
        style={{
          flex: "none",
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "10px 12px 6px 4px",
        }}
      >
        <span
          style={{
            display: "flex",
            alignItems: "center",
            height: "16px",
            padding: "0 8px",
            background: V.sec2,
            borderRadius: "8px 0 0 8px",
            flex: "none",
            font: "700 8.5px/1 " + t.dfont,
            color: V.bg,
            letterSpacing: ".1em",
          }}
        >
          01-4471
        </span>
        <span style={{ flex: 1, height: "6px", background: V.surf2 }} />
        <Heading
          level={1}
          style={{
            font: "700 22px/1 " + t.dfont,
            letterSpacing: ".14em",
            color: V.pri,
            flex: "none",
            textTransform: "uppercase",
          }}
        >
          {title}
        </Heading>
        {showLink ? (
          <span
            style={{
              display: "flex",
              alignItems: "center",
              height: "18px",
              padding: "0 8px",
              background: V.ok,
              color: V.onok || V.bg,
              borderRadius: "9px",
              font: "700 9px/1 " + t.dfont,
              letterSpacing: ".12em",
            }}
          >
            LINK
          </span>
        ) : null}
        {headerIcons
          ? headerIcons.map((hi) => (
              <span
                key={hi.icon}
                onClick={hi.pick}
                role="button"
                tabIndex={0}
                aria-label={hi.label}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    hi.pick();
                  }
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: "26px",
                  height: "18px",
                  background: V.sec,
                  color: V.bg,
                  borderRadius: "9px",
                  cursor: "pointer",
                }}
              >
                <Icon name={hi.icon} size={13} />
              </span>
            ))
          : null}
        <span
          style={{
            width: "36px",
            height: "16px",
            background: V.pri,
            borderRadius: "0 8px 8px 0",
            flex: "none",
          }}
        />
      </div>
      <div
        style={{
          flex: "none",
          padding: "0 12px 8px",
          font: "400 11px/1.4 " + t.font,
          letterSpacing: ".06em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
    </>
  );
}

function RuleHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { actions } = useApp();
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <div style={{ flex: "none", padding: "16px 16px 4px" }}>
      <div style={{ height: "1px", background: V.pri }} />
      <div style={{ height: "3px", borderBottom: "1px solid " + V.pri }} />
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
          padding: "12px 0 10px",
        }}
      >
        <Heading
          level={1}
          style={{
            textAlign: "center",
            font: "600 15px/1.1 " + t.dfont,
            letterSpacing: V.tls,
            color: V.pri,
            textIndent: V.tls,
          }}
        >
          {title}
        </Heading>
        {(showLink || (headerIcons && headerIcons.length)) && (
          <div
            style={{
              position: "absolute",
              right: 0,
              top: "50%",
              transform: "translateY(-50%)",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {showLink && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  height: "26px",
                  padding: "0 8px",
                  border: "1px solid " + V.ok,
                  borderRadius: "0px",
                  background: V.surf,
                }}
              >
                <span
                  style={{ width: "5px", height: "5px", background: V.ok }}
                />
                <span
                  style={{
                    font: "600 9px/1 " + t.font,
                    letterSpacing: ".15em",
                    color: V.ok,
                  }}
                >
                  LINK
                </span>
              </div>
            )}
            {headerIcons &&
              headerIcons.map((hi) => (
                <div
                  key={hi.icon}
                  onClick={hi.pick}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      hi.pick();
                    }
                  }}
                  role="button"
                  aria-label={hi.label}
                  tabIndex={0}
                  style={{
                    width: "32px",
                    height: "32px",
                    border: "1px solid " + V.outv,
                    borderRadius: "0px",
                    background: V.surf,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: V.pri,
                    cursor: "pointer",
                  }}
                >
                  <Icon name={hi.icon} size={15} />
                </div>
              ))}
          </div>
        )}
      </div>
      <div
        style={{
          textAlign: "center",
          font: "400 10px/1.4 " + t.font,
          letterSpacing: ".16em",
          color: V.ink2,
        }}
      >
        {subtitle}
      </div>
      <div style={{ height: "1px", background: V.outv, marginTop: "12px" }} />
    </div>
  );
}

function EditorialHead({ title, subtitle, scr }) {
  const { V, t } = useTheme();
  const { actions } = useApp();
  const showLink = scr === "Chat";
  const headerIcons =
    scr === "Friends"
      ? [
          {
            icon: "user-plus",
            label: "ADD FRIEND",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
          {
            icon: "search",
            label: "SEARCH",
            pick: () => actions.openSearch("Friends", "SEARCH"),
          },
        ]
      : scr === "Diagnostics"
        ? [
            {
              icon: "refresh-cw",
              label: "RE-RUN PROBE",
              pick: () => actions.notify("RE-RUN PROBE — 48ms"),
            },
          ]
        : null;

  return (
    <div
      style={{
        flex: "none",
        padding: "18px 18px 10px",
        borderBottom: "2px solid " + V.ink,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          gap: "12px",
        }}
      >
        <Heading
          level={1}
          style={{
            font: "600 27px/1.12 " + t.font,
            letterSpacing: "-.01em",
            color: V.ink,
            textTransform: "capitalize",
          }}
        >
          {title}
        </Heading>
        {(showLink || (headerIcons && headerIcons.length)) && (
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            {showLink && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "5px",
                  height: "24px",
                  padding: "0 8px",
                  border: "1px solid " + V.ok,
                  borderRadius: "2px",
                }}
              >
                <span
                  style={{
                    width: "5px",
                    height: "5px",
                    borderRadius: "2px",
                    background: V.ok,
                  }}
                />
                <span
                  style={{
                    font: "600 9px/1 " + t.font,
                    letterSpacing: ".1em",
                    color: V.ok,
                  }}
                >
                  LINK
                </span>
              </div>
            )}
            {headerIcons &&
              headerIcons.map((hi) => (
                <div
                  key={hi.icon}
                  onClick={hi.pick}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      hi.pick();
                    }
                  }}
                  role="button"
                  aria-label={hi.label}
                  tabIndex={0}
                  style={{
                    width: "32px",
                    height: "32px",
                    border: "1px solid " + V.outv,
                    borderRadius: "2px",
                    background: V.surf,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: V.pri,
                    cursor: "pointer",
                  }}
                >
                  <Icon name={hi.icon} size={15} />
                </div>
              ))}
          </div>
        )}
      </div>
      <div
        style={{
          font: "400 12px/1.5 " + t.font,
          color: V.ink2,
          marginTop: "6px",
          maxWidth: "46ch",
        }}
      >
        {subtitle}
      </div>
    </div>
  );
}
