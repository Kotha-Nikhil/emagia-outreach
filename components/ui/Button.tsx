"use client";

import * as React from "react";
import clsx from "clsx";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger" | "outline";
  size?: "sm" | "md" | "lg" | "square";
  loading?: boolean;
};

const variantClasses: Record<string, string> = {
  primary:
    "bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-primary-hover)] shadow-[var(--shadow-sm)] hover:shadow-[var(--shadow-md)]",
  secondary:
    "bg-transparent border-[1.5px] border-[var(--border-input)] text-[var(--text-primary)] hover:bg-[var(--bg-input)] hover:border-[var(--text-tertiary)]",
  ghost:
    "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--accent-primary-subtle)] hover:text-[var(--accent-primary)]",
  danger:
    "bg-[var(--danger)] text-white hover:bg-red-600 shadow-[var(--shadow-sm)]",
  outline:
    "bg-transparent border-[1.5px] border-[var(--accent-primary)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary-light)]",
};

const sizeClasses: Record<string, string> = {
  sm: "px-3 py-1.5 text-xs gap-1.5",
  md: "px-4 py-2 text-sm gap-2",
  lg: "px-6 py-3 text-base gap-2",
  square: "w-9 h-9 p-0",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center rounded-[var(--radius-md)] font-medium transition-all duration-200",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] focus-visible:ring-offset-2",
        "disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span className="mr-1 h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
      )}
      {children}
    </button>
  );
}
