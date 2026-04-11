-- CreateTable
CREATE TABLE "MeetingEnrichment" (
    "id" TEXT NOT NULL,
    "workspaceId" TEXT NOT NULL,
    "calendlyEventUri" TEXT NOT NULL,
    "startTime" TIMESTAMP(3) NOT NULL,
    "endTime" TIMESTAMP(3) NOT NULL,
    "inviteeEmail" TEXT,
    "inviteeName" TEXT,
    "inviteeCompany" TEXT,
    "liveNotes" TEXT,
    "transcriptDraft" TEXT,
    "minutesSummary" TEXT,
    "minutesDetail" TEXT,
    "insightsJson" JSONB,
    "contactRole" TEXT,
    "contactPhone" TEXT,
    "contactNotes" TEXT,
    "markedCompleteAt" TIMESTAMP(3),
    "lastEnrichedAt" TIMESTAMP(3),
    "enrichedByUserId" TEXT,
    "updatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeetingEnrichment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MeetingChecklistItem" (
    "id" TEXT NOT NULL,
    "meetingEnrichmentId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "dueAt" TIMESTAMP(3),
    "source" TEXT NOT NULL DEFAULT 'manual',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MeetingChecklistItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MeetingEnrichment_workspaceId_calendlyEventUri_key" ON "MeetingEnrichment"("workspaceId", "calendlyEventUri");

-- CreateIndex
CREATE INDEX "MeetingEnrichment_workspaceId_idx" ON "MeetingEnrichment"("workspaceId");

-- CreateIndex
CREATE INDEX "MeetingEnrichment_startTime_idx" ON "MeetingEnrichment"("startTime");

-- CreateIndex
CREATE INDEX "MeetingChecklistItem_meetingEnrichmentId_idx" ON "MeetingChecklistItem"("meetingEnrichmentId");

-- AddForeignKey
ALTER TABLE "MeetingEnrichment" ADD CONSTRAINT "MeetingEnrichment_workspaceId_fkey" FOREIGN KEY ("workspaceId") REFERENCES "Workspace"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingEnrichment" ADD CONSTRAINT "MeetingEnrichment_enrichedByUserId_fkey" FOREIGN KEY ("enrichedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingEnrichment" ADD CONSTRAINT "MeetingEnrichment_updatedByUserId_fkey" FOREIGN KEY ("updatedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MeetingChecklistItem" ADD CONSTRAINT "MeetingChecklistItem_meetingEnrichmentId_fkey" FOREIGN KEY ("meetingEnrichmentId") REFERENCES "MeetingEnrichment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
