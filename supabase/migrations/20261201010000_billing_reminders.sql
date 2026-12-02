-- IRYS SM | Cobranças automáticas, instalação segura e desativada por padrão.
-- Requer tabelas existentes organizations, clientes, entradas_financeiras, whatsapp_connections.
-- Não modifica nem exclui dados financeiros existentes.
CREATE TABLE IF NOT EXISTS public.billing_reminder_settings (
  org_id uuid PRIMARY KEY REFERENCES public.organizations(id) ON DELETE CASCADE,
  enabled boolean NOT NULL DEFAULT false,
  template_name text,
  template_language text NOT NULL DEFAULT 'pt_BR',
  send_before boolean NOT NULL DEFAULT true,
  send_due boolean NOT NULL DEFAULT true,
  send_after boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (template_name IS NULL OR (length(template_name) BETWEEN 1 AND 100 AND template_name ~ '^[a-z0-9_]+$'))
);

CREATE TABLE IF NOT EXISTS public.billing_reminder_contacts (
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id) ON DELETE CASCADE,
  authorized boolean NOT NULL DEFAULT false,
  consent_evidence text,
  consent_recorded_at timestamptz,
  paused boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (org_id, cliente_id),
  CHECK (NOT authorized OR (consent_recorded_at IS NOT NULL AND length(trim(coalesce(consent_evidence,''))) >= 5))
);

CREATE TABLE IF NOT EXISTS public.billing_reminder_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  cliente_id uuid NOT NULL REFERENCES public.clientes(id),
  entry_id uuid NOT NULL REFERENCES public.entradas_financeiras(id),
  stage smallint NOT NULL CHECK(stage IN (-3,0,5)),
  run_date date NOT NULL,
  amount numeric NOT NULL,
  status text NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','sent','failed','unknown')),
  meta_message_id text,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (entry_id, stage),
  UNIQUE (org_id, cliente_id, run_date)
);
CREATE INDEX IF NOT EXISTS billing_reminder_attempts_org_created_idx ON public.billing_reminder_attempts(org_id, created_at DESC);
CREATE INDEX IF NOT EXISTS billing_reminder_contacts_org_idx ON public.billing_reminder_contacts(org_id);

ALTER TABLE public.billing_reminder_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_reminder_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_reminder_attempts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS billing_settings_read ON public.billing_reminder_settings;
CREATE POLICY billing_settings_read ON public.billing_reminder_settings FOR SELECT TO authenticated
 USING (private.is_org_member(org_id) AND (private.has_org_role(org_id,'admin'::app_role) OR private.has_org_role(org_id,'financeiro'::app_role)));
DROP POLICY IF EXISTS billing_settings_write ON public.billing_reminder_settings;
CREATE POLICY billing_settings_write ON public.billing_reminder_settings FOR ALL TO authenticated
 USING (private.has_org_role(org_id,'admin'::app_role)) WITH CHECK (private.has_org_role(org_id,'admin'::app_role));

DROP POLICY IF EXISTS billing_contacts_read ON public.billing_reminder_contacts;
CREATE POLICY billing_contacts_read ON public.billing_reminder_contacts FOR SELECT TO authenticated
 USING (private.is_org_member(org_id) AND (private.has_org_role(org_id,'admin'::app_role) OR private.has_org_role(org_id,'financeiro'::app_role)));
DROP POLICY IF EXISTS billing_contacts_write ON public.billing_reminder_contacts;
CREATE POLICY billing_contacts_write ON public.billing_reminder_contacts FOR ALL TO authenticated
 USING (private.has_org_role(org_id,'admin'::app_role) AND EXISTS (SELECT 1 FROM public.clientes c WHERE c.id=cliente_id AND c.org_id=org_id))
 WITH CHECK (private.has_org_role(org_id,'admin'::app_role) AND EXISTS (SELECT 1 FROM public.clientes c WHERE c.id=cliente_id AND c.org_id=org_id));

DROP POLICY IF EXISTS billing_attempts_read ON public.billing_reminder_attempts;
CREATE POLICY billing_attempts_read ON public.billing_reminder_attempts FOR SELECT TO authenticated
 USING (private.is_org_member(org_id) AND (private.has_org_role(org_id,'admin'::app_role) OR private.has_org_role(org_id,'financeiro'::app_role)));
-- Não há política de escrita de tentativas para navegador; apenas backend service_role.

-- Reserva idempotente com verificação de elegibilidade sob lock financeiro.
-- Somente service_role pode executá-la; evitar chamada do navegador.
CREATE OR REPLACE FUNCTION public.claim_billing_reminder(_entry_id uuid, _stage smallint, _run_date date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE r record; v_id uuid;
BEGIN
  IF _stage NOT IN (-3,0,5) THEN RETURN null; END IF;
  SELECT e.id, e.org_id, e.cliente_id, e.data_ref, e.valor, e.status_pagamento,
         s.enabled,s.template_name,s.send_before,s.send_due,s.send_after,
         co.authorized,co.paused, c.status_contrato
    INTO r FROM public.entradas_financeiras e
    JOIN public.billing_reminder_settings s ON s.org_id=e.org_id
    JOIN public.billing_reminder_contacts co ON co.org_id=e.org_id AND co.cliente_id=e.cliente_id
    JOIN public.clientes c ON c.id=e.cliente_id AND c.org_id=e.org_id
    WHERE e.id=_entry_id FOR UPDATE OF e;
  IF NOT FOUND OR NOT r.enabled OR NOT r.authorized OR r.paused OR r.template_name IS NULL
     OR r.status_contrato IS DISTINCT FROM 'ativo'
     OR r.status_pagamento NOT IN ('pendente','atrasado','em_aberto','aberto')
     OR r.valor <= 0
     OR (_stage=-3 AND NOT r.send_before) OR (_stage=0 AND NOT r.send_due) OR (_stage=5 AND NOT r.send_after)
     OR (_run_date - r.data_ref) <> _stage
  THEN RETURN null; END IF;
  INSERT INTO public.billing_reminder_attempts(org_id,cliente_id,entry_id,stage,run_date,amount)
  VALUES(r.org_id,r.cliente_id,r.id,_stage,_run_date,r.valor)
  ON CONFLICT DO NOTHING RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION public.claim_billing_reminder(uuid,smallint,date) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_billing_reminder(uuid,smallint,date) TO service_role;
