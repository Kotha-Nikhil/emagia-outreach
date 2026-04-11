"use client";

import clsx from "clsx";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";

export function DemoWorkspaceHint({ className }: { className?: string }) {
  if (!isAppDemoEnabled()) return null;
  return (
    <div
      className={clsx(
        "rounded-[var(--radius-md)] border border-[var(--border-light)] bg-[var(--card-amber-light)]/50 px-3 py-2.5 text-[12px] text-[var(--text-secondary)] leading-snug",
        className,
      )}
      role="note"
    >
      <span className="font-semibold text-[var(--text-primary)]">Demo workspace</span>
      {" — "}
      Email and LinkedIn: use <strong className="text-[var(--text-secondary)]">+ sample prospects</strong> next to the List tab (works even if you already have contacts). Other pages: use sample buttons where shown. Production: set{" "}
      <span className="font-mono text-[11px]">NEXT_PUBLIC_APP_DEMO=true</span> and rebuild.
    </div>
  );
}
