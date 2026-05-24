-- ============================================
-- 003_ONBOARDING.SQL
-- Add columns to track onboarding progress
-- ============================================

-- 1. Add columns to companies table
ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS plan_id TEXT DEFAULT 'basic',
ADD COLUMN IF NOT EXISTS onboarding_step TEXT DEFAULT 'start',
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'draft';

-- 2. Add validation check for status
ALTER TABLE companies 
ADD CONSTRAINT check_company_status 
CHECK (status IN ('draft', 'pending_docs', 'pending_payment', 'pending_approval', 'active', 'suspended'));

-- 3. Create index for faster filtering by status
CREATE INDEX IF NOT EXISTS idx_companies_status ON companies(status);
