#!/usr/bin/env python3
"""Unit tests for multi-repo filtered upstream capture in tools/sync_todos.py."""

import json
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sync_todos  # noqa: E402


class SyncTodosMultiRepoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw_config = json.loads(
            (Path(__file__).resolve().parent / "sync-config.json").read_text(encoding="utf-8")
        )

    def test_default_target_preserves_react_linkpoint(self):
        cfg = sync_todos.resolve_target_config(self.raw_config)
        self.assertEqual(cfg["upstream"]["name"], "Kaleaon/React-Linkpoint")
        self.assertEqual(cfg["output"], "docs/react-linkpoint-todo.md")

    def test_mobile_targets_exist_with_include_paths(self):
        for target, expected_name in [
            ("linkpoint-android", "Kaleaon/Linkpoint-Android"),
            ("linkpoint-apple", "Kaleaon/Linkpoint-Apple"),
        ]:
            cfg = sync_todos.resolve_target_config(self.raw_config, target=target)
            self.assertEqual(cfg["upstream"]["name"], expected_name)
            self.assertTrue(cfg.get("include_paths"), f"{target} must declare include_paths")
            self.assertIn("Design-Sync-Origin: linkpoint-design", cfg.get("skip_trailers", []))

    def test_android_allowlist_skips_unrelated_commits_and_keeps_design_commits(self):
        cfg = sync_todos.resolve_target_config(self.raw_config, target="linkpoint-android")
        skip_paths = [sync_todos.glob_to_re(p) for p in cfg.get("skip_paths", [])]
        include_paths = [sync_todos.glob_to_re(p) for p in cfg.get("include_paths", [])]

        non_design_commit = {
            "sha": "a" * 40,
            "short": "aaaaaaa",
            "date": "2026-12-31",
            "author": "Engineer",
            "subject": "fix(render): tweak shadow map cascade",
            "body": "",
            "files": ["world/src/main/kotlin/ShadowRenderer.kt"],
        }
        self.assertEqual(
            sync_todos.should_skip(non_design_commit, cfg, skip_paths, include_paths),
            "no files match allowlisted design paths",
        )

        design_commit = {
            "sha": "b" * 40,
            "short": "bbbbbbb",
            "date": "2026-12-31",
            "author": "Engineer",
            "subject": "feat(theme): refine LCARS elbow spacing",
            "body": "",
            "files": [
                "viewer-theme/src/main/kotlin/app/linkpoint/viewer/theme/LookResolver.kt",
                "world/src/main/kotlin/Unrelated.kt",
            ],
        }
        self.assertIsNone(
            sync_todos.should_skip(design_commit, cfg, skip_paths, include_paths)
        )
        areas, default = sync_todos.compile_areas(cfg)
        item = sync_todos.build_item(
            design_commit,
            areas,
            default,
            skip_paths,
            cfg["upstream"]["commit_url"],
            include_paths=include_paths,
        )
        self.assertEqual(
            item["files"],
            ["viewer-theme/src/main/kotlin/app/linkpoint/viewer/theme/LookResolver.kt"],
        )
        self.assertEqual(item["area"], "tokens")

    def test_echo_loop_guard_skips_bot_author_and_sync_trailer(self):
        cfg = sync_todos.resolve_target_config(self.raw_config, target="linkpoint-apple")
        skip_paths = [sync_todos.glob_to_re(p) for p in cfg.get("skip_paths", [])]
        include_paths = [sync_todos.glob_to_re(p) for p in cfg.get("include_paths", [])]

        bot_commit = {
            "sha": "c" * 40,
            "short": "ccccccc",
            "date": "2026-12-31",
            "author": "github-actions[bot]",
            "subject": "chore(design): update palettes",
            "body": "",
            "files": ["Linkpoint/Palettes.swift"],
        }
        self.assertIn(
            "author",
            sync_todos.should_skip(bot_commit, cfg, skip_paths, include_paths),
        )

        trailer_commit = {
            "sha": "d" * 40,
            "short": "ddddddd",
            "date": "2026-12-31",
            "author": "Human Merger",
            "subject": "Update tokens from release v1.0.0",
            "body": "Automated sync.\n\nDesign-Sync-Origin: linkpoint-design\nDesign-Sync-Direction: downstream\n",
            "files": ["DesignTokens/canonical-tokens.json"],
        }
        self.assertIn(
            "trailer",
            sync_todos.should_skip(trailer_commit, cfg, skip_paths, include_paths),
        )


if __name__ == "__main__":
    unittest.main()
