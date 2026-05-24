-- ============================================
-- 010_SCANS_BUCKET_SETUP.SQL
-- Setup 'scans' bucket and RLS policies
-- ============================================

-- 1. Create the bucket (idempotent-ish)
INSERT INTO storage.buckets (id, name, public)
VALUES ('scans', 'scans', true) -- Public so we can use publicUrl comfortably
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Drop existing policies to avoid conflicts
DROP POLICY IF EXISTS "Authenticated users can upload scans" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can view scans" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can update scans" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated users can delete scans" ON storage.objects;

-- 4. Create Policies (Permissive for authenticated users for now, to ensure it works)
CREATE POLICY "Authenticated users can upload scans"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'scans');

CREATE POLICY "Authenticated users can view scans"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'scans');

CREATE POLICY "Authenticated users can update scans"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'scans');

CREATE POLICY "Authenticated users can delete scans"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'scans');
