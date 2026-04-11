import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getRouteSession } from "@/lib/auth/route-session";
import { workspaceDbErrorResponse } from "@/lib/api/workspace-db-error";

/** POST { uris: string[] } — returns enrichments for current workspace matching Calendly URIs */
export async function POST(req: NextRequest) {
  let body: { uris?: string[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const uris = Array.isArray(body.uris) ? body.uris.filter((u) => typeof u === "string") : [];
  if (uris.length === 0) return NextResponse.json({ enrichments: [] });

  try {
    const session = await getRouteSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const rows = await prisma.meetingEnrichment.findMany({
      where: { workspaceId: session.workspaceId, calendlyEventUri: { in: uris } },
      include: {
        checklistItems: { orderBy: { sortOrder: "asc" } },
        updatedBy: { select: { name: true, email: true } },
        enrichedBy: { select: { name: true, email: true } },
      },
    });

    return NextResponse.json({ enrichments: rows });
  } catch (e) {
    return workspaceDbErrorResponse(e, "meetings/enrichment/batch POST");
  }
}
