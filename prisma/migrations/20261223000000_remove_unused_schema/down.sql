-- Manual undo for remove_unused_schema. Prisma does not run this file.
-- Recreates the structures exactly as they were; they held no data.

ALTER TABLE "ToolExecution" ADD COLUMN "requestId" TEXT;

ALTER TABLE "FMConnection"
  ADD COLUMN "refreshToken" TEXT,
  ADD COLUMN "accessToken" TEXT,
  ADD COLUMN "tokenExpiry" TIMESTAMP(3);

CREATE TABLE "FMSchemaCache" (
    "id" TEXT NOT NULL,
    "connectionId" TEXT NOT NULL,
    "databaseName" TEXT NOT NULL,
    "layouts" TEXT NOT NULL,
    "scripts" TEXT NOT NULL,
    "tables" TEXT NOT NULL,
    "fields" TEXT NOT NULL,
    "relationships" TEXT NOT NULL,
    "cachedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "FMSchemaCache_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "FMSchemaCache_connectionId_idx" ON "FMSchemaCache"("connectionId");
ALTER TABLE "FMSchemaCache" ADD CONSTRAINT "FMSchemaCache_connectionId_fkey"
  FOREIGN KEY ("connectionId") REFERENCES "FMConnection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE TABLE "AiSuggestion" (
    "id" TEXT NOT NULL,
    "serverId" TEXT NOT NULL,
    "branchId" TEXT,
    "schemaContext" TEXT NOT NULL,
    "suggestionType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "proposedConfig" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AiSuggestion_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AiSuggestion_serverId_idx" ON "AiSuggestion"("serverId");
