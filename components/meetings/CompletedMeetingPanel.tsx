"use client";

import { useState, useEffect, useRef } from "react";
import type { CalendlyEvent } from "@/lib/api/agents";
import type { MeetingEnrichmentDTO, MeetingInsightsJson } from "@/lib/api/meetings";
import {
  upsertMeetingEnrichment,
  generateMeetingInsights,
  createChecklistItem,
  patchChecklistItem,
  deleteChecklistItem,
  fetchMeetingEnrichmentsBatch,
} from "@/lib/api/meetings";
import { DEMO_LIVE_NOTES_SNIPPET, DEMO_MEETING_TRANSCRIPT } from "@/lib/meetings/demo-transcript";
import { isSandboxDemoMeetingUri } from "@/lib/meetings/demo-uri";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { useToast } from "@/components/ui/Toaster";
import { ArrowLeft, Sparkles, Plus, Trash2, ChevronDown, ChevronUp } from "lucide-react";
import clsx from "clsx";

function snapshotFromCalendly(m: CalendlyEvent) {
  return {
    calendlyEventUri: m.uri,
    startTime: m.start_time,
    endTime: m.end_time,
    inviteeEmail: m.invitee_email ?? null,
    inviteeName: m.invitee_name ?? null,
    inviteeCompany: m.invitee_company ?? null,
  };
}

function insightsOf(e: MeetingEnrichmentDTO): MeetingInsightsJson | null {
  if (!e.insightsJson || typeof e.insightsJson !== "object") return null;
  return e.insightsJson as MeetingInsightsJson;
}

export function CompletedMeetingPanel({
  meeting,
  enrichment,
  onBack,
  onMerge,
}: {
  meeting: CalendlyEvent;
  enrichment: MeetingEnrichmentDTO;
  onBack: () => void;
  onMerge: (e: MeetingEnrichmentDTO) => void;
}) {
  const toast = useToast();
  const enrichRef = useRef(enrichment);
  enrichRef.current = enrichment;
  const [minutesOpen, setMinutesOpen] = useState(false);
  const [newTask, setNewTask] = useState("");
  const [generating, setGenerating] = useState(false);
  const [contactRole, setContactRole] = useState(enrichment.contactRole || "");
  const [contactPhone, setContactPhone] = useState(enrichment.contactPhone || "");
  const [contactNotes, setContactNotes] = useState(enrichment.contactNotes || "");
  const skipContactSave = useRef(true);
  const sandboxSeedRef = useRef<{ uri: string; done: boolean }>({ uri: "", done: false });

  useEffect(() => {
    if (sandboxSeedRef.current.uri !== meeting.uri) {
      sandboxSeedRef.current = { uri: meeting.uri, done: false };
    }
  }, [meeting.uri]);

  useEffect(() => {
    if (!isSandboxDemoMeetingUri(meeting.uri)) return;
    if (sandboxSeedRef.current.done) return;
    const needT = !(enrichment.transcriptDraft || "").trim();
    const needN = !(enrichment.liveNotes || "").trim();
    if (!needT && !needN) {
      sandboxSeedRef.current.done = true;
      return;
    }
    sandboxSeedRef.current.done = true;
    void (async () => {
      try {
        const e = await upsertMeetingEnrichment({
          ...snapshotFromCalendly(meeting),
          liveNotes: needN ? DEMO_LIVE_NOTES_SNIPPET : enrichment.liveNotes ?? undefined,
          transcriptDraft: needT ? DEMO_MEETING_TRANSCRIPT : enrichment.transcriptDraft ?? undefined,
          contactRole: enrichment.contactRole ?? undefined,
          contactPhone: enrichment.contactPhone ?? undefined,
          contactNotes: enrichment.contactNotes ?? undefined,
        });
        onMerge(e);
      } catch (err) {
        sandboxSeedRef.current.done = false;
        toast({
          title: "Could not seed demo transcript",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seed once when notes/transcript empty; onMerge/toast intentionally omitted
  }, [
    meeting.uri,
    meeting.start_time,
    meeting.end_time,
    enrichment.id,
    enrichment.liveNotes,
    enrichment.transcriptDraft,
    enrichment.contactRole,
    enrichment.contactPhone,
    enrichment.contactNotes,
  ]);

  // Reset contact inputs when the opened meeting changes; avoid re-running on every enrichment field patch from parent.
  useEffect(() => {
    skipContactSave.current = true;
    setContactRole(enrichment.contactRole || "");
    setContactPhone(enrichment.contactPhone || "");
    setContactNotes(enrichment.contactNotes || "");
    requestAnimationFrame(() => {
      skipContactSave.current = false;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sync local inputs only when switching meetings (enrichment.id)
  }, [enrichment.id]);

  useEffect(() => {
    if (skipContactSave.current) return;
    const t = setTimeout(async () => {
      try {
        const cur = enrichRef.current;
        const e = await upsertMeetingEnrichment({
          ...snapshotFromCalendly(meeting),
          liveNotes: cur.liveNotes,
          transcriptDraft: cur.transcriptDraft,
          contactRole: contactRole || null,
          contactPhone: contactPhone || null,
          contactNotes: contactNotes || null,
        });
        onMerge(e);
      } catch (err) {
        toast({
          title: "Could not save contact",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      }
    }, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounced save; meeting.uri + fields intentional; onMerge/toast stable in practice
  }, [contactRole, contactPhone, contactNotes, meeting.uri]);

  const insights = insightsOf(enrichment);
  const sentiment = insights?.sentiment || "neutral";
  const sentimentVariant =
    sentiment === "positive" ? "success" : sentiment === "negative" ? "danger" : "default";

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const { enrichment: e, demoAi } = await generateMeetingInsights(meeting.uri);
      onMerge(e);
      toast(
        demoAi
          ? {
              title: "Demo regeneration (no API key)",
              description: "Set OPENAI_API_KEY for real AI output.",
              variant: "info",
            }
          : { title: "Regenerated minutes & checklist", variant: "success" },
      );
    } catch (err) {
      toast({
        title: "Generation failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    } finally {
      setGenerating(false);
    }
  };

  const reloadEnrichment = async () => {
    const map = await fetchMeetingEnrichmentsBatch([meeting.uri]);
    const e = map.get(meeting.uri);
    if (e) onMerge(e);
  };

  const addTask = async () => {
    if (!newTask.trim()) return;
    try {
      await createChecklistItem({ meetingEnrichmentId: enrichment.id, title: newTask.trim() });
      await reloadEnrichment();
      setNewTask("");
    } catch (err) {
      toast({
        title: "Could not add task",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const toggleTask = async (id: string, done: boolean) => {
    try {
      await patchChecklistItem(id, { done: !done });
      await reloadEnrichment();
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const removeTask = async (id: string) => {
    try {
      await deleteChecklistItem(id);
      await reloadEnrichment();
    } catch (err) {
      toast({
        title: "Delete failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const updatedLabel = enrichment.updatedBy
    ? `${enrichment.updatedBy.name || enrichment.updatedBy.email} · ${new Date(enrichment.updatedAt).toLocaleString()}`
    : new Date(enrichment.updatedAt).toLocaleString();

  const canTryGenerate = (enrichment.liveNotes || "").trim() || (enrichment.transcriptDraft || "").trim();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" type="button" onClick={onBack}>
          <ArrowLeft size={16} /> Back to schedule
        </Button>
        <span className="text-[11px] text-[var(--text-tertiary)] ml-auto">Last saved: {updatedLabel}</span>
      </div>

      <Card hover={false} className="!p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)]">{meeting.name}</h2>
            <p className="text-sm text-[var(--text-secondary)] mt-1">
              {new Date(meeting.start_time).toLocaleString("en-US", {
                weekday: "long",
                month: "long",
                day: "numeric",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })}
            </p>
          </div>
          {canTryGenerate && (
            <Button variant="outline" size="sm" type="button" disabled={generating} onClick={handleGenerate}>
              <Sparkles size={14} /> Regenerate AI
            </Button>
          )}
        </div>
      </Card>

      <Card hover={false} className="!p-5 bg-[var(--card-blue-light)]/40 border-[var(--border-subtle)]">
        <h3 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wide mb-2">
          Executive summary
        </h3>
        {enrichment.minutesSummary ? (
          <p className="text-sm text-[var(--text-primary)] leading-relaxed">{enrichment.minutesSummary}</p>
        ) : (
          <p className="text-sm text-[var(--text-tertiary)]">
            No AI summary yet. Add notes on the live tab or paste a transcript, then run generate.
          </p>
        )}
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Card hover={false} className="!p-4">
          <h4 className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase mb-2">Sentiment</h4>
          <Badge variant={sentimentVariant}>{sentiment}</Badge>
        </Card>
        <Card hover={false} className="!p-4">
          <h4 className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase mb-2">Highlights</h4>
          <ul className="text-xs text-[var(--text-secondary)] space-y-1 list-disc pl-4">
            {(insights?.highlights?.length ? insights.highlights : ["—"]).map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ul>
        </Card>
        <Card hover={false} className="!p-4 sm:col-span-2">
          <h4 className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase mb-2">Pain points</h4>
          <div className="flex flex-wrap gap-1.5">
            {insights?.pain_points?.length ? (
              insights.pain_points.map((p, i) => (
                <Badge key={i} variant="warning">
                  {p}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-[var(--text-tertiary)]">—</span>
            )}
          </div>
        </Card>
        <Card hover={false} className="!p-4 sm:col-span-2">
          <h4 className="text-[11px] font-semibold text-[var(--text-tertiary)] uppercase mb-2">Skepticisms / objections</h4>
          <div className="flex flex-wrap gap-1.5">
            {insights?.skepticisms?.length ? (
              insights.skepticisms.map((p, i) => (
                <Badge key={i} variant="default">
                  {p}
                </Badge>
              ))
            ) : (
              <span className="text-xs text-[var(--text-tertiary)]">—</span>
            )}
          </div>
        </Card>
      </div>

      <Card hover={false} className="!p-0 overflow-hidden">
        <button
          type="button"
          onClick={() => setMinutesOpen(!minutesOpen)}
          className="w-full flex items-center justify-between px-5 py-3 text-left text-sm font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
        >
          Full minutes
          {minutesOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {minutesOpen && (
          <div className="px-5 pb-4 text-sm text-[var(--text-secondary)] leading-relaxed border-t border-[var(--border-subtle)] pt-3 whitespace-pre-wrap">
            {enrichment.minutesDetail || "—"}
          </div>
        )}
      </Card>

      <Card hover={false} className="!p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Follow-up tasks</h3>
        <div className="flex flex-col gap-2">
          {enrichment.checklistItems.map((item) => (
            <div
              key={item.id}
              className={clsx(
                "flex items-center gap-3 px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)]",
                item.done && "opacity-60",
              )}
            >
              <input
                type="checkbox"
                checked={item.done}
                onChange={() => toggleTask(item.id, item.done)}
                className="rounded border-[var(--border-default)]"
              />
              <span className={clsx("flex-1 text-sm", item.done && "line-through")}>{item.title}</span>
              <Badge variant={item.source === "ai" ? "info" : "default"}>{item.source === "ai" ? "AI" : "You"}</Badge>
              <button
                type="button"
                onClick={() => removeTask(item.id)}
                className="text-[var(--text-tertiary)] hover:text-[var(--danger)] p-1"
                aria-label="Remove task"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-3">
          <Input
            value={newTask}
            onChange={(e) => setNewTask(e.target.value)}
            placeholder="Add follow-up…"
            className="flex-1"
            onKeyDown={(e) => e.key === "Enter" && addTask()}
          />
          <Button variant="primary" size="sm" type="button" onClick={addTask}>
            <Plus size={14} /> Add
          </Button>
        </div>
      </Card>

      <Card hover={false} className="!p-5">
        <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-3">Contact</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] text-[var(--text-tertiary)] mb-1">Name</p>
            <p className="text-sm font-medium">{meeting.invitee_name || "—"}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-tertiary)] mb-1">Email</p>
            <p className="text-sm">{meeting.invitee_email || "—"}</p>
          </div>
          <div>
            <p className="text-[11px] text-[var(--text-tertiary)] mb-1">Company</p>
            <p className="text-sm">{meeting.invitee_company || "—"}</p>
          </div>
          <Input label="Role / title" value={contactRole} onChange={(e) => setContactRole(e.target.value)} />
          <Input label="Phone" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[var(--text-tertiary)] mb-1">Internal notes</label>
            <textarea
              value={contactNotes}
              onChange={(e) => setContactNotes(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-sm"
            />
          </div>
        </div>
      </Card>

      <Card hover={false} className="!p-5">
        <h3 className="text-xs font-semibold text-[var(--text-tertiary)] uppercase mb-2">Raw notes & transcript</h3>
        <p className="text-xs text-[var(--text-secondary)] whitespace-pre-wrap mb-2">{enrichment.liveNotes || "—"}</p>
        <p className="text-[11px] text-[var(--text-tertiary)] whitespace-pre-wrap">{enrichment.transcriptDraft || ""}</p>
      </Card>
    </div>
  );
}
