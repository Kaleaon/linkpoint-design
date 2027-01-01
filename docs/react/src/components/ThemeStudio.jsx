import { useContext, useId, useRef, useState } from "react";
import {
  useOptionalAppActions,
  useOptionalAppState,
} from "../context/AppContext.jsx";
import { ThemeTokensContext, ThemeContext } from "../context/ThemeContext.jsx";
import {
  EDITABLE_THEME_TOKENS,
  auditCustomThemeContrast,
  resolveCustomThemeColors,
} from "../theme/customTheme.js";
import { FAMILIES, PALETTES } from "../theme/palettes.js";
import { validateThemeJson } from "../theme/themeValidator.js";
import {
  LAYOUTS,
  PRIMARY_LAYOUT_KEYS,
  LAYOUT_ALIASES,
} from "../theme/layouts.js";
import { previewCardChromeStyle } from "../theme/look.js";
import Icon from "./Icon.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";

const STUDIO_TABS = ["CUSTOMIZE", "PALETTES", "LAYOUTS"];

function AppThemeStudio({ app, open: controlledOpen, onClose } = {}) {
  const [internalOpen, setInternalOpen] = useState(false);
  const [importError, setImportError] = useState(null);
  const [studioTab, setStudioTab] = useState("CUSTOMIZE");
  const fileRef = useRef(null);
  const tabRefs = useRef([]);
  const tabIdPrefix = useId();
  const tokensCtx = useContext(ThemeTokensContext);
  const legacyThemeCtx = useContext(ThemeContext);
  const themeTokens = tokensCtx || legacyThemeCtx;
  const V = themeTokens?.V;

  const state = app?.state || { customTheme: null };
  const actions = app?.actions || {};
  const open = controlledOpen ?? internalOpen;
  const setOpen = (value) => {
    if (controlledOpen === undefined) setInternalOpen(value);
    if (!value) onClose?.();
  };
  const theme = state?.customTheme;
  const basePaletteColors = open ? PALETTES[state.palette]?.c : null;
  const resolvedCustomColors =
    open && theme?.colors
      ? resolveCustomThemeColors(theme.colors, basePaletteColors)
      : null;
  const contrastWarnings = open
    ? auditCustomThemeContrast(resolvedCustomColors, basePaletteColors)
    : [];

  const handleTabKeyDown = (event, index) => {
    let nextIndex = null;
    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % STUDIO_TABS.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + STUDIO_TABS.length) % STUDIO_TABS.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = STUDIO_TABS.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    setStudioTab(STUDIO_TABS[nextIndex]);
    tabRefs.current[nextIndex]?.focus();
  };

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

  const activeTabSlug = studioTab.toLowerCase();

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
            <div
              className="theme-studio-tabs"
              role="tablist"
              aria-label="Theme Studio sections"
            >
              {STUDIO_TABS.map((tab, index) => {
                const slug = tab.toLowerCase();
                const isSelected = studioTab === tab;
                return (
                  <button
                    key={tab}
                    ref={(el) => {
                      tabRefs.current[index] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`${tabIdPrefix}-tab-${slug}`}
                    aria-selected={isSelected}
                    aria-controls={`${tabIdPrefix}-panel-${slug}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setStudioTab(tab)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    {tab}
                  </button>
                );
              })}
            </div>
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
                    type="button"
                    className="theme-studio-alert-dismiss"
                    onClick={() => setImportError(null)}
                    aria-label="Dismiss error"
                  >
                    ×
                  </button>
                </div>
              )}
              <div
                role="tabpanel"
                id={`${tabIdPrefix}-panel-${activeTabSlug}`}
                aria-labelledby={`${tabIdPrefix}-tab-${activeTabSlug}`}
              >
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
                                      <i
                                        style={{ background: palette.c.surf }}
                                      />
                                      <i
                                        style={{ background: palette.c.pri }}
                                      />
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
                        const isActive =
                          state.layout === key ||
                          LAYOUT_ALIASES[state.layout] === key;
                        const previewChrome =
                          layout.look?.previewCardChrome || "STANDARD";
                        return (
                          <button
                            key={key}
                            type="button"
                            className={
                              isActive ? "theme-layout-active" : undefined
                            }
                            data-preview-card-chrome={previewChrome}
                            style={previewCardChromeStyle(
                              previewChrome,
                              V,
                              isActive
                            )}
                            onClick={() => actions.setLayout?.(key)}
                            aria-pressed={isActive}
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
                    {contrastWarnings.length > 0 && (
                      <div className="theme-contrast-warning" role="status">
                        <strong>Low contrast</strong>
                        <span>
                          {contrastWarnings
                            .map(
                              (warning) =>
                                `${warning.label}: ${warning.ratio.toFixed(
                                  1
                                )}:1`
                            )
                            .join("; ")}
                        </span>
                      </div>
                    )}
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
                          basePaletteColors?.[key] ??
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
                    <p className="theme-hint">
                      Changes preview instantly. Save keeps them in this
                      browser; a link or JSON file can be shared with anyone.
                    </p>
                  </>
                )}
              </div>
            </div>
            <footer className="theme-studio-footer">
              <div className="theme-actions">
                <button type="button" onClick={actions.saveTheme}>
                  SAVE TO DEVICE
                </button>
                <button type="button" onClick={actions.shareTheme}>
                  COPY SHARE LINK
                </button>
                <button type="button" onClick={actions.downloadTheme}>
                  EXPORT JSON
                </button>
                <button type="button" onClick={() => fileRef.current?.click()}>
                  IMPORT
                </button>
                <button
                  type="button"
                  className="theme-reset"
                  onClick={handleReset}
                >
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
            </footer>
          </div>
        ) : null}
      </AccessibleDialogPortal>
    </div>
  );
}

export default function ThemeStudio(props) {
  const stateCtx = useOptionalAppState();
  const actions = useOptionalAppActions();
  if (!stateCtx) return null;
  return (
    <AppThemeStudio
      app={{ state: stateCtx.state, actions: actions || {} }}
      {...props}
    />
  );
}
