import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import type { OverviewData } from "./useOverviewData";

const money = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

type Target = "/admin/clientes" | "/admin/sprints" | "/admin/conteudo" | "/admin/financeiro";
function Stat({ label, value, hint, to }: { label: string; value: string; hint?: string; to: Target }) {
  return (
    <Link to={to} className="group flex min-w-0 flex-col gap-1 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-5">
      <span className="flex items-center justify-between gap-2 text-xs text-muted-foreground">{label}<ArrowUpRight size={15} className="shrink-0 opacity-50 transition-opacity group-hover:opacity-100" aria-hidden /></span>
      <span className="text-xl font-semibold tabular-nums text-foreground sm:text-2xl">{value}</span>
      {hint && <span className="text-xs leading-relaxed text-muted-foreground">{hint}</span>}
    </Link>
  );
}

/** Indicadores navegáveis, sem alterar o cálculo nem exibir dados sem permissão. */
export function OverviewStats({ stats, show }: { stats: OverviewData["stats"]; show: { clientes: boolean; conteudo: boolean; financeiro: boolean } }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {show.clientes && <Stat label="Clientes ativos" value={String(stats.clientesAtivos)} to="/admin/clientes" />}
      <Stat label="Tarefas da semana" value={String(stats.tarefasSemana)} hint={stats.tarefasAtrasadas ? `${stats.tarefasAtrasadas} atrasada${stats.tarefasAtrasadas > 1 ? "s" : ""}` : "Sem tarefas atrasadas"} to="/admin/sprints" />
      {show.conteudo && <Stat label="Conteúdos em produção" value={String(stats.conteudosProducao)} hint="Planejados, em produção ou revisão" to="/admin/conteudo" />}
      {show.financeiro && <Stat label="Faturamento previsto" value={money(stats.faturamentoPrevisto)} hint={`Recebido no mês: ${money(stats.recebidoMes)} · não conciliado`} to="/admin/financeiro" />}
    </div>
  );
}
