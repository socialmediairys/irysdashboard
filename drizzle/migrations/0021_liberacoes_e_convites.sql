ALTER TABLE public.saas_liberacoes
  ADD COLUMN IF NOT EXISTS expira_em timestamptz,
  ADD COLUMN IF NOT EXISTS liberado_por uuid,
  ADD COLUMN IF NOT EXISTS revogado_em timestamptz;

CREATE OR REPLACE FUNCTION public.pode_criar_agencia()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT auth.uid() IS NOT NULL
    AND NOT EXISTS (SELECT 1 FROM public.memberships WHERE user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
    AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role <> 'cliente')
    AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.org_id IS NULL AND p.cliente_id IS NULL)
    AND EXISTS (SELECT 1 FROM public.saas_liberacoes l JOIN auth.users u ON lower(u.email) = l.email
                WHERE u.id = auth.uid() AND l.usado_em IS NULL AND l.revogado_em IS NULL
                  AND (l.expira_em IS NULL OR l.expira_em > now()))
$$;

CREATE OR REPLACE FUNCTION public.plataforma_liberar_email(_email text, _dias integer)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _e text := lower(btrim(coalesce(_email,''))); r public.saas_liberacoes;
BEGIN
  IF NOT private.is_platform_admin() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF _e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(_e) > 254 THEN RAISE EXCEPTION 'E-mail inválido'; END IF;
  IF _dias IS NULL OR _dias < 1 OR _dias > 90 THEN RAISE EXCEPTION 'Prazo deve ser de 1 a 90 dias'; END IF;
  SELECT * INTO r FROM public.saas_liberacoes WHERE email = _e FOR UPDATE;
  IF FOUND THEN
    IF r.usado_em IS NOT NULL THEN RAISE EXCEPTION 'Esta liberação já foi utilizada'; END IF;
    IF r.revogado_em IS NULL AND (r.expira_em IS NULL OR r.expira_em > now()) THEN RAISE EXCEPTION 'Já existe liberação ativa para este e-mail'; END IF;
    UPDATE public.saas_liberacoes SET criado_em = now(), expira_em = now() + make_interval(days => _dias),
      liberado_por = auth.uid(), revogado_em = NULL WHERE email = _e;
  ELSE
    INSERT INTO public.saas_liberacoes (email, expira_em, liberado_por) VALUES (_e, now() + make_interval(days => _dias), auth.uid());
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.plataforma_revogar_liberacao(_email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT private.is_platform_admin() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  UPDATE public.saas_liberacoes SET revogado_em = now() WHERE email = lower(btrim(_email)) AND usado_em IS NULL AND revogado_em IS NULL;
  IF NOT FOUND THEN RAISE EXCEPTION 'Liberação não encontrada ou já utilizada/revogada'; END IF;
END $$;

CREATE TABLE public.org_convites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id),
  email text NOT NULL CHECK (email = lower(email)),
  role public.app_role NOT NULL CHECK (role <> 'cliente'),
  token_hash text NOT NULL UNIQUE,
  criado_por uuid NOT NULL,
  criado_em timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL,
  aceito_em timestamptz,
  aceito_por uuid,
  revogado_em timestamptz
);
CREATE UNIQUE INDEX org_convites_um_ativo ON public.org_convites (org_id, email) WHERE aceito_em IS NULL AND revogado_em IS NULL;
REVOKE ALL ON public.org_convites FROM anon, authenticated;
GRANT SELECT (id, org_id, email, role, criado_por, criado_em, expira_em, aceito_em, aceito_por, revogado_em) ON public.org_convites TO authenticated;
GRANT ALL ON public.org_convites TO service_role;
ALTER TABLE public.org_convites ENABLE ROW LEVEL SECURITY;
CREATE POLICY org_convites_admin_select ON public.org_convites FOR SELECT TO authenticated USING (private.has_org_role(org_id, 'admin'));

CREATE OR REPLACE FUNCTION public.org_criar_convite(_email text, _role public.app_role, _dias integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _org uuid := private.current_org_id(); _e text := lower(btrim(coalesce(_email,''))); _tok text;
BEGIN
  IF auth.uid() IS NULL OR _org IS NULL OR NOT private.has_org_role(_org, 'admin') THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF _role IS NULL OR _role = 'cliente' THEN RAISE EXCEPTION 'Papel inválido para colaborador'; END IF;
  IF _e !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(_e) > 254 THEN RAISE EXCEPTION 'E-mail inválido'; END IF;
  IF _dias IS NULL OR _dias < 1 OR _dias > 30 THEN RAISE EXCEPTION 'Prazo deve ser de 1 a 30 dias'; END IF;
  IF EXISTS (SELECT 1 FROM auth.users u JOIN public.memberships m ON m.user_id = u.id WHERE lower(u.email) = _e) THEN
    RAISE EXCEPTION 'Este e-mail já pertence a uma organização';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users u JOIN public.platform_admins pa ON pa.user_id = u.id WHERE lower(u.email) = _e) THEN
    RAISE EXCEPTION 'Este e-mail não pode ser convidado';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtext('convite:' || _org::text || ':' || _e));
  UPDATE public.org_convites SET revogado_em = now()
    WHERE org_id = _org AND email = _e AND aceito_em IS NULL AND revogado_em IS NULL AND expira_em <= now();
  IF EXISTS (SELECT 1 FROM public.org_convites WHERE org_id = _org AND email = _e AND aceito_em IS NULL AND revogado_em IS NULL) THEN
    RAISE EXCEPTION 'Já existe convite pendente para este e-mail — use "Gerar novo link"';
  END IF;
  _tok := encode(gen_random_bytes(32), 'hex');
  INSERT INTO public.org_convites (org_id, email, role, token_hash, criado_por, expira_em)
    VALUES (_org, _e, _role, encode(digest(_tok, 'sha256'), 'hex'), auth.uid(), now() + make_interval(days => _dias));
  RETURN _tok;
END $$;

CREATE OR REPLACE FUNCTION public.org_revogar_convite(_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.org_convites SET revogado_em = now()
   WHERE id = _id AND aceito_em IS NULL AND revogado_em IS NULL AND private.has_org_role(org_id, 'admin');
  IF NOT FOUND THEN RAISE EXCEPTION 'Convite não encontrado ou já encerrado'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.org_renovar_convite(_id uuid, _dias integer)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c public.org_convites;
BEGIN
  SELECT * INTO c FROM public.org_convites WHERE id = _id FOR UPDATE;
  IF NOT FOUND OR NOT private.has_org_role(c.org_id, 'admin') OR c.org_id <> private.current_org_id() THEN RAISE EXCEPTION 'Sem permissão'; END IF;
  IF c.aceito_em IS NOT NULL THEN RAISE EXCEPTION 'Convite já aceito'; END IF;
  IF c.revogado_em IS NULL THEN UPDATE public.org_convites SET revogado_em = now() WHERE id = _id; END IF;
  RETURN public.org_criar_convite(c.email, c.role, _dias);
END $$;

CREATE OR REPLACE FUNCTION public.aceitar_convite(_token text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE _uid uuid := auth.uid(); c public.org_convites; _email text;
BEGIN
  IF _uid IS NULL OR _token IS NULL OR _token !~ '^[0-9a-f]{64}$' THEN RAISE EXCEPTION 'Convite inválido'; END IF;
  SELECT * INTO c FROM public.org_convites WHERE token_hash = encode(digest(_token, 'sha256'), 'hex') FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Convite inválido'; END IF;
  IF c.aceito_em IS NOT NULL THEN
    IF c.aceito_por = _uid THEN RETURN c.org_id; END IF;
    RAISE EXCEPTION 'Convite já utilizado';
  END IF;
  IF c.revogado_em IS NOT NULL THEN RAISE EXCEPTION 'Convite revogado'; END IF;
  IF c.expira_em <= now() THEN RAISE EXCEPTION 'Convite expirado'; END IF;
  SELECT lower(email) INTO _email FROM auth.users WHERE id = _uid;
  IF _email IS DISTINCT FROM c.email THEN RAISE EXCEPTION 'Este convite é para outro e-mail'; END IF;
  IF EXISTS (SELECT 1 FROM public.memberships WHERE user_id = _uid) THEN RAISE EXCEPTION 'Sua conta já pertence a uma organização'; END IF;
  IF EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = _uid) THEN RAISE EXCEPTION 'Conta não pode aceitar convites'; END IF;
  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = _uid AND cliente_id IS NOT NULL) THEN RAISE EXCEPTION 'Conta de cliente não pode entrar na equipe'; END IF;
  INSERT INTO public.memberships (user_id, org_id, role) VALUES (_uid, c.org_id, c.role);
  UPDATE public.profiles SET org_id = c.org_id WHERE id = _uid;
  DELETE FROM public.user_roles WHERE user_id = _uid AND role = 'cliente';
  INSERT INTO public.user_roles (user_id, role) VALUES (_uid, c.role) ON CONFLICT DO NOTHING;
  UPDATE public.org_convites SET aceito_em = now(), aceito_por = _uid WHERE id = c.id;
  RETURN c.org_id;
END $$;

REVOKE EXECUTE ON FUNCTION public.plataforma_liberar_email(text, integer), public.plataforma_revogar_liberacao(text),
  public.org_criar_convite(text, public.app_role, integer), public.org_revogar_convite(uuid),
  public.org_renovar_convite(uuid, integer), public.aceitar_convite(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.plataforma_liberar_email(text, integer), public.plataforma_revogar_liberacao(text),
  public.org_criar_convite(text, public.app_role, integer), public.org_revogar_convite(uuid),
  public.org_renovar_convite(uuid, integer), public.aceitar_convite(text) TO authenticated;