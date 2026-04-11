"use client";

import * as React from "react";
import clsx from "clsx";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
  error?: string;
  prefix?: React.ReactNode;
  suffix?: React.ReactNode;
};

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  function Input({ className, label, error, prefix, suffix, id, ...props }, ref) {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label htmlFor={inputId} className="text-sm font-medium text-[var(--text-primary)]">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-3 text-[var(--text-tertiary)]">{prefix}</span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={clsx(
              "flex h-10 w-full rounded-[var(--radius-md)] px-3 py-2 text-sm",
              "bg-[var(--bg-input)] border border-transparent text-[var(--text-primary)]",
              "placeholder:text-[var(--text-tertiary)]",
              "transition-all duration-200",
              "focus-visible:outline-none focus-visible:border-[var(--border-input-focus)] focus-visible:ring-3 focus-visible:ring-[var(--accent-primary-subtle)]",
              error && "border-[var(--danger)] focus-visible:border-[var(--danger)] focus-visible:ring-[var(--danger-light)]",
              prefix && "pl-10",
              suffix && "pr-10",
              className,
            )}
            {...props}
          />
          {suffix && (
            <span className="absolute right-3 text-[var(--text-tertiary)]">{suffix}</span>
          )}
        </div>
        {error && (
          <p className="text-xs text-[var(--danger)]">{error}</p>
        )}
      </div>
    );
  },
);
