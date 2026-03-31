"use client";

import clsx from "clsx";
import React from "react";

type BadgeProps = {
  children: React.ReactNode;
  variant?: "default" | "success" | "warning" | "danger" | "info";
  className?: string;
};

const variantStyles: Record<NonNullable<BadgeProps["variant"]>, React.CSSProperties> = {
  default: {
    background: "var(--accent-subtle)",
    color: "var(--accent-primary)",
    border: "1px solid rgba(59, 130, 246, 0.2)",
  },
  success: {
    background: "rgba(16, 185, 129, 0.1)",
    color: "var(--success)",
    border: "1px solid rgba(16, 185, 129, 0.2)",
  },
  warning: {
    background: "rgba(245, 158, 11, 0.1)",
    color: "var(--warning)",
    border: "1px solid rgba(245, 158, 11, 0.2)",
  },
  danger: {
    background: "rgba(239, 68, 68, 0.1)",
    color: "var(--danger)",
    border: "1px solid rgba(239, 68, 68, 0.2)",
  },
  info: {
    background: "rgba(99, 102, 241, 0.1)",
    color: "var(--info)",
    border: "1px solid rgba(99, 102, 241, 0.2)",
  },
};

export function Badge({ children, variant = "default", className }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium",
        className,
      )}
      style={variantStyles[variant]}
    >
      {children}
    </span>
  );
}
