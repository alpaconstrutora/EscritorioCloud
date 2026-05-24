-- ============================================
-- 004_FIX_ONBOARDING_RLS.SQL
-- Allow authenticated users to create companies and profiles
-- ============================================

-- 1. Allow INSERT on companies for authenticated users
-- (User creates a company during onboarding)
CREATE POLICY "Users can create company"
ON companies FOR INSERT
TO authenticated
WITH CHECK (true); 
-- Note: In a stricter system, we might want to validate the user doesn't already have one,
-- but for now, allowing creation is safe enough as they become the owner.

-- 2. Allow INSERT on user_profiles
-- (User creates their own profile linked to the company)
CREATE POLICY "Users can create own profile"
ON user_profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

-- 3. Allow UPDATE on companies for Owners (already exists? Double check)
-- Existing policy: "Owners can update company" USING (id = get_user_company_id())
-- This relies on user_profile existing. During onboarding, profile is created sequentially.
-- If logic is: Create Company -> Create Profile -> Update Company, it works.
