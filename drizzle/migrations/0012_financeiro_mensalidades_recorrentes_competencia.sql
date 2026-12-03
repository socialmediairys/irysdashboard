-- 1. Tabela de configuração de mensalidades recorrentes por cliente (opt-in explícito)
CREATE TABLE public.mensalidades_recorrentes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL DEFAULT private.current_org_id() REFERENCES public.organizations(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  valor numeric(12,2) NOT NULL CHECK (valor > 0),
  dia_vencimento smallint NOT NULL CHECK (dia_vencimento BETWEEN 1 AND 31),
  competencia_inicial date NOT NULL CHECK (date_trunc('month', competencia_inicial)::date = competencia_inicial),
  efetivo_de date NOT NULL DEFAULT (date_trunc('month', CURRENT_DATE)::date) CHECK (date_trunc('month', efetivo_de)::date = efetivo_de),
  ativo boolean NOT NULL DEFAULT false,
  pausado_em timestamptz NULL,
  cancelado_em timestamptz NULL,
  observacao text NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Uma configuração vigente (não cancelada) por cliente na organização
CREATE UNIQUE INDEX mensalidades_recorrentes_org_cliente_vigente_uidx
  ON public.mensalidades_recorrentes (org_id, cliente_id)
  WHERE cancelado_em IS NULL;

CREATE INDEX mensalidades_recorrentes_org_ativo_idx
  ON public.mensalidades_recorrentes (org_id, ativo);

CREATE INDEX mensalidades_recorrentes_cliente_idx
  ON public.mensalidades_recorrentes (cliente_id);

-- Grants obrigatórios para Data API
GRANT SELECT, INSERT, UPDATE, DELETE ON public.mensalidades_recorrentes TO authenticated;
GRANT ALL ON public.mensalidades_recorrentes TO service_role;

-- RLS
ALTER TABLE public.mensalidades_recorrentes ENABLE ROW LEVEL SECURITY;

CREATE POLICY org_financeiro_mensalidades_recorrentes
  ON public.mensalidades_recorrentes
  FOR ALL
  TO authenticated
  USING (
    private.is_org_member(org_id)
    AND (
      private.has_org_role(org_id, 'admin'::app_role)
      OR private.has_org_role(org_id, 'financeiro'::app_role)
    )
  )
  WITH CHECK (
    private.is_org_member(org_id)
    AND (
      private.has_org_role(org_id, 'admin'::app_role)
      OR private.has_org_role(org_id, 'financeiro'::app_role)
    )
  );

-- Triggers padrão
CREATE TRIGGER trg_mensalidades_recorrentes_set_org_id
  BEFORE INSERT ON public.mensalidades_recorrentes
  FOR EACH ROW EXECUTE FUNCTION private.set_org_id_from_profile();

CREATE TRIGGER trg_mensalidades_recorrentes_updated_at
  BEFORE UPDATE ON public.mensalidades_recorrentes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 2. Campos aditivos em public.entradas_financeiras (sem alterar linhas ou defaults legados)
ALTER TABLE public.entradas_financeiras
  ADD COLUMN IF NOT EXISTS competencia date NULL,
  ADD COLUMN IF NOT EXISTS data_vencimento date NULL,
  ADD COLUMN IF NOT EXISTS data_pagamento date NULL,
  ADD COLUMN IF NOT EXISTS mensalidade_recorrente_id uuid NULL REFERENCES public.mensalidades_recorrentes(id) ON DELETE SET NULL;

ALTER TABLE public.entradas_financeiras
  DROP CONSTRAINT IF EXISTS entradas_financeiras_competencia_primeiro_dia_chk;

ALTER TABLE public.entradas_financeiras
  ADD CONSTRAINT entradas_financeiras_competencia_primeiro_dia_chk
  CHECK (competencia IS NULL OR date_trunc('month', competencia)::date = competencia);

CREATE UNIQUE INDEX IF NOT EXISTS entradas_financeiras_recorrencia_competencia_uidx
  ON public.entradas_financeiras (mensalidade_recorrente_id, competencia)
  WHERE mensalidade_recorrente_id IS NOT NULL AND competencia IS NOT NULL;

CREATE INDEX IF NOT EXISTS entradas_financeiras_org_competencia_idx
  ON public.entradas_financeiras (org_id, competencia);

CREATE INDEX IF NOT EXISTS entradas_financeiras_org_cliente_competencia_idx
  ON public.entradas_financeiras (org_id, cliente_id, competencia);

CREATE INDEX IF NOT EXISTS entradas_financeiras_mensalidade_idx
  ON public.entradas_financeiras (mensalidade_recorrente_id);

-- 3. RPC idempotente de preview/geração por competência
CREATE OR REPLACE FUNCTION public.gerar_mensalidades_competencia(
  _competencia date,
  _dry_run boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  v_org_id uuid;
  v_ultimo_dia int;
  v_vencimento date;
  v_rec record;
  v_existing record;
  v_inserted_id uuid;
  v_items jsonb := '[]'::jsonb;
  v_geradas int := 0;
  v_a_gerar int := 0;
  v_ja_geradas int := 0;
  v_conflitos int := 0;
  v_ignoradas int := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Autenticação obrigatória';
  END IF;

  v_org_id := private.current_org_id();
  IF v_org_id IS NULL OR NOT private.is_org_member(v_org_id) THEN
    RAISE EXCEPTION 'Organização não encontrada';
  END IF;

  IF NOT (
    private.has_org_role(v_org_id, 'admin'::app_role)
    OR private.has_org_role(v_org_id, 'financeiro'::app_role)
  ) THEN
    RAISE EXCEPTION 'Apenas perfis Admin ou Financeiro podem gerar competências';
  END IF;

  IF _competencia IS NULL OR date_trunc('month', _competencia)::date <> _competencia THEN
    RAISE EXCEPTION 'Competência inválida: informe o primeiro dia do mês (YYYY-MM-01)';
  END IF;

  v_ultimo_dia := extract(day FROM (date_trunc('month', _competencia) + interval '1 month - 1 day'))::int;

  FOR v_rec IN
    SELECT
      m.id,
      m.cliente_id,
      m.valor,
      m.dia_vencimento,
      m.competencia_inicial,
      m.efetivo_de,
      m.ativo,
      m.pausado_em,
      m.cancelado_em,
      c.nome AS cliente_nome,
      c.status_contrato
    FROM public.mensalidades_recorrentes m
    JOIN public.clientes c ON c.id = m.cliente_id AND c.org_id = m.org_id
    WHERE m.org_id = v_org_id
      AND m.cancelado_em IS NULL
    ORDER BY c.nome ASC
  LOOP
    v_vencimento := make_date(
      extract(year FROM _competencia)::int,
      extract(month FROM _competencia)::int,
      LEAST(v_rec.dia_vencimento::int, v_ultimo_dia)
    );

    -- Regras de opt-in, pausa, contrato ativo e vigência
    IF NOT v_rec.ativo OR v_rec.pausado_em IS NOT NULL THEN
      v_ignoradas := v_ignoradas + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_rec.valor,
        'data_vencimento', v_vencimento,
        'acao', 'ignorado',
        'motivo', CASE WHEN v_rec.pausado_em IS NOT NULL THEN 'Mensalidade pausada' ELSE 'Opt-in desativado' END
      ));
      CONTINUE;
    END IF;

    IF v_rec.status_contrato IS DISTINCT FROM 'ativo' THEN
      v_ignoradas := v_ignoradas + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_rec.valor,
        'data_vencimento', v_vencimento,
        'acao', 'ignorado',
        'motivo', 'Contrato do cliente não está ativo'
      ));
      CONTINUE;
    END IF;

    IF v_rec.valor <= 0 OR v_rec.competencia_inicial > _competencia THEN
      v_ignoradas := v_ignoradas + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_rec.valor,
        'data_vencimento', v_vencimento,
        'acao', 'ignorado',
        'motivo', 'Competência anterior ao início da cobrança'
      ));
      CONTINUE;
    END IF;

    -- Já gerada para esta recorrência + competência
    SELECT e.id, e.valor, e.status_pagamento, e.data_vencimento, e.data_ref
      INTO v_existing
      FROM public.entradas_financeiras e
     WHERE e.org_id = v_org_id
       AND e.mensalidade_recorrente_id = v_rec.id
       AND e.competencia = _competencia
     LIMIT 1;

    IF FOUND THEN
      v_ja_geradas := v_ja_geradas + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_existing.valor,
        'data_vencimento', COALESCE(v_existing.data_vencimento, v_existing.data_ref),
        'entrada_id', v_existing.id,
        'status_pagamento', v_existing.status_pagamento,
        'acao', 'ja_gerada',
        'motivo', 'Cobrança já existente para esta competência'
      ));
      CONTINUE;
    END IF;

    -- Conflito com lançamento histórico/manual no mesmo mês (ex: pagamento já registrado sem recorrência)
    SELECT e.id, e.descricao, e.valor, e.status_pagamento, e.data_ref, e.competencia
      INTO v_existing
      FROM public.entradas_financeiras e
     WHERE e.org_id = v_org_id
       AND e.cliente_id = v_rec.cliente_id
       AND (
         e.competencia = _competencia
         OR (e.competencia IS NULL AND date_trunc('month', e.data_ref)::date = _competencia)
       )
     ORDER BY (e.status_pagamento = 'pago') DESC, e.created_at ASC
     LIMIT 1;

    IF FOUND THEN
      v_conflitos := v_conflitos + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_rec.valor,
        'data_vencimento', v_vencimento,
        'acao', 'conflito',
        'motivo', 'Já existe lançamento no mês (' || COALESCE(v_existing.status_pagamento, 'sem status') || ' · R$ ' || v_existing.valor::text || '). Revise antes de gerar manualmente.',
        'conflito_entrada_id', v_existing.id,
        'conflito_valor', v_existing.valor,
        'conflito_status', v_existing.status_pagamento,
        'conflito_descricao', v_existing.descricao
      ));
      CONTINUE;
    END IF;

    IF COALESCE(_dry_run, true) THEN
      v_a_gerar := v_a_gerar + 1;
      v_items := v_items || jsonb_build_array(jsonb_build_object(
        'mensalidade_id', v_rec.id,
        'cliente_id', v_rec.cliente_id,
        'cliente_nome', v_rec.cliente_nome,
        'valor', v_rec.valor,
        'data_vencimento', v_vencimento,
        'acao', 'a_gerar',
        'motivo', 'Pronta para gerar como pendente'
      ));
    ELSE
      v_inserted_id := NULL;
      INSERT INTO public.entradas_financeiras (
        org_id,
        cliente_id,
        descricao,
        categoria,
        valor,
        data_ref,
        competencia,
        data_vencimento,
        data_pagamento,
        status_pagamento,
        is_fixed,
        recurrence_day,
        mensalidade_recorrente_id
      )
      VALUES (
        v_org_id,
        v_rec.cliente_id,
        'Mensalidade ' || to_char(_competencia, 'MM/YYYY'),
        'mensalidade',
        v_rec.valor,
        v_vencimento,
        _competencia,
        v_vencimento,
        NULL,
        'pendente',
        true,
        v_rec.dia_vencimento::int,
        v_rec.id
      )
      ON CONFLICT (mensalidade_recorrente_id, competencia)
        WHERE mensalidade_recorrente_id IS NOT NULL AND competencia IS NOT NULL
      DO NOTHING
      RETURNING id INTO v_inserted_id;

      IF v_inserted_id IS NOT NULL THEN
        v_geradas := v_geradas + 1;
        v_items := v_items || jsonb_build_array(jsonb_build_object(
          'mensalidade_id', v_rec.id,
          'cliente_id', v_rec.cliente_id,
          'cliente_nome', v_rec.cliente_nome,
          'valor', v_rec.valor,
          'data_vencimento', v_vencimento,
          'entrada_id', v_inserted_id,
          'status_pagamento', 'pendente',
          'acao', 'gerada',
          'motivo', 'Cobrança pendente gerada'
        ));
      ELSE
        v_ja_geradas := v_ja_geradas + 1;
        v_items := v_items || jsonb_build_array(jsonb_build_object(
          'mensalidade_id', v_rec.id,
          'cliente_id', v_rec.cliente_id,
          'cliente_nome', v_rec.cliente_nome,
          'valor', v_rec.valor,
          'data_vencimento', v_vencimento,
          'acao', 'ja_gerada',
          'motivo', 'Cobrança já existente (proteção idempotente)'
        ));
      END IF;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'competencia', _competencia,
    'dry_run', COALESCE(_dry_run, true),
    'resumo', jsonb_build_object(
      'geradas', v_geradas,
      'a_gerar', v_a_gerar,
      'ja_geradas', v_ja_geradas,
      'conflitos', v_conflitos,
      'ignoradas', v_ignoradas
    ),
    'itens', v_items
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.gerar_mensalidades_competencia(date, boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.gerar_mensalidades_competencia(date, boolean) TO authenticated, service_role;
