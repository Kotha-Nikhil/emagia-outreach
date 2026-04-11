"use client";

import type { CalendlyEvent } from "@/lib/api/agents";
import type { MeetingEnrichmentDTO } from "@/lib/api/meetings";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Video, ChevronRight } from "lucide-react";
import clsx from "clsx";

function formatTimeRange(start: string, end: string) {
  const s = new Date(start);
  const e = new Date(end);
  const t = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  return `${t(s)} – ${t(e)}`;
}

function formatDateRow(start: string) {
  const d = new Date(start);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

function openTasksCount(e: MeetingEnrichmentDTO | undefined) {
  if (!e?.checklistItems?.length) return 0;
  return e.checklistItems.filter((i) => !i.done).length;
}

export function ScheduleTable({
  meetings,
  enrichmentByUri,
  selectedUri,
  onSelect,
  isPastTab,
}: {
  meetings: CalendlyEvent[];
  enrichmentByUri: Map<string, MeetingEnrichmentDTO>;
  selectedUri: string | null;
  onSelect: (m: CalendlyEvent) => void;
  isPastTab: boolean;
}) {
  return (
    <div className="rounded-[var(--radius-xl)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] overflow-hidden border border-[var(--border-subtle)]">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-[var(--border-default)] bg-[var(--bg-input)]/70 text-[var(--text-tertiary)] text-[11px] uppercase tracking-wider">
              <th className="px-4 py-3.5 font-semibold w-[140px]">Time</th>
              <th className="px-4 py-3.5 font-semibold">Meeting</th>
              <th className="px-4 py-3.5 font-semibold min-w-[180px]">Attendee</th>
              <th className="px-4 py-3.5 font-semibold hidden lg:table-cell w-[120px]">Follow-ups</th>
              <th className="px-4 py-3.5 font-semibold text-right w-[140px]"> </th>
            </tr>
          </thead>
          <tbody>
            {meetings.map((m) => {
              const en = enrichmentByUri.get(m.uri);
              const open = openTasksCount(en);
              const join = m.location?.startsWith("http") ? m.location : null;
              return (
                <tr
                  key={m.uri}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(m)}
                  onKeyDown={(ev) => {
                    if (ev.key === "Enter" || ev.key === " ") {
                      ev.preventDefault();
                      onSelect(m);
                    }
                  }}
                  className={clsx(
                    "border-b border-[var(--border-subtle)] cursor-pointer transition-colors hover:bg-[var(--bg-card-hover)]",
                    selectedUri === m.uri && "bg-[var(--accent-primary-light)]/45",
                  )}
                >
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-mono text-[13px] font-medium text-[var(--text-primary)]">
                      {formatTimeRange(m.start_time, m.end_time)}
                    </div>
                    <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">{formatDateRow(m.start_time)}</div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="font-semibold text-[var(--text-primary)]">{m.name}</div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      <Badge variant={m.status === "active" ? "success" : "default"}>{m.status}</Badge>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    {m.invitee_name ? (
                      <div>
                        <div className="text-[var(--text-primary)] font-medium">{m.invitee_name}</div>
                        {m.invitee_email && (
                          <div className="text-xs text-[var(--text-tertiary)] truncate max-w-[200px]">{m.invitee_email}</div>
                        )}
                        {m.invitee_company && (
                          <Badge variant="default" className="mt-1">
                            {m.invitee_company}
                          </Badge>
                        )}
                      </div>
                    ) : (
                      <span className="text-[var(--text-tertiary)]">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-top hidden lg:table-cell">
                    {open > 0 ? (
                      <Badge variant="warning">{open} open</Badge>
                    ) : en?.minutesSummary ? (
                      <Badge variant="success">Logged</Badge>
                    ) : (
                      <span className="text-[var(--text-tertiary)] text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3.5 align-top text-right">
                    <div className="flex items-center justify-end gap-2">
                      {join && !isPastTab && (
                        <a href={join} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                          <Button variant="primary" size="sm" type="button">
                            <Video size={14} /> Join
                          </Button>
                        </a>
                      )}
                      <Button variant="ghost" size="sm" type="button" className="!px-2">
                        <ChevronRight size={18} />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
