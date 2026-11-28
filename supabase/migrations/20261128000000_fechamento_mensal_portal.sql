-- Fechamento explícito de competência, por cliente e organização.
-- Migração aditiva: não modifica status nem dados históricos de conteúdos.
CREATE TABLE IF NOT EXISTS public.fechamentos_mensais (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id),
  cliente_id uuid NOT NULL REFERENCES public.clientes(id),
  mes date NOT NULL,
  status text NOT NULL DEFAULT 'fechado' CHECK (status IN ('fechado', 'aberto')),
  fechado_em timestamptz,
  fechado_por uuid,
  reaberto_em timestamptz,
  reaberto_por uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fechamentos_mes_primeiro_dia CHECK (EXTRACT(DAY FROM mes) = 1),
  CONSTRAINT fechamentos_mensais_unico UNIQUE (org_id, cliente_id, mes)
);
CREATE INDEX IF NOT EXISTS fechamentos_mensais_cliente_mes_idx ON public.fechamentos_mensais (cliente_id, mes);
ALTER TABLE public.fechamentos_mensais ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS fechamento_admin_leitura ON public.fechamentos_mensais;
CREATE POLICY fechamento_admin_leitura ON public.fechamentos_mensais FOR SELECT TO authenticated
 USING (private.is_org_member(org_id) AND private.has_org_role(org_id, 'admin'));
DROP POLICY IF EXISTS fechamento_cliente_leitura ON public.fechamentos_mensais;
CREATE POLICY fechamento_cliente_leitura ON public.fechamentos_mensais FOR SELECT TO authenticated
 USING (cliente_id = public.current_cliente_id());
-- Apenas uma RPC autenticada modifica estes registros; nenhuma escrita direta via RLS.
CREATE OR REPLACE FUNCTION public.alterar_fechamento_mensal(_cliente_id uuid, _mes date, _fechar boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_org uuid; v_total int; v_pendente int; v_status text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Não autenticado'; END IF;
  IF _mes IS NULL OR EXTRACT(DAY FROM _mes) <> 1 THEN RAISE EXCEPTION 'Competência inválida'; END IF;
  SELECT org_id INTO v_org FROM public.clientes WHERE id = _cliente_id;
  IF v_org IS NULL OR NOT private.has_org_role(v_org, 'admin') THEN
    RAISE EXCEPTION 'Sem permissão para encerrar mês';
  END IF;
  -- Serializa alterações de fechamento desse cliente e impede concorrência com outras chamadas da função.
  PERFORM pg_advisory_xact_lock(hashtext(_cliente_id::text || _mes::text));
  IF _fechar THEN
    SELECT COUNT(*), COUNT(*) FILTER (WHERE status <> 'publicado')
      INTO v_total, v_pendente
    FROM public.conteudos
    WHERE cliente_id = _cliente_id AND org_id = v_org
      AND pipeline_mes >= _mes AND pipeline_mes < (_mes + interval '1 month')
      AND status <> 'ideia';
    IF v_total = 0 THEN RAISE EXCEPTION 'Nenhum conteúdo de produção nesse mês'; END IF;
    IF v_pendente > 0 THEN RAISE EXCEPTION 'Existem % conteúdo(s) não publicado(s)', v_pendente; END IF;
    v_status := 'fechado';
  ELSE v_status := 'aberto'; END IF;
  INSERT INTO public.fechamentos_mensais
    (org_id, cliente_id, mes, status, fechado_em, fechado_por, reaberto_em, reaberto_por)
  VALUES (v_org, _cliente_id, _mes, v_status,
    CASE WHEN _fechar THEN now() END, CASE WHEN _fechar THEN auth.uid() END,
    CASE WHEN NOT _fechar THEN now() END, CASE WHEN NOT _fechar THEN auth.uid() END)
  ON CONFLICT (org_id, cliente_id, mes) DO UPDATE
    SET status = excluded.status,
        fechado_em = CASE WHEN _fechar THEN now() ELSE public.fechamentos_mensais.fechado_em END,
        fechado_por = CASE WHEN _fechar THEN auth.uid() ELSE public.fechamentos_mensais.fechado_por END,
        reaberto_em = CASE WHEN NOT _fechar THEN now() ELSE public.fechamentos_mensais.reaberto_em END,
        reaberto_por = CASE WHEN NOT _fechar THEN auth.uid() ELSE public.fechamentos_mensais.reaberto_por END,
        updated_at = now();
  RETURN v_status;
END; $$;
REVOKE ALL ON FUNCTION public.alterar_fechamento_mensal(uuid,date,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.alterar_fechamento_mensal(uuid,date,boolean) TO authenticated;
