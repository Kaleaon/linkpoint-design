import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useKeyboardInset } from "../hooks/useKeyboardInset.js";
import Icon from "../components/Icon.jsx";
import LinkpointCanvasLogo from "../components/LinkpointCanvasLogo.tsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import {
  bugFormatTime,
  bugSeverityLabel,
} from "../data/bugreport.js";

// Refined Login / Splash Page component using LinkpointLogo
export default function Login() {
  const { state, actions } = useApp();
  const { V, t } = useTheme();
  const [animatedLogo, setAnimatedLogo] = useState(true);
  // D649 (mirror 568 / Android PR #569): login language pill + searchable
  // picker, same contract as vanilla — autonyms, declared coverage,
  // English fallback, zh-Hant its own row, Arabic row RTL.
  const [loginLanguage, setLoginLanguage] = useState("system");
  const [loginLangOpen, setLoginLangOpen] = useState(false);
  const [loginLangQuery, setLoginLangQuery] = useState("");
  const LOGIN_LANGUAGES = [
    ["system", "System default", "follows device · unknown locale → English", "system default device"],
    ["en", "English", "100% interface", "english en"],
    ["de", "Deutsch", "82% · rest English", "deutsch german de"],
    ["fr", "Français", "76% · rest English", "francais french fr"],
    ["es", "Español", "71% · rest English", "espanol spanish es"],
    ["pt", "Português", "68% · rest English", "portugues portuguese pt"],
    ["ja", "日本語", "64% · rest English", "japanese ja"],
    ["zh-Hant", "繁體中文", "58% · rest English", "traditional chinese zh-hant"],
    ["ar", "العربية", "52% · RTL · rest English", "arabic ar rtl"],
  ];
  const loginLangName = (
    LOGIN_LANGUAGES.find((r) => r[0] === loginLanguage) ||
    LOGIN_LANGUAGES[1]
  )[1];
  const loginLangRows = LOGIN_LANGUAGES.filter((r) => {
    const q = loginLangQuery.trim().toLowerCase();
    return !q || (r[1] + " " + r[3]).toLowerCase().includes(q);
  });

  const isGrid = state.loginMode === "grid";
  const hasSavedAccounts = Boolean(
    state.storedAccounts && state.storedAccounts.length > 0
  );

  // D245 (A3/M3 — Android 41e8d244): per-grid ToS gate. Acceptance is
  // keyed by grid; the grid object carries its termsUrl (Agni/Aditi
  // publish Linden Lab's SL terms, OSgrid/Kitely/custom carry none).
  const gridObj =
    actions.allGrids().find((g) => g.key === state.loginGrid) ||
    actions.allGrids()[0];
  const tosAccepted = Boolean(
    state.loginTos && state.loginTos[gridObj.key]
  );
  const loginGated = isGrid && !tosAccepted;

  // D227 (W15 piece 3): Login reflow — the form is a static column, not a
  // bottom-anchored flex child like the Chat composer, so the keyboard
  // inset cannot lift CONNECT above the keyboard; scroll it into view
  // when the keyboard opens instead of restructuring the form. The inner
  // column's bottom padding grows by the inset so the scroll always has
  // room; the effect fires once per keyboard-open transition (the ref
  // guard is the WasOpen idiom), never on re-renders. Same treatment as
  // the vanilla mockup's scrollLoginConnect; rendered proof stays with
  // the mockup (no built bundle in the repo), code-level here.
  const { keyboardInset, keyboardOpen } = useKeyboardInset();
  const connectRef = useRef(null);
  const prevKbOpenRef = useRef(false);
  useEffect(() => {
    if (
      keyboardOpen &&
      !prevKbOpenRef.current &&
      connectRef.current &&
      typeof connectRef.current.scrollIntoView === "function"
    ) {
      connectRef.current.scrollIntoView({
        behavior: "auto",
        block: "nearest",
      });
    }
    prevKbOpenRef.current = keyboardOpen;
  }, [keyboardOpen]);

  return (
    <div
      style={{ flex: 1, minHeight: 0, position: "relative", overflowY: "auto" }}
    >
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: "120px",
          background:
            "repeating-linear-gradient(135deg," +
            V.surf2 +
            " 0 12px," +
            V.surf +
            " 12px 24px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: "160px",
          background: "linear-gradient(180deg,transparent 0%," + V.bg + " 88%)",
        }}
      />

      <div
        style={{
          position: "relative",
          padding: "20px 16px " + (12 + keyboardInset) + "px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {/* Refined Linkpoint Logo Section with Animated / Static Toggle */}
        <div
          style={{
            width: "100%",
            maxWidth: "240px",
            position: "relative",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <div
            onClick={() => setAnimatedLogo(!animatedLogo)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setAnimatedLogo(!animatedLogo);
              }
            }}
            aria-label="Toggle logo animation"
            style={{
              position: "absolute",
              right: 0,
              top: "-10px",
              display: "flex",
              alignItems: "center",
              gap: "4px",
              font: "600 9px/1 " + t.font,
              color: V.ink2,
              cursor: "pointer",
              background: V.surf,
              padding: "4px 8px",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              zIndex: 2,
            }}
          >
            <Icon name="sparkles" size={11} style={{ color: V.pri }} />
            <span>{animatedLogo ? "ANIMATED" : "STATIC"}</span>
          </div>

          <LinkpointCanvasLogo
            animated={animatedLogo}
            showTitle={true}
            width="100%"
            height="auto"
          />
        </div>

        <div
          style={{
            width: "100%",
            marginTop: "8px",
            border: "1px solid " + V.outv,
            borderRadius: V.rp,
            background: V.surf,
            padding: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "6px",
          }}
        >
          {/* D256 (M5 piece 3): PostCrashLoginBanner — Android
              BugReportUi.kt's PostCrashLoginBanner, on the Login screen
              only, while a pending crash exists. The one-tap send opens
              the crash dialog in its sent view (the dialog is where the
              mail is composed); Save names the Downloads file and shows
              the inline notice; Details reopens the dialog; the close
              dismisses the prompt (the banner leaves with the report's
              pending status). */}
          {state.pendingCrash ? (
            <div
              data-crash-banner
              style={{
                border: "1px solid " + V.err,
                borderRadius: V.rs,
                background: V.surf2,
                padding: "12px",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                marginBottom: "6px",
              }}
            >
              <div
                style={{ display: "flex", alignItems: "center", gap: "9px" }}
              >
                <Icon name="bug" size={16} style={{ color: V.err }} />
                <span
                  style={{
                    flex: 1,
                    font: "600 12px/1.3 " + t.font,
                    letterSpacing: ".08em",
                    color: V.err,
                  }}
                >
                  Crash Detected — Send Bug Report
                </span>
                <span
                  onClick={() => actions.closeCrashDialog()}
                  role="button"
                  tabIndex={0}
                  aria-label="Dismiss crash report"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.closeCrashDialog();
                    }
                  }}
                  style={{
                    position: "relative",
                    font: "400 11px/1 " + t.font,
                    color: V.ink2,
                    cursor: "pointer",
                  }}
                >
                  CLOSE
                </span>
              </div>
              <div
                style={{ font: "400 11px/1.5 " + t.font, color: V.ink2 }}
              >
                {bugSeverityLabel(state.pendingCrash.severity) +
                  " · " +
                  bugFormatTime(state.pendingCrash.timestampMs)}
              </div>
              <div
                style={{ font: "600 13px/1.25 " + t.font, color: V.ink }}
              >
                {state.pendingCrash.title}
              </div>
              <div
                style={{ font: "400 11.5px/1.5 " + t.font, color: V.ink2 }}
              >
                {
                  "A sanitized crash report is ready. Send it to Tinker's collection by email, save it to Downloads, or inspect the details."
                }
              </div>
              <div style={{ display: "flex", gap: "8px" }}>
                <div
                  onClick={() => actions.openCrashDialogSent()}
                  role="button"
                  tabIndex={0}
                  data-primary="true"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.openCrashDialogSent();
                    }
                  }}
                  style={{
                    flex: 1,
                    minHeight: "48px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid " + V.err,
                    borderRadius: V.rs,
                    background: V.err,
                    color: V.onerr,
                    font: "700 11px/1 " + t.font,
                    letterSpacing: ".14em",
                    cursor: "pointer",
                    textAlign: "center",
                    padding: "0 8px",
                  }}
                >
                  SEND BUG REPORT
                </div>
                <div
                  onClick={() => actions.saveCrashReport()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.saveCrashReport();
                    }
                  }}
                  style={{
                    minHeight: "48px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 12px",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    font: "700 11px/1 " + t.font,
                    letterSpacing: ".14em",
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  SAVE
                </div>
                <div
                  onClick={() => actions.openCrashDialog()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.openCrashDialog();
                    }
                  }}
                  style={{
                    minHeight: "48px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    padding: "0 12px",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    font: "700 11px/1 " + t.font,
                    letterSpacing: ".14em",
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  DETAILS
                </div>
              </div>
              {state.crashSaveNotice ? (
                <div
                  aria-live="polite"
                  style={{ font: "400 11px/1.5 " + t.font, color: V.ok }}
                >
                  {state.crashSaveNotice}
                </div>
              ) : null}
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              border: "1px solid " + V.outv,
              borderRadius: V.rs,
              overflow: "hidden",
              marginBottom: "2px",
            }}
          >
            {[
              { mode: "grid", label: "GRID LOGIN" },
              { mode: "offline", label: "OFFLINE" },
            ].map((x) => {
              const active = x.mode === state.loginMode;
              return (
                <div
                  key={x.mode}
                  onClick={() => actions.setLoginMode(x.mode)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.setLoginMode(x.mode);
                    }
                  }}
                  aria-label={x.label}
                  style={{
                    flex: 1,
                    textAlign: "center",
                    padding: "8px 0",
                    cursor: "pointer",
                    font: "600 11.5px/1 " + t.font,
                    letterSpacing: ".18em",
                    ...(active
                      ? {
                          background: V.priC,
                          color: V.onpriC,
                          borderBottom: "2px solid " + V.pri,
                        }
                      : { color: V.ink2 }),
                  }}
                >
                  {x.label}
                </div>
              );
            })}
          </div>

          {isGrid ? (
            <div>
              <div
                style={{
                  font: "400 10px/1 " + t.font,
                  letterSpacing: ".2em",
                  color: V.pri,
                  margin: "6px 0 4px",
                }}
              >
                GRID
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {actions.allGrids().map((g) => {
                  const active = state.loginGrid === g.key;
                  return (
                    <div
                      key={g.key}
                      onClick={() => actions.setLoginGrid(g.key)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          actions.setLoginGrid(g.key);
                        }
                      }}
                      aria-label={"Select grid " + g.label}
                      style={{
                        flex: "1 1 80px",
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        padding: "7px 4px",
                        border: "1px solid " + (active ? V.pri : V.outv),
                        borderRadius: V.rs,
                        font: "600 10px/1 " + t.font,
                        letterSpacing: ".04em",
                        color: active ? V.onpriC : V.ink2,
                        background: active ? V.priC : "transparent",
                        cursor: "pointer",
                      }}
                    >
                      {g.label}
                    </div>
                  );
                })}
                <div
                  onClick={actions.openAddGrid}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      actions.openAddGrid();
                    }
                  }}
                  aria-label="Add custom grid"
                  style={{
                    flex: "1 1 80px",
                    minHeight: "44px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    textAlign: "center",
                    padding: "7px 4px",
                    border: "1px dashed " + V.outv,
                    borderRadius: V.rs,
                    font: "600 10px/1 " + t.font,
                    letterSpacing: ".04em",
                    color: V.ink2,
                    background: "transparent",
                    cursor: "pointer",
                  }}
                >
                  + CUSTOM
                </div>
              </div>

              {state.addGrid ? (
                <div
                  style={{
                    marginTop: "8px",
                    border: "1px dashed " + V.outv,
                    borderRadius: V.rs,
                    padding: "8px",
                  }}
                >
                  <div
                    style={{
                      font: "400 9.5px/1 " + t.font,
                      letterSpacing: ".16em",
                      color: V.ink2,
                      marginBottom: "4px",
                    }}
                  >
                    ADD CUSTOM GRID
                  </div>
                  <FormField
                    label="GRID NAME"
                    description="Name for the custom grid"
                  >
                    <FormInput
                      value={state.addGridName}
                      onChange={(e) => actions.setAddGridName(e.target.value)}
                      placeholder="grid name"
                      style={{
                        minHeight: "44px",
                        height: "44px",
                        width: "100%",
                        boxSizing: "border-box",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 10px",
                        border: "1px solid " + V.outv,
                        borderRadius: V.rs,
                        background: V.bg,
                        font: "400 12px/1 " + t.font,
                        color: V.ink,
                      }}
                    />
                  </FormField>
                  <FormField
                    label="LOGIN URI"
                    description="e.g. login.example.com:8002"
                  >
                    <FormInput
                      value={state.addGridHost}
                      onChange={(e) => actions.setAddGridHost(e.target.value)}
                      placeholder="login URI (e.g. login.example.com:8002)"
                      style={{
                        minHeight: "44px",
                        height: "44px",
                        width: "100%",
                        boxSizing: "border-box",
                        display: "flex",
                        alignItems: "center",
                        padding: "0 10px",
                        border: "1px solid " + V.outv,
                        borderRadius: V.rs,
                        background: V.bg,
                        font: "400 12px/1 " + t.font,
                        color: V.ink,
                      }}
                    />
                  </FormField>
                  <div
                    style={{ display: "flex", gap: "6px", marginTop: "8px" }}
                  >
                    <div
                      onClick={actions.cancelAddGrid}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          actions.cancelAddGrid();
                        }
                      }}
                      aria-label="Cancel adding grid"
                      style={{
                        flex: 1,
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        padding: "7px 0",
                        border: "1px solid " + V.outv,
                        borderRadius: V.rs,
                        font: "600 10px/1 " + t.font,
                        letterSpacing: ".14em",
                        color: V.ink2,
                        cursor: "pointer",
                      }}
                    >
                      CANCEL
                    </div>
                    <div
                      onClick={actions.saveCustomGrid}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          actions.saveCustomGrid();
                        }
                      }}
                      aria-label="Save custom grid"
                      style={{
                        flex: 1,
                        minHeight: "44px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        textAlign: "center",
                        padding: "7px 0",
                        borderRadius: V.rs,
                        background: V.pri,
                        color: V.onpri,
                        font: "600 10px/1 " + t.font,
                        letterSpacing: ".14em",
                        cursor: "pointer",
                      }}
                    >
                      ADD GRID
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {hasSavedAccounts ? (
            <FormField
              label="SAVED PROFILE"
              description="Select a saved avatar profile"
              id="pref-saved-profile"
            >
              <div
                style={{ display: "flex", gap: "6px", alignItems: "center" }}
              >
                <select
                  id="pref-saved-profile"
                  aria-describedby="pref-saved-profile-desc"
                  value={state.selectedAccountId || ""}
                  onChange={(e) => actions.selectAccountProfile(e.target.value)}
                  style={{
                    flex: 1,
                    minHeight: "44px",
                    height: "44px",
                    boxSizing: "border-box",
                    padding: "0 10px",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: V.bg,
                    font: "400 12px/1 " + t.font,
                    color: V.ink,
                    cursor: "pointer",
                  }}
                >
                  <option value="">-- Custom Profile --</option>
                  {state.storedAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.profileLabel || `${acc.avatarName} (${acc.gridKey})`}
                    </option>
                  ))}
                </select>
                {state.selectedAccountId ? (
                  <div
                    onClick={() =>
                      actions.removeAccountProfile(state.selectedAccountId)
                    }
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        actions.removeAccountProfile(state.selectedAccountId);
                      }
                    }}
                    aria-label="Remove Profile"
                    title="Remove Profile"
                    style={{
                      height: "44px",
                      padding: "0 10px",
                      border: "1px solid " + V.err,
                      borderRadius: V.rs,
                      background: V.surf,
                      color: V.err,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "4px",
                      font: "600 10px/1 " + t.font,
                      letterSpacing: ".1em",
                      cursor: "pointer",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon name="trash" size={13} />
                    REMOVE
                  </div>
                ) : null}
              </div>
            </FormField>
          ) : null}

          <FormField label="AVATAR NAME">
            <FormInput
              value={state.loginAvatarName || ""}
              onChange={(e) => actions.setLoginAvatarName(e.target.value)}
              placeholder="e.g. Ruth Resident"
              aria-label="Avatar Name"
              style={{
                minHeight: "44px",
                height: "44px",
                width: "100%",
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                padding: "0 10px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.bg,
                font: "400 12px/1 " + t.font,
                color: V.ink,
              }}
            />
          </FormField>

          {isGrid ? (
            <FormField label="PASSWORD">
              <FormInput
                type="password"
                value={state.loginPassword || ""}
                onChange={(e) => actions.setLoginPassword(e.target.value)}
                placeholder="••••••••"
                aria-label="Password"
                style={{
                  minHeight: "44px",
                  height: "44px",
                  width: "100%",
                  boxSizing: "border-box",
                  display: "flex",
                  alignItems: "center",
                  padding: "0 10px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  font: "400 12px/1 " + t.font,
                  color: V.ink,
                }}
              />
            </FormField>
          ) : null}

          <div style={{ display: "flex", gap: "6px", marginTop: "2px" }}>
            <div
              onClick={() => actions.saveAccountProfile()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  actions.saveAccountProfile();
                }
              }}
              aria-label="Save Profile"
              style={{
                flex: 1,
                height: "44px",
                borderRadius: V.rs,
                background: V.surf2,
                color: V.pri,
                border: "1px solid " + V.outv,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "6px",
                font: "600 10.5px/1 " + t.font,
                letterSpacing: ".14em",
                cursor: "pointer",
              }}
            >
              <Icon name="bookmark" size={13} />
              SAVE PROFILE
            </div>
          </div>

          {isGrid ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                marginTop: "6px",
              }}
            >
              {gridObj.termsUrl ? (
                <div
                  onClick={() =>
                    window.open(gridObj.termsUrl, "_blank", "noopener")
                  }
                  role="link"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      window.open(gridObj.termsUrl, "_blank", "noopener");
                    }
                  }}
                  aria-label={"Read the " + gridObj.label + " Terms of Service"}
                  style={{
                    minHeight: "44px",
                    display: "flex",
                    alignItems: "center",
                    font: "600 11px/1.4 " + t.font,
                    letterSpacing: ".04em",
                    color: V.pri,
                    textDecoration: "underline",
                    cursor: "pointer",
                  }}
                >
                  Read the {gridObj.label} Terms of Service
                </div>
              ) : (
                <div style={{ font: "400 10px/1.4 " + t.font, color: V.ink2 }}>
                  Before logging in, read the Terms of Service published by{" "}
                  {gridObj.label} on its website.
                </div>
              )}
              <div
                onClick={actions.toggleLoginTos}
                role="checkbox"
                aria-checked={tosAccepted}
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    actions.toggleLoginTos();
                  }
                }}
                aria-label="I agree to the Terms of Service of the grid I'm logging into"
                style={{
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  cursor: "pointer",
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    width: "18px",
                    height: "18px",
                    flex: "none",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    border: "1px solid " + V.outv,
                    borderRadius: V.rs,
                    background: tosAccepted ? V.pri : "transparent",
                    color: tosAccepted ? V.onpri : "transparent",
                    font: "700 12px/1 " + t.font,
                  }}
                >
                  ✓
                </span>
                <span style={{ font: "400 11px/1.4 " + t.font, color: V.ink }}>
                  I agree to the Terms of Service of the grid I&apos;m
                  logging into
                </span>
              </div>
            </div>
          ) : null}

          {!isGrid ? (
            <div style={{ font: "400 10px/1.4 " + t.font, color: V.ink2 }}>
              &gt; Offline mode: no grid connection, chat stays local.
            </div>
          ) : null}

          <div
            ref={connectRef}
            onClick={actions.connectLogin}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.connectLogin();
              }
            }}
            aria-label={
              state.loginBusy
                ? "Connecting"
                : isGrid
                  ? "Connect to Grid"
                  : "Enter Offline"
            }
            aria-disabled={loginGated}
            style={{
              marginTop: "10px",
              height: "44px",
              borderRadius: V.rs,
              background: V.pri,
              color: V.onpri,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "8px",
              font: "700 12px/1 " + t.font,
              letterSpacing: ".22em",
              cursor: "pointer",
              opacity: state.loginBusy ? 0.7 : loginGated ? 0.5 : 1,
            }}
          >
            <Icon name="power" size={16} />
            {state.loginBusy
              ? "CONNECTING…"
              : isGrid
                ? "CONNECT TO GRID"
                : "ENTER OFFLINE"}
          </div>

          <div
            onClick={() => actions.setScreen("Settings")}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                actions.setScreen("Settings");
              }
            }}
            aria-label="Open Settings"
            style={{
              marginTop: "6px",
              height: "44px",
              borderRadius: V.rs,
              background: V.surf2,
              color: V.pri,
              border: "1px solid " + V.outv,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              font: "700 12px/1 " + t.font,
              letterSpacing: ".22em",
              cursor: "pointer",
            }}
          >
            <Icon name="settings" size={16} />
            SETTINGS
          </div>

          <div
            onClick={() => setLoginLangOpen(!loginLangOpen)}
            role="button"
            tabIndex={0}
            aria-haspopup="listbox"
            aria-expanded={loginLangOpen}
            aria-label={
              "Interface language: " + loginLangName + ". Change language"
            }
            data-login-language="true"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setLoginLangOpen(!loginLangOpen);
              }
              if (e.key === "Escape") setLoginLangOpen(false);
            }}
            style={{
              marginTop: "6px",
              minHeight: "44px",
              borderRadius: "999px",
              background: V.surf2,
              color: V.pri,
              border: "1px solid " + V.outv,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "6px",
              padding: "0 14px",
              font: "700 11px/1.3 " + t.font,
              letterSpacing: ".08em",
              cursor: "pointer",
              textAlign: "center",
            }}
          >
            <Icon name="languages" size={16} />
            LANGUAGE · {loginLangName}
          </div>
          {loginLangOpen ? (
            <div
              role="listbox"
              aria-label="Interface language"
              style={{
                marginTop: "6px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                padding: "8px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              <input
                value={loginLangQuery}
                onChange={(e) => setLoginLangQuery(e.target.value)}
                placeholder="Search languages by name"
                aria-label="Search languages by name"
                style={{
                  minHeight: "44px",
                  height: "44px",
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "0 10px",
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  background: V.bg,
                  font: "400 12px/1 " + t.font,
                  color: V.ink,
                }}
              />
              {loginLangRows.map((r) => {
                const sel = loginLanguage === r[0];
                const pick = () => {
                  setLoginLanguage(r[0]);
                  setLoginLangOpen(false);
                };
                return (
                  <div
                    key={r[0]}
                    onClick={pick}
                    role="option"
                    aria-selected={sel}
                    tabIndex={0}
                    aria-label={r[1] + ", " + r[2]}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        pick();
                      }
                      if (e.key === "Escape") setLoginLangOpen(false);
                    }}
                    style={{
                      minHeight: "44px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "6px 10px",
                      border:
                        "1px solid " + (sel ? V.pri : V.outv),
                      borderRadius: V.rs,
                      background: sel ? V.surf2 : "transparent",
                      color: V.ink,
                      font: "600 12px/1.4 " + t.font,
                      cursor: "pointer",
                      direction: r[0] === "ar" ? "rtl" : "ltr",
                      textAlign: "start",
                    }}
                  >
                    <span>{(sel ? "✓ " : "") + r[1]}</span>
                    <span style={{ color: V.ink2 }}>{r[2]}</span>
                  </div>
                );
              })}
              <div
                style={{
                  font: "400 10px/1.5 " + t.font,
                  color: V.ink2,
                }}
              >
                Coverage is declared, not implied: untranslated strings
                fall back to English — never blank. Right-to-left
                languages mirror the layout; numerals stay
                left-to-right.
              </div>
            </div>
          ) : null}

          {state.loginError ? (
            <div
              style={{
                font: "400 10px/1.4 " + t.font,
                color: V.err,
                marginTop: "6px",
                border: "1px solid " + V.err,
                borderRadius: V.rs,
                padding: "6px",
              }}
            >
              &gt; {state.loginError}
            </div>
          ) : (
            <div
              style={{
                font: "400 10px/1.4 " + t.font,
                color: V.ink2,
                marginTop: "6px",
              }}
            >
              &gt; last: Agni · Da Boom · 14:02 · biometric unlock available
            </div>
          )}

          <div
            style={{
              font: "400 10px/1.4 " + t.font,
              color: V.ink2,
              marginTop: "8px",
            }}
          >
            Linkpoint is an open-source third-party viewer. It is not made
            by, affiliated with, or endorsed by Linden Lab. Second Life is
            a trademark of Linden Lab.
          </div>
          <div
            style={{
              font: "400 10px/1.4 " + t.font,
              color: V.ink2,
              marginTop: "2px",
            }}
          >
            {/* D253 (M4): the footer follows state.viewerVersion, so
                the simulated install moves it to the new version. */}
            Linkpoint · v{state.viewerVersion}
          </div>
        </div>
      </div>
    </div>
  );
}
