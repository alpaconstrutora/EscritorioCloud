-- ============================================
-- 019_FIX_HIERARCHY.SQL (Revised)
-- Separate Office (Altair) from Clients (Alpa)
-- ============================================

DO $$
DECLARE
    office_company_id UUID;
    alpa_company_id UUID;
    developer_user_id UUID;
    client_owner_user_id UUID;
    client_finance_user_id UUID;
BEGIN
    -- 1. Ensure "Escritório Central" exists for Altair
    -- Get ID if exists
    SELECT id INTO office_company_id FROM companies WHERE name = 'Escritório Central' LIMIT 1;
    
    -- If not, create
    IF office_company_id IS NULL THEN
        INSERT INTO companies (name, cnpj, status, plan_id)
        VALUES ('Escritório Central', '00.000.000/0000-01', 'active', 'premium')
        RETURNING id INTO office_company_id;
    END IF;

    -- 2. Move Altair to "Escritório Central" as Developer/SuperAdmin
    -- Need to find user ID by email first
    SELECT id INTO developer_user_id FROM user_profiles WHERE email = 'altair.rosa@alpaconstrutora.com.br';
    
    IF developer_user_id IS NOT NULL THEN
        UPDATE user_profiles
        SET company_id = office_company_id,
            role = 'developer'
        WHERE id = developer_user_id;
    END IF;

    -- 3. Ensure "Alpa Construtora" exists for Clients
    SELECT id INTO alpa_company_id FROM companies WHERE name = 'Alpa Construtora' LIMIT 1;
     -- (We assume alpa_company_id exists, otherwise we should create it, but we did that in 016)

    -- 4. Move "Alpaconstrutora@gmail.com" to "Alpa Construtora" as Owner
    SELECT id INTO client_owner_user_id FROM user_profiles WHERE email = 'alpaconstrutora@gmail.com';
    IF client_owner_user_id IS NOT NULL THEN
        UPDATE user_profiles
        SET company_id = alpa_company_id,
            role = 'owner'
        WHERE id = client_owner_user_id;
    END IF;

    -- 5. Move "Financeiro" to "Alpa Construtora" as Member (if exists)
    SELECT id INTO client_finance_user_id FROM user_profiles WHERE email = 'financeiro@alpaconstrutora.com.br';
    IF client_finance_user_id IS NOT NULL THEN
        UPDATE user_profiles
        SET company_id = alpa_company_id,
            role = 'member'
        WHERE id = client_finance_user_id;
    END IF;
    
END $$;


-- ============================================
-- FIX RLS FOR DEVELOPER TO SEE ALL CORRESPONDENCES
-- ============================================

DROP POLICY IF EXISTS "Admins view all company correspondence" ON correspondences;
DROP POLICY IF EXISTS "Admins manage correspondence" ON correspondences;
DROP POLICY IF EXISTS "Developers view all" ON correspondences;
DROP POLICY IF EXISTS "Developers manage all" ON correspondences;

-- A. Developers: View ALL (Cross-Company)
CREATE POLICY "Developers view all"
ON correspondences FOR SELECT
TO authenticated
USING (
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  ))
  OR
  (company_id = get_user_company_id()) -- Normal admins see their own
);

-- B. Developers: Manage ALL
CREATE POLICY "Developers manage all"
ON correspondences FOR ALL
TO authenticated
USING (
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  ))
  OR
  (company_id = get_user_company_id())
)
WITH CHECK (
  (EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  ))
  OR
  (company_id = get_user_company_id())
);
