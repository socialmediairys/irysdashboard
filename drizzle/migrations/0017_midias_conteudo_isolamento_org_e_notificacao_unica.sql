CREATE OR REPLACE FUNCTION private.midia_conteudo_da_org(_name text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE seg text;
BEGIN
  seg := CASE WHEN split_part(_name,'/',1)='conteudos' THEN split_part(_name,'/',2) ELSE split_part(_name,'/',1) END;
  IF seg ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    IF EXISTS (SELECT 1 FROM public.clientes cl WHERE cl.id=seg::uuid AND cl.org_id IS NOT NULL AND private.is_org_member(cl.org_id)) THEN RETURN true; END IF;
  END IF;
  RETURN EXISTS (SELECT 1 FROM public.arquivos a WHERE a.bucket='midias-conteudo' AND a.nome_storage=_name AND a.org_id IS NOT NULL AND private.is_org_member(a.org_id));
END $$;
REVOKE ALL ON FUNCTION private.midia_conteudo_da_org(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.midia_conteudo_da_org(text) TO authenticated;

DROP POLICY IF EXISTS midias_conteudo_admin_all ON storage.objects;
DROP POLICY IF EXISTS midias_conteudo_team_all ON storage.objects;
CREATE POLICY midias_conteudo_equipe_org ON storage.objects FOR ALL TO authenticated
USING (bucket_id='midias-conteudo' AND NOT public.has_role(auth.uid(),'cliente')
  AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'editor') OR public.has_role(auth.uid(),'social'))
  AND private.midia_conteudo_da_org(name))
WITH CHECK (bucket_id='midias-conteudo' AND NOT public.has_role(auth.uid(),'cliente')
  AND (public.has_role(auth.uid(),'admin') OR public.has_role(auth.uid(),'gestor') OR public.has_role(auth.uid(),'editor') OR public.has_role(auth.uid(),'social'))
  AND private.midia_conteudo_da_org(name));
-- Biblioteca: envio sem cliente vai para "geral/<uuid>-nome"; leitura posterior exige o registro em arquivos da própria org.
CREATE POLICY midias_conteudo_equipe_envio_geral ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id='midias-conteudo' AND split_part(name,'/',1)='geral' AND NOT public.has_role(auth.uid(),'cliente')
  AND public.has_role(auth.uid(),'admin') AND private.current_org_id() IS NOT NULL);

-- Comentário dado junto da decisão da cliente vira parte do aviso da decisão.
CREATE OR REPLACE FUNCTION public.notify_from_conteudo_comentario()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE v_conteudo_titulo text; v_cliente_nome text; v_resumo text;
BEGIN
  IF NEW.tipo <> 'cliente' THEN RETURN NEW; END IF;
  SELECT c.titulo, cl.nome INTO v_conteudo_titulo, v_cliente_nome
  FROM public.conteudos c LEFT JOIN public.clientes cl ON cl.id = coalesce(NEW.cliente_id, c.cliente_id)
  WHERE c.id = NEW.conteudo_id;
  v_resumo := trim(both ' ·' from concat_ws(' · ', nullif(v_cliente_nome, ''), nullif(v_conteudo_titulo, ''), nullif(left(trim(coalesce(NEW.texto, '')), 140), '')));
  INSERT INTO public.notificacoes (org_id, recipient_user_id, tipo, categoria, titulo, resumo, entity_type, entity_id, cliente_id, actor_user_id, event_id, metadata)
  SELECT DISTINCT NEW.org_id, m.user_id, 'comentario_cliente', 'comentarios', 'Novo comentário da cliente', left(v_resumo, 280), 'conteudo', NEW.conteudo_id, NEW.cliente_id, NEW.autor_id,
    'conteudo_comentario:' || NEW.id::text,
    jsonb_build_object('alvo', NEW.alvo, 'cliente_nome', v_cliente_nome, 'conteudo_titulo', v_conteudo_titulo)
  FROM public.memberships m JOIN public.user_roles ur ON ur.user_id = m.user_id
  WHERE m.org_id = NEW.org_id AND ur.role IN ('admin', 'gestor', 'social', 'editor')
    AND (NEW.autor_id IS NULL OR m.user_id <> NEW.autor_id)
  ON CONFLICT (recipient_user_id, event_id) DO NOTHING;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_from_conteudo_evento()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  v_detalhe text := lower(coalesce(NEW.detalhe, ''));
  v_tipo text; v_categoria text; v_titulo text; v_resumo text; v_parte text;
  v_conteudo_titulo text; v_cliente_id uuid; v_cliente_nome text;
  v_is_ajuste boolean; v_is_aprovacao boolean;
  v_alvo text; v_com_id uuid; v_com_texto text;
BEGIN
  IF NEW.tipo NOT IN ('avaliacao_ideia', 'avaliacao_cliente') THEN RETURN NEW; END IF;
  v_is_ajuste := v_detalhe ~ '(alteracao|ajuste|reprov|recus|rejeit)';
  v_is_aprovacao := (NOT v_is_ajuste) AND v_detalhe ~ 'aprovad';
  IF NOT v_is_ajuste AND NOT v_is_aprovacao THEN RETURN NEW; END IF;

  SELECT c.titulo, c.cliente_id, cl.nome INTO v_conteudo_titulo, v_cliente_id, v_cliente_nome
  FROM public.conteudos c LEFT JOIN public.clientes cl ON cl.id = c.cliente_id WHERE c.id = NEW.conteudo_id;

  IF NEW.tipo = 'avaliacao_ideia' THEN
    v_alvo := 'ideia';
    IF v_is_ajuste THEN v_tipo := 'ajuste_ideia'; v_categoria := 'ajustes'; v_titulo := 'Ajuste solicitado na ideia';
    ELSE v_tipo := 'aprovacao_ideia'; v_categoria := 'aprovacoes'; v_titulo := 'Ideia aprovada pela cliente'; END IF;
  ELSE
    IF v_detalhe LIKE '%arte%' THEN v_parte := 'arte'; ELSIF v_detalhe LIKE '%legenda%' THEN v_parte := 'legenda'; ELSE v_parte := 'conteúdo'; END IF;
    v_alvo := v_parte;
    IF v_is_ajuste THEN v_tipo := 'ajuste_conteudo'; v_categoria := 'ajustes'; v_titulo := 'Ajuste solicitado em ' || v_parte;
    ELSE v_tipo := 'aprovacao_conteudo'; v_categoria := 'aprovacoes'; v_titulo := initcap(v_parte) || ' aprovada pela cliente'; END IF;
  END IF;

  -- Comentário gravado na mesma ação (mesma transação, mesmo alvo): incorpora e remove o aviso separado.
  SELECT cc.id, cc.texto INTO v_com_id, v_com_texto FROM public.conteudo_comentarios cc
  WHERE cc.conteudo_id = NEW.conteudo_id AND cc.tipo = 'cliente' AND cc.alvo = v_alvo AND cc.created_at = NEW.created_at
  ORDER BY cc.id LIMIT 1;
  IF v_com_id IS NOT NULL THEN
    DELETE FROM public.notificacoes WHERE event_id = 'conteudo_comentario:' || v_com_id::text;
  END IF;

  v_resumo := trim(both ' ·' from concat_ws(' · ', nullif(v_cliente_nome, ''), nullif(v_conteudo_titulo, ''),
    CASE WHEN v_com_texto IS NOT NULL THEN '“' || left(trim(v_com_texto), 140) || '”' ELSE nullif(NEW.detalhe, '') END));

  INSERT INTO public.notificacoes (org_id, recipient_user_id, tipo, categoria, titulo, resumo, entity_type, entity_id, cliente_id, actor_user_id, event_id, metadata)
  SELECT DISTINCT NEW.org_id, m.user_id, v_tipo, v_categoria, v_titulo, left(v_resumo, 280), 'conteudo', NEW.conteudo_id, v_cliente_id, NEW.autor_id,
    'conteudo_evento:' || NEW.id::text,
    jsonb_build_object('evento_tipo', NEW.tipo, 'detalhe', NEW.detalhe, 'cliente_nome', v_cliente_nome, 'conteudo_titulo', v_conteudo_titulo,
      'comentario_id', v_com_id, 'comentario', v_com_texto)
  FROM public.memberships m JOIN public.user_roles ur ON ur.user_id = m.user_id
  WHERE m.org_id = NEW.org_id AND ur.role IN ('admin', 'gestor', 'social', 'editor')
    AND (NEW.autor_id IS NULL OR m.user_id <> NEW.autor_id)
  ON CONFLICT (recipient_user_id, event_id) DO NOTHING;
  RETURN NEW;
END;
$function$;
REVOKE EXECUTE ON FUNCTION public.notify_from_conteudo_evento() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.notify_from_conteudo_comentario() FROM PUBLIC, anon, authenticated;