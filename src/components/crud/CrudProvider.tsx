import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { buildBillingConsentUpsert, type BillingConsentRecord } from "@/lib/billing-consent";
import { CrudSheet } from "./CrudSheet";
import { ConfirmDelete } from "./ConfirmDelete";
import {
  TarefaForm, TAREFA_DEFAULTS, validateTarefa, type TarefaFormValues,
  ClienteForm, CLIENTE_DEFAULTS, validateCliente, type ClienteFormValues, type ClienteConsentMeta,
  EstrategiaForm, ESTRATEGIA_DEFAULTS, validateEstrategia, type EstrategiaFormValues,
  LeadForm, LEAD_DEFAULTS, validateLead, type LeadFormValues,
  LancamentoForm, LANCAMENTO_DEFAULTS, validateLancamento, type LancamentoFormValues,
  ReferenciaForm, REFERENCIA_DEFAULTS, validateReferencia, type ReferenciaFormValues,
  PromptForm, PROMPT_DEFAULTS, validatePrompt, type PromptFormValues,
  FerramentaForm, FERRAMENTA_DEFAULTS, validateFerramenta, type FerramentaFormValues,
} from "./forms";

type Entity =
  | "tarefa" | "cliente" | "estrategia" | "lead"
  | "lancamento" | "referencia" | "prompt" | "ferramenta";

const TABLE_BY_ENTITY: Record<Entity, string> = {
  tarefa: "tarefas",
  cliente: "clientes",
  estrategia: "estrategias",
  lead: "leads",
  lancamento: "financas_administrativas",
  referencia: "referencias",
  prompt: "prompts",
  ferramenta: "ferramentas",
};

const LABEL_BY_ENTITY: Record<Entity, string> = {
  tarefa: "tarefa",
  cliente: "cliente",
  estrategia: "estratégia",
  lead: "lead",
  lancamento: "lançamento",
  referencia: "referência",
  prompt: "prompt",
  ferramenta: "ferramenta",
};

type CrudCtx = {
  openCreate: (entity: Entity, preset?: Record<string, unknown>) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  openEdit: (entity: Entity, row: any) => void;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  openDelete: (entity: Entity, row: any) => void;
};

const Ctx = createContext<CrudCtx | null>(null);
export const useCrud = () => {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCrud must be used within CrudProvider");
  return v;
};

/* ---------- mapping row -> form values ---------- */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function rowToValues(entity: Entity, row: any): unknown {
  switch (entity) {
    case "tarefa": return {
      titulo: row.titulo ?? "", cliente_id: row.cliente_id, tipo: row.tipo ?? "Outro",
      status: row.status ?? "Backlog", prioridade: row.prioridade ?? "Média",
      prazo: row.prazo, descricao: row.descricao,
    } satisfies TarefaFormValues;
    case "cliente": return {
      nome: row.nome ?? "", plano_label: row.plano_label ?? "Social Media Básico",
      valor_mensal: row.valor_mensal, status_contrato: row.status_contrato ?? "pendente_assinatura",
      email: row.email, telefone: row.telefone,
      whatsapp_authorized: false,
      whatsapp_consent_evidence: "",
    } satisfies ClienteFormValues;
    case "estrategia": return {
      cliente_id: row.cliente_id ?? "", pilares: row.pilares ?? [], formatos: row.formatos ?? [],
      qtd_entregaveis: row.qtd_entregaveis ?? 0, objetivo: row.objetivo,
    } satisfies EstrategiaFormValues;
    case "lead": return {
      nome: row.nome ?? "", valor: Number(row.valor) || 0, etapa: row.etapa ?? "Novo Lead",
      origem: row.origem ?? "Instagram", potencial: row.potencial ?? "Alto",
      email: row.email, telefone: row.telefone, proxima_acao: row.proxima_acao,
      data_proxima_acao: row.data_proxima_acao, ultimo_contato: row.ultimo_contato ?? null, observacoes: row.observacoes,
    } satisfies LeadFormValues;
    case "lancamento": return {
      tipo: row.tipo ?? "entrada", descricao: row.descricao ?? "",
      valor: Number(row.valor) || 0,
      data_vencimento: row.data_vencimento ?? new Date().toISOString().slice(0, 10),
      status_pagamento: row.status_pagamento ?? "pago",
      categoria_livre: row.categoria_livre ?? "",
      cliente_id: row.cliente_id,
    } satisfies LancamentoFormValues;
    case "referencia": return {
      titulo: row.titulo ?? "", categoria: row.categoria ?? "Hooks Virais",
      url: row.url ?? "", descricao: row.descricao,
    } satisfies ReferenciaFormValues;
    case "prompt": return {
      titulo: row.titulo ?? "", categoria: row.categoria ?? "Framework Copy",
      conteudo: row.conteudo ?? "",
    } satisfies PromptFormValues;
    case "ferramenta": return {
      nome: row.nome ?? "", descricao: row.descricao, url: row.url ?? "",
      custo_mensal: Number(row.custo_mensal) || 0, categoria: row.categoria ?? "Outro",
    } satisfies FerramentaFormValues;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function valuesToPayload(entity: Entity, values: any) {
  // Direct pass-through — form field names already match DB columns.
  // For lancamento, need to strip empty categoria_livre etc.
  const payload = { ...values };
  if (entity === "cliente") {
    delete payload.whatsapp_authorized;
    delete payload.whatsapp_consent_evidence;
  }
  if (entity === "lancamento") {
    // financas_administrativas requires a `categoria` enum; set to 'outro' by default
    // and rely on categoria_livre for the display value.
    payload.categoria = "outro";
  }
  return payload;
}

const DEFAULTS_BY_ENTITY: Record<Entity, unknown> = {
  tarefa: TAREFA_DEFAULTS,
  cliente: CLIENTE_DEFAULTS,
  estrategia: ESTRATEGIA_DEFAULTS,
  lead: LEAD_DEFAULTS,
  lancamento: LANCAMENTO_DEFAULTS,
  referencia: REFERENCIA_DEFAULTS,
  prompt: PROMPT_DEFAULTS,
  ferramenta: FERRAMENTA_DEFAULTS,
};

const TITLES: Record<Entity, { create: string; edit: string }> = {
  tarefa: { create: "Nova tarefa", edit: "Editar tarefa" },
  cliente: { create: "Novo cliente", edit: "Editar cliente" },
  estrategia: { create: "Nova estratégia", edit: "Editar estratégia" },
  lead: { create: "Novo lead", edit: "Editar lead" },
  lancamento: { create: "Novo lançamento", edit: "Editar lançamento" },
  referencia: { create: "Adicionar referência", edit: "Editar referência" },
  prompt: { create: "Novo prompt", edit: "Editar prompt" },
  ferramenta: { create: "Adicionar ferramenta", edit: "Editar ferramenta" },
};

const SUBMIT_LABELS: Record<Entity, string> = {
  tarefa: "Criar tarefa",
  cliente: "Salvar cliente",
  estrategia: "Criar estratégia",
  lead: "Adicionar lead",
  lancamento: "Registrar lançamento",
  referencia: "Adicionar referência",
  prompt: "Salvar prompt",
  ferramenta: "Adicionar",
};

type ClienteConsentState = {
  loading: boolean;
  error: string | null;
  isAdmin: boolean;
  orgId: string | null;
  existing: BillingConsentRecord | null;
};

const INITIAL_CONSENT_STATE: ClienteConsentState = {
  loading: false,
  error: null,
  isAdmin: false,
  orgId: null,
  existing: null,
};

export function CrudProvider({ children }: { children: ReactNode }) {
  const [entity, setEntity] = useState<Entity | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [values, setValues] = useState<unknown>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [errors, setErrors] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [clienteConsent, setClienteConsent] = useState<ClienteConsentState>(INITIAL_CONSENT_STATE);
  const consentReqRef = useRef(0);

  const [delEntity, setDelEntity] = useState<Entity | null>(null);
  const [delId, setDelId] = useState<string | null>(null);

  const loadClienteConsent = useCallback(async (clienteId: string | null, rowOrgId?: string | null) => {
    const reqId = ++consentReqRef.current;
    setClienteConsent({
      loading: true,
      error: null,
      isAdmin: false,
      orgId: rowOrgId ?? null,
      existing: null,
    });
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (consentReqRef.current !== reqId) return;
      if (!user) {
        setClienteConsent({ loading: false, error: null, isAdmin: false, orgId: null, existing: null });
        return;
      }
      let orgId = rowOrgId ?? null;
      if (!orgId) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("org_id")
          .eq("id", user.id)
          .maybeSingle();
        if (consentReqRef.current !== reqId) return;
        orgId = profile?.org_id ?? null;
      }
      if (!orgId) {
        setClienteConsent({ loading: false, error: null, isAdmin: false, orgId: null, existing: null });
        return;
      }
      const [membershipRes, rolesRes] = await Promise.all([
        supabase.from("memberships").select("role").eq("org_id", orgId).eq("user_id", user.id),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (consentReqRef.current !== reqId) return;
      const isAdmin =
        !membershipRes.error &&
        !rolesRes.error &&
        membershipRes.data.some((m) => m.role === "admin") &&
        rolesRes.data.every((r) => r.role !== "cliente");

      if (!clienteId) {
        setClienteConsent({ loading: false, error: null, isAdmin, orgId, existing: null });
        return;
      }

      const { data, error } = await supabase
        .from("billing_reminder_contacts")
        .select("authorized, consent_evidence, consent_recorded_at, paused")
        .eq("org_id", orgId)
        .eq("cliente_id", clienteId)
        .maybeSingle();
      if (consentReqRef.current !== reqId) return;
      if (error) {
        setClienteConsent({ loading: false, error: error.message, isAdmin, orgId, existing: null });
        return;
      }
      const existing: BillingConsentRecord | null = data
        ? {
            authorized: Boolean(data.authorized),
            consent_evidence: data.consent_evidence ?? null,
            consent_recorded_at: data.consent_recorded_at ?? null,
            paused: Boolean(data.paused),
          }
        : null;
      setClienteConsent({ loading: false, error: null, isAdmin, orgId, existing });
      setValues((prev: unknown) => {
        if (!prev || typeof prev !== "object") return prev;
        return {
          ...(prev as ClienteFormValues),
          whatsapp_authorized: existing?.authorized ?? false,
          whatsapp_consent_evidence: existing?.consent_evidence ?? "",
        };
      });
    } catch (err) {
      if (consentReqRef.current !== reqId) return;
      const msg = err instanceof Error ? err.message : "Falha ao carregar autorização";
      setClienteConsent({ loading: false, error: msg, isAdmin: false, orgId: rowOrgId ?? null, existing: null });
    }
  }, []);

  const openCreate = useCallback((e: Entity, preset?: Record<string, unknown>) => {
    setEntity(e);
    setEditId(null);
    const defaults = DEFAULTS_BY_ENTITY[e] as Record<string, unknown>;
    setValues({ ...defaults, ...(preset ?? {}) });
    setErrors({});
    if (e === "cliente") {
      void loadClienteConsent(null, typeof preset?.["org_id"] === "string" ? preset["org_id"] : null);
    } else {
      consentReqRef.current++;
      setClienteConsent(INITIAL_CONSENT_STATE);
    }
  }, [loadClienteConsent]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const openEdit = useCallback((e: Entity, row: any) => {
    setEntity(e);
    setEditId(row.id);
    setValues(rowToValues(e, row));
    setErrors({});
    if (e === "cliente") {
      void loadClienteConsent(row.id, typeof row.org_id === "string" ? row.org_id : null);
    } else {
      consentReqRef.current++;
      setClienteConsent(INITIAL_CONSENT_STATE);
    }
  }, [loadClienteConsent]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const openDelete = useCallback((e: Entity, row: any) => {
    setDelEntity(e);
    setDelId(row.id);
  }, []);

  const close = useCallback(() => {
    consentReqRef.current++;
    setEntity(null);
    setEditId(null);
    setValues(null);
    setErrors({});
    setClienteConsent(INITIAL_CONSENT_STATE);
  }, []);

  const validate = (e: Entity, v: unknown) => {
    switch (e) {
      case "tarefa": return validateTarefa(v as TarefaFormValues);
      case "cliente": {
        const canEditConsent = clienteConsent.isAdmin && !clienteConsent.loading && !clienteConsent.error;
        return validateCliente(v as ClienteFormValues, { canEditConsent });
      }
      case "estrategia": return validateEstrategia(v as EstrategiaFormValues);
      case "lead": return validateLead(v as LeadFormValues);
      case "lancamento": return validateLancamento(v as LancamentoFormValues);
      case "referencia": return validateReferencia(v as ReferenciaFormValues);
      case "prompt": return validatePrompt(v as PromptFormValues);
      case "ferramenta": return validateFerramenta(v as FerramentaFormValues);
    }
  };

  const submit = useCallback(async () => {
    if (!entity || !values) return;
    const errs = validate(entity, values);
    if (errs && Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setSaving(true);
    const table = TABLE_BY_ENTITY[entity];
    const payload = valuesToPayload(entity, values);
    try {
      if (entity === "cliente") {
        const clienteValues = values as ClienteFormValues;
        const canSaveConsent = clienteConsent.isAdmin && !clienteConsent.loading && !clienteConsent.error;
        if (editId) {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { error } = await (supabase.from(table as any) as any).update(payload).eq("id", editId);
          if (error) throw error;
          if (canSaveConsent && clienteConsent.orgId) {
            const upsertRow = buildBillingConsentUpsert({
              orgId: clienteConsent.orgId,
              clienteId: editId,
              authorized: clienteValues.whatsapp_authorized,
              consentEvidence: clienteValues.whatsapp_consent_evidence,
              existing: clienteConsent.existing,
            });
            if (upsertRow) {
              const { error: consentErr } = await supabase
                .from("billing_reminder_contacts")
                .upsert(upsertRow, { onConflict: "org_id,cliente_id" });
              if (consentErr) {
                toast.warning(
                  `Dados do cliente salvos, mas não foi possível atualizar a autorização de WhatsApp: ${consentErr.message}`,
                );
                return;
              }
            }
          }
          toast.success("Cliente atualizado com sucesso");
        } else {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const { data: created, error } = await (supabase.from(table as any) as any)
            .insert(payload)
            .select("id, org_id")
            .single();
          if (error) throw error;
          const targetOrgId = created?.org_id ?? clienteConsent.orgId;
          if (canSaveConsent && created?.id && targetOrgId) {
            const upsertRow = buildBillingConsentUpsert({
              orgId: targetOrgId,
              clienteId: created.id,
              authorized: clienteValues.whatsapp_authorized,
              consentEvidence: clienteValues.whatsapp_consent_evidence,
              existing: null,
            });
            if (upsertRow) {
              const { error: consentErr } = await supabase
                .from("billing_reminder_contacts")
                .upsert(upsertRow, { onConflict: "org_id,cliente_id" });
              if (consentErr) {
                toast.warning(
                  `Cliente salvo, mas não foi possível registrar a autorização de WhatsApp: ${consentErr.message}`,
                );
                close();
                return;
              }
            }
          }
          toast.success("Salvo com sucesso");
        }
        close();
      } else if (editId) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase.from(table as any) as any).update(payload).eq("id", editId);
        if (error) throw error;
        toast.success(`${LABEL_BY_ENTITY[entity][0].toUpperCase()}${LABEL_BY_ENTITY[entity].slice(1)} atualizada com sucesso`);
        close();
      } else {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const { error } = await (supabase.from(table as any) as any).insert(payload);
        if (error) throw error;
        toast.success("Salvo com sucesso");
        close();
      }
    } catch (err) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const msg = (err as any)?.message ?? "Erro ao salvar";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }, [entity, values, editId, close, clienteConsent]);

  const confirmDelete = useCallback(async () => {
    if (!delEntity || !delId) return;
    const table = TABLE_BY_ENTITY[delEntity];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase.from(table as any) as any).delete().eq("id", delId);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Excluído com sucesso");
    }
    setDelEntity(null);
    setDelId(null);
  }, [delEntity, delId]);

  const ctx = useMemo(() => ({ openCreate, openEdit, openDelete }), [openCreate, openEdit, openDelete]);

  const renderForm = () => {
    if (!entity || !values) return null;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const common = { value: values as any, onChange: setValues, errors };
    const consentMeta: ClienteConsentMeta = {
      loading: clienteConsent.loading,
      error: clienteConsent.error,
      isAdmin: clienteConsent.isAdmin,
      hasExistingConsent: Boolean(clienteConsent.existing),
      existingEvidence: clienteConsent.existing?.consent_evidence ?? null,
    };
    switch (entity) {
      case "tarefa":    return <TarefaForm    {...common} />;
      case "cliente":   return <ClienteForm   {...common} consentMeta={consentMeta} />;
      case "estrategia":return <EstrategiaForm {...common} />;
      case "lead":      return <LeadForm      {...common} />;
      case "lancamento":return <LancamentoForm {...common} />;
      case "referencia":return <ReferenciaForm {...common} />;
      case "prompt":    return <PromptForm    {...common} />;
      case "ferramenta":return <FerramentaForm {...common} />;
    }
  };

  return (
    <Ctx.Provider value={ctx}>
      {children}
      <CrudSheet
        open={!!entity}
        onOpenChange={(v) => !v && close()}
        title={entity ? TITLES[entity][editId ? "edit" : "create"] : ""}
        submitLabel={entity ? SUBMIT_LABELS[entity] : "Salvar"}
        saving={saving}
        onSubmit={submit}
      >
        {renderForm()}
      </CrudSheet>
      <ConfirmDelete
        open={!!delEntity && !!delId}
        onOpenChange={(v) => { if (!v) { setDelEntity(null); setDelId(null); } }}
        onConfirm={confirmDelete}
      />
    </Ctx.Provider>
  );
}
