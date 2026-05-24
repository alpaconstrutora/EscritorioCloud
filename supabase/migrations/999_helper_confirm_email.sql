-- ============================================
-- 999_HELPER_CONFIRM_EMAIL.SQL
-- ============================================

-- O Supabase bloqueia login se o email não estiver confirmado.
-- O script abaixo força a confirmação do email.

-- ATENÇÃO: Substitua 'EMAIL_DO_CLIENTE' pelo email que você está tentando logar.
UPDATE auth.users
SET email_confirmed_at = NOW()
WHERE email = 'altair.rosa@alpaconstrutora.com.br'; -- Exemplo baseado na imagem
