import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom";

vi.mock("../data/content.js", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    parseSlurl: vi.fn((...args) => actual.parseSlurl(...args)),
  };
});

import * as content from "../data/content.js";
import Chat from "../screens/Chat.jsx";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";

describe("SLURL parsing optimization (content.js)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("exports hoisted stateless SLURL_REGEX and pre-indexed REGION_META_INDEX Map", () => {
    expect(content.SLURL_REGEX).toBeInstanceOf(RegExp);
    expect(content.SLURL_REGEX.global).toBe(false);
    expect(content.SLURL_REGEX.sticky).toBe(false);
    expect(content.REGION_META_INDEX).toBeInstanceOf(Map);
    expect(content.REGION_META_INDEX.size).toBeGreaterThanOrEqual(
      Object.keys(content.REGION_META).length
    );
  });

  it("short-circuits early and returns null for messages without SLURLs", () => {
    expect(content.parseSlurl("")).toBeNull();
    expect(content.parseSlurl(null)).toBeNull();
    expect(content.parseSlurl(undefined)).toBeNull();
    expect(
      content.parseSlurl("the roof build is up — teleport when you're free")
    ).toBeNull();
    expect(
      content.parseSlurl("visit https://example.com/not-a-slurl")
    ).toBeNull();
  });

  it("parses secondlife:// and https://maps.secondlife.com SLURLs in message text", () => {
    const slurl = content.parseSlurl(
      "check out secondlife://Ahern/128/128/24 right now"
    );
    expect(slurl).toEqual({
      url: "secondlife://Ahern/128/128/24",
      extractedUrl: "secondlife://Ahern/128/128/24",
      regionName: "Ahern Welcome Area",
      coords: "<128, 128, 24>",
      rating: "Moderate",
      avatars: "6 avatars online",
    });

    const webSlurl = content.parseSlurl(
      "meet at https://maps.secondlife.com/secondlife/Da%20Boom/100/200/30"
    );
    expect(webSlurl).toEqual({
      url: "https://maps.secondlife.com/secondlife/Da%20Boom/100/200/30",
      extractedUrl:
        "https://maps.secondlife.com/secondlife/Da%20Boom/100/200/30",
      regionName: "Da Boom",
      coords: "<128, 128, 26>",
      rating: "General",
      avatars: "34 avatars online",
    });
  });

  it("resolves region names with spaces, special characters, case differences, and dash delimiters", () => {
    expect(
      content.parseSlurl("go to secondlife://Sansara+Ridge/64/200/88")
        ?.regionName
    ).toBe("Sansara Ridge");

    expect(
      content.parseSlurl("", "secondlife://Hollywood/112/44/51", "hollywood")
        ?.regionName
    ).toBe("Bay City — Hollywood");

    expect(
      content.parseSlurl(
        "",
        "secondlife://Hollywood/112/44/51",
        "Bay City - Hollywood"
      )?.regionName
    ).toBe("Bay City — Hollywood");

    expect(
      content.parseSlurl(
        "",
        "secondlife://Ahern/128/128/24",
        "Ahern — North Plaza"
      )?.regionName
    ).toBe("Ahern Welcome Area");

    expect(
      content.parseSlurl("", "secondlife://Da%20Boom/128/128/26", "Da Boom!")
        ?.regionName
    ).toBe("Da Boom");

    expect(
      content.parseSlurl(
        "",
        "secondlife://Ahern/128/128/24",
        "Ahern Welcome Area"
      )?.regionName
    ).toBe("Ahern Welcome Area");
  });

  it("falls back to parsed values for unknown regions and handles malformed URI encoding", () => {
    const unknown = content.parseSlurl(
      "visit secondlife://Mystery%20Island/10/20/30"
    );
    expect(unknown).toEqual({
      url: "secondlife://Mystery%20Island/10/20/30",
      extractedUrl: "secondlife://Mystery%20Island/10/20/30",
      regionName: "Mystery Island",
      coords: "<10, 20, 30>",
      rating: "Moderate",
      avatars: "4 avatars online",
    });

    const malformed = content.parseSlurl(
      "visit secondlife://Bad%E0%A4%A/1/2/3"
    );
    expect(malformed?.regionName).toBe("Bad%E0%A4%A");
    expect(malformed?.coords).toBe("<1, 2, 3>");
  });
});

describe("Chat message parsing memoization (Chat.jsx)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders landmark cards for SLURL messages and avoids re-parsing on unrelated re-renders", () => {
    render(
      <AppProvider>
        <ThemeProvider>
          <Chat />
        </ThemeProvider>
      </AppProvider>
    );

    // LOCAL_MSGS includes two SLURL messages: Bay City — Hollywood and Ahern Welcome Area
    expect(
      screen.getByRole("button", { name: "Teleport to Bay City — Hollywood" })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Teleport to Ahern Welcome Area" })
    ).toBeInTheDocument();

    const initialCalls = content.parseSlurl.mock.calls.length;
    expect(initialCalls).toBeGreaterThan(0);

    // Typing in the composer re-renders Chat without changing source or sentMessages
    const input = screen.getByLabelText("Chat message");
    fireEvent.change(input, { target: { value: "h" } });
    fireEvent.change(input, { target: { value: "he" } });
    fireEvent.change(input, { target: { value: "hello world" } });

    expect(content.parseSlurl.mock.calls.length).toBe(initialCalls);

    // Sending a new SLURL message updates sentMessages and renders a new LandmarkCard
    fireEvent.change(input, {
      target: { value: "meet at secondlife://Da%20Boom/128/128/26" },
    });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter" });

    expect(content.parseSlurl.mock.calls.length).toBeGreaterThan(initialCalls);
    expect(
      screen.getByRole("button", { name: "Teleport to Da Boom" })
    ).toBeInTheDocument();
  });
});
