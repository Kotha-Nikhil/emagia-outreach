"use client";

interface SystemStatusProps {
  stats: Record<string, any>;
}

interface MetricRow {
  label: string;
  key: string;
  format?: (v: any) => string;
  color?: string;
}

const METRICS: MetricRow[] = [
  { label: "API Status", key: "api_status", format: (v) => v || "Online", color: "var(--success)" },
  { label: "Avg Latency", key: "avg_latency_ms", format: (v) => (v != null ? `${v} ms` : "--") },
  { label: "Uptime", key: "uptime_percent", format: (v) => (v != null ? `${v}%` : "--"), color: "var(--success)" },
  { label: "Errors (24h)", key: "errors_24h", format: (v) => (v != null ? String(v) : "0") },
  { label: "Queue Depth", key: "queue_depth", format: (v) => (v != null ? String(v) : "--") },
  { label: "Last Sync", key: "last_sync", format: (v) => {
    if (!v) return "--";
    try {
      return new Date(v).toLocaleString();
    } catch {
      return String(v);
    }
  }},
];

export default function SystemStatus({ stats }: SystemStatusProps) {
  return (
    <div
      style={{
        background: "var(--bg-tertiary)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 12,
        padding: 24,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 18,
        }}
      >
        <h2
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: "var(--text-primary)",
            margin: 0,
          }}
        >
          System Status
        </h2>
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            fontSize: 12,
            fontWeight: 500,
            color: "var(--success)",
          }}
        >
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "var(--success)",
              display: "inline-block",
            }}
          />
          Operational
        </span>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 12,
        }}
        className="system-status-grid"
      >
        {METRICS.map((metric) => {
          const raw = stats[metric.key];
          const display = metric.format ? metric.format(raw) : (raw ?? "--");
          return (
            <div
              key={metric.key}
              style={{
                padding: "12px 14px",
                borderRadius: 8,
                background: "var(--bg-elevated)",
              }}
            >
              <div
                style={{
                  fontSize: 11,
                  color: "var(--text-tertiary)",
                  marginBottom: 4,
                  fontWeight: 500,
                }}
              >
                {metric.label}
              </div>
              <div
                className="font-mono"
                style={{
                  fontSize: 14,
                  fontWeight: 600,
                  color: metric.color || "var(--text-primary)",
                }}
              >
                {display}
              </div>
            </div>
          );
        })}
      </div>

      <style>{`
        .system-status-grid {
          grid-template-columns: repeat(3, 1fr) !important;
        }
        @media (max-width: 640px) {
          .system-status-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
      `}</style>
    </div>
  );
}
