// IRYS SM | Cron exclusivo do servidor. Nunca expor service role/token Meta no navegador.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});
const dateAtSaoPaulo = () => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(new Date());
  const p = (type: string) => parts.find(x => x.type === type)?.value ?? "";
  return `${p("year")}-${p("month")}-${p("day")}`;
};
const addDays = (iso: string, offset: number) => {
  const d = new Date(`${iso}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
};
const formatBRL = (amount: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(amount);
const cleanPhone = (raw: string | null) => {
  const digits = (raw ?? "").replace(/\D/g, "");
  const phone = digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return /^55\d{10,11}$/.test(phone) ? phone : null;
};

type Entry = { id:string;org_id:string;cliente_id:string;data_ref:string;valor:number;status_pagamento:string };
type Setting = { org_id:string;enabled:boolean;template_name:string|null;template_language:string;send_before:boolean;send_due:boolean;send_after:boolean };
type Customer = { id:string;org_id:string;nome:string;telefone:string|null;status_contrato:string };
type Contact = { org_id:string;cliente_id:string;authorized:boolean;paused:boolean };
type Connection = { org_id:string|null;user_id:string;phone_number_id:string;access_token:string;waba_id:string };
const STAGES = [-3, 0, 5] as const;

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "Método inválido" }, 405);
  const secret = Deno.env.get("BILLING_CRON_SECRET");
  if (!secret || req.headers.get("x-billing-cron-secret") !== secret) return json({ error: "Não autorizado" }, 401);
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ error: "Configuração do servidor incompleta" }, 500);
  const sb = createClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const today = dateAtSaoPaulo();
  const live = Deno.env.get("BILLING_DISPATCH_ENABLED") === "true";
  const dryRun = !live; // Escudo global: precisa ativar explicitamente via secret de backend.

  const { data: configs, error: cfgErr } = await sb.from("billing_reminder_settings")
    .select("org_id,enabled,template_name,template_language,send_before,send_due,send_after")
    .eq("enabled", true);
  if (cfgErr) return json({ error: "Falha ao ler configurações" }, 500);
  const settings = new Map(((configs ?? []) as Setting[]).map(s => [s.org_id, s]));
  if (!settings.size) return json({ date: today, mode: dryRun ? "preview" : "live", eligible: 0, sent: 0 });

  // Janela limitada e sem retroatividade: evita cobranças antigas após indisponibilidade do cron.
  const { data: raw, error: entriesErr } = await sb.from("entradas_financeiras")
    .select("id,org_id,cliente_id,data_ref,valor,status_pagamento")
    .gte("data_ref", addDays(today, -5)).lte("data_ref", addDays(today, 3))
    .in("status_pagamento", ["pendente","atrasado","em_aberto","aberto"])
    .not("cliente_id", "is", null).gt("valor", 0)
    .order("data_ref", { ascending: true }).limit(250);
  if (entriesErr) return json({ error: "Falha ao buscar parcelas" }, 500);
  const candidates = ((raw ?? []) as Entry[]).filter(e => settings.has(e.org_id));
  const orgIds = [...new Set(candidates.map(e => e.org_id))];
  const clientIds = [...new Set(candidates.map(e => e.cliente_id))];
  if (!clientIds.length) return json({ date: today, mode: dryRun ? "preview" : "live", eligible: 0, sent: 0 });

  const [clientRes, consentRes, connRes] = await Promise.all([
    sb.from("clientes").select("id,org_id,nome,telefone,status_contrato").in("id", clientIds),
    sb.from("billing_reminder_contacts").select("org_id,cliente_id,authorized,paused").in("cliente_id",clientIds),
    sb.from("whatsapp_connections").select("org_id,user_id,phone_number_id,access_token,waba_id").in("org_id", orgIds),
  ]);
  if (clientRes.error || consentRes.error || connRes.error) return json({ error: "Falha de leitura para validação" }, 500);
  const clients = new Map(((clientRes.data ?? []) as Customer[]).map(c => [c.id,c]));
  const contacts = new Map(((consentRes.data ?? []) as Contact[]).map(c => [`${c.org_id}:${c.cliente_id}`,c]));
  const connections = new Map<string, Connection>();
  for (const c of (connRes.data ?? []) as Connection[]) if (c.org_id && !connections.has(c.org_id)) connections.set(c.org_id,c);
  const prepared: Array<{entry:Entry;setting:Setting;client:Customer;conn:Connection;phone:string;stage:-3|0|5}> = [];
  for (const entry of candidates) {
    const st = settings.get(entry.org_id)!;
    const stage = STAGES.find(n => addDays(entry.data_ref,n) === today);
    if (stage === undefined || (stage === -3 && !st.send_before) || (stage === 0 && !st.send_due) || (stage === 5 && !st.send_after)) continue;
    const c=clients.get(entry.cliente_id), co=contacts.get(`${entry.org_id}:${entry.cliente_id}`), conn=connections.get(entry.org_id);
    const phone=cleanPhone(c?.telefone ?? null);
    if (!c || c.org_id !== entry.org_id || c.status_contrato !== "ativo" || !co?.authorized || co.paused || !conn || !phone || !st.template_name) continue;
    prepared.push({entry,setting:st,client:c,conn,phone,stage});
  }

  // Preview não registra reserva nem envia mensagens. Não retorna dados pessoais.
  if (dryRun) return json({ date:today, mode:"preview", eligible:prepared.length, sent:0, note:"BILLING_DISPATCH_ENABLED não está true; nenhum envio efetuado" });
  let sent=0, failed=0, reserved=0, skipped=0;
  const templateValidation = new Map<string, boolean>();
  // Limite deliberado por execução; demais parcelas não são enviadas automaticamente em dias posteriores.
  for (const item of prepared.slice(0, 50)) {
    const { entry, setting, client, conn, phone, stage } = item;
    // Confirme aprovação e número de parâmetros do template antes de reservar.
    const templateKey=`${entry.org_id}|${setting.template_name}|${setting.template_language}`;
    if (!templateValidation.has(templateKey)) {
      let validTemplate=false;
      try {
        const endpoint = new URL(`https://graph.facebook.com/v20.0/${conn.waba_id}/message_templates`);
        endpoint.searchParams.set("fields", "name,language,status,category,components");endpoint.searchParams.set("limit","100");
        const tRes=await fetch(endpoint,{headers:{Authorization:`Bearer ${conn.access_token}`},signal:AbortSignal.timeout(15000)});
        const response=await tRes.json();
        validTemplate=tRes.ok && (response.data??[]).some((t:{name:string;language:string;status:string;category:string;components?:Array<{type:string;text?:string}>}) => {
          const count=(t.components?.find(x=>x.type==="BODY")?.text??"").match(/\{\{\d+\}\}/g)?.length??0;
          return t.name===setting.template_name && t.language===setting.template_language && t.status==="APPROVED" && t.category==="UTILITY" && count===2;
        });
      } catch { validTemplate=false; }
      templateValidation.set(templateKey,validTemplate);
    }
    if (!templateValidation.get(templateKey)) { skipped++; continue; }
    // O banco checa o status novamente sob lock e cria reserva idempotente.
    const { data: claim, error: claimError } = await sb.rpc("claim_billing_reminder", { _entry_id:entry.id, _stage:stage, _run_date:today });
    if (claimError || !claim) { skipped++; continue; }
    reserved++;
    let status="unknown", msgId:string|null=null, errorMessage:string|null=null;
    try {
      const resp=await fetch(`https://graph.facebook.com/v20.0/${conn.phone_number_id}/messages`, {
        method:"POST",headers:{Authorization:`Bearer ${conn.access_token}`,"Content-Type":"application/json"},
        body:JSON.stringify({messaging_product:"whatsapp",to:phone,type:"template",template:{name:setting.template_name,language:{code:setting.template_language},components:[{type:"body",parameters:[{type:"text",text:client.nome},{type:"text",text:formatBRL(Number(entry.valor))}]}]}}),
        signal:AbortSignal.timeout(18000),
      });
      const body=await resp.json();
      if (!resp.ok) { status="failed";errorMessage=String(body.error?.message??`Meta HTTP ${resp.status}`).slice(0,500); failed++; }
      else {status="sent";msgId=body.messages?.[0]?.id??null;sent++;}
    } catch (e) {status="unknown";errorMessage=e instanceof Error?e.message:"Falha na comunicação";failed++;}
    await sb.from("billing_reminder_attempts").update({status,meta_message_id:msgId,error_message:errorMessage,updated_at:new Date().toISOString()}).eq("id",claim);
    // Reaproveita a tabela de histórico. Erro de log não causa reenvio.
    await sb.from("whatsapp_envios").insert({user_id:conn.user_id,org_id:entry.org_id,cliente_id:client.id,cliente_nome:client.nome,to_phone:phone,template_name:setting.template_name,language_code:setting.template_language,valor_cobrado:entry.valor,meta_message_id:msgId,status:status==="sent"?"enviado":"erro",delivery_status:status==="sent"?"sent":null,error_message:errorMessage});
  }
  return json({ date:today,mode:"live",eligible:prepared.length,reserved,sent,failed,skipped,overflow:Math.max(0,prepared.length-50) });
});
