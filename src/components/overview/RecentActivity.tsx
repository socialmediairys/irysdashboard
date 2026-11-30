import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronDown, History } from "lucide-react";
import type { ActivityItem } from "./useOverviewData";

function ago(iso: string) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Data indisponível";
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 60) return `há ${Math.max(minutes, 1)} min`;
  if (minutes < 1440) return `há ${Math.floor(minutes / 60)} h`;
  if (minutes < 43200) { const days = Math.floor(minutes / 1440); return `há ${days} dia${days === 1 ? "" : "s"}`; }
  return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

/** Últimos eventos registrados, sem fabricar atualizações ou status. */
export function RecentActivity({ items }: { items: ActivityItem[] }) {
  const [showAll, setShowAll] = useState(false);
  if (!items.length) return <div className="flex items-center justify-center gap-2 p-6 text-sm text-muted-foreground"><History size={16} aria-hidden />Sem movimentações recentes registradas.</div>;
  const shown = showAll ? items : items.slice(0, 5);
  return (
    <div>
      <ul className="divide-y divide-border">
        {shown.map((event) => {
          const content = <span className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3 sm:px-5">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-muted-foreground/60" aria-hidden />
            <span className="min-w-0 flex-1 text-sm leading-relaxed"><span className="font-medium text-foreground">{event.label}</span><span className="text-muted-foreground"> · {event.detail}</span></span>
            <time dateTime={event.at} title={new Date(event.at).toLocaleString("pt-BR")} className="shrink-0 text-xs text-muted-foreground">{ago(event.at)}</time>
          </span>;
          return <li key={event.id}>{event.to ? <Link to={event.to} params={event.params as never} search={event.params ? ({ tab: "visao-geral" } as never) : undefined} className="block hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">{content}</Link> : content}</li>;
        })}
      </ul>
      {items.length > 5 && <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-border text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground" onClick={() => setShowAll((prev) => !prev)}>{showAll ? "Mostrar menos" : `Ver todas as ${items.length} movimentações`}<ChevronDown size={15} className={showAll ? "rotate-180" : ""} aria-hidden /></button>}
    </div>
  );
}
