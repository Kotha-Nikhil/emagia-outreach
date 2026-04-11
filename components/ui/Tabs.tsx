"use client";

import * as React from "react";
import clsx from "clsx";

interface Tab {
  value: string;
  label: string;
  icon?: React.ReactNode;
  count?: number;
}

interface TabsProps {
  tabs: Tab[];
  value: string;
  onChange: (value: string) => void;
  variant?: "underline" | "pill" | "segment";
  className?: string;
}

export function Tabs({ tabs, value, onChange, variant = "pill", className }: TabsProps) {
  if (variant === "underline") {
    return (
      <div className={clsx("flex gap-1 border-b border-[var(--border-light)]", className)}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={clsx(
              "flex items-center gap-2 px-4 py-2.5 text-sm font-medium transition-colors cursor-pointer relative",
              tab.value === value
                ? "text-[var(--accent-primary)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.count !== undefined && (
              <span className={clsx(
                "text-[11px] px-1.5 py-0.5 rounded-full font-semibold",
                tab.value === value
                  ? "bg-[var(--accent-primary-light)] text-[var(--accent-primary)]"
                  : "bg-[var(--bg-input)] text-[var(--text-tertiary)]",
              )}>
                {tab.count}
              </span>
            )}
            {tab.value === value && (
              <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--accent-primary)] rounded-full" />
            )}
          </button>
        ))}
      </div>
    );
  }

  if (variant === "segment") {
    return (
      <div className={clsx("inline-flex p-1 rounded-[var(--radius-md)] bg-[var(--bg-input)]", className)}>
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => onChange(tab.value)}
            className={clsx(
              "flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-[var(--radius-sm)] transition-all duration-200 cursor-pointer",
              tab.value === value
                ? "bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
            )}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={clsx("flex gap-1.5 flex-wrap", className)}>
      {tabs.map((tab) => (
        <button
          key={tab.value}
          onClick={() => onChange(tab.value)}
          className={clsx(
            "flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-all duration-200 cursor-pointer",
            tab.value === value
              ? "bg-[var(--accent-primary)] text-white shadow-[var(--shadow-sm)]"
              : "bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--border-light)] hover:text-[var(--text-primary)]",
          )}
        >
          {tab.icon}
          {tab.label}
          {tab.count !== undefined && (
            <span className={clsx(
              "text-[11px] px-1.5 py-0.5 rounded-full font-semibold",
              tab.value === value
                ? "bg-white/20 text-white"
                : "bg-[var(--bg-card)] text-[var(--text-tertiary)]",
            )}>
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
