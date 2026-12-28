import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import SoundMixerReference, {
  SOUND_NOTIFICATIONS_PANEL_KEY,
  SOUND_REFERENCE_CONTRACT,
} from "./SoundMixerReference.jsx";
import { ThemeContext } from "../context/ThemeContext.jsx";

const mockTheme = {
  V: {
    pri: "var(--ktheme-pri)",
    onpri: "var(--ktheme-onpri)",
    surf: "var(--ktheme-surf)",
    surf2: "var(--ktheme-surf2)",
    outv: "var(--ktheme-outv)",
    ink: "var(--ktheme-ink)",
    ink2: "var(--ktheme-ink2)",
    bg: "var(--ktheme-bg)",
    err: "var(--ktheme-err)",
    rs: "4px",
    rl: "8px",
  },
  t: { font: "sans-serif", dfont: "monospace" },
};

function renderWithTheme(ui) {
  return render(
    <ThemeContext.Provider value={mockTheme}>{ui}</ThemeContext.Provider>
  );
}

describe("SoundMixerReference", () => {
  it("keeps Voice and Master Audio expanded and collapses the remaining seven panels by default", () => {
    renderWithTheme(<SoundMixerReference />);

    for (const key of SOUND_REFERENCE_CONTRACT.defaultExpandedPanels) {
      expect(screen.getByTestId(`sound-panel-body-${key}`)).toBeTruthy();
    }

    for (const key of SOUND_REFERENCE_CONTRACT.defaultCollapsedPanels) {
      const toggle = screen.getByTestId(`sound-panel-toggle-${key}`);
      expect(toggle.getAttribute("aria-expanded")).toBe("false");
      expect(toggle.getAttribute("aria-controls")).toBe(
        `sound-panel-body-${key}`
      );
      expect(toggle.style.minHeight).toBe("44px");
      expect(screen.getByTestId(`sound-panel-subtitle-${key}`)).toBeTruthy();
      expect(screen.queryByTestId(`sound-panel-body-${key}`)).toBeNull();
    }
  });

  it("auto-expands the Notifications panel when deep-linked via initialTargetKey", () => {
    renderWithTheme(
      <SoundMixerReference initialTargetKey={SOUND_NOTIFICATIONS_PANEL_KEY} />
    );

    const toggle = screen.getByTestId(
      `sound-panel-toggle-${SOUND_NOTIFICATIONS_PANEL_KEY}`
    );
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByTestId("sound-notifications-controls")).toBeTruthy();
  });

  it("renders single primary action plus overflow menu on bookmark and recent-track rows with 44px targets", () => {
    const onPlayBookmark = vi.fn();
    const onRenameBookmark = vi.fn();
    const onDeleteBookmark = vi.fn();
    const onCopyTrack = vi.fn();
    const onShareTrack = vi.fn();
    const onSearchTrack = vi.fn();

    renderWithTheme(
      <SoundMixerReference
        initialTargetKey="parcel_music_stream"
        onPlayBookmark={onPlayBookmark}
        onRenameBookmark={onRenameBookmark}
        onDeleteBookmark={onDeleteBookmark}
        onCopyTrack={onCopyTrack}
        onShareTrack={onShareTrack}
        onSearchTrack={onSearchTrack}
      />
    );

    const bookmarkRow = screen.getByTestId("sound_bookmark_row_bm-1");
    expect(bookmarkRow.querySelectorAll("button").length).toBe(2);

    const playBtn = screen.getByTestId("sound_bookmark_play_bm-1");
    const bookmarkMoreBtn = screen.getByTestId("sound_bookmark_more_bm-1");
    expect(playBtn.style.minHeight).toBe("44px");
    expect(bookmarkMoreBtn.style.minHeight).toBe("44px");

    fireEvent.click(playBtn);
    expect(onPlayBookmark).toHaveBeenCalledTimes(1);

    fireEvent.click(bookmarkMoreBtn);
    expect(screen.getByTestId("sound_bookmark_menu_bm-1")).toBeTruthy();
    fireEvent.click(screen.getByTestId("sound_bookmark_rename_bm-1"));
    expect(onRenameBookmark).toHaveBeenCalledTimes(1);

    fireEvent.click(bookmarkMoreBtn);
    fireEvent.click(screen.getByTestId("sound_bookmark_delete_bm-1"));
    expect(onDeleteBookmark).toHaveBeenCalledTimes(1);

    const trackRow = screen.getByTestId("sound_recent_track_row_tr-1");
    expect(trackRow.querySelectorAll("button").length).toBe(2);

    const copyBtn = screen.getByTestId("sound_recent_track_copy_tr-1");
    const trackMoreBtn = screen.getByTestId("sound_recent_track_more_tr-1");
    expect(copyBtn.style.minHeight).toBe("44px");
    expect(trackMoreBtn.style.minHeight).toBe("44px");

    fireEvent.click(copyBtn);
    expect(onCopyTrack).toHaveBeenCalledTimes(1);

    fireEvent.click(trackMoreBtn);
    expect(screen.getByTestId("sound_recent_track_menu_tr-1")).toBeTruthy();
    fireEvent.click(screen.getByTestId("sound_recent_track_share_tr-1"));
    expect(onShareTrack).toHaveBeenCalledTimes(1);

    fireEvent.click(trackMoreBtn);
    fireEvent.click(screen.getByTestId("sound_recent_track_search_tr-1"));
    expect(onSearchTrack).toHaveBeenCalledTimes(1);
  });
});
