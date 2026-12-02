import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowUpRight, CalendarDays, CheckCircle2, Clock3, Eye, Images, ListChecks, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { signedUrl, useClientesLite, useConteudos, type Conteudo } from "@/lib/content";
import { useOverviewData } from "./useOverviewData";
import { useStaffAccess } from "@/lib/use-staff-roles";

const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const monthTitle = (s: string) => {
  const [year, month] = s.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
};
const inMonth = (item: Conteudo, month: string) =>
  (item.pipeline_mes?.slice(0, 7) ?? item.data_prevista?.slice(0, 7)) === month;

/** Componente reutilizável na operação e na página de Resultados.
 * Fonte: conteúdos reais e mídias do próprio Irys. Não representa posts recuperados pelo Reportei. */
export function OperationInsights({ compact = false }: { compact?: boolean }) {
  const { can } = useStaffAccess();
  const contentAllowed = can("/admin/conteudo");
  const { data: overview } = useOverviewData();
  const { data: contents = [], isLoading, isError, refetch } = useConteudos();
  const { data: clients = [] } = useClientesLite();
  const [month, setMonth] = useState(() => ym(new Date()));
  const [client, setClient] = useState("");
  const [mode, setMode] = useState<"feed" | "list">("feed");
  const clientName = useMemo(() => new Map(clients.map(c => [c.id, c.nome])), [clients]);
  const filtered = useMemo(() => contents.filter(c => inMonth(c, month) && (!client || c.cliente_id === client)), [contents, client, month]);
  const active = filtered.filter(c => c.status !== "ideia");
  const done = active.filter(c => c.status === "publicado").length;
  const scheduled = active.filter(c => c.status === "agendado").length;
  const approved = active.filter(c => c.status === "aprovado").length;
  const waiting = active.filter(c => c.status === "com_cliente" || c.status_ideia === "aguardando").length;
  const revisions = active.filter(c => c.status === "alteracao_solicitada" || c.status_ideia === "alteracao_solicitada").length;
  const rate = active.length ? Math.round((done / active.length) * 100) : 0;
  const card = "rounded-xl border border-border bg-card p-4";
  const alerts = (overview?.priorities ?? []).filter(p => ["conteudo_atrasado", "conteudo_incompleto", "aprovacao_pendente", "alteracao_solicitada", "conteudo_revisao"].includes(p.kind) && (!client || p.clienteId === client)).slice(0, 5);
  const availableMonths = useMemo(() => [...new Set([ym(new Date()), ...contents.map(c => (c.pipeline_mes ?? c.data_prevista ?? "").slice(0,7)).filter(s => /^\d{4}-\d{2}$/.test(s))])].sort().reverse(), [contents]);
  if (!contentAllowed) return null;
  return <section className="space-y-4" aria-label="Inteligência operacional">
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 className="text-lg font-semibold tracking-tight">Operação em números</h2><p className="mt-1 text-xs text-muted-foreground">Status reais da produção, sem estimativas de alcance ou desempenho social.</p></div>
      <Link to="/admin/conteudo" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-primary hover:underline">Abrir produção <ArrowUpRight size={14}/></Link>
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <label className="sr-only" htmlFor="irys-insights-month">Mês</label>
      <select id="irys-insights-month" value={month} onChange={e => setMonth(e.target.value)} className="min-h-10 rounded-lg border border-border bg-card px-3 text-sm capitalize">{availableMonths.map(m => <option key={m} value={m}>{monthTitle(m)}</option>)}</select>
      <label className="sr-only" htmlFor="irys-insights-client">Cliente</label>
      <select id="irys-insights-client" value={client} onChange={e => setClient(e.target.value)} className="min-h-10 max-w-full rounded-lg border border-border bg-card px-3 text-sm"><option value="">Todos os clientes</option>{clients.map(c => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>
      <button type="button" onClick={() => void refetch()} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs text-muted-foreground hover:text-foreground"><RefreshCw size={13}/> Atualizar</button>
    </div>
    {isError ? <div role="alert" className={card}>Não foi possível carregar a produção. <button className="font-medium text-primary underline" onClick={() => void refetch()}>Tentar novamente</button></div> : isLoading ? <div className={card}>Carregando produção…</div> : <>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { label:"Planejados",value:active.length,icon:ListChecks },
          { label:"Aguardando cliente",value:waiting,icon:Clock3 },
          { label:"Alterações",value:revisions,icon:AlertCircle },
          { label:"Aprovados",value:approved,icon:CheckCircle2 },
          { label:"Agendados",value:scheduled,icon:CalendarDays },
          { label:"Publicados",value:done,icon:Eye },
        ].map(x => <div key={x.label} className={card}><div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{x.label}</span><x.icon size={15}/></div><p className="mt-2 text-2xl font-semibold tabular-nums">{x.value}</p></div>)}
      </div>
      <div className={card}>
        <div className="flex items-center justify-between gap-2"><span className="text-sm font-medium">Publicações concluídas</span><span className="text-sm font-semibold tabular-nums">{done}/{active.length} · {rate}%</span></div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label="Publicações concluídas" aria-valuenow={rate} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary transition-all" style={{width:`${rate}%`}}/></div>
        <p className="mt-2 text-xs text-muted-foreground">Percentual de itens com status Publicado, considerando conteúdos do mês selecionado. Não é uma métrica de desempenho da equipe.</p>
      </div>
      {!compact && <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.75fr)]">
        <FeedPreview items={active} names={clientName} mode={mode} setMode={setMode}/>
        <div className="min-w-0 space-y-3"><div><h3 className="text-sm font-semibold">Avisos da produção</h3><p className="text-xs text-muted-foreground">Pendências já registradas no Irys.</p></div><div className="overflow-hidden rounded-xl border border-border bg-card">{alerts.length ? alerts.map(a=><Link key={a.id} to={a.action.to} params={a.action.params as never} search={a.action.search as never} className="flex items-start gap-3 border-b border-border p-3 last:border-b-0 hover:bg-accent/50"><AlertCircle size={16} className="mt-0.5 shrink-0 text-primary"/><div className="min-w-0 flex-1"><p className="line-clamp-2 text-xs font-medium">{a.title}</p><p className="mt-1 text-[11px] text-muted-foreground">{a.clienteNome ?? "Sem cliente"}</p></div><ArrowUpRight size={13} className="shrink-0 text-muted-foreground"/></Link>) : <div className="p-5 text-xs text-muted-foreground">Nenhum aviso de produção nesta seleção.</div>}</div></div>
      </div>}
    </>}
  </section>;
}

function FeedPreview({items,names,mode,setMode}:{items:Conteudo[];names:Map<string,string>;mode:"feed"|"list";setMode:(v:"feed"|"list")=>void}){
  const sorted = useMemo(()=>[...items].filter(c=>c.data_prevista).sort((a,b)=>(a.data_prevista??"").localeCompare(b.data_prevista??"")),[items]);
  const shown = sorted.slice(0,24);
  const paths = useMemo(()=>shown.map(c=>({id:c.id,path:[...(c.midias??[])].filter(m=>m.tipo==="imagem").sort((a,b)=>a.ordem-b.ordem)[0]?.storage_path??null})),[shown]);
  const urls = useQuery({queryKey:["irys-feed-preview",paths.map(x=>`${x.id}:${x.path}`).join("|")],queryFn:async()=>{
    const pairs=await Promise.all(paths.map(async x=>[x.id,x.path?(await signedUrl("midias-conteudo",x.path))??null:null] as const));
    return new Map<string,string|null>(pairs);
  },enabled:paths.length>0,staleTime:45*60*1000});
  return <div className="min-w-0 space-y-3">
    <div className="flex flex-wrap items-center justify-between gap-2"><div><h3 className="text-sm font-semibold">Prévia visual da produção</h3><p className="text-xs text-muted-foreground">Artes anexadas ao Irys. Não representa o feed publicado.</p></div><div className="flex gap-1 rounded-lg bg-secondary p-1"><button type="button" aria-pressed={mode==="feed"} onClick={()=>setMode("feed")} className={`rounded-md px-3 py-1.5 text-xs ${mode==="feed"?"bg-card shadow-sm":"text-muted-foreground"}`}>Grade</button><button type="button" aria-pressed={mode==="list"} onClick={()=>setMode("list")} className={`rounded-md px-3 py-1.5 text-xs ${mode==="list"?"bg-card shadow-sm":"text-muted-foreground"}`}>Lista</button></div></div>
    {!shown.length?<div className="rounded-xl border border-border bg-card p-6 text-xs text-muted-foreground">Nenhuma publicação com data prevista neste mês.</div>:mode==="feed"?<div className="grid grid-cols-3 gap-1 overflow-hidden rounded-xl border border-border bg-card p-1 sm:gap-2 sm:p-2">{shown.map(c=><Link key={c.id} to="/admin/conteudo" className="group relative aspect-[4/5] overflow-hidden rounded-md bg-secondary" title={`${names.get(c.cliente_id)??"Cliente"} · ${c.titulo??"Sem título"} · ${c.status}`}>
      {urls.data?.get(c.id)?<img src={urls.data.get(c.id)!} alt={c.titulo||"Arte do conteúdo"} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105"/>:<div className="flex h-full flex-col items-center justify-center gap-1 p-2 text-center text-muted-foreground"><Images size={18}/><span className="line-clamp-3 text-[10px]">{c.titulo||"Sem imagem"}</span></div>}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent px-1.5 pb-1.5 pt-7 text-white"><span className="block truncate text-[9px] font-medium">{names.get(c.cliente_id)??"Cliente"}</span><span className="block truncate text-[9px] opacity-90">{c.status.replaceAll("_"," ")}</span></div>
    </Link>)}</div>:<div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">{shown.map(c=><div key={c.id} className="flex gap-3 p-3"><div className="h-12 w-12 shrink-0 overflow-hidden rounded-md bg-secondary">{urls.data?.get(c.id)?<img className="h-full w-full object-cover" alt="" src={urls.data.get(c.id)!}/>:<Images className="m-3 h-5 w-5 text-muted-foreground"/>}</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-medium">{c.titulo||"Sem título"}</p><p className="text-[11px] text-muted-foreground">{names.get(c.cliente_id)??"Cliente"} · {c.data_prevista} · {c.status.replaceAll("_"," ")}</p></div></div>)}</div>}
    {sorted.length>shown.length&&<p className="text-xs text-muted-foreground">Exibindo os primeiros {shown.length} de {sorted.length} conteúdos.</p>}
  </div>;
}
