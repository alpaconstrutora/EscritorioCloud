-- ============================================
-- 026_FINAL_SECURITY_AUDIT.SQL
-- Consolidate RLS for correspondences and storage
-- ============================================

-- A. CORRESPONDENCES TABLE RLS
-- ============================================

-- Clear existing to avoid confusion
DROP POLICY IF EXISTS "Admins view all company correspondence" ON correspondences;
DROP POLICY IF EXISTS "Members view assigned correspondence" ON correspondences;
DROP POLICY IF EXISTS "Admins manage correspondence" ON correspondences;
DROP POLICY IF EXISTS "Developers view all" ON correspondences;
DROP POLICY IF EXISTS "Developers manage all" ON correspondences;
DROP POLICY IF EXISTS "Company correspondence access" ON correspondences;

-- 1. Developers: Full Cross-Company Access (Select + All)
CREATE POLICY "dev_select_all"
ON correspondences FOR SELECT
TO authenticated
USING (check_is_developer(auth.uid()));

CREATE POLICY "dev_manage_all"
ON correspondences FOR ALL
TO authenticated
USING (check_is_developer(auth.uid()))
WITH CHECK (check_is_developer(auth.uid()));

-- 2. Owners/Admins: Access within their OWN company ONLY
CREATE POLICY "owner_select_company"
ON correspondences FOR SELECT
TO authenticated
USING (
  (company_id = get_user_company_id())
  AND
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin')
  ))
);

CREATE POLICY "owner_manage_company"
ON correspondences FOR ALL
TO authenticated
USING (
  (company_id = get_user_company_id())
  AND
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin')
  ))
)
WITH CHECK (
  (company_id = get_user_company_id())
  AND
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin')
  ))
);

-- 3. Members: ONLY Assigned to them within their company
CREATE POLICY "member_select_assigned"
ON correspondences FOR SELECT
TO authenticated
USING (
  (company_id = get_user_company_id())
  AND
  (assigned_to = auth.uid())
);

-- B. STORAGE BUCKET RLS (scans)
-- ============================================

-- Path format: company_id/filename
-- 1. Developer can do everything
CREATE POLICY "dev_scans_all"
ON storage.objects FOR ALL
TO authenticated
USING (
  bucket_id = 'scans' AND check_is_developer(auth.uid())
)
WITH CHECK (
  bucket_id = 'scans' AND check_is_developer(auth.uid())
);

-- 2. Users (Owner/Admin) can see their company folder
-- (We use simple check: if path starts with their company_id)
CREATE POLICY "user_scans_read_company"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'scans' 
  AND 
  (storage.foldername(name))[1] = get_user_company_id()::text
);

-- 3. Users can upload to their own company folder
CREATE POLICY "user_scans_upload_company"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'scans' 
  AND 
  (storage.foldername(name))[1] = get_user_company_id()::text
);
