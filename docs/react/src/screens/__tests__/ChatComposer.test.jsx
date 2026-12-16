import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { useEffect } from "react";
import { AppProvider, useApp } from "../../context/AppContext.jsx";
import { ThemeProvider } from "../../context/ThemeContext.jsx";
import Chat, { parseChannelPrefix } from "../Chat.jsx";

function ChatTestWrapper({ tab = "LOCAL", chip = "Nyx Vaher" }) {
  const { actions } = useApp();

  useEffect(() => {
    actions.setTab("Chat", tab);
    actions.setChip(chip);
  }, [actions, tab, chip]);

  return <Chat />;
}

function renderChat(props = {}) {
  return render(
    <AppProvider>
      <ThemeProvider>
        <ChatTestWrapper {...props} />
      </ThemeProvider>
    </AppProvider>
  );
}

describe("parseChannelPrefix", () => {
  it("returns empty text for blank or whitespace-only input", () => {
    expect(parseChannelPrefix("")).toEqual({ channel: null, text: "" });
    expect(parseChannelPrefix("   \t  ")).toEqual({ channel: null, text: "" });
  });

  it("trims plain messages without channel prefixes", () => {
    expect(parseChannelPrefix("  Hello Heliotrope  ")).toEqual({
      channel: null,
      text: "Hello Heliotrope",
    });
  });

  it("parses numeric channel prefixes like /0 and /1", () => {
    expect(parseChannelPrefix("/0 Hello local")).toEqual({
      channel: 0,
      text: "Hello local",
    });
    expect(parseChannelPrefix("  /1   dance now  ")).toEqual({
      channel: 1,
      text: "dance now",
    });
    expect(parseChannelPrefix("/42 toggle lights")).toEqual({
      channel: 42,
      text: "toggle lights",
    });
  });

  it("returns empty text for bare channel prefixes without a message body", () => {
    expect(parseChannelPrefix("/0")).toEqual({ channel: 0, text: "" });
    expect(parseChannelPrefix("/1   ")).toEqual({ channel: 1, text: "" });
  });

  it("does not misparse non-numeric slash commands", () => {
    expect(parseChannelPrefix("/me waves")).toEqual({
      channel: null,
      text: "/me waves",
    });
  });
});

describe("Chat Composer", () => {
  it("renders FormInput with interactive text entry and LOCAL placeholder", () => {
    renderChat({ tab: "LOCAL" });

    const input = screen.getByLabelText("Chat message");
    expect(input.tagName).toBe("INPUT");
    expect(input.className).toContain("form-input");
    expect(input.getAttribute("placeholder")).toBe("say to local…");
  });

  it("appends message to active LOCAL thread on Enter key and clears input", () => {
    renderChat({ tab: "LOCAL" });

    const input = screen.getByLabelText("Chat message");
    fireEvent.change(input, { target: { value: "Hello from local chat!" } });
    expect(input.value).toBe("Hello from local chat!");

    fireEvent.keyDown(input, { key: "Enter" });

    expect(screen.getByText("Hello from local chat!")).toBeTruthy();
    expect(input.value).toBe("");
  });

  it("appends message to active thread when clicking the Send button", () => {
    renderChat({ tab: "IM", chip: "Nyx Vaher" });

    const input = screen.getByLabelText("Chat message");
    expect(input.getAttribute("placeholder")).toBe("message Nyx Vaher…");

    fireEvent.change(input, { target: { value: "See you at the pier" } });
    fireEvent.click(screen.getByLabelText("Send message"));

    expect(screen.getByText("See you at the pier")).toBeTruthy();
    expect(input.value).toBe("");
  });

  it("trims whitespace and ignores empty or whitespace-only submissions", () => {
    renderChat({ tab: "LOCAL" });

    const input = screen.getByLabelText("Chat message");
    const sendBtn = screen.getByLabelText("Send message");
    const initialSenderCount = screen.queryAllByText(/Ruth Resident/).length;

    // Empty submission
    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.click(sendBtn);
    expect(screen.queryAllByText(/Ruth Resident/).length).toBe(
      initialSenderCount
    );

    // Whitespace-only submission stays in input and does not append
    fireEvent.change(input, { target: { value: "    " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.queryAllByText(/Ruth Resident/).length).toBe(
      initialSenderCount
    );
    expect(input.value).toBe("    ");

    // Padded valid message is trimmed on submit
    fireEvent.change(input, { target: { value: "   Trimmed hello   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("Trimmed hello")).toBeTruthy();
    expect(input.value).toBe("");
  });

  it("parses /0 and /1 channel prefixes and updates channel indicator", () => {
    renderChat({ tab: "LOCAL" });

    const input = screen.getByLabelText("Chat message");
    const badge = screen.getByTestId("chat-channel-indicator");
    expect(badge.textContent).toBe("/1");

    // /0 prefix updates badge to /0 and strips prefix for public local chat
    fireEvent.change(input, { target: { value: "/0 Public local message" } });
    expect(badge.textContent).toBe("/0");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("Public local message")).toBeTruthy();
    expect(input.value).toBe("");
    expect(badge.textContent).toBe("/1");

    // /1 prefix formats outbound message with channel tag
    fireEvent.change(input, { target: { value: "/1 start animation" } });
    expect(badge.textContent).toBe("/1");
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.getByText("[/1] start animation")).toBeTruthy();
    expect(input.value).toBe("");

    // Bare channel prefix without message body is not submitted
    const countBeforeBare = screen.queryAllByText(/Ruth Resident/).length;
    fireEvent.change(input, { target: { value: "/1   " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(screen.queryAllByText(/Ruth Resident/).length).toBe(countBeforeBare);
  });
});
