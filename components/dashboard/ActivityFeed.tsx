"use client";

import { Mail, Link2, Target, Search, Calendar, Activity } from "lucide-react";

interface ActivityEvent {
  type?: string;
  event_type?: string;
  summary?: string;
  message?: string;
  timestamp?: string;
  created_at?: string;
  [key: string]: unknown;
}

interface ActivityFeedProps {
  events: ActivityEvent[];
}

const TYPE_CONFIG: Record<string, { icon: React.ReactNode; bg: string; text: string }> = {
  email: { icon: <Mail size={12} />, bg: "var(--card-coral-light)", text: "var(--card-coral)" },
  linkedin: { icon: <Link2 size={12} />, bg: "var(--card-green-light)", text: "var(--card-green)" },
  intent: { icon: <Target size={12} />, bg: "var(--card-amber-light)", text: "var(--card-amber)" },
  lead: { icon: <Search size={12} />, bg: "var(--card-blue-light)", text: "var(--card-blue)" },
  meeting: { icon: <Calendar size={12} />, bg: "var(--card-purple-light)", text: "var(--card-purple)" },
  campaign: { icon: <Activity size={12} />, bg: "var(--card-teal-light)", text: "var(--card-teal)" },
};

function getTypeConfig(type: string) {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(TYPE_CONFIG)) {
    if (key.includes(k)) return v;
  }
  return { icon: <Activity size={12} />, bg: "var(--bg-input)", text: "var(--text-secondary)" };
}

function formatTimestamp(ts: string): string {
  try {
    const d = new Date(ts);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return "just now";
    if (diffMin < 60) return `${diffMin}m ago`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `${diffHr}h ago`;
    const diffDay = Math.floor(diffHr / 24);
    if (diffDay < 7) return `${diffDay}d ago`;
    return d.toLocaleDateString();
  } catch {
    return ts;
  }
}

export default function ActivityFeed({ events }: ActivityFeedProps) {
  if (!events.length) {
    return (
      <p className="text-[13px] text-[var(--text-tertiary)]">No recent activity yet.</p>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {events.map((ev, idx) => {
        const eventType = ev.event_type || ev.type || "event";
        const summary = ev.summary || ev.message || "Activity recorded";
        const ts = ev.timestamp || ev.created_at || "";
        const config = getTypeConfig(eventType as string);

        return (
          <div
            key={idx}
            className="flex gap-2.5 items-start p-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--bg-input)] transition-colors"
          >
            <span
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap shrink-0"
              style={{ background: config.bg, color: config.text }}
            >
              {config.icon}
              {eventType as string}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-[13px] text-[var(--text-primary)] leading-snug truncate">
                {summary as string}
              </div>
              {ts && (
                <div className="text-[11px] text-[var(--text-tertiary)] mt-0.5">
                  {formatTimestamp(ts as string)}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
