import { useThemeTokens } from "../context/ThemeContext.jsx";
import Icon from "./Icon.jsx";

// D258 (P2): the collapsible colour-preset groups — Android
// AppearancePicker.kt (c3c5a6e0), AppearanceColourPackSection.
// All groups start minimized; the active-preset summary stays visible
// even then; family chips filter the groups shown; a group's preview
// strip is the active palette's five tokens when it holds the active
// preset, else the first six palettes' pri. Group headers and palette
// rows are 56px min-height with a 44px floor on the expand-all button
// and the family chips (the house touch floor); the selected row
// carries a 2px group-accent border, the palette-picker idiom.
export default function PresetGroups({ pg }) {
  const { V, t } = useThemeTokens();

  const keyDown = (fn) => (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (fn) fn();
    }
  };

  const swatch = (col, size) => ({
    width: size,
    height: size,
    flex: "none",
    borderRadius: "2px",
    border: "1px solid " + V.outv,
    background: col,
  });

  return (
    <div
      data-preset-groups
      style={{
        marginTop: "11px",
        display: "flex",
        flexDirection: "column",
        gap: "8px",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
        <span
          style={{
            flex: 1,
            font: "700 10.5px/1 " + t.font,
            letterSpacing: ".16em",
            color: V.ink,
          }}
        >
          {pg.title}
        </span>
        <div
          onClick={pg.expandPick}
          onKeyDown={keyDown(pg.expandPick)}
          role="button"
          tabIndex={0}
          aria-label={`${pg.expandLabel} preset groups`}
          style={{
            height: "44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 12px",
            border: "1px solid " + V.outv,
            borderRadius: V.rs,
            font: "700 10.5px/1 " + t.font,
            letterSpacing: ".16em",
            color: V.pri,
            cursor: "pointer",
          }}
        >
          {pg.expandLabel}
        </div>
      </div>

      <div
        data-preset-active
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          border: "1px solid " + V.outv,
          borderRadius: V.rs,
          background: V.surf2,
          padding: "8px 10px",
        }}
      >
        <span style={{ display: "flex", gap: "3px", flex: "none" }}>
          {pg.activeSwatches.map((col, i) => (
            <span key={i} style={swatch(col, "14px")} />
          ))}
        </span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span
            style={{
              display: "block",
              font: "600 11.5px/1.4 " + t.font,
              color: V.ink,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            Active: {pg.activeName}
          </span>
          <span
            style={{
              display: "block",
              font: "400 10.5px/1.4 " + t.font,
              color: V.ink2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {pg.activeFamily} · Tap any preset group below to expand
          </span>
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Filter preset groups by family"
        style={{ display: "flex", gap: "6px", overflowX: "auto" }}
      >
        {pg.families.map((f) => (
          <div
            key={f.name}
            onClick={f.pick}
            onKeyDown={keyDown(f.pick)}
            role="radio"
            aria-checked={f.selected}
            tabIndex={0}
            style={{
              flex: "none",
              height: "44px",
              display: "flex",
              alignItems: "center",
              padding: "0 12px",
              border: "1px solid " + (f.selected ? V.pri : V.outv),
              borderRadius: V.rs,
              font: "600 10.5px/1 " + t.font,
              letterSpacing: ".08em",
              color: f.selected ? V.pri : V.ink,
              background: f.selected ? V.surf2 : "transparent",
              cursor: "pointer",
            }}
          >
            {f.label}
          </div>
        ))}
      </div>

      {pg.groups.map((g) => {
        const accent = V[g.accent] || V.pri;
        return (
          <div
            key={g.name}
            data-preset-group={g.name}
            style={{
              border:
                g.containsActive || g.expanded
                  ? "1.5px solid " + accent
                  : "1px solid " + V.outv,
              borderRadius: V.rs,
              background: V.surf,
              overflow: "hidden",
            }}
          >
            <div
              onClick={g.togglePick}
              onKeyDown={keyDown(g.togglePick)}
              role="button"
              tabIndex={0}
              aria-expanded={g.expanded}
              aria-label={`${g.name} preset group, ${g.count} presets`}
              style={{
                minHeight: "56px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 10px",
                cursor: "pointer",
              }}
            >
              <Icon
                name={g.expanded ? "chevron-down" : "chevron-right"}
                size={14}
                style={{ flex: "none", color: V.pri }}
              />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span
                  style={{
                    display: "block",
                    font: "600 11.5px/1.4 " + t.font,
                    color: V.ink,
                  }}
                >
                  {g.name} · {g.count}
                </span>
                {g.activeName ? (
                  <span
                    style={{
                      display: "block",
                      font: "400 10.5px/1.4 " + t.font,
                      color: V.ink2,
                    }}
                  >
                    Active: {g.activeName}
                  </span>
                ) : null}
              </span>
              <span style={{ display: "flex", gap: "3px", flex: "none" }}>
                {g.preview.map((col, i) => (
                  <span key={i} style={swatch(col, "14px")} />
                ))}
              </span>
            </div>
            {g.expanded ? (
              <div
                style={{
                  borderTop: "1px solid " + V.outv,
                  padding: "8px 10px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "8px",
                }}
              >
                {g.rows.map((r) => (
                  <div
                    key={r.key}
                    onClick={r.pick}
                    onKeyDown={keyDown(r.pick)}
                    role="button"
                    tabIndex={0}
                    aria-pressed={r.selected}
                    aria-label={`Apply preset ${r.name}`}
                    style={{
                      minHeight: "56px",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      border: r.selected
                        ? "2px solid " + accent
                        : "1px solid " + V.outv,
                      borderRadius: V.rs,
                      background: V.surf2,
                      padding: "8px 10px",
                      cursor: "pointer",
                    }}
                  >
                    <span
                      style={{ display: "flex", gap: "3px", flex: "none" }}
                    >
                      {r.swatches.map((col, i) => (
                        <span key={i} style={swatch(col, "18px")} />
                      ))}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span
                        style={{
                          display: "block",
                          font: "600 11.5px/1.4 " + t.font,
                          color: V.ink,
                        }}
                      >
                        {r.name}
                      </span>
                      <span
                        style={{
                          display: "block",
                          font: "400 10.5px/1.4 " + t.font,
                          color: V.ink2,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {r.note}
                      </span>
                    </span>
                    <Icon
                      name={r.light ? "sun" : "moon"}
                      size={13}
                      style={{ flex: "none", color: V.sec2 }}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
