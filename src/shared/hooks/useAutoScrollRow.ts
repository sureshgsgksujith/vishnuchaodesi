import { useEffect, useRef } from "react";

/*
 * Auto-scrolls a horizontally scrollable row (e.g. a swipeable card list on
 * phones) by one item every `intervalMs`, going back to the start after the
 * last item. It does nothing when the row doesn't overflow (desktop grids),
 * when the user prefers reduced motion, or while the tab is hidden, and it
 * pauses while the user touches or hovers the row, resuming a few seconds
 * after they let go.
 *
 * Usage: const rowRef = useAutoScrollRow<HTMLUListElement>([items.length]);
 *        <ul ref={rowRef}>…</ul>
 */
export function useAutoScrollRow<T extends HTMLElement>(
  deps: ReadonlyArray<unknown> = [],
  intervalMs = 3000,
) {
  const rowRef = useRef<T>(null);

  useEffect(() => {
    const row = rowRef.current;
    if (!row || typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;

    let pausedUntil = 0;
    const pause = (ms: number) => {
      pausedUntil = Date.now() + ms;
    };
    const pauseWhileHeld = () => pause(Number.POSITIVE_INFINITY);
    const resumeSoon = () => pause(4000);

    const tick = () => {
      if (Date.now() < pausedUntil || document.hidden) return;

      const maxScroll = row.scrollWidth - row.clientWidth;
      if (maxScroll <= 4) return; // Not scrollable (e.g. desktop grid).

      const first = row.firstElementChild as HTMLElement | null;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      const step = (first?.getBoundingClientRect().width ?? row.clientWidth / 2) + gap;
      const atEnd = row.scrollLeft >= maxScroll - 4;

      row.scrollTo({ left: atEnd ? 0 : Math.min(row.scrollLeft + step, maxScroll), behavior: "smooth" });
    };

    const timer = window.setInterval(tick, intervalMs);
    row.addEventListener("touchstart", pauseWhileHeld, { passive: true });
    row.addEventListener("touchend", resumeSoon);
    row.addEventListener("touchcancel", resumeSoon);
    row.addEventListener("mouseenter", pauseWhileHeld);
    row.addEventListener("mouseleave", resumeSoon);
    row.addEventListener("focusin", pauseWhileHeld);
    row.addEventListener("focusout", resumeSoon);

    return () => {
      window.clearInterval(timer);
      row.removeEventListener("touchstart", pauseWhileHeld);
      row.removeEventListener("touchend", resumeSoon);
      row.removeEventListener("touchcancel", resumeSoon);
      row.removeEventListener("mouseenter", pauseWhileHeld);
      row.removeEventListener("mouseleave", resumeSoon);
      row.removeEventListener("focusin", pauseWhileHeld);
      row.removeEventListener("focusout", resumeSoon);
    };
  }, [intervalMs, ...deps]);

  return rowRef;
}
