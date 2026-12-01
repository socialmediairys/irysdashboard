import { lazy, memo, Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, Layers3, Send, CalendarDays, ArrowUpRight, Link2 } from "lucide-react";
import { useStaffAccess } from "@/lib/use-staff-roles";

/**
 * Carregamento progressivo: não transfere o código dos quatro módulos na
 * primeira visita à central. Cada módulo é montado somente quando acessado.
 */
const SprintsBoard = lazy(async () => ({ default: (await import("@/components/SprintsBoard")).SprintsBoard }));
const ContentModule = lazy(async () => ({ default: (await import("@/components/content/ContentModule")).ContentModule }));
const OperationLinks = lazy(async () => ({ default: (await import("./OperationLinks")).OperationLinks }));

export type OperationArea = "tarefas" | "producao" | "aprovacoes" | "vinculos";

const ITEMS = [
  { id: "tarefas" as const, title: "Tarefas", icon: ClipboardList, detail: "Sprints, prazos e responsáveis" },
  { id: "producao" as const, title: "Produção", icon: Layers3, detail: "Planejamento, calendário e fechamento" },
  { id: "aprovacoes" as const, title: "Aprovações", icon: Send, detail: "Ideias, arte e legenda" },
  { id: "vinculos" as const, title: "Vínculos", icon: Link2, detail: "Ligue tarefas aos conteúdos existentes" },
];

const BoardLoading = () => (
  <div role="status" className="space-y-3 rounded-xl border border-border bg-card p-5" aria-live="polite">
    <div className="h-4 w-40 animate-pulse rounded bg-secondary" />
    <div className="h-3 w-64 max-w-full animate-pulse rounded bg-secondary" />
    <div className="grid gap-3 pt-2 sm:grid-cols-3">
      {[1, 2, 3].map((n) => <div key={n} className="h-32 animate-pulse rounded-lg bg-secondary/60" />)}
    </div>
    <span className="sr-only">Carregando área da operação…</span>
  </div>
);

const TasksPane = memo(function TasksPane({ task }: { task?: string }) {
  return <SprintsBoard initialTaskId={task} />;
});
const ContentPane = memo(function ContentPane({ view }: { view: "producao" | "aprovacao" }) {
  return <ContentModule initialView={view} />;
});
const LinksPane = memo(function LinksPane() { return <OperationLinks />; });

/**
 * Evita remontar SprintsBoard / ContentModule na troca de abas.
 * A aba mantém scroll, filtros locais e consultas já concluídas.
 * O primeiro acesso de cada aba ainda precisa buscar seus dados.
 * Só monta áreas já visitadas, evitando quatro quadros pesados ao abrir a página.
 */
export function OperationHub({ area, task }: { area: OperationArea; task?: string }) {
  const navigate = useNavigate();
  const { can } = useStaffAccess();
  const contentAllowed = can("/admin/conteudo");
  const areas = contentAllowed ? ITEMS : ITEMS.slice(0, 1);
  const selected = areas.some((item) => item.id === area) ? area : "tarefas";

  const [visited, setVisited] = useState<Record<OperationArea, boolean>>({
    tarefas: selected === "tarefas",
    producao: selected === "producao",
    aprovacoes: selected === "aprovacoes",
    vinculos: selected === "vinculos",
  });

  useEffect(() => {
    setVisited((before) => before[selected] ? before : { ...before, [selected]: true });
  }, [selected]);

  const select = (next: OperationArea) => {
    if (next === selected) return;
    // Visita antecipada para evitar um quadro vazio entre o clique e a troca da URL.
    setVisited((before) => before[next] ? before : { ...before, [next]: true });
    void navigate({ to: "/admin/sprints", search: next === "tarefas" ? {} : { area: next } });
  };

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">IRYS SM · Central de trabalho</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Operação</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tarefas e conteúdos no mesmo lugar, sem misturar a execução com a aprovação do cliente.</p>
        </div>
        <Link to="/admin/agenda" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-accent">
          <CalendarDays size={15} /> Agenda <ArrowUpRight size={14} />
        </Link>
      </header>

      <nav role="tablist" aria-label="Áreas da operação" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {areas.map(({ id, title, icon: Icon, detail }) => (
          <button key={id} type="button" role="tab" aria-selected={selected === id} aria-controls={`operacao-${id}`}
            onClick={() => select(id)}
            className={`flex min-h-20 items-center gap-3 rounded-xl border p-3 text-left transition-colors ${selected === id ? "border-primary/50 bg-secondary/70 text-foreground" : "border-border bg-card text-foreground hover:bg-accent/60"}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background"><Icon size={18} strokeWidth={1.6} /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span></span>
          </button>
        ))}
      </nav>

      {areas.map(({ id, title }) => (
        <section key={id} id={`operacao-${id}`} role="tabpanel" aria-label={title}
          aria-hidden={selected !== id}
          className={selected === id ? "min-w-0" : "hidden"}>
          {visited[id] && (
            <Suspense fallback={<BoardLoading />}>
              {id === "tarefas" ? <TasksPane key={task ?? "board"} task={task} />
                : id === "producao" ? <ContentPane view="producao" />
                : id === "aprovacoes" ? <ContentPane view="aprovacao" />
                : <LinksPane />}
            </Suspense>
          )}
        </section>
      ))}
    </div>
  );
}
