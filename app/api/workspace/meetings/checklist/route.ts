import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getRouteSession } from "@/lib/auth/route-session";

/** POST { meetingEnrichmentId, title, source?: manual|ai, dueAt?: ISO } */
export async function POST(req: NextRequest) {
  const session = await getRouteSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: {
    meetingEnrichmentId?: string;
    title?: string;
    source?: string;
    dueAt?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!body.meetingEnrichmentId || !body.title?.trim()) {
    return NextResponse.json(
      { error: "meetingEnrichmentId and title are required" },
      { status: 400 },
    );
  }

  const parent = await prisma.meetingEnrichment.findFirst({
    where: { id: body.meetingEnrichmentId, workspaceId: session.workspaceId },
    include: { _count: { select: { checklistItems: true } } },
  });
  if (!parent) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const sortOrder = parent._count.checklistItems;
  const dueAt = body.dueAt ? new Date(body.dueAt) : null;
  if (body.dueAt && dueAt && Number.isNaN(dueAt.getTime())) {
    return NextResponse.json({ error: "Invalid dueAt" }, { status: 400 });
  }

  const item = await prisma.meetingChecklistItem.create({
    data: {
      meetingEnrichmentId: body.meetingEnrichmentId,
      title: body.title.trim(),
      source: body.source === "ai" ? "ai" : "manual",
      sortOrder,
      dueAt,
    },
  });

  return NextResponse.json({ item });
}
