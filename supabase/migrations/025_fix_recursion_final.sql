-- ============================================
-- 025_FIX_RECURSION_FINAL.SQL
-- Quebrando o loop de recursão do RLS
-- ============================================

-- 1. Criar função que ignora o RLS (SECURITY DEFINER) para checar o cargo
-- Isso resolve o erro 'infinite recursion'
CREATE OR REPLACE FUNCTION check_is_developer(user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = user_id AND role = 'developer'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 2. Limpar tudo na tabela de perfis
ALTER TABLE user_profiles DISABLE ROW LEVEL SECURITY;

-- Remover políticas que causam loop
DROP POLICY IF EXISTS "own_profile_access" ON user_profiles;
DROP POLICY IF EXISTS "dev_see_all" ON user_profiles;
DROP POLICY IF EXISTS "profile_read_own" ON user_profiles;
DROP POLICY IF EXISTS "profile_read_company" ON user_profiles;
DROP POLICY IF EXISTS "profile_read_all_dev" ON user_profiles;

-- 3. Criar a regra base (Eu vejo a mim mesmo) - SEMPRE funciona e não é recursiva
CREATE POLICY "user_read_self"
ON user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- 4. Criar a regra de Admin usando a função "quebra-loop"
CREATE POLICY "developer_read_all"
ON user_profiles FOR SELECT
TO authenticated
USING (check_is_developer(auth.uid()));

-- 5. Re-ativar RLS
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- 6. Garantir que você é o Developer (Backup)
UPDATE user_profiles 
SET role = 'developer', full_name = 'Altair Rosa' 
WHERE email = 'altair.rosa@alpaconstrutora.com.br';
