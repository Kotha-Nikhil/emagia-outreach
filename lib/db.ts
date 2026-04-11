import { PrismaClient } from "@prisma/client";

const g = globalThis as typeof globalThis & {
  __scc_prisma?: PrismaClient;
  __scc_prisma_stuck_without_meetings?: boolean;
};

function buildClient() {
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

/** True when this PrismaClient includes MeetingEnrichment (schema + prisma generate). */
function hasMeetingEnrichmentModel(client: PrismaClient): boolean {
  return typeof (client as unknown as { meetingEnrichment?: unknown }).meetingEnrichment !== "undefined";
}

/**
 * Returns a Prisma client, replacing a stale global instance that predates MeetingEnrichment
 * (avoids `Cannot read properties of undefined (reading 'findMany')` after schema changes in dev).
 */
function getPrisma(): PrismaClient {
  if (g.__scc_prisma_stuck_without_meetings && g.__scc_prisma) {
    return g.__scc_prisma;
  }

  let client = g.__scc_prisma;

  if (client && !hasMeetingEnrichmentModel(client)) {
    void client.$disconnect().catch(() => {});
    g.__scc_prisma = undefined;
    client = undefined;
  }

  if (!client) {
    client = buildClient();
    g.__scc_prisma = client;
    if (!hasMeetingEnrichmentModel(client)) {
      g.__scc_prisma_stuck_without_meetings = true;
      console.error(
        "[db] Prisma client is missing MeetingEnrichment. Run: npx prisma generate\n" +
          "Then restart the Next.js dev server (npm run dev).",
      );
    }
  }

  return client;
}

/**
 * Lazy Prisma accessor so we can drop a stale `global` client after `prisma generate`
 * without restarting the process (when the @prisma/client module reloads).
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop: string | symbol) {
    const client = getPrisma();
    const value = (client as unknown as Record<string | symbol, unknown>)[prop];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
});
