CREATE OR REPLACE FUNCTION public.current_cliente_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT p.cliente_id FROM public.profiles p
  JOIN public.clientes c ON c.id = p.cliente_id
  WHERE p.id = auth.uid() AND (c.org_id IS NULL OR private.org_ativa(c.org_id))
$$;