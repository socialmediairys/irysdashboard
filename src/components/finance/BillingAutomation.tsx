import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { CalendarClock, CheckCircle2, ClipboardCheck, RefreshCw, ShieldCheck, Wallet, AlertTriangle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { listWhatsappTemplates } from "@/lib/whatsapp.functions";
import { useStaffAccess } from "@/lib/use-staff-roles";
import { toast } from "sonner";
import { formatCompetenciaLabel, resolveBillingDueDate } from "@/lib/mensalidades-competencia";

// Tabelas novas não estão nos tipos gerados; a migração acompanha este arquivo.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = (table: string) => (supabase as any).from(table);
type Settings = { org_id: string; enabled: boolean; template_name: string | null; template_language: string; send_before: boolean; send_due: boolean; send_after: boolean };
type Customer = { id: string; nome: string; telefone: string | null; status_contrato: string };
type Consent = { cliente_id: string; authorized: boolean; consent_evidence: string | null; paused: boolean };
type Entry = { id: string; cliente_id: string | null; descricao: string; data_ref: string; competencia?: string | null; data_vencimento?: string | null; valor: number; status_pagamento: string };
type Attempt = { id:string;cliente_id:string;entry_id:string;stage:number;status:string;created_at:string;error_message:string|null };
type Template = { name:string;language:string;status:string;category:string;variables:number;bodyPreview:string|null };
const DEFAULT: Omit<Settings,"org_id"> = { enabled:false,template_name:null,template_language:"pt_BR",send_before:true,send_due:true,send_after:true };
const brl = (v:number) => new Intl.NumberFormat("pt-BR", {style:"currency",currency:"BRL"}).format(Number(v));
const today = () => {const parts=new Intl.DateTimeFormat("en-US",{timeZone:"America/Sao_Paulo",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());const p=(type:string)=>parts.find(x=>x.type===type)?.value??"";return `${p("year")}-${p("month")}-${p("day")}`;};
const offsetDay = (date:string,days:number) => {const d=new Date(`${date}T12:00:00Z`);d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);};
const isPending = (status:string) => ["pendente","atrasado","em_aberto","aberto"].includes(status);
const phoneValid = (raw:string|null) => {const n=(raw??"").replace(/\D/g,"");return /^(55)?\d{10,11}$/.test(n);};
const stages = [{value:-3,label:"3 dias antes",prop:"send_before"},{value:0,label:"No vencimento",prop:"send_due"},{value:5,label:"5 dias depois",prop:"send_after"}] as const;

function isMissingBillingTablesError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string; details?: string };
  if (e.code === "42P01" || e.code === "PGRST205") return true;
  const msg = `${e.message ?? ""} ${e.details ?? ""}`;
  return /relation .*billing_reminder_|could not find the table .*billing_reminder_|billing_reminder_(settings|contacts|attempts).*does not exist/i.test(msg);
}

export function BillingAutomation() {
  const { admin } = useStaffAccess();
  const listTemplates = useServerFn(listWhatsappTemplates);
  const [orgId,setOrgId]=useState("");
  const [settings,setSettings]=useState<Settings|null>(null);
  const [customers,setCustomers]=useState<Customer[]>([]);
  const [consents,setConsents]=useState<Consent[]>([]);
  const [entries,setEntries]=useState<Entry[]>([]);
  const [attempts,setAttempts]=useState<Attempt[]>([]);
  const [templates,setTemplates]=useState<Template[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [consentNote,setConsentNote]=useState<Record<string,string>>({});
  const [showAll,setShowAll]=useState(false);
  const [info,setInfo]=useState("");
  const [missingTables,setMissingTables]=useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setMissingTables(false);
    setInfo("");
    try {
      const u=await supabase.auth.getUser();
      if (!u.data.user) throw new Error("Sessão expirada.");
      const profile=await supabase.from("profiles").select("org_id").eq("id",u.data.user.id).maybeSingle();
      if (!profile.data?.org_id) throw new Error("Organização não encontrada.");
      const org=profile.data.org_id;setOrgId(org);
      const [s,c,co,e,a] = await Promise.all([
        db("billing_reminder_settings").select("org_id,enabled,template_name,template_language,send_before,send_due,send_after").eq("org_id",org).maybeSingle(),
        supabase.from("clientes").select("id,nome,telefone,status_contrato").eq("org_id",org).order("nome"),
        db("billing_reminder_contacts").select("cliente_id,authorized,consent_evidence,paused").eq("org_id",org),
        supabase.from("entradas_financeiras").select("id,cliente_id,descricao,data_ref,competencia,data_vencimento,valor,status_pagamento").eq("org_id",org).order("data_ref",{ascending:false}).limit(300),
        db("billing_reminder_attempts").select("id,cliente_id,entry_id,stage,status,created_at,error_message").eq("org_id",org).order("created_at",{ascending:false}).limit(30),
      ]);
      for (const r of [s,c,co,e,a]) if(r.error) throw r.error;
      setSettings(s.data ? s.data as Settings : {...DEFAULT,org_id:org});
      setCustomers((c.data??[]) as Customer[]);
      setConsents((co.data??[]) as Consent[]);
      setEntries((e.data??[]) as Entry[]);
      setAttempts((a.data??[]) as Attempt[]);
    } catch(err) {
      if (isMissingBillingTablesError(err)) {
        setMissingTables(true);
        setSettings(null);
      } else {
        setInfo(err instanceof Error?err.message:"Não foi possível carregar as cobranças.");
      }
    }
    finally{setLoading(false);}
  }, []);
  useEffect(()=>{void refresh();},[refresh]);
  useEffect(()=>{if(!admin)return;let cancelled=false;listTemplates().then(data=>{if(!cancelled)setTemplates(data as Template[]);}).catch(()=>{if(!cancelled)setTemplates([]);});return()=>{cancelled=true;};},[admin,listTemplates]);

  const consentMap=useMemo(()=>new Map(consents.map(c=>[c.cliente_id,c])),[consents]);
  const customerMap=useMemo(()=>new Map(customers.map(c=>[c.id,c])),[customers]);
  const preview=useMemo(()=>{
    const date=today();const result:Array<{entry:Entry;customer:Customer;stage:number}> = [];
    for(const entry of entries){
      if(!entry.cliente_id || !isPending(entry.status_pagamento) || Number(entry.valor)<=0)continue;
      const customer=customerMap.get(entry.cliente_id),consent=consentMap.get(entry.cliente_id);
      if(!customer || customer.status_contrato!=="ativo" || !phoneValid(customer.telefone) || !consent?.authorized || consent.paused)continue;
      const dueDate = resolveBillingDueDate(entry);
      for(const st of stages){if(settings?.[st.prop] && offsetDay(dueDate,st.value)===date)result.push({entry,customer,stage:st.value});}
    }
    return result;
  },[entries,customerMap,consentMap,settings]);
  const pending=entries.filter(x=>isPending(x.status_pagamento)&&Number(x.valor)>0);
  const templateOk=templates.find(t=>t.name===settings?.template_name&&t.language===settings?.template_language&&t.status==="APPROVED"&&t.category==="UTILITY"&&t.variables===2);

  async function saveSettings(next:Settings) {
    if(!admin||!orgId)return;
    if(next.enabled && (!templateOk || !confirm("Ativar esta organização para cobranças automáticas? Certifique-se de que os clientes autorizados têm consentimento registrado. O envio global ainda exige ativação no servidor.")))return;
    setBusy(true);
    try {
      const {error}=await db("billing_reminder_settings").upsert({...next,org_id:orgId,updated_at:new Date().toISOString()},{onConflict:"org_id"});
      if(error)throw error;
      setSettings(next);toast.success("Preferências salvas.");
    }catch(err){toast.error(err instanceof Error?err.message:"Não foi possível salvar.");}
    finally{setBusy(false);}
  }
  async function saveConsent(client:Customer,action:"approve"|"pause"|"resume"|"revoke") {
    if(!admin||!orgId)return;
    const old=consentMap.get(client.id);
    const evidence=consentNote[client.id]?.trim() || old?.consent_evidence?.trim() || "";
    if(action==="approve" && evidence.length<5){toast.error("Informe onde e quando o cliente autorizou o recebimento.");return;}
    if(action==="approve" && !confirm(`Confirmar que ${client.nome} autorizou receber cobranças por WhatsApp?`))return;
    setBusy(true);
    try {
      const row={org_id:orgId,cliente_id:client.id,authorized:action==="approve"?true:action==="revoke"?false:!!old?.authorized,
        paused:action==="pause"?true:action==="resume"?false:!!old?.paused,
        consent_evidence:action==="approve"?evidence:old?.consent_evidence??null,
        consent_recorded_at:action==="approve"?new Date().toISOString():action==="revoke"?null:undefined,
        updated_at:new Date().toISOString()};
      if(action==="revoke"){row.consent_evidence=null;}
      const {error}=await db("billing_reminder_contacts").upsert(row,{onConflict:"org_id,cliente_id"});
      if(error)throw error;
      toast.success("Preferência do cliente atualizada.");await refresh();
    }catch(err){toast.error(err instanceof Error?err.message:"Falha ao salvar consentimento.");}
    finally{setBusy(false);}
  }
  if(loading) return <div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">Carregando central de cobranças…</div>;
  if(missingTables) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Financeiro · WhatsApp Business</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Cobranças automáticas</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/admin/financeiro" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">Voltar ao Financeiro</Link>
            <button onClick={()=>void refresh()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent"><RefreshCw size={14}/>Verificar novamente</button>
          </div>
        </div>
        {admin ? (
          <div className="rounded-xl border border-border bg-card p-5 space-y-3 text-sm">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <AlertTriangle size={16} className="shrink-0 text-amber-600" />
              <span>Módulo de cobranças ainda não instalado no banco de dados (erro 42P01)</span>
            </div>
            <p className="text-muted-foreground">
              As tabelas <code>billing_reminder_settings</code>, <code>billing_reminder_contacts</code> e <code>billing_reminder_attempts</code> não existem neste ambiente. Por segurança, o aplicativo não cria tabelas automaticamente pelo navegador.
            </p>
            <ol className="list-decimal space-y-1.5 pl-5 text-xs text-muted-foreground">
              <li>Revise e aplique manualmente a migração <code>supabase/migrations/20261201010000_billing_reminders.sql</code> no ambiente desejado.</li>
              <li>Confirme que RLS e permissões foram criados seguindo o checklist em <code>docs/IRYS_HOMOLOGACAO_ESTABILIZACAO.md</code>.</li>
              <li>Lembre-se: nenhum WhatsApp é enviado sem <code>BILLING_DISPATCH_ENABLED=true</code>, Cron configurado, cliente autorizado e lançamento com status <code>pendente</code>.</li>
            </ol>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
            A Central de Cobranças automáticas ainda não foi habilitada neste ambiente. Solicite a um administrador a instalação do módulo.
          </div>
        )}
      </div>
    );
  }
  if(!settings) return <div className="rounded-xl border border-border p-5 text-sm text-destructive">{info||"Não foi possível abrir a central."}<button className="ml-3 underline" onClick={()=>void refresh()}>Tentar novamente</button></div>;
  const approvedClients=consents.filter(c=>c.authorized&&!c.paused).length;
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs uppercase tracking-widest text-muted-foreground">Financeiro · WhatsApp Business</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Cobranças automáticas</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Lembretes somente para parcelas pendentes, clientes autorizados e templates aprovados.</p>
      </div>
      <div className="flex items-center gap-2"><Link to="/admin/financeiro" className="rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent">Voltar ao Financeiro</Link><button onClick={()=>void refresh()} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-accent"><RefreshCw size={14}/>Atualizar</button></div>
    </div>
    <div className="rounded-xl border border-border bg-secondary/60 p-4 text-sm text-muted-foreground"><ShieldCheck className="mr-2 inline h-4 w-4"/><strong>Segurança dos envios:</strong> mesmo com a automação desta organização ativa, nenhum WhatsApp será enviado até o operador ativar <code>BILLING_DISPATCH_ENABLED=true</code> no backend e configurar o Cron.</div>
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Lançamentos pendentes</p><strong className="mt-1 block text-2xl">{pending.length}</strong><p className="text-xs text-muted-foreground">{brl(pending.reduce((s,e)=>s+Number(e.valor),0))}</p></div>
      <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Clientes autorizados</p><strong className="mt-1 block text-2xl">{approvedClients}</strong><p className="text-xs text-muted-foreground">Para receber mensagens</p></div>
      <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Elegíveis hoje</p><strong className="mt-1 block text-2xl">{preview.length}</strong><p className="text-xs text-muted-foreground">Prévia sem envio</p></div>
    </div>
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-base font-semibold">Configuração da organização</h2><span className="text-xs text-muted-foreground">{settings.enabled?"Solicitação ativa na organização":"Desativada"}</span></div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className="mb-1 block text-xs font-medium text-muted-foreground">Template Utility aprovado (2 variáveis: nome e valor)</label>
          <select aria-label="Template aprovado" disabled={!admin||busy} className="h-11 w-full rounded-md border border-border bg-background px-3 text-sm" value={templateOk?`${settings.template_name}|${settings.template_language}`:""} onChange={e=>{const [name,lang]=e.target.value.split("|");void saveSettings({...settings,enabled:false,template_name:name||null,template_language:lang||"pt_BR"});}}>
            <option value="">Selecione o template</option>
            {templates.filter(t=>t.status==="APPROVED"&&t.category==="UTILITY"&&t.variables===2).map(t=><option key={`${t.name}|${t.language}`} value={`${t.name}|${t.language}`}>{t.name} · {t.language}</option>)}
          </select><p className="mt-1 text-xs text-muted-foreground">Se não aparecer nenhum template, confira Configurações → Integrações e o WhatsApp Manager.</p>
        </div>
        <div><p className="mb-2 text-xs font-medium text-muted-foreground">Etapas habilitadas</p><div className="space-y-2">{stages.map(st=><label key={st.value} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={settings[st.prop]} disabled={!admin||busy} onChange={e=>void saveSettings({...settings,[st.prop]:e.target.checked})}/>{st.label}</label>)}</div></div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4"><p className="max-w-xl text-xs text-muted-foreground">A ativação só vale para clientes autorizados e parcelas abertas. Erros e respostas incertas bloqueiam novo envio automático da mesma etapa.</p>
        <button disabled={!admin||busy||(!settings.enabled&&!templateOk)} onClick={()=>void saveSettings({...settings,enabled:!settings.enabled})} className={`rounded-md px-4 py-2 text-sm font-medium ${settings.enabled?"border border-border bg-background":"bg-primary text-primary-foreground"}`}>{settings.enabled?"Pausar automação":"Ativar para esta organização"}</button>
      </div>
    </section>
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5"><h2 className="text-base font-semibold">Autorização por cliente</h2><p className="mb-4 mt-1 text-xs text-muted-foreground">Cadastre a evidência do consentimento antes de autorizar mensagens. A autorização fica desativada por padrão.</p>
      <div className="divide-y divide-border">{customers.map(c=>{const consent=consentMap.get(c.id);return <div key={c.id} className="grid gap-3 py-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_auto] md:items-center"><div className="min-w-0"><p className="truncate text-sm font-medium">{c.nome}</p><p className="text-xs text-muted-foreground">{!phoneValid(c.telefone)?"Telefone ausente ou inválido":consent?.authorized?(consent.paused?"Autorizado, pausado":"Autorizado"):"Sem autorização"}</p></div>
          <input aria-label={`Evidência de autorização de ${c.nome}`} disabled={!admin||busy} value={consentNote[c.id]??consent?.consent_evidence??""} onChange={e=>setConsentNote(prev=>({...prev,[c.id]:e.target.value}))} placeholder="Ex.: aceite por WhatsApp em 01/12/2026" className="h-10 min-w-0 rounded-md border border-border bg-background px-3 text-xs"/>
          <div className="flex flex-wrap gap-2">{!consent?.authorized?<button disabled={!admin||busy||!phoneValid(c.telefone)} onClick={()=>void saveConsent(c,"approve")} className="rounded-md bg-primary px-3 py-2 text-xs text-primary-foreground">Autorizar</button>:<><button disabled={!admin||busy} onClick={()=>void saveConsent(c,consent.paused?"resume":"pause")} className="rounded-md border border-border px-3 py-2 text-xs">{consent.paused?"Retomar":"Pausar"}</button><button disabled={!admin||busy} onClick={()=>void saveConsent(c,"revoke")} className="rounded-md border border-border px-3 py-2 text-xs">Revogar</button></>}</div></div>;})}</div>
    </section>
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><CalendarClock size={17}/><h2 className="text-base font-semibold">Prévia dos envios de hoje</h2></div>{preview.length===0?<p className="text-sm text-muted-foreground">Nenhuma cobrança elegível hoje. Isso não é um erro: pode ser que todas estejam pagas, sem autorização ou fora das datas configuradas.</p>:<div className="space-y-2">{preview.map(({entry,customer,stage})=><div key={entry.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-secondary/40 p-3 text-sm"><span>{customer.nome} · {entry.descricao}{entry.competencia ? ` (${formatCompetenciaLabel(entry.competencia)})` : ""} · {stage===-3?"antes":stage===0?"vencimento":"atraso"}</span><strong>{brl(Number(entry.valor))}</strong></div>)}</div>}</section>
    <section className="rounded-xl border border-border bg-card p-4 sm:p-5"><div className="mb-3 flex items-center gap-2"><ClipboardCheck size={17}/><h2 className="text-base font-semibold">Histórico automático</h2></div>{attempts.length===0?<p className="text-sm text-muted-foreground">Nenhuma tentativa de cobrança automática registrada.</p>:<div className="space-y-2">{attempts.slice(0,showAll?30:8).map(a=><div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-2 text-xs"><span>{customerMap.get(a.cliente_id)?.nome??"Cliente"} · {a.stage===-3?"Pré-vencimento":a.stage===0?"Vencimento":"Após vencimento"}</span><span className="text-muted-foreground">{new Date(a.created_at).toLocaleString("pt-BR")}</span><span>{a.status==="sent"?<><CheckCircle2 size={12} className="mr-1 inline"/>Aceito pela Meta</>:<><AlertTriangle size={12} className="mr-1 inline"/>{a.status}</>}</span></div>)}</div>}{attempts.length>8&&<button className="mt-3 text-xs underline" onClick={()=>setShowAll(x=>!x)}>{showAll?"Mostrar menos":"Ver mais"}</button>}</section>
    {info&&<p className="text-sm text-destructive">{info}</p>}
    <p className="text-xs text-muted-foreground"><Wallet size={13} className="mr-1 inline"/>O vencimento utilizado na prévia prioriza <code>entradas_financeiras.data_vencimento</code> (com fallback para <code>data_ref</code>). A cobrança não ocorre se o lançamento estiver marcado como pago e os envios globais permanecem desligados.</p>
  </div>;
}
