import { useEffect, type RefObject } from "react";

/** Header texts whose columns hold row actions (buttons/links), shown as a button row on phone cards. */
const ACTION_HEADERS = new Set(["edit", "delete", "preview", "view", "download", "action", "actions", "remove", "cancel"]);

/**
 * Marks every data table inside `rootRef` so `mobile-layout.css` can show its
 * rows as cards on phones:
 *  - table gets `data-cards`
 *  - each cell gets `data-label` (its column header) and `data-cell`
 *    ("index" | "title" | "empty-title" | "action" | "field" | "full")
 * Only tables with a header row of 3+ columns are touched. Desktop rendering
 * ignores these attributes. React does not manage them, so re-renders keep them,
 * and a MutationObserver labels rows added later (paging, filtering, loading).
 */
export function useTableCardLabels(rootRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof MutationObserver === "undefined") return;

    const labelTable = (table: HTMLTableElement) => {
      const headerCells = Array.from(table.tHead?.rows[0]?.cells ?? []);
      if (headerCells.length < 3) return;

      const labels = headerCells.map((cell) => (cell.textContent ?? "").replace(/\s+/g, " ").trim());
      const kinds = labels.map((label, index): "index" | "title" | "action" | "field" => {
        const key = label.toLowerCase();
        if (index === 0 && (key === "no" || key === "#" || key === "s.no" || key === "sl")) return "index";
        if (ACTION_HEADERS.has(key)) return "action";
        return "field";
      });
      const titleIndex = kinds.findIndex((kind) => kind === "field");
      if (titleIndex >= 0) kinds[titleIndex] = "title";

      if (table.dataset.cards !== "") table.dataset.cards = "";
      Array.from(table.tBodies).forEach((body) => {
        Array.from(body.rows).forEach((row) => {
          let column = 0;
          Array.from(row.cells).forEach((cell) => {
            const span = cell.colSpan || 1;
            let kind = span > 1 ? "full" : kinds[column] ?? "field";
            // A heading with no text (e.g. a payment without a reference) is hidden on cards.
            if (kind === "title" && !(cell.textContent ?? "").trim() && !cell.querySelector("img")) kind = "empty-title";
            const label = span > 1 ? "" : labels[column] ?? "";
            if (cell.dataset.cell !== kind) cell.dataset.cell = kind;
            if (cell.dataset.label !== label) cell.dataset.label = label;
            column += span;
          });
        });
      });
    };

    const labelAll = () => root.querySelectorAll("table").forEach((table) => labelTable(table));

    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        labelAll();
      });
    };

    labelAll();
    const observer = new MutationObserver(schedule);
    observer.observe(root, { childList: true, subtree: true });

    return () => {
      observer.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [rootRef]);
}
