-- ============================================
-- 009_FIX_ROLE_CONSTRAINT.SQL
-- Update role check constraint to include 'developer'
-- ============================================

-- 1. Drop the old constraint
ALTER TABLE user_profiles
DROP CONSTRAINT IF EXISTS user_profiles_role_check;

-- 2. Add the new constraint with 'developer' included
ALTER TABLE user_profiles
ADD CONSTRAINT user_profiles_role_check
CHECK (role IN ('developer', 'owner', 'admin', 'member'));

-- 3. Now try to promote the user again
UPDATE user_profiles
SET role = 'developer'
WHERE email = 'alpaconstrutora@gmail.com';
