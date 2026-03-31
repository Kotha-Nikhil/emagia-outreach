"use client";

import clsx from "clsx";
import React from "react";

type Density = "comfortable" | "compact";

type TableProps = React.HTMLAttributes<HTMLTableElement> & {
  density?: Density;
};

const densityMap: Record<Density, string> = {
  comfortable: "text-sm",
  compact: "text-xs",
};

export function Table({ className, density = "comfortable", ...props }: TableProps) {
  return (
    <div
      className="overflow-hidden rounded-xl"
      style={{ border: "1px solid var(--border-subtle)", background: "var(--bg-secondary)" }}
    >
      <div className="overflow-x-auto">
        <table
          className={clsx(
            "w-full border-collapse whitespace-nowrap",
            densityMap[density],
            className,
          )}
          {...props}
        />
      </div>
    </div>
  );
}

export function TableHead({ className, style, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={clsx(className)}
      style={{ background: "var(--bg-secondary)", color: "var(--text-secondary)", ...style }}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody
      className={clsx(className)}
      style={{ borderTop: "1px solid var(--border-subtle)" }}
      {...props}
    />
  );
}

export function TableRow({ className, style, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={clsx("transition-colors", className)}
      style={{
        borderBottom: "1px solid var(--border-subtle)",
        ...style,
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "var(--bg-tertiary)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "";
      }}
      {...props}
    />
  );
}

export function TableHeaderCell({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={clsx("px-4 py-3 text-left font-semibold uppercase tracking-wide text-[11px]", className)}
      style={{ color: "var(--text-secondary)" }}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={clsx("px-4 py-3 align-middle", className)}
      style={{ color: "var(--text-primary)" }}
      {...props}
    />
  );
}
