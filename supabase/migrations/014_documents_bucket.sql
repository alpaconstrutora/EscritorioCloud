-- ============================================
-- 014_DOCUMENTS_BUCKET.SQL
-- Setup 'documents' bucket and RLS policies
-- ============================================

-- 1. Create the bucket (idempotent-ish)
INSERT INTO storage.buckets (id, name, public)
VALUES ('documents', 'documents', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Enable RLS
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Create Policies (Conditional approach to avoid errors)

-- POLICY: Upload
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' AND policyname = 'Authenticated users can upload documents'
    ) THEN
        CREATE POLICY "Authenticated users can upload documents"
        ON storage.objects FOR INSERT
        TO authenticated
        WITH CHECK (bucket_id = 'documents');
    END IF;
END $$;

-- POLICY: View
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' AND policyname = 'Authenticated users can view documents'
    ) THEN
        CREATE POLICY "Authenticated users can view documents"
        ON storage.objects FOR SELECT
        TO authenticated
        USING (bucket_id = 'documents');
    END IF;
END $$;

-- POLICY: Update
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' AND policyname = 'Authenticated users can update documents'
    ) THEN
        CREATE POLICY "Authenticated users can update documents"
        ON storage.objects FOR UPDATE
        TO authenticated
        USING (bucket_id = 'documents');
    END IF;
END $$;

-- POLICY: Delete
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies 
        WHERE tablename = 'objects' AND policyname = 'Authenticated users can delete documents'
    ) THEN
        CREATE POLICY "Authenticated users can delete documents"
        ON storage.objects FOR DELETE
        TO authenticated
        USING (bucket_id = 'documents');
    END IF;
END $$;
