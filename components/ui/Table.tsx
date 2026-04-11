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
    <div className="overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-card)] shadow-[var(--shadow-card)]">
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

export function TableHead({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <thead
      className={clsx("bg-[var(--bg-input)] text-[var(--text-secondary)]", className)}
      {...props}
    />
  );
}

export function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return (
    <tbody
      className={clsx("divide-y divide-[var(--border-light)]", className)}
      {...props}
    />
  );
}

export function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={clsx("transition-colors hover:bg-[#F8F9FC]", className)}
      {...props}
    />
  );
}

export function TableHeaderCell({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={clsx(
        "px-4 py-3 text-left font-semibold uppercase tracking-wide text-[11px] text-[var(--text-secondary)]",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return (
    <td
      className={clsx("px-4 py-3 align-middle text-[var(--text-primary)]", className)}
      {...props}
    />
  );
}
