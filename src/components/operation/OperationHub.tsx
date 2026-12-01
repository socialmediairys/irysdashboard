import { Link, useNavigate } from "@tanstack/react-router";
import { ClipboardList, Layers3, Send, CalendarDays, ArrowUpRight, Link2 } from "lucide-react";
import { SprintsBoard } from "@/components/SprintsBoard";
import { ContentModule } from "@/components/content/ContentModule";
import { useStaffAccess } from "@/lib/use-staff-roles";
import { OperationLinks } from "./OperationLinks";

export type OperationArea = "tarefas" | "producao" | "aprovacoes" | "vinculos";

export function OperationHub({ area, task }: { area: OperationArea; task?: string }) {
  const navigate = useNavigate();
  const { can } = useStaffAccess();
  const contentAllowed = can("/admin/conteudo");
  const areas = [
    { id: "tarefas" as const, title: "Tarefas", icon: ClipboardList, detail: "Sprints, prazos e responsáveis" },
    ...(contentAllowed ? [
      { id: "producao" as const, title: "Produção", icon: Layers3, detail: "Planejamento, calendário e fechamento" },
      { id: "aprovacoes" as const, title: "Aprovações", icon: Send, detail: "Ideias, arte e legenda" },
      { id: "vinculos" as const, title: "Vínculos", icon: Link2, detail: "Ligue tarefas aos conteúdos existentes" },
    ] : []),
  ];
  const selected = areas.some((item) => item.id === area) ? area : "tarefas";
  const select = (next: OperationArea) => {
    void navigate({ to: "/admin/sprints", search: next === "tarefas" ? {} : { area: next } });
  };

  return (
    <div className="min-w-0 space-y-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Irys SM · Central de trabalho</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-foreground">Operação</h1>
          <p className="mt-1 text-sm text-muted-foreground">Tarefas e conteúdos no mesmo lugar, sem misturar a execução com a aprovação do cliente.</p>
        </div>
        <Link to="/admin/agenda" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground hover:bg-accent"><CalendarDays size={15} /> Agenda <ArrowUpRight size={14} /></Link>
      </header>
      <nav role="tablist" aria-label="Áreas da operação" className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {areas.map(({ id, title, icon: Icon, detail }) => (
          <button key={id} type="button" role="tab" aria-selected={selected === id}
            onClick={() => select(id)}
            className={`flex min-h-20 items-center gap-3 rounded-xl border p-3 text-left transition-colors ${selected === id ? "border-primary/50 bg-secondary/70 text-foreground" : "border-border bg-card text-foreground hover:bg-accent/60"}`}>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-background"><Icon size={18} strokeWidth={1.6} /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs text-muted-foreground">{detail}</span></span>
          </button>
        ))}
      </nav>
      <section role="tabpanel" aria-label={areas.find((item) => item.id === selected)?.title} className="min-w-0">
        {selected === "tarefas" ? <SprintsBoard key={task ?? "board"} initialTaskId={task} />
          : selected === "producao" ? <ContentModule key="operation-production" initialView="producao" />
          : selected === "aprovacoes" ? <ContentModule key="operation-approvals" initialView="aprovacao" />
          : <OperationLinks />}
      </section>
    </div>
  );
}
