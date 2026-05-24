-- ============================================
-- 011_FIX_SCANS_POLICIES.SQL
-- Safer script to ensure 'scans' bucket policies exist
-- ============================================

-- 1. Create bucket if not exists (Standard SQL insert often works, if not, do it manually)
INSERT INTO storage.buckets (id, name, public)
VALUES ('scans', 'scans', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS (Safe to run multiple times)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Create Policies SAFELY (checks invalidation first to avoid 'must be owner' errors on DROP)
--    We use a DO block to check existence before creating.

DO $$
BEGIN
    -- Policy: INSERT
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can upload scans'
    ) THEN
        CREATE POLICY "Authenticated users can upload scans" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'scans');
    END IF;

    -- Policy: SELECT
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can view scans'
    ) THEN
        CREATE POLICY "Authenticated users can view scans" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'scans');
    END IF;

    -- Policy: UPDATE
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can update scans'
    ) THEN
        CREATE POLICY "Authenticated users can update scans" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'scans');
    END IF;

     -- Policy: DELETE
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Authenticated users can delete scans'
    ) THEN
        CREATE POLICY "Authenticated users can delete scans" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'scans');
    END IF;
END $$;
