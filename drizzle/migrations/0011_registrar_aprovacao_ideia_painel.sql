CREATE OR REPLACE FUNCTION public.registrar_aprovacao_ideia_painel(_versao_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
 c public.conteudos;
 v public.conteudo_ideia_versoes;
 cid uuid;
 stamp timestamptz := now();
 account text;
BEGIN
 IF auth.uid() IS NULL OR public.has_role(auth.uid(),'cliente') THEN
  RAISE EXCEPTION 'Sem permissão para registrar aprovação pelo painel';
 END IF;
 SELECT conteudo_id INTO cid FROM public.conteudo_ideia_versoes WHERE id=_versao_id;
 SELECT * INTO c FROM public.conteudos WHERE id=cid FOR UPDATE;
 IF NOT FOUND OR NOT private.has_org_role(c.org_id,'admin') THEN
  RAISE EXCEPTION 'Sem permissão para registrar aprovação pelo painel';
 END IF;
 SELECT * INTO v FROM public.conteudo_ideia_versoes WHERE id=_versao_id AND conteudo_id=c.id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Atualize a tela: a versão enviada não está disponível'; END IF;
 IF v.numero IS DISTINCT FROM c.ideia_versao_atual
  OR v.numero IS DISTINCT FROM (SELECT max(numero) FROM public.conteudo_ideia_versoes WHERE conteudo_id=c.id)
  OR v.retirada_em IS NOT NULL
  OR v.status IS DISTINCT FROM 'aguardando'
  OR c.status_ideia IS DISTINCT FROM 'aguardando'
  OR v.avaliada_em IS NOT NULL OR v.avaliada_por IS NOT NULL THEN
  RAISE EXCEPTION 'Atualize a tela: esta versão foi respondida, retirada ou substituída. A decisão vigente foi preservada';
 END IF;
 SELECT coalesce(email,nome,id::text) INTO account FROM public.profiles WHERE id=auth.uid();
 PERFORM set_config('irys.approval_action','true',true);
 UPDATE public.conteudo_ideia_versoes SET status='aprovada',avaliada_em=stamp,avaliada_por=auth.uid() WHERE id=v.id;
 UPDATE public.conteudos SET status_ideia='aprovada' WHERE id=c.id;
 INSERT INTO public.conteudo_eventos(org_id,conteudo_id,tipo,de,para,detalhe,autor_id,created_at)
 VALUES(c.org_id,c.id,'ideia_aprovacao_registrada_painel','aguardando','aprovada',
 'Ideia V'||v.numero||' · Aprovação registrada pelo painel · Conta: '||coalesce(account,auth.uid()::text)||' · '||stamp::text,auth.uid(),stamp);
 RETURN 'aprovada';
END $function$;
REVOKE ALL ON FUNCTION public.registrar_aprovacao_ideia_painel(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.registrar_aprovacao_ideia_painel(uuid) TO authenticated;
COMMENT ON FUNCTION public.registrar_aprovacao_ideia_painel(uuid) IS 'Registra confirmação externa da ideia; exclusiva de administradores da organização, com lock pai antes da versão e histórico explícito.';