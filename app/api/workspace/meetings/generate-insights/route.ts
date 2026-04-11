import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getRouteSession } from "@/lib/auth/route-session";
import { generateMeetingInsightsFromText } from "@/lib/meetings/openai-generate";
import { generateMockInsightsFromText } from "@/lib/meetings/mock-insights";

/** POST { calendlyEventUri } — AI fills minutes + insights + replaces AI checklist items */
export async function POST(req: NextRequest) {
  const session = await getRouteSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: { calendlyEventUri?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.calendlyEventUri) {
    return NextResponse.json({ error: "calendlyEventUri is required" }, { status: 400 });
  }

  const row = await prisma.meetingEnrichment.findFirst({
    where: {
      workspaceId: session.workspaceId,
      calendlyEventUri: body.calendlyEventUri,
    },
    include: { checklistItems: true },
  });

  if (!row) {
    return NextResponse.json(
      { error: "Save meeting notes first (enrichment not found)" },
      { status: 404 },
    );
  }

  const notes = row.liveNotes || "";
  const transcript = row.transcriptDraft || "";
  if (!notes.trim() && !transcript.trim()) {
    return NextResponse.json(
      { error: "Add notes or paste a transcript before generating insights" },
      { status: 400 },
    );
  }

  const useOpenAI = Boolean(process.env.OPENAI_API_KEY?.trim());

  let gen: Awaited<ReturnType<typeof generateMeetingInsightsFromText>>;
  if (useOpenAI) {
    try {
      gen = await generateMeetingInsightsFromText({
        notes,
        transcript,
        inviteeName: row.inviteeName,
        inviteeCompany: row.inviteeCompany,
      });
    } catch (e) {
      const message = e instanceof Error ? e.message : "Generation failed";
      return NextResponse.json({ error: message }, { status: 502 });
    }
  } else {
    gen = generateMockInsightsFromText({
      notes,
      transcript,
      inviteeName: row.inviteeName,
      inviteeCompany: row.inviteeCompany,
    });
  }

  const insightsJson = {
    sentiment: gen.sentiment,
    pain_points: gen.pain_points,
    skepticisms: gen.skepticisms,
    highlights: gen.highlights,
  };

  await prisma.$transaction(async (tx) => {
    await tx.meetingChecklistItem.deleteMany({
      where: { meetingEnrichmentId: row.id, source: "ai" },
    });

    const baseOrder = await tx.meetingChecklistItem.count({
      where: { meetingEnrichmentId: row.id },
    });

    let order = baseOrder;
    for (const c of gen.checklist) {
      if (!c.title?.trim()) continue;
      const due =
        typeof c.due_hint_days === "number" && c.due_hint_days > 0
          ? new Date(Date.now() + c.due_hint_days * 86400000)
          : null;
      await tx.meetingChecklistItem.create({
        data: {
          meetingEnrichmentId: row.id,
          title: c.title.trim(),
          source: "ai",
          sortOrder: order++,
          dueAt: due,
        },
      });
    }

    await tx.meetingEnrichment.update({
      where: { id: row.id },
      data: {
        minutesSummary: gen.minutes_summary,
        minutesDetail: gen.minutes_detail,
        insightsJson,
        lastEnrichedAt: new Date(),
        enrichedByUserId: session.userId,
        updatedByUserId: session.userId,
      },
    });
  });

  const updated = await prisma.meetingEnrichment.findFirst({
    where: { id: row.id },
    include: {
      checklistItems: { orderBy: { sortOrder: "asc" } },
      updatedBy: { select: { name: true, email: true } },
      enrichedBy: { select: { name: true, email: true } },
    },
  });

  return NextResponse.json({ enrichment: updated, demoAi: !useOpenAI });
}
