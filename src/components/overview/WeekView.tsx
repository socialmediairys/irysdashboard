import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import type { OverviewData } from "./useOverviewData";

type Day = OverviewData["week"][number];
type Item = Day["items"][number];
const LIMIT = 3;

function WeekItem({ item }: { item: Item }) {
  const cls = cn("block rounded-lg border-l-2 bg-secondary/60 px-3 py-2 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring", item.kind === "reuniao" ? "border-primary" : "border-muted-foreground/40");
  const contents = <><span className="block break-words text-xs font-medium leading-snug text-foreground">{item.title}</span>
    <span className="mt-1 block text-[11px] text-muted-foreground">{[item.time, item.cliente ?? (item.kind === "tarefa" ? "Tarefa" : "Compromisso")].filter(Boolean).join(" · ")}</span></>;
  return item.href
    ? <a className={cls} href={item.href} target="_blank" rel="noopener noreferrer" title={item.title}>{contents}</a>
    : <Link className={cls} to={item.to} search={item.search as never} title={item.title}>{contents}</Link>;
}

/** Agenda real de sete dias; leitura vertical no celular e expansão diária. */
export function WeekView({ week }: { week: OverviewData["week"] }) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const hasItems = week.some((d) => d.items.length > 0);
  return (
    <div>
      <div className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-7">
        {week.map((day, index) => {
          const key = day.date.toISOString().slice(0, 10);
          const all = [...day.items].sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
          const open = !!expanded[key];
          const items = open ? all : all.slice(0, LIMIT);
          const rest = all.length - items.length;
          const weekday = day.date.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");
          return (
            <section key={key} className="min-w-0 border-border p-3 sm:border-b lg:border-b-0 lg:border-r last:lg:border-r-0" aria-label={day.date.toLocaleDateString("pt-BR", { dateStyle: "full" })}>
              <div className="mb-3 flex items-center justify-between gap-2 lg:block">
                <div className={cn("text-xs capitalize", index === 0 ? "font-semibold text-primary" : "text-muted-foreground")}>{index === 0 ? "Hoje" : weekday}</div>
                <div className="flex items-baseline gap-2 lg:mt-0.5">
                  <span className={cn("text-lg font-semibold tabular-nums", index === 0 ? "text-primary" : "text-foreground")}>{day.date.getDate()}</span>
                  <span className="text-[11px] text-muted-foreground">{all.length ? `${all.length} ${all.length === 1 ? "item" : "itens"}` : "Livre"}</span>
                </div>
              </div>
              <div className="space-y-2">{items.map((item) => <WeekItem key={item.id} item={item} />)}</div>
              {rest > 0 && <button type="button" onClick={() => setExpanded((prev) => ({ ...prev, [key]: true }))} className="mt-2 flex min-h-9 items-center gap-1 rounded-md px-2 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">+{rest} itens <ChevronDown size={13} aria-hidden /></button>}
              {open && all.length > LIMIT && <button type="button" onClick={() => setExpanded((prev) => ({ ...prev, [key]: false }))} className="mt-2 min-h-9 rounded-md px-2 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">Recolher</button>}
            </section>
          );
        })}
      </div>
      {!hasItems && <div className="flex items-center justify-center gap-2 border-t border-border p-4 text-center text-xs text-muted-foreground"><CalendarDays size={15} aria-hidden />Nenhuma tarefa ou reunião com prazo nos próximos sete dias.</div>}
    </div>
  );
}
