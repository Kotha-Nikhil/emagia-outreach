"use client";

import * as React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Check, ChevronDown } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  label?: string;
  error?: string;
  className?: string;
  disabled?: boolean;
}

export function Select({
  options,
  value,
  onChange,
  placeholder = "Select...",
  label,
  error,
  className,
  disabled,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const selected = options.find((o) => o.value === value);

  const handleSelect = useCallback(
    (val: string) => {
      onChange?.(val);
      setOpen(false);
    },
    [onChange],
  );

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  return (
    <div className={clsx("flex flex-col gap-1.5", className)} ref={ref}>
      {label && (
        <label className="text-sm font-medium text-[var(--text-primary)]">{label}</label>
      )}
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((p) => !p)}
          className={clsx(
            "flex h-10 w-full items-center justify-between rounded-[var(--radius-md)] px-3 text-sm",
            "bg-[var(--bg-input)] border border-transparent cursor-pointer",
            "transition-all duration-200",
            "focus-visible:outline-none focus-visible:border-[var(--border-input-focus)] focus-visible:ring-3 focus-visible:ring-[var(--accent-primary-subtle)]",
            open && "border-[var(--border-input-focus)] ring-3 ring-[var(--accent-primary-subtle)]",
            error && "border-[var(--danger)]",
            disabled && "opacity-50 cursor-not-allowed",
          )}
        >
          <span className={selected ? "text-[var(--text-primary)]" : "text-[var(--text-tertiary)]"}>
            {selected?.label || placeholder}
          </span>
          <ChevronDown
            size={16}
            className={clsx(
              "text-[var(--text-tertiary)] transition-transform duration-200",
              open && "rotate-180",
            )}
          />
        </button>

        {open && (
          <ul
            ref={listRef}
            className={clsx(
              "absolute z-50 mt-1 w-full max-h-60 overflow-auto",
              "rounded-[var(--radius-md)] bg-[var(--bg-card)] shadow-[var(--shadow-lg)]",
              "border border-[var(--border-light)] py-1",
              "animate-[fadeInUp_0.15s_ease-out]",
            )}
          >
            {options.map((opt) => (
              <li
                key={opt.value}
                onClick={() => handleSelect(opt.value)}
                className={clsx(
                  "flex items-center justify-between px-3 h-10 cursor-pointer text-sm transition-colors",
                  opt.value === value
                    ? "bg-[var(--accent-primary-light)] text-[var(--accent-primary)] font-medium"
                    : "text-[var(--text-primary)] hover:bg-[var(--bg-input)]",
                )}
              >
                {opt.label}
                {opt.value === value && <Check size={16} />}
              </li>
            ))}
            {options.length === 0 && (
              <li className="px-3 py-2 text-sm text-[var(--text-tertiary)]">No options</li>
            )}
          </ul>
        )}
      </div>
      {error && <p className="text-xs text-[var(--danger)]">{error}</p>}
    </div>
  );
}
