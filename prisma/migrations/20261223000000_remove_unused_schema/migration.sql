-- Migration: remove_unused_schema
-- Removes tables and columns that no feature reads or writes:
--   • AiSuggestion        — its API route and UI were deleted earlier
--   • FMSchemaCache       — only ever cleared, never written (BrowsedSchema replaced it)
--   • FMConnection        — refreshToken, accessToken, tokenExpiry (OAuth was never implemented)
--   • ToolExecution       — requestId
--
-- ORDER MATTERS: deploy the matching application code FIRST, then run this.
-- Older code still selects these columns and fails once they are gone.
--
-- To undo: down.sql in this folder recreates the (empty) structures.

-- ─── 1. Safety check: stop, changing nothing, if any of it holds data ──────────

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "AiSuggestion")
     OR EXISTS (SELECT 1 FROM "FMSchemaCache")
     OR EXISTS (
       SELECT 1 FROM "FMConnection"
       WHERE "refreshToken" IS NOT NULL OR "accessToken" IS NOT NULL OR "tokenExpiry" IS NOT NULL
     )
     OR EXISTS (SELECT 1 FROM "ToolExecution" WHERE "requestId" IS NOT NULL)
  THEN
    RAISE EXCEPTION 'remove_unused_schema aborted: a table or column to be removed contains data';
  END IF;
END $$;

-- ─── 2. Remove ─────────────────────────────────────────────────────────────────

DROP TABLE "AiSuggestion";
DROP TABLE "FMSchemaCache";

ALTER TABLE "FMConnection"
  DROP COLUMN "refreshToken",
  DROP COLUMN "accessToken",
  DROP COLUMN "tokenExpiry";

ALTER TABLE "ToolExecution"
  DROP COLUMN "requestId";
