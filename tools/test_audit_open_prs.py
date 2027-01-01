#!/usr/bin/env python3
"""Unit tests for tools/audit_open_prs.py and .github/workflows/pr-audit.yml."""

from __future__ import annotations

import pathlib
import re
import sys
import unittest
from typing import Any

TOOLS_DIR = pathlib.Path(__file__).resolve().parent
REPO_ROOT = TOOLS_DIR.parent
if str(TOOLS_DIR) not in sys.path:
    sys.path.insert(0, str(TOOLS_DIR))

import audit_open_prs as audit  # noqa: E402


def make_pr(
    number: int,
    *,
    title: str = "feat: sample change",
    base_ref_name: str = "main",
    head_ref_name: str | None = None,
    is_draft: bool = False,
    is_cross_repository: bool = False,
    mergeable: str = "MERGEABLE",
    merge_state_status: str = "CLEAN",
    review_decision: str = "",
    additions: int = 10,
    deletions: int = 2,
    changed_files: tuple[str, ...] = ("docs/screen-catalog.json",),
    changed_files_count: int | None = None,
    files_complete: bool = True,
    labels: tuple[str, ...] = (),
    latest_reviews: tuple[audit.PullRequestReview, ...] = (),
    reviews_complete: bool = True,
    comments: tuple[audit.PullRequestComment, ...] = (),
    comments_complete: bool = True,
    review_thread_authors: tuple[audit.ActorInfo, ...] = (),
    review_threads_complete: bool = True,
) -> audit.PullRequestSnapshot:
    count = len(changed_files) if changed_files_count is None else changed_files_count
    return audit.PullRequestSnapshot(
        node_id=f"PR_node_{number}",
        number=number,
        title=title,
        url=f"https://github.com/Kaleaon/linkpoint-design/pull/{number}",
        base_ref_name=base_ref_name,
        head_ref_name=head_ref_name or f"feat/pr-{number}",
        is_draft=is_draft,
        is_cross_repository=is_cross_repository,
        mergeable=mergeable,
        merge_state_status=merge_state_status,
        review_decision=review_decision,
        additions=additions,
        deletions=deletions,
        changed_files_count=count,
        labels=labels,
        changed_files=changed_files,
        files_complete=files_complete,
        latest_reviews=latest_reviews,
        reviews_complete=reviews_complete,
        comments=comments,
        comments_complete=comments_complete,
        review_thread_authors=review_thread_authors,
        review_threads_complete=review_threads_complete,
    )


class FakeGitHubClient:
    def __init__(self) -> None:
        self.added_labels: list[tuple[int, list[str]]] = []
        self.removed_labels: list[tuple[int, str]] = []
        self.created_comments: list[tuple[int, str]] = []
        self.updated_comments: list[tuple[int, str]] = []
        self.closed_prs: list[int] = []

    def add_labels(self, pr_number: int, labels: list[str]) -> None:
        self.added_labels.append((pr_number, list(labels)))

    def remove_label(self, pr_number: int, label: str) -> None:
        self.removed_labels.append((pr_number, label))

    def create_comment(self, pr_number: int, body: str) -> None:
        self.created_comments.append((pr_number, body))

    def update_comment(self, comment_id: int, body: str) -> None:
        self.updated_comments.append((comment_id, body))

    def close_pull_request(self, pr_number: int) -> None:
        self.closed_prs.append(pr_number)


class TestBotDetection(unittest.TestCase):
    def test_graphql_bot_typename_detected_without_suffix(self) -> None:
        for login in ("coderabbitai", "revyl", "google-labs-stitch", "custom-ci-app"):
            actor = audit.ActorInfo(login=login, typename="Bot")
            self.assertTrue(audit.is_bot_author(actor), f"expected Bot {login} to be detected")

    def test_human_user_not_treated_as_bot(self) -> None:
        human = audit.ActorInfo(login="Kaleaon", typename="User")
        self.assertFalse(audit.is_bot_author(human))

    def test_missing_actor_fails_closed_as_human(self) -> None:
        self.assertFalse(audit.is_bot_author(None))
        self.assertFalse(audit.is_bot_author(audit.ActorInfo(login="", typename="")))

    def test_has_human_review_or_comment_ignores_bot_comments(self) -> None:
        pr = make_pr(
            91,
            additions=0,
            deletions=0,
            changed_files=(),
            comments=(
                audit.PullRequestComment(
                    database_id=1,
                    body="CodeRabbit summary",
                    author=audit.ActorInfo(login="coderabbitai", typename="Bot"),
                ),
                audit.PullRequestComment(
                    database_id=2,
                    body="Revyl checks",
                    author=audit.ActorInfo(login="revyl", typename="Bot"),
                ),
                audit.PullRequestComment(
                    database_id=3,
                    body="Stitch status",
                    author=audit.ActorInfo(login="google-labs-stitch", typename="Bot"),
                ),
            ),
            latest_reviews=(
                audit.PullRequestReview(
                    state="COMMENTED",
                    author=audit.ActorInfo(login="coderabbitai", typename="Bot"),
                ),
            ),
            review_thread_authors=(
                audit.ActorInfo(login="coderabbitai", typename="Bot"),
            ),
        )
        self.assertFalse(audit.has_human_review_or_comment(pr))

    def test_has_human_review_or_comment_blocks_on_human_comment_or_thread(self) -> None:
        pr_comment = make_pr(
            92,
            additions=0,
            deletions=0,
            changed_files=(),
            comments=(
                audit.PullRequestComment(
                    database_id=10,
                    body="Please keep this open while I push a follow-up.",
                    author=audit.ActorInfo(login="Kaleaon", typename="User"),
                ),
            ),
        )
        self.assertTrue(audit.has_human_review_or_comment(pr_comment))

        pr_thread = make_pr(
            93,
            additions=0,
            deletions=0,
            changed_files=(),
            review_thread_authors=(audit.ActorInfo(login="Kaleaon", typename="User"),),
        )
        self.assertTrue(audit.has_human_review_or_comment(pr_thread))

    def test_truncated_engagement_data_fails_closed(self) -> None:
        pr = make_pr(
            94,
            additions=0,
            deletions=0,
            changed_files=(),
            comments_complete=False,
        )
        self.assertTrue(audit.has_human_review_or_comment(pr))


class TestZeroDiffClosure(unittest.TestCase):
    def test_zero_diff_pr_with_only_bot_comments_is_auto_closed(self) -> None:
        pr = make_pr(
            91,
            title="chore: superseded update",
            additions=0,
            deletions=0,
            changed_files=(),
            comments=(
                audit.PullRequestComment(
                    database_id=1,
                    body="Automated summary",
                    author=audit.ActorInfo(login="coderabbitai", typename="Bot"),
                ),
                audit.PullRequestComment(
                    database_id=2,
                    body="Automated preview",
                    author=audit.ActorInfo(login="revyl", typename="Bot"),
                ),
            ),
        )
        client = FakeGitHubClient()
        actions = audit.audit_pull_requests([pr], client, dry_run=False)
        self.assertEqual(len(actions), 1)
        self.assertEqual(actions[0].action, "close-zero-diff")
        self.assertTrue(actions[0].applied)
        self.assertEqual(client.closed_prs, [91])
        self.assertEqual(len(client.created_comments), 1)
        self.assertIn(audit.AUTO_CLOSE_COMMENT_MARKER, client.created_comments[0][1])

    def test_draft_opt_out_reopened_fork_and_truncated_zero_diff_not_closed(self) -> None:
        prs = [
            make_pr(10, is_draft=True, additions=0, deletions=0, changed_files=()),
            make_pr(11, labels=("keep-open",), additions=0, deletions=0, changed_files=()),
            make_pr(12, is_cross_repository=True, additions=0, deletions=0, changed_files=()),
            make_pr(13, files_complete=False, additions=0, deletions=0, changed_files=()),
            make_pr(
                14,
                additions=0,
                deletions=0,
                changed_files=(),
                comments=(
                    audit.PullRequestComment(
                        database_id=99,
                        body=f"{audit.AUTO_CLOSE_COMMENT_MARKER}\nAuto-closed earlier",
                        author=audit.ActorInfo(login="github-actions", typename="Bot"),
                    ),
                ),
            ),
        ]
        client = FakeGitHubClient()
        actions = audit.audit_pull_requests(prs, client, dry_run=False)
        self.assertEqual(client.closed_prs, [])
        self.assertTrue(all(a.action != "close-zero-diff" for a in actions))


class TestSyncBranchExclusions(unittest.TestCase):
    def test_default_sync_branches_are_excluded(self) -> None:
        excluded_branches = [
            "chore/sync-android-contracts",
            "sync-android-contracts",
            "chore/sync-react-linkpoint-todos",
            "sync-react-linkpoint-todos",
            "chore/sync-upstream-design-proposals",
            "sync-upstream-design-proposals",
            "sync/upstream-linkpoint-android",
            "sync/upstream-linkpoint-apple",
        ]
        for branch in excluded_branches:
            self.assertTrue(
                audit.is_excluded_sync_branch(branch),
                f"expected sync branch {branch} to be excluded",
            )

    def test_regular_and_companion_branches_are_not_excluded(self) -> None:
        regular_branches = [
            "stitch/win95-titlebar-gradients-tooltip-bevel-contrast-jm0-145523ff-d60f-4c38-a72f-b29148eb1e86",
            "feat/update-screen-catalog",
            "fix/theme-contrast",
        ]
        for branch in regular_branches:
            self.assertFalse(
                audit.is_excluded_sync_branch(branch),
                f"expected regular branch {branch} not to be excluded",
            )

    def test_sync_pr_not_closed_or_flagged_as_duplicate(self) -> None:
        sync_pr = make_pr(
            200,
            title="chore: sync android contracts",
            head_ref_name="chore/sync-android-contracts",
            additions=0,
            deletions=0,
            changed_files=(),
        )
        sync_overlap_a = make_pr(
            201,
            title="chore(design): upstream design proposals from Linkpoint-Android",
            head_ref_name="sync/upstream-linkpoint-android",
            changed_files=("docs/upstream-android-design-todo.md",),
        )
        regular_pr = make_pr(
            202,
            title="docs: update upstream android design todo",
            head_ref_name="feat/manual-todo-edit",
            changed_files=("docs/upstream-android-design-todo.md",),
        )
        client = FakeGitHubClient()
        actions = audit.audit_pull_requests([sync_pr, sync_overlap_a, regular_pr], client)
        by_pr = {a.pr_number: a for a in actions}
        self.assertEqual(by_pr[200].action, "skip")
        self.assertEqual(by_pr[201].action, "skip")
        self.assertEqual(by_pr[202].action, "ok")
        self.assertEqual(client.closed_prs, [])
        self.assertEqual(client.added_labels, [])


class TestDuplicateDetectionAndLabelCommentMode(unittest.TestCase):
    def test_high_overlap_jaccard_flags_and_comments_without_closing(self) -> None:
        pr_canonical = make_pr(
            340,
            title="docs: update screen catalog and layout contracts",
            changed_files=(
                "docs/screen-catalog.json",
                "docs/skin-contracts.v1.json",
                "docs/skin-contracts.v2.json",
                "docs/layout-variations.json",
            ),
        )
        pr_duplicate = make_pr(
            349,
            title="feat: reconcile screen catalog and contracts",
            changed_files=(
                "docs/screen-catalog.json",
                "docs/skin-contracts.v1.json",
                "docs/skin-contracts.v2.json",
                "docs/layout-variations.json",
            ),
        )
        pr_companion = make_pr(
            364,
            title="Add subtle Win95 horizontal titlebar gradient to React FloaterWindow preview",
            head_ref_name="stitch/win95-titlebar-gradients-tooltip-bevel-contrast-jm0-145523ff-d60f-4c38-a72f-b29148eb1e86",
            changed_files=(
                "docs/react/src/components/FloaterWindow.jsx",
                "docs/react/src/__tests__/sharedTabFloaterChrome.test.jsx",
            ),
        )

        # Dry-run verifies #364 is untouched and #349 is flagged with zero mutations
        dry_client = FakeGitHubClient()
        dry_actions = audit.audit_pull_requests(
            [pr_canonical, pr_duplicate, pr_companion],
            dry_client,
            dry_run=True,
        )
        dry_by_pr = {a.pr_number: a for a in dry_actions}
        self.assertEqual(dry_by_pr[340].action, "ok")
        self.assertEqual(dry_by_pr[349].action, "label-and-comment-duplicate")
        self.assertEqual(dry_by_pr[349].canonical_pr_number, 340)
        self.assertIn("docs/screen-catalog.json", dry_by_pr[349].overlapping_files)
        self.assertEqual(dry_by_pr[364].action, "ok")
        self.assertEqual(dry_client.added_labels, [])
        self.assertEqual(dry_client.created_comments, [])
        self.assertEqual(dry_client.closed_prs, [])

        # Live mode labels and posts one comparison comment on #349, never closes it
        live_client = FakeGitHubClient()
        live_actions = audit.audit_pull_requests(
            [pr_canonical, pr_duplicate, pr_companion],
            live_client,
            dry_run=False,
        )
        live_by_pr = {a.pr_number: a for a in live_actions}
        self.assertTrue(live_by_pr[349].applied)
        self.assertEqual(live_client.closed_prs, [])
        self.assertEqual(live_client.added_labels, [(349, [audit.LABEL_DUPLICATE_PR])])
        self.assertEqual(len(live_client.created_comments), 1)
        self.assertEqual(live_client.created_comments[0][0], 349)
        self.assertIn("Canonical PR**: #340", live_client.created_comments[0][1])
        self.assertIn("docs/screen-catalog.json", live_client.created_comments[0][1])

    def test_jaccard_below_threshold_not_flagged(self) -> None:
        # 3 shared / 4 union = 0.75 < 0.80
        pr_a = make_pr(
            400,
            title="Update theme batch A",
            changed_files=("docs/a.json", "docs/b.json", "docs/c.json"),
        )
        pr_b = make_pr(
            401,
            title="Update theme batch B",
            changed_files=("docs/a.json", "docs/b.json", "docs/c.json", "docs/d.json"),
        )
        dup_map = audit.detect_duplicate_prs([pr_a, pr_b], jaccard_threshold=0.80)
        self.assertEqual(dup_map, {})

    def test_single_file_full_overlap_flagged(self) -> None:
        pr_a = make_pr(
            410,
            title="Refresh screen catalog entries",
            changed_files=("docs/screen-catalog.json",),
        )
        pr_b = make_pr(
            411,
            title="Stale screen catalog update",
            changed_files=("docs/screen-catalog.json",),
        )
        dup_map = audit.detect_duplicate_prs([pr_a, pr_b], jaccard_threshold=0.80)
        self.assertIn(411, dup_map)
        self.assertEqual(dup_map[411].canonical_pr_number, 410)
        self.assertEqual(dup_map[411].file_overlap_ratio, 1.0)

    def test_comment_idempotency_and_label_cleanup(self) -> None:
        pr_a = make_pr(500, title="Update tokens", changed_files=("docs/tokens.json",))
        pr_b = make_pr(501, title="Update tokens copy", changed_files=("docs/tokens.json",))
        dup_info = audit.detect_duplicate_prs([pr_a, pr_b])[501]
        expected_body = audit.render_duplicate_comparison_comment(pr_b, pr_a, dup_info)

        # Already labeled and commented with identical body -> no API churn
        pr_b_already = make_pr(
            501,
            title="Update tokens copy",
            changed_files=("docs/tokens.json",),
            labels=(audit.LABEL_DUPLICATE_PR,),
            comments=(
                audit.PullRequestComment(
                    database_id=777,
                    body=expected_body,
                    author=audit.ActorInfo(login="github-actions", typename="Bot"),
                ),
            ),
        )
        client = FakeGitHubClient()
        actions = audit.audit_pull_requests([pr_a, pr_b_already], client, dry_run=False)
        by_pr = {a.pr_number: a for a in actions}
        self.assertFalse(by_pr[501].applied)
        self.assertEqual(client.added_labels, [])
        self.assertEqual(client.created_comments, [])
        self.assertEqual(client.updated_comments, [])

        # When canonical PR is gone, stale label is removed and comment updated in place
        cleanup_client = FakeGitHubClient()
        cleanup_actions = audit.audit_pull_requests([pr_b_already], cleanup_client, dry_run=False)
        self.assertEqual(cleanup_actions[0].action, "clear-duplicate-label")
        self.assertEqual(cleanup_client.removed_labels, [(501, audit.LABEL_DUPLICATE_PR)])
        self.assertEqual(len(cleanup_client.updated_comments), 1)
        self.assertEqual(cleanup_client.updated_comments[0][0], 777)

    def test_graphql_query_requests_author_typename_and_login(self) -> None:
        self.assertIn("__typename", audit.OPEN_PRS_QUERY)
        self.assertIn("__typename", audit.PR_COMMENTS_PAGE_QUERY)
        self.assertIn("__typename", audit.PR_LATEST_REVIEWS_PAGE_QUERY)
        self.assertIn("__typename", audit.PR_REVIEW_THREADS_PAGE_QUERY)


class TestPrAuditWorkflowFile(unittest.TestCase):
    def test_workflow_guardrails_and_triggers(self) -> None:
        workflow_path = REPO_ROOT / ".github" / "workflows" / "pr-audit.yml"
        self.assertTrue(workflow_path.exists(), "pr-audit.yml must exist")
        content = workflow_path.read_text(encoding="utf-8")

        for required_snippet in (
            "pull_request:",
            "schedule:",
            "workflow_dispatch:",
            "persist-credentials: false",
            "contents: read",
            "pull-requests: write",
            "timeout-minutes: 10",
            "--jaccard-threshold 0.80",
            "--exclude-branch-pattern sync-android-contracts",
            "--exclude-branch-pattern sync-react-linkpoint-todos",
            "--exclude-branch-pattern sync-upstream-design-proposals",
            "if [ ! -f tools/audit_open_prs.py ]; then",
            'python3 tools/audit_open_prs.py "${ARGS[@]}"',
        ):
            self.assertIn(required_snippet, content)

        # Ensure every external uses: line is pinned to a 40-char SHA with version comment
        uses_lines = [
            line.strip()
            for line in content.splitlines()
            if re.match(r"^\s*(?:-\s+)?uses:\s*", line)
        ]
        self.assertGreaterEqual(len(uses_lines), 2)
        for uses_line in uses_lines:
            self.assertRegex(
                uses_line,
                r"uses:\s*[^@\s]+@[0-9a-f]{40}\s+#\s+v\d+",
                f"unpinned or uncommented action: {uses_line}",
            )


class TestGraphQLParsingAndCli(unittest.TestCase):
    def test_fetch_open_pull_requests_parses_actor_typename_and_cli_dry_run(self) -> None:
        import json
        import os
        import tempfile
        from unittest import mock

        graphql_response: dict[str, Any] = {
            "repository": {
                "pullRequests": {
                    "pageInfo": {"hasNextPage": False, "endCursor": None},
                    "nodes": [
                        {
                            "id": "PR_91",
                            "number": 91,
                            "title": "chore: superseded empty PR",
                            "url": "https://github.com/Kaleaon/linkpoint-design/pull/91",
                            "isDraft": False,
                            "isCrossRepository": False,
                            "baseRefName": "main",
                            "headRefName": "feat/empty",
                            "headRefOid": "abc123",
                            "mergeable": "MERGEABLE",
                            "mergeStateStatus": "CLEAN",
                            "reviewDecision": None,
                            "additions": 0,
                            "deletions": 0,
                            "changedFiles": 0,
                            "createdAt": "2027-01-01T00:00:00Z",
                            "updatedAt": "2027-01-01T00:00:00Z",
                            "author": {"__typename": "Bot", "login": "google-labs-stitch"},
                            "labels": {"nodes": []},
                            "files": {"pageInfo": {"hasNextPage": False, "endCursor": None}, "nodes": []},
                            "latestReviews": {
                                "pageInfo": {"hasNextPage": False, "endCursor": None},
                                "nodes": [],
                            },
                            "comments": {
                                "pageInfo": {"hasNextPage": False, "endCursor": None},
                                "nodes": [
                                    {
                                        "id": "C_1",
                                        "databaseId": 101,
                                        "body": "CodeRabbit automated review",
                                        "createdAt": "2027-01-01T00:01:00Z",
                                        "author": {"__typename": "Bot", "login": "coderabbitai"},
                                    }
                                ],
                            },
                            "reviewThreads": {
                                "pageInfo": {"hasNextPage": False, "endCursor": None},
                                "nodes": [
                                    {
                                        "comments": {
                                            "pageInfo": {"hasNextPage": False, "endCursor": None},
                                            "nodes": [
                                                {
                                                    "author": {
                                                        "__typename": "Bot",
                                                        "login": "revyl",
                                                    }
                                                }
                                            ],
                                        }
                                    }
                                ],
                            },
                        }
                    ],
                }
            }
        }

        client = audit.GitHubClient(repo="Kaleaon/linkpoint-design", token="test-token")
        with mock.patch.object(client, "graphql", return_value=graphql_response):
            prs = client.fetch_open_pull_requests(base_branch="main")

        self.assertEqual(len(prs), 1)
        self.assertEqual(prs[0].comments[0].author.typename, "Bot")
        self.assertEqual(prs[0].comments[0].author.login, "coderabbitai")
        self.assertEqual(prs[0].review_thread_authors[0].typename, "Bot")
        self.assertFalse(audit.has_human_review_or_comment(prs[0]))

        with tempfile.TemporaryDirectory() as tmpdir:
            json_out = pathlib.Path(tmpdir) / "report.json"
            with (
                mock.patch.dict(os.environ, {"GH_TOKEN": "test-token"}, clear=False),
                mock.patch.object(audit.GitHubClient, "graphql", return_value=graphql_response),
            ):
                rc = audit.main(
                    [
                        "--repo",
                        "Kaleaon/linkpoint-design",
                        "--dry-run",
                        "--json-out",
                        str(json_out),
                    ]
                )
            self.assertEqual(rc, 0)
            payload = json.loads(json_out.read_text(encoding="utf-8"))
            self.assertTrue(payload["dry_run"])
            self.assertEqual(payload["actions"][0]["pr_number"], 91)
            self.assertEqual(payload["actions"][0]["action"], "close-zero-diff")
            self.assertFalse(payload["actions"][0]["applied"])


if __name__ == "__main__":
    unittest.main()
