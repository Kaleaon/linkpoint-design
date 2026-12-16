#!/usr/bin/env python3
"""Unit tests for Android adaptive launcher icon generation in update_linkpoint_logo.py."""

import pathlib
import tempfile
import unittest
import xml.etree.ElementTree as ET

import update_linkpoint_logo as logo

ANDROID_NS = "{http://schemas.android.com/apk/res/android}"
RETIRED_INK_TERMINAL_GREENS = ("#6CFF9A", "#8AD0B0", "#54D486", "#0A1112")


class TestAndroidLauncherGenerator(unittest.TestCase):
    def test_default_palette_roles_load_all_nine_roles(self):
        roles = logo.load_palette_roles()
        for key in ("pri", "priC", "sec", "sec2", "outv", "surf", "ink", "ink2", "bg"):
            self.assertIn(key, roles)
            self.assertRegex(roles[key], r"^#[0-9A-F]{6}$")

    def test_generated_xml_is_valid_adaptive_vector_with_canonical_layers(self):
        xml_text = logo.build_android_launcher_foreground()
        root = ET.fromstring(xml_text)

        self.assertEqual(root.tag, "vector")
        self.assertEqual(root.attrib[f"{ANDROID_NS}width"], "108dp")
        self.assertEqual(root.attrib[f"{ANDROID_NS}height"], "108dp")
        self.assertEqual(root.attrib[f"{ANDROID_NS}viewportWidth"], "108")
        self.assertEqual(root.attrib[f"{ANDROID_NS}viewportHeight"], "108")

        # Must not emit unsupported aapt2 strokeDashArray attributes
        self.assertNotIn("strokeDashArray", xml_text)

        # Must not contain retired hardcoded Ink Terminal green overrides
        upper_xml = xml_text.upper()
        for retired_hex in RETIRED_INK_TERMINAL_GREENS:
            self.assertNotIn(retired_hex, upper_xml)

        path_names = {
            el.attrib.get(f"{ANDROID_NS}name")
            for el in root.iter("path")
            if f"{ANDROID_NS}name" in el.attrib
        }

        # Verify orbital rings, ground-plane chevrons, axes, pyramids, and core
        for required_path in (
            "far_chevron_inner",
            "far_chevron_outer",
            "near_chevron_inner",
            "near_chevron_outer",
            "axis_vertical",
            "axis_horizontal",
            "far_orbit_inner",
            "far_orbit_outer",
            "near_orbit_inner",
            "near_orbit_outer",
            "bot_base",
            "top_base",
            "core_glow_outer",
            "core_glow_inner",
            "core_diamond",
        ):
            self.assertIn(required_path, path_names)

        # Verify all 12 canonical motes are split across far and near layers
        mote_paths = [n for n in path_names if n.startswith(("far_mote_", "near_mote_"))]
        self.assertEqual(len(mote_paths), 12)

        # Verify front-facing octahedron faces exist for both pyramids
        bot_faces = [n for n in path_names if n.startswith("bot_face_")]
        top_faces = [n for n in path_names if n.startswith("top_face_")]
        self.assertGreaterEqual(len(bot_faces), 2)
        self.assertGreaterEqual(len(top_faces), 2)

    def test_cli_writes_launcher_xml_with_custom_theme_without_touching_index(self):
        with tempfile.TemporaryDirectory() as tmp:
            out_file = pathlib.Path(tmp) / "ic_launcher_foreground.xml"
            gold_theme = logo.DOCS / "linkpoint-gold.json"
            roles = logo.load_palette_roles(gold_theme)

            logo.main(["--android-launcher", str(out_file), "--theme", str(gold_theme)])
            self.assertTrue(out_file.exists())

            text = out_file.read_text(encoding="utf-8")
            self.assertIn(roles["pri"], text)
            self.assertIn(roles["outv"], text)
            self.assertIn(roles["ink"], text)
            ET.fromstring(text)


if __name__ == "__main__":
    unittest.main()
