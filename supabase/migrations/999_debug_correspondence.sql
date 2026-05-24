-- Check Client Company ID
SELECT u.email, u.company_id, c.name 
FROM user_profiles u 
JOIN companies c ON u.company_id = c.id 
WHERE u.email = 'altair.rosa@alpaconstrutora.com.br';

-- Check Correspondences
SELECT id, company_id, subject, status, created_at 
FROM correspondences;
