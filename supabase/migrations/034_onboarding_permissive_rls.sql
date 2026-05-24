-- ============================================
-- 034_ONBOARDING_PERMISSIVE_RLS.SQL
-- Permitir que novos usuários criem empresa e perfil
-- ============================================

-- 1. Permitir INSERT na tabela companies
-- Permitimos para 'anon' e 'authenticated' para evitar travas no fluxo de signup
DROP POLICY IF EXISTS "authenticated_create_companies" ON companies;
DROP POLICY IF EXISTS "anyone_can_create_companies" ON companies;

CREATE POLICY "anyone_can_create_companies"
ON public.companies FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- 2. Permitir INSERT na tabela user_profiles
-- O usuário precisa conseguir criar seu próprio perfil após o signup
DROP POLICY IF EXISTS "authenticated_create_profile" ON user_profiles;
DROP POLICY IF EXISTS "anyone_can_create_profile" ON user_profiles;

CREATE POLICY "anyone_can_create_profile"
ON public.user_profiles FOR INSERT
TO anon, authenticated
WITH CHECK (true); 

-- 3. Garantir que o Owner possa deletar sua própria empresa (necessário para seus testes de limpeza)
DROP POLICY IF EXISTS "owners_delete_own_company" ON companies;
CREATE POLICY "owners_delete_own_company"
ON public.companies FOR DELETE
TO authenticated
USING (
    id IN (
        SELECT company_id FROM user_profiles 
        WHERE id = auth.uid() AND role = 'owner'
    )
);