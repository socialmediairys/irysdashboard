import { useCallback, useEffect, useState } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BellOff, Check, CheckCheck, Loader2, RefreshCw, UserCheck, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/layout/PageHeader";
import { NotificationIcon } from "@/components/layout/NotificationsBell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStaffAccess } from "@/lib/use-staff-roles";
import {
  filterNotifications, formatRelativeTimePt, resolveNotificationTarget, useNotifications,
  resolveNotificationTab, type AppNotification, type NotificationCenterTab,
} from "@/lib/notifications";
import {
  listarClientesDisponiveis, aprovarSolicitacao, rejeitarSolicitacao,
  type Solicitacao,
} from "@/lib/cadastros.functions";
import { cn } from "@/lib/utils";
import { usePendingRegistrations } from "@/lib/pending-registrations";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { classifyDecisionEvent, type DecisionEvent } from "@/lib/notifications";

/** Histórico somente leitura das decisões editoriais (inclui as anteriores à central). Não gera notificações. */
function DecisionHistoryPanel() {
  const navigate = useNavigate();
  const { data, isLoading, error } = useQuery({
    queryKey: ["historico-decisoes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("conteudo_eventos")
        .select("id, conteudo_id, tipo, detalhe, created_at, conteudos(titulo, clientes(nome))")
        .in("tipo", ["avaliacao_ideia", "avaliacao_cliente", "ideia_aprovacao_registrada_painel", "aprovacao_administrativa", "ideia_retirada", "producao_retirada", "ideia_reaberta", "producao_reaberta"])
        .order("created_at", { ascending: false }).limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as (DecisionEvent & { conteudos: { titulo: string | null; clientes: { nome: string | null } | null } | null })[];
    },
    staleTime: 30_000,
  });
  if (isLoading) return <div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">Carregando histórico…</div>;
  if (error) return <div className="rounded-xl border border-border bg-card p-8 text-sm text-destructive">Não foi possível carregar o histórico. Atualize a página.</div>;
  if (!data?.length) return <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">Nenhuma decisão registrada ainda.</div>;
  return <section aria-label="Histórico de decisões" className="space-y-2">
    <p className="text-xs text-muted-foreground">Últimas 50 decisões das clientes e retiradas/reaberturas da equipe, incluindo as anteriores à central. É só consulta: não conta como não lida.</p>
    <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {data.map(e => { const c = classifyDecisionEvent(e); return <li key={e.id}>
        <button type="button" onClick={() => void navigate(resolveNotificationTarget({ entity_type: "conteudo", entity_id: e.conteudo_id, cliente_id: null }) as Parameters<typeof navigate>[0])} className="grid w-full grid-cols-[minmax(0,1fr)_auto] gap-3 p-4 text-left hover:bg-accent">
          <span className="min-w-0"><span className={cn("block text-sm font-medium", c.kind === "ajuste" && "text-destructive")}>{c.label}</span>
            {e.conteudos?.titulo && <span className="block truncate text-sm">{e.conteudos.titulo}</span>}
            <span className="block truncate text-xs text-muted-foreground">{[e.conteudos?.clientes?.nome, e.detalhe].filter(Boolean).join(" · ")}</span></span>
          <span className="shrink-0 text-xs text-muted-foreground">{new Date(e.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
        </button></li>; })}
    </ul></section>;
}

type ClienteDisp = { id: string; nome: string; email: string | null };
type CenterTab = NotificationCenterTab;
const FILTERS: { id: CenterTab; label: string }[] = [
  { id: "todas", label: "Todas" }, { id: "nao_lidas", label: "Não lidas" },
  { id: "aprovacoes", label: "Aprovações" }, { id: "ajustes", label: "Ajustes" },
  { id: "comentarios", label: "Comentários" },
  { id: "cadastros", label: "Cadastros pendentes" },
  { id: "historico", label: "Histórico de decisões" },
];

/** Reutiliza as server functions existentes. A aprovação é restrita a admin no backend. */
function CadastrosPendentesPanel() {
  const [pendentes, setPendentes] = useState<Solicitacao[]>([]);
  const [clientes, setClientes] = useState<ClienteDisp[]>([]);
  const [selecoes, setSelecoes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<string | null>(null);
  const pending = usePendingRegistrations(true);
  const refreshPending = pending.refetch;
  const listCli = useServerFn(listarClientesDisponiveis);
  const aprovar = useServerFn(aprovarSolicitacao);
  const rejeitar = useServerFn(rejeitarSolicitacao);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const [p, c] = await Promise.all([refreshPending(), listCli()]);
      if (p.error) throw p.error;
      setPendentes(p.data ?? []);
      setClientes(c);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Não foi possível carregar cadastros pendentes.");
    } finally { setLoading(false); }
  }, [refreshPending, listCli]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => { if (pending.data) setPendentes(pending.data); }, [pending.data]);

  const handleAprovar = async (sol: Solicitacao) => {
    const clienteId = selecoes[sol.id];
    if (!clienteId) { toast.error("Selecione o cliente para vincular."); return; }
    setActing(sol.id);
    try {
      await aprovar({ data: { solicitacaoId: sol.id, clienteId } });
      toast.success(`Cadastro de ${sol.nome} aprovado.`);
      await refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao aprovar o cadastro."); }
    finally { setActing(null); }
  };
  const handleRejeitar = async (sol: Solicitacao) => {
    if (!confirm(`Rejeitar o cadastro de ${sol.nome}?`)) return;
    setActing(sol.id);
    try {
      await rejeitar({ data: { solicitacaoId: sol.id } });
      toast.success("Cadastro rejeitado.");
      await refresh();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao rejeitar o cadastro."); }
    finally { setActing(null); }
  };

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5" aria-label="Cadastros pendentes">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-semibold"><UserCheck size={17} /> Cadastros pendentes {pendentes.length > 0 ? `(${pendentes.length})` : ""}</h2>
          <p className="mt-1 text-xs text-muted-foreground">Solicitações de acesso são revisadas aqui, junto das notificações operacionais.</p>
        </div>
        <Button type="button" size="sm" variant="outline" onClick={() => void refresh()} disabled={loading || acting !== null}>
          <RefreshCw size={14} /> Atualizar
        </Button>
      </div>
      {loading ? <p className="flex items-center gap-2 py-5 text-sm text-muted-foreground"><Loader2 size={15} className="animate-spin" /> Carregando cadastros…</p>
      : pendentes.length === 0 ? <p className="rounded-lg bg-secondary/40 p-5 text-center text-sm text-muted-foreground">Nenhum cadastro aguardando aprovação.</p>
      : <div className="divide-y divide-border">
        {pendentes.map(sol => (
          <div key={sol.id} className="grid gap-3 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,1fr)_auto] lg:items-center">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{sol.nome}</p>
              <p className="truncate text-xs text-muted-foreground">{sol.email}</p>
              <p className="text-xs text-muted-foreground">{new Date(sol.created_at).toLocaleDateString("pt-BR")}</p>
            </div>
            <Select value={selecoes[sol.id] || ""} onValueChange={value => setSelecoes(prev => ({ ...prev, [sol.id]: value }))}>
              <SelectTrigger aria-label={`Vincular ${sol.nome} ao cliente`}><SelectValue placeholder="Vincular a um cliente" /></SelectTrigger>
              <SelectContent>{clientes.map(c => <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>)}</SelectContent>
            </Select>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" disabled={acting !== null || !selecoes[sol.id]} onClick={() => void handleAprovar(sol)}><Check size={14}/> Aprovar</Button>
              <Button size="sm" variant="outline" disabled={acting !== null} onClick={() => void handleRejeitar(sol)}><X size={14}/> Rejeitar</Button>
            </div>
          </div>
        ))}
      </div>}
    </section>
  );
}

export function NotificationsCenter() {
  const navigate = useNavigate();
  const { admin } = useStaffAccess();
  const location = useRouterState({ select: state => state.location });
  const filter = resolveNotificationTab((location.search as Record<string, unknown>)["tipo"], admin, location.pathname === "/admin/cadastros");
  const pending = usePendingRegistrations(admin);
  const { items, unreadCount, isLoading, markAsRead, markAllAsRead, refetch } = useNotifications();
  const cadastroCount = admin ? pending.data?.length : undefined;
  const visible = filter === "cadastros" || filter === "historico" ? [] : filterNotifications(items, filter);
  const openNotification = (n: AppNotification) => {
    if (!n.read_at) markAsRead.mutate(n.id);
    void navigate(resolveNotificationTarget(n) as Parameters<typeof navigate>[0]);
  };
  const notificationFilters = admin ? FILTERS : FILTERS.filter(f => f.id !== "cadastros");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notificações e pendências"
        description="Aprovações dos clientes, pedidos de alteração, comentários e solicitações de acesso que precisam da sua atenção."
        actions={<div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => { void refetch(); if (admin) void pending.refetch(); }}><RefreshCw size={14} /> Atualizar</Button>
          {unreadCount > 0 && <Button size="sm" variant="outline" onClick={() => markAllAsRead.mutate()} disabled={markAllAsRead.isPending}>
            <CheckCheck size={15} /> Marcar todas lidas ({unreadCount})
          </Button>}
        </div>}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Não lidas</p><p className="mt-1 text-2xl font-semibold">{unreadCount}</p></div>
        <div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Alertas recentes</p><p className="mt-1 text-2xl font-semibold">{items.length}</p></div>
        {admin && <div className="col-span-2 rounded-xl border border-border bg-card p-4 sm:col-span-1"><p className="text-xs text-muted-foreground">Cadastros pendentes</p><p className="mt-1 text-2xl font-semibold">{cadastroCount ?? "—"}</p></div>}
      </div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar notificações e pendências">
        {notificationFilters.map(f => <Button variant="ghost" type="button" key={f.id} role="tab" aria-selected={filter === f.id}
          onClick={() => void navigate({ to: "/admin/notificacoes", search: { tipo: f.id } })}
          className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",filter === f.id ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:bg-accent")}>
          {f.label}{f.id === "nao_lidas" && unreadCount > 0 ? ` (${unreadCount})` : ""}{f.id === "cadastros" && cadastroCount ? ` (${cadastroCount})` : ""}
        </Button>)}
      </div>
      {filter === "historico" && <DecisionHistoryPanel/>}
      {filter !== "cadastros" && filter !== "historico" && (isLoading ? <div className="rounded-xl border border-border bg-card p-8 text-sm text-muted-foreground">Carregando notificações…</div>
      : visible.length === 0 ? <div className="rounded-xl border border-border bg-card px-6 py-10 text-center">
        <BellOff size={22} className="mx-auto text-muted-foreground" />
        <p className="mt-3 text-sm font-medium">Nenhuma notificação nesta categoria</p>
        <p className="mt-1 text-xs text-muted-foreground">Novas decisões dos clientes aparecerão aqui quando forem registradas no sistema.</p>
      </div> : <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {visible.map(n => <li key={n.id} className={cn("flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between", !n.read_at && "bg-primary/[0.04]")}>
          <button type="button" onClick={() => openNotification(n)} className="flex min-w-0 flex-1 items-start gap-3 text-left">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary"><NotificationIcon categoria={n.categoria} /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2"><span className={cn("text-sm", !n.read_at && "font-semibold")}>{n.titulo}</span>
                {!n.read_at && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Não lida"/>}
                <span className="text-xs text-muted-foreground">{formatRelativeTimePt(n.created_at)}</span></span>
              {n.resumo && <span className="mt-1 block text-xs text-muted-foreground">{n.resumo}</span>}
            </span>
          </button>
          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
            {!n.read_at && <Button size="sm" variant="ghost" disabled={markAsRead.isPending} onClick={() => markAsRead.mutate(n.id)}><Check size={14}/> Marcar lida</Button>}
            <Button size="sm" variant="outline" onClick={() => openNotification(n)}>Abrir</Button>
          </div>
        </li>)}
      </ul>)}
      {admin && (filter === "todas" || filter === "cadastros") && (
        <div>
          <CadastrosPendentesPanel/>
        </div>
      )}
      <p className="text-xs text-muted-foreground">A central reúne os eventos já integrados: aprovações, ajustes, comentários de clientes e solicitações de cadastro. Outros alertas operacionais exigem integração específica para não apresentar notificações incorretas.</p>
    </div>
  );
}
