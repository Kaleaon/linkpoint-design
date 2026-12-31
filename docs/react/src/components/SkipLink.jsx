function isElementVisible(el) {
  if (!el) return false;
  let cur = el;
  while (cur && cur.nodeType === 1) {
    if (cur.hidden || cur.getAttribute("aria-hidden") === "true") {
      return false;
    }
    if (
      typeof window !== "undefined" &&
      typeof window.getComputedStyle === "function"
    ) {
      const style = window.getComputedStyle(cur);
      if (style.display === "none" || style.visibility === "hidden") {
        return false;
      }
    }
    cur = cur.parentElement;
  }
  return true;
}

export default function SkipLink({
  targetId = "main-content",
  label = "Skip to main content",
  className = "skip-link",
}) {
  const handleClick = (e) => {
    const primaryTarget = document.getElementById(targetId);
    let target = isElementVisible(primaryTarget) ? primaryTarget : null;
    if (!target) {
      const candidates = document.querySelectorAll('main, [role="main"]');
      for (const candidate of candidates) {
        if (isElementVisible(candidate)) {
          target = candidate;
          break;
        }
      }
      if (target && e && typeof e.preventDefault === "function") {
        e.preventDefault();
      }
    }
    if (target) {
      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }
      target.focus();
      target.scrollIntoView?.({ block: "start" });
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") {
      if (e.key === " " || e.key === "Spacebar") {
        e.preventDefault();
      }
      handleClick(e);
    }
  };

  return (
    <a
      href={`#${targetId}`}
      className={className}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      {label}
    </a>
  );
}
