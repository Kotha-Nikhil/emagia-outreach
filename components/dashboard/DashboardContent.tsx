"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { getDashboardStats, getDashboardActivity } from "@/lib/api/agents";
import { DemoWorkspaceHint } from "@/components/demo/DemoWorkspaceHint";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import { mergeDashboardStats, withDemoActivity } from "@/lib/demo/workspace-samples";
import ActivityFeed from "@/components/dashboard/ActivityFeed";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import {
  Search, Mail, Link2, Target, Calendar, TrendingUp, ArrowRight,
} from "lucide-react";

interface StatCardDef {
  key: string;
  label: string;
  icon: React.ReactNode;
  bg: string;
  fallback: number;
}

const STAT_CARDS: StatCardDef[] = [
  { key: "leads_discovered", label: "Leads Discovered", icon: <Search size={22} />, bg: "var(--card-blue)", fallback: 0 },
  { key: "emails_generated", label: "Emails Generated", icon: <Mail size={22} />, bg: "var(--card-coral)", fallback: 0 },
  { key: "linkedin_messages_generated", label: "LinkedIn Messages", icon: <Link2 size={22} />, bg: "var(--card-green)", fallback: 0 },
  { key: "meetings_scheduled", label: "Meetings", icon: <Calendar size={22} />, bg: "var(--card-purple)", fallback: 0 },
  { key: "intent_signals_found", label: "Intent Signals", icon: <Target size={22} />, bg: "var(--card-amber)", fallback: 0 },
  { key: "active_campaigns", label: "Active Campaigns", icon: <TrendingUp size={22} />, bg: "var(--card-teal)", fallback: 0 },
];

interface PipelineStage {
  label: string;
  key: string;
  color: string;
}

const PIPELINE_STAGES: PipelineStage[] = [
  { label: "Prospecting", key: "pipeline_prospecting", color: "var(--card-blue)" },
  { label: "Contacted", key: "pipeline_contacted", color: "var(--card-coral)" },
  { label: "Qualified", key: "pipeline_qualified", color: "var(--card-amber)" },
  { label: "Meeting Set", key: "pipeline_meeting_set", color: "var(--card-green)" },
  { label: "Closed", key: "pipeline_closed", color: "var(--card-teal)" },
];

const QUICK_ACTIONS = [
  { href: "/email", label: "Email Campaign", desc: "Generate and send B2B emails", icon: <Mail size={20} />, color: "var(--card-coral)" },
  { href: "/linkedin", label: "LinkedIn DM", desc: "Personalized connection messages", icon: <Link2 size={20} />, color: "var(--card-green)" },
  { href: "/leads", label: "Lead Discovery", desc: "Discover companies and contacts", icon: <Search size={20} />, color: "var(--card-blue)" },
  { href: "/intent", label: "Intent Signals", desc: "Find buying intent signals", icon: <Target size={20} />, color: "var(--card-amber)" },
];

function CountUp({ target, duration = 800 }: { target: number; duration?: number }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<number | null>(null);

  useEffect(() => {
    if (ref.current != null) cancelAnimationFrame(ref.current);
    if (target === 0) {
      const id = requestAnimationFrame(() => setDisplay(0));
      ref.current = id;
      return () => cancelAnimationFrame(id);
    }
    const start = performance.now();
    function tick(now: number) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) ref.current = requestAnimationFrame(tick);
      else ref.current = null;
    }
    ref.current = requestAnimationFrame(tick);
    return () => {
      if (ref.current != null) cancelAnimationFrame(ref.current);
    };
  }, [target, duration]);

  return <>{display.toLocaleString()}</>;
}

function StatSkeleton() {
  return (
    <div className="rounded-[var(--radius-xl)] p-6 bg-[var(--bg-input)] flex flex-col gap-3">
      <Skeleton width={40} height={40} className="rounded-full" />
      <Skeleton width={80} height={32} />
      <Skeleton width={100} height={14} />
    </div>
  );
}

export function DashboardContent() {
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [activity, setActivity] = useState<Record<string, unknown>[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [s, a] = await Promise.allSettled([getDashboardStats(), getDashboardActivity()]);
        setStats(s.status === "fulfilled" ? s.value : {});
        setActivity(a.status === "fulfilled" ? a.value : []);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const effectiveStats = useMemo(() => {
    if (!stats) return null;
    if (!isAppDemoEnabled()) return stats;
    return mergeDashboardStats(stats) ?? stats;
  }, [stats]);

  const effectiveActivity = useMemo(() => {
    const list = activity ?? [];
    if (!isAppDemoEnabled()) return list;
    return withDemoActivity(list);
  }, [activity]);

  const getStatValue = (key: string, fallback: number): number => {
    const s = effectiveStats ?? stats;
    if (!s) return fallback;
    return (s[key] as number) ?? fallback;
  };

  const pipelineTotal = PIPELINE_STAGES.reduce(
    (sum, stage) => sum + getStatValue(stage.key, 0),
    0,
  );

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });

  return (
    <div className="page-enter flex flex-col gap-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-[28px] font-bold text-[var(--text-primary)] leading-tight">
          Welcome back
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">{today}</p>
        <DemoWorkspaceHint className="mt-3 max-w-2xl" />
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {loading
          ? Array.from({ length: 6 }).map((_, i) => <StatSkeleton key={i} />)
          : STAT_CARDS.map((card) => {
              const val = getStatValue(card.key, card.fallback);
              return (
                <div
                  key={card.key}
                  className="rounded-[var(--radius-xl)] p-6 flex flex-col gap-3 text-white transition-all duration-250 hover:-translate-y-0.5 hover:shadow-[var(--shadow-lg)]"
                  style={{ background: card.bg }}
                >
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center">
                    {card.icon}
                  </div>
                  <div className="font-mono text-[32px] font-bold leading-none">
                    <CountUp target={val} />
                  </div>
                  <div className="text-sm opacity-80 font-medium">{card.label}</div>
                </div>
              );
            })}
      </div>

      {!loading && (
        <p className="text-[12px] text-[var(--text-tertiary)] leading-relaxed max-w-4xl -mt-1">
          <span className="font-medium text-[var(--text-secondary)]">Active campaigns</span> is the number of{" "}
          <span className="text-[var(--text-secondary)]">active</span> outreach campaigns stored in the agents service database—not the email drafts list in this app.
          It stays at zero until those records exist.{" "}
          {isAppDemoEnabled() && (
            <span className="text-[var(--text-secondary)]">
              With demo workspace on, any metric that is still zero is shown with a sample value; non-zero numbers from your environment are left as-is.
            </span>
          )}
        </p>
      )}

      {/* Pipeline + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-4">
        {/* Pipeline */}
        <Card hover={false}>
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-5">
            Pipeline Summary
          </h2>
          {loading ? (
            <div className="flex flex-col gap-4">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton width={80} height={12} />
                  <Skeleton className="flex-1" height={20} />
                  <Skeleton width={30} height={12} />
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {pipelineTotal > 0 && (
                <div className="flex h-7 rounded-[var(--radius-sm)] overflow-hidden bg-[var(--bg-input)]">
                  {PIPELINE_STAGES.map((stage) => {
                    const val = getStatValue(stage.key, 0);
                    const pct = pipelineTotal > 0 ? (val / pipelineTotal) * 100 : 0;
                    if (pct === 0) return null;
                    return (
                      <div
                        key={stage.key}
                        className="transition-all duration-400"
                        style={{ width: `${pct}%`, background: stage.color, minWidth: pct > 0 ? 4 : 0 }}
                        title={`${stage.label}: ${val}`}
                      />
                    );
                  })}
                </div>
              )}
              {PIPELINE_STAGES.map((stage) => {
                const val = getStatValue(stage.key, 0);
                const pct = pipelineTotal > 0 ? (val / pipelineTotal) * 100 : 0;
                return (
                  <div key={stage.key} className="flex items-center gap-3">
                    <div className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ background: stage.color }} />
                    <span className="text-[13px] text-[var(--text-secondary)] w-24 shrink-0">{stage.label}</span>
                    <div className="flex-1 h-1.5 rounded-full bg-[var(--bg-input)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-400"
                        style={{ width: `${pct}%`, background: stage.color }}
                      />
                    </div>
                    <span className="font-mono text-[13px] font-medium text-[var(--text-primary)] w-10 text-right shrink-0">
                      {val}
                    </span>
                  </div>
                );
              })}
              {pipelineTotal === 0 && (
                <p className="text-[13px] text-[var(--text-tertiary)]">No pipeline data available yet.</p>
              )}
            </div>
          )}
        </Card>

        {/* Activity Feed */}
        <Card hover={false} className="flex flex-col">
          <h2 className="text-base font-semibold text-[var(--text-primary)] mb-4">Recent Activity</h2>
          <div className="flex-1 overflow-auto max-h-[400px]">
            {loading ? (
              <div className="flex flex-col gap-2">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex gap-2.5 items-start p-2.5">
                    <Skeleton width={48} height={20} className="rounded-full" />
                    <div className="flex-1 flex flex-col gap-1.5">
                      <Skeleton className="w-4/5" height={12} />
                      <Skeleton className="w-1/2" height={10} />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <ActivityFeed events={effectiveActivity} />
            )}
          </div>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-base font-semibold text-[var(--text-primary)] mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group bg-[var(--bg-card)] rounded-[var(--radius-lg)] p-5 no-underline flex flex-col gap-3 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 transition-all duration-250"
              style={{ borderLeft: `4px solid ${action.color}` }}
            >
              <div className="w-9 h-9 rounded-[var(--radius-sm)] flex items-center justify-center" style={{ background: action.color, color: "white" }}>
                {action.icon}
              </div>
              <div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mb-1">{action.label}</div>
                <div className="text-xs text-[var(--text-tertiary)] leading-relaxed">{action.desc}</div>
              </div>
              <div className="mt-auto flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] group-hover:gap-2 transition-all">
                Open <ArrowRight size={14} />
              </div>
            </Link>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-[13px] text-[var(--danger)]">Some data could not be loaded: {error}</p>
      )}
    </div>
  );
}
