-- Query to check company status and plan
SELECT c.id, c.name, c.status, c.plan_id 
FROM companies c 
JOIN user_profiles u ON u.company_id = c.id 
WHERE u.email = 'altair.rosa@alpaconstrutora.com.br';
