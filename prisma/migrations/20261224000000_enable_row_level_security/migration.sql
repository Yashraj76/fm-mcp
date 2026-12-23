-- Migration: enable_row_level_security
-- Defence in depth. The browser key already has no privileges on these tables;
-- with RLS on and no policies, an accidental future GRANT would still expose nothing.
-- The app connects as the table owner, which RLS does not restrict.
-- New tables need their own ENABLE ROW LEVEL SECURITY.
DO $$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT c.relname FROM pg_class c
    WHERE c.relnamespace = 'public'::regnamespace AND c.relkind = 'r'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.relname);
  END LOOP;
END $$;
