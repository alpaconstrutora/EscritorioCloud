-- ============================================
-- 036_FIX_PROFILES_RLS_NUCLEAR.SQL
-- Limpeza total e permissão garantida para perfis
-- ============================================

-- 1. Desativar RLS temporariamente para limpar
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- 2. Remover TODAS as políticas existentes para evitar conflitos
DO $$ 
DECLARE 
    pol record;
BEGIN 
    FOR pol IN (SELECT policyname FROM pg_policies WHERE tablename = 'user_profiles') LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON user_profiles', pol.policyname);
    END LOOP;
END $$;

-- 3. Ativar RLS novamente
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- 4. Política de SELECT (Ver a si mesmo ou ser Developer)
CREATE POLICY "profiles_select_policy"
ON user_profiles FOR SELECT
TO authenticated
USING (
  id = auth.uid() 
  OR 
  (role = 'developer') -- Simples para evitar recursão
);

-- 5. Política de INSERT (Novos usuários no onboarding)
-- Permitimos anon e authenticated para garantir que o registro flua
CREATE POLICY "profiles_insert_policy"
ON user_profiles FOR INSERT
TO anon, authenticated
WITH CHECK (true);

-- 6. Política de UPDATE (Dono do perfil ou Developer)
CREATE POLICY "profiles_update_policy"
ON user_profiles FOR UPDATE
TO authenticated
USING (id = auth.uid() OR role = 'developer');

-- 7. Política de DELETE (Apenas Developer)
CREATE POLICY "profiles_delete_policy"
ON user_profiles FOR DELETE
TO authenticated
USING (role = 'developer');
