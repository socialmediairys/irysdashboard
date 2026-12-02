import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { MessageCircle, ArrowUpRight, CalendarClock, ChevronRight, Clock, FolderOpen, Plus, Search, UserCheck, SlidersHorizontal, RotateCcw } from "lucide-react";
import { useCrud } from "@/components/crud/CrudProvider";
import { supabase } from "@/integrations/supabase/client";
import { GROUP_LABEL, type ClientGroup } from "@/lib/client-workspace";
import { cn } from "@/lib/utils";
import { ClientStatusPill } from "./ClientStatusPill";
import { useClientsData, type ClientSummary } from "./useClientsData";

type GroupFilter = "todos" | ClientGroup;
type AttentionFilter = "todos" | "com_pendencias" | "sem_pendencias";
const GROUPS: { value: GroupFilter; label: string }[] = [
  { value: "todos", label: "Todos" }, { value: "ativo", label: "Ativos" },
  { value: "onboarding", label: "Onboarding" }, { value: "pausado", label: "Pausados" },
];
const fmtDate = (date: Date) => Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
const isPast = (date: Date) => date.getTime() < new Date().setHours(0, 0, 0, 0);
function ClientInitials({ row }: { row: ClientSummary }) {
  return <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-xs font-semibold text-muted-foreground" aria-hidden="true">{(row.cliente.init || row.cliente.nome.slice(0, 1)).slice(0, 2).toUpperCase()}</span>;
}
function Attention({ row }: { row: ClientSummary }) {
  if (!row.signals.length) return <span className="text-xs text-muted-foreground">Sem alertas</span>;
  return <div className="flex min-w-0 items-center gap-1.5"><span className="max-w-[180px] truncate rounded-md bg-primary-soft px-2 py-1 text-[11px] font-medium text-primary" title={row.signals.join(" · ")}>{row.signals[0]}</span>{row.signals.length > 1 && <span className="text-xs text-muted-foreground" title={row.signals.slice(1).join(" · ")}>+{row.signals.length - 1}</span>}</div>;
}
function NextAction({ row }: { row: ClientSummary }) {
  if (!row.nextAction) return <span className="text-xs text-muted-foreground">Sem ação com prazo</span>;
  const Icon = row.nextAction.kind === "reuniao" ? CalendarClock : Clock;
  return <div className="flex min-w-0 items-center gap-2 text-xs"><Icon size={14} className="shrink-0 text-muted-foreground"/><span className="min-w-0 truncate" title={row.nextAction.label}>{row.nextAction.label}</span><span className={cn("shrink-0", isPast(row.nextAction.date) ? "text-destructive" : "text-muted-foreground")}>{fmtDate(row.nextAction.date)}</span></div>;
}
export function ClientsList() {
  const { data = [], isLoading, isFetching, error, refetch } = useClientsData();
  const { openCreate } = useCrud();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [group, setGroup] = useState<GroupFilter>("todos");
  const [attention, setAttention] = useState<AttentionFilter>("todos");
  const [search, setSearch] = useState("");
  const [service, setService] = useState("todos");
  const [order, setOrder] = useState<"name" | "priority" | "activity">("priority");
  useEffect(() => {
    const ch = supabase.channel("clients-list").on("postgres_changes", { event: "*", schema: "public", table: "clientes" }, () => void qc.invalidateQueries({ queryKey: ["clients-summary"] })).subscribe();
    return () => { void supabase.removeChannel(ch); };
  }, [qc]);
  const counts = useMemo(() => GROUPS.map((g) => ({ ...g, count: g.value === "todos" ? data.length : data.filter((r) => r.group === g.value).length })), [data]);
  const services = useMemo(() => [...new Set(data.map((r) => r.servico).filter((s) => s && s !== "—"))].sort((a,b)=>a.localeCompare(b,"pt-BR")), [data]);
  const issues = useMemo(() => data.filter((r) => r.signals.length > 0).length, [data]);
  const rows = useMemo(() => {
    const term = search.toLocaleLowerCase("pt-BR").trim();
    return data.filter((r) => (group === "todos" || r.group === group)
      && (attention === "todos" || (r.signals.length > 0) === (attention === "com_pendencias"))
      && (service === "todos" || r.servico === service)
      && (!term || `${r.cliente.nome} ${r.servico} ${r.signals.join(" ")}`.toLocaleLowerCase("pt-BR").includes(term)))
      .sort((a,b)=>order === "name" ? a.cliente.nome.localeCompare(b.cliente.nome,"pt-BR")
        : order === "activity" ? b.lastActivity.getTime()-a.lastActivity.getTime()
        : Number(b.signals.length > 0)-Number(a.signals.length > 0) || b.signals.length-a.signals.length || a.cliente.nome.localeCompare(b.cliente.nome,"pt-BR"));
  }, [data, group, attention, service, search, order]);
  const go = (id: string) => void navigate({ to: "/admin/clientes/$clienteId", params: { clienteId: id }, search: { tab: "visao-geral" } });
  const reset = () => { setGroup("todos"); setAttention("todos"); setService("todos"); setSearch(""); setOrder("priority"); };
  return <div className="min-w-0 space-y-5">
    <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div><p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Gestão da agência</p><h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Clientes</h1><p className="mt-1 text-sm text-muted-foreground">Acompanhe contas, próximos passos e pendências em um só lugar.</p></div>
      <button type="button" onClick={()=>openCreate("cliente")} className="inline-flex min-h-10 items-center justify-center gap-2 self-start rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90"><Plus size={16}/> Novo cliente</button>
    </header>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[{label:"Total",value:data.length},{label:"Ativos",value:data.filter(r=>r.group==="ativo").length},{label:"Onboarding",value:data.filter(r=>r.group==="onboarding").length},{label:"Precisam de atenção",value:issues}].map(x=><div key={x.label} className="rounded-xl border border-border bg-card p-3 sm:p-4"><p className="text-xs text-muted-foreground">{x.label}</p><strong className="mt-1 block text-xl font-semibold tabular-nums">{x.value}</strong></div>)}
    </div>
    <section className="rounded-xl border border-border bg-card p-3 sm:p-4" aria-label="Filtros de clientes">
      <div className="flex flex-wrap items-center gap-1.5">{counts.map(f=><button type="button" key={f.value} aria-pressed={group===f.value} onClick={()=>setGroup(f.value)} className={cn("rounded-md px-3 py-2 text-xs font-medium transition-colors",group===f.value?"bg-secondary text-foreground":"text-muted-foreground hover:bg-secondary/60")}>{f.label} <span className="tabular-nums opacity-70">{f.count}</span></button>)}</div>
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-[minmax(180px,1fr)_180px_180px_170px_auto]">
        <label className="relative"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"/><input aria-label="Buscar clientes" placeholder="Nome, serviço ou pendência" value={search} onChange={e=>setSearch(e.target.value)} className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"/></label>
        <select aria-label="Filtrar por pendências" value={attention} onChange={e=>setAttention(e.target.value as AttentionFilter)} className="h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="todos">Todas as situações</option><option value="com_pendencias">Com pendências</option><option value="sem_pendencias">Sem pendências</option></select>
        <select aria-label="Filtrar por serviço" value={service} onChange={e=>setService(e.target.value)} className="h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="todos">Todos os serviços</option>{services.map(s=><option key={s}>{s}</option>)}</select>
        <select aria-label="Ordenar clientes" value={order} onChange={e=>setOrder(e.target.value as typeof order)} className="h-10 min-w-0 rounded-lg border border-border bg-background px-3 text-sm"><option value="priority">Mais pendências</option><option value="name">Nome A–Z</option><option value="activity">Atividade recente</option></select>
        <button type="button" onClick={reset} title="Limpar filtros" className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-border px-3 text-xs text-muted-foreground hover:bg-secondary"><SlidersHorizontal size={14}/> Limpar</button>
      </div>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-muted-foreground">{rows.length} de {data.length} clientes {isFetching && !isLoading ? "· atualizando…" : ""}</p><button type="button" onClick={()=>void refetch()} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><RotateCcw size={13}/> Atualizar</button></div>
    {isLoading ? <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Carregando clientes…</div>
      : error ? <div className="rounded-xl border border-border bg-card p-10 text-center text-sm">Não foi possível carregar. <button onClick={()=>void refetch()} className="text-primary underline">Tentar novamente</button></div>
      : rows.length===0 ? <div className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">Nenhum cliente encontrado neste filtro.</div>
      : <>
        <div className="hidden overflow-hidden rounded-xl border border-border bg-card md:block"><table className="w-full table-fixed text-left text-sm"><thead className="border-b border-border bg-secondary/30 text-[11px] text-muted-foreground"><tr><th className="w-[23%] px-4 py-3 font-medium">Cliente</th><th className="w-[12%] px-2 py-3 font-medium">Situação</th><th className="w-[15%] px-2 py-3 font-medium">Serviço</th><th className="w-[25%] px-2 py-3 font-medium">Próxima ação</th><th className="w-[9%] px-2 py-3 font-medium">Atividade</th><th className="w-[16%] px-2 py-3 font-medium">Atenção</th></tr></thead>
          <tbody className="divide-y divide-border">{rows.map(r=><tr key={r.cliente.id} className="cursor-pointer transition-colors hover:bg-accent/50" onClick={()=>go(r.cliente.id)}><td className="px-4 py-3"><Link to="/admin/clientes/$clienteId" params={{clienteId:r.cliente.id}} search={{tab:"visao-geral"}} onClick={e=>e.stopPropagation()} className="flex min-w-0 items-center gap-2"><ClientInitials row={r}/><span className="min-w-0 truncate font-medium" title={r.cliente.nome}>{r.cliente.nome}</span><ChevronRight size={14} className="shrink-0 text-muted-foreground"/></Link></td><td className="px-2 py-3"><ClientStatusPill group={r.group}/></td><td className="truncate px-2 py-3 text-xs text-muted-foreground" title={r.servico}>{r.servico}</td><td className="px-2 py-3"><NextAction row={r}/></td><td className="px-2 py-3 text-xs text-muted-foreground">{fmtDate(r.lastActivity)}</td><td className="px-2 py-3"><Attention row={r}/></td></tr>)}</tbody></table></div>
        <div className="grid gap-2 md:hidden">{rows.map(r=><button type="button" key={r.cliente.id} onClick={()=>go(r.cliente.id)} className="w-full rounded-xl border border-border bg-card p-4 text-left hover:bg-accent/50"><div className="flex items-center gap-3"><ClientInitials row={r}/><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{r.cliente.nome}</p><p className="truncate text-xs text-muted-foreground">{r.servico}</p></div><ClientStatusPill group={r.group}/></div><div className="mt-3 space-y-2 border-t border-border pt-3"><div className="flex items-center gap-2"><span className="w-24 shrink-0 text-[11px] text-muted-foreground">Próxima ação</span><span className="min-w-0 flex-1"><NextAction row={r}/></span></div><div className="flex items-center gap-2"><span className="w-24 shrink-0 text-[11px] text-muted-foreground">Atenção</span><Attention row={r}/></div></div></button>)}</div>
      </>}
    <footer className="flex flex-wrap items-center gap-3 border-t border-border pt-4 text-xs"><Link to="/admin/cadastros" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"><UserCheck size={14}/> Cadastros pendentes</Link><Link to="/admin/portal-conteudos" className="inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"><FolderOpen size={14}/> Portais dos clientes <ArrowUpRight size={13}/></Link><Link to="/admin/cobrancas" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:bg-accent"><MessageCircle size={14}/> Central de cobranças</Link></footer>
  </div>;
}
