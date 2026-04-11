/** Workspace meeting enrichment API (Next.js routes, cookie session). */

export type MeetingChecklistItemDTO = {
  id: string;
  meetingEnrichmentId: string;
  title: string;
  done: boolean;
  dueAt: string | null;
  source: string;
  sortOrder: number;
};

export type MeetingUserRef = { name: string | null; email: string };

export type MeetingEnrichmentDTO = {
  id: string;
  workspaceId: string;
  calendlyEventUri: string;
  startTime: string;
  endTime: string;
  inviteeEmail: string | null;
  inviteeName: string | null;
  inviteeCompany: string | null;
  liveNotes: string | null;
  transcriptDraft: string | null;
  minutesSummary: string | null;
  minutesDetail: string | null;
  insightsJson: MeetingInsightsJson | null;
  contactRole: string | null;
  contactPhone: string | null;
  contactNotes: string | null;
  markedCompleteAt: string | null;
  lastEnrichedAt: string | null;
  enrichedByUserId: string | null;
  updatedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  checklistItems: MeetingChecklistItemDTO[];
  updatedBy: MeetingUserRef | null;
  enrichedBy: MeetingUserRef | null;
};

export type MeetingInsightsJson = {
  sentiment?: string;
  pain_points?: string[];
  skepticisms?: string[];
  highlights?: string[];
};

async function jsonFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...(init?.headers as object) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || res.statusText || "Request failed");
  }
  return data as T;
}

const BASE = "/api/workspace/meetings";

export async function fetchMeetingEnrichmentsBatch(
  uris: string[],
): Promise<Map<string, MeetingEnrichmentDTO>> {
  if (uris.length === 0) return new Map();
  const { enrichments } = await jsonFetch<{ enrichments: MeetingEnrichmentDTO[] }>(
    `${BASE}/enrichment/batch`,
    { method: "POST", body: JSON.stringify({ uris }) },
  );
  const m = new Map<string, MeetingEnrichmentDTO>();
  for (const e of enrichments) m.set(e.calendlyEventUri, e);
  return m;
}

export type UpsertMeetingEnrichmentInput = {
  calendlyEventUri: string;
  startTime: string;
  endTime: string;
  inviteeEmail?: string | null;
  inviteeName?: string | null;
  inviteeCompany?: string | null;
  liveNotes?: string | null;
  transcriptDraft?: string | null;
  contactRole?: string | null;
  contactPhone?: string | null;
  contactNotes?: string | null;
  markedComplete?: boolean;
};

export async function upsertMeetingEnrichment(
  body: UpsertMeetingEnrichmentInput,
): Promise<MeetingEnrichmentDTO> {
  const { enrichment } = await jsonFetch<{ enrichment: MeetingEnrichmentDTO }>(
    `${BASE}/enrichment`,
    { method: "PUT", body: JSON.stringify(body) },
  );
  return enrichment;
}

export async function createChecklistItem(input: {
  meetingEnrichmentId: string;
  title: string;
  dueAt?: string | null;
}): Promise<MeetingChecklistItemDTO> {
  const { item } = await jsonFetch<{ item: MeetingChecklistItemDTO }>(`${BASE}/checklist`, {
    method: "POST",
    body: JSON.stringify({ ...input, source: "manual" }),
  });
  return item;
}

export async function patchChecklistItem(
  id: string,
  body: { title?: string; done?: boolean; sortOrder?: number; dueAt?: string | null },
): Promise<MeetingChecklistItemDTO> {
  const { item } = await jsonFetch<{ item: MeetingChecklistItemDTO }>(`${BASE}/checklist/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return item;
}

export async function deleteChecklistItem(id: string): Promise<void> {
  await jsonFetch<{ ok: boolean }>(`${BASE}/checklist/${id}`, { method: "DELETE" });
}

export async function generateMeetingInsights(
  calendlyEventUri: string,
): Promise<{ enrichment: MeetingEnrichmentDTO; demoAi: boolean }> {
  const res = await fetch(`${BASE}/generate-insights`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ calendlyEventUri }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    enrichment?: MeetingEnrichmentDTO;
    demoAi?: boolean;
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || res.statusText || "Generation failed");
  }
  if (!data.enrichment) throw new Error("Invalid response");
  return { enrichment: data.enrichment, demoAi: Boolean(data.demoAi) };
}
