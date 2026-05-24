-- ============================================
-- 012_MANUAL_STORAGE_GUIDE.SQL (Non-Exec)
-- ============================================

-- O erro "must be owner of table objects" indica que seu usuário SQL 
-- não tem permissão para alterar as políticas de Storage via SQL Editor.
-- Isso é comum em projetos Supabase onde o Storage é gerido por outro sistema.

-- --------------------------------------------
-- SOLUÇÃO MANUAL (1 Minuto):
-- --------------------------------------------

-- 1. Abra o Painel do Supabase no navegador.
-- 2. Vá em "Storage" (ícone de pasta na esquerda).
-- 3. Clique em "New Bucket".
--    Nome: scans
--    Public bucket: SIM (Check "Public bucket")
--    Clique em "Save".

-- 4. Depois de criar, clique na aba "Policies" (no topo da tela do Storage).
-- 5. Procure o bucket "scans".
-- 6. Clique em "New Policy" -> "For full customization".
--    Nome: Allow Access to Scans
--    Allowed operations: SELECT, INSERT, UPDATE, DELETE (Marque todos)
--    Target roles: authenticated (Marque "authenticated")
--    USING expression: bucket_id = 'scans'
--    WITH CHECK expression: bucket_id = 'scans'

-- 7. Clique em "Review" e depois "Save".

-- PRONTO! O upload vai funcionar.
