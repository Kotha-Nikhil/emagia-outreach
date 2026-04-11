import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getRouteSession } from "@/lib/auth/route-session";

async function assertItemAccess(id: string, workspaceId: string) {
  const item = await prisma.meetingChecklistItem.findFirst({
    where: { id },
    include: { meeting: true },
  });
  if (!item || item.meeting.workspaceId !== workspaceId) return null;
  return item;
}

/** PATCH { title?, done?, sortOrder?, dueAt? } */
export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getRouteSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const existing = await assertItemAccess(id, session.workspaceId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let body: {
    title?: string;
    done?: boolean;
    sortOrder?: number;
    dueAt?: string | null;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  let dueAt: Date | null | undefined;
  if (body.dueAt !== undefined) {
    if (body.dueAt === null) dueAt = null;
    else {
      const d = new Date(body.dueAt);
      if (Number.isNaN(d.getTime())) return NextResponse.json({ error: "Invalid dueAt" }, { status: 400 });
      dueAt = d;
    }
  }

  const item = await prisma.meetingChecklistItem.update({
    where: { id },
    data: {
      ...(body.title !== undefined && { title: body.title }),
      ...(body.done !== undefined && { done: body.done }),
      ...(body.sortOrder !== undefined && { sortOrder: body.sortOrder }),
      ...(dueAt !== undefined && { dueAt }),
    },
  });

  return NextResponse.json({ item });
}

export async function DELETE(
  _req: NextRequest,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await getRouteSession();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const existing = await assertItemAccess(id, session.workspaceId);
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.meetingChecklistItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
