import React, { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import LinkpointCanvasLogo from "../components/LinkpointCanvasLogo.tsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";

// Refined Login / Splash Page component using LinkpointCanvasLogo
export default function Login() {
  const { state, actions } = useApp();
  const { V, t, headLook, isFloat, isConsole } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger = headLook === "none" && !isFloat && !isConsole;
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const [animatedLogo, setAnimatedLogo] = useState(true);

  const isGrid = state.loginMode === "grid";
  const hasSavedAccounts = Boolean(
    state.storedAccounts && state.storedAccounts.length > 0
  );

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
          padding: "16px 16px 12px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {showBareThemeTrigger ? (
          <div
            style={{
              width: "100%",
              display: "flex",
              justifyContent: "flex-end",
              marginBottom: "8px",
            }}
          >
            <KInteractive
              as="button"
              onClick={openThemeStudio}
              label="Open Theme Studio"
              title="Theme Studio"
              style={{
                flex: "none",
                minWidth: targetMin,
                minHeight: targetMin,
                width: targetMin,
                height: targetMin,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                background: V.pri,
                color: V.onpri || V.bg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "var(--ktheme-font-size-large, 18px)",
                cursor: "pointer",
              }}
            >
              <span aria-hidden="true">◈</span>
            </KInteractive>
          </div>
        ) : null}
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
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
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
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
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
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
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
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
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
                    ...createTypographyStyle({
                      weight: "600",
                      size: "var(--ktheme-font-size-micro, 10px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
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
                      ...createTypographyStyle({
                        weight: "400",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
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
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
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
                        ...createTypographyStyle({
                          weight: "400",
                          size: "var(--ktheme-font-size-small, 12px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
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
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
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
                        ...createTypographyStyle({
                          weight: "600",
                          size: "var(--ktheme-font-size-micro, 10px)",
                          lineHeight: "1",
                          family: t.font,
                        }),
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
                    ...createTypographyStyle({
                      weight: "400",
                      size: "var(--ktheme-font-size-small, 12px)",
                      lineHeight: "1",
                      family: t.font,
                    }),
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
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1",
                        family: t.font,
                      }),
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
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-small, 12px)",
                  lineHeight: "1",
                  family: t.font,
                }),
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
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-small, 12px)",
                    lineHeight: "1",
                    family: t.font,
                  }),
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
                ...createTypographyStyle({
                  weight: "600",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1",
                  family: t.font,
                }),
                letterSpacing: ".14em",
                cursor: "pointer",
              }}
            >
              <Icon name="bookmark" size={13} />
              SAVE PROFILE
            </div>
          </div>

          {!isGrid ? (
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
              }}
            >
              &gt; Offline mode: no grid connection, chat stays local.
            </div>
          ) : null}

          <div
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
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".22em",
              cursor: "pointer",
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
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".22em",
              cursor: "pointer",
            }}
          >
            <Icon name="settings" size={16} />
            SETTINGS
          </div>

          {state.loginError ? (
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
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
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
                marginTop: "6px",
              }}
            >
              &gt; last: Agni · Da Boom · 14:02 · biometric unlock available
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
