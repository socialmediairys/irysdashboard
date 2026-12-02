import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";
import { getReporteiMetrics, type ReporteiResult } from "@/lib/reportei.functions";

const fmt = (v: number | null) => (v == null ? "—" : v.toLocaleString("pt-BR", { maximumFractionDigits: 2 }));
export function periodRange(days: number) {
  const end = new Date(Date.now() - 864e5);
  const start = new Date(end.getTime() - ((days || 365) - 1) * 864e5);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  return { start: iso(start), end: iso(end) };
}
function Spark({ data }: { data: number[] }) {
  if (data.length < 2) return null;
  const max = Math.max(...data), min = Math.min(...data), w = 100, h = 24;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - ((v - min) / (max - min || 1)) * h}`).join(" ");
  return <svg viewBox={`0 0 ${w} ${h}`} className="mt-2 h-6 w-full text-muted-foreground" preserveAspectRatio="none"><polyline points={pts} fill="none" stroke="currentColor" strokeWidth="1.2" vectorEffect="non-scaling-stroke" /></svg>;
}
/** Não mistura dados do Reportei com métricas manuais ou Meta. */
export function ReporteiMetrics({ clienteId, start, end, network = "", hideWhenUnlinked = false }: { clienteId?: string; start: string; end: string; network?: string; hideWhenUnlinked?: boolean }) {
  const fn = useServerFn(getReporteiMetrics);
  const q = useQuery({ queryKey: ["reportei-metrics", clienteId ?? "me", start, end, network], queryFn: () => fn({ data: { clienteId, start, end, network } }) as Promise<ReporteiResult>, staleTime: 10 * 60e3, retry: false });
  const r = q.data;
  if ((r?.state === "not_linked" || r?.state === "disabled") && hideWhenUnlinked) return null;
  const retry = <button type="button" onClick={() => void q.refetch()} disabled={q.isFetching} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-medium hover:bg-accent disabled:opacity-50"><RefreshCw size={13} className={q.isFetching ? "animate-spin" : ""}/> Atualizar dados</button>;
  return <section className="rounded-2xl border border-border bg-card p-4 sm:p-6">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-base font-semibold text-foreground">Métricas do período{r?.projectName ? ` · ${r.projectName}` : ""}</h3><p className="mt-1 text-xs text-muted-foreground">Fonte: Reportei{r?.state === "ok" ? ` · consulta ${new Date(r.fetchedAt).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}` : ""}</p></div><div className="flex flex-wrap items-center gap-2">{retry}{r?.reportUrl && <a href={r.reportUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs hover:bg-accent">Abrir no Reportei <ExternalLink size={13}/></a>}</div></header>
    {q.isLoading ? <p className="text-sm text-muted-foreground">Consultando o Reportei…</p>
      : q.isError ? <Message title="Falha de comunicação" detail="Não foi possível consultar a integração agora. Confira sua conexão e tente novamente." />
      : r?.state === "not_linked" ? <Message title="Cliente sem vínculo" detail="Vincule este cliente a um projeto do Reportei em Configurações → Integrações." />
      : r?.state === "disabled" ? <Message title="Integração desativada" detail="Ative o Reportei em Configurações → Integrações." />
      : r?.state === "error" ? <Message title="Reportei indisponível" detail={r.error ?? "Erro desconhecido"} />
      : !r?.sources.length ? <Message title="Nenhuma fonte encontrada" detail={`Não há integrações${network ? ` para ${network}` : ""} associadas a este projeto no Reportei.`} />
      : <div className="space-y-5">{r.sources.map(s => <div key={s.slug+s.name} className="rounded-xl border border-border p-3 sm:p-4"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="text-sm font-semibold">{s.name}</div><span className="text-[11px] text-muted-foreground">{s.slug.replace(/_/g," ")}</span></div>{s.error?<Message title="Não foi possível carregar esta fonte" detail={s.error}/>:s.metrics.length===0?<p className="text-xs text-muted-foreground">A fonte não expõe indicadores numéricos neste formato.</p>:<div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{s.metrics.map(m=><div key={m.key} className="min-w-0 rounded-lg bg-secondary p-3"><div className="truncate text-xs text-muted-foreground" title={m.label}>{m.label}</div><div className="mt-1 text-xl font-semibold tabular-nums">{fmt(m.value)}</div>{m.value == null && <p className="mt-1 text-[10px] text-muted-foreground">Não disponível no recorte</p>}{m.warning?<div className="mt-1 text-[11px] text-muted-foreground">{m.warning}</div>:<Spark data={m.trend}/>}</div>)}</div>}{s.others.length>0&&<details className="mt-3 text-xs text-muted-foreground"><summary className="cursor-pointer">Outros indicadores no catálogo ({s.others.length})</summary><p className="mt-2 leading-relaxed">{s.others.join(" · ")}</p></details>}</div>)}<p className="text-[11px] text-muted-foreground">O Reportei é a fonte destes indicadores agregados. Imagens e métricas individuais de publicações dependem de suporte da API e não são simuladas aqui.</p></div>}
  </section>;
}
function Message({title,detail}:{title:string;detail:string}){return <div role="status" className="flex items-start gap-2 rounded-lg border border-border bg-secondary/30 p-4"><AlertTriangle size={16} className="mt-0.5 shrink-0 text-muted-foreground"/><div><p className="text-sm font-medium">{title}</p><p className="mt-1 text-xs text-muted-foreground">{detail}</p></div></div>}
