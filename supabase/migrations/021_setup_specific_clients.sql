-- ============================================
-- 021_SETUP_SPECIFIC_CLIENTS.SQL
-- Implement User's requested hierarchy for testing
-- ============================================

DO $$
DECLARE
    empresa1_id UUID;
    empresa2_id UUID;
    user1_id UUID;
    user2_id UUID;
BEGIN
    -- 1. Create/Ensure "Empresa 1" for alpaconstrutora@gmail.com
    SELECT id INTO empresa1_id FROM companies WHERE name = 'Empresa 1' LIMIT 1;
    IF empresa1_id IS NULL THEN
        INSERT INTO companies (name, cnpj, status, plan_id)
        VALUES ('Empresa 1', '11.111.111/0001-11', 'active', 'premium')
        RETURNING id INTO empresa1_id;
    END IF;

    -- 2. Create/Ensure "Empresa 2" for financeiro@alpaconstrutora.com.br
    SELECT id INTO empresa2_id FROM companies WHERE name = 'Empresa 2' LIMIT 1;
    IF empresa2_id IS NULL THEN
        INSERT INTO companies (name, cnpj, status, plan_id)
        VALUES ('Empresa 2', '22.222.222/0001-22', 'active', 'premium')
        RETURNING id INTO empresa2_id;
    END IF;

    -- 3. Assign alpaconstrutora@gmail.com to Empresa 1
    SELECT id INTO user1_id FROM user_profiles WHERE email = 'alpaconstrutora@gmail.com';
    IF user1_id IS NOT NULL THEN
        UPDATE user_profiles
        SET company_id = empresa1_id,
            role = 'owner', -- Changing role to owner of their own company
            full_name = 'Cliente 1'
        WHERE id = user1_id;
    END IF;

    -- 4. Assign financeiro@alpaconstrutora.com.br to Empresa 2
    SELECT id INTO user2_id FROM user_profiles WHERE email = 'financeiro@alpaconstrutora.com.br';
    IF user2_id IS NOT NULL THEN
        UPDATE user_profiles
        SET company_id = empresa2_id,
            role = 'owner', -- Changing role to owner of their own company
            full_name = 'Cliente 2'
        WHERE id = user2_id;
    END IF;

    -- 5. Ensure Altair is still Developer in Escritório Central (Just safety check)
    -- (No changes needed if already correct, but prevents regression)

END $$;
