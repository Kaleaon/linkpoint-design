#!/usr/bin/env python3
"""Unit tests for tools/sync_todos.py."""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import sync_todos as st  # noqa: E402


CONFIG_PATH = Path(__file__).resolve().parent / "sync-config.json"


def load_repo_config():
    return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))


def make_commit(sha, subject, files, author="dev", date="2026-12-26"):
    return {
        "sha": sha,
        "short": sha[:7],
        "date": date,
        "author": author,
        "subject": subject,
        "files": files,
    }


class TestAllowlistAndRouting(unittest.TestCase):
    def setUp(self):
        self.config = load_repo_config()
        self.areas, self.default = st.compile_areas(self.config)
        self.skip_paths = [st.glob_to_re(p) for p in self.config.get("skip_paths", [])]
        self.include_paths = [
            st.glob_to_re(p) for p in self.config.get("include_paths", [])
        ]

    def test_include_paths_skips_non_design_commits(self):
        non_design = make_commit(
            "aaaa111222333444555666777888999000111222",
            "fix(viewer): adjust UDP packet retry",
            ["src/linkpoint/sl-connection.ts", ".github/workflows/android.yml"],
        )
        reason = st.should_skip(
            non_design, self.config, self.skip_paths, self.include_paths
        )
        self.assertEqual(reason, "touches no design paths")

    def test_include_paths_allows_design_commits(self):
        for path in [
            "packages/design-system/src/components/FocusRing.tsx",
            "src/screens/Radar.jsx",
            "src/views/ChatView.tsx",
            "src/components/Toggle.jsx",
            "src/ui/Button.tsx",
            "src/theme/computeTheme.js",
            "src/index.css",
            "docs/custom.css",
            "public/manifest.webmanifest",
        ]:
            commit = make_commit(
                "bbbb111222333444555666777888999000111222",
                f"feat: update {path}",
                [path],
            )
            reason = st.should_skip(
                commit, self.config, self.skip_paths, self.include_paths
            )
            self.assertIsNone(reason, f"expected {path} to be included")

    def test_echo_loop_guards_preserved(self):
        bot_commit = make_commit(
            "cccc111222333444555666777888999000111222",
            "feat: update screen",
            ["src/screens/Radar.jsx"],
            author="github-actions[bot]",
        )
        self.assertIn(
            "author",
            st.should_skip(bot_commit, self.config, self.skip_paths, self.include_paths),
        )

        sync_commit = make_commit(
            "dddd111222333444555666777888999000111222",
            "chore(design): auto-sync from linkpoint-design",
            ["src/screens/Radar.jsx"],
        )
        self.assertEqual(
            st.should_skip(
                sync_commit, self.config, self.skip_paths, self.include_paths
            ),
            "subject matches a skip rule",
        )

    def test_design_system_area_is_first_and_routes_priority(self):
        self.assertEqual(self.areas[0]["id"], "design_system")
        self.assertTrue(self.areas[0]["priority"])

        # Even when a commit touches more screen/component/viewer files than
        # design-system files, packages/design-system/** routes to design_system.
        mixed = make_commit(
            "1fd73194e68632cf588c8fe4b8cfff34d7426a64",
            "feat(a11y): add semantic contrast tokens and FocusRing",
            [
                "packages/design-system/src/components/FocusRing.tsx",
                "src/screens/Chat.jsx",
                "src/screens/Search.jsx",
                "src/screens/World3D.jsx",
                "src/components/Toggle.jsx",
                "src/index.css",
            ],
        )
        item = st.build_item(
            mixed,
            self.areas,
            self.default,
            self.skip_paths,
            self.config["upstream"]["commit_url"],
        )
        self.assertEqual(item["area"], "design_system")
        self.assertIn("screens", item["also"])
        self.assertIn("components", item["also"])
        self.assertIn("theme", item["also"])


class TestStateMigrationAndPruning(unittest.TestCase):
    def setUp(self):
        self.config = load_repo_config()
        self.areas, self.default = st.compile_areas(self.config)
        self.skip_paths = [st.glob_to_re(p) for p in self.config.get("skip_paths", [])]
        self.include_paths = [
            st.glob_to_re(p) for p in self.config.get("include_paths", [])
        ]

    def test_one_time_migration_from_embedded_state_and_clean_render(self):
        legacy_state = {
            "version": 1,
            "generated": "2026-12-26T00:00:00Z",
            "upstream": {"url": self.config["upstream"]["url"], "branch": "main"},
            "last_sha": "ba1f75365fd6c35861685331498e09207c0ec366",
            "items": [
                {
                    "sha": "e10133f000000000000000000000000000000000",
                    "short": "e10133f",
                    "date": "2026-09-13",
                    "author": "dev",
                    "subject": "feat(offline): completed item",
                    "area": "viewer",
                    "also": [],
                    "files": ["src/linkpoint/offline.ts"],
                    "url": "https://example.com/e10133f",
                    "done": True,
                },
                {
                    "sha": "1fd73194e68632cf588c8fe4b8cfff34d7426a64",
                    "short": "1fd7319",
                    "date": "2026-12-26",
                    "author": "bot",
                    "subject": "feat(a11y): FocusRing",
                    "area": "other",
                    "also": [],
                    "files": ["packages/design-system/src/components/FocusRing.tsx"],
                    "url": "https://example.com/1fd7319",
                    "done": False,
                },
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            todo = Path(tmp) / "todo.md"
            state_file = Path(tmp) / "sync-state.json"
            todo.write_text(
                "- [ ] **`1fd7319`** feat(a11y): FocusRing\n"
                "- [x] **`e10133f`** feat(offline): completed item\n"
                f"{st.STATE_OPEN}\n{json.dumps(legacy_state)}\n{st.STATE_CLOSE}\n",
                encoding="utf-8",
            )

            state, ticks = st.read_todo(todo, state_path=state_file)
            self.assertEqual(len(state["items"]), 2)
            self.assertTrue(ticks["e10133f"])
            self.assertFalse(ticks["1fd7319"])

            rendered = st.render(
                state["items"],
                self.config,
                self.areas,
                self.default,
                state["last_sha"],
                "2026-12-31T00:00:00Z",
            )
            self.assertNotIn(st.STATE_OPEN, rendered)

    def test_prune_out_of_scope_archives_non_design_and_preserves_completed(self):
        items = [
            {
                "sha": "e10133f000000000000000000000000000000000",
                "short": "e10133f",
                "date": "2026-09-13",
                "author": "dev",
                "subject": "completed viewer item",
                "area": "viewer",
                "also": [],
                "files": ["src/linkpoint/offline.ts"],
                "url": "https://example.com/e10133f",
                "done": True,
            },
            {
                "sha": "9999999000000000000000000000000000000000",
                "short": "9999999",
                "date": "2026-12-20",
                "author": "dev",
                "subject": "chore(ci): update android build",
                "area": "platform",
                "also": [],
                "files": ["android/build.gradle", ".github/workflows/ci.yml"],
                "url": "https://example.com/9999999",
                "done": False,
            },
            {
                "sha": "1fd73194e68632cf588c8fe4b8cfff34d7426a64",
                "short": "1fd7319",
                "date": "2026-12-26",
                "author": "bot",
                "subject": "feat(a11y): FocusRing",
                "area": "other",
                "also": [],
                "files": [
                    "packages/design-system/src/components/FocusRing.tsx",
                    "src/screens/Chat.jsx",
                ],
                "url": "https://example.com/1fd7319",
                "done": False,
            },
        ]

        kept, pruned, newly_pruned, reclassified = st.prune_and_reclassify(
            items, [], self.include_paths, self.areas, self.default, self.skip_paths
        )

        self.assertEqual(newly_pruned, 1)
        self.assertEqual(reclassified, 1)
        self.assertEqual(len(kept), 2)
        self.assertEqual(len(pruned), 1)
        self.assertEqual(pruned[0]["short"], "9999999")
        self.assertEqual(pruned[0]["reason"], "pruned")

        by_short = {i["short"]: i for i in kept}
        self.assertTrue(by_short["e10133f"]["done"])
        self.assertEqual(by_short["1fd7319"]["area"], "design_system")
        self.assertEqual(by_short["1fd7319"]["also"], ["screens"])


class TestTrailerAutoClosure(unittest.TestCase):
    def test_scan_local_trailers_and_auto_close_preserves_checkboxes(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = Path(tmp)
            subprocess.run(["git", "init"], cwd=repo, check=True, capture_output=True)
            subprocess.run(
                ["git", "config", "user.name", "Tester"], cwd=repo, check=True
            )
            subprocess.run(
                ["git", "config", "user.email", "tester@example.com"],
                cwd=repo,
                check=True,
            )
            (repo / "README.md").write_text("hello\n", encoding="utf-8")
            subprocess.run(["git", "add", "README.md"], cwd=repo, check=True)
            subprocess.run(
                [
                    "git",
                    "commit",
                    "-m",
                    "feat: port upstream accessibility fixes\n\n"
                    "Upstream-SHA: 1fd7319\n"
                    "Closes-Upstream: 9b8430b86b7906b073a7b0a73c82bd301a98d80f\n",
                ],
                cwd=repo,
                check=True,
                capture_output=True,
            )

            trailers = st.scan_local_trailers(repo)
            self.assertIn("1fd7319", trailers)
            self.assertIn("9b8430b86b7906b073a7b0a73c82bd301a98d80f", trailers)

            items = [
                {
                    "sha": "1fd73194e68632cf588c8fe4b8cfff34d7426a64",
                    "short": "1fd7319",
                    "subject": "focus ring",
                    "files": ["packages/design-system/src/components/FocusRing.tsx"],
                    "done": False,
                },
                {
                    "sha": "9b8430b86b7906b073a7b0a73c82bd301a98d80f",
                    "short": "9b8430b",
                    "subject": "AOFloater",
                    "files": ["src/screens/AOFloater.jsx"],
                    "done": False,
                },
                {
                    "sha": "86e6dca7921d0f2b77d5db76f65ae1dcc34a28f9",
                    "short": "86e6dca",
                    "subject": "Radar",
                    "files": ["src/screens/Radar.jsx"],
                    "done": False,
                },
                {
                    "sha": "e5911058937b7d2fde259aedacf6564323dcad63",
                    "short": "e591105",
                    "subject": "AccessibleInput",
                    "files": ["packages/design-system/src/react/AccessibleInput.tsx"],
                    "done": False,
                },
            ]

            # Manual checkbox ticks 86e6dca as done; trailers close 1fd7319 and 9b8430b;
            # e591105 remains open.
            merged, _, _ = st.merge(
                {"items": items},
                {"1fd7319": False, "9b8430b": False, "86e6dca": True, "e591105": False},
                [],
            )
            closed = st.apply_trailer_closures(merged, trailers)
            self.assertEqual({i["short"] for i in closed}, {"1fd7319", "9b8430b"})

            by_short = {i["short"]: i for i in merged}
            self.assertTrue(by_short["1fd7319"]["done"])
            self.assertTrue(by_short["9b8430b"]["done"])
            self.assertTrue(by_short["86e6dca"]["done"])
            self.assertFalse(by_short["e591105"]["done"])

    def test_cli_end_to_end_migration_pruning_and_trailer_closure(self):
        config = load_repo_config()
        legacy_state = {
            "version": 1,
            "generated": "2026-12-26T00:00:00Z",
            "upstream": {"url": config["upstream"]["url"], "branch": "main"},
            "last_sha": "ba1f75365fd6c35861685331498e09207c0ec366",
            "items": [
                {
                    "sha": "e10133f000000000000000000000000000000000",
                    "short": "e10133f",
                    "date": "2026-09-13",
                    "author": "dev",
                    "subject": "preserved completed item",
                    "area": "viewer",
                    "also": [],
                    "files": ["src/linkpoint/offline.ts"],
                    "url": "https://example.com/e10133f",
                    "done": True,
                },
                {
                    "sha": "1fd73194e68632cf588c8fe4b8cfff34d7426a64",
                    "short": "1fd7319",
                    "date": "2026-12-26",
                    "author": "bot",
                    "subject": "feat(a11y): FocusRing",
                    "area": "screens",
                    "also": [],
                    "files": [
                        "packages/design-system/src/components/FocusRing.tsx",
                        "src/screens/Chat.jsx",
                    ],
                    "url": "https://example.com/1fd7319",
                    "done": False,
                },
                {
                    "sha": "a3c9aaf7786fe330ac735a0e5ed5baf1d4dfa1e5",
                    "short": "a3c9aaf",
                    "date": "2026-11-03",
                    "author": "bot",
                    "subject": "feat(design-system): CrystalProgressBar",
                    "area": "components",
                    "also": [],
                    "files": [
                        "packages/design-system/src/react/CrystalProgressBar.tsx",
                        "src/components/CrystalProgressBar.jsx",
                    ],
                    "url": "https://example.com/a3c9aaf",
                    "done": False,
                },
                {
                    "sha": "deadbee000000000000000000000000000000000",
                    "short": "deadbee",
                    "date": "2026-12-20",
                    "author": "dev",
                    "subject": "chore(ci): non-design workflow tweak",
                    "area": "platform",
                    "also": [],
                    "files": [".github/workflows/android.yml"],
                    "url": "https://example.com/deadbee",
                    "done": False,
                },
            ],
        }
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            subprocess.run(["git", "init"], cwd=tmp_path, check=True, capture_output=True)
            subprocess.run(["git", "config", "user.name", "Tester"], cwd=tmp_path, check=True)
            subprocess.run(["git", "config", "user.email", "t@example.com"], cwd=tmp_path, check=True)
            (tmp_path / "note.txt").write_text("ported\n", encoding="utf-8")
            subprocess.run(["git", "add", "note.txt"], cwd=tmp_path, check=True)
            subprocess.run(
                ["git", "commit", "-m", "feat: port FocusRing\n\nUpstream-SHA: 1fd7319\n"],
                cwd=tmp_path,
                check=True,
                capture_output=True,
            )

            todo_path = tmp_path / "todo.md"
            state_path = tmp_path / "sync-state.json"
            todo_path.write_text(
                "- [ ] **`1fd7319`** feat(a11y): FocusRing\n"
                "- [ ] **`a3c9aaf`** feat(design-system): CrystalProgressBar\n"
                "- [ ] **`deadbee`** chore(ci): non-design workflow tweak\n"
                "- [x] **`e10133f`** preserved completed item\n"
                f"{st.STATE_OPEN}\n{json.dumps(legacy_state)}\n{st.STATE_CLOSE}\n",
                encoding="utf-8",
            )

            rc = st.main([
                "--config", str(CONFIG_PATH),
                "--output", str(todo_path),
                "--state", str(state_path),
                "--repo-dir", str(tmp_path),
                "--no-fetch",
                "--prune-out-of-scope",
                "--quiet",
            ])
            self.assertEqual(rc, 0)
            self.assertTrue(state_path.exists())

            rendered = todo_path.read_text(encoding="utf-8")
            self.assertNotIn(st.STATE_OPEN, rendered)
            self.assertIn("### Design system", rendered)

            saved = json.loads(state_path.read_text(encoding="utf-8"))
            self.assertEqual(len(saved["pruned"]), 1)
            self.assertEqual(saved["pruned"][0]["short"], "deadbee")
            self.assertEqual(saved["pruned"][0]["reason"], "pruned")

            by_short = {i["short"]: i for i in saved["items"]}
            self.assertTrue(by_short["e10133f"]["done"])
            self.assertTrue(by_short["1fd7319"]["done"])
            self.assertFalse(by_short["a3c9aaf"]["done"])
            self.assertEqual(by_short["a3c9aaf"]["area"], "design_system")


if __name__ == "__main__":
    unittest.main()
