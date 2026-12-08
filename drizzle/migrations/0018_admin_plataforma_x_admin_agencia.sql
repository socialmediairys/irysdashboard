CREATE TABLE public.platform_admins (
  user_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_admins TO authenticated;
GRANT ALL ON public.platform_admins TO service_role;
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
CREATE POLICY platform_admins_self ON public.platform_admins FOR SELECT TO authenticated USING (user_id = auth.uid());

INSERT INTO public.platform_admins (user_id)
SELECT ur.user_id FROM public.user_roles ur JOIN public.memberships m ON m.user_id = ur.user_id AND m.role = 'admin'
WHERE ur.role = 'admin' AND m.org_id = '1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b'
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION private.is_platform_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = auth.uid())
$$;

-- Storage: objeto pertence à org do usuário (pasta = cliente da org, ou linha em arquivos da org);
-- objetos sem organização identificável ficam só com a plataforma.
CREATE OR REPLACE FUNCTION private.objeto_da_org(_bucket text, _name text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE seg text; cli_org uuid; arq_org uuid;
BEGIN
  seg := split_part(_name, '/', 1);
  IF seg ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT org_id INTO cli_org FROM public.clientes WHERE id = seg::uuid;
  END IF;
  SELECT org_id INTO arq_org FROM public.arquivos WHERE bucket = _bucket AND nome_storage = _name AND org_id IS NOT NULL LIMIT 1;
  IF cli_org IS NOT NULL AND private.is_org_member(cli_org) THEN RETURN true; END IF;
  IF arq_org IS NOT NULL AND private.is_org_member(arq_org) THEN RETURN true; END IF;
  IF cli_org IS NULL AND arq_org IS NULL THEN RETURN private.is_platform_admin(); END IF;
  RETURN false;
END $$;

-- user_roles
DROP POLICY IF EXISTS "Admin gerencia papéis" ON public.user_roles;
CREATE POLICY user_roles_plataforma ON public.user_roles FOR ALL TO authenticated
  USING (private.is_platform_admin()) WITH CHECK (private.is_platform_admin());
CREATE POLICY user_roles_admin_org_select ON public.user_roles FOR SELECT TO authenticated
  USING (private.has_org_role(private.current_org_id(), 'admin')
     AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = user_roles.user_id AND p.org_id = private.current_org_id()));

-- Catálogos globais
DROP POLICY IF EXISTS "Admin gerencia tópicos" ON public.topicos_fase;
CREATE POLICY topicos_fase_plataforma ON public.topicos_fase FOR ALL TO authenticated
  USING (private.is_platform_admin()) WITH CHECK (private.is_platform_admin());
DROP POLICY IF EXISTS "Admins can insert global content" ON public.conteudos_globais;
DROP POLICY IF EXISTS "Admins can update global content" ON public.conteudos_globais;
DROP POLICY IF EXISTS "Admins can delete global content" ON public.conteudos_globais;
CREATE POLICY conteudos_globais_plataforma_insert ON public.conteudos_globais FOR INSERT TO authenticated WITH CHECK (private.is_platform_admin());
CREATE POLICY conteudos_globais_plataforma_update ON public.conteudos_globais FOR UPDATE TO authenticated USING (private.is_platform_admin()) WITH CHECK (private.is_platform_admin());
CREATE POLICY conteudos_globais_plataforma_delete ON public.conteudos_globais FOR DELETE TO authenticated USING (private.is_platform_admin());

-- Cadastros sem organização
DROP POLICY IF EXISTS org_solicitacoes_admin ON public.solicitacoes_cadastro;
CREATE POLICY org_solicitacoes_admin ON public.solicitacoes_cadastro FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin') AND ((org_id IS NULL AND private.is_platform_admin()) OR (org_id IS NOT NULL AND private.is_org_member(org_id))))
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND ((org_id IS NULL AND private.is_platform_admin()) OR (org_id IS NOT NULL AND private.is_org_member(org_id))));

-- Storage por organização
DROP POLICY IF EXISTS audios_cliente_admin_all ON storage.objects;
CREATE POLICY audios_cliente_admin_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'audios-cliente' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name))
  WITH CHECK (bucket_id = 'audios-cliente' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name));
DROP POLICY IF EXISTS videos_cliente_admin_all ON storage.objects;
CREATE POLICY videos_cliente_admin_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'videos-cliente' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name))
  WITH CHECK (bucket_id = 'videos-cliente' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name));
DROP POLICY IF EXISTS documentos_admin_all ON storage.objects;
CREATE POLICY documentos_admin_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'documentos' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name))
  WITH CHECK (bucket_id = 'documentos' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name));
DROP POLICY IF EXISTS recursos_marca_admin_all ON storage.objects;
CREATE POLICY recursos_marca_admin_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'recursos-marca' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name))
  WITH CHECK (bucket_id = 'recursos-marca' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name));
DROP POLICY IF EXISTS geral_admin_all ON storage.objects;
CREATE POLICY geral_admin_all ON storage.objects FOR ALL TO authenticated
  USING (bucket_id = 'geral' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name))
  WITH CHECK (bucket_id = 'geral' AND public.has_role(auth.uid(), 'admin') AND private.objeto_da_org(bucket_id, name));
DROP POLICY IF EXISTS videos_sistema_admin_write ON storage.objects;
DROP POLICY IF EXISTS videos_sistema_admin_update ON storage.objects;
DROP POLICY IF EXISTS videos_sistema_admin_delete ON storage.objects;
CREATE POLICY videos_sistema_admin_write ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'videos-sistema' AND private.is_platform_admin());
CREATE POLICY videos_sistema_admin_update ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'videos-sistema' AND private.is_platform_admin());
CREATE POLICY videos_sistema_admin_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'videos-sistema' AND private.is_platform_admin());

-- Um usuário pertence a uma única organização (papéis são globais por usuário)
CREATE OR REPLACE FUNCTION private.memberships_uma_org()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.memberships WHERE user_id = NEW.user_id AND org_id <> NEW.org_id AND id <> NEW.id) THEN
    RAISE EXCEPTION 'Usuário já pertence a outra organização';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER memberships_uma_org BEFORE INSERT OR UPDATE OF user_id, org_id ON public.memberships
  FOR EACH ROW EXECUTE FUNCTION private.memberships_uma_org();

-- Gestão de papéis pelo admin da agência
CREATE OR REPLACE FUNCTION public.org_definir_papel(_user_id uuid, _role public.app_role, _ativo boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _org uuid := private.current_org_id(); restante public.app_role;
BEGIN
  IF auth.uid() IS NULL OR _org IS NULL OR NOT private.has_org_role(_org, 'admin') THEN
    RAISE EXCEPTION 'Sem permissão';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _user_id AND org_id = _org) THEN
    RAISE EXCEPTION 'Usuário não pertence à sua organização';
  END IF;
  IF EXISTS (SELECT 1 FROM public.memberships WHERE user_id = _user_id AND org_id <> _org) THEN
    RAISE EXCEPTION 'Usuário pertence a outra organização';
  END IF;
  IF EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = _user_id) AND NOT private.is_platform_admin() THEN
    RAISE EXCEPTION 'Papéis da administração da plataforma não podem ser alterados';
  END IF;
  PERFORM 1 FROM public.memberships WHERE org_id = _org FOR UPDATE;
  IF _ativo THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (_user_id, _role) ON CONFLICT DO NOTHING;
    IF _role <> 'cliente' THEN
      INSERT INTO public.memberships (user_id, org_id, role) SELECT _user_id, _org, _role
        WHERE NOT EXISTS (SELECT 1 FROM public.memberships WHERE user_id = _user_id AND org_id = _org);
      IF _role = 'admin' THEN
        UPDATE public.memberships SET role = 'admin' WHERE user_id = _user_id AND org_id = _org;
      END IF;
    END IF;
  ELSE
    IF _role = 'admin' AND (SELECT count(*) FROM public.memberships WHERE org_id = _org AND role = 'admin' AND user_id <> _user_id) = 0 THEN
      RAISE EXCEPTION 'A organização precisa de ao menos um administrador';
    END IF;
    DELETE FROM public.user_roles WHERE user_id = _user_id AND role = _role;
    IF _role <> 'cliente' AND EXISTS (SELECT 1 FROM public.memberships WHERE user_id = _user_id AND org_id = _org AND role = _role) THEN
      SELECT role INTO restante FROM public.user_roles WHERE user_id = _user_id AND role NOT IN ('cliente') ORDER BY (role = 'admin') DESC LIMIT 1;
      IF restante IS NULL THEN
        DELETE FROM public.memberships WHERE user_id = _user_id AND org_id = _org;
      ELSE
        UPDATE public.memberships SET role = restante WHERE user_id = _user_id AND org_id = _org;
      END IF;
    END IF;
  END IF;
END $$;
REVOKE EXECUTE ON FUNCTION public.org_definir_papel(uuid, public.app_role, boolean) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.org_definir_papel(uuid, public.app_role, boolean) TO authenticated;
REVOKE EXECUTE ON FUNCTION private.is_platform_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION private.is_platform_admin() TO authenticated, service_role;
REVOKE EXECUTE ON FUNCTION private.objeto_da_org(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.objeto_da_org(text, text) TO authenticated, service_role;