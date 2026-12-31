import { useEffect, useState } from "react";
import { useTheme } from "../context/ThemeContext.jsx";
import AccessibleDialogPortal from "./AccessibleDialogPortal.jsx";
import ActionButton from "./ActionButton.jsx";
import FormField from "./FormField.jsx";
import FormInput from "./FormInput.jsx";
import Icon from "./Icon.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import {
  JOIN_FLOW_URLS,
  buildJoinHandoffUrl,
  openExternalSafeUrl,
  parseJoinFlowUrl,
} from "../screens/loginAuthHelpers.js";

/**
 * Modal join sheet mirroring the Official Second Life Viewer `LLFloaterJoin`
 * and Linkpoint-Apple `AccountCreationSheetView`.
 *
 * Supports simulated `secondlife:///app/floaterjoin/` actions:
 * - `join`: parses credentials and prefills the login form without logging or persisting to localStorage
 * - `close`: closes the modal and returns focus to the triggering Create Account control
 * - `tos` / `tc` / `privacy`: opens official legal documents externally with `noopener,noreferrer`
 */
export default function JoinAccountSheet({
  isOpen,
  onClose,
  onJoinComplete,
  triggerElement,
  joinUrl = JOIN_FLOW_URLS.JOIN_URL,
  gridLabel = "Second Life",
}) {
  const { V, t, LK = {}, pad = "var(--ktheme-pad, 12px)" } = useTheme();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState(null);
  const [statusNotice, setStatusNotice] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      setUsername("");
      setPassword("");
      setValidationError(null);
      setStatusNotice(null);
    }
  }, [isOpen]);

  const handleSlappUri = (uri) => {
    const parsed = parseJoinFlowUrl(uri);
    if (!parsed) {
      setValidationError(
        "Enter both an avatar username and password to complete signup."
      );
      return;
    }

    if (parsed.action === "close") {
      onClose?.();
      return;
    }

    if (parsed.action === "tos") {
      openExternalSafeUrl(JOIN_FLOW_URLS.TERMS_OF_SERVICE_URL);
      setStatusNotice("Opened Terms of Service in an external tab.");
      return;
    }

    if (parsed.action === "tc") {
      openExternalSafeUrl(JOIN_FLOW_URLS.TERMS_AND_CONDITIONS_URL);
      setStatusNotice("Opened Terms and Conditions in an external tab.");
      return;
    }

    if (parsed.action === "privacy") {
      openExternalSafeUrl(JOIN_FLOW_URLS.PRIVACY_POLICY_URL);
      setStatusNotice("Opened Privacy Policy in an external tab.");
      return;
    }

    if (parsed.action === "join") {
      setValidationError(null);
      onJoinComplete?.({
        username: parsed.username,
        password: parsed.password,
      });
      onClose?.();
    }
  };

  const handleSubmitJoin = () => {
    if (!username.trim() || password.length === 0) {
      setValidationError(
        "Enter both an avatar username and password to complete signup."
      );
      return;
    }
    const handoffUri = buildJoinHandoffUrl(username.trim(), password);
    handleSlappUri(handoffUri);
  };

  const gap = LK?.gap || "var(--ktheme-gap, 8px)";

  const inputStyle = {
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
  };

  return (
    <AccessibleDialogPortal
      isOpen={isOpen}
      isModal={true}
      closeOnEscape={true}
      onClose={onClose}
      triggerElement={triggerElement}
      ariaLabelledby="join-sheet-title"
      ariaDescribedby="join-sheet-desc"
    >
      <div
        data-join-sheet-backdrop="true"
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            handleSlappUri("secondlife:///app/floaterjoin/close");
          }
        }}
        style={{
          position: "fixed",
          inset: 0,
          background: "rgba(0, 0, 0, 0.8)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: pad,
          boxSizing: "border-box",
        }}
      >
        <section
          data-join-account-sheet="true"
          style={{
            width: "100%",
            maxWidth: "460px",
            maxHeight: "90vh",
            overflowY: "auto",
            background: V.surf,
            color: V.ink,
            border: "1px solid " + V.outv,
            borderTop: "2px solid " + V.pri,
            borderRadius: V.rl,
            display: "flex",
            flexDirection: "column",
            boxSizing: "border-box",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap,
              padding: pad,
              borderBottom: "1px solid " + V.outv,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap }}>
              <Icon name="user-plus" size={18} style={{ color: V.pri }} />
              <div>
                <h2
                  id="join-sheet-title"
                  style={{
                    margin: 0,
                    ...createTypographyStyle({
                      weight: "700",
                      size: "var(--ktheme-font-size-base, 15px)",
                      lineHeight: "1.2",
                      family: t.dfont || t.font,
                    }),
                    color: V.ink,
                  }}
                >
                  Create {gridLabel} Account
                </h2>
                <div
                  id="join-sheet-desc"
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
                  Official join flow · {joinUrl}
                </div>
              </div>
            </div>
            <ActionButton
              label="Close Create Account Sheet"
              onClick={() =>
                handleSlappUri("secondlife:///app/floaterjoin/close")
              }
              style={{
                minWidth: "44px",
                minHeight: "44px",
                padding: `0 calc(${pad} * 0.75)`,
              }}
            >
              <Icon name="x" size={16} />
            </ActionButton>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap,
              padding: pad,
            }}
          >
            <div
              style={{
                ...createTypographyStyle({
                  weight: "400",
                  size: "var(--ktheme-font-size-micro, 10px)",
                  lineHeight: "1.4",
                  family: t.font,
                }),
                color: V.ink2,
                background: V.surf2,
                border: "1px solid " + V.outv,
                borderRadius: V.rs,
                padding: `calc(${pad} * 0.65)`,
              }}
            >
              Simulated <code>secondlife:///app/floaterjoin/</code> bridge.
              Completing signup hands your new avatar name and password straight
              back to the login card without storing the password in browser
              storage.
            </div>

            <FormField
              label="NEW AVATAR NAME"
              description="First and last name or single username"
              autoComplete="username"
            >
              <FormInput
                data-primary="true"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="e.g. Nova Resident"
                aria-label="New Avatar Name"
                style={inputStyle}
              />
            </FormField>

            <FormField
              label="NEW PASSWORD"
              description="Passed only to the login form on completion"
              autoComplete="new-password"
              error={validationError}
            >
              <FormInput
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                placeholder="Create a password"
                aria-label="New Password"
                style={inputStyle}
              />
            </FormField>

            {statusNotice ? (
              <div
                role="status"
                aria-live="polite"
                style={{
                  ...createTypographyStyle({
                    weight: "400",
                    size: "var(--ktheme-font-size-micro, 10px)",
                    lineHeight: "1.4",
                    family: t.font,
                  }),
                  color: V.pri,
                  border: "1px solid " + V.outv,
                  borderRadius: V.rs,
                  padding: `calc(${pad} * 0.5)`,
                  background: V.surf2,
                }}
              >
                {statusNotice}
              </div>
            ) : null}

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap,
                marginTop: "2px",
              }}
            >
              <ActionButton
                variant="primary"
                flex={1}
                label="Complete Signup and Prefill Login"
                onClick={handleSubmitJoin}
                style={{
                  gap,
                  letterSpacing: ".14em",
                }}
              >
                <Icon name="check" size={14} />
                COMPLETE SIGNUP
              </ActionButton>
              <ActionButton
                label="Cancel Signup"
                onClick={() =>
                  handleSlappUri("secondlife:///app/floaterjoin/close")
                }
                style={{
                  letterSpacing: ".14em",
                }}
              >
                CANCEL
              </ActionButton>
            </div>

            <div
              style={{
                borderTop: "1px solid " + V.outv,
                paddingTop: `calc(${pad} * 0.75)`,
                display: "flex",
                flexWrap: "wrap",
                gap,
              }}
            >
              <ActionButton
                flex={1}
                label="Open Terms of Service"
                onClick={() =>
                  handleSlappUri("secondlife:///app/floaterjoin/tos")
                }
                style={{
                  gap: `calc(${gap} * 0.5)`,
                  letterSpacing: ".08em",
                }}
              >
                <Icon name="external-link" size={12} />
                TOS
              </ActionButton>
              <ActionButton
                flex={1}
                label="Open Terms and Conditions"
                onClick={() =>
                  handleSlappUri("secondlife:///app/floaterjoin/tc")
                }
                style={{
                  gap: `calc(${gap} * 0.5)`,
                  letterSpacing: ".08em",
                }}
              >
                <Icon name="external-link" size={12} />
                T&amp;C
              </ActionButton>
              <ActionButton
                flex={1}
                label="Open Privacy Policy"
                onClick={() =>
                  handleSlappUri("secondlife:///app/floaterjoin/privacy")
                }
                style={{
                  gap: `calc(${gap} * 0.5)`,
                  letterSpacing: ".08em",
                }}
              >
                <Icon name="external-link" size={12} />
                PRIVACY
              </ActionButton>
            </div>
          </div>
        </section>
      </div>
    </AccessibleDialogPortal>
  );
}
