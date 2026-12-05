import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import {
  useKeyboardInset,
  computeKeyboardInset,
  isTextEditable,
} from "../useKeyboardInset.js";

// D225, W15 piece 1: the Chat composer lifts itself above the on-screen
// keyboard by the measured visual-viewport inset — but only while a text
// field is focused (a shrink with no field focused is browser chrome,
// not a keyboard). jsdom has no visualViewport, so it is mocked here.

function mockVisualViewport(height, offsetTop = 0) {
  const listeners = {};
  const vv = {
    height,
    offsetTop,
    addEventListener: vi.fn((type, fn) => {
      (listeners[type] = listeners[type] || []).push(fn);
    }),
    removeEventListener: vi.fn((type, fn) => {
      listeners[type] = (listeners[type] || []).filter((f) => f !== fn);
    }),
    _emit(type) {
      (listeners[type] || []).forEach((fn) => fn());
    },
    _set(h, o = 0) {
      vv.height = h;
      vv.offsetTop = o;
    },
  };
  Object.defineProperty(window, "visualViewport", {
    value: vv,
    configurable: true,
  });
  return vv;
}

describe("computeKeyboardInset", () => {
  it("returns 0 with no visualViewport (desktop / jsdom)", () => {
    expect(computeKeyboardInset(852, undefined)).toBe(0);
    expect(computeKeyboardInset(852, null)).toBe(0);
  });

  it("returns 0 when the viewports match (keyboard closed)", () => {
    expect(computeKeyboardInset(852, { height: 852, offsetTop: 0 })).toBe(0);
  });

  it("returns the shrink as the keyboard height", () => {
    // iPhone 15 Pro: layout viewport 852, keyboard leaves 552 visible.
    expect(computeKeyboardInset(852, { height: 552, offsetTop: 0 })).toBe(300);
  });

  it("absorbs offsetTop (pinch-zoom / scroll) instead of counting it", () => {
    expect(computeKeyboardInset(852, { height: 552, offsetTop: 50 })).toBe(250);
  });

  it("never goes negative", () => {
    expect(computeKeyboardInset(852, { height: 900, offsetTop: 0 })).toBe(0);
  });
});

describe("isTextEditable", () => {
  it("accepts text inputs, textareas, and contenteditable", () => {
    const input = document.createElement("input");
    const textarea = document.createElement("textarea");
    const editable = document.createElement("div");
    editable.contentEditable = "true";
    expect(isTextEditable(input)).toBe(true);
    expect(isTextEditable(textarea)).toBe(true);
    expect(isTextEditable(editable)).toBe(true);
  });

  it("rejects pickers, buttons, and non-elements", () => {
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const select = document.createElement("select");
    const div = document.createElement("div");
    expect(isTextEditable(checkbox)).toBe(false);
    expect(isTextEditable(select)).toBe(false);
    expect(isTextEditable(div)).toBe(false);
    expect(isTextEditable(null)).toBe(false);
    expect(isTextEditable(document.body)).toBe(false);
  });
});

describe("useKeyboardInset", () => {
  let origInnerHeight;
  let origVisualViewport;

  beforeEach(() => {
    origInnerHeight = window.innerHeight;
    origVisualViewport = window.visualViewport;
    Object.defineProperty(window, "innerHeight", {
      value: 852,
      configurable: true,
    });
    document.body.innerHTML = '<input id="kb-field" type="text" />';
  });

  afterEach(() => {
    Object.defineProperty(window, "innerHeight", {
      value: origInnerHeight,
      configurable: true,
    });
    if (origVisualViewport === undefined) delete window.visualViewport;
    else {
      Object.defineProperty(window, "visualViewport", {
        value: origVisualViewport,
        configurable: true,
      });
    }
    document.body.innerHTML = "";
  });

  it("returns 0 with no visualViewport", () => {
    delete window.visualViewport;
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current).toEqual({ keyboardInset: 0, keyboardOpen: false });
  });

  it("reports the keyboard height once a text field is focused", () => {
    const vv = mockVisualViewport(552);
    const { result } = renderHook(() => useKeyboardInset());
    expect(result.current.keyboardInset).toBe(0);
    act(() => {
      document.getElementById("kb-field").focus();
      vv._emit("resize");
    });
    expect(result.current).toEqual({ keyboardInset: 300, keyboardOpen: true });
  });

  it("reports 0 for the same shrink with nothing focused (focus guard)", () => {
    const vv = mockVisualViewport(552);
    const { result } = renderHook(() => useKeyboardInset());
    act(() => {
      vv._emit("resize");
    });
    expect(result.current).toEqual({ keyboardInset: 0, keyboardOpen: false });
  });

  it("returns to 0 when focus leaves the field (keyboard closes)", () => {
    const vv = mockVisualViewport(552);
    const { result } = renderHook(() => useKeyboardInset());
    const field = document.getElementById("kb-field");
    act(() => {
      field.focus();
      vv._emit("resize");
    });
    expect(result.current.keyboardInset).toBe(300);
    act(() => {
      field.blur();
      window.dispatchEvent(new FocusEvent("focusout"));
      vv._emit("resize");
    });
    expect(result.current).toEqual({ keyboardInset: 0, keyboardOpen: false });
  });

  it("tracks the keyboard animating in (resize updates the inset)", () => {
    const vv = mockVisualViewport(852);
    const { result } = renderHook(() => useKeyboardInset());
    act(() => {
      document.getElementById("kb-field").focus();
    });
    act(() => {
      vv._set(700);
      vv._emit("resize");
    });
    expect(result.current.keyboardInset).toBe(152);
    act(() => {
      vv._set(552);
      vv._emit("resize");
    });
    expect(result.current.keyboardInset).toBe(300);
  });
});
