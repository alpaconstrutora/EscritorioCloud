-- ============================================
-- 037_LOCKDOWN_CRITICAL_RLS.SQL
-- Fecha policies permissivas de companies/user_profiles
-- e move o cadastro inicial para uma RPC controlada.
-- ============================================

-- Helpers hardened against search_path hijacking.
CREATE OR REPLACE FUNCTION public.check_is_developer(user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = user_id
      AND role = 'developer'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.get_user_company_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT company_id
  FROM public.user_profiles
  WHERE id = auth.uid()
$$;

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role
  FROM public.user_profiles
  WHERE id = auth.uid()
$$;

-- Rebuild companies policies from a known-safe baseline.
ALTER TABLE public.companies ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN (
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'companies'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.companies', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "companies_developer_select_all"
ON public.companies FOR SELECT
TO authenticated
USING (public.check_is_developer(auth.uid()));

CREATE POLICY "companies_user_select_own"
ON public.companies FOR SELECT
TO authenticated
USING (id = public.get_user_company_id());

CREATE POLICY "companies_developer_update_all"
ON public.companies FOR UPDATE
TO authenticated
USING (public.check_is_developer(auth.uid()))
WITH CHECK (public.check_is_developer(auth.uid()));

CREATE POLICY "companies_owner_admin_update_own"
ON public.companies FOR UPDATE
TO authenticated
USING (
  id = public.get_user_company_id()
  AND EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = auth.uid()
      AND role IN ('owner', 'admin')
  )
)
WITH CHECK (
  id = public.get_user_company_id()
  AND EXISTS (
    SELECT 1
    FROM public.user_profiles
    WHERE id = auth.uid()
      AND role IN ('owner', 'admin')
  )
);

CREATE POLICY "companies_developer_delete_all"
ON public.companies FOR DELETE
TO authenticated
USING (public.check_is_developer(auth.uid()));

-- Rebuild user_profiles policies from a known-safe baseline.
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  pol record;
BEGIN
  FOR pol IN (
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'user_profiles'
  ) LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.user_profiles', pol.policyname);
  END LOOP;
END $$;

CREATE POLICY "profiles_user_select_self"
ON public.user_profiles FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "profiles_developer_select_all"
ON public.user_profiles FOR SELECT
TO authenticated
USING (public.check_is_developer(auth.uid()));

CREATE POLICY "profiles_user_update_self"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid()
  AND company_id = public.get_user_company_id()
  AND role = public.get_user_role()
);

CREATE POLICY "profiles_developer_update_all"
ON public.user_profiles FOR UPDATE
TO authenticated
USING (public.check_is_developer(auth.uid()))
WITH CHECK (public.check_is_developer(auth.uid()));

CREATE POLICY "profiles_developer_delete_all"
ON public.user_profiles FOR DELETE
TO authenticated
USING (public.check_is_developer(auth.uid()));

-- Controlled onboarding entrypoint. Direct client inserts remain blocked by RLS.
CREATE OR REPLACE FUNCTION public.create_onboarding_owner_profile(
  p_company_name TEXT,
  p_full_name TEXT,
  p_email TEXT,
  p_plan_id TEXT DEFAULT 'basic',
  p_cnpj TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_id UUID;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_profiles WHERE id = v_user_id) THEN
    RAISE EXCEPTION 'PROFILE_ALREADY_EXISTS';
  END IF;

  INSERT INTO public.companies (
    name,
    cnpj,
    plan_id,
    onboarding_step,
    status
  )
  VALUES (
    COALESCE(NULLIF(BTRIM(p_company_name), ''), 'Nova Empresa'),
    NULLIF(BTRIM(p_cnpj), ''),
    COALESCE(NULLIF(BTRIM(p_plan_id), ''), 'basic'),
    'company_data',
    'draft'
  )
  RETURNING id INTO v_company_id;

  INSERT INTO public.user_profiles (
    id,
    company_id,
    full_name,
    email,
    role
  )
  VALUES (
    v_user_id,
    v_company_id,
    COALESCE(NULLIF(BTRIM(p_full_name), ''), 'Usuario'),
    COALESCE(NULLIF(BTRIM(auth.jwt() ->> 'email'), ''), NULLIF(BTRIM(p_email), ''), ''),
    'owner'
  );

  RETURN v_company_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_onboarding_owner_profile(TEXT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_onboarding_owner_profile(TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
