import { useEffect, useState } from "react";

/**
 * Localized custom hook to manage a configurable interval telemetry timer.
 * Subscribes to the Page Visibility API (`document.visibilitychange`)
 * to pause interval execution when the browser hides the document, and
 * clears the interval whenever `paused` is `true` (WCAG 2.2 SC 2.2.2).
 *
 * @param {object} [options]
 * @param {number} [options.intervalMs=1000] - Tick interval in milliseconds
 * @param {boolean} [options.paused=false] - When true, stops and clears the timer
 * @returns {number} Current tick count
 */
export function useTelemetryTick(options = {}) {
  const { intervalMs = 1000, paused = false } = options || {};
  const safeIntervalMs =
    typeof intervalMs === "number" &&
    Number.isFinite(intervalMs) &&
    intervalMs > 0
      ? intervalMs
      : 1000;
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (paused) {
      return undefined;
    }

    let intervalId = null;

    const startTimer = () => {
      if (!intervalId && typeof document !== "undefined" && !document.hidden) {
        intervalId = setInterval(() => {
          setTick((t) => t + 1);
        }, safeIntervalMs);
      }
    };

    const stopTimer = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (typeof document !== "undefined" && document.hidden) {
        stopTimer();
      } else {
        startTimer();
      }
    };

    if (typeof document !== "undefined" && !document.hidden) {
      startTimer();
    }

    if (
      typeof document !== "undefined" &&
      typeof document.addEventListener === "function"
    ) {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      stopTimer();
      if (
        typeof document !== "undefined" &&
        typeof document.removeEventListener === "function"
      ) {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange
        );
      }
    };
  }, [safeIntervalMs, paused]);

  return tick;
}
