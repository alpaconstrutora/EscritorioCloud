-- ============================================
-- 030_ONBOARDING_V2.SQL
-- Enhancements: Contract & Payment tracking
-- ============================================

-- 1. Add columns for Contract & Payment
ALTER TABLE companies
ADD COLUMN IF NOT EXISTS terms_accepted_at TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
ADD COLUMN IF NOT EXISTS payment_method TEXT,
ADD COLUMN IF NOT EXISTS subscription_start_at TIMESTAMPTZ;

-- 2. Create index for analytics
CREATE INDEX IF NOT EXISTS idx_companies_payment_status ON companies(payment_status);
