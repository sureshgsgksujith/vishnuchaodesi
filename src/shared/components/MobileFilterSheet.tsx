import { useEffect, useState } from "react";

/*
 * Phone-only "Filters" sheet for the public listing pages.
 *
 * The page keeps its desktop sidebar (`.public-filter-panel`). On phones
 * (`mobile-layout.css`) the sidebar's filter blocks (marked `cd-filter-item`)
 * are hidden until the Filters button opens the panel as a full-screen sheet.
 * The button, sheet header and footer are hidden on wider screens.
 */

export function useMobileFilterSheet() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [isOpen]);

  return {
    isOpen,
    open: () => setIsOpen(true),
    close: () => setIsOpen(false),
    panelClassName: isOpen ? "is-filters-open" : "",
  };
}

export function MobileFiltersButton({ activeCount, onClick }: { activeCount: number; onClick: () => void }) {
  return (
    <button type="button" className="cd-mobile-filters-button" onClick={onClick} aria-haspopup="dialog">
      <i className="material-icons" aria-hidden="true">tune</i>
      Filters
      {activeCount > 0 ? <span className="cd-mobile-filters-count">{activeCount}</span> : null}
    </button>
  );
}

export function MobileFilterSheetHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="cd-filter-sheet-head">
      <strong>Filters</strong>
      <button type="button" onClick={onClose} aria-label="Close filters">
        <i className="material-icons" aria-hidden="true">close</i>
      </button>
    </div>
  );
}

export function MobileFilterSheetFooter({ resultCount, onClose }: { resultCount: number; onClose: () => void }) {
  return (
    <div className="cd-filter-sheet-foot">
      <button type="button" onClick={onClose}>
        Show {resultCount} result{resultCount === 1 ? "" : "s"}
      </button>
    </div>
  );
}
