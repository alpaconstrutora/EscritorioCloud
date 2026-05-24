-- ============================================
-- 006_STORAGE_ENSURE.SQL
-- Simplified script to ensure bucket and policies exist
-- ============================================

-- 1. Create bucket (idempotent)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('documents', 'documents', false, 5242880, '{image/*, application/pdf}')
ON CONFLICT (id) DO UPDATE SET 
    public = false,
    file_size_limit = 5242880,
    allowed_mime_types = '{image/*, application/pdf}';

-- 2. Clean slate for policies on this bucket
-- We use a DO block to drop policies if they exist, to avoid errors
DO $$
BEGIN
    BEGIN
        DROP POLICY "Authenticated users can upload documents" ON storage.objects;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
    BEGIN
        DROP POLICY "Authenticated users can view documents" ON storage.objects;
    EXCEPTION WHEN OTHERS THEN NULL;
    END;
END $$;

-- 3. Create Allow-All Policy for Authenticated Users on 'documents' bucket
-- This is the simplest way to get it working for MVP
CREATE POLICY "Authenticated users can upload documents"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'documents');

CREATE POLICY "Authenticated users can view documents"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'documents');
