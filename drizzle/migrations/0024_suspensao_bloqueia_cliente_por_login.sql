ALTER POLICY "Cliente vê próprio por auth" ON public.clientes
  USING (auth_user_id = auth.uid() AND (org_id IS NULL OR private.org_ativa(org_id)));