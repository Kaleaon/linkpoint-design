#!/usr/bin/env python3
"""Unit tests for tools/sync_todos.py and the todo sync workflows."""

import json
import pathlib
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

TOOLS_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import sync_todos  # noqa: E402
import sync_todos as st  # noqa: E402


CONFIG_PATH = TOOLS_DIR / "sync-config.json"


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


def _git(cwd, *args):
    subprocess.run(
        ["git", *args],
        cwd=str(cwd),
        check=True,
        capture_output=True,
        text=True,
    )


class SyncTodosMultiRepoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw_config = json.loads(
            (TOOLS_DIR / "sync-config.json").read_text(encoding="utf-8")
        )

    def test_default_target_preserves_react_linkpoint(self):
        cfg = sync_todos.resolve_target_config(self.raw_config)
        self.assertEqual(cfg["upstream"]["name"], "Kaleaon/React-Linkpoint")
        self.assertEqual(cfg["output"], "docs/react-linkpoint-todo.md")

    def test_mobile_targets_exist_with_include_paths(self):
        for target, expected_name, expected_state in [
            ("linkpoint-android", "Kaleaon/Linkpoint-Android", "tools/sync-state-android.json"),
            ("linkpoint-apple", "Kaleaon/Linkpoint-Apple", "tools/sync-state-apple.json"),
        ]:
            cfg = sync_todos.resolve_target_config(self.raw_config, target=target)
            self.assertEqual(cfg["upstream"]["name"], expected_name)
            self.assertEqual(cfg["state_file"], expected_state)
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
            "touches no design paths",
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


class TestValidateRef(unittest.TestCase):
    def test_accepts_valid_refs(self):
        for valid in (
            "main",
            "16be9ad",
            "251aa24cf26caf2862dc5df0cd4391850385a988",
            "v1.2.3",
            "release/2026-01",
            "refs/tags/v1.0.0",
            "feature_1.2-rc1",
        ):
            self.assertEqual(sync_todos.validate_ref(valid, "since"), valid)

    def test_rejects_malformed_and_flag_like_refs(self):
        for invalid in (
            "",
            "-badref",
            "--exec=id",
            "-n10",
            "main..HEAD",
            "a..b",
            "..",
            "main HEAD",
            "main\tHEAD",
            "main\nHEAD",
            "foo;id",
            "$(id)",
            "refs//heads/main",
            "refs/heads/",
            "v1.0.",
            "main.lock",
            ".hidden",
            "/leading-slash",
        ):
            with self.subTest(ref=invalid):
                with self.assertRaises(sync_todos.SyncError):
                    sync_todos.validate_ref(invalid, "since")


class TestGitPlumbingHardening(unittest.TestCase):
    def test_rev_exists_rejects_invalid_ref_before_running_git(self):
        with mock.patch.object(sync_todos.subprocess, "run") as mock_run:
            for bad in ("-badref", "--exec=id", "main..HEAD", "main HEAD"):
                with self.subTest(rev=bad):
                    with self.assertRaises(sync_todos.SyncError):
                        sync_todos.rev_exists(pathlib.Path("."), bad)
            mock_run.assert_not_called()

    def test_read_commits_rejects_invalid_since_before_running_git(self):
        with mock.patch.object(sync_todos.subprocess, "run") as mock_run:
            for bad in ("-badref", "--exec=id", "main..HEAD"):
                with self.subTest(since=bad):
                    with self.assertRaises(sync_todos.SyncError):
                        sync_todos.read_commits(
                            pathlib.Path("."), "main", bad, 10, False
                        )
            mock_run.assert_not_called()

    def test_read_commits_rejects_invalid_branch_before_running_git(self):
        with mock.patch.object(sync_todos.subprocess, "run") as mock_run:
            with self.assertRaises(sync_todos.SyncError):
                sync_todos.read_commits(
                    pathlib.Path("."), "--exec=id", None, 10, False
                )
            mock_run.assert_not_called()

    def test_cli_main_rejects_flag_like_since_before_git_or_network(self):
        with (
            mock.patch.object(sync_todos, "ensure_mirror") as mock_mirror,
            mock.patch.object(sync_todos.subprocess, "run") as mock_run,
        ):
            for argv in (
                ["--since", "-badref"],
                ["--since=-badref"],
                ["--since", "--exec=id"],
                ["--since", "main..HEAD"],
            ):
                with self.subTest(argv=argv):
                    with self.assertRaises(sync_todos.SyncError):
                        sync_todos.main(argv)
            mock_mirror.assert_not_called()
            mock_run.assert_not_called()

    def test_read_commits_uses_end_of_options_separator_on_real_repo(self):
        with tempfile.TemporaryDirectory() as tmp:
            repo = pathlib.Path(tmp) / "upstream"
            repo.mkdir()
            _git(repo, "init", "-b", "main")
            _git(repo, "config", "user.name", "Test User")
            _git(repo, "config", "user.email", "test@example.com")

            (repo / "a.txt").write_text("one\n", encoding="utf-8")
            _git(repo, "add", "a.txt")
            _git(repo, "commit", "-m", "first commit")
            first_sha = subprocess.run(
                ["git", "rev-parse", "HEAD"],
                cwd=str(repo),
                check=True,
                capture_output=True,
                text=True,
            ).stdout.strip()

            (repo / "b.txt").write_text("two\n", encoding="utf-8")
            _git(repo, "add", "b.txt")
            _git(repo, "commit", "-m", "second commit")

            recorded_args = []
            real_git = sync_todos.git

            def spy_git(args, cwd=None, check=True):
                recorded_args.append(list(args))
                return real_git(args, cwd=cwd, check=check)

            with mock.patch.object(sync_todos, "git", side_effect=spy_git):
                commits_since = sync_todos.read_commits(
                    repo, "main", first_sha, 10, False
                )
                commits_all = sync_todos.read_commits(repo, "main", None, 10, False)

            self.assertEqual([c["subject"] for c in commits_since], ["second commit"])
            self.assertEqual(
                [c["subject"] for c in commits_all], ["first commit", "second commit"]
            )

            log_calls = [args for args in recorded_args if args and args[0] == "log"]
            self.assertEqual(len(log_calls), 2)
            self.assertEqual(log_calls[0][-2:], [f"{first_sha}..main", "--"])
            self.assertEqual(log_calls[1][-2:], ["main", "--"])


class TestSyncWorkflowSecurityInvariants(unittest.TestCase):
    def setUp(self):
        self.workflow_path = (
            REPO_ROOT / ".github" / "workflows" / "sync-react-linkpoint-todos.yml"
        )
        self.text = self.workflow_path.read_text(encoding="utf-8")

    def test_timeout_concurrency_and_least_privilege_permissions(self):
        self.assertIn("timeout-minutes: 15", self.text)
        self.assertIn("group: sync-react-linkpoint-todos", self.text)
        self.assertIn("cancel-in-progress: false", self.text)
        self.assertNotRegex(self.text, r"(?m)^\s*contents:\s*write\b")
        self.assertNotRegex(self.text, r"(?m)^\s*git\s+push\b")

    def test_third_party_actions_are_sha_pinned(self):
        self.assertRegex(
            self.text,
            r"uses:\s+actions/create-github-app-token@[0-9a-f]{40}\b",
        )
        self.assertRegex(
            self.text,
            r"uses:\s+peter-evans/create-pull-request@[0-9a-f]{40}\b",
        )

    def test_unquoted_since_expansion_removed(self):
        self.assertNotIn("${SINCE:+--since", self.text)
        self.assertIn('python3 tools/sync_todos.py "${args[@]}"', self.text)

    def test_github_app_token_scoped_permissions(self):
        self.assertIn("permission-contents: write", self.text)
        self.assertIn("permission-pull-requests: write", self.text)
        self.assertIn("branch: chore/sync-react-linkpoint-todos", self.text)


class TestEmptyFirstRunGating(unittest.TestCase):
    def test_first_run_with_zero_matching_commits_writes_no_files_and_emits_changed_false(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            upstream = tmp_path / "upstream"
            upstream.mkdir()
            _git(upstream, "init", "-b", "main")
            _git(upstream, "config", "user.name", "Engineer")
            _git(upstream, "config", "user.email", "eng@example.com")
            (upstream / "world").mkdir()
            (upstream / "world" / "ShadowRenderer.kt").write_text("class ShadowRenderer\n", encoding="utf-8")
            _git(upstream, "add", "world/ShadowRenderer.kt")
            _git(upstream, "commit", "-m", "fix(render): tweak shadow map cascade")

            local_repo = tmp_path / "local"
            local_repo.mkdir()
            _git(local_repo, "init", "-b", "main")

            output_path = tmp_path / "upstream-android-design-todo.md"
            state_path = tmp_path / "sync-state-android.json"
            github_output = tmp_path / "github_output.txt"

            with (
                mock.patch.object(sync_todos, "REPO_ROOT", tmp_path),
                mock.patch.dict("os.environ", {"GITHUB_OUTPUT": str(github_output)}),
            ):
                rc = sync_todos.main([
                    "--config", str(CONFIG_PATH),
                    "--target", "linkpoint-android",
                    "--repo", str(upstream),
                    "--output", str(output_path),
                    "--state", str(state_path),
                    "--repo-dir", str(local_repo),
                    "--quiet",
                ])

            self.assertEqual(rc, 0)
            self.assertFalse(output_path.exists())
            self.assertFalse(state_path.exists())
            outputs = dict(
                line.split("=", 1)
                for line in github_output.read_text(encoding="utf-8").splitlines()
                if "=" in line
            )
            self.assertEqual(outputs.get("changed"), "false")
            self.assertEqual(outputs.get("new_items"), "0")
            self.assertEqual(outputs.get("open_items"), "0")

    def test_first_run_with_matching_commit_writes_files_and_emits_changed_true(self):
        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            upstream = tmp_path / "upstream"
            upstream.mkdir()
            _git(upstream, "init", "-b", "main")
            _git(upstream, "config", "user.name", "Engineer")
            _git(upstream, "config", "user.email", "eng@example.com")
            theme_dir = upstream / "viewer-theme" / "src" / "main" / "kotlin" / "app" / "linkpoint" / "viewer" / "theme"
            theme_dir.mkdir(parents=True)
            (theme_dir / "LookResolver.kt").write_text("class LookResolver\n", encoding="utf-8")
            _git(upstream, "add", "viewer-theme/src/main/kotlin/app/linkpoint/viewer/theme/LookResolver.kt")
            _git(upstream, "commit", "-m", "feat(theme): refine LCARS elbow spacing")

            local_repo = tmp_path / "local"
            local_repo.mkdir()
            _git(local_repo, "init", "-b", "main")

            output_path = tmp_path / "upstream-android-design-todo.md"
            state_path = tmp_path / "sync-state-android.json"
            github_output = tmp_path / "github_output.txt"

            with (
                mock.patch.object(sync_todos, "REPO_ROOT", tmp_path),
                mock.patch.dict("os.environ", {"GITHUB_OUTPUT": str(github_output)}),
            ):
                rc = sync_todos.main([
                    "--config", str(CONFIG_PATH),
                    "--target", "linkpoint-android",
                    "--repo", str(upstream),
                    "--output", str(output_path),
                    "--state", str(state_path),
                    "--repo-dir", str(local_repo),
                    "--quiet",
                ])

            self.assertEqual(rc, 0)
            self.assertTrue(output_path.exists())
            self.assertTrue(state_path.exists())
            outputs = dict(
                line.split("=", 1)
                for line in github_output.read_text(encoding="utf-8").splitlines()
                if "=" in line
            )
            self.assertEqual(outputs.get("changed"), "true")
            self.assertEqual(outputs.get("new_items"), "1")
            self.assertEqual(outputs.get("open_items"), "1")


class TestUpstreamProposalSyncWorkflowSecurityInvariants(unittest.TestCase):
    def setUp(self):
        self.workflow_path = (
            REPO_ROOT / ".github" / "workflows" / "sync-upstream-design-proposals.yml"
        )
        self.text = self.workflow_path.read_text(encoding="utf-8")

    def test_timeout_concurrency_and_least_privilege_permissions(self):
        self.assertIn("timeout-minutes: 15", self.text)
        self.assertIn("cancel-in-progress: false", self.text)
        self.assertIn("persist-credentials: false", self.text)
        self.assertNotRegex(self.text, r"(?m)^\s*contents:\s*write\b")
        self.assertNotRegex(self.text, r"(?m)^\s*pull-requests:\s*write\b")

    def test_github_app_token_action_is_sha_pinned_and_scoped(self):
        self.assertRegex(
            self.text,
            r"uses:\s+actions/create-github-app-token@[0-9a-f]{40}\b",
        )
        self.assertIn("TODO_SYNC_APP_CLIENT_ID", self.text)
        self.assertIn("TODO_SYNC_APP_PRIVATE_KEY", self.text)
        self.assertIn("permission-contents: write", self.text)
        self.assertIn("permission-pull-requests: write", self.text)
        self.assertNotIn("GH_TOKEN: ${{ github.token }}", self.text)
        self.assertIn("GH_TOKEN: ${{ steps.app-token.outputs.token }}", self.text)

    def test_publish_step_authenticates_git_and_preserves_branch_and_trailers(self):
        self.assertIn("gh auth setup-git", self.text)
        self.assertIn('BRANCH="sync/upstream-${TARGET}"', self.text)
        self.assertIn("Design-Sync-Origin: linkpoint-design", self.text)
        self.assertIn("Design-Sync-Direction: upstream", self.text)
        self.assertIn("Skip-Design-Upstream-Sync: true", self.text)


if __name__ == "__main__":
    unittest.main()
