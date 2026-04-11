"use client";

import { useState, useEffect, useCallback } from "react";
import {
  getCalendlyStatus,
  getCalendlyEventTypes,
  getUpcomingMeetings,
  getPastMeetings,
  getMeetingStats,
  type CalendlyStatus,
  type CalendlyEvent,
  type CalendlyEventType,
  type MeetingStats,
} from "@/lib/api/agents";
import {
  fetchMeetingEnrichmentsBatch,
  upsertMeetingEnrichment,
  type MeetingEnrichmentDTO,
} from "@/lib/api/meetings";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Tabs } from "@/components/ui/Tabs";
import { Skeleton } from "@/components/ui/Skeleton";
import { Calendar, RefreshCw, ExternalLink } from "lucide-react";
import { ScheduleTable } from "./ScheduleTable";
import { LiveMeetingPanel } from "./LiveMeetingPanel";
import { CompletedMeetingPanel } from "./CompletedMeetingPanel";
import { IntegrationsComingSoon } from "./IntegrationsComingSoon";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import { buildDemoMeetingLists, demoCalendlyUser } from "./demoMeetings";
import { useToast } from "@/components/ui/Toaster";

/** Sample meetings button: on in development, or set NEXT_PUBLIC_MEETINGS_UI_DEMO=true (set to "false" to hide in dev). */
const SHOW_SAMPLE_MEETINGS_CTA =
  process.env.NEXT_PUBLIC_MEETINGS_UI_DEMO === "true" ||
  (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_MEETINGS_UI_DEMO !== "false");

function StatPill({ label, value, bg, color }: { label: string; value: number; bg: string; color: string }) {
  return (
    <div className="flex-1 min-w-[140px] px-5 py-4 rounded-[var(--radius-lg)]" style={{ background: bg }}>
      <div className="text-[28px] font-bold font-mono leading-none" style={{ color }}>
        {value}
      </div>
      <div className="text-xs text-[var(--text-tertiary)] mt-1.5">{label}</div>
    </div>
  );
}

function isPastMeeting(m: CalendlyEvent): boolean {
  return new Date(m.end_time) < new Date();
}

export function MeetingsHub() {
  const toast = useToast();
  const [calendlyStatus, setCalendlyStatus] = useState<CalendlyStatus | null>(null);
  const [eventTypes, setEventTypes] = useState<CalendlyEventType[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<CalendlyEvent[]>([]);
  const [pastMeetings, setPastMeetings] = useState<CalendlyEvent[]>([]);
  const [stats, setStats] = useState<MeetingStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<"upcoming" | "past">("upcoming");
  const [enrichmentByUri, setEnrichmentByUri] = useState<Map<string, MeetingEnrichmentDTO>>(new Map());
  const [detail, setDetail] = useState<{
    meeting: CalendlyEvent;
    enrichment: MeetingEnrichmentDTO;
  } | null>(null);
  const [opening, setOpening] = useState(false);
  const [demoMode, setDemoMode] = useState(false);
  /** Sample schedule shown because every Calendly agents call failed while app demo is on */
  const [agentsUnreachableDemoFallback, setAgentsUnreachableDemoFallback] = useState(false);

  const applyDemoMeetingState = useCallback((statusMessage = "Sample meetings (no Calendly API)") => {
    const { upcoming, past } = buildDemoMeetingLists();
    setCalendlyStatus({
      connected: true,
      user: demoCalendlyUser(),
      message: statusMessage,
    });
    setEventTypes([]);
    setUpcomingMeetings(upcoming);
    setPastMeetings(past);
    setStats({
      today_count: 1,
      this_week_count: upcoming.length + past.length,
      upcoming_count: upcoming.length,
      past_30_days_count: past.length,
    });
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    if (demoMode) {
      setAgentsUnreachableDemoFallback(false);
      applyDemoMeetingState();
      const { upcoming, past } = buildDemoMeetingLists();
      const uris = [...upcoming, ...past].map((m) => m.uri);
      try {
        const batch = await fetchMeetingEnrichmentsBatch(uris);
        setEnrichmentByUri(batch);
      } catch {
        setEnrichmentByUri(new Map());
      }
      setLoading(false);
      return;
    }

    const settled = await Promise.allSettled([
      getCalendlyStatus(),
      getCalendlyEventTypes(),
      getUpcomingMeetings(30),
      getPastMeetings(30),
      getMeetingStats(),
    ]);

    const disconnected: CalendlyStatus = {
      connected: false,
      message: "Could not load Calendly — check agents API and credentials.",
    };

    const [st, ty, up, pa, ms] = settled;
    const status = st.status === "fulfilled" ? st.value : disconnected;
    const types = ty.status === "fulfilled" ? ty.value : [];
    const upcoming = up.status === "fulfilled" ? up.value : [];
    const past = pa.status === "fulfilled" ? pa.value : [];
    const meetingStats = ms.status === "fulfilled" ? ms.value : null;

    const allFailed = settled.every((r) => r.status === "rejected");

    if (allFailed && isAppDemoEnabled()) {
      setAgentsUnreachableDemoFallback(true);
      applyDemoMeetingState("Sample meetings — agents API unreachable");
      const { upcoming: u, past: p } = buildDemoMeetingLists();
      const uris = [...u, ...p].map((m) => m.uri);
      try {
        const batch = await fetchMeetingEnrichmentsBatch(uris);
        setEnrichmentByUri(batch);
      } catch {
        setEnrichmentByUri(new Map());
      }
      setLoading(false);
      return;
    }

    setAgentsUnreachableDemoFallback(false);
    setCalendlyStatus(status);
    setEventTypes(types);
    setUpcomingMeetings(upcoming);
    setPastMeetings(past);
    setStats(meetingStats);

    const uris = [...upcoming, ...past].map((m) => m.uri);
    const unique = [...new Set(uris)];
    try {
      const batch = await fetchMeetingEnrichmentsBatch(unique);
      setEnrichmentByUri(batch);
    } catch {
      setEnrichmentByUri(new Map());
    }
    setLoading(false);
  }, [demoMode, applyDemoMeetingState]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const mergeEnrichment = useCallback((e: MeetingEnrichmentDTO) => {
    setEnrichmentByUri((prev) => {
      const next = new Map(prev);
      next.set(e.calendlyEventUri, e);
      return next;
    });
    setDetail((d) =>
      d && d.meeting.uri === e.calendlyEventUri ? { meeting: d.meeting, enrichment: e } : d,
    );
  }, []);

  const openMeeting = async (m: CalendlyEvent) => {
    setOpening(true);
    try {
      const map = await fetchMeetingEnrichmentsBatch([m.uri]);
      let row = map.get(m.uri);
      if (!row) {
        row = await upsertMeetingEnrichment({
          calendlyEventUri: m.uri,
          startTime: m.start_time,
          endTime: m.end_time,
          inviteeEmail: m.invitee_email ?? null,
          inviteeName: m.invitee_name ?? null,
          inviteeCompany: m.invitee_company ?? null,
        });
      }
      mergeEnrichment(row);
      setDetail({ meeting: m, enrichment: row });
    } catch (err) {
      toast({
        title: "Could not open meeting workspace",
        description: err instanceof Error ? err.message : "Sign in required?",
        variant: "error",
      });
      setDetail(null);
    } finally {
      setOpening(false);
    }
  };

  const meetings = activeView === "upcoming" ? upcomingMeetings : pastMeetings;
  const detailIsCompleted = detail ? isPastMeeting(detail.meeting) : false;
  const showMeetingsShell = demoMode || Boolean(calendlyStatus?.connected);

  return (
    <div className="page-enter flex flex-col gap-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Meetings</h1>
          <p className="text-sm text-[var(--text-tertiary)] mt-1">
            My schedule — live notes and shared follow-ups for your workspace
          </p>
          <p className="text-xs text-[var(--text-tertiary)] mt-1 font-medium">
            {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </p>
        </div>
        {showMeetingsShell && calendlyStatus?.user && (
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-[var(--card-purple-light)] text-[var(--card-purple)] text-sm font-medium">
            <span className="w-2 h-2 rounded-full bg-[var(--card-purple)]" />
            {calendlyStatus.user.name}
            <a
              href={calendlyStatus.user.scheduling_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] text-[var(--text-tertiary)] hover:underline ml-1"
            >
              Booking Page
            </a>
          </div>
        )}
      </div>

      {demoMode && (
        <Card hover={false} className="!p-4 bg-[var(--card-amber-light)] border-[var(--card-amber)]/25">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-primary)]">
              <strong>Sample mode</strong> — meetings are fake data for UI practice. Your workspace can still save notes and tasks to the database.
            </p>
            <Button variant="outline" size="sm" type="button" onClick={() => setDemoMode(false)}>
              Exit sample mode
            </Button>
          </div>
        </Card>
      )}

      {agentsUnreachableDemoFallback && !demoMode && (
        <Card hover={false} className="!p-4 bg-[var(--card-blue-light)] border-[var(--card-blue)]/20">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--text-primary)]">
              <strong>Agents API unreachable</strong> — showing a sample schedule so you can try the UI. Start{" "}
              <code className="text-xs bg-[var(--bg-input)] px-1 rounded">npm run agents:dev</code> for live Calendly data.
            </p>
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => {
                setAgentsUnreachableDemoFallback(false);
                setCalendlyStatus({
                  connected: false,
                  message: "Dismissed sample schedule — connect Calendly or start the agents API.",
                });
                setEventTypes([]);
                setUpcomingMeetings([]);
                setPastMeetings([]);
                setStats(null);
                setEnrichmentByUri(new Map());
              }}
            >
              Dismiss sample schedule
            </Button>
          </div>
        </Card>
      )}

      {stats && (
        <div className="flex gap-3 flex-wrap">
          <StatPill label="Meetings Today" value={stats.today_count} bg="var(--card-purple-light)" color="var(--card-purple)" />
          <StatPill label="This Week" value={stats.this_week_count} bg="var(--card-blue-light)" color="var(--card-blue)" />
          <StatPill label="Upcoming" value={stats.upcoming_count} bg="var(--success-light)" color="var(--success)" />
          <StatPill label="Completed (30d)" value={stats.past_30_days_count} bg="var(--card-amber-light)" color="var(--card-amber)" />
        </div>
      )}

      {loading && (
        <div className="flex flex-col gap-2">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height={72} className="rounded-[var(--radius-lg)]" />
          ))}
        </div>
      )}

      {!showMeetingsShell && !loading && (
        <>
          <EmptyState
            icon={Calendar}
            title="Connect Calendly"
            description="Add your Calendly credentials to your environment file to sync meetings. Set CALENDLY_ACCESS_TOKEN and CALENDLY_USER_URI in your .env file."
          />
          {SHOW_SAMPLE_MEETINGS_CTA && (
            <Card hover={false} className="!p-5">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">Explore without Calendly</h3>
              <p className="text-sm text-[var(--text-secondary)] mt-2 leading-relaxed">
                Load sample meetings to try the schedule table, live notes, completed view, checklist, and AI-style minutes. Sample rows auto-fill a demo transcript and short notes (you can edit). You still need to be logged in; data saves to your workspace DB. No Calendly or OpenAI keys required (minutes use the built-in demo generator).
              </p>
              <Button variant="primary" size="sm" className="mt-3" type="button" onClick={() => setDemoMode(true)}>
                Load sample meetings
              </Button>
            </Card>
          )}
        </>
      )}

      {showMeetingsShell && !loading && (
        <>
          {!demoMode && eventTypes.length > 0 && (
            <Card hover={false}>
              <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Booking Links</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {eventTypes.map((et) => (
                  <a
                    key={et.uri}
                    href={et.scheduling_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2.5 px-3.5 py-3 rounded-[var(--radius-md)] bg-[var(--bg-input)] hover:bg-[var(--bg-card-hover)] transition-colors no-underline"
                  >
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: et.color || "#8b5cf6" }} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-[var(--text-primary)] truncate">{et.name}</div>
                      <div className="text-[11px] text-[var(--text-tertiary)]">{et.duration_minutes} min</div>
                    </div>
                    <ExternalLink size={14} className="text-[var(--text-tertiary)] shrink-0" />
                  </a>
                ))}
              </div>
            </Card>
          )}

          {detail && !opening ? (
            detailIsCompleted ? (
              <CompletedMeetingPanel
                meeting={detail.meeting}
                enrichment={detail.enrichment}
                onBack={() => setDetail(null)}
                onMerge={mergeEnrichment}
              />
            ) : (
              <LiveMeetingPanel
                meeting={detail.meeting}
                enrichment={detail.enrichment}
                onBack={() => setDetail(null)}
                onMerge={mergeEnrichment}
              />
            )
          ) : opening ? (
            <div className="py-12 flex justify-center">
              <Skeleton height={200} className="w-full max-w-2xl rounded-[var(--radius-xl)]" />
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between flex-wrap gap-2">
                <Tabs
                  tabs={[
                    { value: "upcoming", label: `Upcoming (${upcomingMeetings.length})` },
                    { value: "past", label: `Past (${pastMeetings.length})` },
                  ]}
                  value={activeView}
                  onChange={(v) => setActiveView(v as "upcoming" | "past")}
                  variant="pill"
                />
                <Button variant="ghost" size="sm" onClick={loadData} disabled={loading}>
                  <RefreshCw size={14} /> Refresh
                </Button>
              </div>

              <h2 className="text-lg font-bold text-[var(--text-primary)]">My schedule</h2>

              {!demoMode && meetings.length > 0 && (
                <Card hover={false} className="!p-3 bg-[var(--accent-primary-light)]/35 border-[var(--border-subtle)]">
                  <p className="text-sm text-[var(--text-secondary)]">
                    <strong className="text-[var(--text-primary)]">Tip:</strong> click a row (or the chevron) to open the
                    meeting workspace: <strong>Live notes</strong> and <strong>Transcript (paste)</strong> on upcoming
                    meetings; <strong>completed</strong> view shows minutes, highlights, checklist, and raw notes /
                    transcript. Everything saves to your workspace database.
                  </p>
                </Card>
              )}

              {demoMode && (
                <Card hover={false} className="!p-3 bg-[var(--bg-input)]">
                  <p className="text-sm text-[var(--text-secondary)]">
                    Click <strong>Northwind</strong> or <strong>Contoso</strong> for upcoming — you’ll see{" "}
                    <strong>live notes</strong> and <strong>transcript</strong> (sample rows auto-fill a demo transcript).
                    Click <strong>Fabrikam</strong> under Past for the completed view. Use{" "}
                    <strong>Generate minutes & checklist</strong> after marking complete or when the sample end time has passed.
                  </p>
                </Card>
              )}

              {meetings.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title={activeView === "upcoming" ? "No Upcoming Meetings" : "No Past Meetings"}
                  description={
                    activeView === "upcoming"
                      ? "You have no upcoming meetings scheduled."
                      : "No past meetings found in the last 30 days."
                  }
                />
              ) : (
                <ScheduleTable
                  meetings={meetings}
                  enrichmentByUri={enrichmentByUri}
                  selectedUri={null}
                  onSelect={openMeeting}
                  isPastTab={activeView === "past"}
                />
              )}

              <IntegrationsComingSoon />
            </>
          )}
        </>
      )}
    </div>
  );
}
