// D239 (F1 piece 3b): the D-pad focus walk for the flip keypad (§4.6) —
// the React half of the algorithm vanilla carries in docs/index.html.
// The handset has no pointer, so Arrow keys move DOM focus spatially:
// Up/Down one row, Left/Right across a sibling row (tabs, segment pills,
// pill rows, composer actions); Center activates through the control's
// own Enter/Space handler, so no new code is needed for it. Candidates
// are the visible focusables inside the frame (a dialog, the LSK menu,
// or a picker sheet scopes the walk while open); a row below the fold is
// NOT a candidate — at the last visible row Down pages the list by one
// screenful instead (lists page, never trap).
//
// The walk is wired bubble-phase in useAppState (dpadKeyDown), so element
// handlers that own arrows (TabGroup roving, RadialPieMenu slices, HUD
// nudge) run first and win via preventDefault/stopPropagation; the walk
// also yields when the key was already preventDefaulted, when focus sits
// in a text field (native caret/select behaviour), inside the pie menu
// (all arrows), and on the tablist-owned axis (TabGroup owns in-group
// arrows: Left/Right in a horizontal tablist, Up/Down in a vertical one).
//
// pickDpadCandidate / pageLandingIndex are pure geometry over plain rects
// so the node harness in check.py can exercise them without a DOM; the
// dpad* DOM wrappers are the same algorithm with getBoundingClientRect.

export const DPAD_FOCUSABLE_SELECTOR =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"]),[role="button"]:not([tabindex="-1"])';

function center(rect) {
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

// Pure: index of the spatial nearest neighbour of curRect in dir, or -1.
// Score is primary-axis distance + 2x secondary-axis distance, so the
// pick prefers the control straight ahead, then the nearest one.
export function pickDpadCandidate(dir, curRect, rects) {
  const c = center(curRect);
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (r === curRect) continue;
    const p = center(r);
    const dx = p.x - c.x;
    const dy = p.y - c.y;
    let primary;
    let secondary;
    if (dir === "down") {
      if (dy <= 2) continue;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (dir === "up") {
      if (dy >= -2) continue;
      primary = -dy;
      secondary = Math.abs(dx);
    } else if (dir === "right") {
      if (dx <= 2) continue;
      primary = dx;
      secondary = Math.abs(dy);
    } else {
      if (dx >= -2) continue;
      primary = -dx;
      secondary = Math.abs(dy);
    }
    const score = primary + secondary * 2;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

// Pure: index of the page-landing rect — first (down/right) or last
// (up/left) in the new window's reading order.
export function pageLandingIndex(dir, rects) {
  if (rects.length === 0) return -1;
  const sorted = rects
    .map((r, i) => ({ r, i }))
    .sort((a, b) => {
      if (dir === "down") return a.r.top - b.r.top || a.r.left - b.r.left;
      if (dir === "up") return b.r.top - a.r.top || a.r.left - b.r.left;
      if (dir === "right") return a.r.left - b.r.left || a.r.top - b.r.top;
      return b.r.left - a.r.left || a.r.top - b.r.top;
    });
  return sorted[0].i;
}

export function dpadIsTextEditable(el) {
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

export function dpadScope({ dialog, softKeyMenu } = {}) {
  if (typeof document === "undefined") return null;
  if (dialog || softKeyMenu) {
    const dlg = document.querySelector('[role="dialog"]');
    if (dlg) return dlg;
  }
  const sheet = document.querySelector("[data-picker-sheet]");
  if (sheet) return sheet;
  return document.querySelector(".device-frame") || document.body;
}

export function dpadFocusables(root) {
  if (!root) return [];
  return Array.from(root.querySelectorAll(DPAD_FOCUSABLE_SELECTOR)).filter(
    (el) => {
      if (el.getAttribute("aria-hidden") === "true") return false;
      if (el.closest('[aria-hidden="true"]')) return false;
      if (el.getClientRects().length === 0) return false;
      const style =
        typeof window !== "undefined" ? window.getComputedStyle(el) : null;
      return (
        !style || (style.display !== "none" && style.visibility !== "hidden")
      );
    }
  );
}

// Visible in the current window: the box must intersect the scope's box
// and every scrollable ancestor's visible box between it and the scope.
// The skip link (positioned far off-screen) and rows below the fold fail
// here — that is what makes Down page instead of stepping onto a row the
// user cannot see.
export function dpadVisibleIn(el, scope) {
  if (!el || !scope) return false;
  const r = el.getBoundingClientRect();
  if (r.width <= 0 && r.height <= 0) return false;
  const s = scope.getBoundingClientRect();
  if (
    r.bottom <= s.top + 1 ||
    r.top >= s.bottom - 1 ||
    r.right <= s.left + 1 ||
    r.left >= s.right - 1
  )
    return false;
  let a = el.parentElement;
  while (a && scope.contains(a)) {
    const scrollable =
      a.scrollHeight > a.clientHeight + 1 ||
      a.scrollWidth > a.clientWidth + 1;
    if (scrollable) {
      const b = a.getBoundingClientRect();
      if (
        r.bottom <= b.top + 1 ||
        r.top >= b.bottom - 1 ||
        r.right <= b.left + 1 ||
        r.left >= b.right - 1
      )
        return false;
    }
    a = a.parentElement;
  }
  return true;
}

export function dpadPick(dir, cur, cands) {
  const rects = cands.map((el) => el.getBoundingClientRect());
  const curRect = cur.getBoundingClientRect();
  const idx = pickDpadCandidate(dir, curRect, rects);
  return idx === -1 ? null : cands[idx];
}

// Page the nearest scrollable ancestor one screenful in dir, then focus
// the first (down/right) or last (up/left) focusable in the new window.
// If the new window holds no focusable, the scroll is undone — focus
// must never be stranded off-screen.
export function dpadPage(dir, cur, scope) {
  let a = cur.parentElement;
  while (a && scope.contains(a)) {
    const can =
      dir === "down"
        ? a.scrollHeight > a.clientHeight + 1 &&
          a.scrollTop + a.clientHeight < a.scrollHeight - 1
        : dir === "up"
          ? a.scrollHeight > a.clientHeight + 1 && a.scrollTop > 1
          : dir === "right"
            ? a.scrollWidth > a.clientWidth + 1 &&
              a.scrollLeft + a.clientWidth < a.scrollWidth - 1
            : a.scrollWidth > a.clientWidth + 1 && a.scrollLeft > 1;
    if (can) {
      const prevTop = a.scrollTop;
      const prevLeft = a.scrollLeft;
      if (dir === "down") a.scrollTop += a.clientHeight;
      else if (dir === "up") a.scrollTop -= a.clientHeight;
      else if (dir === "right") a.scrollLeft += a.clientWidth;
      else a.scrollLeft -= a.clientWidth;
      const cands = dpadFocusables(a).filter(
        (el) => el !== cur && dpadVisibleIn(el, scope)
      );
      if (cands.length === 0) {
        a.scrollTop = prevTop;
        a.scrollLeft = prevLeft;
        return false;
      }
      const rects = cands.map((el) => el.getBoundingClientRect());
      cands[pageLandingIndex(dir, rects)].focus();
      return true;
    }
    a = a.parentElement;
  }
  return false;
}

export function dpadMove(dir, scope) {
  if (!scope) return;
  const cur =
    typeof document !== "undefined" ? document.activeElement : null;
  const cands = dpadFocusables(scope).filter((el) =>
    dpadVisibleIn(el, scope)
  );
  if (cands.length === 0) return;
  if (!cur || !scope.contains(cur)) {
    cands[0].focus();
    return;
  }
  const next = dpadPick(dir, cur, cands);
  if (next) {
    next.focus();
    return;
  }
  dpadPage(dir, cur, scope);
}
