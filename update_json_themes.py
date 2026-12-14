import json, glob, os

token_file_candidates = [
    "../Ktheme/packages/tokens/dist/tokens.json",
    "../../Ktheme/packages/tokens/dist/tokens.json",
    "node_modules/@ktheme/tokens/dist/tokens.json",
    "docs/react/node_modules/@ktheme/tokens/dist/tokens.json"
]

token_data = {}
for candidate in token_file_candidates:
    if os.path.exists(candidate):
        with open(candidate, 'r', encoding='utf-8') as f:
            token_data = json.load(f)
        print(f"Loaded token JSON assets from {candidate}")
        break

theme_desktop_configs = token_data.get("desktopConfigs", {})

# Generic fallback builder for any theme ID not explicitly in theme_desktop_configs
def build_default_desktop_config(data):
    dark = data.get("darkMode", True)
    layout = data.get("adaptation", {}).get("layout", {})
    corner_raw = str(layout.get("cornerStyle", "rounded")).lower()
    nav_raw = str(layout.get("navigationStyle", "tabs")).lower()

    if corner_raw in ("pill", "pilled"):
        corner = "pill"
        pr, cr = 18, 999
        cap = "999px"
    elif corner_raw == "sharp":
        corner = "sharp"
        pr, cr = 0, 0
        cap = "0px"
    else:
        corner = "rounded"
        pr, cr = 10, 8
        cap = "10px"

    header_style = "lcars-elbow" if nav_raw in ("sweep", "rail") else "standard"

    return {
        "windowChrome": {
            "titleBarHeight": 26,
            "headerStyle": header_style,
            "cornerStyle": corner,
            "panelRadius": pr,
            "controlRadius": cr,
            "borderWidth": 1,
            "shadow": "0 14px 36px rgba(0,0,0,0.5)" if dark else "0 10px 26px rgba(0,0,0,0.2)"
        },
        "menuBar": {
            "height": 28,
            "fontSize": 11,
            "letterSpacing": "0.06em",
            "textTransform": "uppercase" if dark else "none",
            "dropdownRadius": pr,
            "dropdownShadow": "0 12px 28px rgba(0,0,0,0.4)" if dark else "0 8px 20px rgba(0,0,0,0.18)"
        },
        "taskbar": {
            "height": 40,
            "buttonRadius": cr,
            "dockAlignment": "left",
            "quickChatBorderRadius": cr
        },
        "cameraHud": {
            "panelRadius": pr,
            "buttonRadius": cr,
            "shadow": "0 8px 20px rgba(0,0,0,0.3)"
        },
        "sweep": {
            "elbowWidth": 30,
            "titleCapRadius": cap,
            "accentBand": "primary",
            "showElbowBar": True
        }
    }

# Only update canonical docs/*.json theme presets; community exports are generated
# through scripts/sync-community-themes.mjs below.
theme_paths = sorted(
    p for p in glob.glob('docs/*.json')
    if os.path.basename(p) != 'layout-variations.json' and 'schema' not in os.path.basename(p)
)
for path in theme_paths:
    with open(path, 'r', encoding='utf-8') as f:
        data = json.load(f)

    tid = data.get("metadata", {}).get("id", "")
    cfg = theme_desktop_configs.get(tid) or build_default_desktop_config(data)

    if "adaptation" not in data:
        data["adaptation"] = {}

    data["adaptation"]["desktopAdaptation"] = cfg

    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, indent=2)
        f.write('\n')

    print(f"Updated {path} ({tid}) with desktopAdaptation.")

# Synchronize embedded layout rules and regenerate community theme exports
import subprocess
import shutil

print("\nSynchronizing embedded layouts and community exports via scripts/sync-community-themes.mjs...")
subprocess.run(["node", "scripts/sync-community-themes.mjs"], check=True)

# Validate and synchronize schemas using versioned CLI
print("\nSynchronizing schemas via ktheme-schema sync --apply...")
cli_cmd = shutil.which("ktheme-schema")
if cli_cmd:
    subprocess.run([cli_cmd, "sync", "--apply"], check=True)
else:
    subprocess.run(["npx", "ktheme-schema", "sync", "--apply"], check=True)
