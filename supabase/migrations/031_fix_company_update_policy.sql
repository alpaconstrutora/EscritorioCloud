-- Allow users to update their own company if they are linked via user_profiles
DROP POLICY IF EXISTS "Users can update own company" ON companies;

CREATE POLICY "Users can update own company"
ON companies FOR UPDATE
TO authenticated
USING (
    id IN (
        SELECT company_id 
        FROM user_profiles 
        WHERE id = auth.uid()
    )
);
