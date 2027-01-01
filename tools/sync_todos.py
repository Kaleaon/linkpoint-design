#!/usr/bin/env python3
"""Pull changes from React-Linkpoint and schedule them as a todo list here.

The upstream React app (`Kaleaon/React-Linkpoint`) moves faster than this
design repo. This tool walks the commits that landed upstream since the last
run, files each one under the part of *this* repo it implicates, and writes
them into a markdown checklist (`docs/react-linkpoint-todo.md` by default).

The markdown file (`docs/react-linkpoint-todo.md`) is the human-readable
checklist; canonical machine state lives in `tools/sync-state.json` (with
automatic one-time migration from legacy embedded `<!-- sync-state -->` blocks).
Items close automatically when a `linkpoint-design` commit includes an
`Upstream-SHA:` or `Closes-Upstream:` trailer, or when a human ticks the
markdown checkbox.

Nothing here talks to the GitHub API or needs a token — it reads the upstream
repo over anonymous git, so it runs the same on a laptop as it does in CI.

    python3 tools/sync_todos.py                                  # fetch, update todo & state
    python3 tools/sync_todos.py --dry-run                        # print what would change
    python3 tools/sync_todos.py --no-fetch --prune-out-of-scope  # prune legacy non-design items
    python3 tools/sync_todos.py --since v1.2                     # re-scan from a ref of your choice

See tools/README.md for the full story.
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONFIG = REPO_ROOT / "tools" / "sync-config.json"
DEFAULT_STATE = REPO_ROOT / "tools" / "sync-state.json"

# Record separators for `git log` output: NUL between commits, US between the
# header fields of one commit. Neither can occur in a commit subject. They are
# written as git's own `%xNN` escapes because argv itself cannot carry a NUL.
REC = "\x00"
SEP = "\x1f"
REC_FMT = "%x00"
SEP_FMT = "%x1f"

STATE_OPEN = "<!-- sync-state"
STATE_CLOSE = "-->"

# "- [x] **`a1b2c3d`** subject" — tolerant of the bold markers and indentation
# so a hand-edited line still parses.
ITEM_RE = re.compile(r"^\s*[-*]\s*\[([ xX])\][^`]*`([0-9a-f]{7,40})`")

# Commit trailers in linkpoint-design git history that auto-close upstream items.
TRAILER_RE = re.compile(
    r"^\s*(?:Upstream-SHA|Closes-Upstream)\s*:\s*([0-9a-fA-F]{7,40})\b",
    re.IGNORECASE | re.MULTILINE,
)

# Strict allowlist for git refs (commit SHAs, tags, branch names) passed to
# git plumbing. Rejects leading hyphens, whitespace, shell metacharacters, and
# range/path traversal sequences.
REF_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._/-]*$")


class SyncError(RuntimeError):
    pass


def validate_ref(ref, label="ref"):
    """Validate a git revision/ref name before passing it to git."""
    if not isinstance(ref, str) or not ref:
        raise SyncError(f"invalid {label}: must be a non-empty git ref")
    if ref.startswith("-"):
        raise SyncError(f"invalid {label} {ref!r}: must not start with '-'")
    if (
        ".." in ref
        or "//" in ref
        or ref.endswith("/")
        or ref.endswith(".")
        or ref.endswith(".lock")
    ):
        raise SyncError(f"invalid {label} {ref!r}: contains disallowed git ref sequence")
    if not REF_RE.match(ref):
        raise SyncError(
            f"invalid {label} {ref!r}: only alphanumeric characters, '.', '_', '/', and '-' are allowed"
        )
    return ref


# --------------------------------------------------------------------------
# git plumbing
# --------------------------------------------------------------------------

def git(args, cwd=None, check=True):
    proc = subprocess.run(
        ["git", *args],
        cwd=str(cwd) if cwd else None,
        capture_output=True,
        text=True,
    )
    if check and proc.returncode != 0:
        raise SyncError(
            "git {} failed ({}): {}".format(
                " ".join(args), proc.returncode, proc.stderr.strip() or proc.stdout.strip()
            )
        )
    return proc


def with_retries(what, fn, attempts=5, log=print):
    """Retry a network git call with exponential backoff (2s, 4s, 8s, 16s)."""
    delay = 2
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except SyncError as exc:
            if attempt == attempts:
                raise
            log(f"  ! {what} failed (attempt {attempt}/{attempts}): {exc}")
            log(f"    retrying in {delay}s")
            time.sleep(delay)
            delay *= 2


def ensure_mirror(url, cache, log=print):
    """Clone (or refresh) a bare mirror of the upstream repo under `cache`.

    A blobless mirror is enough: every path we report comes out of the commit
    trees, and we never ask git for line counts, so file contents are never
    needed. If the server refuses the filter we fall back to a plain mirror.
    """
    cache = Path(cache)
    if (cache / "HEAD").exists():
        log(f"  fetching into {cache}")
        with_retries("fetch", lambda: git(["fetch", "--prune", "origin"], cwd=cache), log=log)
        return cache

    cache.parent.mkdir(parents=True, exist_ok=True)
    log(f"  cloning {url} -> {cache}")

    def clone(extra):
        if cache.exists():
            shutil.rmtree(cache, ignore_errors=True)
        return git(["clone", "--mirror", *extra, url, str(cache)])

    try:
        with_retries("clone", lambda: clone(["--filter=blob:none"]), log=log)
    except SyncError:
        log("  ! blobless clone unavailable, retrying with a full mirror")
        with_retries("clone", lambda: clone([]), log=log)
    return cache


def rev_exists(mirror, rev):
    validate_ref(rev, "revision")
    return git(["cat-file", "-e", f"{rev}^{{commit}}"], cwd=mirror, check=False).returncode == 0


def read_commits(mirror, branch, since, limit, include_merges, log=print):
    """Return commits on `branch`, oldest first, as dicts with their files."""
    validate_ref(branch, "branch")
    if since:
        validate_ref(since, "since")

    if not rev_exists(mirror, branch):
        raise SyncError(f"branch {branch!r} not found in the upstream mirror")

    fmt = REC_FMT + SEP_FMT.join(["%H", "%h", "%ad", "%an", "%s", "%b", ""])
    args = ["log", "--reverse", "--date=short", f"--format={fmt}", "--name-only"]
    if not include_merges:
        args.append("--no-merges")

    if since and rev_exists(mirror, since):
        args += [f"{since}..{branch}", "--"]
    else:
        if since:
            log(f"  ! {since[:12]} is not in the upstream history any more; "
                f"falling back to the last {limit} commits")
        args += [f"-n{limit}", branch, "--"]

    out = git(args, cwd=mirror).stdout
    commits = []
    for chunk in out.split(REC):
        chunk = chunk.strip("\n")
        if not chunk:
            continue
        fields = chunk.split(SEP, 6)
        if len(fields) != 7:
            continue
        sha, short, date, author, subject, body, files_text = fields
        files = [line.strip() for line in files_text.splitlines() if line.strip()]
        commits.append(
            {
                "sha": sha,
                "short": short,
                "date": date,
                "author": author,
                "subject": subject,
                "body": body.strip(),
                "files": files,
            }
        )
    return commits


# --------------------------------------------------------------------------
# classification
# --------------------------------------------------------------------------

def glob_to_re(pattern):
    """Translate a path glob to a regex. `**` spans directories, `*` does not."""
    out = []
    i = 0
    while i < len(pattern):
        ch = pattern[i]
        if ch == "*":
            if pattern.startswith("**/", i):
                out.append("(?:.*/)?")
                i += 3
                continue
            if pattern.startswith("**", i):
                out.append(".*")
                i += 2
                continue
            out.append("[^/]*")
        elif ch == "?":
            out.append("[^/]")
        else:
            out.append(re.escape(ch))
        i += 1
    return re.compile("^" + "".join(out) + "$")


def compile_areas(config):
    areas = []
    for area in config["areas"]:
        areas.append(
            {
                "id": area["id"],
                "title": area["title"],
                "targets": area.get("targets", []),
                "priority": bool(area.get("priority", False)),
                "patterns": [glob_to_re(p) for p in area["match"]],
            }
        )
    default = dict(config["default_area"])
    default.setdefault("targets", [])
    default["priority"] = False
    default["patterns"] = []
    return areas, default


def area_for_path(path, areas, default):
    for area in areas:
        if any(p.match(path) for p in area["patterns"]):
            return area["id"]
    return default["id"]


def resolve_target_config(raw_config, target=None):
    """Merge top-level defaults with a named entry in `repositories`."""
    repos = raw_config.get("repositories")
    if not repos:
        if target:
            raise SyncError(f"Unknown target {target!r}: no 'repositories' map in config")
        return dict(raw_config)

    chosen = target or raw_config.get("default_repository") or next(iter(repos))
    if chosen not in repos:
        valid = ", ".join(sorted(repos))
        raise SyncError(f"Unknown target {chosen!r}. Valid targets: {valid}")

    merged = dict(raw_config)
    merged.pop("repositories", None)
    merged.pop("default_repository", None)
    override = repos[chosen]
    for key, value in override.items():
        if key == "upstream" and isinstance(value, dict):
            up = dict(merged.get("upstream", {}))
            up.update(value)
            merged["upstream"] = up
        else:
            merged[key] = value
    merged["_target"] = chosen
    return merged


def matches_any(path, patterns):
    return any(p.match(path) for p in patterns)


def filter_commit_files(files, skip_paths, include_paths=None):
    """Return non-ignored files, optionally restricted to `include_paths`."""
    kept = [f for f in files if not matches_any(f, skip_paths)]
    if include_paths:
        kept = [f for f in kept if matches_any(f, include_paths)]
    return kept


def classify_files(files, areas, default):
    """Return (primary_area_id, also_area_ids) for a commit's non-ignored files."""
    if not files:
        return default["id"], []
    counts = {}
    for path in files:
        counts.setdefault(area_for_path(path, areas, default), []).append(path)

    order = [a["id"] for a in areas] + [default["id"]]
    priority_matches = [a["id"] for a in areas if a.get("priority") and a["id"] in counts]
    if priority_matches:
        primary = priority_matches[0]
    else:
        primary = sorted(counts, key=lambda a: (-len(counts[a]), order.index(a)))[0]
    also = [a for a in order if a in counts and a != primary]
    return primary, also


def should_skip(commit, config, skip_paths, include_paths=None):
    author = commit["author"]
    if author in config.get("skip_authors", []):
        return f"author {author}"
    body = commit.get("body") or ""
    for trailer in config.get("skip_trailers", []):
        if trailer.lower() in body.lower():
            return f"trailer matches {trailer!r}"
    for pattern in config.get("skip_subjects", []):
        if re.search(pattern, commit["subject"]):
            return "subject matches a skip rule"
    if not commit["files"]:
        return "touches no files"
    active_files = [f for f in commit["files"] if not matches_any(f, skip_paths)]
    if not active_files:
        return "only touches ignored paths"
    if include_paths and not any(matches_any(f, include_paths) for f in active_files):
        return "touches no design paths"
    return None


def dedupe_key(subject, files):
    """Identity of a unit of work, independent of which commit carried it.

    Upstream lands the same change twice fairly often (a branch commit plus
    its squashed re-apply on main). Both are real commits, but they are one
    piece of work, and scheduling it twice just makes the list lie.
    """
    return subject.strip(), tuple(sorted(files))


def build_item(commit, areas, default, skip_paths, commit_url, include_paths=None):
    files = filter_commit_files(commit["files"], skip_paths, include_paths=include_paths)
    primary, also = classify_files(files, areas, default)

    return {
        "sha": commit["sha"],
        "short": commit["short"],
        "date": commit["date"],
        "author": commit["author"],
        "subject": commit["subject"],
        "area": primary,
        "also": also,
        "files": files,
        "url": commit_url.format(sha=commit["sha"]),
        "done": False,
    }


def scan_local_trailers(repo_root):
    """Scan local git commit messages for Upstream-SHA / Closes-Upstream trailers."""
    proc = git(["log", "--format=%B"], cwd=repo_root, check=False)
    if proc.returncode != 0:
        return set()
    return {m.group(1).lower() for m in TRAILER_RE.finditer(proc.stdout)}


def apply_trailer_closures(items, trailer_shas):
    """Mark open items done when their SHA matches a local commit trailer."""
    if not trailer_shas:
        return []
    closed = []
    for item in items:
        if item.get("done"):
            continue
        item_sha = item["sha"].lower()
        if any(item_sha.startswith(t) or t.startswith(item_sha) for t in trailer_shas):
            item["done"] = True
            closed.append(item)
    return closed


def prune_and_reclassify(items, existing_pruned, include_paths, areas, default, skip_paths):
    """Prune open items outside include_paths and reclassify surviving open items.

    Previously completed items are always preserved untouched. Pruned open items
    are archived in `pruned` with `reason: "pruned"`.
    """
    pruned = list(existing_pruned or [])
    pruned_shas = {entry["sha"] for entry in pruned if "sha" in entry}

    kept = []
    newly_pruned = 0
    reclassified = 0

    for item in items:
        if item.get("done"):
            kept.append(item)
            continue

        active_files = [f for f in item.get("files", []) if not matches_any(f, skip_paths)]
        if include_paths and not any(matches_any(f, include_paths) for f in active_files):
            if item["sha"] not in pruned_shas:
                pruned.append(
                    {
                        "sha": item["sha"],
                        "short": item["short"],
                        "date": item["date"],
                        "subject": item["subject"],
                        "reason": "pruned",
                    }
                )
                pruned_shas.add(item["sha"])
            newly_pruned += 1
            continue

        primary, also = classify_files(active_files, areas, default)
        if item.get("area") != primary or item.get("also") != also:
            item["area"] = primary
            item["also"] = also
            reclassified += 1
        kept.append(item)

    return kept, pruned, newly_pruned, reclassified


# --------------------------------------------------------------------------
# the todo file & external state: read, merge, render
# --------------------------------------------------------------------------

def read_todo(path, state_path=None):
    """Return (state, ticks) from the external state file and todo markdown.

    `ticks` maps sha -> bool as read from the checkboxes, which overrides the
    stored `done` flag when edited by a human. If `state_path` does not yet
    exist, falls back to one-time migration from an embedded `<!-- sync-state -->`
    block in `path`.
    """
    ticks = {}
    text = ""
    if path.exists():
        text = path.read_text(encoding="utf-8")
        for line in text.splitlines():
            m = ITEM_RE.match(line)
            if m:
                ticks[m.group(2)] = m.group(1).lower() == "x"

    if state_path is not None and Path(state_path).exists():
        state_file = Path(state_path)
        try:
            state = json.loads(state_file.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            raise SyncError(
                f"{state_file} is corrupt JSON ({exc}). "
                f"Fix it, or delete it to rebuild from scratch."
            )
        state.setdefault("items", [])
        state.setdefault("pruned", [])
        state.setdefault("last_sha", None)
        return state, ticks

    state = {"items": [], "pruned": [], "last_sha": None}
    if not path.exists():
        return state, ticks

    start = text.rfind(STATE_OPEN)
    if start == -1 or text.find(STATE_CLOSE, start) == -1:
        # Rebuilding from scratch here would silently drop every tick and the
        # whole Completed history, so refuse rather than quietly lose it.
        if ticks:
            raise SyncError(
                f"{path} lists {plural(len(ticks), 'item')} but has no "
                f"state file ({state_path}) or embedded <!-- sync-state --> block. "
                f"Restore it (git checkout), or delete the file to rebuild from scratch."
            )
        return state, ticks

    end = text.find(STATE_CLOSE, start)
    blob = text[start + len(STATE_OPEN):end].strip()
    try:
        state = json.loads(blob)
    except json.JSONDecodeError as exc:
        raise SyncError(
            f"{path} has a corrupt <!-- sync-state --> block ({exc}). "
            f"Fix it, or delete the file to rebuild from scratch."
        )
    state.setdefault("items", [])
    state.setdefault("pruned", [])
    state.setdefault("last_sha", None)
    return state, ticks


def merge(state, ticks, new_items):
    """Fold newly-seen commits into stored state, honouring checkbox edits."""
    items = list(state.get("items", []))
    by_sha = {item["sha"]: item for item in items}

    for sha, done in ticks.items():
        # Checkboxes carry short shas; stored items carry full ones.
        for item in items:
            if item["sha"].startswith(sha):
                item["done"] = done
                break

    seen = {dedupe_key(i["subject"], i["files"]) for i in items}

    added = []
    duplicates = []
    for item in new_items:
        if item["sha"] in by_sha:
            continue
        key = dedupe_key(item["subject"], item["files"])
        if key in seen:
            duplicates.append(item)
            continue
        seen.add(key)
        items.append(item)
        by_sha[item["sha"]] = item
        added.append(item)
    return items, added, duplicates


def render(items, config, areas, default, last_sha, now):
    up = config["upstream"]
    titles = {a["id"]: a["title"] for a in areas}
    titles[default["id"]] = default["title"]
    targets = {a["id"]: a.get("targets", []) for a in areas}
    targets[default["id"]] = default.get("targets", [])
    order = [a["id"] for a in areas] + [default["id"]]

    open_items = [i for i in items if not i["done"]]
    done_items = [i for i in items if i["done"]]

    lines = [
        f"# Upstream todo — {up['name']} → linkpoint-design",
        "",
        "<!-- Generated by tools/sync_todos.py — do not renumber or reformat by hand.",
        "     Include `Upstream-SHA: <sha>` or `Closes-Upstream: <sha>` in a commit",
        "     message (or tick a box here) to mark an item done; canonical state lives",
        "     in tools/sync-state.json. -->",
        "",
        f"Every commit that landed in [`{up['name']}`]({up['url']}) is triaged here",
        "against the parts of this repo it implicates, so the mockup and the React",
        "port can be brought back into step deliberately rather than by memory.",
        "",
        "This repo designs for two unrelated upstream apps — they share no git",
        "history. This file covers one of them; the other, the Expo app",
        "[`Kaleaon1/Linkpoint-redux`](https://github.com/Kaleaon1/Linkpoint-redux),",
        "is tracked by hand in [`github.md`](github.md).",
        "",
        f"- **Upstream:** [`{up['name']}`]({up['url']}) (`{up['branch']}`)",
        f"- **Last change:** {now} — upstream read through "
        + (f"[`{last_sha[:7]}`]({up['commit_url'].format(sha=last_sha)})" if last_sha else "_nothing yet_"),
        f"- **Open:** {len(open_items)} · **Completed:** {len(done_items)}",
        "",
    ]

    lines.append("## Open")
    lines.append("")
    if not open_items:
        lines += ["Nothing outstanding — this repo is level with upstream.", ""]

    for area_id in order:
        chunk = [i for i in open_items if i["area"] == area_id]
        if not chunk:
            continue
        lines.append(f"### {titles[area_id]}")
        lines.append("")
        where = targets[area_id]
        if where:
            lines.append("Mirror into: " + " · ".join(where))
            lines.append("")
        for item in sorted(chunk, key=lambda i: (i["date"], i["short"]), reverse=True):
            lines += render_item(item, titles)
        lines.append("")

    lines.append("## Completed")
    lines.append("")
    if not done_items:
        lines += ["_Nothing ticked off yet._", ""]
    else:
        lines.append(f"<details><summary>{len(done_items)} done</summary>")
        lines.append("")
        for item in sorted(done_items, key=lambda i: (i["date"], i["short"]), reverse=True):
            lines.append(
                f"- [x] **`{item['short']}`** {md_escape(item['subject'])} "
                f"— {item['date']} · [commit]({item['url']})"
            )
        lines.append("")
        lines.append("</details>")
        lines.append("")

    return "\n".join(lines).rstrip() + "\n"


def build_state(items, config, last_sha, now, pruned=None):
    up = config["upstream"]
    return {
        "version": 2,
        "generated": now,
        "upstream": {"url": up["url"], "branch": up["branch"]},
        "last_sha": last_sha,
        "items": items,
        "pruned": pruned if pruned is not None else [],
    }


def render_state(state):
    return json.dumps(state, indent=2, sort_keys=True, ensure_ascii=False) + "\n"


def render_item(item, titles):
    """One checkbox plus a 2-space nested detail list.

    Nested bullets rather than a wrapped paragraph: they render the same on
    GitHub and in a plain editor, and since only the `- [ ]` line carries the
    sha, the detail lines can never be mistaken for items when read back.
    """
    meta = f"  - {item['date']} · {md_escape(item['author'])} · [commit]({item['url']})"
    if item["also"]:
        meta += " · also touches: " + ", ".join(titles[a] for a in item["also"])
    out = [
        f"- [ ] **`{item['short']}`** {md_escape(item['subject'])}",
        meta,
    ]
    shown = item["files"][:6]
    rest = len(item["files"]) - len(shown)
    files = ", ".join(f"`{f}`" for f in shown)
    if rest > 0:
        files += f" _(+{rest} more)_"
    out.append(f"  - {plural(len(item['files']), 'file')}: {files}")
    return out


def plural(count, noun):
    return f"{count} {noun}" if count == 1 else f"{count} {noun}s"


def md_escape(text):
    return text.replace("|", "\\|").replace("<", "&lt;").replace(">", "&gt;")


# --------------------------------------------------------------------------
# entry point
# --------------------------------------------------------------------------

def rel(path):
    """Repo-relative display path, falling back to the absolute one."""
    try:
        return str(Path(path).relative_to(REPO_ROOT))
    except ValueError:
        return str(path)


def emit_action_outputs(**values):
    path = os.environ.get("GITHUB_OUTPUT")
    if not path:
        return
    with open(path, "a", encoding="utf-8") as fh:
        for key, value in values.items():
            fh.write(f"{key}={value}\n")


def main(argv=None):
    ap = argparse.ArgumentParser(
        description="Pull upstream React-Linkpoint changes into a todo list here."
    )
    ap.add_argument("--config", type=Path, default=DEFAULT_CONFIG)
    ap.add_argument("--target", help="named upstream repository target from sync-config.json")
    ap.add_argument("--list-targets", action="store_true", help="list configured upstream targets and exit")
    ap.add_argument("--repo", help="override the upstream clone URL")
    ap.add_argument("--branch", help="override the upstream branch")
    ap.add_argument("--output", type=Path, help="override the todo file path")
    ap.add_argument("--state", type=Path, help="override the JSON state file path")
    ap.add_argument("--repo-dir", type=Path, default=REPO_ROOT, help="local repo directory to scan for commit trailers")
    ap.add_argument("--since", help="re-scan from this upstream ref instead of the stored cursor")
    ap.add_argument("--limit", type=int, help="cap on commits read when there is no cursor")
    ap.add_argument("--no-fetch", action="store_true", help="use the cached mirror (or stored state) without fetching")
    ap.add_argument(
        "--prune-out-of-scope",
        action="store_true",
        help="prune open items outside include_paths and reclassify surviving items",
    )
    ap.add_argument("--dry-run", action="store_true", help="report only; write nothing")
    ap.add_argument("--quiet", action="store_true")
    raw_argv = sys.argv[1:] if argv is None else list(argv)
    for i, token in enumerate(raw_argv):
        if token == "--since" and i + 1 < len(raw_argv) and raw_argv[i + 1].startswith("-"):
            validate_ref(raw_argv[i + 1], "since")
        elif token.startswith("--since="):
            validate_ref(token.split("=", 1)[1], "since")

    args = ap.parse_args(raw_argv)

    log = (lambda *a: None) if args.quiet else print

    raw_config = json.loads(args.config.read_text(encoding="utf-8"))
    if args.list_targets:
        repos = raw_config.get("repositories", {})
        for key in sorted(repos):
            print(f"{key}\t{repos[key]['upstream']['name']}\t{repos[key]['output']}")
        return 0

    config = resolve_target_config(raw_config, target=args.target)
    up = config["upstream"]
    if args.repo:
        up["url"] = args.repo
    if args.branch:
        up["branch"] = args.branch

    validate_ref(up["branch"], "branch")
    if args.since is not None:
        validate_ref(args.since, "since")

    output = Path(args.output or (REPO_ROOT / config["output"]))
    state_path = Path(args.state or (REPO_ROOT / config.get("state_file", DEFAULT_STATE)))
    cache = REPO_ROOT / config["cache_dir"]
    limit = args.limit or config.get("first_run_max_commits", 40)

    areas, default = compile_areas(config)
    skip_paths = [glob_to_re(p) for p in config.get("skip_paths", [])]
    include_paths = [glob_to_re(p) for p in config.get("include_paths", [])]

    log(f"Syncing {up['name']} ({up['branch']}) -> {rel(output)}")

    state, ticks = read_todo(output, state_path=state_path)
    since = args.since or state.get("last_sha")
    if since:
        validate_ref(since, "since")

    if args.no_fetch:
        if (cache / "HEAD").exists():
            commits = read_commits(
                cache, up["branch"], since, limit, config.get("include_merges", False), log=log
            )
            head = git(["rev-parse", up["branch"]], cwd=cache).stdout.strip()
        else:
            log(f"  no local mirror at {rel(cache)}; operating on stored state only")
            commits = []
            head = state.get("last_sha")
    else:
        ensure_mirror(up["url"], cache, log=log)
        commits = read_commits(
            cache, up["branch"], since, limit, config.get("include_merges", False), log=log
        )
        head = git(["rev-parse", up["branch"]], cwd=cache).stdout.strip()

    log(f"  {plural(len(commits), 'commit')} to consider since "
        f"{since[:7] if since else 'the beginning'}")

    new_items = []
    for commit in commits:
        reason = should_skip(commit, config, skip_paths, include_paths=include_paths)
        if reason:
            log(f"  - skip {commit['short']} ({reason})")
            continue
        new_items.append(
            build_item(
                commit,
                areas,
                default,
                skip_paths,
                up["commit_url"],
                include_paths=include_paths,
            )
        )

    items, added, duplicates = merge(state, ticks, new_items)
    for item in duplicates:
        log(f"  - skip {item['short']} (same work as an item already listed)")

    trailer_shas = scan_local_trailers(args.repo_dir)
    auto_closed = apply_trailer_closures(items, trailer_shas)
    for item in auto_closed:
        log(f"  - auto-close {item['short']} (matched local commit trailer)")

    pruned = list(state.get("pruned", []))
    newly_pruned = 0
    reclassified = 0
    if args.prune_out_of_scope:
        items, pruned, newly_pruned, reclassified = prune_and_reclassify(
            items, pruned, include_paths, areas, default, skip_paths
        )
        log(f"  pruned {plural(newly_pruned, 'out-of-scope open item')}; "
            f"reclassified {plural(reclassified, 'surviving item')}")

    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    text = render(items, config, areas, default, head, now)
    new_state = build_state(items, config, head, now, pruned=pruned)
    state_text = render_state(new_state)

    open_count = sum(1 for i in items if not i["done"])
    ds_open_count = sum(1 for i in items if not i["done"] and i["area"] == "design_system")
    changed = (
        (bool(items) and (not output.exists() or not state_path.exists()))
        or (
            output.exists()
            and substance(output.read_text(encoding="utf-8")) != substance(text)
        )
        or (
            state_path.exists()
            and substance(state_path.read_text(encoding="utf-8")) != substance(state_text)
        )
    )

    if args.dry_run:
        log(
            f"  [dry run] {len(added)} new item(s); {len(auto_closed)} auto-closed; "
            f"{newly_pruned} pruned; {open_count} open in total "
            f"({ds_open_count} in design_system)"
        )
        for item in added:
            log(f"    + {item['short']} [{item['area']}] {item['subject']}")
        emit_action_outputs(new_items=len(added), open_items=open_count, changed=str(changed).lower())
        return 0

    if not changed:
        log(f"  {rel(output)} is already level with upstream "
            f"({open_count} open); left untouched")
        emit_action_outputs(new_items=len(added), open_items=open_count, changed="false")
        return 0

    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(text, encoding="utf-8")
    state_path.parent.mkdir(parents=True, exist_ok=True)
    state_path.write_text(state_text, encoding="utf-8")
    log(f"  wrote {rel(output)} and {rel(state_path)}: {len(added)} new, {open_count} open")
    for item in added:
        log(f"    + {item['short']} [{item['area']}] {item['subject']}")
    emit_action_outputs(new_items=len(added), open_items=open_count, changed=str(changed).lower())
    return 0


VOLATILE_PREFIXES = ("- **Last change:**", '"generated":', '"last_sha":')


def substance(text):
    """The todo list with its bookkeeping stripped out.

    The timestamp and the upstream cursor move whenever we look at upstream,
    whether or not anything was scheduled. Comparing without them answers the
    only question that matters: did the *list* move? If it did not, the file
    is left alone — so a quiet week produces no commits and no local churn,
    and the cursor simply stays put until there is something to record.
    """
    return "\n".join(
        ln for ln in text.splitlines()
        if not ln.strip().startswith(VOLATILE_PREFIXES)
    )


if __name__ == "__main__":
    try:
        sys.exit(main())
    except SyncError as exc:
        print(f"error: {exc}", file=sys.stderr)
        sys.exit(1)
