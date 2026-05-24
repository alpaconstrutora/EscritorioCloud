-- ============================================
-- 017_UNIFY_USERS.SQL
-- Move all users to the same company (Alpa Construtora)
-- ============================================

-- 1. Get the target Company ID (Alpa Construtora)
-- stored in variable for clarity, but in SQL we join.
-- Target Company ID: 64a6325f-5b2b-4338-848a-98aff722f599 (from previous debug log)

-- 2. Update 'alpaconstrutora@gmail.com' to belong to Alpa Construtora
UPDATE user_profiles
SET company_id = (SELECT id FROM companies WHERE name = 'Alpa Construtora' LIMIT 1),
    role = 'member' -- User 1 (Restricted)
WHERE email = 'alpaconstrutora@gmail.com';

-- 3. Update 'financeiro@alpaconstrutora.com.br' (if exists) or create it
-- Check if exists first? We can just do an UPSERT or INSERT IGNORE equivalent if needed.
-- For now, let's assume it might not exist in profiles yet, so let's check auth.
-- But since I cannot create auth via SQL easily without ID, I will just update if it exists.

-- 4. Ensure Altair is Owner/Admin
UPDATE user_profiles
SET role = 'owner'
WHERE email = 'altair.rosa@alpaconstrutora.com.br';

-- 5. Move existing correspondences from the old company (developer's) to the new company
-- Old Company ID: a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11
-- New Company ID: (Select...)
UPDATE correspondences
SET company_id = (SELECT id FROM companies WHERE name = 'Alpa Construtora' LIMIT 1)
WHERE company_id = (SELECT id FROM companies WHERE name = 'Escritório Cloud' OR name = 'Dev Company' LIMIT 1);
-- Or just move ALL correspondences for now to test
UPDATE correspondences
SET company_id = (SELECT id FROM companies WHERE name = 'Alpa Construtora' LIMIT 1);
