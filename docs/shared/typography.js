// Canonical typography scale shared by both the vanilla mockup (docs/index.html)
// and the React renderer (docs/react/src/theme/computeTheme.js).

export const TYPOGRAPHY_SCALES = {
  default: {
    micro: "10px",
    small: "12px",
    body: "13px",
    medium: "14px",
    base: "15px",
    large: "18px",
    xlarge: "24px",
    h1: "28px",
    display: "32px",
    lineHeight: "1.5",
  },
  large: {
    micro: "14px",
    small: "15px",
    body: "18px",
    medium: "18px",
    base: "18px",
    large: "22px",
    xlarge: "28px",
    h1: "32px",
    display: "36px",
    lineHeight: "1.6",
  },
};

export function buildTypographyCssVars(
  fontFamilyValue,
  largeType = false,
  displayFontFamilyValue,
  monoFontFamilyValue
) {
  const scale = largeType ? TYPOGRAPHY_SCALES.large : TYPOGRAPHY_SCALES.default;
  const resolvedFamily = fontFamilyValue || '"JetBrains Mono", monospace';
  const resolvedDisplayFamily = displayFontFamilyValue || resolvedFamily;
  const resolvedMonoFamily =
    monoFontFamilyValue || '"JetBrains Mono", monospace';
  return {
    "--ktheme-font-family": resolvedFamily,
    "--ktheme-display-font": resolvedDisplayFamily,
    "--ktheme-mono-font": resolvedMonoFamily,
    "--ktheme-font-size-micro": scale.micro,
    "--ktheme-font-size-small": scale.small,
    "--ktheme-font-size-body": scale.body,
    "--ktheme-font-size-medium": scale.medium,
    "--ktheme-font-size-base": scale.base,
    "--ktheme-font-size-large": scale.large,
    "--ktheme-font-size-xlarge": scale.xlarge,
    "--ktheme-font-size-h1": scale.h1,
    "--ktheme-font-size-display": scale.display,
    "--ktheme-line-height": scale.lineHeight,
  };
}

// Attach to globalThis for browser script tag / x-dc inclusion
if (typeof globalThis !== "undefined") {
  const api = {
    TYPOGRAPHY_SCALES,
    buildTypographyCssVars,
  };
  globalThis.LinkpointTypography = api;
  if (typeof window !== "undefined") {
    window.LinkpointTypography = api;
  }
}
