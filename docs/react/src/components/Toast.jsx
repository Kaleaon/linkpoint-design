import { useAppStateContext } from "../context/AppContext.jsx";
import { useTheme } from "../context/ThemeContext.jsx";
import { createTypographyStyle } from "../theme/computeTheme.js";
import { stargateToastStyle } from "../theme/look.js";

// Ported from `toastStyle`/`{{ toast }}` — the transient acknowledgement
// toast shared by every screen and layout pack, the feedback channel for
// actions (dialog buttons, header icons, map/profile/inventory taps, …)
// that don't have a more specific effect.
export default function Toast() {
  const { state } = useAppStateContext();
  const { V, t, isFloat, LK, layoutId } = useTheme();
  const stargateToast = stargateToastStyle(V, {
    layoutId: layoutId || state.layout,
    LK,
  });

  const toastStyle = state.toast
    ? {
        position: "absolute",
        left: "50%",
        bottom: isFloat ? "14px" : "78px",
        transform: "translateX(-50%)",
        maxWidth: "84%",
        padding: "10px 16px",
        borderRadius: V.rs,
        background: V.priC,
        color: V.onpriC,
        ...createTypographyStyle({
          weight: "600",
          size: "var(--ktheme-font-size-small, 12px)",
          lineHeight: "1.3",
          family: t.font,
        }),
        letterSpacing: ".02em",
        textAlign: "center",
        zIndex: V.z?.toast ?? "var(--ktheme-z-toast, 400)",
        boxShadow: "0 8px 20px rgba(0,0,0,.35)",
        border: "1px solid " + V.pri,
        pointerEvents: "none",
        ...stargateToast,
      }
    : undefined;

  return (
    <div role="status" aria-live="polite" aria-atomic="true" style={toastStyle}>
      {state.toast || null}
    </div>
  );
}
