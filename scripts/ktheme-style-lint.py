#!/usr/bin/env python3
"""
Ktheme Style Linter (ktheme-style-lint)
Detects hardcoded hex color codes, non-neutral hardcoded rgba() color literals,
and undefined CSS custom properties in React design components.
Prompts developers to use canonical --ktheme-*, --md-sys-color-*, and --k-focus-*
design tokens instead.
"""

import argparse
import os
import re
import sys

HEX_COLOR_REGEX = re.compile(
    r"#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b"
)
VAR_TOKEN_REGEX = re.compile(r"var\(\s*(--[a-zA-Z0-9_-]+)")
RGBA_LITERAL_REGEX = re.compile(
    r"rgba\(\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,\s]\s*(\d+(?:\.\d+)?)\s*[,/]\s*([^)]+)\)"
)
CSS_VAR_DECL_REGEX = re.compile(r"""['"](--[a-zA-Z0-9_-]+)['"]\s*:""")

# Fallback canonical token set matching docs/react/src/context/ThemeContext.jsx:L23-L90
# and docs/react/src/theme/computeTheme.js when run outside the repository layout.
FALLBACK_CANONICAL_TOKENS = {
    # Core --ktheme-* color, surface, semantic, and contrast-adjusted ink tokens
    "--ktheme-bg",
    "--ktheme-surf",
    "--ktheme-surf2",
    "--ktheme-ink",
    "--ktheme-ink2",
    "--ktheme-pri",
    "--ktheme-onpri",
    "--ktheme-priC",
    "--ktheme-onpriC",
    "--ktheme-sec",
    "--ktheme-sec-text",
    "--ktheme-onsec",
    "--ktheme-sec2",
    "--ktheme-outv",
    "--ktheme-ok",
    "--ktheme-onok",
    "--ktheme-warn",
    "--ktheme-onwarn",
    "--ktheme-err",
    "--ktheme-onerr",
    # Geometry and typography tokens
    "--ktheme-rs",
    "--ktheme-rl",
    "--ktheme-rp",
    "--ktheme-pad",
    "--ktheme-font",
    "--ktheme-font-family",
    "--ktheme-display-font",
    "--ktheme-mono-font",
    "--ktheme-font-size-micro",
    "--ktheme-font-size-small",
    "--ktheme-font-size-body",
    "--ktheme-font-size-medium",
    "--ktheme-font-size-base",
    "--ktheme-font-size-large",
    "--ktheme-font-size-xlarge",
    "--ktheme-font-size-h1",
    "--ktheme-font-size-display",
    "--ktheme-line-height",
    # 3D world horizon tokens
    "--ktheme-sky1",
    "--ktheme-sky2",
    "--ktheme-gnd1",
    "--ktheme-gnd2",
    # Material Design 3 system color aliases
    "--md-sys-color-primary",
    "--md-sys-color-on-primary",
    "--md-sys-color-primary-container",
    "--md-sys-color-on-primary-container",
    "--md-sys-color-secondary",
    "--md-sys-color-on-secondary",
    "--md-sys-color-surface",
    "--md-sys-color-on-surface",
    "--md-sys-color-surface-variant",
    "--md-sys-color-surface-dim",
    "--md-sys-color-surface-bright",
    "--md-sys-color-surface-container-lowest",
    "--md-sys-color-surface-container-low",
    "--md-sys-color-surface-container",
    "--md-sys-color-surface-container-high",
    "--md-sys-color-surface-container-highest",
    "--md-sys-color-background",
    "--md-sys-color-on-background",
    "--md-sys-color-outline",
    "--md-sys-color-error",
    "--md-sys-color-on-error",
    "--md-sys-color-warning",
    "--md-sys-color-success",
    # Accessible focus ring tokens
    "--k-focus-ring",
    "--k-focus-ring-shadow",
    # Motion profile tokens
    "--ktheme-motion-duration",
    "--ktheme-motion-duration-fast",
    "--ktheme-motion-duration-slow",
    "--ktheme-motion-easing",
}

# Established non-color layout, typography, motion, touch-target, and z-index
# --ktheme-* tokens used with CSS fallbacks in docs/react/src/.
ESTABLISHED_NON_COLOR_KTHEME_TOKENS = {
    "--ktheme-gap",
    "--ktheme-font-weight-light",
    "--ktheme-font-weight-regular",
    "--ktheme-font-weight-medium",
    "--ktheme-font-weight-bold",
    "--ktheme-letter-spacing",
    "--ktheme-motion-duration",
    "--ktheme-motion-duration-fast",
    "--ktheme-motion-duration-slow",
    "--ktheme-motion-easing",
    "--ktheme-touch-target-min-desktop",
    "--ktheme-touch-target-min-mobile",
    "--ktheme-touch-padding-compact",
    "--ktheme-touch-padding-coarse",
    "--ktheme-z-base",
    "--ktheme-z-card",
    "--ktheme-z-dock",
    "--ktheme-z-dropdown",
    "--ktheme-z-header",
    "--ktheme-z-modal",
    "--ktheme-z-overlay",
    "--ktheme-z-popover",
    "--ktheme-z-taskbar",
    "--ktheme-z-toast",
    "--ktheme-z-window",
    # Local component-scoped CSS custom property set inline by World3D.jsx for index.css
    "--pick-inset",
    # Local component-scoped CSS custom properties set inline by docs/shared/look.js (sliderTrackStyle) for index.css
    "--lp-slider-track-height",
    "--lp-slider-track-radius",
    "--lp-slider-track-bg",
    "--lp-slider-track-border",
    "--lp-slider-thumb-size",
    "--lp-slider-thumb-radius",
    "--lp-slider-thumb-bg",
    "--lp-slider-thumb-border",
}

CANONICAL_PREFIXES = ("--ktheme-", "--md-sys-color-", "--k-focus-")


def load_canonical_tokens():
    """Load canonical CSS custom properties emitted by ThemeContext.jsx, computeTheme.js, and typography.js."""
    tokens = set(ESTABLISHED_NON_COLOR_KTHEME_TOKENS)
    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    source_files = [
        os.path.join(repo_root, "docs", "react", "src", "context", "ThemeContext.jsx"),
        os.path.join(repo_root, "docs", "react", "src", "theme", "computeTheme.js"),
        os.path.join(repo_root, "docs", "shared", "typography.js"),
    ]

    found_any = False
    for src in source_files:
        if not os.path.isfile(src):
            continue
        try:
            with open(src, "r", encoding="utf-8") as f:
                content = f.read()
            for match in CSS_VAR_DECL_REGEX.findall(content):
                if match.startswith(CANONICAL_PREFIXES):
                    tokens.add(match)
                    found_any = True
        except OSError:
            continue

    if not found_any:
        tokens.update(FALLBACK_CANONICAL_TOKENS)

    return tokens


def strip_var_expressions(line):
    """Strip balanced var(...) expressions (including nested parens) from a line."""
    result = []
    i = 0
    n = len(line)
    while i < n:
        if line.startswith("var(", i):
            depth = 0
            j = i + 3
            while j < n:
                ch = line[j]
                if ch == "(":
                    depth += 1
                elif ch == ")":
                    depth -= 1
                    if depth == 0:
                        j += 1
                        break
                j += 1
            i = j
        else:
            result.append(line[i])
            i += 1
    return "".join(result)


def is_neutral_rgba(r_str, g_str, b_str):
    """Return True for pure black (0,0,0) shadows/backdrops and pure white (255,255,255) highlights."""
    try:
        r, g, b = float(r_str), float(g_str), float(b_str)
    except ValueError:
        return False
    return (r == 0 and g == 0 and b == 0) or (r == 255 and g == 255 and b == 255)


def find_invalid_typography_calls(lines):
    """Detect positional or non-object createTypographyStyle(...) calls."""
    violations = []
    full_text = "".join(lines)
    n = len(full_text)

    # Precompute line start offsets for fast line-number lookup
    line_starts = [0]
    for line in lines:
        line_starts.append(line_starts[-1] + len(line))

    def offset_to_line(offset):
        lo, hi = 0, len(lines) - 1
        while lo <= hi:
            mid = (lo + hi) // 2
            if line_starts[mid] <= offset < line_starts[mid + 1]:
                return mid + 1
            if offset < line_starts[mid]:
                hi = mid - 1
            else:
                lo = mid + 1
        return len(lines)

    # Mask comments so comment text doesn't trigger false positives while preserving offsets
    masked = list(full_text)
    i = 0
    in_str = None
    while i < n:
        ch = full_text[i]
        if in_str:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
            i += 1
            continue
        if ch == "/" and i + 1 < n and full_text[i + 1] == "/":
            while i < n and full_text[i] != "\n":
                masked[i] = " "
                i += 1
            continue
        if ch == "/" and i + 1 < n and full_text[i + 1] == "*":
            masked[i] = " "
            masked[i + 1] = " "
            i += 2
            while i < n:
                if full_text[i] == "*" and i + 1 < n and full_text[i + 1] == "/":
                    masked[i] = " "
                    masked[i + 1] = " "
                    i += 2
                    break
                if full_text[i] != "\n":
                    masked[i] = " "
                i += 1
            continue
        i += 1

    clean_text = "".join(masked)
    call_re = re.compile(r"\bcreateTypographyStyle\s*\(")

    for match in call_re.finditer(clean_text):
        start_idx = match.start()
        line_no = offset_to_line(start_idx)
        raw_line = lines[line_no - 1]
        if "ktheme-ignore" in raw_line or "ktheme-style-lint-disable" in raw_line:
            continue

        # Ignore function declarations: e.g. `export function createTypographyStyle(`
        prefix = clean_text[max(0, start_idx - 20) : start_idx]
        if re.search(r"\bfunction\s+$", prefix):
            continue

        # Find matching closing parenthesis
        open_paren = match.end() - 1
        depth = 0
        j = open_paren
        in_str = None
        while j < n:
            ch = clean_text[j]
            if in_str:
                if ch == "\\" and j + 1 < n:
                    j += 2
                    continue
                if ch == in_str:
                    in_str = None
                j += 1
                continue
            if ch in ("'", '"', "`"):
                in_str = ch
                j += 1
                continue
            if ch == "(":
                depth += 1
            elif ch == ")":
                depth -= 1
                if depth == 0:
                    break
            j += 1

        if depth != 0:
            continue

        inner = clean_text[open_paren + 1 : j].strip()
        if not inner:
            # Zero-argument call createTypographyStyle() is valid
            continue

        # Split top-level arguments by comma at nesting depth 0
        top_args = []
        arg_buf = []
        b_depth = 0
        in_str = None
        k = 0
        while k < len(inner):
            ch = inner[k]
            if in_str:
                arg_buf.append(ch)
                if ch == "\\" and k + 1 < len(inner):
                    k += 1
                    arg_buf.append(inner[k])
                elif ch == in_str:
                    in_str = None
                k += 1
                continue
            if ch in ("'", '"', "`"):
                in_str = ch
                arg_buf.append(ch)
                k += 1
                continue
            if ch in "({[":
                b_depth += 1
                arg_buf.append(ch)
            elif ch in ")}]":
                b_depth -= 1
                arg_buf.append(ch)
            elif ch == "," and b_depth == 0:
                piece = "".join(arg_buf).strip()
                if piece:
                    top_args.append(piece)
                arg_buf = []
            else:
                arg_buf.append(ch)
            k += 1
        tail = "".join(arg_buf).strip()
        if tail:
            top_args.append(tail)

        if len(top_args) > 1 or (len(top_args) == 1 and not top_args[0].startswith("{")):
            snippet = " ".join(inner.split())
            if len(snippet) > 80:
                snippet = snippet[:77] + "..."
            violations.append(
                (
                    "typography-call",
                    line_no,
                    raw_line.strip(),
                    f"createTypographyStyle({snippet})",
                )
            )

    return violations


def check_file(filepath, canonical_tokens=None):
    if canonical_tokens is None:
        canonical_tokens = load_canonical_tokens()

    violations = []
    try:
        with open(filepath, "r", encoding="utf-8") as f:
            lines = f.readlines()
    except Exception as e:
        print(f"[ktheme-style-lint] Warning: Could not read file {filepath}: {e}")
        return violations

    # Allow CSS custom properties declared locally within the same file
    local_decls = set()
    for line in lines:
        for match in CSS_VAR_DECL_REGEX.findall(line):
            local_decls.add(match)

    allowed_tokens = canonical_tokens | local_decls

    in_block_comment = False
    for idx, line in enumerate(lines, 1):
        if "ktheme-ignore" in line or "ktheme-style-lint-disable" in line:
            continue

        stripped = line.strip()
        if in_block_comment:
            if "*/" in stripped:
                in_block_comment = False
            continue
        if stripped.startswith("/*"):
            if "*/" not in stripped[2:]:
                in_block_comment = True
            continue
        # Skip pure single-line comment lines
        if stripped.startswith("//") or stripped.startswith("*"):
            continue

        # 1. Validate every CSS custom property referenced via var(--...)
        for token_name in VAR_TOKEN_REGEX.findall(line):
            if token_name not in allowed_tokens:
                violations.append(("undefined-var", idx, stripped, token_name))

        # Strip CSS var fallbacks e.g. var(--ktheme-pri, #6CFF9A) and V token fallbacks e.g. V.ok || "#22c55e"
        clean_line = strip_var_expressions(line)
        clean_line = re.sub(
            r'V(?:\?\.|\.)[a-zA-Z0-9_]+\s*\|\|\s*[\'"]#[0-9a-fA-F]+[\'"]',
            "",
            clean_line,
        )

        # 2. Detect hardcoded hex colors
        for hex_code in HEX_COLOR_REGEX.findall(clean_line):
            violations.append(("hex", idx, stripped, hex_code))

        # 3. Detect non-neutral hardcoded rgba(...) color literals (allowing black shadows & white highlights)
        for m in RGBA_LITERAL_REGEX.finditer(clean_line):
            if not is_neutral_rgba(m.group(1), m.group(2), m.group(3)):
                violations.append(("rgba", idx, stripped, m.group(0)))

    # 4. Detect positional or non-object createTypographyStyle(...) calls
    violations.extend(find_invalid_typography_calls(lines))

    return violations


def main():
    parser = argparse.ArgumentParser(description="Ktheme Style Linter")
    parser.add_argument("files", nargs="*", help="Files to lint")
    args = parser.parse_args()

    if not args.files:
        sys.exit(0)

    canonical_tokens = load_canonical_tokens()
    total_violations = 0
    for filepath in args.files:
        violations = check_file(filepath, canonical_tokens=canonical_tokens)
        for kind, line_no, line_content, value in violations:
            if kind == "undefined-var":
                suggested = f"--ktheme-{value[2:]}"
                if suggested in canonical_tokens:
                    fix_msg = f"Replace 'var({value})' with canonical 'var({suggested})'."
                else:
                    fix_msg = (
                        "Use a canonical --ktheme-*, --md-sys-color-*, or --k-focus-* "
                        "token emitted by docs/react/src/context/ThemeContext.jsx."
                    )
                print(
                    f"[ktheme-style-lint] ERROR: Undefined CSS custom property '{value}' found in {filepath}:{line_no}"
                )
                print(f"  Line: {line_content}")
                print(f"  Fix:  {fix_msg}\n")
            elif kind == "rgba":
                print(
                    f"[ktheme-style-lint] ERROR: Hardcoded rgba color '{value}' found in {filepath}:{line_no}"
                )
                print(f"  Line: {line_content}")
                print(
                    "  Fix:  Replace hardcoded rgba() fill/border with color-mix(in srgb, var(--ktheme-...) <pct>%, transparent) "
                    "or add a 'ktheme-ignore' comment if intentional.\n"
                )
            elif kind == "typography-call":
                print(
                    f"[ktheme-style-lint] ERROR: Positional or non-object createTypographyStyle() call '{value}' found in {filepath}:{line_no}"
                )
                print(f"  Line: {line_content}")
                print(
                    "  Fix:  Pass a single options object: createTypographyStyle({ size, weight, lineHeight, family }).\n"
                )
            else:
                print(
                    f"[ktheme-style-lint] ERROR: Hardcoded hex color '{value}' found in {filepath}:{line_no}"
                )
                print(f"  Line: {line_content}")
                print(
                    "  Fix:  Replace hardcoded color with central Ktheme design tokens (e.g. V.pri, V.warn, V.err, or var(--ktheme-...))\n"
                )
            total_violations += 1

    if total_violations > 0:
        print(
            f"[ktheme-style-lint] FAILED: Found {total_violations} style violation(s)."
        )
        sys.exit(1)

    sys.exit(0)


if __name__ == "__main__":
    main()
