import { Link } from "@tanstack/react-router";
import { AlertCircle, ArrowRight, CalendarDays, CheckCircle2, ClipboardList, Clock3 } from "lucide-react";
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

const linkCls = "inline-flex min-h-10 items-center gap-1 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground";

/**
 * Central de comando da agência.
 * Apenas reorganiza informações que já existiam: sem novas consultas, sem
 * alterar regras financeiras, permissões, fluxos ou dados do Supabase.
 */
export function Overview() {
  const { data, isLoading, error } = useOverviewData();
  const week = useWeekWithCalendar(data?.week);
  const { can, canTab } = useStaffAccess();
  const show = {
    clientes: can("/admin/clientes"),
    conteudo: can("/admin/conteudo"),
    financeiro: can("/admin/financeiro"),
    comercial: can("/admin/crm"),
  };
  const priorities = (data?.priorities ?? []).filter(
    (p) => can(p.action.to) && (!p.action.search?.tab || canTab(p.action.search.tab)),
  );
  const activity = (data?.activity ?? []).filter((a) => !a.to || can(a.to));
  const urgentCount = priorities.filter((p) => ["tarefa_atrasada", "conteudo_atrasado", "alteracao_solicitada", "etapa_travada"].includes(p.kind)).length;
  const waitingClient = priorities.filter((p) => p.kind === "aprovacao_pendente").length;
  const todayCount = priorities.filter((p) => p.kind === "tarefa_hoje").length;

  return (
    <div className="space-y-7 sm:space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium uppercase tracking-[0.13em] text-muted-foreground">Central da agência</p>
          <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-foreground sm:text-[30px]">
            Olá{data?.firstName ? `, ${data.firstName}` : ""}
          </h1>
          <p className="text-sm text-muted-foreground">Comece pelas pendências. Depois, acompanhe os resultados do negócio.</p>
        </div>
        <Link to="/admin/agenda" className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-accent">
          <CalendarDays className="h-4 w-4" aria-hidden /> Minha agenda
        </Link>
      </header>

      {isLoading && <div role="status" className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">Carregando sua central…</div>}
      {error && <div role="alert" className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive">Não foi possível carregar os dados da agência. Atualize a página para tentar novamente.</div>}

      {data && (
        <>
          <section aria-labelledby="acoes-hoje" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 id="acoes-hoje" className="text-base font-semibold text-foreground">Precisa da sua atenção</h2>
                <p className="mt-1 text-xs text-muted-foreground">Ações reais, ordenadas por urgência. Clique para acessar o registro.</p>
              </div>
              <Link to="/admin/sprints" className={linkCls}>Abrir Trabalho <ArrowRight className="h-4 w-4" aria-hidden /></Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="flex min-h-24 items-center gap-3 rounded-xl border border-border bg-card p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary"><AlertCircle className="h-5 w-5 text-muted-foreground" aria-hidden /></span>
                <div><p className="text-2xl font-semibold tabular-nums text-foreground">{urgentCount}</p><p className="text-xs text-muted-foreground">Alertas urgentes</p></div>
              </div>
              <div className="flex min-h-24 items-center gap-3 rounded-xl border border-border bg-card p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary"><Clock3 className="h-5 w-5 text-muted-foreground" aria-hidden /></span>
                <div><p className="text-2xl font-semibold tabular-nums text-foreground">{todayCount}</p><p className="text-xs text-muted-foreground">Tarefas que vencem hoje</p></div>
              </div>
              <div className="flex min-h-24 items-center gap-3 rounded-xl border border-border bg-card p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary"><ClipboardList className="h-5 w-5 text-muted-foreground" aria-hidden /></span>
                <div><p className="text-2xl font-semibold tabular-nums text-foreground">{waitingClient}</p><p className="text-xs text-muted-foreground">Conteúdos aguardando cliente</p></div>
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-border bg-card">
              {priorities.length ? (
                <PriorityList items={priorities} limit={6} />
              ) : (
                <div className="flex items-center gap-3 px-5 py-6 text-sm text-muted-foreground">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden /> Nenhuma pendência identificada nos registros consultados.
                </div>
              )}
            </div>
          </section>

          <section aria-labelledby="saude-agencia" className="space-y-3">
            <div>
              <h2 id="saude-agencia" className="text-base font-semibold text-foreground">Saúde da agência</h2>
              <p className="mt-1 text-xs text-muted-foreground">Financeiro, comercial, clientes e operação. Os valores refletem os registros cadastrados, não uma conciliação bancária.</p>
            </div>
            <AgencyHealth data={data.health} show={show} />
          </section>

          <OverviewStats stats={data.stats} show={show} />

          <OverviewSection
            title="Sua semana"
            description="Prazos e compromissos dos próximos sete dias."
            action={<Link to="/admin/agenda" className={linkCls}>Abrir agenda <ArrowRight className="h-4 w-4" aria-hidden /></Link>}
          >
            <WeekView week={week ?? data.week} />
          </OverviewSection>

          {(show.clientes || show.conteudo) && (
            <div className={show.clientes && show.conteudo ? "grid gap-6 lg:grid-cols-2" : "grid gap-6"}>
              {show.clientes && (
                <OverviewSection title="Clientes que precisam de atenção" action={<Link to="/admin/clientes" className={linkCls}>Ver clientes <ArrowRight className="h-4 w-4" aria-hidden /></Link>}>
                  <ClientsAttention clients={data.attention} />
                </OverviewSection>
              )}
              {show.conteudo && (
                <OverviewSection title="Produção de conteúdo" action={<Link to="/admin/conteudo" className={linkCls}>Abrir produção <ArrowRight className="h-4 w-4" aria-hidden /></Link>}>
                  <ContentProduction counts={data.production} />
                </OverviewSection>
              )}
            </div>
          )}

          {activity.length > 0 && (
            <OverviewSection title="Atividade recente" description="Últimas movimentações registradas.">
              <RecentActivity items={activity} />
            </OverviewSection>
          )}
        </>
      )}
    </div>
  );
}
