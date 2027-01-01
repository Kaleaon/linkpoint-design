#!/usr/bin/env python3
"""Intra-repo Pull Request deduplication and zero-diff cleanup audit.

Audits open pull requests strictly within a single GitHub repository:
- Uses GraphQL `author { __typename login }` bot detection so automated bot
  comments (e.g. `coderabbitai`, `revyl`, `google-labs-stitch`, `github-actions`)
  do not block zero-diff cleanup.
- Auto-closes non-draft, same-repo zero-diff PRs with no human comments or
  reviews (failing closed on truncated data, opt-out labels, or reopened PRs).
- Detects intra-repo high-overlap duplicate PRs (default Jaccard >= 0.80,
  normalized title, explicit `Replaces`/`Supersedes #N`, or Stitch branch slug)
  and operates in label-and-comment mode (applies `duplicate-pr` and maintains
  a single idempotent comparison comment pointing to the canonical PR).
- Explicitly excludes contract/proposal sync branches and never compares PRs
  across repositories.
"""

from __future__ import annotations

import argparse
import fnmatch
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Any, Iterable, Mapping, Sequence

LABEL_DUPLICATE_PR = "duplicate-pr"
MANAGED_LABELS: dict[str, dict[str, str]] = {
    LABEL_DUPLICATE_PR: {
        "color": "cfd3d7",
        "description": "Pull request duplicates an open canonical pull request",
    },
}

AUTO_CLOSE_OPT_OUT_LABELS: frozenset[str] = frozenset(
    {
        "keep-open",
        "keep-draft",
        "do-not-close",
        "no-auto-close",
    }
)

DEDUP_COMMENT_MARKER = "<!-- linkpoint-pr-dedup-audit -->"
AUTO_CLOSE_COMMENT_MARKER = "<!-- linkpoint-pr-audit-auto-closed -->"

DEFAULT_JACCARD_THRESHOLD = 0.80
DEFAULT_MIN_OVERLAPPING_FILES = 1
DEFAULT_EXCLUDED_BRANCH_PATTERNS: tuple[str, ...] = (
    "sync-android-contracts",
    "sync-react-linkpoint-todos",
    "sync-upstream-design-proposals",
    "sync/upstream-*",
)

KNOWN_BOT_LOGINS: frozenset[str] = frozenset(
    {
        "github-actions",
        "github-actions[bot]",
        "dependabot",
        "dependabot[bot]",
        "coderabbitai",
        "coderabbitai[bot]",
        "google-labs-stitch",
        "google-labs-stitch[bot]",
        "revyl",
        "revyl[bot]",
    }
)

_STITCH_BRANCH_SLUG_RE = re.compile(
    r"^(?:refs/heads/)?stitch/([a-z0-9][a-z0-9._-]*?)-jm\d+-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)
_DUPLICATE_TITLE_PREFIX_RE = re.compile(
    r"^(?:[\[(]\s*(?:wip|draft)\s*[\])]\s*|(?:wip|draft)\s*[:\-–—]\s*|wip\s+)",
    re.IGNORECASE,
)
_REPLACES_PR_SUFFIX_RE = re.compile(
    r"(?:\s*[\[(]\s*(?:replaces|supersedes)\s+#(\d+)\s*[\])]|\s*(?:[:\-–—]\s*|\s+)(?:replaces|supersedes)\s+#(\d+)|^(?:replaces|supersedes)\s+#(\d+))\s*$",
    re.IGNORECASE,
)


OPEN_PRS_QUERY = """
query($owner: String!, $name: String!, $cursor: String) {
  repository(owner: $owner, name: $name) {
    pullRequests(states: [OPEN], first: 50, after: $cursor, orderBy: {field: CREATED_AT, direction: ASC}) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        number
        title
        url
        isDraft
        isCrossRepository
        baseRefName
        headRefName
        headRefOid
        mergeable
        mergeStateStatus
        reviewDecision
        additions
        deletions
        changedFiles
        createdAt
        updatedAt
        author {
          __typename
          login
        }
        labels(first: 100) {
          nodes {
            name
          }
        }
        files(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            path
          }
        }
        latestReviews(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            state
            author {
              __typename
              login
            }
          }
        }
        comments(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            id
            databaseId
            body
            createdAt
            author {
              __typename
              login
            }
          }
        }
        reviewThreads(first: 100) {
          pageInfo {
            hasNextPage
            endCursor
          }
          nodes {
            comments(first: 50) {
              pageInfo {
                hasNextPage
                endCursor
              }
              nodes {
                author {
                  __typename
                  login
                }
              }
            }
          }
        }
      }
    }
  }
}
"""

PR_FILES_PAGE_QUERY = """
query($id: ID!, $cursor: String!) {
  node(id: $id) {
    ... on PullRequest {
      files(first: 100, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          path
        }
      }
    }
  }
}
"""

PR_COMMENTS_PAGE_QUERY = """
query($id: ID!, $cursor: String!) {
  node(id: $id) {
    ... on PullRequest {
      comments(first: 100, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          id
          databaseId
          body
          createdAt
          author {
            __typename
            login
          }
        }
      }
    }
  }
}
"""

PR_LATEST_REVIEWS_PAGE_QUERY = """
query($id: ID!, $cursor: String!) {
  node(id: $id) {
    ... on PullRequest {
      latestReviews(first: 100, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          state
          author {
            __typename
            login
          }
        }
      }
    }
  }
}
"""

PR_REVIEW_THREADS_PAGE_QUERY = """
query($id: ID!, $cursor: String!) {
  node(id: $id) {
    ... on PullRequest {
      reviewThreads(first: 100, after: $cursor) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          comments(first: 50) {
            pageInfo {
              hasNextPage
              endCursor
            }
            nodes {
              author {
                __typename
                login
              }
            }
          }
        }
      }
    }
  }
}
"""


@dataclass(frozen=True)
class ActorInfo:
    login: str = ""
    typename: str = ""


@dataclass(frozen=True)
class PullRequestComment:
    database_id: int | None
    body: str
    author: ActorInfo = field(default_factory=ActorInfo)
    created_at: str = ""


@dataclass(frozen=True)
class PullRequestReview:
    state: str
    author: ActorInfo = field(default_factory=ActorInfo)


@dataclass(frozen=True)
class PullRequestSnapshot:
    node_id: str
    number: int
    title: str
    url: str
    base_ref_name: str
    head_ref_name: str
    head_ref_oid: str = ""
    is_draft: bool = False
    is_cross_repository: bool = False
    mergeable: str = "UNKNOWN"
    merge_state_status: str = "UNKNOWN"
    review_decision: str = ""
    additions: int = 0
    deletions: int = 0
    changed_files_count: int = 0
    author: ActorInfo = field(default_factory=ActorInfo)
    labels: tuple[str, ...] = ()
    changed_files: tuple[str, ...] = ()
    files_complete: bool = True
    latest_reviews: tuple[PullRequestReview, ...] = ()
    reviews_complete: bool = True
    comments: tuple[PullRequestComment, ...] = ()
    comments_complete: bool = True
    review_thread_authors: tuple[ActorInfo, ...] = ()
    review_threads_complete: bool = True
    created_at: str = ""
    updated_at: str = ""


@dataclass(frozen=True)
class DuplicatePrInfo:
    canonical_pr_number: int
    sibling_pr_numbers: tuple[int, ...] = ()
    matched_by_title: bool = False
    file_overlap_ratio: float | None = None
    overlapping_files: tuple[str, ...] = ()
    matched_by_replaces: bool = False
    replaces_target_number: int | None = None
    matched_by_branch_slug: bool = False
    branch_slug: str = ""


@dataclass(frozen=True)
class AuditAction:
    pr_number: int
    action: str
    reason: str
    canonical_pr_number: int | None = None
    jaccard_ratio: float | None = None
    overlapping_files: tuple[str, ...] = ()
    applied: bool = False


def normalize_repo_path(path: str) -> str:
    cleaned = str(path or "").strip().replace("\\", "/")
    while cleaned.startswith("./"):
        cleaned = cleaned[2:]
    return cleaned.lstrip("/")


def is_bot_author(
    actor: ActorInfo | None,
    *,
    extra_bot_logins: Iterable[str] | None = None,
) -> bool:
    """Return True when GraphQL author is a Bot or known automated bot login.

    Fails closed (returns False, i.e. treated as human) when author info is
    missing or unknown so zero-diff cleanup never hides human participation.
    """
    if actor is None:
        return False
    typename = str(actor.typename or "").strip().lower()
    if typename == "bot":
        return True
    login = str(actor.login or "").strip().lower()
    if not login:
        return False
    if login.endswith("[bot]"):
        return True
    if login in KNOWN_BOT_LOGINS:
        return True
    if extra_bot_logins:
        normalized_extra = {str(item).strip().lower() for item in extra_bot_logins if item}
        if login in normalized_extra:
            return True
    return False


def has_human_review_or_comment(
    pr: PullRequestSnapshot,
    *,
    extra_bot_logins: Iterable[str] | None = None,
) -> bool:
    """Return True when a PR has any human comment/review or truncated engagement data."""
    if not pr.reviews_complete or not pr.comments_complete or not pr.review_threads_complete:
        return True
    if pr.review_decision.upper() in {"APPROVED", "CHANGES_REQUESTED"}:
        return True
    for review in pr.latest_reviews:
        if is_bot_author(review.author, extra_bot_logins=extra_bot_logins):
            continue
        if review.state.upper() in {"APPROVED", "CHANGES_REQUESTED", "COMMENTED"}:
            return True
    for comment in pr.comments:
        if not is_bot_author(comment.author, extra_bot_logins=extra_bot_logins):
            return True
    for thread_author in pr.review_thread_authors:
        if not is_bot_author(thread_author, extra_bot_logins=extra_bot_logins):
            return True
    return False


def is_excluded_sync_branch(
    head_ref_name: str,
    excluded_patterns: Sequence[str] = DEFAULT_EXCLUDED_BRANCH_PATTERNS,
) -> bool:
    """Return True when a branch matches an allowlisted contract/proposal sync pattern."""
    branch = str(head_ref_name or "").strip()
    if branch.startswith("refs/heads/"):
        branch = branch[len("refs/heads/") :]
    branch_lower = branch.lower()
    if not branch_lower:
        return False

    for raw_pattern in excluded_patterns:
        pattern = str(raw_pattern or "").strip().lower()
        if not pattern:
            continue
        if pattern.startswith("refs/heads/"):
            pattern = pattern[len("refs/heads/") :]
        if any(ch in pattern for ch in "*?["):
            if fnmatch.fnmatchcase(branch_lower, pattern) or fnmatch.fnmatchcase(
                branch_lower, f"*/{pattern}"
            ):
                return True
        else:
            if (
                branch_lower == pattern
                or branch_lower.endswith(f"/{pattern}")
                or branch_lower.startswith(f"{pattern}/")
            ):
                return True
    return False


def has_auto_close_opt_out_label(pr: PullRequestSnapshot) -> bool:
    return any(label.strip().lower() in AUTO_CLOSE_OPT_OUT_LABELS for label in pr.labels)


def was_reopened_after_bot_closure(
    pr: PullRequestSnapshot,
    *,
    extra_bot_logins: Iterable[str] | None = None,
) -> bool:
    """Fail closed if a bot previously auto-closed this PR and a maintainer reopened it."""
    for comment in pr.comments:
        if AUTO_CLOSE_COMMENT_MARKER in (comment.body or "") and is_bot_author(
            comment.author, extra_bot_logins=extra_bot_logins
        ):
            return True
    return False


def is_zero_diff_pr(pr: PullRequestSnapshot) -> bool:
    return (
        pr.files_complete
        and len(pr.changed_files) == 0
        and pr.changed_files_count == 0
        and pr.additions == 0
        and pr.deletions == 0
    )


def evaluate_zero_diff_closure(
    pr: PullRequestSnapshot,
    *,
    excluded_patterns: Sequence[str] = DEFAULT_EXCLUDED_BRANCH_PATTERNS,
    extra_bot_logins: Iterable[str] | None = None,
) -> str | None:
    """Return a closure reason when a non-draft PR is safely eligible for zero-diff auto-close."""
    if pr.is_draft or pr.is_cross_repository:
        return None
    if is_excluded_sync_branch(pr.head_ref_name, excluded_patterns):
        return None
    if has_auto_close_opt_out_label(pr):
        return None
    if was_reopened_after_bot_closure(pr, extra_bot_logins=extra_bot_logins):
        return None
    if not is_zero_diff_pr(pr):
        return None
    if has_human_review_or_comment(pr, extra_bot_logins=extra_bot_logins):
        return None
    return (
        f"Zero-diff pull request (`0` changed files, `+0/-0` against `{pr.base_ref_name}`) "
        "with no human reviews or comments"
    )


def extract_replaces_pr_number(title: str) -> int | None:
    match = _REPLACES_PR_SUFFIX_RE.search(str(title or "").strip())
    if not match:
        return None
    for group in match.groups():
        if group:
            try:
                num = int(group)
            except ValueError:
                return None
            return num if num > 0 else None
    return None


def normalize_pr_title(title: str) -> str:
    text = str(title or "").strip()
    while True:
        stripped = _DUPLICATE_TITLE_PREFIX_RE.sub("", text, count=1).strip()
        if stripped == text:
            break
        text = stripped
    text = _REPLACES_PR_SUFFIX_RE.sub("", text).strip()
    text = re.sub(r"\s+", " ", text).lower()
    return text


def extract_branch_slug(head_ref_name: str) -> str:
    match = _STITCH_BRANCH_SLUG_RE.match(str(head_ref_name or "").strip())
    if not match:
        return ""
    return match.group(1).lower()


def compute_file_jaccard(
    files_a: frozenset[str],
    files_b: frozenset[str],
) -> tuple[float, tuple[str, ...]]:
    if not files_a or not files_b:
        return 0.0, ()
    intersection = tuple(sorted(files_a & files_b))
    union_count = len(files_a | files_b)
    if union_count == 0:
        return 0.0, ()
    return len(intersection) / union_count, intersection


def detect_duplicate_prs(
    pull_requests: Sequence[PullRequestSnapshot],
    *,
    jaccard_threshold: float = DEFAULT_JACCARD_THRESHOLD,
    min_overlapping_files: int = DEFAULT_MIN_OVERLAPPING_FILES,
    excluded_patterns: Sequence[str] = DEFAULT_EXCLUDED_BRANCH_PATTERNS,
) -> dict[int, DuplicatePrInfo]:
    """Detect intra-repo overlapping open non-draft PRs grouped by base branch.

    Returns a mapping from non-canonical PR number -> DuplicatePrInfo.
    Never flags draft PRs, zero-diff PRs, or excluded sync branches.
    """
    eligible: list[PullRequestSnapshot] = []
    for pr in pull_requests:
        if pr.is_draft:
            continue
        if is_excluded_sync_branch(pr.head_ref_name, excluded_patterns):
            continue
        if is_zero_diff_pr(pr):
            continue
        eligible.append(pr)

    if len(eligible) < 2:
        return {}

    by_base: dict[str, list[PullRequestSnapshot]] = {}
    for pr in sorted(eligible, key=lambda item: item.number):
        by_base.setdefault(pr.base_ref_name, []).append(pr)

    duplicate_map: dict[int, DuplicatePrInfo] = {}

    for group_prs in by_base.values():
        if len(group_prs) < 2:
            continue

        norm_titles = {pr.number: normalize_pr_title(pr.title) for pr in group_prs}
        branch_slugs = {
            pr.number: extract_branch_slug(pr.head_ref_name) if not pr.is_cross_repository else ""
            for pr in group_prs
        }
        replaces_targets = {
            pr.number: (
                target
                if not pr.is_cross_repository
                and (target := extract_replaces_pr_number(pr.title)) is not None
                and target != pr.number
                else None
            )
            for pr in group_prs
        }
        file_sets = {
            pr.number: (
                frozenset(
                    normalized
                    for path in pr.changed_files
                    if (normalized := normalize_repo_path(path))
                )
                if pr.files_complete
                else frozenset()
            )
            for pr in group_prs
        }

        parent: dict[int, int] = {pr.number: pr.number for pr in group_prs}

        def find(n: int) -> int:
            while parent[n] != n:
                parent[n] = parent[parent[n]]
                n = parent[n]
            return n

        def union(a: int, b: int) -> None:
            ra, rb = find(a), find(b)
            if ra != rb:
                if ra < rb:
                    parent[rb] = ra
                else:
                    parent[ra] = rb

        edge_reasons: dict[
            tuple[int, int],
            tuple[bool, float | None, tuple[str, ...], bool, int | None, bool, str],
        ] = {}

        for i in range(len(group_prs)):
            pr_a = group_prs[i]
            title_a = norm_titles[pr_a.number]
            slug_a = branch_slugs[pr_a.number]
            files_a = file_sets[pr_a.number]
            target_a = replaces_targets[pr_a.number]
            for j in range(i + 1, len(group_prs)):
                pr_b = group_prs[j]
                if pr_a.is_cross_repository != pr_b.is_cross_repository:
                    continue
                title_b = norm_titles[pr_b.number]
                slug_b = branch_slugs[pr_b.number]
                files_b = file_sets[pr_b.number]
                target_b = replaces_targets[pr_b.number]

                matched_by_title = bool(title_a) and title_a == title_b
                matched_by_branch_slug = bool(slug_a) and slug_a == slug_b
                matched_slug = slug_a if matched_by_branch_slug else ""

                matched_by_replaces = False
                replaces_target: int | None = None
                if target_a is not None and target_a == pr_b.number:
                    matched_by_replaces = True
                    replaces_target = target_a
                elif target_b is not None and target_b == pr_a.number:
                    matched_by_replaces = True
                    replaces_target = target_b
                elif target_a is not None and target_a == target_b:
                    matched_by_replaces = True
                    replaces_target = target_a

                file_overlap_ratio: float | None = None
                overlapping_files: tuple[str, ...] = ()
                matched_by_files = False
                if pr_a.files_complete and pr_b.files_complete and files_a and files_b:
                    jaccard, shared = compute_file_jaccard(files_a, files_b)
                    if len(shared) >= min_overlapping_files and jaccard >= jaccard_threshold:
                        matched_by_files = True
                        file_overlap_ratio = jaccard
                        overlapping_files = shared

                if (
                    matched_by_title
                    or matched_by_files
                    or matched_by_replaces
                    or matched_by_branch_slug
                ):
                    union(pr_a.number, pr_b.number)
                    key = (min(pr_a.number, pr_b.number), max(pr_a.number, pr_b.number))
                    edge_reasons[key] = (
                        matched_by_title,
                        file_overlap_ratio,
                        overlapping_files,
                        matched_by_replaces,
                        replaces_target,
                        matched_by_branch_slug,
                        matched_slug,
                    )

        components: dict[int, list[PullRequestSnapshot]] = {}
        for pr in group_prs:
            components.setdefault(find(pr.number), []).append(pr)

        for members in components.values():
            if len(members) < 2:
                continue
            members_by_number = {m.number: m for m in members}

            def _is_conflicting(item: PullRequestSnapshot) -> bool:
                return (
                    item.mergeable.upper() == "CONFLICTING"
                    or item.merge_state_status.upper() == "DIRTY"
                )

            superseded_numbers: set[int] = set()
            for item in members:
                if _is_conflicting(item):
                    continue
                target = replaces_targets[item.number]
                if target is not None and target in members_by_number and target != item.number:
                    superseded_numbers.add(target)

            def canonical_key(item: PullRequestSnapshot) -> tuple[bool, bool, int]:
                return (_is_conflicting(item), item.number in superseded_numbers, item.number)

            canonical = min(members, key=canonical_key)
            member_numbers = tuple(sorted(m.number for m in members))

            for member in members:
                if member.number == canonical.number:
                    continue
                pair_key = (
                    min(member.number, canonical.number),
                    max(member.number, canonical.number),
                )
                reason = edge_reasons.get(pair_key)
                if reason is None:
                    for other_num in member_numbers:
                        if other_num == member.number:
                            continue
                        candidate_key = (
                            min(member.number, other_num),
                            max(member.number, other_num),
                        )
                        if candidate_key in edge_reasons:
                            reason = edge_reasons[candidate_key]
                            break
                (
                    matched_by_title,
                    file_overlap_ratio,
                    overlapping_files,
                    matched_by_replaces,
                    replaces_target,
                    matched_by_branch_slug,
                    matched_slug,
                ) = reason if reason is not None else (False, None, (), False, None, False, "")

                duplicate_map[member.number] = DuplicatePrInfo(
                    canonical_pr_number=canonical.number,
                    sibling_pr_numbers=tuple(n for n in member_numbers if n != member.number),
                    matched_by_title=matched_by_title,
                    file_overlap_ratio=file_overlap_ratio,
                    overlapping_files=overlapping_files,
                    matched_by_replaces=matched_by_replaces,
                    replaces_target_number=replaces_target,
                    matched_by_branch_slug=matched_by_branch_slug,
                    branch_slug=matched_slug,
                )

    return duplicate_map


def format_duplicate_match_reason(info: DuplicatePrInfo) -> str:
    parts: list[str] = []
    if info.file_overlap_ratio is not None and info.overlapping_files:
        pct = round(info.file_overlap_ratio * 100)
        parts.append(
            f"{pct}% Jaccard file overlap ({len(info.overlapping_files)} shared file"
            f"{'' if len(info.overlapping_files) == 1 else 's'})"
        )
    if info.matched_by_title:
        parts.append("identical normalized title")
    if info.matched_by_replaces and info.replaces_target_number is not None:
        parts.append(f"explicit replacement of #{info.replaces_target_number}")
    if info.matched_by_branch_slug and info.branch_slug:
        parts.append(f"matching branch slug `{info.branch_slug}`")
    return "; ".join(parts) if parts else "high intra-repository overlap"


def render_duplicate_comparison_comment(
    pr: PullRequestSnapshot,
    canonical_pr: PullRequestSnapshot | None,
    info: DuplicatePrInfo,
) -> str:
    canonical_ref = (
        f"#{canonical_pr.number} ({canonical_pr.title})"
        if canonical_pr is not None
        else f"#{info.canonical_pr_number}"
    )
    reason_text = format_duplicate_match_reason(info)
    lines = [
        DEDUP_COMMENT_MARKER,
        "### PR Deduplication Audit",
        "",
        f"This pull request appears to overlap with canonical PR {canonical_ref} on `{pr.base_ref_name}`.",
        "",
        f"- **Canonical PR**: #{info.canonical_pr_number}",
        f"- **Match reason**: {reason_text}",
        f"- **Mode**: label-and-comment (no automatic closure for non-empty PRs)",
    ]
    if info.overlapping_files:
        preview = info.overlapping_files[:10]
        formatted_files = ", ".join(f"`{path}`" for path in preview)
        if len(info.overlapping_files) > len(preview):
            formatted_files += f", and {len(info.overlapping_files) - len(preview)} more"
        lines.append(f"- **Overlapping files**: {formatted_files}")
    lines.extend(
        [
            "",
            "Please consolidate changes into the canonical PR or close this PR if it is superseded.",
        ]
    )
    return "\n".join(lines)


def render_duplicate_cleared_comment(pr: PullRequestSnapshot) -> str:
    return "\n".join(
        [
            DEDUP_COMMENT_MARKER,
            "### PR Deduplication Audit",
            "",
            f"This pull request no longer overlaps with an open duplicate PR on `{pr.base_ref_name}`. The `{LABEL_DUPLICATE_PR}` label has been cleared.",
        ]
    )


def render_zero_diff_close_comment(pr: PullRequestSnapshot, reason: str) -> str:
    return "\n".join(
        [
            AUTO_CLOSE_COMMENT_MARKER,
            "### PR Deduplication Audit — Auto-Closed",
            "",
            f"Closing PR #{pr.number} automatically: {reason}.",
            "",
            "If this pull request should remain open, reopen it or apply the `keep-open` label and the audit will not close it again.",
        ]
    )


def find_existing_dedup_comment(
    pr: PullRequestSnapshot,
    *,
    extra_bot_logins: Iterable[str] | None = None,
) -> PullRequestComment | None:
    for comment in reversed(pr.comments):
        if DEDUP_COMMENT_MARKER in (comment.body or "") and is_bot_author(
            comment.author, extra_bot_logins=extra_bot_logins
        ):
            return comment
    return None


class GitHubClient:
    def __init__(self, repo: str, token: str, api_base: str = "https://api.github.com") -> None:
        self.repo = repo
        self.owner, self.name = repo.split("/", 1)
        self.token = token
        self.api_base = api_base.rstrip("/")
        self._ensured_labels: set[str] = set()

    def _request_json(
        self,
        method: str,
        url: str,
        payload: Mapping[str, Any] | None = None,
    ) -> Any:
        data = json.dumps(payload).encode("utf-8") if payload is not None else None
        req = urllib.request.Request(
            url,
            data=data,
            method=method,
            headers={
                "Accept": "application/vnd.github+json",
                "Authorization": f"Bearer {self.token}",
                "Content-Type": "application/json",
                "User-Agent": "linkpoint-pr-dedup-audit",
                "X-GitHub-Api-Version": "2022-11-28",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=30) as resp:
                raw = resp.read().decode("utf-8")
                return json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            body = exc.read().decode("utf-8", errors="replace")
            raise RuntimeError(f"GitHub API {method} {url} failed ({exc.code}): {body}") from exc

    def graphql(self, query: str, variables: Mapping[str, Any]) -> dict[str, Any]:
        result = self._request_json(
            "POST",
            f"{self.api_base}/graphql",
            {"query": query, "variables": dict(variables)},
        )
        if result.get("errors"):
            raise RuntimeError(f"GitHub GraphQL error: {json.dumps(result['errors'])}")
        return result.get("data") or {}

    def _paginate_pr_connection(
        self,
        pr_id: str,
        query: str,
        connection_name: str,
        initial_connection: Mapping[str, Any] | None,
    ) -> tuple[list[dict[str, Any]], bool]:
        if not initial_connection:
            return [], True
        nodes = list(initial_connection.get("nodes") or [])
        page_info = initial_connection.get("pageInfo") or {}
        has_next = bool(page_info.get("hasNextPage"))
        cursor = page_info.get("endCursor")
        pages = 0
        while has_next and cursor and pages < 20:
            data = self.graphql(query, {"id": pr_id, "cursor": cursor})
            node = data.get("node") or {}
            conn = node.get(connection_name) or {}
            nodes.extend(conn.get("nodes") or [])
            page_info = conn.get("pageInfo") or {}
            has_next = bool(page_info.get("hasNextPage"))
            cursor = page_info.get("endCursor")
            pages += 1
        return nodes, not has_next

    @staticmethod
    def _parse_actor(raw_actor: Mapping[str, Any] | None) -> ActorInfo:
        if not isinstance(raw_actor, Mapping):
            return ActorInfo()
        return ActorInfo(
            login=str(raw_actor.get("login") or ""),
            typename=str(raw_actor.get("__typename") or ""),
        )

    def fetch_open_pull_requests(self, base_branch: str | None = None) -> list[PullRequestSnapshot]:
        snapshots: list[PullRequestSnapshot] = []
        cursor: str | None = None
        pages = 0
        while pages < 20:
            data = self.graphql(
                OPEN_PRS_QUERY,
                {"owner": self.owner, "name": self.name, "cursor": cursor},
            )
            repo_data = data.get("repository") or {}
            pr_conn = repo_data.get("pullRequests") or {}
            for raw in pr_conn.get("nodes") or []:
                if base_branch and raw.get("baseRefName") != base_branch:
                    continue
                pr_id = str(raw["id"])
                file_nodes, files_complete = self._paginate_pr_connection(
                    pr_id, PR_FILES_PAGE_QUERY, "files", raw.get("files")
                )
                review_nodes, reviews_complete = self._paginate_pr_connection(
                    pr_id, PR_LATEST_REVIEWS_PAGE_QUERY, "latestReviews", raw.get("latestReviews")
                )
                comment_nodes, comments_complete = self._paginate_pr_connection(
                    pr_id, PR_COMMENTS_PAGE_QUERY, "comments", raw.get("comments")
                )
                thread_nodes, threads_complete = self._paginate_pr_connection(
                    pr_id, PR_REVIEW_THREADS_PAGE_QUERY, "reviewThreads", raw.get("reviewThreads")
                )

                thread_authors: list[ActorInfo] = []
                for thread in thread_nodes:
                    t_comments = (thread or {}).get("comments") or {}
                    if (t_comments.get("pageInfo") or {}).get("hasNextPage"):
                        threads_complete = False
                    for t_comment in t_comments.get("nodes") or []:
                        thread_authors.append(self._parse_actor((t_comment or {}).get("author")))

                snapshots.append(
                    PullRequestSnapshot(
                        node_id=pr_id,
                        number=int(raw["number"]),
                        title=str(raw.get("title") or ""),
                        url=str(raw.get("url") or ""),
                        base_ref_name=str(raw.get("baseRefName") or ""),
                        head_ref_name=str(raw.get("headRefName") or ""),
                        head_ref_oid=str(raw.get("headRefOid") or ""),
                        is_draft=bool(raw.get("isDraft")),
                        is_cross_repository=bool(raw.get("isCrossRepository")),
                        mergeable=str(raw.get("mergeable") or "UNKNOWN"),
                        merge_state_status=str(raw.get("mergeStateStatus") or "UNKNOWN"),
                        review_decision=str(raw.get("reviewDecision") or ""),
                        additions=int(raw.get("additions") or 0),
                        deletions=int(raw.get("deletions") or 0),
                        changed_files_count=int(raw.get("changedFiles") or 0),
                        author=self._parse_actor(raw.get("author")),
                        labels=tuple(
                            str(node["name"])
                            for node in ((raw.get("labels") or {}).get("nodes") or [])
                            if node and node.get("name")
                        ),
                        changed_files=tuple(
                            normalize_repo_path(node["path"])
                            for node in file_nodes
                            if node and node.get("path")
                        ),
                        files_complete=files_complete,
                        latest_reviews=tuple(
                            PullRequestReview(
                                state=str(node.get("state") or ""),
                                author=self._parse_actor(node.get("author")),
                            )
                            for node in review_nodes
                            if node
                        ),
                        reviews_complete=reviews_complete,
                        comments=tuple(
                            PullRequestComment(
                                database_id=node.get("databaseId"),
                                body=str(node.get("body") or ""),
                                author=self._parse_actor(node.get("author")),
                                created_at=str(node.get("createdAt") or ""),
                            )
                            for node in comment_nodes
                            if node
                        ),
                        comments_complete=comments_complete,
                        review_thread_authors=tuple(thread_authors),
                        review_threads_complete=threads_complete,
                        created_at=str(raw.get("createdAt") or ""),
                        updated_at=str(raw.get("updatedAt") or ""),
                    )
                )

            page_info = pr_conn.get("pageInfo") or {}
            if not page_info.get("hasNextPage") or not page_info.get("endCursor"):
                break
            cursor = page_info["endCursor"]
            pages += 1

        return sorted(snapshots, key=lambda item: item.number)

    def ensure_label(self, label_name: str) -> None:
        if label_name in self._ensured_labels:
            return
        meta = MANAGED_LABELS.get(label_name)
        if not meta:
            return
        encoded = urllib.parse.quote(label_name, safe="")
        try:
            self._request_json("GET", f"{self.api_base}/repos/{self.repo}/labels/{encoded}")
        except RuntimeError:
            try:
                self._request_json(
                    "POST",
                    f"{self.api_base}/repos/{self.repo}/labels",
                    {
                        "name": label_name,
                        "color": meta["color"],
                        "description": meta["description"],
                    },
                )
            except RuntimeError:
                pass
        self._ensured_labels.add(label_name)

    def add_labels(self, pr_number: int, labels: Sequence[str]) -> None:
        for label in labels:
            self.ensure_label(label)
        self._request_json(
            "POST",
            f"{self.api_base}/repos/{self.repo}/issues/{pr_number}/labels",
            {"labels": list(labels)},
        )

    def remove_label(self, pr_number: int, label: str) -> None:
        encoded = urllib.parse.quote(label, safe="")
        try:
            self._request_json(
                "DELETE",
                f"{self.api_base}/repos/{self.repo}/issues/{pr_number}/labels/{encoded}",
            )
        except RuntimeError as exc:
            if "(404)" not in str(exc):
                raise

    def create_comment(self, pr_number: int, body: str) -> None:
        self._request_json(
            "POST",
            f"{self.api_base}/repos/{self.repo}/issues/{pr_number}/comments",
            {"body": body},
        )

    def update_comment(self, comment_id: int, body: str) -> None:
        self._request_json(
            "PATCH",
            f"{self.api_base}/repos/{self.repo}/issues/comments/{comment_id}",
            {"body": body},
        )

    def close_pull_request(self, pr_number: int) -> None:
        self._request_json(
            "PATCH",
            f"{self.api_base}/repos/{self.repo}/pulls/{pr_number}",
            {"state": "closed"},
        )


def audit_pull_requests(
    pull_requests: Sequence[PullRequestSnapshot],
    client: GitHubClient | None,
    *,
    dry_run: bool = False,
    target_pr_number: int | None = None,
    jaccard_threshold: float = DEFAULT_JACCARD_THRESHOLD,
    min_overlapping_files: int = DEFAULT_MIN_OVERLAPPING_FILES,
    excluded_patterns: Sequence[str] = DEFAULT_EXCLUDED_BRANCH_PATTERNS,
    extra_bot_logins: Iterable[str] | None = None,
) -> list[AuditAction]:
    """Evaluate all open PRs and apply (or dry-run) zero-diff closures and duplicate labels/comments."""
    prs_by_number = {pr.number: pr for pr in pull_requests}
    duplicate_map = detect_duplicate_prs(
        pull_requests,
        jaccard_threshold=jaccard_threshold,
        min_overlapping_files=min_overlapping_files,
        excluded_patterns=excluded_patterns,
    )

    actions: list[AuditAction] = []
    for pr in sorted(pull_requests, key=lambda item: item.number):
        if target_pr_number is not None and pr.number != target_pr_number:
            continue

        if pr.is_draft:
            actions.append(AuditAction(pr.number, "skip", "draft pull request"))
            continue

        if is_excluded_sync_branch(pr.head_ref_name, excluded_patterns):
            actions.append(
                AuditAction(
                    pr.number,
                    "skip",
                    f"excluded sync branch `{pr.head_ref_name}`",
                )
            )
            continue

        close_reason = evaluate_zero_diff_closure(
            pr,
            excluded_patterns=excluded_patterns,
            extra_bot_logins=extra_bot_logins,
        )
        if close_reason is not None:
            applied = False
            if not dry_run and client is not None:
                client.create_comment(pr.number, render_zero_diff_close_comment(pr, close_reason))
                client.close_pull_request(pr.number)
                applied = True
            actions.append(
                AuditAction(
                    pr_number=pr.number,
                    action="close-zero-diff",
                    reason=close_reason,
                    applied=applied,
                )
            )
            continue

        dup_info = duplicate_map.get(pr.number)
        if dup_info is not None:
            canonical_pr = prs_by_number.get(dup_info.canonical_pr_number)
            comment_body = render_duplicate_comparison_comment(pr, canonical_pr, dup_info)
            existing_comment = find_existing_dedup_comment(pr, extra_bot_logins=extra_bot_logins)
            needs_label = LABEL_DUPLICATE_PR not in pr.labels
            needs_comment = (
                existing_comment is None
                or existing_comment.body.strip() != comment_body.strip()
            )
            applied = False
            if not dry_run and client is not None:
                if needs_label:
                    client.add_labels(pr.number, [LABEL_DUPLICATE_PR])
                    applied = True
                if needs_comment:
                    if existing_comment is not None and existing_comment.database_id is not None:
                        client.update_comment(existing_comment.database_id, comment_body)
                    else:
                        client.create_comment(pr.number, comment_body)
                    applied = True
            actions.append(
                AuditAction(
                    pr_number=pr.number,
                    action="label-and-comment-duplicate",
                    reason=format_duplicate_match_reason(dup_info),
                    canonical_pr_number=dup_info.canonical_pr_number,
                    jaccard_ratio=dup_info.file_overlap_ratio,
                    overlapping_files=dup_info.overlapping_files,
                    applied=applied,
                )
            )
            continue

        # Clear stale duplicate label/comment if PR is no longer overlapping.
        existing_comment = find_existing_dedup_comment(pr, extra_bot_logins=extra_bot_logins)
        if LABEL_DUPLICATE_PR in pr.labels and existing_comment is not None:
            cleared_body = render_duplicate_cleared_comment(pr)
            applied = False
            if not dry_run and client is not None:
                client.remove_label(pr.number, LABEL_DUPLICATE_PR)
                if (
                    existing_comment.database_id is not None
                    and existing_comment.body.strip() != cleared_body.strip()
                ):
                    client.update_comment(existing_comment.database_id, cleared_body)
                applied = True
            actions.append(
                AuditAction(
                    pr_number=pr.number,
                    action="clear-duplicate-label",
                    reason="no longer duplicates an open PR",
                    applied=applied,
                )
            )
            continue

        actions.append(AuditAction(pr.number, "ok", "no action needed"))

    return actions


def render_step_summary(
    repo: str,
    actions: Sequence[AuditAction],
    *,
    dry_run: bool,
) -> str:
    mode = "Dry-Run" if dry_run else "Live (label-and-comment + zero-diff auto-close)"
    lines = [
        "## PR Deduplication Audit",
        "",
        f"- **Repository**: `{repo}`",
        f"- **Mode**: {mode}",
        f"- **Audited PRs**: {len(actions)}",
        "",
        "| PR | Action | Canonical | Details |",
        "| --- | --- | --- | --- |",
    ]
    for item in actions:
        canonical = f"#{item.canonical_pr_number}" if item.canonical_pr_number else "-"
        lines.append(f"| #{item.pr_number} | `{item.action}` | {canonical} | {item.reason} |")
    lines.append("")
    return "\n".join(lines)


def build_arg_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description="Audit open pull requests for intra-repo duplicates and zero-diff cleanup."
    )
    parser.add_argument("--repo", required=True, help="Target GitHub repository in owner/name form.")
    parser.add_argument("--base-branch", default="main", help="Base branch to audit (default: main).")
    parser.add_argument(
        "--jaccard-threshold",
        type=float,
        default=DEFAULT_JACCARD_THRESHOLD,
        help=f"Minimum Jaccard file overlap ratio to flag duplicates (default: {DEFAULT_JACCARD_THRESHOLD}).",
    )
    parser.add_argument(
        "--min-overlapping-files",
        type=int,
        default=DEFAULT_MIN_OVERLAPPING_FILES,
        help=f"Minimum overlapping files required alongside Jaccard threshold (default: {DEFAULT_MIN_OVERLAPPING_FILES}).",
    )
    parser.add_argument(
        "--exclude-branch-pattern",
        action="append",
        default=[],
        help="Branch name or glob pattern to exclude (repeatable; merged with defaults unless --no-default-excludes is set).",
    )
    parser.add_argument(
        "--no-default-excludes",
        action="store_true",
        help="Disable built-in sync branch exclusions.",
    )
    parser.add_argument(
        "--pr-number",
        type=int,
        default=None,
        help="Optional single PR number to act upon (still fetches all open PRs for overlap detection).",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Evaluate and log decisions without modifying PRs, labels, or comments.",
    )
    parser.add_argument(
        "--json-out",
        type=Path,
        default=None,
        help="Optional path to write JSON audit output.",
    )
    return parser


def main(argv: Sequence[str] | None = None) -> int:
    parser = build_arg_parser()
    args = parser.parse_args(argv)

    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN") or ""
    if not token:
        print("::error::GH_TOKEN or GITHUB_TOKEN must be set to audit open pull requests.", file=sys.stderr)
        return 1

    excluded_patterns: list[str] = []
    if not args.no_default_excludes:
        excluded_patterns.extend(DEFAULT_EXCLUDED_BRANCH_PATTERNS)
    excluded_patterns.extend(args.exclude_branch_pattern)

    client = GitHubClient(repo=args.repo, token=token)
    open_prs = client.fetch_open_pull_requests(base_branch=args.base_branch)
    actions = audit_pull_requests(
        open_prs,
        client,
        dry_run=args.dry_run,
        target_pr_number=args.pr_number,
        jaccard_threshold=args.jaccard_threshold,
        min_overlapping_files=args.min_overlapping_files,
        excluded_patterns=tuple(excluded_patterns),
    )

    summary = render_step_summary(args.repo, actions, dry_run=args.dry_run)
    print(summary)

    step_summary_path = os.environ.get("GITHUB_STEP_SUMMARY")
    if step_summary_path:
        with open(step_summary_path, "a", encoding="utf-8") as handle:
            handle.write(summary + "\n")

    if args.json_out is not None:
        payload = {
            "repo": args.repo,
            "base_branch": args.base_branch,
            "dry_run": args.dry_run,
            "actions": [asdict(item) for item in actions],
        }
        args.json_out.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
