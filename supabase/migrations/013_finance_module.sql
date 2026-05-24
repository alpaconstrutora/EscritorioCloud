-- ============================================
-- 013_FINANCE_MODULE.SQL
-- Schema for Accounts Payable/Receivable
-- ============================================

-- 1. FINANCE CATEGORIES (e.g. "Marketing", "Sales", "Office")
CREATE TABLE finance_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')), -- 'income' (Receita) or 'expense' (Despesa)
    color TEXT DEFAULT 'bg-gray-100 text-gray-800',           -- For UI badges
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. FINANCE TRANSACTIONS (The core table)
CREATE TABLE finance_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('income', 'expense')),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled', 'overdue')),
    category_id UUID REFERENCES finance_categories(id) ON DELETE SET NULL,
    
    due_date DATE NOT NULL,          -- Vencimento
    paid_at DATE,                    -- Data do Pagamento (Real)
    
    attachment_url TEXT,             -- Link to invoice/receipt (can use 'documents' bucket later)
    notes TEXT,
    
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. INDEXES
CREATE INDEX idx_finance_categories_company ON finance_categories(company_id);
CREATE INDEX idx_finance_transactions_company ON finance_transactions(company_id);
CREATE INDEX idx_finance_transactions_dates ON finance_transactions(company_id, due_date);
CREATE INDEX idx_finance_transactions_status ON finance_transactions(company_id, status);

-- 4. RLS POLICIES

-- Enable RLS
ALTER TABLE finance_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance_transactions ENABLE ROW LEVEL SECURITY;

-- Categories Policies
CREATE POLICY "Company category access"
  ON finance_categories FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- Transactions Policies
CREATE POLICY "Company transaction access"
  ON finance_transactions FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- 5. TRIGGER FOR UPDATED_AT
CREATE TRIGGER finance_transactions_updated_at BEFORE UPDATE ON finance_transactions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
