GRANT SELECT ON public.fechamentos_mensais TO authenticated;
GRANT ALL ON public.fechamentos_mensais TO service_role;
REVOKE EXECUTE ON FUNCTION public.alterar_fechamento_mensal(uuid,date,boolean) FROM anon;