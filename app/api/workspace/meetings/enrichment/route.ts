import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getRouteSession } from "@/lib/auth/route-session";
import { workspaceDbErrorResponse } from "@/lib/api/workspace-db-error";

type UpsertBody = {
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

/** Upsert enrichment for one Calendly event (workspace-scoped). */
export async function PUT(req: NextRequest) {
  let body: UpsertBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.calendlyEventUri || !body.startTime || !body.endTime) {
    return NextResponse.json(
      { error: "calendlyEventUri, startTime, and endTime are required" },
      { status: 400 },
    );
  }

  const startTime = new Date(body.startTime);
  const endTime = new Date(body.endTime);
  if (Number.isNaN(startTime.getTime()) || Number.isNaN(endTime.getTime())) {
    return NextResponse.json({ error: "Invalid dates" }, { status: 400 });
  }

  try {
    const session = await getRouteSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const markedCompleteAt =
      body.markedComplete === true ? new Date() : undefined;

    const row = await prisma.meetingEnrichment.upsert({
      where: {
        workspaceId_calendlyEventUri: {
          workspaceId: session.workspaceId,
          calendlyEventUri: body.calendlyEventUri,
        },
      },
      create: {
        workspaceId: session.workspaceId,
        calendlyEventUri: body.calendlyEventUri,
        startTime,
        endTime,
        inviteeEmail: body.inviteeEmail ?? null,
        inviteeName: body.inviteeName ?? null,
        inviteeCompany: body.inviteeCompany ?? null,
        liveNotes: body.liveNotes ?? null,
        transcriptDraft: body.transcriptDraft ?? null,
        contactRole: body.contactRole ?? null,
        contactPhone: body.contactPhone ?? null,
        contactNotes: body.contactNotes ?? null,
        markedCompleteAt: markedCompleteAt ?? null,
        updatedByUserId: session.userId,
      },
      update: {
        startTime,
        endTime,
        inviteeEmail: body.inviteeEmail ?? undefined,
        inviteeName: body.inviteeName ?? undefined,
        inviteeCompany: body.inviteeCompany ?? undefined,
        ...(body.liveNotes !== undefined && { liveNotes: body.liveNotes }),
        ...(body.transcriptDraft !== undefined && { transcriptDraft: body.transcriptDraft }),
        ...(body.contactRole !== undefined && { contactRole: body.contactRole }),
        ...(body.contactPhone !== undefined && { contactPhone: body.contactPhone }),
        ...(body.contactNotes !== undefined && { contactNotes: body.contactNotes }),
        ...(body.markedComplete === true && { markedCompleteAt: new Date() }),
        updatedByUserId: session.userId,
      },
      include: {
        checklistItems: { orderBy: { sortOrder: "asc" } },
        updatedBy: { select: { name: true, email: true } },
        enrichedBy: { select: { name: true, email: true } },
      },
    });

    return NextResponse.json({ enrichment: row });
  } catch (e) {
    return workspaceDbErrorResponse(e, "meetings/enrichment PUT");
  }
}
