import { useState } from "react";
import { useApp } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import LinkpointCanvasLogo from "../components/LinkpointCanvasLogo.tsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSelect from "../components/FormSelect.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";

/**
 * Pre-login header audio control contract (see docs/DESIGN_SYSTEM_GUIDELINES.md §3.7):
 * - Expose at most one audio control (master mute toggle for WCAG 2.2 SC 1.4.2 / G170).
 * - Never render a separate Sound button in the pre-login header.
 * - Route full audio mixer and notification sound settings through Settings.
 */
export const PRE_LOGIN_HEADER_CONTRACT = Object.freeze({
  maxAudioControls: 1,
  allowedAudioControl: "master-mute",
  allowSeparateSoundButton: false,
  fullAudioSettingsRoute: "Settings",
});

// Refined Login / Splash Page component using LinkpointCanvasLogo
export default function Login() {
  const { state, actions } = useApp();
  const {
    V,
    t,
    headLook,
    isFloat,
    isConsole,
    isStargateConsole,
    LK = {},
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger =
    headLook === "none" && !isFloat && !isConsole && !isStargateConsole;
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const [animatedLogo, setAnimatedLogo] = useState(true);

  const isGrid = state.loginMode === "grid";
  const hasSavedAccounts = Boolean(
    state.storedAccounts && state.storedAccounts.length > 0
  );

  return (
    <ScreenContainer padding={0} gap={0} style={{ position: "relative" }}>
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
          padding: `calc(${pad} * 1.35) calc(${pad} * 1.35) ${pad}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {/* Pre-login header (PRE_LOGIN_HEADER_CONTRACT): no separate Sound button; at most one master mute control, full audio via Settings */}
        {showBareThemeTrigger ? (
          <div
            data-prelogin-header-audio-contract={
              PRE_LOGIN_HEADER_CONTRACT.allowedAudioControl
            }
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
              gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
              ...createTypographyStyle({
                weight: "600",
                size: "var(--ktheme-font-size-micro, 10px)",
                lineHeight: "1",
                family: t.font,
              }),
              color: V.ink2,
              cursor: "pointer",
              background: V.surf,
              padding: `calc(${pad} * 0.35) calc(${pad} * 0.65)`,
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

        <SurfacePanel
          pad="12px"
          style={{
            width: "100%",
            marginTop: "8px",
            display: "flex",
            flexDirection: "column",
            gap: LK?.gap || "var(--ktheme-gap, 8px)",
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
                    padding: `calc(${pad} * 0.65) 0`,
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
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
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
                        padding: `calc(${pad} * 0.5) calc(${pad} * 0.35)`,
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
                    padding: `calc(${pad} * 0.5) calc(${pad} * 0.35)`,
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
                    padding: `calc(${pad} * 0.65)`,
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
                    label="LOGIN URI"
                    description="Enter a grid login URI and fetch /get_grid_info metadata"
                  >
                    <div
                      style={{
                        display: "flex",
                        gap: LK?.gap || "var(--ktheme-gap, 8px)",
                        alignItems: "center",
                      }}
                    >
                      <FormInput
                        value={state.addGridHost}
                        onChange={(e) => actions.setAddGridHost(e.target.value)}
                        placeholder="login URI (e.g. grid.kitely.com:8002)"
                        style={{
                          minHeight: "44px",
                          height: "44px",
                          flex: 1,
                          minWidth: 0,
                          boxSizing: "border-box",
                          display: "flex",
                          alignItems: "center",
                          padding: `0 ${pad}`,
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
                      <ActionButton
                        label="Fetch grid info"
                        disabled={state.addGridLookupStatus === "loading"}
                        onClick={actions.fetchCustomGridInfo}
                        style={{ letterSpacing: ".12em" }}
                      >
                        {state.addGridLookupStatus === "loading"
                          ? "FETCHING…"
                          : "FETCH INFO"}
                      </ActionButton>
                    </div>
                  </FormField>

                  {state.addGridLookupStatus &&
                  state.addGridLookupStatus !== "idle" ? (
                    <div
                      role={
                        state.addGridLookupStatus === "error"
                          ? "alert"
                          : "status"
                      }
                      aria-live="polite"
                      style={{
                        marginTop: "6px",
                        marginBottom: "6px",
                        padding: `calc(${pad} * 0.5) calc(${pad} * 0.65)`,
                        border:
                          "1px solid " +
                          (state.addGridLookupStatus === "error"
                            ? V.err
                            : state.addGridLookupStatus === "success"
                              ? V.pri
                              : V.outv),
                        borderRadius: V.rs,
                        background: V.surf2,
                      }}
                    >
                      <div
                        style={{
                          ...createTypographyStyle({
                            weight: "600",
                            size: "var(--ktheme-font-size-micro, 10px)",
                            lineHeight: "1.35",
                            family: t.font,
                          }),
                          color:
                            state.addGridLookupStatus === "error"
                              ? V.err
                              : V.ink,
                        }}
                      >
                        {state.addGridLookupMessage}
                      </div>
                      {state.addGridLookupStatus === "success" &&
                      state.addGridInfo ? (
                        <div
                          style={{
                            marginTop: "6px",
                            display: "flex",
                            flexDirection: "column",
                            gap: `calc(${
                              LK?.gap || "var(--ktheme-gap, 8px)"
                            } * 0.5)`,
                          }}
                        >
                          {state.addGridInfo.gridNick ? (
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
                              NICK: {state.addGridInfo.gridNick}
                            </div>
                          ) : null}
                          <div
                            style={{
                              display: "flex",
                              flexWrap: "wrap",
                              gap: LK?.gap || "var(--ktheme-gap, 8px)",
                            }}
                          >
                            {[
                              ["WELCOME", state.addGridInfo.welcomeUrl],
                              ["REGISTER", state.addGridInfo.registerUrl],
                              ["HELP", state.addGridInfo.helpUrl],
                              ["PASSWORD", state.addGridInfo.passwordUrl],
                              ["ECONOMY", state.addGridInfo.economyUrl],
                            ]
                              .filter(([, url]) => Boolean(url))
                              .map(([label, url]) => (
                                <span
                                  key={label}
                                  title={url}
                                  style={{
                                    ...createTypographyStyle({
                                      weight: "600",
                                      size: "var(--ktheme-font-size-micro, 10px)",
                                      lineHeight: "1.2",
                                      family: t.font,
                                    }),
                                    letterSpacing: ".06em",
                                    color: V.pri,
                                  }}
                                >
                                  {label}: {url}
                                </span>
                              ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <FormField
                    label="GRID NAME"
                    description="Auto-filled from /get_grid_info, or leave blank to use host name"
                  >
                    <FormInput
                      value={state.addGridName}
                      onChange={(e) => actions.setAddGridName(e.target.value)}
                      placeholder="optional — defaults to host name"
                      style={{
                        minHeight: "44px",
                        height: "44px",
                        width: "100%",
                        boxSizing: "border-box",
                        display: "flex",
                        alignItems: "center",
                        padding: `0 ${pad}`,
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
                    style={{
                      display: "flex",
                      gap: LK?.gap || "var(--ktheme-gap, 8px)",
                      marginTop: "8px",
                    }}
                  >
                    <ActionButton
                      flex={1}
                      label="Cancel adding grid"
                      onClick={actions.cancelAddGrid}
                      style={{ letterSpacing: ".14em" }}
                    >
                      CANCEL
                    </ActionButton>
                    <ActionButton
                      variant="primary"
                      flex={1}
                      label="Save custom grid"
                      onClick={actions.saveCustomGrid}
                      style={{ letterSpacing: ".14em" }}
                    >
                      ADD GRID
                    </ActionButton>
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
                style={{
                  display: "flex",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  alignItems: "center",
                }}
              >
                <FormSelect
                  id="pref-saved-profile"
                  aria-describedby="pref-saved-profile-desc"
                  value={state.selectedAccountId || ""}
                  onChange={(e) => actions.selectAccountProfile(e.target.value)}
                  style={{
                    flex: 1,
                    minHeight: "44px",
                    height: "44px",
                    boxSizing: "border-box",
                    padding: `0 ${pad}`,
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
                </FormSelect>
                {state.selectedAccountId ? (
                  <ActionButton
                    variant="danger"
                    label="Remove Profile"
                    title="Remove Profile"
                    onClick={() =>
                      actions.removeAccountProfile(state.selectedAccountId)
                    }
                    style={{
                      padding: `0 ${pad}`,
                      gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                      letterSpacing: ".1em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <Icon name="trash" size={13} />
                    REMOVE
                  </ActionButton>
                ) : null}
              </div>
            </FormField>
          ) : null}

          <FormField label="AVATAR NAME" autoComplete="username">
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
                padding: `0 ${pad}`,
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
            <FormField label="PASSWORD" autoComplete="current-password">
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
                  padding: `0 ${pad}`,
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

          <div
            style={{
              display: "flex",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              marginTop: "2px",
            }}
          >
            <ActionButton
              flex={1}
              label="Save Profile"
              onClick={() => actions.saveAccountProfile()}
              style={{
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                letterSpacing: ".14em",
              }}
            >
              <Icon name="bookmark" size={13} />
              SAVE PROFILE
            </ActionButton>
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

          <ActionButton
            variant="primary"
            fullWidth
            label={
              state.loginBusy
                ? "Connecting"
                : isGrid
                  ? "Connect to Grid"
                  : "Enter Offline"
            }
            onClick={actions.connectLogin}
            style={{
              marginTop: "10px",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".22em",
            }}
          >
            <Icon name="power" size={16} />
            {state.loginBusy
              ? "CONNECTING…"
              : isGrid
                ? "CONNECT TO GRID"
                : "ENTER OFFLINE"}
          </ActionButton>

          <ActionButton
            fullWidth
            label="Open Settings"
            onClick={() => actions.setScreen("Settings")}
            style={{
              marginTop: "6px",
              gap: LK?.gap || "var(--ktheme-gap, 8px)",
              ...createTypographyStyle({
                weight: "700",
                size: "var(--ktheme-font-size-small, 12px)",
                lineHeight: "1",
                family: t.font,
              }),
              letterSpacing: ".22em",
            }}
          >
            <Icon name="settings" size={16} />
            SETTINGS
          </ActionButton>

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
                padding: `calc(${pad} * 0.5)`,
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
        </SurfacePanel>
      </div>
    </ScreenContainer>
  );
}
