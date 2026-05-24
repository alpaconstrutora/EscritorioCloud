-- ============================================
-- ESCRITÓRIO CLOUD — TTS E-commerce Hub Schema
-- ============================================

-- ============================================
-- 1. TTS METRICS (Dashboard Elegibility)
-- ============================================
CREATE TABLE tts_metrics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  reference_month DATE NOT NULL, -- e.g. 2026-05-01
  interstate_percentage NUMERIC(5,2) DEFAULT 0.00,
  total_revenue NUMERIC(15,2) DEFAULT 0.00,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(company_id, reference_month)
);

CREATE INDEX idx_tts_metrics_company ON tts_metrics(company_id);

-- ============================================
-- 2. TTS DOCUMENTS (Compliance Vault)
-- ============================================
CREATE TABLE tts_documents (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES auth.users(id),
  title TEXT NOT NULL,
  doc_type TEXT NOT NULL DEFAULT 'general' CHECK (doc_type IN ('avcb', 'contract', 'iptu', 'certificate', 'logistics', 'general')),
  file_url TEXT NOT NULL,
  expiration_date DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tts_documents_company ON tts_documents(company_id);

-- ============================================
-- 3. TTS OPERATIONAL EVIDENCE (Motor de Evidências)
-- ============================================
CREATE TABLE tts_operational_evidence (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  uploaded_by UUID REFERENCES auth.users(id),
  evidence_type TEXT NOT NULL DEFAULT 'entrada' CHECK (evidence_type IN ('entrada', 'saida', 'estoque_segregado', 'outro')),
  invoice_number TEXT,
  file_url TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tts_evidence_company ON tts_operational_evidence(company_id);
CREATE INDEX idx_tts_evidence_type ON tts_operational_evidence(company_id, evidence_type);

-- ============================================
-- RLS POLICIES
-- ============================================

-- Enable RLS
ALTER TABLE tts_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE tts_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE tts_operational_evidence ENABLE ROW LEVEL SECURITY;

-- We rely on the existing get_user_company_id() function from 001_initial_schema.sql

-- TTS Metrics: company isolation
CREATE POLICY "Company TTS metrics access"
  ON tts_metrics FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- TTS Documents: company isolation
CREATE POLICY "Company TTS document access"
  ON tts_documents FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- TTS Evidence: company isolation
CREATE POLICY "Company TTS evidence access"
  ON tts_operational_evidence FOR ALL
  USING (company_id = get_user_company_id())
  WITH CHECK (company_id = get_user_company_id());

-- ============================================
-- TRIGGERS
-- ============================================
CREATE TRIGGER tts_metrics_updated_at BEFORE UPDATE ON tts_metrics
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tts_documents_updated_at BEFORE UPDATE ON tts_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
