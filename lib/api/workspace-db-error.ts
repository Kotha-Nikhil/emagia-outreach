import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

/** Map Prisma failures to JSON for workspace API routes (avoids opaque “Internal Server Error”). */
export function workspaceDbErrorResponse(e: unknown, context: string): NextResponse {
  console.error(`[${context}]`, e);

  let hint =
    "Could not reach the database. Ensure Postgres is running, DATABASE_URL is set in this Next.js app, and migrations are applied (npx prisma migrate dev).";

  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P1001") {
      hint =
        "Cannot reach the database server. Start Postgres and verify DATABASE_URL for the Next.js app.";
    } else if (e.code === "P2021" || e.code === "P2010" || e.code === "P2022") {
      hint = "Database schema may be missing or out of date. From the project root run: npx prisma migrate dev";
    }
  } else if (e instanceof Prisma.PrismaClientInitializationError) {
    hint =
      "Database failed to initialize. Check DATABASE_URL and that the database accepts connections.";
  }

  const dev = process.env.NODE_ENV === "development";
  const detail = e instanceof Error ? e.message : String(e);

  if (
    detail.includes("findMany") &&
    (detail.includes("undefined") || detail.includes("Cannot read properties of undefined"))
  ) {
    hint =
      "Prisma client is out of date (missing meeting models). Run: npx prisma generate — then stop and restart the Next.js dev server (npm run dev).";
  }

  return NextResponse.json(
    { error: dev ? `${hint} — ${detail}` : hint },
    { status: 503 },
  );
}
