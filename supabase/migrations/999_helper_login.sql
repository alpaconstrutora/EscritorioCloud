-- ============================================
-- 999_HELPER_LOGIN.SQL (Para testes)
-- ============================================

-- 1. Listar todos os clientes cadastrados (não developers)
SELECT 
    u.email, 
    u.full_name,
    c.name as company_name, 
    c.status,
    c.plan_id
FROM user_profiles u 
JOIN companies c ON u.company_id = c.id 
WHERE u.role != 'developer';

-- 2. (OPCIONAL) Resetar a senha de um usuário específico para '123456'
-- Substitua 'SEU_EMAIL_AQUI' pelo email do cliente acima
-- UPDATE auth.users 
-- SET encrypted_password = crypt('123456', gen_salt('bf')) 
-- WHERE email = 'SEU_EMAIL_AQUI';
