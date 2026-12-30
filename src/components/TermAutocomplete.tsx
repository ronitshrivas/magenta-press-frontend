"use client";

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Plus } from "lucide-react";

export interface TermOption {
  name: string;
  code?: string | null;
  productCount?: number;
}

export function TermAutocomplete({
  label,
  value,
  options,
  placeholder,
  onChange,
  onSelect,
  onCreate,
}: {
  label: string;
  value: string;
  options: TermOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  onSelect?: (option: TermOption) => void;
  onCreate?: (name: string) => Promise<void>;
}) {
  const listboxId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [creating, setCreating] = useState(false);

  const query = value.trim().toLowerCase();
  const matches = useMemo(() => {
    const seen = new Set<string>();
    const unique = options.filter(option => {
      const key = option.name.trim().toLowerCase();
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!query) return unique;
    return unique.filter(option =>
      option.name.toLowerCase().includes(query) ||
      (option.code && option.code.toLowerCase().includes(query))
    );
  }, [options, query]);

  const exactMatch = query
    ? options.some(option => option.name.trim().toLowerCase() === query)
    : true;
  const showCreate = Boolean(onCreate && value.trim() && !exactMatch);
  const totalRows = matches.length + (showCreate ? 1 : 0);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const choose = (option: TermOption) => {
    onChange(option.name);
    onSelect?.(option);
    setOpen(false);
  };

  const createNew = async () => {
    const trimmed = value.trim();
    if (!onCreate || !trimmed || creating) return;
    setCreating(true);
    try {
      await onCreate(trimmed);
      setOpen(false);
    } finally {
      setCreating(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      setOpen(true);
      return;
    }
    if (!open) return;
    if (event.key === "Escape") {
      setOpen(false);
      return;
    }
    if (event.key === "ArrowDown" && totalRows > 0) {
      event.preventDefault();
      setActiveIndex(index => (index + 1) % totalRows);
      return;
    }
    if (event.key === "ArrowUp" && totalRows > 0) {
      event.preventDefault();
      setActiveIndex(index => (index - 1 + totalRows) % totalRows);
      return;
    }
    if (event.key === "Enter" && totalRows > 0) {
      event.preventDefault();
      if (activeIndex < matches.length) choose(matches[activeIndex]);
      else if (showCreate) void createNew();
    }
  };

  return (
    <div ref={wrapperRef} className="relative min-w-0">
      <label className="block min-w-0">
        <span className="a-label">{label}</span>
        <input
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={listboxId}
          aria-autocomplete="list"
          autoComplete="off"
          className="a-input"
          value={value}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onChange={event => {
            onChange(event.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={onKeyDown}
        />
      </label>

      {open && (matches.length > 0 || showCreate) && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-40 mt-1 max-h-56 overflow-y-auto rounded-md border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
        >
          {matches.map((option, index) => (
            <li key={option.name} role="option" aria-selected={activeIndex === index}>
              <button
                type="button"
                onMouseDown={event => { event.preventDefault(); choose(option); }}
                onMouseEnter={() => setActiveIndex(index)}
                className={`flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors ${
                  activeIndex === index
                    ? "bg-slate-100 text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                    : "text-slate-700 dark:text-slate-300"
                }`}
              >
                <span className="truncate font-medium">{option.name}</span>
                <span className="flex shrink-0 items-center gap-2 font-mono text-[10px] text-slate-400">
                  {option.code && <span>{option.code}</span>}
                  {typeof option.productCount === "number" && option.productCount > 0 && (
                    <span>{option.productCount}</span>
                  )}
                </span>
              </button>
            </li>
          ))}

          {showCreate && (
            <li role="option" aria-selected={activeIndex === matches.length}>
              <button
                type="button"
                disabled={creating}
                onMouseDown={event => { event.preventDefault(); void createNew(); }}
                onMouseEnter={() => setActiveIndex(matches.length)}
                className={`flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left text-xs font-medium text-rose-800 transition-colors dark:border-slate-800 dark:text-rose-400 ${
                  activeIndex === matches.length ? "bg-rose-50 dark:bg-rose-950/40" : ""
                }`}
              >
                <Plus size={13} className="shrink-0" />
                <span className="truncate">
                  {creating ? "Adding…" : `Add “${value.trim()}”`}
                </span>
              </button>
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
