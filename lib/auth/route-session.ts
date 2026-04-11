import { cookies } from "next/headers";
import { prisma } from "@/lib/db";

const SESSION_COOKIE_NAME = "agency_ai_session";

export type RouteSession = {
  userId: string;
  userEmail: string;
  userName: string | null;
  workspaceId: string;
  workspaceName: string;
};

/** Session for App Router route handlers (reads httpOnly cookie). */
export async function getRouteSession(): Promise<RouteSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findFirst({
    where: { token, expiresAt: { gt: new Date() } },
    include: { user: true, workspace: true },
  });
  if (!session) return null;

  return {
    userId: session.userId,
    userEmail: session.user.email,
    userName: session.user.name,
    workspaceId: session.workspaceId,
    workspaceName: session.workspace.name,
  };
}
