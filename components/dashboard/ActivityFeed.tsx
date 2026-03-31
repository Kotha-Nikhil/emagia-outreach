"use client";

interface ActivityEvent {
  type?: string;
  event_type?: string;
  summary?: string;
  message?: string;
  timestamp?: string;
  created_at?: string;
  [key: string]: any;
}

interface ActivityFeedProps {
  events: ActivityEvent[];
}

const TYPE_COLORS: Record<string, { bg: string; text: string }> = {
  email: { bg: "rgba(59, 130, 246, 0.12)", text: "var(--accent-primary)" },
  linkedin: { bg: "rgba(99, 102, 241, 0.12)", text: "var(--info)" },
  intent: { bg: "rgba(245, 158, 11, 0.12)", text: "var(--warning)" },
  lead: { bg: "rgba(16, 185, 129, 0.12)", text: "var(--success)" },
  meeting: { bg: "rgba(139, 92, 246, 0.12)", text: "#8B5CF6" },
  campaign: { bg: "rgba(236, 72, 153, 0.12)", text: "#EC4899" },
};

function getTypeBadgeStyle(type: string): { bg: string; text: string } {
  const key = type.toLowerCase();
  for (const [k, v] of Object.entries(TYPE_COLORS)) {
    if (key.includes(k)) return v;
  }
  return { bg: "var(--accent-subtle)", text: "var(--text-secondary)" };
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
      <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: 0 }}>
        No recent activity yet.
      </p>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {events.map((ev, idx) => {
        const eventType = ev.event_type || ev.type || "event";
        const summary = ev.summary || ev.message || "Activity recorded";
        const ts = ev.timestamp || ev.created_at || "";
        const badge = getTypeBadgeStyle(eventType);

        return (
          <div
            key={idx}
            style={{
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
              padding: "10px 12px",
              borderRadius: 8,
              background: "var(--bg-elevated)",
              transition: "background 0.15s",
            }}
          >
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "3px 8px",
                borderRadius: 10,
                fontSize: 10,
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.04em",
                background: badge.bg,
                color: badge.text,
                whiteSpace: "nowrap",
                flexShrink: 0,
              }}
            >
              {eventType}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  fontSize: 13,
                  color: "var(--text-primary)",
                  lineHeight: 1.4,
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {summary}
              </div>
              {ts && (
                <div
                  style={{
                    fontSize: 11,
                    color: "var(--text-tertiary)",
                    marginTop: 3,
                  }}
                >
                  {formatTimestamp(ts)}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
