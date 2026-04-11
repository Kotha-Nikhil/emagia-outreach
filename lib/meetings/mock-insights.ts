/**
 * Zero-cost placeholder when OPENAI_API_KEY is not set.
 * Produces deterministic sample minutes + checklist from your notes/transcript text.
 */

import type { GeneratedMeetingInsights } from "./openai-generate";

export function generateMockInsightsFromText(input: {
  notes: string;
  transcript: string;
  inviteeName?: string | null;
  inviteeCompany?: string | null;
}): GeneratedMeetingInsights {
  const blob = `${input.notes}\n${input.transcript}`.trim();
  const name = input.inviteeName || "the attendee";
  const company = input.inviteeCompany ? ` at ${input.inviteeCompany}` : "";

  const lines = blob.split(/\n+/).filter((l) => l.length > 12).slice(0, 4);
  const pain_points =
    lines.length > 0
      ? lines.slice(0, 2).map((l) => (l.length > 80 ? `${l.slice(0, 77)}…` : l))
      : ["Budget timing mentioned (demo — connect OpenAI for real extraction)"];

  return {
    minutes_summary: `Demo summary: Discussion with ${name}${company}. Key themes were captured from your notes. This is sample output only—set OPENAI_API_KEY for real analysis.`,
    minutes_detail: [
      "## Demo minutes (no API key)",
      "",
      "- **Context**: Parsed from your pasted notes/transcript.",
      "- **Next**: Use real AI when you add an API key.",
      "",
      "### Snippet from your input",
      blob.slice(0, 600) + (blob.length > 600 ? "…" : ""),
    ].join("\n"),
    sentiment: "neutral",
    pain_points,
    skepticisms: ["Need to validate ROI with finance (sample objection)"],
    highlights: ["Interested in a follow-up walkthrough", "Asked for material on pricing model (sample)"],
    checklist: [
      { title: `Send recap email to ${name.split(" ")[0] || "contact"}`, due_hint_days: 2 },
      { title: "Share product one-pager / deck discussed on the call", due_hint_days: 3 },
      { title: "Schedule technical deep-dive if they requested it", due_hint_days: 7 },
    ],
  };
}
