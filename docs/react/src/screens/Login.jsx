import { useRef, useState } from "react";
import { useAppActions, useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { useShell } from "../context/ShellContext.jsx";
import Icon from "../components/Icon.jsx";
import KInteractive from "../components/KInteractive.jsx";
import LinkpointCanvasLogo from "../components/LinkpointCanvasLogo.tsx";
import FormField from "../components/FormField.jsx";
import FormInput from "../components/FormInput.jsx";
import FormSelect from "../components/FormSelect.jsx";
import FormSwitch from "../components/FormSwitch.jsx";
import CrystalLoader from "../components/CrystalLoader.jsx";
import JoinAccountSheet from "../components/JoinAccountSheet.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import ScreenContainer from "../components/ScreenContainer.jsx";
import SurfacePanel from "../components/SurfacePanel.jsx";
import ActionButton from "../components/ActionButton.jsx";
import StargateChevronStrip from "../components/StargateChevronStrip.jsx";
import {
  isStargateChrome,
  loginHeaderStyle,
  stargateChamferStyle,
} from "../theme/look.js";
import StatusBanner from "../components/StatusBanner.jsx";
import ToggleGroup, { ToggleButton } from "../components/ToggleGroup.jsx";
import {
  LOGIN_AUTH_PHASES,
  MFA_MAX_LENGTH,
  getAccountCreationUrl,
  getForgotPasswordUrl,
  getLoginHelpUrl,
  isAccountCreationAvailable,
  isForgotPasswordAvailable,
  openExternalSafeUrl,
} from "./loginAuthHelpers.js";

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
  const { state } = useAppStateContext();
  const actions = useAppActions();
  const {
    V,
    t,
    headLook,
    isFloat,
    isConsole,
    isStargate,
    isStargateConsole,
    LK = {},
    layoutId,
    pad = "var(--ktheme-pad, 12px)",
  } = useTheme();
  const { openThemeStudio } = useShell();
  const showBareThemeTrigger =
    headLook === "none" && !isFloat && !isConsole && !isStargateConsole;
  const targetMin = state?.device === "desk" ? "24px" : "44px";
  const [animatedLogo, setAnimatedLogo] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({
    avatarName: "",
    password: "",
  });
  const [joinSheetOpen, setJoinSheetOpen] = useState(false);
  const createAccountBtnRef = useRef(null);

  const isGrid = state.loginMode === "grid";
  const loginBusy = Boolean(state.loginBusy);
  const loginAuthPhase = state.loginAuthPhase || LOGIN_AUTH_PHASES.IDLE;
  const isMfaActive =
    isGrid &&
    (loginAuthPhase === LOGIN_AUTH_PHASES.MFA_REQUIRED ||
      loginAuthPhase === LOGIN_AUTH_PHASES.MFA_FAILED);
  const isBadCredentials =
    isGrid && loginAuthPhase === LOGIN_AUTH_PHASES.BAD_CREDENTIALS;
  const grids =
    typeof actions.allGrids === "function" ? actions.allGrids() : [];
  const activeGrid =
    grids.find((g) => g.key === state.loginGrid) || grids[0] || null;
  const showCreateAccount = isAccountCreationAvailable(
    activeGrid,
    state.loginMode
  );
  const showForgotPassword = isForgotPasswordAvailable(
    activeGrid,
    state.loginMode
  );
  const joinUrl = getAccountCreationUrl(activeGrid);
  const forgotPasswordUrl = getForgotPasswordUrl(activeGrid);
  const helpUrl = getLoginHelpUrl(activeGrid);
  const hasSavedAccounts = Boolean(
    state.storedAccounts && state.storedAccounts.length > 0
  );
  const loginHeader = loginHeaderStyle(LK?.loginHeaderStyle, V, LK);
  const isStargateLoginHeader =
    Boolean(isStargate) ||
    loginHeader.styleName === "STARGATE_CHEVRONS" ||
    isStargateChrome(layoutId, LK, V);
  const stargateHeaderChrome = isStargateLoginHeader
    ? stargateChamferStyle(V, {
        layoutId: layoutId || "stargate",
        LK,
        variant: "frame",
        accentColor: V.pri,
        withTopRule: true,
      })
    : null;
  const loginErrorId = "login-error-banner";

  const handleConnect = () => {
    const nextErrors = {
      avatarName: !(state.loginAvatarName || "").trim()
        ? "Avatar name is required."
        : "",
      password:
        isGrid && !(state.loginPassword || "").trim()
          ? "Password is required."
          : "",
    };
    if (nextErrors.avatarName || nextErrors.password) {
      setFieldErrors(nextErrors);
      return;
    }
    setFieldErrors({ avatarName: "", password: "" });
    actions.connectLogin();
  };

  return (
    <ScreenContainer padding={0} gap={0} style={{ position: "relative" }}>
      {!isStargateLoginHeader && !loginHeader.hidden ? (
        <div
          aria-hidden="true"
          data-testid="login-header-chrome"
          data-login-header-style={loginHeader.styleName}
          style={loginHeader.containerStyle}
        />
      ) : null}
      {!isStargateLoginHeader &&
      !loginHeader.hidden &&
      loginHeader.fadeStyle ? (
        <div aria-hidden="true" style={loginHeader.fadeStyle} />
      ) : null}

      <div
        style={{
          position: "relative",
          padding: `calc(${pad} * 1.35) calc(${pad} * 1.35) ${pad}`,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {isStargateLoginHeader ? (
          <div
            data-testid="login-header-chrome"
            data-login-header-style="STARGATE_CHEVRONS"
            style={{
              width: "100%",
              boxSizing: "border-box",
              marginBottom: "10px",
              padding: `calc(${pad} * 0.6) calc(${pad} * 0.8)`,
              background: V.surf,
              ...stargateHeaderChrome,
            }}
          >
            <StargateChevronStrip />
          </div>
        ) : null}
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
          <ToggleGroup
            label="Login mode"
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
                <ToggleButton
                  key={x.mode}
                  variant="segmented"
                  active={active}
                  label={x.label}
                  disabled={loginBusy}
                  aria-disabled={loginBusy ? "true" : undefined}
                  onClick={() => {
                    if (!loginBusy) {
                      setFieldErrors({ avatarName: "", password: "" });
                      actions.setLoginMode(x.mode);
                    }
                  }}
                  style={
                    loginBusy
                      ? { cursor: "not-allowed", opacity: 0.5 }
                      : undefined
                  }
                >
                  {x.label}
                </ToggleButton>
              );
            })}
          </ToggleGroup>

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
              <ToggleGroup
                label="Target grid"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                {grids.map((g) => {
                  const active = state.loginGrid === g.key;
                  return (
                    <ToggleButton
                      key={g.key}
                      variant="chip"
                      active={active}
                      label={"Select grid " + g.label}
                      disabled={loginBusy}
                      aria-disabled={loginBusy ? "true" : undefined}
                      onClick={() => {
                        if (!loginBusy) actions.setLoginGrid(g.key);
                      }}
                      style={
                        loginBusy
                          ? { cursor: "not-allowed", opacity: 0.5 }
                          : undefined
                      }
                    >
                      {g.label}
                    </ToggleButton>
                  );
                })}
                <KInteractive
                  as="button"
                  type="button"
                  disabled={loginBusy}
                  aria-disabled={loginBusy ? "true" : undefined}
                  onClick={() => {
                    if (!loginBusy) actions.openAddGrid();
                  }}
                  label="Add custom grid"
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
                    cursor: loginBusy ? "not-allowed" : "pointer",
                    opacity: loginBusy ? 0.5 : 1,
                  }}
                >
                  + CUSTOM
                </KInteractive>
              </ToggleGroup>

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

          <FormField
            label="AVATAR NAME"
            autoComplete="username"
            required
            error={fieldErrors.avatarName || undefined}
          >
            <FormInput
              value={state.loginAvatarName || ""}
              onChange={(e) => {
                if (fieldErrors.avatarName) {
                  setFieldErrors((prev) => ({ ...prev, avatarName: "" }));
                }
                actions.setLoginAvatarName(e.target.value);
              }}
              placeholder="e.g. Ruth Resident"
              aria-label="Avatar Name"
              aria-invalid={
                Boolean(fieldErrors.avatarName || state.loginError) || undefined
              }
              aria-describedby={state.loginError ? loginErrorId : undefined}
              style={{
                minHeight: "44px",
                height: "44px",
                width: "100%",
                boxSizing: "border-box",
                display: "flex",
                alignItems: "center",
                padding: `0 ${pad}`,
                border:
                  "1px solid " +
                  (fieldErrors.avatarName || state.loginError ? V.err : V.outv),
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
            <>
              <FormField
                label="PASSWORD"
                autoComplete="current-password"
                required
                error={fieldErrors.password || undefined}
              >
                <FormInput
                  type="password"
                  value={state.loginPassword || ""}
                  onChange={(e) => {
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: "" }));
                    }
                    actions.setLoginPassword(e.target.value);
                  }}
                  placeholder="••••••••"
                  aria-label="Password"
                  aria-invalid={
                    Boolean(fieldErrors.password || state.loginError) ||
                    undefined
                  }
                  aria-describedby={state.loginError ? loginErrorId : undefined}
                  style={{
                    minHeight: "44px",
                    height: "44px",
                    width: "100%",
                    boxSizing: "border-box",
                    display: "flex",
                    alignItems: "center",
                    padding: `0 ${pad}`,
                    border:
                      "1px solid " +
                      (fieldErrors.password || state.loginError
                        ? V.err
                        : V.outv),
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
                label="START AT"
                description="Choose where to spawn on login"
                id="login-start-location"
              >
                <FormSelect
                  id="login-start-location"
                  aria-describedby="login-start-location-desc"
                  value={state.loginStartLocation || "last"}
                  onChange={(e) =>
                    actions.setLoginStartLocation(e.target.value)
                  }
                  style={{
                    width: "100%",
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
                  <option value="last">Last location</option>
                  <option value="home">Home</option>
                  <option value="custom">Custom region or SLURL</option>
                </FormSelect>
              </FormField>

              {state.loginStartLocation === "custom" ? (
                <FormField
                  label="CUSTOM REGION OR SLURL"
                  description="Region name or secondlife:// SLURL"
                  id="login-custom-start"
                >
                  <FormInput
                    id="login-custom-start"
                    value={state.loginCustomStart || ""}
                    onChange={(e) =>
                      actions.setLoginCustomStart(e.target.value)
                    }
                    placeholder="e.g. Da Boom or secondlife://Ahern/128/128/24"
                    aria-label="Custom region or SLURL"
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
            </>
          ) : null}

          {isMfaActive ? (
            <div
              data-login-mfa-section="true"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                border:
                  "1px solid " +
                  (loginAuthPhase === LOGIN_AUTH_PHASES.MFA_FAILED
                    ? V.err
                    : V.pri),
                borderRadius: V.rs,
                padding: `calc(${pad} * 0.75)`,
                background: V.surf2,
              }}
            >
              <div
                role="status"
                aria-live="polite"
                data-login-mfa-status="true"
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.75)`,
                  ...createTypographyStyle({
                    weight: "600",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color:
                    loginAuthPhase === LOGIN_AUTH_PHASES.MFA_FAILED
                      ? V.err
                      : V.pri,
                }}
              >
                <Icon
                  name={
                    loginAuthPhase === LOGIN_AUTH_PHASES.MFA_FAILED
                      ? "shield-alert"
                      : "shield"
                  }
                  size={15}
                  style={{ flexShrink: 0, marginTop: "1px" }}
                />
                <span>
                  {state.loginStatusMessage ||
                    "Two-factor authentication is required. Enter the code from your authenticator app."}
                </span>
              </div>

              <FormField
                label="AUTHENTICATOR CODE"
                autoComplete="one-time-code"
                description="Letters, digits, spaces, or hyphens (max 32 characters)"
                error={state.loginMfaError || undefined}
              >
                <FormInput
                  value={state.loginMfaCode || ""}
                  onChange={(e) => actions.setLoginMfaCode?.(e.target.value)}
                  maxLength={MFA_MAX_LENGTH}
                  disabled={loginBusy}
                  placeholder="e.g. 123 456"
                  aria-label="Authenticator Code"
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
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    id="login-mfa-trust-label"
                    style={{
                      ...createTypographyStyle({
                        weight: "600",
                        size: "var(--ktheme-font-size-micro, 10px)",
                        lineHeight: "1.2",
                        family: t.font,
                      }),
                      letterSpacing: ".12em",
                      color: V.ink,
                    }}
                  >
                    TRUST THIS DEVICE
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
                    }}
                  >
                    Save mfa_hash to skip MFA on this device
                  </div>
                </div>
                <FormSwitch
                  checked={Boolean(state.loginMfaTrustDevice)}
                  onChange={(trusted) =>
                    actions.setLoginMfaTrustDevice?.(trusted)
                  }
                  disabled={loginBusy}
                  aria-label="Trust this device (save mfa_hash)"
                  aria-labelledby="login-mfa-trust-label"
                />
              </div>

              <ActionButton
                fullWidth
                disabled={loginBusy}
                label="Cancel MFA Challenge"
                onClick={() => actions.cancelMfaChallenge?.()}
                style={{
                  letterSpacing: ".14em",
                }}
              >
                CANCEL MFA
              </ActionButton>
            </div>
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
              disabled={loginBusy}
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
            disabled={loginBusy}
            label={
              loginBusy
                ? isMfaActive
                  ? "Verifying Authenticator Code"
                  : "Connecting"
                : isMfaActive
                  ? "Verify Authenticator Code"
                  : isGrid
                    ? "Connect to Grid"
                    : "Enter Offline"
            }
            onClick={handleConnect}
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
            {loginBusy ? (
              <CrystalLoader size={18} />
            ) : (
              <Icon name={isMfaActive ? "shield-check" : "power"} size={16} />
            )}
            {loginBusy
              ? isMfaActive
                ? "VERIFYING…"
                : "CONNECTING…"
              : isMfaActive
                ? "VERIFY CODE"
                : isGrid
                  ? "CONNECT TO GRID"
                  : "ENTER OFFLINE"}
          </ActionButton>

          {showCreateAccount || showForgotPassword ? (
            <div
              data-login-account-actions="true"
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: LK?.gap || "var(--ktheme-gap, 8px)",
                marginTop: "6px",
              }}
            >
              {showCreateAccount ? (
                <ActionButton
                  ref={createAccountBtnRef}
                  flex={1}
                  disabled={loginBusy}
                  label="Create Account"
                  onClick={() => {
                    if (!loginBusy) setJoinSheetOpen(true);
                  }}
                  style={{
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.6)`,
                    letterSpacing: ".12em",
                  }}
                >
                  <Icon name="user-plus" size={14} />
                  CREATE ACCOUNT
                </ActionButton>
              ) : null}
              {showForgotPassword ? (
                <ActionButton
                  flex={1}
                  disabled={loginBusy}
                  label="Forgot Password"
                  onClick={() => {
                    if (!loginBusy && forgotPasswordUrl) {
                      openExternalSafeUrl(forgotPasswordUrl);
                    }
                  }}
                  style={{
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.6)`,
                    letterSpacing: ".12em",
                  }}
                >
                  <Icon name="external-link" size={14} />
                  FORGOT PASSWORD
                </ActionButton>
              ) : null}
            </div>
          ) : null}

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

          <StatusBanner
            id={loginErrorId}
            severity="error"
            variant="inline"
            message={state.loginError}
            data-login-error-panel={state.loginError ? "true" : undefined}
            style={{ marginTop: "6px" }}
          >
            {state.loginError && isBadCredentials && showForgotPassword ? (
              <div
                data-login-recovery-actions="true"
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: LK?.gap || "var(--ktheme-gap, 8px)",
                  marginTop: "6px",
                }}
              >
                <ActionButton
                  flex={1}
                  disabled={loginBusy}
                  label="Reset Password"
                  onClick={() => {
                    if (!loginBusy && forgotPasswordUrl) {
                      openExternalSafeUrl(forgotPasswordUrl);
                    }
                  }}
                  style={{
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    letterSpacing: ".1em",
                  }}
                >
                  <Icon name="key" size={13} />
                  RESET PASSWORD
                </ActionButton>
                <ActionButton
                  flex={1}
                  disabled={loginBusy}
                  label="Help"
                  onClick={() => {
                    if (!loginBusy && helpUrl) {
                      openExternalSafeUrl(helpUrl);
                    }
                  }}
                  style={{
                    gap: `calc(${LK?.gap || "var(--ktheme-gap, 8px)"} * 0.5)`,
                    letterSpacing: ".1em",
                  }}
                >
                  <Icon name="circle-help" size={13} />
                  HELP
                </ActionButton>
              </div>
            ) : null}
          </StatusBanner>
          {state.loginError ? null : !isMfaActive &&
            state.loginStatusMessage ? (
            <div
              role="status"
              aria-live="polite"
              data-login-status-panel="true"
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.pri,
                marginTop: "6px",
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                padding: `calc(${pad} * 0.5)`,
                background: V.surf2,
              }}
            >
              &gt; {state.loginStatusMessage}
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
      <JoinAccountSheet
        isOpen={joinSheetOpen}
        onClose={() => setJoinSheetOpen(false)}
        onJoinComplete={(creds) => actions.applyJoinCredentials?.(creds)}
        triggerElement={createAccountBtnRef.current}
        joinUrl={joinUrl || undefined}
        gridLabel={activeGrid?.label || "Second Life"}
      />
    </ScreenContainer>
  );
}
