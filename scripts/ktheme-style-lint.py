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
SURFACE_PANEL_OPEN_REGEX = re.compile(r"<SurfacePanel\b")
SURFACE_PANEL_STYLE_ATTR_REGEX = re.compile(r"\bstyle\s*=\s*\{")
SURFACE_PANEL_FORBIDDEN_PROPS = (
    "background",
    "backgroundColor",
    "border",
    "borderColor",
    "borderStyle",
    "boxShadow",
    "borderRadius",
)
SURFACE_PANEL_FORBIDDEN_PROP_REGEX = re.compile(
    r"\b(" + "|".join(SURFACE_PANEL_FORBIDDEN_PROPS) + r")\s*:"
)
IDENT_ONLY_REGEX = re.compile(r"^\s*([A-Za-z_$][A-Za-z0-9_$]*)\s*$")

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
}

# Established non-color layout, typography, motion, touch-target, and z-index
# --ktheme-* tokens used with CSS fallbacks in docs/react/src/.
ESTABLISHED_NON_COLOR_KTHEME_TOKENS = {
    "--ktheme-gap",
    "--ktheme-font-size-2xs",
    "--ktheme-font-size-xs",
    "--ktheme-font-size-sm",
    "--ktheme-font-weight-light",
    "--ktheme-font-weight-regular",
    "--ktheme-font-weight-medium",
    "--ktheme-font-weight-bold",
    "--ktheme-letter-spacing",
    "--ktheme-motion-duration-fast",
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


def _has_ignore_comment(line):
    return "ktheme-ignore" in line or "ktheme-style-lint-disable" in line


def _find_matching_brace(text, open_idx):
    """Return index of matching '}' for '{' at open_idx, skipping strings and comments."""
    n = len(text)
    depth = 0
    i = open_idx
    in_str = None
    while i < n:
        ch = text[i]
        if in_str:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            nl = text.find("\n", i)
            if nl == -1:
                return n - 1
            i = nl + 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            end_c = text.find("*/", i + 2)
            if end_c == -1:
                return n - 1
            i = end_c + 2
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth -= 1
            if depth == 0:
                return i
        i += 1
    return -1


def _find_jsx_tag_end(text, start_idx):
    """Return index of closing '>' of a JSX opening tag starting at start_idx."""
    n = len(text)
    depth = 0
    i = start_idx
    in_str = None
    while i < n:
        ch = text[i]
        if in_str:
            if ch == "\\" and i + 1 < n:
                i += 2
                continue
            if ch == in_str:
                in_str = None
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            nl = text.find("\n", i)
            if nl == -1:
                return -1
            i = nl + 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            end_c = text.find("*/", i + 2)
            if end_c == -1:
                return -1
            i = end_c + 2
            continue
        if ch in ("'", '"', "`"):
            in_str = ch
        elif ch == "{":
            depth += 1
        elif ch == "}":
            depth = max(0, depth - 1)
        elif ch == ">" and depth == 0:
            return i
        i += 1
    return -1


def _scan_style_block_for_overrides(
    content, block_start, block_end, lines, tag_line_no, violations
):
    """Scan a JS style object slice for forbidden SurfacePanel surface-chrome keys."""
    block = content[block_start:block_end]
    for prop_match in SURFACE_PANEL_FORBIDDEN_PROP_REGEX.finditer(block):
        abs_pos = block_start + prop_match.start()
        line_no = content.count("\n", 0, abs_pos) + 1
        line_text = lines[line_no - 1]
        stripped = line_text.strip()
        if stripped.startswith("//") or stripped.startswith("*"):
            continue
        if _has_ignore_comment(line_text) or _has_ignore_comment(
            lines[tag_line_no - 1]
        ):
            continue
        violations.append(
            ("surface-panel-override", line_no, stripped, prop_match.group(1))
        )


def check_surface_panel_overrides(content, lines):
    """Detect inline surface-chrome CSS overrides on <SurfacePanel> elements."""
    violations = []
    for m in SURFACE_PANEL_OPEN_REGEX.finditer(content):
        tag_start = m.start()
        tag_line_no = content.count("\n", 0, tag_start) + 1
        tag_line = lines[tag_line_no - 1]
        stripped_tag_line = tag_line.strip()
        if stripped_tag_line.startswith("//") or stripped_tag_line.startswith("*"):
            continue
        if _has_ignore_comment(tag_line):
            continue

        tag_end = _find_jsx_tag_end(content, tag_start)
        if tag_end == -1:
            continue

        tag_slice = content[tag_start : tag_end + 1]
        style_match = SURFACE_PANEL_STYLE_ATTR_REGEX.search(tag_slice)
        if not style_match:
            continue

        expr_open = tag_start + style_match.end() - 1
        expr_close = _find_matching_brace(content, expr_open)
        if expr_close == -1:
            continue

        inner = content[expr_open + 1 : expr_close]
        ident_match = IDENT_ONLY_REGEX.match(inner)
        if ident_match:
            # Resolve local `const fooStyle = { ... }` declaration if present in file
            var_name = ident_match.group(1)
            decl_re = re.compile(
                r"\b(?:const|let|var)\s+" + re.escape(var_name) + r"\s*=\s*\{"
            )
            for decl in decl_re.finditer(content):
                obj_open = decl.end() - 1
                obj_close = _find_matching_brace(content, obj_open)
                if obj_close != -1:
                    _scan_style_block_for_overrides(
                        content, obj_open, obj_close + 1, lines, tag_line_no, violations
                    )
        else:
            _scan_style_block_for_overrides(
                content, expr_open, expr_close + 1, lines, tag_line_no, violations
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

    # 4. Detect inline surface-chrome overrides on <SurfacePanel>
    full_content = "".join(lines)
    if "<SurfacePanel" in full_content:
        violations.extend(check_surface_panel_overrides(full_content, lines))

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
            elif kind == "surface-panel-override":
                print(
                    f"[ktheme-style-lint] ERROR: Inline SurfacePanel surface-chrome override '{value}' found in {filepath}:{line_no}"
                )
                print(f"  Line: {line_content}")
                print(
                    "  Fix:  Use semantic SurfacePanel props (tone, elevation, shape, borderStyle, accent) instead of "
                    "overriding layout-owned surface styles, or add a 'ktheme-ignore' comment if intentional.\n"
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
