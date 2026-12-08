CREATE OR REPLACE FUNCTION private.usuario_da_minha_org(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = _user_id AND p.org_id IS NOT NULL
    AND p.org_id = (SELECT org_id FROM public.profiles WHERE id = auth.uid())
    AND EXISTS (SELECT 1 FROM public.memberships m WHERE m.user_id = auth.uid() AND m.org_id = p.org_id AND m.role = 'admin'))
$$;
REVOKE EXECUTE ON FUNCTION private.usuario_da_minha_org(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION private.usuario_da_minha_org(uuid) TO authenticated, service_role;
DROP POLICY IF EXISTS user_roles_admin_org_select ON public.user_roles;
CREATE POLICY user_roles_admin_org_select ON public.user_roles FOR SELECT TO authenticated
  USING (private.usuario_da_minha_org(user_id));