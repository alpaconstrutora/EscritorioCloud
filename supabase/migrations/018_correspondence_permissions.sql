-- ============================================
-- 018_CORRESPONDENCE_PERMISSIONS.SQL
-- Enable granular assignment of correspondences
-- ============================================

-- 1. Add assigned_to column (if not exists)
ALTER TABLE correspondences 
ADD COLUMN IF NOT EXISTS assigned_to UUID REFERENCES auth.users(id);

-- 2. Create Index for performance
CREATE INDEX IF NOT EXISTS idx_correspondences_assigned_to ON correspondences(assigned_to);

-- 3. Update RLS Policy
-- DROP existing policy to be safe
DROP POLICY IF EXISTS "Company correspondence access" ON correspondences;

-- RECREATE Policies with Granular Logic

-- A. Owners/Admins/Developers: View ALL in their company
CREATE POLICY "Admins view all company correspondence"
ON correspondences FOR SELECT
TO authenticated
USING (
  (company_id = get_user_company_id()) 
  AND 
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin', 'developer')
  ))
);

-- B. Members: View ONLY assigned to them OR public (if we decide NULL is public, 
-- but user said "escolher qual usuário", so maybe default is private?)
-- Let's make it STRICT: Members only see if assigned_to = their ID.
CREATE POLICY "Members view assigned correspondence"
ON correspondences FOR SELECT
TO authenticated
USING (
  (company_id = get_user_company_id()) 
  AND 
  (assigned_to = auth.uid())
);

-- C. Write Permissions (Admins Only)
CREATE POLICY "Admins manage correspondence"
ON correspondences FOR ALL
TO authenticated
USING (
  (company_id = get_user_company_id()) 
  AND 
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin', 'developer')
  ))
)
WITH CHECK (
  (company_id = get_user_company_id()) 
  AND 
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role IN ('owner', 'admin', 'developer')
  ))
);
