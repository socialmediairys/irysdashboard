ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS suspensa_em timestamptz,
  ADD COLUMN IF NOT EXISTS suspensa_motivo text,
  ADD COLUMN IF NOT EXISTS suspensa_por uuid;

CREATE OR REPLACE FUNCTION private.org_ativa(_org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.organizations WHERE id = _org_id AND suspensa_em IS NULL)
$$;

CREATE OR REPLACE FUNCTION private.is_org_member(_org_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.memberships WHERE org_id = _org_id AND user_id = auth.uid())
     AND private.org_ativa(_org_id)
$$;

CREATE OR REPLACE FUNCTION private.has_org_role(_org_id uuid, _role app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT EXISTS (SELECT 1 FROM public.memberships WHERE org_id = _org_id AND user_id = auth.uid() AND role = _role)
     AND private.org_ativa(_org_id)
$$;

CREATE OR REPLACE FUNCTION private.current_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.org_id FROM public.profiles p WHERE p.id = auth.uid() AND private.org_ativa(p.org_id)
$$;

CREATE OR REPLACE FUNCTION public.current_cliente_id()
RETURNS uuid LANGUAGE sql STABLE SET search_path TO 'public' AS $$
  SELECT p.cliente_id FROM public.profiles p
  JOIN public.clientes c ON c.id = p.cliente_id
  WHERE p.id = auth.uid() AND (c.org_id IS NULL OR private.org_ativa(c.org_id))
$$;

CREATE OR REPLACE FUNCTION public.plataforma_suspender_org(_org_id uuid, _motivo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT private.is_platform_admin() THEN RAISE EXCEPTION 'Apenas a administradora da plataforma pode suspender.'; END IF;
  IF _org_id = '1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b'::uuid THEN RAISE EXCEPTION 'A organização principal não pode ser suspensa.'; END IF;
  IF EXISTS (SELECT 1 FROM public.memberships m JOIN public.platform_admins pa ON pa.user_id = m.user_id WHERE m.org_id = _org_id) THEN
    RAISE EXCEPTION 'Organização da plataforma não pode ser suspensa.'; END IF;
  UPDATE public.organizations SET suspensa_em = COALESCE(suspensa_em, now()), suspensa_motivo = _motivo, suspensa_por = auth.uid() WHERE id = _org_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Organização não encontrada.'; END IF;
END $$;

CREATE OR REPLACE FUNCTION public.plataforma_reativar_org(_org_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT private.is_platform_admin() THEN RAISE EXCEPTION 'Apenas a administradora da plataforma pode reativar.'; END IF;
  UPDATE public.organizations SET suspensa_em = NULL, suspensa_motivo = NULL, suspensa_por = NULL WHERE id = _org_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Organização não encontrada.'; END IF;
END $$;

REVOKE EXECUTE ON FUNCTION public.plataforma_suspender_org(uuid, text) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.plataforma_reativar_org(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.plataforma_suspender_org(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.plataforma_reativar_org(uuid) TO authenticated;