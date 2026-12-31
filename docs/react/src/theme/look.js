import { MORE_HUB_ID, MORE_HUB_SCREEN_IDS } from "./constants.js";

// Re-export canonical shared look helpers so React and docs/index.html
// stay in 1:1 visual parity without duplication.
export {
  sideBorder,
  fullBorder,
  RETRO_BEVEL_LIGHT,
  RETRO_BEVEL_DARK,
  retroBevelRaised,
  retroBevelInset,
  cardLooks,
  cardAccentStyle,
  panelLook,
  actionButtonStyle,
  segLooks,
  segOnLooks,
  bottomTabBarStyle,
  bottomTabItemStyle,
  floaterWindowChromeStyle,
  SLIDER_TRACK_STYLE_BUILDERS,
  sliderTrackStyle,
  LOGIN_HEADER_STYLE_BUILDERS,
  loginHeaderStyle,
  PREVIEW_CARD_CHROME_BUILDERS,
  previewCardChromeStyle,
} from "../../../shared/look.js";

// Keep MORE highlighted whenever the active screen is reached via the More hub
// (i.e. not directly represented in the current shell's primary nav items).
export const navActive = (screen, id, visibleIds) => {
  if (screen === id) return true;
  if (id === MORE_HUB_ID) {
    if (Array.isArray(visibleIds)) {
      return !visibleIds.includes(screen);
    }
    return MORE_HUB_SCREEN_IDS.includes(screen);
  }
  return id === "Settings" && screen === "Cache";
};
