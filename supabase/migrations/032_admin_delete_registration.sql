-- ============================================
-- 032_ADMIN_DELETE_REGISTRATION.SQL
-- Permite exclusão completa de cadastro para testes
-- ============================================

-- Função para deletar um usuário do auth.users (Requer SECURITY DEFINER)
CREATE OR REPLACE FUNCTION delete_registration_admin(target_company_id UUID, target_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- 1. Verificar se quem está chamando é um developer
  IF NOT EXISTS (
    SELECT 1 FROM public.user_profiles 
    WHERE id = auth.uid() AND role = 'developer'
  ) THEN
    RAISE EXCEPTION 'Acesso negado: Apenas desenvolvedores podem excluir cadastros.';
  END IF;

  -- 2. Deletar da public.companies
  -- (O ON DELETE CASCADE nas tabelas vinculadas cuidará do resto na public)
  DELETE FROM public.companies WHERE id = target_company_id;

  -- 3. Deletar do auth.users (apenas se o ID foi fornecido)
  IF target_user_id IS NOT NULL THEN
    DELETE FROM auth.users WHERE id = target_user_id;
  END IF;

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
