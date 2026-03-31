"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getDashboardStats, getDashboardActivity } from "@/lib/api/agents";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import SystemStatus from "@/components/dashboard/SystemStatus";

/* ── SVG Icons ── */

const SearchIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="9" cy="9" r="6" />
    <line x1="14" y1="14" x2="18" y2="18" />
  </svg>
);
const MailIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="16" height="12" rx="2" />
    <path d="M2 6l8 5 8-5" />
  </svg>
);
const LinkedInIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="3" height="11" rx="0.5" />
    <circle cx="3.5" cy="3.5" r="1.5" />
    <path d="M8 18V11.5c0-2 1-3 3-3s3 1 3 3V18" />
    <line x1="8" y1="7" x2="8" y2="18" />
  </svg>
);
const SignalIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="17" x2="4" y2="12" />
    <line x1="8" y1="17" x2="8" y2="9" />
    <line x1="12" y1="17" x2="12" y2="6" />
    <line x1="16" y1="17" x2="16" y2="3" />
  </svg>
);
const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="4" width="16" height="14" rx="2" />
    <line x1="2" y1="9" x2="18" y2="9" />
    <line x1="6" y1="2" x2="6" y2="6" />
    <line x1="14" y1="2" x2="14" y2="6" />
  </svg>
);
const ChartIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="4,14 8,8 12,11 16,4" />
    <line x1="4" y1="17" x2="16" y2="17" />
  </svg>
);
const ArrowRightIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="3" y1="8" x2="13" y2="8" />
    <polyline points="9,4 13,8 9,12" />
  </svg>
);

/* ── Stat Card definition ── */

interface StatCardDef {
  key: string;
  label: string;
  icon: React.ReactNode;
  fallback: number;
}

const STAT_CARDS: StatCardDef[] = [
  { key: "leads_discovered", label: "Leads Discovered", icon: <SearchIcon />, fallback: 0 },
  { key: "emails_generated", label: "Emails Generated", icon: <MailIcon />, fallback: 0 },
  { key: "linkedin_messages", label: "LinkedIn Messages", icon: <LinkedInIcon />, fallback: 0 },
  { key: "intent_signals", label: "Intent Signals", icon: <SignalIcon />, fallback: 0 },
  { key: "meetings", label: "Meetings", icon: <CalendarIcon />, fallback: 0 },
  { key: "active_campaigns", label: "Active Campaigns", icon: <ChartIcon />, fallback: 0 },
];

/* ── Pipeline stages ── */

interface PipelineStage {
  label: string;
  key: string;
  color: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  { label: "Prospecting", key: "pipeline_prospecting", color: "var(--accent-primary)" },
  { label: "Contacted", key: "pipeline_contacted", color: "var(--info)" },
  { label: "Qualified", key: "pipeline_qualified", color: "var(--warning)" },
  { label: "Meeting Set", key: "pipeline_meeting_set", color: "var(--success)" },
  { label: "Closed", key: "pipeline_closed", color: "#10B981" },
];

/* ── Quick actions ── */

const QUICK_ACTIONS = [
  { href: "/email", label: "Email Campaign", desc: "Generate and send B2B emails", icon: <MailIcon /> },
  { href: "/linkedin", label: "LinkedIn DM", desc: "Personalized connection messages", icon: <LinkedInIcon /> },
  { href: "/leads", label: "Lead Discovery", desc: "Discover companies and contacts", icon: <SearchIcon /> },
  { href: "/intent", label: "Intent Signals", desc: "Find buying intent signals", icon: <SignalIcon /> },
];

/* ── Skeleton components ── */

function StatSkeleton() {
  return (
    <div
      style={{
        background: "var(--bg-tertiary)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 12,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div className="skeleton" style={{ width: 36, height: 36, borderRadius: 8 }} />
        <div className="skeleton" style={{ width: 60, height: 14, borderRadius: 4 }} />
      </div>
      <div className="skeleton" style={{ width: 80, height: 32, borderRadius: 6 }} />
      <div className="skeleton" style={{ width: 100, height: 12, borderRadius: 4 }} />
    </div>
  );
}

function PipelineSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div className="skeleton" style={{ width: 80, height: 12, borderRadius: 4 }} />
          <div className="skeleton" style={{ flex: 1, height: 20, borderRadius: 4 }} />
          <div className="skeleton" style={{ width: 30, height: 12, borderRadius: 4 }} />
        </div>
      ))}
    </div>
  );
}

function FeedSkeleton() {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div
          key={i}
          style={{
            background: "var(--bg-tertiary)",
            borderRadius: 8,
            padding: 12,
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
          }}
        >
          <div className="skeleton" style={{ width: 48, height: 20, borderRadius: 10, flexShrink: 0 }} />
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
            <div className="skeleton" style={{ width: "80%", height: 12, borderRadius: 4 }} />
            <div className="skeleton" style={{ width: "50%", height: 10, borderRadius: 4 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

/* ── Main component ── */

export function DashboardContent() {
  const [stats, setStats] = useState<Record<string, any> | null>(null);
  const [activity, setActivity] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [s, a] = await Promise.allSettled([getDashboardStats(), getDashboardActivity()]);
        setStats(s.status === "fulfilled" ? s.value : {});
        setActivity(a.status === "fulfilled" ? a.value : []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const getStatValue = (key: string, fallback: number): number => {
    if (!stats) return fallback;
    return stats[key] ?? fallback;
  };

  const pipelineTotal = PIPELINE_STAGES.reduce(
    (sum, stage) => sum + getStatValue(stage.key, 0),
    0,
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
      {/* ── Header ── */}
      <div>
        <h1
          style={{
            fontSize: 28,
            fontWeight: 700,
            color: "var(--text-primary)",
            margin: 0,
            lineHeight: 1.2,
          }}
        >
          Sales Command Center
        </h1>
        <p
          style={{
            fontSize: 14,
            color: "var(--text-secondary)",
            marginTop: 6,
            margin: 0,
            marginBlockStart: 6,
          }}
        >
          AI-powered outreach platform -- monitor performance across all channels.
        </p>
      </div>

      {/* ── Stat Cards Grid (3x2 desktop, stacking mobile) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, 1fr)",
          gap: 16,
        }}
        className="dashboard-stats-grid"
      >
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <StatSkeleton key={i} />)
          : STAT_CARDS.map((card) => {
              const val = getStatValue(card.key, card.fallback);
              return (
                <div
                  key={card.key}
                  style={{
                    background: "var(--bg-tertiary)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 12,
                    padding: 20,
                    display: "flex",
                    flexDirection: "column",
                    gap: 12,
                    transition: "border-color 0.2s",
                  }}
                  onMouseEnter={(e) =>
                    (e.currentTarget.style.borderColor = "var(--border-default)")
                  }
                  onMouseLeave={(e) =>
                    (e.currentTarget.style.borderColor = "var(--border-subtle)")
                  }
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                    }}
                  >
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        background: "var(--accent-subtle)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "var(--accent-primary)",
                      }}
                    >
                      {card.icon}
                    </div>
                  </div>
                  <div
                    className="font-mono"
                    style={{
                      fontSize: 28,
                      fontWeight: 600,
                      color: "var(--text-primary)",
                      lineHeight: 1,
                    }}
                  >
                    {val.toLocaleString()}
                  </div>
                  <div
                    style={{
                      fontSize: 13,
                      color: "var(--text-secondary)",
                      fontWeight: 500,
                    }}
                  >
                    {card.label}
                  </div>
                </div>
              );
            })}
      </div>

      {/* ── Pipeline + Activity Feed (60/40) ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "3fr 2fr",
          gap: 16,
        }}
        className="dashboard-main-grid"
      >
        {/* Pipeline Summary */}
        <div
          style={{
            background: "var(--bg-tertiary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: 24,
          }}
        >
          <h2
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "var(--text-primary)",
              margin: 0,
              marginBottom: 20,
            }}
          >
            Pipeline Summary
          </h2>
          {loading ? (
            <PipelineSkeleton />
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Horizontal bar */}
              {pipelineTotal > 0 && (
                <div
                  style={{
                    display: "flex",
                    height: 28,
                    borderRadius: 6,
                    overflow: "hidden",
                    background: "var(--bg-elevated)",
                  }}
                >
                  {PIPELINE_STAGES.map((stage) => {
                    const val = getStatValue(stage.key, 0);
                    const pct = pipelineTotal > 0 ? (val / pipelineTotal) * 100 : 0;
                    if (pct === 0) return null;
                    return (
                      <div
                        key={stage.key}
                        style={{
                          width: `${pct}%`,
                          background: stage.color,
                          minWidth: pct > 0 ? 4 : 0,
                          transition: "width 0.4s ease",
                        }}
                        title={`${stage.label}: ${val}`}
                      />
                    );
                  })}
                </div>
              )}

              {/* Stage rows */}
              {PIPELINE_STAGES.map((stage) => {
                const val = getStatValue(stage.key, 0);
                const pct = pipelineTotal > 0 ? (val / pipelineTotal) * 100 : 0;
                return (
                  <div
                    key={stage.key}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 12,
                    }}
                  >
                    <div
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 3,
                        background: stage.color,
                        flexShrink: 0,
                      }}
                    />
                    <span
                      style={{
                        fontSize: 13,
                        color: "var(--text-secondary)",
                        width: 100,
                        flexShrink: 0,
                      }}
                    >
                      {stage.label}
                    </span>
                    <div
                      style={{
                        flex: 1,
                        height: 6,
                        borderRadius: 3,
                        background: "var(--bg-elevated)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          height: "100%",
                          width: `${pct}%`,
                          background: stage.color,
                          borderRadius: 3,
                          transition: "width 0.4s ease",
                        }}
                      />
                    </div>
                    <span
                      className="font-mono"
                      style={{
                        fontSize: 13,
                        fontWeight: 500,
                        color: "var(--text-primary)",
                        width: 40,
                        textAlign: "right",
                        flexShrink: 0,
                      }}
                    >
                      {val}
                    </span>
                  </div>
                );
              })}

              {pipelineTotal === 0 && (
                <p style={{ fontSize: 13, color: "var(--text-tertiary)", margin: 0 }}>
                  No pipeline data available yet.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Activity Feed */}
        <div
          style={{
            background: "var(--bg-tertiary)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 12,
            padding: 24,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <h2
            style={{
              fontSize: 16,
              fontWeight: 600,
              color: "var(--text-primary)",
              margin: 0,
              marginBottom: 16,
            }}
          >
            Recent Activity
          </h2>
          <div style={{ flex: 1, overflow: "auto", maxHeight: 400 }}>
            {loading ? <FeedSkeleton /> : <ActivityFeed events={activity ?? []} />}
          </div>
        </div>
      </div>

      {/* ── System Status ── */}
      <SystemStatus stats={stats ?? {}} />

      {/* ── Quick Action Cards ── */}
      <div>
        <h2
          style={{
            fontSize: 16,
            fontWeight: 600,
            color: "var(--text-primary)",
            margin: 0,
            marginBottom: 14,
          }}
        >
          Quick Actions
        </h2>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 14,
          }}
          className="dashboard-actions-grid"
        >
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              style={{
                background: "var(--bg-tertiary)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 12,
                padding: 20,
                textDecoration: "none",
                display: "flex",
                flexDirection: "column",
                gap: 12,
                transition: "border-color 0.2s, background 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--accent-primary)";
                e.currentTarget.style.background = "var(--bg-elevated)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--border-subtle)";
                e.currentTarget.style.background = "var(--bg-tertiary)";
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 8,
                  background: "var(--accent-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--accent-primary)",
                }}
              >
                {action.icon}
              </div>
              <div>
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    marginBottom: 4,
                  }}
                >
                  {action.label}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-tertiary)", lineHeight: 1.4 }}>
                  {action.desc}
                </div>
              </div>
              <div
                style={{
                  marginTop: "auto",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: 12,
                  fontWeight: 500,
                  color: "var(--accent-primary)",
                }}
              >
                Open <ArrowRightIcon />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {error && (
        <p style={{ fontSize: 13, color: "var(--danger)", margin: 0 }}>
          Some data could not be loaded: {error}
        </p>
      )}

      {/* Responsive grid styles injected via a style tag for CSS-only media queries */}
      <style>{`
        .dashboard-stats-grid {
          grid-template-columns: repeat(3, 1fr) !important;
        }
        .dashboard-main-grid {
          grid-template-columns: 3fr 2fr !important;
        }
        .dashboard-actions-grid {
          grid-template-columns: repeat(4, 1fr) !important;
        }
        @media (max-width: 900px) {
          .dashboard-stats-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
          .dashboard-main-grid {
            grid-template-columns: 1fr !important;
          }
          .dashboard-actions-grid {
            grid-template-columns: repeat(2, 1fr) !important;
          }
        }
        @media (max-width: 540px) {
          .dashboard-stats-grid {
            grid-template-columns: 1fr !important;
          }
          .dashboard-actions-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
