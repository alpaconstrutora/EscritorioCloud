-- ============================================
-- 029_FINANCE_V2.SQL
-- Enhancements: Recurring Transactions & Attachments
-- ============================================

-- 1. ADD ATTACHMENT TO TRANSACTIONS
ALTER TABLE finance_transactions
ADD COLUMN IF NOT EXISTS attachment_url TEXT;

-- 2. RECURRING TRANSACTIONS TABLE
CREATE TABLE IF NOT EXISTS finance_recurring (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    category_id UUID REFERENCES finance_categories(id) ON DELETE SET NULL,
    
    interval TEXT NOT NULL CHECK (interval IN ('monthly', 'yearly', 'weekly')),
    day_of_month INTEGER NOT NULL CHECK (day_of_month BETWEEN 1 AND 31),
    
    active BOOLEAN DEFAULT TRUE,
    last_generated_at DATE,
    next_due_date DATE NOT NULL,
    
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. INDEXES
CREATE INDEX idx_finance_recurring_company ON finance_recurring(company_id);
CREATE INDEX idx_finance_recurring_active ON finance_recurring(company_id, active);

-- 4. RLS
ALTER TABLE finance_recurring ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company recurring access"
  ON finance_recurring FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- 5. TRIGGER
CREATE TRIGGER finance_recurring_updated_at BEFORE UPDATE ON finance_recurring
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
