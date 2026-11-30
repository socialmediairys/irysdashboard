import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, CalendarClock, Clock, FileSignature, LifeBuoy, OctagonAlert, Wallet, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { EmptyLine } from "./OverviewSection";
import type { Priority, PriorityKind } from "./useOverviewData";

const KIND: Record<PriorityKind, { icon: LucideIcon; label: string; urgent?: boolean }> = {
  tarefa_atrasada: { icon: AlertCircle, label: "Tarefa atrasada", urgent: true },
  etapa_travada: { icon: OctagonAlert, label: "Etapa travada", urgent: true },
  tarefa_hoje: { icon: Clock, label: "Vence hoje" },
  reuniao: { icon: CalendarClock, label: "Reunião próxima" },
  ticket: { icon: LifeBuoy, label: "Suporte" },
  recebimento: { icon: Wallet, label: "Recebimento" },
  contrato: { icon: FileSignature, label: "Contrato" },
  conteudo_atrasado: { icon: AlertCircle, label: "Conteúdo atrasado", urgent: true },
  conteudo_incompleto: { icon: Clock, label: "Conteúdo incompleto" },
  conteudo_revisao: { icon: Clock, label: "Revisão interna" },
  aprovacao_pendente: { icon: Clock, label: "Aguardando cliente" },
  alteracao_solicitada: { icon: AlertCircle, label: "Alteração solicitada", urgent: true },
};

type Filter = "todos" | "hoje" | "atrasados" | "aprovacoes";
const FILTERS: { id: Filter; label: string }[] = [
  { id: "todos", label: "Todas" },
  { id: "hoje", label: "Hoje" },
  { id: "atrasados", label: "Atrasadas" },
  { id: "aprovacoes", label: "Aprovações" },
];
const isOverdue = (p: Priority) => p.due && new Date(p.due).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0);
function matches(p: Priority, filter: Filter) {
  if (filter === "todos") return true;
  if (filter === "hoje") return p.kind === "tarefa_hoje" || (p.due && new Date(p.due).toDateString() === new Date().toDateString());
  if (filter === "atrasados") return isOverdue(p) || ["tarefa_atrasada", "conteudo_atrasado"].includes(p.kind);
  return ["aprovacao_pendente", "conteudo_revisao", "alteracao_solicitada"].includes(p.kind);
}
function formatDue(d: Date | null, kind: PriorityKind) {
  if (!d) return "Sem prazo definido";
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(d); day.setHours(0, 0, 0, 0);
  const diff = Math.round((day.getTime() - today.getTime()) / 86_400_000);
  const time = kind === "reuniao" ? ` · ${d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "";
  if (diff === 0) return `Hoje${time}`;
  if (diff === 1) return `Amanhã${time}`;
  if (diff < 0) return `${Math.abs(diff)} dia${diff < -1 ? "s" : ""} atrás`;
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) + time;
}

export function PriorityList({ items, limit = 8 }: { items: Priority[]; limit?: number }) {
  const [filter, setFilter] = useState<Filter>("todos");
  const filtered = items.filter((p) => matches(p, filter));
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? filtered : filtered.slice(0, limit);
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 border-b border-border px-3 py-3 sm:px-5" role="group" aria-label="Filtrar prioridades">
        {FILTERS.map((f) => {
          const count = items.filter((p) => matches(p, f.id)).length;
          return <button key={f.id} type="button" aria-pressed={filter === f.id}
            onClick={() => { setFilter(f.id); setExpanded(false); }}
            className={cn("min-h-9 rounded-lg px-3 text-xs font-medium transition-colors", filter === f.id ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent")}>
            {f.label} <span className="ml-1 tabular-nums opacity-75">{count}</span>
          </button>;
        })}
      </div>
      {filtered.length === 0 ? <EmptyLine>Nenhuma pendência encontrada neste filtro.</EmptyLine> : (
        <ul className="divide-y divide-border">
          {visible.map((p) => {
            const k = KIND[p.kind];
            const Icon = k.icon;
            return (
              <li key={p.id} className="flex flex-wrap items-center gap-3 px-4 py-3.5 sm:flex-nowrap sm:px-5">
                <Icon size={17} strokeWidth={1.6} className={cn("shrink-0", k.urgent ? "text-primary" : "text-muted-foreground")} />
                <div className="min-w-0 flex-1 basis-[70%] sm:basis-auto">
                  <p className="line-clamp-2 text-sm font-medium text-foreground">{p.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{k.label}{p.clienteNome ? ` · ${p.clienteNome}` : ""} · {formatDue(p.due, p.kind)}</p>
                </div>
                <Link to={p.action.to} params={p.action.params as never} search={p.action.search as never}
                  className="ml-auto inline-flex min-h-9 shrink-0 items-center rounded-lg border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent">
                  {p.action.label}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {filtered.length > limit && <div className="border-t border-border p-3 text-center">
        <button type="button" onClick={() => setExpanded((v) => !v)} className="min-h-9 rounded-lg px-4 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground">
          {expanded ? "Mostrar menos" : `Ver todas as ${filtered.length} pendências`}
        </button>
      </div>}
    </div>
  );
}
