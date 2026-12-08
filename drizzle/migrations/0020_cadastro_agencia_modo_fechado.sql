ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS criada_por uuid,
  ADD COLUMN IF NOT EXISTS responsavel_nome text,
  ADD COLUMN IF NOT EXISTS onboarding_concluido_em timestamptz;
CREATE UNIQUE INDEX IF NOT EXISTS organizations_criada_por_uniq ON public.organizations (criada_por) WHERE criada_por IS NOT NULL;

CREATE TABLE public.saas_liberacoes (
  email text PRIMARY KEY CHECK (email = lower(email)),
  criado_em timestamptz NOT NULL DEFAULT now(),
  usado_em timestamptz,
  org_id uuid REFERENCES public.organizations(id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saas_liberacoes TO authenticated;
GRANT ALL ON public.saas_liberacoes TO service_role;
ALTER TABLE public.saas_liberacoes ENABLE ROW LEVEL SECURITY;
CREATE POLICY saas_liberacoes_plataforma ON public.saas_liberacoes FOR ALL TO authenticated
  USING (private.is_platform_admin()) WITH CHECK (private.is_platform_admin());

CREATE OR REPLACE FUNCTION public.pode_criar_agencia()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role <> 'cliente')
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.org_id IS NULL AND p.cliente_id IS NULL)
    AND EXISTS (SELECT 1 FROM public.saas_liberacoes l JOIN auth.users u ON lower(u.email) = l.email
                WHERE u.id = auth.uid() AND l.usado_em IS NULL)
$$;

CREATE OR REPLACE FUNCTION public.criar_agencia(_nome text, _responsavel text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid := auth.uid(); _org uuid; _email text;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  _nome := btrim(coalesce(_nome,'')); _responsavel := btrim(coalesce(_responsavel,''));
  IF length(_nome) < 2 OR length(_nome) > 120 OR length(_responsavel) < 2 OR length(_responsavel) > 120 THEN
    RAISE EXCEPTION 'Informe o nome da agência e do responsável (2 a 120 caracteres)';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('criar_agencia:' || _uid::text));
  SELECT id INTO _org FROM public.organizations WHERE criada_por = _uid;
  IF _org IS NOT NULL THEN RETURN _org; END IF;  -- envio repetido
  IF NOT public.pode_criar_agencia() THEN RAISE EXCEPTION 'Cadastro de agência não liberado para esta conta'; END IF;
  SELECT lower(email) INTO _email FROM auth.users WHERE id = _uid;
  PERFORM 1 FROM public.saas_liberacoes WHERE email = _email AND usado_em IS NULL FOR UPDATE;
  INSERT INTO public.organizations (name, criada_por, responsavel_nome, onboarding_concluido_em)
    VALUES (_nome, _uid, _responsavel, now()) RETURNING id INTO _org;
  INSERT INTO public.memberships (user_id, org_id, role) VALUES (_uid, _org, 'admin');
  UPDATE public.profiles SET org_id = _org, nome = coalesce(nullif(nome, email), _responsavel) WHERE id = _uid;
  DELETE FROM public.user_roles WHERE user_id = _uid AND role = 'cliente';
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, 'admin') ON CONFLICT DO NOTHING;
  UPDATE public.saas_liberacoes SET usado_em = now(), org_id = _org WHERE email = _email;
  RETURN _org;
END $$;
REVOKE EXECUTE ON FUNCTION public.pode_criar_agencia() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.criar_agencia(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.pode_criar_agencia() TO authenticated;
GRANT EXECUTE ON FUNCTION public.criar_agencia(text, text) TO authenticated;