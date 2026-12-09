-- Irys SM - SaaS planos. NAO executar antes de backup e testes em homologacao.
-- Conta contratos que nao estejam cancelados. A Irys principal continua ilimitada.
CREATE TABLE IF NOT EXISTS public.saas_planos (
 codigo text PRIMARY KEY CHECK (codigo IN ('solo','profissional','agencia')),
 nome text NOT NULL,
 limite_clientes integer NOT NULL CHECK (limite_clientes > 0),
 ativo boolean NOT NULL DEFAULT true
);
INSERT INTO public.saas_planos(codigo,nome,limite_clientes) VALUES
 ('solo','Solo',3),('profissional','Profissional',10),('agencia','Agência',25)
ON CONFLICT (codigo) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.saas_organizacao_planos (
 org_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
 plano_codigo text NOT NULL REFERENCES public.saas_planos(codigo),
 atribuido_em timestamptz NOT NULL DEFAULT now(),
 atribuido_por uuid
);
ALTER TABLE public.saas_planos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saas_organizacao_planos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.saas_planos,public.saas_organizacao_planos FROM PUBLIC,anon;
GRANT SELECT ON public.saas_planos,public.saas_organizacao_planos TO authenticated;
GRANT ALL ON public.saas_planos,public.saas_organizacao_planos TO service_role;
DROP POLICY IF EXISTS saas_planos_select ON public.saas_planos;
CREATE POLICY saas_planos_select ON public.saas_planos FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS saas_org_planos_select ON public.saas_organizacao_planos;
CREATE POLICY saas_org_planos_select ON public.saas_organizacao_planos FOR SELECT TO authenticated
 USING (private.is_org_member(org_id) OR private.is_platform_admin());

CREATE OR REPLACE FUNCTION public.plataforma_definir_plano(_org_id uuid, _codigo text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
 IF NOT private.is_platform_admin() THEN RAISE EXCEPTION 'Somente plataforma pode atribuir planos'; END IF;
 IF NOT EXISTS (SELECT 1 FROM public.organizations WHERE id=_org_id) THEN RAISE EXCEPTION 'Organização inexistente'; END IF;
 IF _org_id = '1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b'::uuid OR EXISTS (
    SELECT 1 FROM public.memberships m JOIN public.platform_admins pa ON pa.user_id=m.user_id WHERE m.org_id=_org_id
 ) THEN RAISE EXCEPTION 'Plano da organização principal é especial'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.saas_planos WHERE codigo=_codigo AND ativo) THEN RAISE EXCEPTION 'Plano inválido'; END IF;
 INSERT INTO public.saas_organizacao_planos(org_id,plano_codigo,atribuido_por)
 VALUES(_org_id,_codigo,auth.uid()) ON CONFLICT(org_id) DO UPDATE
 SET plano_codigo=EXCLUDED.plano_codigo,atribuido_por=EXCLUDED.atribuido_por,atribuido_em=now();
END $$;
REVOKE ALL ON FUNCTION public.plataforma_definir_plano(uuid,text) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.plataforma_definir_plano(uuid,text) TO authenticated;

CREATE OR REPLACE FUNCTION public.irys_limite_clientes()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE limite int; ocupados int; org uuid; antes_ocupava boolean:=false;
BEGIN
 IF TG_OP='UPDATE' THEN
   IF NEW.org_id IS DISTINCT FROM OLD.org_id THEN RAISE EXCEPTION 'Não pode transferir cliente entre organizações'; END IF;
   antes_ocupava := OLD.status_contrato IS DISTINCT FROM 'cancelado'::public.status_contrato;
 END IF;
 IF NEW.status_contrato = 'cancelado'::public.status_contrato OR (TG_OP='UPDATE' AND antes_ocupava) THEN RETURN NEW; END IF;
 org:=NEW.org_id;
 IF org IS NULL THEN RAISE EXCEPTION 'Organização obrigatória'; END IF;
 IF org='1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b'::uuid OR EXISTS (
   SELECT 1 FROM public.memberships m JOIN public.platform_admins pa ON pa.user_id=m.user_id WHERE m.org_id=org
 ) THEN RETURN NEW; END IF;
 -- Lock transacional da org: evita corrida entre insercoes concorrentes.
 PERFORM pg_advisory_xact_lock(hashtextextended(org::text,73191));
 SELECT limite_clientes INTO limite FROM public.saas_planos WHERE ativo AND codigo=COALESCE(
   (SELECT plano_codigo FROM public.saas_organizacao_planos WHERE org_id=org),'solo');
 IF limite IS NULL THEN RAISE EXCEPTION 'Plano indisponível'; END IF;
 SELECT count(*) INTO ocupados FROM public.clientes WHERE org_id=org
   AND status_contrato IS DISTINCT FROM 'cancelado'::public.status_contrato
   AND (TG_OP<>'UPDATE' OR id IS DISTINCT FROM NEW.id);
 IF ocupados>=limite THEN
   RAISE EXCEPTION 'Limite do plano atingido (% clientes)',limite USING ERRCODE='check_violation';
 END IF;
 RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS trg_irys_limite_clientes ON public.clientes;
CREATE TRIGGER trg_irys_limite_clientes BEFORE INSERT OR UPDATE OF status_contrato,org_id ON public.clientes
FOR EACH ROW EXECUTE FUNCTION public.irys_limite_clientes();
REVOKE ALL ON FUNCTION public.irys_limite_clientes() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.irys_limite_clientes() TO service_role;
