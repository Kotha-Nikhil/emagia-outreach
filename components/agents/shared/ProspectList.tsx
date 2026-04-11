"use client";

import { useState } from "react";
import clsx from "clsx";
import { Trash2, Link2 as LinkedinIcon } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import type { SavedProspect } from "@/lib/api/agents";

interface ProspectListProps {
  prospects: SavedProspect[];
  selectedIds: Set<number>;
  onToggle: (id: number) => void;
  onSelectAll: () => void;
  onSelectNone?: () => void;
  onDelete?: (id: number) => void;
  filterField?: "email" | "linkedin";
  disabledWithout?: "email";
}

export function ProspectList({
  prospects,
  selectedIds,
  onToggle,
  onSelectAll,
  onSelectNone,
  onDelete,
  filterField = "email",
  disabledWithout,
}: ProspectListProps) {
  const [filterQuery, setFilterQuery] = useState("");
  const [filterMode, setFilterMode] = useState("any");

  const filtered = prospects.filter((p) => {
    const q = filterQuery.toLowerCase();
    const matches = !q || [p.name, p.company, p.title, p.email].some((x) => x?.toLowerCase().includes(q));
    if (filterMode === "any") return matches;
    const has = filterField === "email" ? !!p.email : !!p.linkedin_url;
    return matches && (filterMode === "yes" ? has : !has);
  });

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-tertiary)]">
        <span>{selectedIds.size} selected</span>
        <button onClick={onSelectAll} className="text-[var(--accent-primary)] hover:underline cursor-pointer bg-transparent border-none text-[11px]">
          All
        </button>
        {onSelectNone && (
          <button onClick={onSelectNone} className="text-[var(--text-tertiary)] hover:underline cursor-pointer bg-transparent border-none text-[11px]">
            None
          </button>
        )}
        <div className="ml-auto flex items-center gap-2">
          <Input
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
            placeholder="Filter..."
            className="!h-7 !text-[11px] !w-28"
          />
          <Select
            options={[
              { value: "any", label: `Any ${filterField}` },
              { value: "yes", label: `Has ${filterField}` },
              { value: "no", label: `No ${filterField}` },
            ]}
            value={filterMode}
            onChange={setFilterMode}
            className="!min-w-[100px]"
          />
        </div>
      </div>
      <div className="rounded-[var(--radius-md)] border border-[var(--border-light)] max-h-[200px] overflow-y-auto">
        {filtered.length === 0 && (
          <div className="text-center py-6 text-[13px] text-[var(--text-tertiary)]">No prospects found.</div>
        )}
        {filtered.map((p) => {
          const disabled = disabledWithout === "email" && !p.email;
          return (
            <div
              key={p.id}
              onClick={() => !disabled && onToggle(p.id)}
              className={clsx(
                "flex items-center gap-2.5 px-3 py-2 border-b border-[var(--border-light)] last:border-b-0 transition-colors",
                disabled ? "opacity-50 cursor-default" : "cursor-pointer hover:bg-[var(--bg-input)]",
                selectedIds.has(p.id) && "bg-[var(--accent-primary-subtle)]",
              )}
            >
              <input
                type="checkbox"
                checked={selectedIds.has(p.id)}
                disabled={disabled}
                readOnly
                className="accent-[var(--accent-primary)]"
              />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{p.name}</div>
                <div className="text-[11px] text-[var(--text-tertiary)] truncate">
                  {p.email || [p.title, p.company].filter(Boolean).join(" @ ") || "No details"}
                </div>
              </div>
              {p.linkedin_url && <LinkedinIcon size={14} className="text-[var(--accent-primary)] shrink-0" />}
              {onDelete && (
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(p.id); }}
                  className="text-[var(--text-tertiary)] hover:text-[var(--danger)] transition-colors cursor-pointer bg-transparent border-none p-0.5"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
