-- ============================================
-- 015_MANUAL_DOCUMENTS_GUIDE.SQL (Non-Exec)
-- ============================================

-- O erro "must be owner of table objects" indica que seu usuário SQL 
-- não tem permissão para alterar as políticas de Storage.

-- --------------------------------------------
-- SOLUÇÃO MANUAL (1 Minuto):
-- --------------------------------------------

-- 1. Abra o Painel do Supabase no navegador.
-- 2. Vá em "Storage" (ícone de pasta na esquerda).
-- 3. Clique em "New Bucket".
--    Nome: documents
--    Public bucket: SIM (Check "Public bucket")
--    Clique em "Save".

-- 4. Depois de criar, clique na aba "Policies" (no topo da tela do Storage).
-- 5. Procure o bucket "documents".
-- 6. Clique em "New Policy" -> "For full customization".
--    Nome: Allow Access to Documents
--    Allowed operations: SELECT, INSERT, UPDATE, DELETE (Marque todos)
--    Target roles: authenticated (Marque "authenticated")
--    USING expression: bucket_id = 'documents'
--    WITH CHECK expression: bucket_id = 'documents'

-- 7. Clique em "Review" e depois "Save".

-- PRONTO! O upload vai funcionar.
