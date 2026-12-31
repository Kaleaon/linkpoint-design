import { describe, it, expect } from "vitest";
import "@testing-library/jest-dom";
import { render, screen, fireEvent } from "@testing-library/react";
import { AppProvider } from "../context/AppContext.jsx";
import { ThemeProvider } from "../context/ThemeContext.jsx";
import { FocusStackProvider } from "../context/FocusStackContext.jsx";
import WorldHudDrawer from "../components/WorldHudDrawer.jsx";
import CreativeStudioSheet from "../components/CreativeStudioSheet.jsx";
import ContentReaderSheet from "../components/ContentReaderSheet.jsx";
import CommerceConfirmationModal from "../components/CommerceConfirmationModal.jsx";
import RoutinesAndRules from "../screens/RoutinesAndRules.jsx";
import AssetBlacklist from "../screens/AssetBlacklist.jsx";
import ContactsScreen from "../screens/ContactsScreen.jsx";

function TestHarness({ children }) {
  return (
    <AppProvider>
      <FocusStackProvider>
        <ThemeProvider>{children}</ThemeProvider>
      </FocusStackProvider>
    </AppProvider>
  );
}

function assertTablistContract(tablist, expectedCount, activeIdx) {
  const tabs = Array.from(tablist.querySelectorAll('[role="tab"]'));
  expect(tabs).toHaveLength(expectedCount);

  tabs.forEach((tab, idx) => {
    const isSelected = idx === activeIdx;
    expect(tab).toHaveAttribute("aria-selected", String(isSelected));
    expect(tab).toHaveAttribute("tabindex", isSelected ? "0" : "-1");
    expect(tab.id).toBeTruthy();

    const controlsId = tab.getAttribute("aria-controls");
    if (isSelected) {
      expect(controlsId).toBeTruthy();
      const panel = document.getElementById(controlsId);
      expect(panel).toBeTruthy();
      expect(panel).toHaveAttribute("role", "tabpanel");
      expect(panel).toHaveAttribute("aria-labelledby", tab.id);
    } else if (controlsId) {
      const panel = document.getElementById(controlsId);
      expect(panel).toBeTruthy();
      expect(panel).toHaveAttribute("role", "tabpanel");
    }
  });

  return tabs;
}

function verifyKeyboardNavigation(tablist, expectedCount) {
  let tabs = assertTablistContract(tablist, expectedCount, 0);

  // Focus active tab and press ArrowRight
  tabs[0].focus();
  expect(document.activeElement).toBe(tabs[0]);
  fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
  tabs = assertTablistContract(tablist, expectedCount, 1);
  expect(document.activeElement).toBe(tabs[1]);

  // Press End -> jumps to last tab
  fireEvent.keyDown(tabs[1], { key: "End" });
  tabs = assertTablistContract(tablist, expectedCount, expectedCount - 1);
  expect(document.activeElement).toBe(tabs[expectedCount - 1]);

  // Press ArrowRight on last tab -> wraps to first tab
  fireEvent.keyDown(tabs[expectedCount - 1], { key: "ArrowRight" });
  tabs = assertTablistContract(tablist, expectedCount, 0);
  expect(document.activeElement).toBe(tabs[0]);

  // Press ArrowLeft on first tab -> wraps to last tab
  fireEvent.keyDown(tabs[0], { key: "ArrowLeft" });
  tabs = assertTablistContract(tablist, expectedCount, expectedCount - 1);
  expect(document.activeElement).toBe(tabs[expectedCount - 1]);

  // Press Home -> jumps to first tab
  fireEvent.keyDown(tabs[expectedCount - 1], { key: "Home" });
  tabs = assertTablistContract(tablist, expectedCount, 0);
  expect(document.activeElement).toBe(tabs[0]);

  // Enter and Space keep active tab valid without error
  fireEvent.keyDown(tabs[0], { key: "Enter" });
  assertTablistContract(tablist, expectedCount, 0);
  fireEvent.keyDown(tabs[0], { key: " " });
  assertTablistContract(tablist, expectedCount, 0);
}

describe("Migrated TabGroup WAI-ARIA & Keyboard Accessibility", () => {
  it("WorldHudDrawer supports roving tabIndex, arrow/Home/End navigation, and tabpanel linkage", () => {
    render(
      <TestHarness>
        <WorldHudDrawer inline={true} formFactor="phone" />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "World HUD Drawer variants",
    });
    verifyKeyboardNavigation(tablist, 5);
  });

  it("CreativeStudioSheet supports TabGroup navigation and resets activeTabIndex on studio switch", () => {
    render(
      <TestHarness>
        <CreativeStudioSheet inline={true} formFactor="tablet" />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Creative Studio variants",
    });

    // Select second mode toggle ("Texture") in initial studio
    const textureToggle = screen.getByRole("button", { name: "Texture" });
    fireEvent.click(textureToggle);
    expect(textureToggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Texture Inspector")).toBeInTheDocument();

    // Switch studio via ArrowRight -> mode tab resets to index 0 ("Body" in Body Shape)
    const tabs = assertTablistContract(tablist, 6, 0);
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(screen.getByRole("button", { name: "Body" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByText("Body Inspector")).toBeInTheDocument();

    // Return to tab 0 and run full keyboard contract check
    fireEvent.keyDown(screen.getAllByRole("tab")[1], { key: "Home" });
    verifyKeyboardNavigation(tablist, 6);
  });

  it("ContentReaderSheet supports TabGroup navigation and clears feedback on sheet switch", () => {
    render(
      <TestHarness>
        <ContentReaderSheet inline={true} formFactor="phone" />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Content Reader Sheet variants",
    });

    // Trigger action feedback
    fireEvent.click(screen.getByRole("button", { name: "COPY TEXT" }));
    expect(screen.getByRole("status")).toHaveTextContent("COPY TEXT triggered");

    // Switch variant via ArrowRight -> feedback clears
    const tabs = assertTablistContract(tablist, 7, 0);
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Scrollable reader · Esc or backdrop dismisses"
    );

    // Return to tab 0 and run full keyboard contract check
    fireEvent.keyDown(screen.getAllByRole("tab")[1], { key: "Home" });
    verifyKeyboardNavigation(tablist, 7);
  });

  it("CommerceConfirmationModal supports TabGroup navigation and clears statusMessage on modal switch", () => {
    render(
      <TestHarness>
        <CommerceConfirmationModal inline={true} formFactor="desktop" />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Commerce Confirmation Modal variants",
    });

    // Trigger confirmation status message
    fireEvent.click(screen.getByRole("button", { name: /BUY LAND/i }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "Confirmed: BUY LAND (L$ 4,500)"
    );

    // Switch modal via ArrowRight -> statusMessage clears
    const tabs = assertTablistContract(tablist, 4, 0);
    tabs[0].focus();
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    // Return to tab 0 and run full keyboard contract check
    fireEvent.keyDown(screen.getAllByRole("tab")[1], { key: "Home" });
    verifyKeyboardNavigation(tablist, 4);
  });

  it("RoutinesAndRules supports TabGroup navigation and tabpanel linkage", () => {
    render(
      <TestHarness>
        <RoutinesAndRules />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Automation studio sections",
    });
    verifyKeyboardNavigation(tablist, 2);
  });

  it("AssetBlacklist supports TabGroup navigation and tabpanel linkage", () => {
    render(
      <TestHarness>
        <AssetBlacklist />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Blacklist scope filter",
    });
    verifyKeyboardNavigation(tablist, 3);
  });

  it("ContactsScreen supports TabGroup navigation and tabpanel linkage", () => {
    render(
      <TestHarness>
        <ContactsScreen />
      </TestHarness>
    );

    const tablist = screen.getByRole("tablist", {
      name: "Contacts sub-views",
    });
    verifyKeyboardNavigation(tablist, 3);
  });
});
