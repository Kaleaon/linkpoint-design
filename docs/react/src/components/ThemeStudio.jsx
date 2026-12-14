import React, { useContext, useRef, useState } from "react";
import {
  ThemeStudio as UnifiedThemeStudio,
  KthemeContext,
} from "@ktheme/react";
import { lum, ratio } from "../theme/color.js";
import { AppContext } from "../context/AppContext.jsx";
import { EDITABLE_THEME_TOKENS } from "../theme/customTheme.js";
import { FAMILIES, PALETTES } from "../theme/palettes.js";
import { validateThemeJson } from "../theme/themeValidator.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  LAYOUT_ALIASES,
} from "../theme/layouts.js";
import Icon from "./Icon.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

function StandaloneThemeStudio({ open: controlledOpen, onClose } = {}) {
  const app = useContext(AppContext);
  if (!app) {
    const kthemeCtx = useContext(KthemeContext);
    if (!kthemeCtx) return null;
    return <UnifiedThemeStudio embedded={false} />;
  }

  const state = app?.state || { customTheme: null };
  const actions = app?.actions || {};
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value) => {
    if (controlledOpen === undefined) setInternalOpen(value);
    if (!value) onClose?.();
  };
  const [importError, setImportError] = useState(null);
  const [studioTab, setStudioTab] = useState("CUSTOMIZE");
  const fileRef = useRef(null);
  const theme = state?.customTheme;
  const contrastWarnings = theme?.colors
    ? [
        ["Text on background", theme.colors.ink, theme.colors.bg],
        ["Text on surface", theme.colors.ink, theme.colors.surf],
        ["Muted text on background", theme.colors.ink2, theme.colors.bg],
        ["Primary text on background", theme.colors.pri, theme.colors.bg],
      ]
        .map(([label, foreground, background]) => ({
          label,
          ratio: ratio(foreground, background),
        }))
        .filter((warning) => warning.ratio < 4.5)
    : [];

  const importFile = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const validation = validateThemeJson(text);
      if (!validation.valid) {
        setImportError(validation.errors.join("; "));
      } else {
        const ok = await actions.importTheme?.(text);
        if (!ok) {
          setImportError("Theme import failed. Check that the theme is valid.");
        }
      }
    } catch (err) {
      setImportError(
        `File import error: ${err.message || "Unable to read file."}`
      );
    } finally {
      if (event.target) event.target.value = "";
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleReset = () => {
    setImportError(null);
    actions.resetTheme?.();
  };

  return (
    <div className="theme-studio">
      {controlledOpen === undefined && (
        <button
          className="theme-studio-trigger"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
        >
          <span className="theme-studio-icon">◈</span>
          <span>
            <strong>THEME STUDIO</strong>
            <small>{theme ? theme.name : "Make this palette your own"}</small>
          </span>
          <span aria-hidden="true">{open ? "−" : "+"}</span>
        </button>
      )}
      <AccessibleDialogPortal
        isOpen={open && Boolean(theme)}
        isModal={true}
        onClose={() => setOpen(false)}
        ariaLabel="Theme Studio"
      >
        {theme ? (
          <div className="theme-studio-dialog">
            <header className="theme-studio-appbar">
              {controlledOpen !== undefined ? (
                <button
                  type="button"
                  className="theme-studio-back"
                  onClick={() => setOpen(false)}
                  aria-label="Close Theme Studio"
                >
                  <Icon name="chevron-left" size={20} />
                </button>
              ) : (
                <span className="theme-studio-app-icon" aria-hidden="true">
                  ◈
                </span>
              )}
              <div className="theme-studio-title">
                <strong>Theme Studio</strong>
                <small>{theme.name}</small>
              </div>
              {controlledOpen !== undefined ? (
                <button
                  type="button"
                  className="theme-studio-save"
                  onClick={() => actions.saveTheme?.()}
                >
                  Save
                </button>
              ) : (
                <button
                  type="button"
                  className="theme-studio-back"
                  onClick={() => setOpen(false)}
                  aria-label="Close Theme Studio"
                >
                  ×
                </button>
              )}
            </header>
            <nav
              className="theme-studio-tabs"
              aria-label="Theme Studio sections"
            >
              {["CUSTOMIZE", "PALETTES", "LAYOUTS"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  aria-selected={studioTab === tab}
                  onClick={() => setStudioTab(tab)}
                >
                  {tab}
                </button>
              ))}
            </nav>
            <div className="theme-studio-body">
              {importError && (
                <div
                  className="theme-studio-alert"
                  role="alert"
                  aria-live="polite"
                >
                  <span className="theme-studio-alert-message">
                    {importError}
                  </span>
                  <button
                    className="theme-studio-alert-dismiss"
                    onClick={() => setImportError(null)}
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              )}
              {studioTab === "PALETTES" && (
                <section className="theme-preset-section">
                  <h2>Colour palettes</h2>
                  <div className="theme-palette-families">
                    {FAMILIES.map((family) => (
                      <div key={family.name} className="theme-palette-family">
                        <h3 className="theme-palette-family-heading">
                          {family.name}
                        </h3>
                        <div className="theme-palette-grid">
                          {family.keys
                            .filter((key) => PALETTES[key])
                            .map((key) => {
                              const palette = PALETTES[key];
                              return (
                                <button
                                  key={key}
                                  type="button"
                                  className={
                                    state.palette === key
                                      ? "theme-palette-active"
                                      : undefined
                                  }
                                  onClick={() => actions.setPalette?.(key)}
                                  aria-pressed={state.palette === key}
                                >
                                  <span
                                    className="theme-palette-swatch"
                                    aria-hidden="true"
                                  >
                                    <i style={{ background: palette.c.bg }} />
                                    <i style={{ background: palette.c.surf }} />
                                    <i style={{ background: palette.c.pri }} />
                                  </span>
                                  <span>{palette.name}</span>
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
              {studioTab === "LAYOUTS" && (
                <section className="theme-preset-section">
                  <h2>App layouts</h2>
                  <div className="theme-layout-grid">
                    {PRIMARY_LAYOUT_KEYS.map((key) => {
                      const layout = LAYOUTS[key];
                      if (!layout) return null;
                      const active =
                        state.layout === key ||
                        LAYOUT_ALIASES[state.layout] === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          className={active ? "theme-layout-active" : undefined}
                          onClick={() => actions.setLayout?.(key)}
                          aria-pressed={active}
                        >
                          <strong>{layout.name}</strong>
                          <span>{layout.nav}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}
              {studioTab === "CUSTOMIZE" && (
                <>
                  <label className="theme-name">
                    THEME NAME
                    <input
                      value={theme.name}
                      maxLength={48}
                      onChange={(e) => actions.renameTheme?.(e.target.value)}
                    />
                  </label>
                  <div className="theme-colors">
                    {EDITABLE_THEME_TOKENS.map(([key, label]) => {
                      // D81/D82/D85: an imported/saved theme may predate an optional token
                      // (onerr, onok, onwarn). The effective value is the base palette's — the
                      // runtime merge fills a missing key from it — so the editor
                      // shows that until the user picks a colour, instead of
                      // crashing on theme.colors[key].toUpperCase().
                      const value =
                        theme.colors[key] ??
                        PALETTES[state.palette]?.c?.[key] ??
                        theme.colors.ink;
                      return (
                        <label className="color-field" key={key}>
                          <span>{label}</span>
                          <span className="color-control">
                            <input
                              type="color"
                              value={value}
                              onChange={(e) =>
                                actions.setThemeColor?.(key, e.target.value)
                              }
                              aria-label={`${label} color`}
                            />
                            <code>{value.toUpperCase()}</code>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                  <div className="theme-actions">
                    <button onClick={actions.saveTheme}>SAVE TO DEVICE</button>
                    <button onClick={actions.shareTheme}>
                      COPY SHARE LINK
                    </button>
                    <button onClick={actions.downloadTheme}>EXPORT JSON</button>
                    <button onClick={() => fileRef.current?.click()}>
                      IMPORT
                    </button>
                    <button className="theme-reset" onClick={handleReset}>
                      RESET
                    </button>
                  </div>
                  <input
                    ref={fileRef}
                    className="visually-hidden"
                    type="file"
                    accept="application/json,.json"
                    aria-label="Import theme JSON file"
                    tabIndex={-1}
                    onChange={importFile}
                  />
                  <p className="theme-hint">
                    Changes preview instantly. Save keeps them in this browser;
                    a link or JSON file can be shared with anyone.
                  </p>
                  {contrastWarnings.length > 0 && (
                    <div className="theme-contrast-warning" role="status">
                      <strong>Low contrast</strong>
                      <span>
                        {contrastWarnings
                          .map(
                            (warning) =>
                              `${warning.label}: ${warning.ratio.toFixed(1)}:1`
                          )
                          .join("; ")}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        ) : null}
      </AccessibleDialogPortal>
    </div>
  );
}

export default function ThemeStudio(props) {
  const kctx = useContext(KthemeContext);
  if (kctx && props.open === undefined) {
    return (
      <UnifiedThemeStudio
        embedded={false}
        contrastAuditFn={ratio}
        luminanceFn={lum}
        {...props}
      />
    );
  }
  return <StandaloneThemeStudio {...props} />;
}
