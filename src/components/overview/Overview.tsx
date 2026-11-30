import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, ClipboardCheck, BriefcaseBusiness, Users, Wallet, Layers3, Activity, ChevronRight } from "lucide-react";
import { AgencyHealth } from "./AgencyHealth";
import { ClientsAttention } from "./ClientsAttention";
import { ContentProduction } from "./ContentProduction";
import { OverviewSection } from "./OverviewSection";
import { OverviewStats } from "./OverviewStats";
import { PriorityList } from "./PriorityList";
import { RecentActivity } from "./RecentActivity";
import { WeekView } from "./WeekView";
import { useOverviewData } from "./useOverviewData";
import { useWeekWithCalendar } from "./useWeekWithCalendar";
import { useStaffAccess } from "@/lib/use-staff-roles";

const linkCls = "inline-flex min-h-10 items-center gap-1 text-[13px] font-medium text-muted-foreground hover:text-foreground";
type View = "inicio" | "agencia";

/**
 * Duas experiências complementares usando os dados já existentes.
 * - Início: rotina, prioridades e atalhos.
 * - Visão da agência: indicadores e acompanhamento gerencial.
 * Não cria novos status nem altera banco, permissões ou fluxos de produção.
 */
export function Overview() {
  const [view, setView] = useState<View>("inicio");
  const { data, isLoading, error } = useOverviewData();
  const week = useWeekWithCalendar(data?.week);
  const { can, canTab } = useStaffAccess();
  const show = {
    clientes: can("/admin/clientes"),
    conteudo: can("/admin/conteudo"),
    financeiro: can("/admin/financeiro"),
    comercial: can("/admin/crm"),
  };
  const priorities = (data?.priorities ?? []).filter((p) => can(p.action.to) && (!p.action.search?.tab || canTab(p.action.search.tab)));
  const activity = (data?.activity ?? []).filter((a) => !a.to || can(a.to));

  const shortcuts = [
    { label: "Trabalho", detail: "Tarefas e Sprints", to: "/admin/sprints", icon: ClipboardCheck, allowed: can("/admin/sprints") },
    { label: "Produção", detail: "Conteúdos e aprovações", to: "/admin/conteudo", icon: Layers3, allowed: show.conteudo },
    { label: "Clientes", detail: "Acompanhamento e contratos", to: "/admin/clientes", icon: Users, allowed: show.clientes },
    { label: "Comercial", detail: "Leads e propostas", to: "/admin/crm", icon: BriefcaseBusiness, allowed: show.comercial },
    { label: "Financeiro", detail: "Recebimentos e despesas", to: "/admin/financeiro", icon: Wallet, allowed: show.financeiro },
  ].filter((s) => s.allowed);

  return (
    <div className="space-y-6 sm:space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">Seu espaço de trabalho</p>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[30px]">Olá{data?.firstName ? `, ${data.firstName}` : ""}</h1>
          <p className="text-sm text-muted-foreground">Organize o dia e acompanhe sua operação em um só lugar.</p>
        </div>
        <Link to="/admin/agenda" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground hover:bg-accent">
          <CalendarDays className="h-4 w-4" aria-hidden /> Agenda
        </Link>
      </header>

      <div className="flex w-full flex-wrap gap-1 rounded-xl border border-border bg-secondary/40 p-1 sm:w-fit" role="tablist" aria-label="Alternar visualização inicial">
        <button type="button" role="tab" aria-selected={view === "inicio"} onClick={() => setView("inicio")}
          className={`min-h-11 flex-1 rounded-lg px-5 py-2 text-sm font-medium transition-colors sm:flex-none ${view === "inicio" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Início</button>
        <button type="button" role="tab" aria-selected={view === "agencia"} onClick={() => setView("agencia")}
          className={`min-h-11 flex-1 rounded-lg px-5 py-2 text-sm font-medium transition-colors sm:flex-none ${view === "agencia" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>Visão da agência</button>
      </div>

      {isLoading && <div role="status" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">Carregando informações…</div>}
      {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive">Não foi possível carregar os dados. Atualize a página para tentar novamente.</div>}

      {data && view === "inicio" && (
        <div role="tabpanel" className="space-y-7">
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]">
            <section className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h2 className="text-lg font-semibold text-foreground">O que precisa da sua atenção</h2><p className="mt-0.5 text-[13px] text-muted-foreground">Pendências reais, em ordem de urgência.</p></div>
                <Link to="/admin/sprints" className={linkCls}>Abrir trabalho <ArrowRight className="h-4 w-4" aria-hidden /></Link>
              </div>
              <div className="overflow-hidden rounded-xl border border-border bg-card"><PriorityList items={priorities} limit={7} /></div>
              {priorities.length > 7 && <p className="text-xs text-muted-foreground">Exibindo as 7 primeiras prioridades. Consulte os módulos para visualizar todas as pendências.</p>}
            </section>
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-foreground">Acesso rápido</h2>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
                {shortcuts.map(({ to, label, detail, icon: Icon }) => (
                  <Link key={to} to={to as never} className="flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card p-3.5 transition-colors hover:bg-accent/60">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary"><Icon className="h-4 w-4" aria-hidden /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-foreground">{label}</span><span className="block text-xs text-muted-foreground">{detail}</span></span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
                  </Link>
                ))}
              </div>
            </div>
          </div>
          <OverviewSection title="Próximos dias" description="Compromissos e prazos dos próximos sete dias." action={<Link to="/admin/agenda" className={linkCls}>Abrir agenda <ArrowRight className="h-4 w-4" aria-hidden /></Link>}>
            <WeekView week={week ?? data.week} />
          </OverviewSection>
          <div className="rounded-xl border border-border bg-secondary/30 p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3"><Activity className="h-5 w-5 text-muted-foreground" aria-hidden /><div><p className="text-sm font-semibold text-foreground">Quer analisar a situação da agência?</p><p className="text-xs text-muted-foreground">Veja indicadores financeiros, comerciais, operacionais e dos clientes.</p></div></div>
              <button type="button" onClick={() => setView("agencia")} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium hover:bg-accent">Visão da agência <ArrowRight className="h-4 w-4" aria-hidden /></button>
            </div>
          </div>
        </div>
      )}

      {data && view === "agencia" && (
        <div role="tabpanel" className="space-y-7">
          <div><h2 className="text-lg font-semibold text-foreground">Saúde da agência</h2><p className="mt-1 text-[13px] text-muted-foreground">Indicadores dos registros do Irys. Valores financeiros registrados não equivalem a saldo bancário conciliado.</p></div>
          <AgencyHealth data={data.health} show={show} />
          <OverviewStats stats={data.stats} show={show} />
          {(show.clientes || show.conteudo) && (
            <div className={show.clientes && show.conteudo ? "grid gap-5 lg:grid-cols-2" : "grid gap-5"}>
              {show.clientes && <OverviewSection title="Clientes que precisam de atenção" action={<Link to="/admin/clientes" className={linkCls}>Ver clientes <ArrowRight className="h-4 w-4" aria-hidden /></Link>}><ClientsAttention clients={data.attention} /></OverviewSection>}
              {show.conteudo && <OverviewSection title="Produção de conteúdos" action={<Link to="/admin/conteudo" className={linkCls}>Abrir produção <ArrowRight className="h-4 w-4" aria-hidden /></Link>}><ContentProduction counts={data.production} /></OverviewSection>}
            </div>
          )}
          {activity.length > 0 && <OverviewSection title="Atividade recente" description="Últimas movimentações registradas."><RecentActivity items={activity} /></OverviewSection>}
        </div>
      )}
    </div>
  );
}
