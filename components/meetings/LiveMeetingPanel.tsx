"use client";

import { useState, useEffect, useRef } from "react";
import type { CalendlyEvent } from "@/lib/api/agents";
import type { MeetingEnrichmentDTO } from "@/lib/api/meetings";
import { upsertMeetingEnrichment, generateMeetingInsights } from "@/lib/api/meetings";
import { isAppDemoEnabled } from "@/lib/demo/app-demo";
import { DEMO_LIVE_NOTES_SNIPPET, DEMO_MEETING_TRANSCRIPT } from "@/lib/meetings/demo-transcript";
import { isSandboxDemoMeetingUri } from "@/lib/meetings/demo-uri";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toaster";
import { ArrowLeft, Video, Sparkles, CheckCircle } from "lucide-react";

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

export function LiveMeetingPanel({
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
  const [notes, setNotes] = useState(enrichment.liveNotes || "");
  const [transcript, setTranscript] = useState(enrichment.transcriptDraft || "");
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const skipSave = useRef(true);
  const sandboxSeedRef = useRef<{ uri: string; done: boolean }>({ uri: "", done: false });

  useEffect(() => {
    if (sandboxSeedRef.current.uri !== meeting.uri) {
      sandboxSeedRef.current = { uri: meeting.uri, done: false };
    }
  }, [meeting.uri]);

  useEffect(() => {
    skipSave.current = true;
    setNotes(enrichment.liveNotes || "");
    setTranscript(enrichment.transcriptDraft || "");
    const t = setTimeout(() => {
      skipSave.current = false;
    }, 0);
    return () => clearTimeout(t);
  }, [enrichment.id, enrichment.liveNotes, enrichment.transcriptDraft]);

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
    if (needN) setNotes(DEMO_LIVE_NOTES_SNIPPET);
    if (needT) setTranscript(DEMO_MEETING_TRANSCRIPT);
  }, [meeting.uri, enrichment.id, enrichment.transcriptDraft, enrichment.liveNotes]);

  useEffect(() => {
    if (skipSave.current) return;
    const t = setTimeout(async () => {
      setSaving(true);
      try {
        const e = await upsertMeetingEnrichment({
          ...snapshotFromCalendly(meeting),
          liveNotes: notes,
          transcriptDraft: transcript,
        });
        onMerge(e);
      } catch (err) {
        toast({
          title: "Could not save notes",
          description: err instanceof Error ? err.message : "Error",
          variant: "error",
        });
      } finally {
        setSaving(false);
      }
    }, 700);
    return () => clearTimeout(t);
    // snapshotFromCalendly(meeting) covers invitee fields; onMerge/toast stable enough for UX
    // eslint-disable-next-line react-hooks/exhaustive-deps -- debounce notes/transcript only
  }, [notes, transcript, meeting.uri, meeting.start_time, meeting.end_time]);

  const end = new Date(meeting.end_time);
  const ended = end < new Date();
  const marked = !!enrichment.markedCompleteAt;
  const canGenerate = ended || marked;

  const handleMarkComplete = async () => {
    try {
      const e = await upsertMeetingEnrichment({
        ...snapshotFromCalendly(meeting),
        liveNotes: notes,
        transcriptDraft: transcript,
        markedComplete: true,
      });
      onMerge(e);
      toast({ title: "Marked complete", variant: "success" });
    } catch (err) {
      toast({
        title: "Update failed",
        description: err instanceof Error ? err.message : "Error",
        variant: "error",
      });
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      await upsertMeetingEnrichment({
        ...snapshotFromCalendly(meeting),
        liveNotes: notes,
        transcriptDraft: transcript,
      });
      const { enrichment: e, demoAi } = await generateMeetingInsights(meeting.uri);
      onMerge(e);
      toast(
        demoAi
          ? {
              title: "Demo minutes & checklist (no API key)",
              description: "Sample AI output. Set OPENAI_API_KEY for real analysis.",
              variant: "info",
            }
          : { title: "Minutes and checklist updated", variant: "success" },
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

  const join = meeting.location?.startsWith("http") ? meeting.location : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" type="button" onClick={onBack}>
          <ArrowLeft size={16} /> Back to schedule
        </Button>
        {saving && <span className="text-[11px] text-[var(--text-tertiary)]">Saving…</span>}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Card hover={false} className="!p-5">
          <h2 className="text-lg font-bold text-[var(--text-primary)]">{meeting.name}</h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {new Date(meeting.start_time).toLocaleString("en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </p>
          {meeting.invitee_name && (
            <p className="text-sm text-[var(--text-tertiary)] mt-2">With {meeting.invitee_name}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-4">
            {join && (
              <a href={join} target="_blank" rel="noopener noreferrer">
                <Button variant="primary" size="sm" type="button">
                  <Video size={14} /> Join call
                </Button>
              </a>
            )}
            {!marked && (
              <Button variant="outline" size="sm" type="button" onClick={handleMarkComplete}>
                <CheckCircle size={14} /> Mark complete
              </Button>
            )}
          </div>
          <p className="text-[11px] text-[var(--text-tertiary)] mt-4 leading-relaxed">
            Generate minutes and AI checklist after the meeting ends, or mark complete to run it early. Add notes or paste a transcript first.
          </p>
          <Button
            variant="primary"
            size="sm"
            type="button"
            className="mt-3"
            disabled={!canGenerate || generating}
            onClick={handleGenerate}
          >
            <Sparkles size={14} /> Generate minutes & checklist
          </Button>
          {!canGenerate && (
            <p className="text-[11px] text-[var(--warning)] mt-2">Available after end time or when marked complete.</p>
          )}
        </Card>

        <div className="flex flex-col gap-4">
          <Card hover={false} className="!p-5">
            <label className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wide">Live notes</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={8}
              placeholder="Capture decisions, objections, and next topics during the call…"
              className="mt-2 w-full px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm resize-y min-h-[160px] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)]"
            />
          </Card>
          <Card hover={false} className="!p-5">
            <label className="text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wide">
              Transcript (paste)
            </label>
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              rows={6}
              placeholder="Optional: paste transcript or call notes export here for richer AI output…"
              className="mt-2 w-full px-3 py-2.5 rounded-[var(--radius-md)] bg-[var(--bg-input)] border border-[var(--border-default)] text-[var(--text-primary)] text-sm resize-y min-h-[120px] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25 focus:border-[var(--accent-primary)]"
            />
            {isAppDemoEnabled() && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="mt-2 h-8 text-[11px]"
                onClick={() => {
                  setTranscript(DEMO_MEETING_TRANSCRIPT);
                  if (!(notes || "").trim()) setNotes(DEMO_LIVE_NOTES_SNIPPET);
                }}
              >
                Insert sample transcript
              </Button>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
