-- ============================================
-- 022_FIX_PROFILES_RLS_FINAL.SQL
-- Ensure profile visibility and premium labels
-- ============================================

-- 1. Remove recursive policies that might be failing
DROP POLICY IF EXISTS "Users can view own company members" ON user_profiles;
DROP POLICY IF EXISTS "Developers view all profiles" ON user_profiles;

-- 2. Create simple, non-recursive base policy for own profile
CREATE POLICY "Users can always view own profile"
ON user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

-- 3. Create policy for company members (using a more stable check)
-- We'll use the metadata if available or just a direct check
CREATE POLICY "Users can view members of their company"
ON user_profiles FOR SELECT
TO authenticated
USING (
  company_id = (SELECT company_id FROM user_profiles WHERE id = auth.uid())
);

-- 4. Create explicit developer policy (Super Admin)
CREATE POLICY "Developers can see everything"
ON user_profiles FOR SELECT
TO authenticated
USING (
  (SELECT role FROM user_profiles WHERE id = auth.uid()) = 'developer'
);

-- 5. Final check on Altair's profile data
UPDATE user_profiles
SET full_name = 'Altair Rosa',
    role = 'developer'
WHERE email = 'altair.rosa@alpaconstrutora.com.br';
