import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom";
import StatusBanner from "./StatusBanner.jsx";

describe("StatusBanner Component", () => {
  it("keeps a pre-mounted empty live-region container for error severity and announces as role='alert' on transition", () => {
    const { rerender } = render(
      <StatusBanner
        id="login-error-banner"
        severity="error"
        variant="inline"
        message={null}
      />
    );

    const banner = document.getElementById("login-error-banner");
    expect(banner).not.toBeNull();
    expect(banner.getAttribute("aria-live")).toBe("assertive");
    expect(banner.getAttribute("aria-atomic")).toBe("true");
    expect(banner.getAttribute("role")).toBeNull();
    expect(banner.textContent).toBe("");

    rerender(
      <StatusBanner
        id="login-error-banner"
        severity="error"
        variant="inline"
        message="Unable to reach login.agni.lindenlab.com"
      />
    );

    expect(banner.getAttribute("role")).toBe("alert");
    expect(banner.textContent).toContain(
      "Error: Unable to reach login.agni.lindenlab.com"
    );
  });

  it("maps severity='status' to role='status' with aria-atomic='true'", () => {
    render(
      <StatusBanner
        id="sync-status"
        severity="status"
        variant="inline"
        message="Reconnecting to grid..."
      />
    );

    const status = screen.getByRole("status");
    expect(status.id).toBe("sync-status");
    expect(status.getAttribute("aria-atomic")).toBe("true");
    expect(status.textContent).toBe("Reconnecting to grid...");
  });

  it("renders panel variant with title, non-color Error: prefix, and actions when active", () => {
    const { rerender } = render(
      <StatusBanner
        id="timeout-panel"
        severity="error"
        variant="panel"
        active={false}
        icon="wifi-off"
        title="SEARCH QUERY TIMEOUT"
        message="High grid server load prevented search query from completing."
        actions={<button type="button">RETRY</button>}
      />
    );

    const alertEl = document.getElementById("timeout-panel");
    expect(alertEl).not.toBeNull();
    expect(alertEl.getAttribute("aria-live")).toBe("assertive");
    expect(alertEl.getAttribute("role")).toBeNull();
    expect(alertEl.textContent).toBe("");

    rerender(
      <StatusBanner
        id="timeout-panel"
        severity="error"
        variant="panel"
        active={true}
        icon="wifi-off"
        title="SEARCH QUERY TIMEOUT"
        message="High grid server load prevented search query from completing."
        actions={<button type="button">RETRY</button>}
      />
    );

    expect(alertEl.getAttribute("role")).toBe("alert");

    expect(alertEl.textContent).toContain("SEARCH QUERY TIMEOUT");
    expect(alertEl.textContent).toContain(
      "Error: High grid server load prevented search query from completing."
    );
    expect(screen.getByRole("button", { name: "RETRY" })).toBeInTheDocument();
  });
});
