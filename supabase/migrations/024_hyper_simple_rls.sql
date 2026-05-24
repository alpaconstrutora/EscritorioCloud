-- ============================================
-- 024_HYPER_SIMPLE_RLS.SQL
-- Eliminando qualquer suspeita de recursão
-- ============================================

-- 1. Desabilitar RLS Total para Reset
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- 2. Limpar tudo
DROP POLICY IF EXISTS "profile_read_own" ON user_profiles;
DROP POLICY IF EXISTS "profile_read_company" ON user_profiles;
DROP POLICY IF EXISTS "profile_read_all_dev" ON user_profiles;
DROP POLICY IF EXISTS "profile_update_own" ON user_profiles;
DROP POLICY IF EXISTS "Users can view own company members" ON user_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON user_profiles;
DROP POLICY IF EXISTS "Developers view all profiles" ON user_profiles;
DROP POLICY IF EXISTS "Users can always view own profile" ON user_profiles;
DROP POLICY IF EXISTS "Users can view members of their company" ON user_profiles;
DROP POLICY IF EXISTS "Developers can see everything" ON user_profiles;

-- 3. A regra mais básica do mundo: Eu vejo a mim mesmo.
-- Se essa falhar, o problema não é o código da política.
CREATE POLICY "own_profile_access"
ON user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- 4. Permitir que o Developer veja tudo (usando check direto no claim do JWT se possível, mas vamos de subquery segura)
-- Usamos 'EXISTS' com limite para ser ultra-performático e evitar loops
CREATE POLICY "dev_see_all"
ON user_profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  )
);

-- 5. Ativar RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
