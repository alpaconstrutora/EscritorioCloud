-- ============================================
-- 016_FIX_MISSING_CLIENT.SQL
-- Manually fix missing profile for altair.rosa
-- ============================================

-- 1. Create Company for Alpa Construtora
WITH new_company AS (
    INSERT INTO companies (name, cnpj, status, plan_id)
    VALUES ('Alpa Construtora', '00.000.000/0001-00', 'active', 'premium')
    RETURNING id
)

-- 2. Create User Profile linked to this company
INSERT INTO user_profiles (id, company_id, full_name, email, role)
SELECT 
    'c56af89c-7ed2-4377-a4c2-d087e33d3f89', -- ID from Auth User (found in debug script)
    id, 
    'Altair Rosa', 
    'altair.rosa@alpaconstrutora.com.br', 
    'owner'
FROM new_company;
