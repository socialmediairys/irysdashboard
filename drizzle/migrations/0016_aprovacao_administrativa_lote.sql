-- IRYS SM | Aprovação administrativa de versões enviadas
-- Migration aditiva. Não altera aprovações históricas nem o fluxo do portal do cliente.
-- Uso: select public.registrar_aprovacao_painel('<uuid da versão>', 'ideia'|'arte'|'legenda'|'arte_legenda');
CREATE OR REPLACE FUNCTION public.registrar_aprovacao_painel(_versao_id uuid, _parte text)
RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $function$
DECLARE
  c public.conteudos;
  vi public.conteudo_ideia_versoes;
  vp public.conteudo_versoes;
  cid uuid;
  novo_arte text;
  novo_legenda text;
  novo_status text;
  conta text;
  momento timestamptz := now();
BEGIN
  IF auth.uid() IS NULL OR _parte NOT IN ('ideia','arte','legenda','arte_legenda') THEN
    RAISE EXCEPTION 'Operação inválida';
  END IF;
  IF public.has_role(auth.uid(),'cliente') THEN
    RAISE EXCEPTION 'Apenas administradores podem registrar aprovações pelo painel';
  END IF;

  IF _parte='ideia' THEN
    SELECT conteudo_id INTO cid FROM public.conteudo_ideia_versoes WHERE id=_versao_id;
  ELSE
    SELECT conteudo_id INTO cid FROM public.conteudo_versoes WHERE id=_versao_id;
  END IF;
  IF cid IS NULL THEN RAISE EXCEPTION 'Versão não encontrada'; END IF;

  SELECT * INTO c FROM public.conteudos WHERE id=cid FOR UPDATE;
  IF NOT FOUND OR c.org_id IS NULL OR NOT private.has_org_role(c.org_id,'admin') THEN
    RAISE EXCEPTION 'Sem autorização para aprovar este conteúdo';
  END IF;
  SELECT coalesce(email,nome,id::text) INTO conta FROM public.profiles WHERE id=auth.uid();

  IF _parte='ideia' THEN
    SELECT * INTO vi FROM public.conteudo_ideia_versoes WHERE id=_versao_id AND conteudo_id=c.id FOR UPDATE;
    IF NOT FOUND OR vi.retirada_em IS NOT NULL OR vi.numero IS DISTINCT FROM c.ideia_versao_atual
      OR vi.numero IS DISTINCT FROM (SELECT max(numero) FROM public.conteudo_ideia_versoes WHERE conteudo_id=c.id)
      OR vi.status IS DISTINCT FROM 'aguardando' OR c.status_ideia IS DISTINCT FROM 'aguardando'
      OR vi.avaliada_em IS NOT NULL OR vi.avaliada_por IS NOT NULL THEN
      RAISE EXCEPTION 'A ideia já foi avaliada, retirada ou substituída; atualize o conteúdo';
    END IF;
    PERFORM set_config('irys.approval_action','true',true);
    UPDATE public.conteudo_ideia_versoes SET status='aprovada', avaliada_em=momento, avaliada_por=auth.uid() WHERE id=vi.id;
    UPDATE public.conteudos SET status_ideia='aprovada' WHERE id=c.id;
    INSERT INTO public.conteudo_eventos(org_id,conteudo_id,tipo,de,para,detalhe,autor_id,created_at)
      VALUES(c.org_id,c.id,'aprovacao_administrativa','aguardando','aprovada',
       'Ideia V'||vi.numero||' · Aprovação registrada pelo painel · '||coalesce(conta,auth.uid()::text),auth.uid(),momento);
    RETURN 'aprovada';
  END IF;

  SELECT * INTO vp FROM public.conteudo_versoes WHERE id=_versao_id AND conteudo_id=c.id FOR UPDATE;
  IF NOT FOUND OR vp.retirada_em IS NOT NULL OR vp.numero IS DISTINCT FROM c.versao_atual
    OR vp.numero IS DISTINCT FROM (SELECT max(numero) FROM public.conteudo_versoes WHERE conteudo_id=c.id)
    OR c.status IS DISTINCT FROM 'com_cliente' OR c.enviado_cliente_em IS NULL
    OR vp.status_arte='alteracao_solicitada' OR vp.status_legenda='alteracao_solicitada'
    OR c.status_arte='alteracao_solicitada' OR c.status_legenda='alteracao_solicitada' THEN
    RAISE EXCEPTION 'Produção não está aguardando aprovação ou há alterações solicitadas; reenvie a versão corrigida';
  END IF;
  IF vp.status_arte IS DISTINCT FROM c.status_arte OR vp.status_legenda IS DISTINCT FROM c.status_legenda THEN
    RAISE EXCEPTION 'Estados divergentes. Atualize a tela e verifique o conteúdo';
  END IF;
  IF _parte IN ('arte','arte_legenda') AND vp.status_arte <> 'pendente' THEN
    RAISE EXCEPTION 'A arte não está pendente';
  END IF;
  IF _parte IN ('legenda','arte_legenda') AND vp.status_legenda <> 'pendente' THEN
    RAISE EXCEPTION 'A legenda não está pendente';
  END IF;
  novo_arte := CASE WHEN _parte IN ('arte','arte_legenda') THEN 'aprovado' ELSE vp.status_arte END;
  novo_legenda := CASE WHEN _parte IN ('legenda','arte_legenda') THEN 'aprovado' ELSE vp.status_legenda END;
  novo_status := CASE WHEN novo_arte='aprovado' AND novo_legenda='aprovado' THEN 'aprovado' ELSE 'com_cliente' END;

  PERFORM set_config('irys.approval_action','true',true);
  UPDATE public.conteudo_versoes SET status_arte=novo_arte,status_legenda=novo_legenda,
    status=CASE WHEN novo_status='aprovado' THEN 'aprovada' ELSE status END
  WHERE id=vp.id;
  UPDATE public.conteudos SET status_arte=novo_arte,status_legenda=novo_legenda,status=novo_status WHERE id=c.id;
  INSERT INTO public.conteudo_eventos(org_id,conteudo_id,tipo,de,para,detalhe,autor_id,created_at)
    VALUES(c.org_id,c.id,'aprovacao_administrativa','pendente','aprovado',
      'Produção V'||vp.numero||' · '||_parte||' · Aprovação registrada pelo painel · '||coalesce(conta,auth.uid()::text),auth.uid(),momento);
  RETURN novo_status;
END;
$function$;
REVOKE ALL ON FUNCTION public.registrar_aprovacao_painel(uuid,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.registrar_aprovacao_painel(uuid,text) TO authenticated;
