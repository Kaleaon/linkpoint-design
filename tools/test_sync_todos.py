#!/usr/bin/env python3
"""Unit tests for tools/sync_todos.py and the todo sync workflows."""

import json
import pathlib
import subprocess
import sys
import tempfile
import unittest
from unittest import mock

TOOLS_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import sync_todos  # noqa: E402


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


if __name__ == "__main__":
    unittest.main()
