/**
 * Server-only: generate meeting minutes + structured insights from notes/transcript.
 * Requires OPENAI_API_KEY.
 */

export type GeneratedMeetingInsights = {
  minutes_summary: string;
  minutes_detail: string;
  sentiment: "positive" | "neutral" | "negative";
  pain_points: string[];
  skepticisms: string[];
  highlights: string[];
  checklist: { title: string; due_hint_days?: number | null }[];
};

const SYSTEM = `You are a sales operations assistant. Given meeting notes and/or a pasted transcript, produce structured JSON only (no markdown).
Schema:
{
  "minutes_summary": "2-4 sentence executive summary for the team",
  "minutes_detail": "Longer structured minutes with bullets if helpful",
  "sentiment": "positive" | "neutral" | "negative",
  "pain_points": ["short bullet strings"],
  "skepticisms": ["concerns or objections mentioned"],
  "highlights": ["key commitments, product interests, or next topics"],
  "checklist": [{ "title": "actionable follow-up task", "due_hint_days": 7 }]
}
Infer checklist items from explicit asks (e.g. "send more info on product X", "follow up next week"). Use due_hint_days as a rough day offset when mentioned, else null.`;

export async function generateMeetingInsightsFromText(input: {
  notes: string;
  transcript: string;
  inviteeName?: string | null;
  inviteeCompany?: string | null;
}): Promise<GeneratedMeetingInsights> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) throw new Error("OPENAI_API_KEY is not configured");

  const userContent = [
    input.inviteeName && `Attendee: ${input.inviteeName}`,
    input.inviteeCompany && `Company: ${input.inviteeCompany}`,
    "--- Notes ---",
    input.notes || "(none)",
    "--- Transcript (may be partial) ---",
    input.transcript || "(none)",
  ]
    .filter(Boolean)
    .join("\n");

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MEETINGS_MODEL || "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userContent },
      ],
      temperature: 0.4,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`OpenAI error: ${res.status} ${err}`);
  }

  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const raw = data.choices?.[0]?.message?.content;
  if (!raw) throw new Error("Empty OpenAI response");

  const parsed = JSON.parse(raw) as GeneratedMeetingInsights;
  if (!parsed.minutes_summary || typeof parsed.sentiment !== "string") {
    throw new Error("Invalid model JSON shape");
  }
  parsed.pain_points = Array.isArray(parsed.pain_points) ? parsed.pain_points : [];
  parsed.skepticisms = Array.isArray(parsed.skepticisms) ? parsed.skepticisms : [];
  parsed.highlights = Array.isArray(parsed.highlights) ? parsed.highlights : [];
  parsed.checklist = Array.isArray(parsed.checklist) ? parsed.checklist : [];
  return parsed;
}
