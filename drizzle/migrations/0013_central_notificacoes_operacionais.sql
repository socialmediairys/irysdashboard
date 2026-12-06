-- Central de Notificações Operacionais (por usuário, org-scoped, idempotente)

CREATE TABLE IF NOT EXISTS public.notificacoes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  recipient_user_id uuid NOT NULL,
  tipo text NOT NULL,
  categoria text NOT NULL,
  titulo text NOT NULL,
  resumo text,
  entity_type text NOT NULL,
  entity_id uuid,
  cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  actor_user_id uuid,
  event_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT notificacoes_recipient_event_unique UNIQUE (recipient_user_id, event_id),
  CONSTRAINT notificacoes_categoria_check CHECK (categoria IN ('aprovacoes', 'ajustes', 'comentarios', 'outros')),
  CONSTRAINT notificacoes_entity_type_check CHECK (entity_type IN ('conteudo', 'cadastro', 'cliente', 'tarefa'))
);

CREATE INDEX IF NOT EXISTS notificacoes_recipient_created_idx
  ON public.notificacoes (recipient_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS notificacoes_recipient_unread_idx
  ON public.notificacoes (recipient_user_id, read_at)
  WHERE read_at IS NULL;

CREATE INDEX IF NOT EXISTS notificacoes_org_id_idx
  ON public.notificacoes (org_id);

CREATE INDEX IF NOT EXISTS notificacoes_cliente_id_idx
  ON public.notificacoes (cliente_id);

GRANT SELECT, UPDATE ON public.notificacoes TO authenticated;
GRANT ALL ON public.notificacoes TO service_role;

ALTER TABLE public.notificacoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Destinatario le proprias notificacoes"
  ON public.notificacoes
  FOR SELECT
  TO authenticated
  USING (
    recipient_user_id = (select auth.uid())
    AND org_id IN (SELECT m.org_id FROM public.memberships m WHERE m.user_id = (select auth.uid()))
  );

CREATE POLICY "Destinatario marca proprias notificacoes como lidas"
  ON public.notificacoes
  FOR UPDATE
  TO authenticated
  USING (
    recipient_user_id = (select auth.uid())
    AND org_id IN (SELECT m.org_id FROM public.memberships m WHERE m.user_id = (select auth.uid()))
  )
  WITH CHECK (
    recipient_user_id = (select auth.uid())
    AND org_id IN (SELECT m.org_id FROM public.memberships m WHERE m.user_id = (select auth.uid()))
  );

-- Garante que usuários autenticados só possam alterar read_at (nunca adulterar payload)
CREATE OR REPLACE FUNCTION public.guard_notificacoes_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'authenticated' THEN
    IF NEW.org_id IS DISTINCT FROM OLD.org_id
      OR NEW.recipient_user_id IS DISTINCT FROM OLD.recipient_user_id
      OR NEW.tipo IS DISTINCT FROM OLD.tipo
      OR NEW.categoria IS DISTINCT FROM OLD.categoria
      OR NEW.titulo IS DISTINCT FROM OLD.titulo
      OR NEW.resumo IS DISTINCT FROM OLD.resumo
      OR NEW.entity_type IS DISTINCT FROM OLD.entity_type
      OR NEW.entity_id IS DISTINCT FROM OLD.entity_id
      OR NEW.cliente_id IS DISTINCT FROM OLD.cliente_id
      OR NEW.actor_user_id IS DISTINCT FROM OLD.actor_user_id
      OR NEW.event_id IS DISTINCT FROM OLD.event_id
      OR NEW.metadata IS DISTINCT FROM OLD.metadata
      OR NEW.created_at IS DISTINCT FROM OLD.created_at
    THEN
      RAISE EXCEPTION 'Somente o estado de leitura pode ser atualizado.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_notificacoes_update ON public.notificacoes;
CREATE TRIGGER trg_guard_notificacoes_update
  BEFORE UPDATE ON public.notificacoes
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_notificacoes_update();

-- Realtime para a tabela de notificações
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime'
      AND schemaname = 'public'
      AND tablename = 'notificacoes'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notificacoes;
  END IF;
END $$;

-- 1) Gatilho para eventos editoriais relevantes (avaliações da cliente)
CREATE OR REPLACE FUNCTION public.notify_from_conteudo_evento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_detalhe text := lower(coalesce(NEW.detalhe, ''));
  v_tipo text;
  v_categoria text;
  v_titulo text;
  v_resumo text;
  v_parte text;
  v_conteudo_titulo text;
  v_cliente_id uuid;
  v_cliente_nome text;
  v_is_ajuste boolean;
  v_is_aprovacao boolean;
BEGIN
  IF NEW.tipo NOT IN ('avaliacao_ideia', 'avaliacao_cliente') THEN
    RETURN NEW;
  END IF;

  v_is_ajuste := v_detalhe ~ '(alteracao|ajuste|reprov|recus|rejeit)';
  v_is_aprovacao := (NOT v_is_ajuste) AND v_detalhe ~ 'aprovad';

  IF NOT v_is_ajuste AND NOT v_is_aprovacao THEN
    RETURN NEW;
  END IF;

  SELECT c.titulo, c.cliente_id, cl.nome
    INTO v_conteudo_titulo, v_cliente_id, v_cliente_nome
  FROM public.conteudos c
  LEFT JOIN public.clientes cl ON cl.id = c.cliente_id
  WHERE c.id = NEW.conteudo_id;

  IF NEW.tipo = 'avaliacao_ideia' THEN
    IF v_is_ajuste THEN
      v_tipo := 'ajuste_ideia';
      v_categoria := 'ajustes';
      v_titulo := 'Ajuste solicitado na ideia';
    ELSE
      v_tipo := 'aprovacao_ideia';
      v_categoria := 'aprovacoes';
      v_titulo := 'Ideia aprovada pela cliente';
    END IF;
  ELSE
    IF v_detalhe LIKE '%arte%' THEN
      v_parte := 'arte';
    ELSIF v_detalhe LIKE '%legenda%' THEN
      v_parte := 'legenda';
    ELSE
      v_parte := 'conteúdo';
    END IF;

    IF v_is_ajuste THEN
      v_tipo := 'ajuste_conteudo';
      v_categoria := 'ajustes';
      v_titulo := 'Ajuste solicitado em ' || v_parte;
    ELSE
      v_tipo := 'aprovacao_conteudo';
      v_categoria := 'aprovacoes';
      v_titulo := initcap(v_parte) || ' aprovada pela cliente';
    END IF;
  END IF;

  v_resumo := trim(both ' ·' from concat_ws(' · ', nullif(v_cliente_nome, ''), nullif(v_conteudo_titulo, ''), nullif(NEW.detalhe, '')));

  INSERT INTO public.notificacoes (
    org_id,
    recipient_user_id,
    tipo,
    categoria,
    titulo,
    resumo,
    entity_type,
    entity_id,
    cliente_id,
    actor_user_id,
    event_id,
    metadata
  )
  SELECT DISTINCT
    NEW.org_id,
    m.user_id,
    v_tipo,
    v_categoria,
    v_titulo,
    left(v_resumo, 280),
    'conteudo',
    NEW.conteudo_id,
    v_cliente_id,
    NEW.autor_id,
    'conteudo_evento:' || NEW.id::text,
    jsonb_build_object(
      'evento_tipo', NEW.tipo,
      'detalhe', NEW.detalhe,
      'cliente_nome', v_cliente_nome,
      'conteudo_titulo', v_conteudo_titulo
    )
  FROM public.memberships m
  JOIN public.user_roles ur ON ur.user_id = m.user_id
  WHERE m.org_id = NEW.org_id
    AND ur.role IN ('admin', 'gestor', 'social', 'editor')
    AND (NEW.autor_id IS NULL OR m.user_id <> NEW.autor_id)
  ON CONFLICT (recipient_user_id, event_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_from_conteudo_evento ON public.conteudo_eventos;
CREATE TRIGGER trg_notify_from_conteudo_evento
  AFTER INSERT ON public.conteudo_eventos
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_from_conteudo_evento();

-- 2) Gatilho para comentários novos de clientes
CREATE OR REPLACE FUNCTION public.notify_from_conteudo_comentario()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_conteudo_titulo text;
  v_cliente_nome text;
  v_resumo text;
BEGIN
  IF NEW.tipo <> 'cliente' THEN
    RETURN NEW;
  END IF;

  SELECT c.titulo, cl.nome
    INTO v_conteudo_titulo, v_cliente_nome
  FROM public.conteudos c
  LEFT JOIN public.clientes cl ON cl.id = coalesce(NEW.cliente_id, c.cliente_id)
  WHERE c.id = NEW.conteudo_id;

  v_resumo := trim(both ' ·' from concat_ws(
    ' · ',
    nullif(v_cliente_nome, ''),
    nullif(v_conteudo_titulo, ''),
    nullif(left(trim(coalesce(NEW.texto, '')), 140), '')
  ));

  INSERT INTO public.notificacoes (
    org_id,
    recipient_user_id,
    tipo,
    categoria,
    titulo,
    resumo,
    entity_type,
    entity_id,
    cliente_id,
    actor_user_id,
    event_id,
    metadata
  )
  SELECT DISTINCT
    NEW.org_id,
    m.user_id,
    'comentario_cliente',
    'comentarios',
    'Novo comentário da cliente',
    left(v_resumo, 280),
    'conteudo',
    NEW.conteudo_id,
    NEW.cliente_id,
    NEW.autor_id,
    'conteudo_comentario:' || NEW.id::text,
    jsonb_build_object(
      'alvo', NEW.alvo,
      'cliente_nome', v_cliente_nome,
      'conteudo_titulo', v_conteudo_titulo
    )
  FROM public.memberships m
  JOIN public.user_roles ur ON ur.user_id = m.user_id
  WHERE m.org_id = NEW.org_id
    AND ur.role IN ('admin', 'gestor', 'social', 'editor')
    AND (NEW.autor_id IS NULL OR m.user_id <> NEW.autor_id)
  ON CONFLICT (recipient_user_id, event_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_from_conteudo_comentario ON public.conteudo_comentarios;
CREATE TRIGGER trg_notify_from_conteudo_comentario
  AFTER INSERT ON public.conteudo_comentarios
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_from_conteudo_comentario();

-- 3) Gatilho para novas solicitações de cadastro pendentes
CREATE OR REPLACE FUNCTION public.notify_from_solicitacao_cadastro()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_resumo text;
BEGIN
  IF NEW.status <> 'pendente' THEN
    RETURN NEW;
  END IF;

  v_resumo := trim(concat_ws(' · ', nullif(NEW.nome, ''), nullif(NEW.email, ''), 'Aguardando aprovação de acesso'));

  INSERT INTO public.notificacoes (
    org_id,
    recipient_user_id,
    tipo,
    categoria,
    titulo,
    resumo,
    entity_type,
    entity_id,
    cliente_id,
    actor_user_id,
    event_id,
    metadata
  )
  SELECT DISTINCT
    m.org_id,
    m.user_id,
    'cadastro_pendente',
    'outros',
    'Novo cadastro pendente',
    left(v_resumo, 280),
    'cadastro',
    NEW.id,
    NULL,
    NEW.user_id,
    'solicitacao_cadastro:' || NEW.id::text,
    jsonb_build_object('nome', NEW.nome, 'email', NEW.email)
  FROM public.memberships m
  JOIN public.user_roles ur ON ur.user_id = m.user_id
  WHERE ur.role = 'admin'
    AND (NEW.org_id IS NULL OR m.org_id = NEW.org_id)
    AND (NEW.user_id IS NULL OR m.user_id <> NEW.user_id)
  ON CONFLICT (recipient_user_id, event_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_from_solicitacao_cadastro ON public.solicitacoes_cadastro;
CREATE TRIGGER trg_notify_from_solicitacao_cadastro
  AFTER INSERT ON public.solicitacoes_cadastro
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_from_solicitacao_cadastro();
