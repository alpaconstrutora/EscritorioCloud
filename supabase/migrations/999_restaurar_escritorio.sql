-- ============================================
-- 999_RESTAURAR_ESCRITORIO.SQL
-- Executar no EDITOR SQL do Supabase Dashboard
-- ============================================

DO $$
DECLARE
    v_office_id UUID;
    v_user_id UUID;
    v_developer_email TEXT := 'altair.rosa@alpaconstrutora.com.br';
BEGIN
    -- 1. Recriar a Empresa do Escritório
    -- Verificamos se já existe por segurança
    SELECT id INTO v_office_id FROM companies WHERE name = 'Escritório Central' OR cnpj = '00.000.000/0000-01' LIMIT 1;
    
    IF v_office_id IS NULL THEN
        INSERT INTO companies (name, cnpj, status, plan_id)
        VALUES ('Escritório Central', '00.000.000/0000-01', 'active', 'premium')
        RETURNING id INTO v_office_id;
        RAISE NOTICE 'Empresa Escritório Central recriada. ID: %', v_office_id;
    ELSE
        UPDATE companies SET status = 'active' WHERE id = v_office_id;
        RAISE NOTICE 'Empresa Escritório Central já existia. Status ativado.';
    END IF;

    -- 2. Verificar se o Usuário ainda existe no Auth
    SELECT id INTO v_user_id FROM auth.users WHERE email = v_developer_email LIMIT 1;
    
    IF v_user_id IS NOT NULL THEN
        -- Recriar o perfil de Developer vinculado à empresa
        -- Se o cascade delete funcionou, o registro em user_profiles foi removido
        INSERT INTO user_profiles (id, company_id, full_name, email, role)
        VALUES (v_user_id, v_office_id, 'Altair Rosa', v_developer_email, 'developer')
        ON CONFLICT (id) DO UPDATE 
        SET company_id = v_office_id, 
            role = 'developer',
            full_name = 'Altair Rosa';
            
        RAISE NOTICE 'Perfil Developer restaurado para o usuário %', v_developer_email;
    ELSE
        RAISE NOTICE 'AVISO: O usuário % não foi encontrado no Auth. Por favor, cadastre-se novamente no sistema e depois rode este script para ganhar acesso developer.', v_developer_email;
    END IF;
END $$;
