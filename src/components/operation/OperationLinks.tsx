import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Link2, Unlink2, Search, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cdb } from "@/lib/content";
import { cn } from "@/lib/utils";

type Task = {
  id: string; titulo: string; org_id: string | null; cliente_id: string | null;
  conteudo_id: string | null; status: string; prazo: string | null;
};
type Content = { id: string; titulo: string; org_id: string; cliente_id: string; status: string; pipeline_mes: string | null };
type Client = { id: string; nome: string; org_id: string | null };
type Filter = "sem_vinculo" | "vinculadas" | "todas";

/**
 * Vinculação explícita e reversível. NUNCA muda o status editorial ou conclui uma tarefa.
 * Usa a relação tarefas.conteudo_id que já existe no Supabase, sem criar registros duplicados.
 */
export function OperationLinks() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState<Filter>("sem_vinculo");
  const [query, setQuery] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["operation-task-content-links"],
    queryFn: async () => {
      const [tasks, contents, clients] = await Promise.all([
        cdb("tarefas").select("id,titulo,org_id,cliente_id,conteudo_id,status,prazo").order("created_at", { ascending: false }),
        cdb("conteudos").select("id,titulo,org_id,cliente_id,status,pipeline_mes").order("created_at", { ascending: false }),
        cdb("clientes").select("id,nome,org_id"),
      ]);
      if (tasks.error) throw tasks.error;
      if (contents.error) throw contents.error;
      if (clients.error) throw clients.error;
      return {
        tasks: (tasks.data ?? []) as Task[],
        contents: (contents.data ?? []) as Content[],
        clients: (clients.data ?? []) as Client[],
      };
    },
    staleTime: 15_000,
  });
  const names = useMemo(() => new Map(data?.clients.map((c) => [c.id, c.nome]) ?? []), [data?.clients]);
  const contentsById = useMemo(() => new Map(data?.contents.map((c) => [c.id, c]) ?? []), [data?.contents]);
  const tasks = useMemo(() => (data?.tasks ?? []).filter((t) => {
    if (filter === "sem_vinculo" && t.conteudo_id) return false;
    if (filter === "vinculadas" && !t.conteudo_id) return false;
    return `${t.titulo} ${names.get(t.cliente_id ?? "") ?? ""}`.toLocaleLowerCase("pt-BR").includes(query.toLocaleLowerCase("pt-BR"));
  }), [data?.tasks, filter, query, names]);
  const linkedCount = data?.tasks.filter((t) => !!t.conteudo_id).length ?? 0;

  async function save(task: Task, value: string) {
    if (busyId) return;
    const content = value ? contentsById.get(value) : undefined;
    if (value && !content) { toast.error("Conteúdo não encontrado. Atualize a página."); return; }
    // A UI exige mesma organização e cliente compatível; as regras do banco devem permanecer como barreira final.
    if (content && (task.org_id !== content.org_id || (task.cliente_id && task.cliente_id !== content.cliente_id))) {
      toast.error("A tarefa e o conteúdo precisam pertencer à mesma organização e cliente.");
      return;
    }
    setBusyId(task.id);
    try {
      const patch = content
        ? { conteudo_id: content.id, cliente_id: task.cliente_id ?? content.cliente_id }
        : { conteudo_id: null };
      const { data: saved, error } = await cdb("tarefas").update(patch).eq("id", task.id).eq("org_id", task.org_id).select("id").single();
      if (error) throw error;
      if (!saved?.id) throw new Error("Nenhuma tarefa atualizada. Confira seu acesso.");
      setSelection((prev) => { const next = { ...prev }; delete next[task.id]; return next; });
      await qc.invalidateQueries({ queryKey: ["operation-task-content-links"] });
      await qc.invalidateQueries({ queryKey: ["sprints"] });
      toast.success(content ? "Tarefa vinculada ao conteúdo." : "Vínculo removido. A tarefa foi preservada.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não foi possível salvar o vínculo.");
    } finally { setBusyId(null); }
  }

  return (
    <section className="min-w-0 space-y-4" aria-label="Vínculos entre tarefas e conteúdos">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Tarefas vinculadas a conteúdos</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Organize a execução sem cadastrar a mesma entrega duas vezes. Vincular não altera aprovações, publicação ou conclusão da tarefa.</p>
        </div>
        <button type="button" onClick={() => void refetch()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-card px-3 text-sm hover:bg-accent"><RefreshCw size={15} /> Atualizar</button>
      </div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-3">
        {([ ["sem_vinculo", "Sem vínculo"], ["vinculadas", "Vinculadas"], ["todas", "Todas"] ] as const).map(([key, title]) => (
          <button key={key} type="button" onClick={() => setFilter(key)} aria-pressed={filter === key} className={cn("min-h-10 rounded-lg px-3 text-xs font-medium", filter === key ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-accent")}>{title}</button>
        ))}
        <div className="relative ml-auto w-full sm:w-56"><Search size={15} className="absolute left-3 top-3 text-muted-foreground"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar tarefa ou cliente" className="h-10 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-sm" aria-label="Buscar tarefas" /></div>
      </div>
      <p className="text-xs text-muted-foreground">{data?.tasks.length ?? 0} tarefas disponíveis · {linkedCount} vinculadas · {Math.max(0, (data?.tasks.length ?? 0) - linkedCount)} sem vínculo</p>
      {isLoading && <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">Carregando tarefas e conteúdos…</p>}
      {isError && <p role="alert" className="rounded-xl border border-destructive/30 p-5 text-sm text-destructive">Não foi possível carregar os vínculos. Confira o acesso às tabelas e tente atualizar.</p>}
      {!isLoading && !isError && !tasks.length && <p className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">Nenhuma tarefa encontrada neste filtro.</p>}
      {!isLoading && !isError && <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
        {tasks.map((t) => {
          const linked = t.conteudo_id ? contentsById.get(t.conteudo_id) : undefined;
          const options = (data?.contents ?? []).filter((c) => c.org_id === t.org_id && (!t.cliente_id || c.cliente_id === t.cliente_id));
          const selected = selection[t.id] ?? "";
          return <div key={t.id} className="grid gap-3 p-4 lg:grid-cols-[minmax(0,1fr)_minmax(230px,.9fr)] lg:items-center">
            <div className="min-w-0 space-y-1">
              <div className="truncate text-sm font-semibold text-foreground" title={t.titulo}>{t.titulo}</div>
              <div className="text-xs text-muted-foreground">{names.get(t.cliente_id ?? "") ?? "Sem cliente"} · {t.status}{t.prazo ? ` · Prazo ${t.prazo.split("-").reverse().join("/")}` : ""}</div>
              {linked && <Link to="/admin/conteudo" search={{ c: linked.id }} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><Link2 size={13}/>{linked.titulo || "Abrir conteúdo"}<ArrowUpRight size={13}/></Link>}
              {!!t.conteudo_id && !linked && <p className="text-xs text-destructive">O conteúdo vinculado não está disponível para seu perfil.</p>}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {!t.conteudo_id ? <>
                <select value={selected} onChange={(e) => setSelection((prev) => ({ ...prev, [t.id]: e.target.value }))} aria-label={`Selecionar conteúdo para ${t.titulo}`} className="min-h-10 min-w-0 flex-1 rounded-lg border border-border bg-background px-2 text-xs">
                  <option value="">Selecione um conteúdo…</option>
                  {options.map((c) => <option key={c.id} value={c.id}>{names.get(c.cliente_id) ?? "Cliente"} · {c.titulo}</option>)}
                </select>
                <button type="button" disabled={!selected || busyId !== null} onClick={() => void save(t, selected)} className="min-h-10 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground disabled:opacity-50">Vincular</button>
              </> : <button type="button" disabled={busyId !== null} onClick={() => void save(t, "")} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border px-3 text-xs hover:bg-accent disabled:opacity-50"><Unlink2 size={14}/> Desvincular</button>}
            </div>
          </div>;
        })}
      </div>}
    </section>
  );
}
