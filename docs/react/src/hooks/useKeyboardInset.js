import { useState, useEffect } from "react";

/**
 * useKeyboardInset — on-screen keyboard avoidance (D225, W15 piece 1).
 *
 * Joe's rule (DESIGN_LANGUAGE, Chat composer): the text box is ALWAYS above
 * the keyboard. When the on-screen keyboard opens, the visual viewport
 * shrinks by the keyboard height while the layout viewport stays put, so
 * `window.innerHeight - visualViewport.height` IS the keyboard height.
 * The hook reports it (0 when the keyboard is closed) so the focused
 * surface can lift itself above the keyboard instead of sliding under it.
 *
 * Focus guard (keyboard-navigation skill: a global handler must never
 * hijack text entry; here the mirror image — the layout must only move
 * while text entry is actually happening): a viewport shrink with no
 * text field focused is browser chrome collapsing, not a keyboard, and
 * reports 0. Only INPUT (text-like types) / TEXTAREA / contenteditable
 * count — a SELECT opens a picker, a checkbox opens nothing.
 *
 * Listeners: visualViewport resize + scroll (iOS Safari scrolls the
 * visual viewport as the keyboard animates in), plus window focusin /
 * focusout so moving focus between fields re-evaluates the inset.
 * No visualViewport (desktop, jsdom) means no keyboard: 0, no listeners.
 */

// Types that open a picker/date UI instead of a keyboard never count.
const NON_KEYBOARD_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "range",
  "color",
  "file",
  "button",
  "submit",
  "reset",
  "hidden",
]);

export function isTextEditable(el) {
  if (!el || el.nodeType !== 1) return false;
  if (el.tagName === "TEXTAREA") return true;
  if (el.tagName === "INPUT") {
    const type = (el.getAttribute("type") || "text").toLowerCase();
    return !NON_KEYBOARD_INPUT_TYPES.has(type);
  }
  return el.isContentEditable === true;
}

// Pure: keyboard height in CSS px from the visual-viewport geometry.
// offsetTop absorbs pinch-zoom / scroll so the inset is only the
// keyboard's own height; clamped at 0, never negative.
export function computeKeyboardInset(innerHeight, visualViewport) {
  if (!visualViewport || typeof visualViewport.height !== "number") return 0;
  const offsetTop =
    typeof visualViewport.offsetTop === "number" ? visualViewport.offsetTop : 0;
  return Math.max(0, Math.round(innerHeight - visualViewport.height - offsetTop));
}

export function useKeyboardInset() {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const vv = window.visualViewport;
    if (!vv || typeof vv.addEventListener !== "function") return undefined;

    const update = () => {
      const focused =
        typeof document !== "undefined" && isTextEditable(document.activeElement);
      setInset(focused ? computeKeyboardInset(window.innerHeight, vv) : 0);
    };

    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    window.addEventListener("focusin", update);
    window.addEventListener("focusout", update);
    update();
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      window.removeEventListener("focusin", update);
      window.removeEventListener("focusout", update);
    };
  }, []);

  return { keyboardInset: inset, keyboardOpen: inset > 0 };
}

export default useKeyboardInset;
