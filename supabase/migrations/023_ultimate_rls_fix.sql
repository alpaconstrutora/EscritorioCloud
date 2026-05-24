-- ============================================
-- 023_ULTIMATE_RLS_FIX.SQL
-- Resolvendo recursividade e garantindo acesso
-- ============================================

-- 1. Desabilitar temporariamente RLS para limpar as políticas sem erro de dependência
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- 2. Remover TODAS as políticas antigas da user_profiles para começar do zero
DROP POLICY IF EXISTS "Users can view own company members" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Developers view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can always view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view members of their company" ON user_profiles;
DROP POLICY IF EXISTS "Developers can see everything" ON user_profiles;

-- 3. Recriar políticas SEM usar a função get_user_company_id() para evitar recursão
-- A política de leitura do PRÓPRIO perfil deve ser a mais simples possível:
CREATE POLICY "profile_read_own"
ON user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- Política para ver membros da mesma empresa (Subquery direta em vez de função)
CREATE POLICY "profile_read_company"
ON user_profiles FOR SELECT
TO authenticated
USING (
  company_id = (SELECT u.company_id FROM user_profiles u WHERE u.id = auth.uid())
);

-- Política para Super Admin (Developer) ver tudo
CREATE POLICY "profile_read_all_dev"
ON user_profiles FOR SELECT
TO authenticated
USING (
  (SELECT u.role FROM user_profiles u WHERE u.id = auth.uid()) = 'developer'
);

-- Política de atualização (Sempre o próprio user)
CREATE POLICY "profile_update_own"
ON user_profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

-- 4. Re-habilitar RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- 5. Garantir que o Altair é Developer
UPDATE user_profiles 
SET role = 'developer', full_name = 'Altair Rosa' 
WHERE email = 'altair.rosa@alpaconstrutora.com.br';
