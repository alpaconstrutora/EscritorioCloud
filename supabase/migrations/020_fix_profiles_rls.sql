-- ============================================
-- 020_FIX_PROFILES_RLS.SQL
-- Allow developers to see ALL user profiles
-- ============================================

-- Drop existing policy if it conflicts (or we can just add a new one)
-- Let's add a specific policy for developers.

CREATE POLICY "Developers view all profiles"
ON user_profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  )
);

-- Ensure the 'financeiro' user has a password set (if created via script it does)
-- The script used 'password123'.

-- Also, let's make sure the 'Alpa Construtora' company is clearly named so it's easy to identity in the dropdown.
-- (It is named 'Alpa Construtora')
