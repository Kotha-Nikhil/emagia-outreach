"use client";

import * as React from "react";
import clsx from "clsx";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
};

const sizeStyles: Record<string, string> = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading,
  children,
  disabled,
  style,
  ...props
}: ButtonProps) {
  const variantStyles: Record<string, React.CSSProperties> = {
    primary: {
      background: "var(--gradient-accent)",
      color: "#fff",
      border: "none",
    },
    secondary: {
      background: "transparent",
      border: "1px solid var(--border-default)",
      color: "var(--text-primary)",
    },
    ghost: {
      background: "transparent",
      border: "none",
      color: "var(--text-secondary)",
    },
    danger: {
      background: "var(--danger)",
      color: "#fff",
      border: "none",
    },
  };

  return (
    <button
      className={clsx(
        "inline-flex items-center justify-center rounded-lg font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer",
        sizeStyles[size],
        variant === "ghost" && "hover:opacity-80",
        className,
      )}
      style={{
        ...variantStyles[variant],
        focusVisibleRingColor: "var(--border-focus)",
        ...style,
      }}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <span
          className="mr-2 h-4 w-4 animate-spin rounded-full border-2"
          style={{
            borderColor: "rgba(255,255,255,0.3)",
            borderTopColor: "#fff",
          }}
        />
      )}
      {children}
    </button>
  );
}
