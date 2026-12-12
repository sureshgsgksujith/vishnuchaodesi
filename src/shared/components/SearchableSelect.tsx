import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { filterSearchableOptions, type SearchableSelectOption } from "./searchableSelectFilter";
import "./SearchableSelect.css";

export type { SearchableSelectOption };

/*
 * A dropdown with a search box, used in place of <select> for long lists
 * (states, cities). Works the same on desktop, phone browsers and the
 * customer app's WebView: tap to open, type to filter, tap or Enter to pick.
 *
 * It is usually placed inside a <label>; clicks inside the open list call
 * preventDefault so the label does not re-click the trigger and close it.
 */

type SearchableSelectProps = {
  id?: string;
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  autoFocus?: boolean;
  className?: string;
};

const PANEL_MAX_HEIGHT = 300;
const PANEL_MIN_HEIGHT = 150;

export default function SearchableSelect({
  id,
  value,
  options,
  onChange,
  placeholder,
  searchPlaceholder = "Search",
  emptyText = "No matches",
  disabled = false,
  autoFocus = false,
  className,
}: SearchableSelectProps) {
  const listId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [placement, setPlacement] = useState<{ up: boolean; maxHeight: number }>({ up: false, maxHeight: PANEL_MAX_HEIGHT });

  const selected = options.find((option) => option.value === value);
  const filtered = useMemo(() => filterSearchableOptions(options, query), [options, query]);

  const close = useCallback((focusTrigger: boolean) => {
    setIsOpen(false);
    setQuery("");
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  // Open below the field, or above it when there is more room there
  // (for example the last field of a dialog, or with the phone keyboard up).
  const updatePlacement = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const viewportHeight = window.visualViewport?.height ?? window.innerHeight;
    const below = viewportHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const up = below < PANEL_MIN_HEIGHT + 60 && above > below;
    const room = up ? above : below;
    setPlacement({ up, maxHeight: Math.max(PANEL_MIN_HEIGHT, Math.min(PANEL_MAX_HEIGHT, room)) });
  }, []);

  useLayoutEffect(() => {
    if (!isOpen) return;
    updatePlacement();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", updatePlacement);
    window.addEventListener("resize", updatePlacement);
    return () => {
      viewport?.removeEventListener("resize", updatePlacement);
      window.removeEventListener("resize", updatePlacement);
    };
  }, [isOpen, updatePlacement]);

  useEffect(() => {
    if (!isOpen) return;
    searchRef.current?.focus({ preventScroll: true });
    // Bring the whole list into view (on phones it opens inside a scrolling dialog).
    const panel = rootRef.current?.querySelector(".cd-search-select-panel");
    const scrollTimer = window.setTimeout(() => panel?.scrollIntoView({ block: "nearest" }), 50);
    const closeOnOutsidePress = (event: Event) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) close(false);
    };
    document.addEventListener("mousedown", closeOnOutsidePress);
    document.addEventListener("touchstart", closeOnOutsidePress);
    return () => {
      window.clearTimeout(scrollTimer);
      document.removeEventListener("mousedown", closeOnOutsidePress);
      document.removeEventListener("touchstart", closeOnOutsidePress);
    };
  }, [isOpen, close]);

  useEffect(() => {
    if (disabled && isOpen) close(false);
  }, [disabled, isOpen, close]);

  // Keep the highlighted option on the selected one when opening, and on the first match while typing.
  useEffect(() => {
    if (!isOpen) return;
    const selectedIndex = query ? -1 : filtered.findIndex((option) => option.value === value);
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [isOpen, query, filtered, value]);

  useEffect(() => {
    if (!isOpen) return;
    const item = listRef.current?.children[activeIndex] as HTMLElement | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [isOpen, activeIndex]);

  const choose = (option: SearchableSelectOption) => {
    if (option.value !== value) onChange(option.value);
    close(true);
  };

  const onTriggerKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setIsOpen(true);
    }
  };

  const onSearchKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => Math.min(index + 1, filtered.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => Math.max(index - 1, 0));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(Math.max(filtered.length - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const option = filtered[activeIndex];
      if (option) choose(option);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    }
  };

  const optionId = (index: number) => `${listId}-option-${index}`;

  return (
    <div ref={rootRef} className={`cd-search-select${isOpen ? " is-open" : ""}${className ? ` ${className}` : ""}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="cd-search-select-trigger"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        disabled={disabled}
        autoFocus={autoFocus}
        onClick={() => (isOpen ? close(false) : setIsOpen(true))}
        onKeyDown={onTriggerKeyDown}
      >
        <span className={selected ? "cd-search-select-value" : "cd-search-select-placeholder"}>{selected ? selected.label : placeholder}</span>
        <i className="material-icons" aria-hidden="true">{isOpen ? "expand_less" : "expand_more"}</i>
      </button>

      {isOpen ? (
        <div
          className={`cd-search-select-panel${placement.up ? " is-up" : ""}`}
          style={{ maxHeight: placement.maxHeight }}
          onClick={(event) => event.preventDefault()}
        >
          <div className="cd-search-select-search">
            <i className="material-icons" aria-hidden="true">search</i>
            <input
              ref={searchRef}
              type="search"
              className="cd-search-select-input"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={onSearchKeyDown}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={filtered[activeIndex] ? optionId(activeIndex) : undefined}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="done"
            />
          </div>
          <ul ref={listRef} id={listId} role="listbox" className="cd-search-select-list">
            {filtered.map((option, index) => (
              <li
                key={option.value}
                id={optionId(index)}
                role="option"
                aria-selected={option.value === value}
                className={`${index === activeIndex ? "is-active" : ""}${option.value === value ? " is-selected" : ""}`}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => choose(option)}
              >
                <span>{option.label}</span>
                {option.value === value ? <i className="material-icons" aria-hidden="true">check</i> : null}
              </li>
            ))}
          </ul>
          {filtered.length === 0 ? <p className="cd-search-select-empty">{emptyText}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
