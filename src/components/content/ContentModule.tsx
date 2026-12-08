import { ChevronLeft, ChevronRight, Film, GripVertical, Images, Lightbulb, Plus, Search, ListTodo, CalendarCheck2, Send, LayoutGrid } from "lucide-react";
import { DndContext, DragOverlay, PointerSensor, TouchSensor, closestCorners, pointerWithin, type CollisionDetection, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { byOrdem, contentDragCheck, ordemForDrop } from "@/lib/kanban";

/** Prioriza o card/coluna sob o ponteiro (funciona em colunas vazias); senão, o mais próximo. */
const kanbanCollision: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  if (hits.length) { const card = hits.find((h) => !String(h.id).startsWith("col:")); return card ? [card] : hits; }
  return closestCorners(args);
};
import { useMemo, useState, useRef } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/ui/status-badge";
import { btn, btnGhost, btnPrimary, inputCls } from "@/components/strategy/ui";
import {
  APPROVAL_STATUSES, CANAIS, CONTENT_STATUS, CONTENT_STATUS_LABEL, CONTENT_STATUS_VARIANT, FORMATOS, WORKFLOW,
  etapaMinhaFila, fmtShort, isLate, isoDay, parseLocal, signedUrl, useClientesLite, useContentActions, useConteudos, type Conteudo, type ContentStatus, type MinhaFilaEtapa,
} from "@/lib/content";
import { cn } from "@/lib/utils";
import { BatchIdeas } from "./BatchIdeas";
import { ContentDetail } from "./ContentDetail";
import { MonthNav, useMonthState } from "./MonthNav";
import { competencia, monthLabel, parseLocal as _pl } from "@/lib/content";

export type ContentView = "calendario" | "producao" | "aprovacao" | "publicados" | "ideias" | "minha_fila";
type MainArea = "producao" | "aprovacoes" | "fechamento";
const PRODUCTION_VIEWS: { key: ContentView; label: string }[] = [
  { key: "minha_fila", label: "Minha fila" },
  { key: "producao", label: "Quadro" },
  { key: "calendario", label: "Calendário" },
  { key: "ideias", label: "Banco de ideias" },
  { key: "publicados", label: "Publicados" },
];

/** Um único módulo: as views são recortes da mesma fonte `conteudos`. `clienteId` fixa o filtro (tab do cliente). */
export function ContentModule({ clienteId, initialView = "calendario", initialOpenId }: { clienteId?: string; initialView?: ContentView; initialOpenId?: string }) {
  const { data = [], isLoading, error } = useConteudos({ clienteId });
  const { data: clientes = [] } = useClientesLite();
  const nome = useMemo(() => new Map(clientes.map((c) => [c.id, c.nome])), [clientes]);
  const [area, setArea] = useState<MainArea>(initialView === "aprovacao" ? "aprovacoes" : "producao");
  const [view, setView] = useState<ContentView>(initialView === "aprovacao" ? "minha_fila" : initialView);
  const [f, setF] = useState({ cliente: "", canal: "", formato: "", status: "", de: "", ate: "", q: "" });
  const [openId, setOpenId] = useState<string | null>(initialOpenId ?? null);
  const [preview, setPreview] = useState<Conteudo | null>(null);
  const [creating, setCreating] = useState<null | "conteudo" | "ideia">(null);
  const [mes, setMes] = useMonthState(`conteudos:${clienteId ?? "all"}`);

  const doMes = clienteId ? data.filter((c) => competencia(c) === mes) : data;
  const filtered = doMes.filter((c) =>
    (!f.cliente || c.cliente_id === f.cliente) && (!f.canal || c.canal === f.canal) && (!f.formato || c.formato === f.formato) &&
    (!f.status || c.status === f.status) && (!f.de || (c.data_prevista ?? "") >= f.de) && (!f.ate || (c.data_prevista ?? "9999") <= f.ate) &&
    (!f.q || `${c.titulo} ${c.legenda ?? ""}`.toLowerCase().includes(f.q.toLowerCase())));
  const cli = (id: string) => nome.get(id) ?? "";
  const sel = cn(inputCls, "h-8 w-auto py-1 text-[13px]");
  const common = { cli, open: setOpenId, showClient: !clienteId };

  return (
    <div className="space-y-5">
      <header className="space-y-3 rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Irys SM · Operação editorial</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">Gestão de conteúdos</h2>
            <p className="mt-1 max-w-xl text-xs text-muted-foreground">Um fluxo por conteúdo: planejar, aprovar a ideia, produzir, aprovar os materiais, agendar e publicar.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className={btn} onClick={() => setCreating("ideia")}><Lightbulb size={14} strokeWidth={1.6}/> Nova ideia</button>
            <button className={btnPrimary} onClick={() => setCreating("conteudo")}><Plus size={14}/> Novo conteúdo</button>
          </div>
        </div>
        <nav className="flex w-full gap-1 overflow-x-auto rounded-lg bg-secondary/50 p-1 sm:w-fit" aria-label="Áreas de gestão de conteúdo">
          {([ ["producao", "Produção", LayoutGrid], ["aprovacoes", "Aprovações", Send], ["fechamento", "Fechamento mensal", CalendarCheck2] ] as const).map(([id, title, Icon]) => (
            <button type="button" key={id} onClick={() => setArea(id)} aria-current={area === id ? "page" : undefined}
              className={cn("flex min-h-11 shrink-0 items-center gap-2 rounded-md px-3 py-2 text-xs font-medium transition",area === id ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <Icon size={15}/>{title}
            </button>
          ))}
        </nav>
      </header>

      {clienteId && <MonthSummary mes={mes} setMes={setMes} items={doMes} />}
      {!clienteId && f.cliente && <MonthNav value={mes} onChange={setMes} />}

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-3">
        <div className="relative min-w-[160px] flex-1 sm:flex-none">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} placeholder="Buscar conteúdos" className={cn(inputCls, "h-10 w-full pl-8 text-sm sm:w-48")} />
        </div>
        {!clienteId && <select value={f.cliente} onChange={(e) => setF({ ...f, cliente: e.target.value })} className={cn(sel,"h-10 max-w-full")} aria-label="Cliente"><option value="">Todos os clientes</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
        <select value={f.canal} onChange={(e) => setF({ ...f, canal: e.target.value })} className={cn(sel,"h-10")} aria-label="Canal"><option value="">Canal</option>{CANAIS.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.formato} onChange={(e) => setF({ ...f, formato: e.target.value })} className={cn(sel,"h-10")} aria-label="Formato"><option value="">Formato</option>{FORMATOS.map((x) => <option key={x}>{x}</option>)}</select>
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={cn(sel,"h-10")} aria-label="Status"><option value="">Todos os status</option>{CONTENT_STATUS.map((s) => <option key={s} value={s}>{CONTENT_STATUS_LABEL[s]}</option>)}</select>
        <input type="date" value={f.de} onChange={(e) => setF({ ...f, de: e.target.value })} className={cn(sel,"h-10")} aria-label="De" />
        <input type="date" value={f.ate} onChange={(e) => setF({ ...f, ate: e.target.value })} className={cn(sel,"h-10")} aria-label="Até" />
        {Object.values(f).some(Boolean) && <button className={btnGhost} onClick={() => setF({ cliente: "", canal: "", formato: "", status: "", de: "", ate: "", q: "" })}>Limpar</button>}
      </div>

      {isLoading && <div className="text-sm text-muted-foreground">Carregando…</div>}
      {error && <div className="text-sm text-destructive">Não foi possível carregar os conteúdos.</div>}
      {!isLoading && !error && area === "producao" && (
        <section className="space-y-4" aria-label="Produção editorial">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h3 className="font-semibold">Produção e acompanhamento</h3><p className="text-xs text-muted-foreground">Encontre o conteúdo e avance pela próxima ação. Para enviar ou aprovar em lote, use Aprovações.</p></div>
            <div className="flex max-w-full gap-1 overflow-x-auto rounded-lg border border-border bg-card p-1">
              {PRODUCTION_VIEWS.map((v) => <button type="button" key={v.key} onClick={() => setView(v.key)} className={cn("min-h-9 shrink-0 whitespace-nowrap rounded-md px-3 text-xs",view===v.key?"bg-secondary font-semibold text-foreground":"text-muted-foreground hover:text-foreground")}>{v.label}</button>)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {([
              ["Ações minhas", filtered.filter(c => { const s=etapaMinhaFila(c); return s && s !== "aguardando_cliente"; }).length],
              ["Com o cliente", filtered.filter(c => etapaMinhaFila(c)==="aguardando_cliente").length],
              ["Prontos para agendar", filtered.filter(c => etapaMinhaFila(c)==="agendar").length],
              ["Publicados", filtered.filter(c=>c.status==="publicado").length],
            ] as const).map(([label,n]) => <div key={label} className="rounded-lg border border-border bg-card p-3"><p className="text-[11px] text-muted-foreground">{label}</p><strong className="mt-1 block text-xl tabular-nums">{n}</strong></div>)}
          </div>
          {view === "minha_fila" && <MinhaFilaView items={filtered} {...common} />}
          {view === "calendario" && <CalendarView key={clienteId ? mes : "all"} initialMonth={clienteId ? mes : undefined} items={filtered.filter((c) => c.status !== "ideia")} {...common} />}
          {view === "producao" && <ProductionView items={filtered.filter((c) => c.status !== "ideia")} {...common} preview={setPreview} />}
          {view === "publicados" && <ListView items={filtered.filter((c) => c.status === "publicado").reverse()} empty="Nenhum conteúdo publicado ainda." {...common} />}
          {view === "ideias" && <IdeasView items={filtered.filter((c) => c.status === "ideia")} {...common} />}
        </section>
      )}
      {!isLoading && !error && area === "aprovacoes" && (
        <section className="space-y-4" aria-label="Central de aprovações">
          <div><h3 className="font-semibold">Central de aprovações</h3><p className="mt-1 text-xs text-muted-foreground">Selecione a etapa, escolha os conteúdos elegíveis e envie ou registre sua aprovação em lote. O histórico identifica quem aprovou.</p></div>
          {(clienteId || f.cliente) ? (
            <BatchIdeas items={filtered.filter((c) => competencia(c) === mes).sort(byOrdem)} scope={`${clienteId ?? f.cliente}:${mes}:${JSON.stringify(f)}`} />
          ) : (
            <div className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">Selecione um cliente no filtro acima para enviar ou aprovar conteúdos em lote com segurança.</div>
          )}
          <div className="space-y-2"><h4 className="text-sm font-semibold">Aguardando avaliação</h4><ListView items={filtered.filter(c => APPROVAL_STATUSES.includes(c.status))} empty="Nenhuma aprovação pendente nos filtros atuais." {...common}/></div>
        </section>
      )}
      {!isLoading && !error && area === "fechamento" && (
        <section className="space-y-4" aria-label="Fechamento mensal">
          <div><h3 className="font-semibold">Fechamento mensal</h3><p className="mt-1 text-xs text-muted-foreground">Confirme as entregas e a publicação antes de encerrar um período. Criar outro mês não fecha o anterior.</p></div>
          {clienteId ? <MonthlyCloseControls clienteId={clienteId} mes={mes} items={doMes} /> : (
            <div className="rounded-lg border border-dashed border-border p-5 text-sm text-muted-foreground">Abra o conteúdo de um cliente para consultar e concluir o mês. O fechamento é individual por cliente e competência.</div>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Conteúdos do período</p><strong className="text-xl">{doMes.filter(c=>c.status!=="ideia").length}</strong></div>
            <div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Publicados</p><strong className="text-xl">{doMes.filter(c=>c.status==="publicado").length}</strong></div>
            <div className="rounded-lg border p-4"><p className="text-xs text-muted-foreground">Ainda não publicados</p><strong className="text-xl">{doMes.filter(c=>c.status!=="ideia" && c.status!=="publicado").length}</strong></div>
          </div>
          <p className="text-xs text-muted-foreground">A conclusão do mês depende da configuração de fechamento no Supabase. Os números acima descrevem apenas os conteúdos cadastrados, não substituem a conferência do contrato.</p>
        </section>
      )}

      <ContentDetail id={openId} onClose={() => setOpenId(null)} />
      <MediaPreview content={preview} onClose={() => setPreview(null)} />
      <NewContentDialog mode={creating} onClose={() => setCreating(null)} clienteId={clienteId} mes={clienteId ? mes : undefined} clientes={clientes} onCreated={(id) => { setCreating(null); if (id) setOpenId(id); }} />
    </div>
  );
}

type ViewProps = { items: Conteudo[]; cli: (id: string) => string; open: (id: string) => void; showClient: boolean };

function Thumb({ c }: { c: Conteudo }) {
  const n = c.midias?.length ?? 0;
  if (!n) return null;
  const Icon = c.midias!.some((m) => m.tipo === "video") ? Film : Images;
  return <span className="inline-flex items-center gap-0.5 text-[11px] text-muted-foreground"><Icon size={11} strokeWidth={1.6} />{n > 1 ? n : ""}</span>;
}

/* Miniaturas sob demanda: URLs assinadas, com cache e sem tornar o bucket público. */
function CardArtwork({ c, onPreview }: { c: Conteudo; onPreview: (c: Conteudo) => void }) {
  const medias = [...(c.midias ?? [])].sort((a, b) => a.ordem - b.ordem);
  const firstImage = medias.find((m) => m.tipo === "imagem");
  const first = firstImage ?? medias[0];
  const { data: url } = useQuery({
    queryKey: ["content-card-art", first?.id, first?.storage_path],
    queryFn: () => signedUrl("midias-conteudo", first!.storage_path),
    enabled: !!first,
    staleTime: 45 * 60 * 1000,
    retry: 1,
  });
  if (!first) return null;
  return (
    <button type="button" aria-label={`Visualizar arte de ${c.titulo || "conteúdo"}`} title="Abrir prévia das artes"
      onPointerDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); onPreview(c); }}
      className="group/art relative mb-2 block w-full overflow-hidden rounded-md border border-border bg-muted/40 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <div className="flex aspect-[4/5] max-h-56 w-full items-center justify-center overflow-hidden">
        {first.tipo === "imagem" && url ? (
          <img src={url} alt={`Arte de ${c.titulo || "conteúdo"}`} loading="lazy" className="h-full w-full object-contain" />
        ) : first.tipo === "video" && url ? (
          <video
            key={first.id}
            src={url}
            muted
            playsInline
            preload="auto"
            aria-label={`Prévia do vídeo de ${c.titulo || "conteúdo"}`}
            onLoadedMetadata={(e) => {
              const video = e.currentTarget;
              if (Number.isFinite(video.duration) && video.duration > 0.1) {
                video.currentTime = 0.1;
              }
            }}
            className="pointer-events-none h-full w-full object-contain"
          />
        ) : (
          <span className="flex flex-col items-center gap-1.5 text-xs text-muted-foreground">
            {first.tipo === "video" ? <Film size={24} /> : <Images size={24} />}
            Carregando mídia…
          </span>
        )}
      </div>
      <span className="absolute bottom-1.5 right-1.5 rounded bg-background/90 px-2 py-1 text-[11px] font-medium text-foreground shadow-sm">{medias.length > 1 ? `${medias.length} mídias · ` : ""}Ampliar</span>
    </button>
  );
}

function MediaPreview({ content, onClose }: { content: Conteudo | null; onClose: () => void }) {
  const medias = useMemo(() => [...(content?.midias ?? [])].sort((a, b) => a.ordem - b.ordem), [content]);
  const [index, setIndex] = useState(0);
  const touchStart = useRef<number | null>(null);
  const { data: urls = [], isLoading } = useQuery({
    queryKey: ["content-art-preview", content?.id, medias.map((m) => `${m.id}:${m.storage_path}`).join("|")],
    queryFn: () => Promise.all(medias.map((m) => signedUrl("midias-conteudo", m.storage_path))),
    enabled: !!content && medias.length > 0,
    staleTime: 45 * 60 * 1000,
  });
  const at = Math.min(index, Math.max(0, medias.length - 1));
  const selected = medias[at];
  const go = (delta: number) => setIndex((n) => Math.max(0, Math.min(medias.length - 1, n + delta)));
  return (
    <Dialog open={!!content} onOpenChange={(open) => { if (!open) { onClose(); setIndex(0); } }}>
      <DialogContent className="flex max-h-[95dvh] w-[calc(100vw-1rem)] max-w-3xl flex-col gap-3 overflow-hidden p-3 sm:p-5">
        <DialogHeader className="pr-8"><DialogTitle className="line-clamp-2 text-sm sm:text-base">{content?.titulo || "Prévia da arte"}</DialogTitle><DialogDescription>Visualização da produção · {medias.length ? `${at + 1} de ${medias.length}` : "sem mídia"}</DialogDescription></DialogHeader>
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden rounded-lg bg-muted/50"
          onTouchStart={(e) => { touchStart.current = e.touches[0]?.clientX ?? null; }}
          onTouchEnd={(e) => { if (touchStart.current === null) return; const delta = (e.changedTouches[0]?.clientX ?? touchStart.current) - touchStart.current; if (Math.abs(delta) > 45) go(delta < 0 ? 1 : -1); touchStart.current = null; }}>
          {isLoading ? <p className="p-10 text-sm text-muted-foreground">Carregando prévia…</p> : selected && urls[at] ? (
            selected.tipo === "video" ? <video key={selected.id} src={urls[at]} controls playsInline className="max-h-[68dvh] w-full object-contain" /> :
            <img src={urls[at]} alt={`Arte ${at + 1} de ${medias.length}`} className="max-h-[68dvh] max-w-full object-contain" />
          ) : <p className="p-10 text-sm text-muted-foreground">Não foi possível carregar esta mídia.</p>}
          {at > 0 && <button type="button" aria-label="Imagem anterior" onClick={() => go(-1)} className="absolute left-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md"><ChevronLeft size={24} /></button>}
          {at < medias.length - 1 && <button type="button" aria-label="Próxima imagem" onClick={() => go(1)} className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-background/90 shadow-md"><ChevronRight size={24} /></button>}
        </div>
        {medias.length > 1 && <div className="flex items-center justify-center gap-3"><button type="button" onClick={() => go(-1)} disabled={at === 0} className="rounded border px-3 py-2 text-xs disabled:opacity-40">Anterior</button><span className="text-xs text-muted-foreground">{at + 1} / {medias.length} · Deslize para navegar</span><button type="button" onClick={() => go(1)} disabled={at === medias.length - 1} className="rounded border px-3 py-2 text-xs disabled:opacity-40">Próxima</button></div>}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Fila operacional baseada nas duas aprovações ---------- */
const MINHA_FILA_GRUPOS: { id: MinhaFilaEtapa; titulo: string; descricao: string }[] = [
  { id: "ajustar_ideia", titulo: "Ajustar ideia", descricao: "Cliente pediu mudanças antes da produção" },
  { id: "produzir", titulo: "Produzir arte e legenda", descricao: "Ideia aprovada: completar a produção e reenviar" },
  { id: "ajustar_producao", titulo: "Ajustar arte ou legenda", descricao: "Correções solicitadas na produção final" },
  { id: "agendar", titulo: "Pronto para agendar", descricao: "Arte e legenda aprovadas pelo cliente" },
  { id: "aguardando_cliente", titulo: "Aguardando cliente", descricao: "Ideia ou produção enviada para aprovação" },
];

function MinhaFilaView({ items, cli, open, showClient }: ViewProps) {
  const grupos = MINHA_FILA_GRUPOS.map((g) => ({ ...g, conteudos: items.filter((c) => etapaMinhaFila(c) === g.id).sort(byOrdem) }));
  const pendencias = grupos.filter((g) => g.id !== "aguardando_cliente").reduce((sum, g) => sum + g.conteudos.length, 0);
  return (
    <section className="space-y-4" aria-label="Minha fila de trabalho">
      <div className="flex items-center gap-2"><ListTodo size={18} /><h2 className="font-semibold">Minha fila de trabalho</h2><span className="text-[12px] text-muted-foreground">{pendencias} pendência(s) minhas · todos os clientes filtrados</span></div>
      <div className="grid gap-4 lg:grid-cols-2">
        {grupos.map((g) => (
          <section key={g.id} className="min-w-0 rounded-lg border border-border bg-card">
            <div className="border-b border-border px-4 py-3"><div className="flex justify-between gap-2 text-sm font-semibold"><h3>{g.titulo}</h3><span>{g.conteudos.length}</span></div><p className="text-[12px] text-muted-foreground">{g.descricao}</p></div>
            <div className="divide-y divide-border">
              {g.conteudos.length ? g.conteudos.map((c) => (
                <button key={c.id} onClick={() => open(c.id)} className="flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-accent/50">
                  <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium">{c.titulo || "Sem título"}</span><span className="block truncate text-[12px] text-muted-foreground">{showClient ? `${cli(c.cliente_id)} · ` : ""}{[c.canal, c.formato, fmtShort(c.data_prevista)].filter(Boolean).join(" · ")}</span></span>
                  <ChevronRight size={15} className="shrink-0 text-muted-foreground" />
                </button>
              )) : <p className="px-4 py-5 text-[12px] text-muted-foreground">Nenhum conteúdo nesta etapa.</p>}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

/* ---------- Calendário (Mês | Semana) ---------- */
function CalendarView({ items, cli, open, showClient, initialMonth }: ViewProps & { initialMonth?: string }) {
  const [mode, setMode] = useState<"mes" | "semana">("mes");
  const [ref, setRef] = useState(() => (initialMonth ? _pl(`${initialMonth}-01`) : new Date(new Date().setHours(0, 0, 0, 0))));
  const byDay = useMemo(() => {
    const m = new Map<string, Conteudo[]>();
    for (const c of items) if (c.data_prevista) { const k = c.data_prevista.slice(0, 10); m.set(k, [...(m.get(k) ?? []), c]); }
    return m;
  }, [items]);
  const semData = items.filter((c) => !c.data_prevista);

  const days: Date[] = [];
  if (mode === "mes") {
    const first = new Date(ref.getFullYear(), ref.getMonth(), 1);
    const start = new Date(first); start.setDate(1 - ((first.getDay() + 6) % 7));
    for (let i = 0; i < 42; i++) days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  } else {
    const start = new Date(ref); start.setDate(ref.getDate() - ((ref.getDay() + 6) % 7));
    for (let i = 0; i < 7; i++) days.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  const shift = (d: number) => setRef(mode === "mes" ? new Date(ref.getFullYear(), ref.getMonth() + d, 1) : new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + 7 * d));
  const today = isoDay(new Date());
  const title = mode === "mes"
    ? ref.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })
    : `${days[0].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })} – ${days[6].toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}`;

  const Chip = ({ c }: { c: Conteudo }) => (
    <button onClick={() => open(c.id)} className={cn("block w-full rounded border border-border bg-card px-1.5 py-1 text-left hover:border-foreground/30", isLate(c) && "border-l-2 border-l-destructive")}>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", DOT[c.status])} />
        <span className="truncate">{showClient ? cli(c.cliente_id) : c.canal ?? ""}</span>
      </div>
      <div className="truncate text-[12px] text-foreground">{c.titulo || "Sem título"}</div>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground"><span className="truncate">{[showClient ? c.canal : null, c.formato].filter(Boolean).join(" · ")}</span><Thumb c={c} /></div>
    </button>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <button className={btn} onClick={() => shift(-1)} aria-label="Anterior"><ChevronLeft size={14} /></button>
        <span className="min-w-40 text-center text-sm font-medium capitalize text-foreground">{title}</span>
        <button className={btn} onClick={() => shift(1)} aria-label="Próximo"><ChevronRight size={14} /></button>
        <button className={btnGhost} onClick={() => setRef(new Date(new Date().setHours(0, 0, 0, 0)))}>Hoje</button>
        <div className="ml-auto flex rounded-md border border-border bg-card p-0.5">
          {(["mes", "semana"] as const).map((m) => <button key={m} onClick={() => setMode(m)} className={cn("rounded px-3 py-1 text-[13px]", mode === m ? "bg-secondary font-medium text-foreground" : "text-muted-foreground")}>{m === "mes" ? "Mês" : "Semana"}</button>)}
        </div>
      </div>
      <div className="hidden flex-wrap gap-3 text-[11px] text-muted-foreground sm:flex">
        {WORKFLOW.map((s) => <span key={s} className="inline-flex items-center gap-1"><span className={cn("h-1.5 w-1.5 rounded-full", DOT[s])} />{CONTENT_STATUS_LABEL[s]}</span>)}
      </div>

      {/* Desktop grid */}
      <div className="hidden overflow-hidden rounded-lg border border-border bg-card md:block">
        <div className="grid grid-cols-7 border-b border-border text-[12px] text-muted-foreground">
          {["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"].map((d) => <div key={d} className="px-2 py-2">{d}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d) => {
            const k = isoDay(d); const list = byDay.get(k) ?? [];
            const out = mode === "mes" && d.getMonth() !== ref.getMonth();
            const max = mode === "mes" ? 3 : 50;
            return (
              <div key={k} className={cn("space-y-1 border-b border-r border-border p-1.5 [&:nth-child(7n)]:border-r-0", mode === "mes" ? "min-h-[118px]" : "min-h-[420px]", out && "bg-muted/30")}>
                <div className={cn("px-0.5 text-[12px]", k === today ? "font-semibold text-primary" : out ? "text-text-tertiary" : "text-muted-foreground")}>{d.getDate()}</div>
                {list.slice(0, max).map((c) => <Chip key={c.id} c={c} />)}
                {list.length > max && <button onClick={() => { setMode("semana"); setRef(d); }} className="px-1 text-[11px] text-muted-foreground hover:text-foreground">+{list.length - max} mais</button>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile: agenda por dia */}
      <div className="space-y-3 md:hidden">
        {days.filter((d) => (mode === "semana" || d.getMonth() === ref.getMonth()) && byDay.has(isoDay(d))).map((d) => (
          <div key={isoDay(d)}>
            <div className="mb-1 text-[12px] font-medium capitalize text-muted-foreground">{d.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short" })}</div>
            <div className="space-y-1">{byDay.get(isoDay(d))!.map((c) => <Chip key={c.id} c={c} />)}</div>
          </div>
        ))}
        {!days.some((d) => (mode === "semana" || d.getMonth() === ref.getMonth()) && byDay.has(isoDay(d))) && <p className="py-6 text-center text-sm text-muted-foreground">Nenhum conteúdo neste período.</p>}
      </div>

      {semData.length > 0 && (
        <div className="rounded-lg border border-border bg-card p-3">
          <div className="mb-2 text-[12px] text-muted-foreground">Sem data definida ({semData.length})</div>
          <div className="grid gap-1 sm:grid-cols-3 lg:grid-cols-5">{semData.map((c) => <Chip key={c.id} c={c} />)}</div>
        </div>
      )}
    </div>
  );
}

const DOT: Record<ContentStatus, string> = {
  ideia: "bg-muted-foreground/40", planejado: "bg-muted-foreground/50", em_producao: "bg-info", revisao_interna: "bg-primary",
  com_cliente: "bg-warning", alteracao_solicitada: "bg-destructive", aprovado: "bg-success", agendado: "bg-success", publicado: "bg-foreground/60",
};

/* ---------- Produção (Kanban no desktop, etapa única no mobile) ---------- */
function ProdCard({ c, cli, showClient, handle, preview }: { c: Conteudo; cli: (id: string) => string; showClient: boolean; handle?: React.HTMLAttributes<HTMLButtonElement>; preview?: (c: Conteudo) => void }) {
  return (
    <div className={cn("rounded-md border border-border bg-card p-2.5 hover:border-foreground/30", isLate(c) && "border-l-2 border-l-destructive")}>
      {preview && <CardArtwork c={c} onPreview={preview} />}
      <div className="flex items-start gap-1.5">
        <div className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-foreground">{c.titulo || "Sem título"}</div>
        {handle && <button type="button" aria-label="Arrastar para reordenar" onClick={(e) => e.stopPropagation()} className="-m-1 shrink-0 cursor-grab touch-none rounded p-1.5 text-muted-foreground hover:bg-muted active:cursor-grabbing" {...handle}><GripVertical size={14} /></button>}
      </div>
      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
        {showClient && <span className="truncate">{cli(c.cliente_id)}</span>}
        <span className="truncate">{[c.canal, c.formato].filter(Boolean).join(" · ")}</span>
      </div>
      <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className={isLate(c) ? "text-destructive" : ""}>{fmtShort(c.data_prevista)}</span><Thumb c={c} />
      </div>
    </div>
  );
}

function SortableProd({ c, cli, open, showClient, preview }: { c: Conteudo; cli: (id: string) => string; open: (id: string) => void; showClient: boolean; preview: (c: Conteudo) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: c.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.35 : 1 }} {...attributes}
      role="button" tabIndex={0} onClick={() => open(c.id)} onKeyDown={(e) => { if (e.key === "Enter") open(c.id); }} className="cursor-pointer">
      <ProdCard c={c} cli={cli} showClient={showClient} preview={preview} handle={listeners as unknown as React.HTMLAttributes<HTMLButtonElement>} />
    </div>
  );
}

function ProdColumn({ s, count, highlight, children }: { s: ContentStatus; count: number; highlight: boolean; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: `col:${s}` });
  return (
    <div ref={setNodeRef} className={cn("flex w-60 shrink-0 flex-col rounded-lg p-2 ring-1 transition-colors", isOver || highlight ? "bg-accent ring-foreground/20" : "bg-muted/40 ring-transparent")}>
      <div className="mb-2 flex items-center justify-between px-1 text-[12px] font-medium text-muted-foreground">
        <span>{CONTENT_STATUS_LABEL[s]}</span><span>{count}</span>
      </div>
      <div className="min-h-24 flex-1 space-y-2">{children}</div>
    </div>
  );
}

function ProductionView({ items, cli, open, showClient, preview }: ViewProps & { preview: (c: Conteudo) => void }) {
  const a = useContentActions();
  const qc = useQueryClient();
  const [mobileStatus, setMobileStatus] = useState<ContentStatus>("em_producao");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overCol, setOverCol] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 6 } }),
  );
  const col = (s: string) => items.filter((c) => c.status === s).sort(byOrdem);
  const colOf = (overId: string) => (overId.startsWith("col:") ? overId.slice(4) : items.find((c) => c.id === overId)?.status ?? null);

  const onEnd = async (e: DragEndEvent) => {
    setDragId(null); setOverCol(null);
    if (!e.over) return;
    const id = String(e.active.id); const overId = String(e.over.id);
    const me = items.find((c) => c.id === id); const to = colOf(overId);
    if (!me || !to || (overId === id)) return;
    const check = contentDragCheck(me.status, to);
    if (!check.ok) { toast.error(check.reason); return; }
    const list = col(to);
    const idx = overId.startsWith("col:") ? list.filter((c) => c.id !== id).length : list.findIndex((c) => c.id === overId);
    const patch: Partial<Conteudo> = { ordem: ordemForDrop(list, id, idx < 0 ? list.length : idx) };
    if (to !== me.status) patch.status = to as ContentStatus;
    // otimista: atualiza o cache e grava só o card movido
    qc.setQueriesData<Conteudo[]>({ queryKey: ["conteudos"] }, (old) => old?.map((c) => (c.id === id ? { ...c, ...patch } : c)));
    if (!(await a.update(id, patch))) {
      // Restaura apenas o card movido; não sobrescreve alterações em outros cards.
      qc.setQueriesData<Conteudo[]>({ queryKey: ["conteudos"] }, (old) => old?.map((c) => (c.id === id ? { ...c, status: me.status, ordem: me.ordem } : c)));
      a.refresh();
    }
  };
  const dragging = dragId ? items.find((c) => c.id === dragId) : null;

  return (
    <DndContext sensors={sensors} collisionDetection={kanbanCollision}
      onDragStart={(e) => setDragId(String(e.active.id))}
      onDragOver={(e) => setOverCol(e.over ? colOf(String(e.over.id)) : null)}
      onDragEnd={onEnd} onDragCancel={() => { setDragId(null); setOverCol(null); }}>
      <div className="hidden gap-3 overflow-x-auto pb-2 md:flex">
        {WORKFLOW.map((s) => {
          const list = col(s);
          return (
            <SortableContext key={s} items={list.map((c) => c.id)} strategy={verticalListSortingStrategy}>
              <ProdColumn s={s} count={list.length} highlight={!!dragId && overCol === s}>
                {list.map((c) => <SortableProd key={c.id} c={c} cli={cli} open={open} showClient={showClient} preview={preview} />)}
              </ProdColumn>
            </SortableContext>
          );
        })}
      </div>
      <div className="md:hidden">
        <select value={mobileStatus} onChange={(e) => setMobileStatus(e.target.value as ContentStatus)} className={cn(inputCls, "mb-3")} aria-label="Etapa">
          {WORKFLOW.map((s) => <option key={s} value={s}>{CONTENT_STATUS_LABEL[s]} ({items.filter((c) => c.status === s).length})</option>)}
        </select>
        <SortableContext items={col(mobileStatus).map((c) => c.id)} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {col(mobileStatus).map((c) => (
              <div key={c.id} className="space-y-1.5">
                <SortableProd c={c} cli={cli} open={open} showClient={showClient} preview={preview} />
                <select value={c.status} onChange={(e) => {
                  const to = e.target.value as ContentStatus; const ck = contentDragCheck(c.status, to);
                  if (!ck.ok) { toast.error(ck.reason); return; }
                  void a.update(c.id, { status: to, ordem: ordemForDrop(col(to), c.id, col(to).length) });
                }} className={cn(inputCls, "h-8 py-1 text-[12px]")} aria-label="Mover para">
                  {WORKFLOW.map((s) => <option key={s} value={s} disabled={!contentDragCheck(c.status, s).ok}>Mover para: {CONTENT_STATUS_LABEL[s]}</option>)}
                </select>
              </div>
            ))}
            {!items.some((c) => c.status === mobileStatus) && <p className="py-6 text-center text-sm text-muted-foreground">Nada nesta etapa.</p>}
          </div>
        </SortableContext>
      </div>
      <DragOverlay dropAnimation={null}>{dragging ? <div className="w-60 rotate-1 shadow-lg"><ProdCard c={dragging} cli={cli} showClient={showClient} /></div> : null}</DragOverlay>
    </DndContext>
  );
}

/* ---------- Lista simples ---------- */
function ListView({ items, cli, open, showClient, empty }: ViewProps & { empty: string }) {
  if (!items.length) return <div className="rounded-lg border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">{empty}</div>;
  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-card">
      {items.map((c) => (
        <button key={c.id} onClick={() => open(c.id)} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-accent/50">
          <span className="w-16 shrink-0 text-[13px] text-muted-foreground">{fmtShort(c.data_prevista)}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-foreground">{c.titulo || "Sem título"}</span>
          {showClient && <span className="hidden truncate text-[13px] text-muted-foreground sm:inline">{cli(c.cliente_id)}</span>}
          <span className="hidden text-[13px] text-muted-foreground md:inline">{[c.canal, c.formato].filter(Boolean).join(" · ")}</span>
          <span className="text-[12px] text-muted-foreground">V{c.versao_atual}</span>
          <StatusBadge variant={CONTENT_STATUS_VARIANT[c.status]}>{CONTENT_STATUS_LABEL[c.status]}</StatusBadge>
        </button>
      ))}
    </div>
  );
}

/* ---------- Ideias (backlog) ---------- */
function IdeasView({ items, cli, open, showClient }: ViewProps) {
  const a = useContentActions();
  if (!items.length) return <div className="rounded-lg border border-border bg-card px-5 py-10 text-center text-sm text-muted-foreground">Nenhuma ideia registrada. Use “Ideia” para anotar rapidamente.</div>;
  return (
    <div className="divide-y divide-border rounded-lg border border-border bg-card">
      {items.map((c) => (
        <div key={c.id} className="flex items-center gap-3 px-5 py-3">
          <Lightbulb size={15} strokeWidth={1.6} className="shrink-0 text-muted-foreground" />
          <button onClick={() => open(c.id)} className="min-w-0 flex-1 text-left">
            <div className="truncate text-sm text-foreground">{c.titulo || "Sem título"}</div>
            {showClient && <div className="text-[12px] text-muted-foreground">{cli(c.cliente_id)}</div>}
          </button>
          <button className={btn} onClick={() => a.update(c.id, { status: "planejado", origem: "ideia" })}>Transformar em conteúdo</button>
        </div>
      ))}
    </div>
  );
}

/* ---------- Criação rápida ---------- */
function NewContentDialog({ mode, onClose, clienteId, mes, clientes, onCreated }: {
  mode: null | "conteudo" | "ideia"; onClose: () => void; clienteId?: string; mes?: string; clientes: { id: string; nome: string }[]; onCreated: (id: string | null) => void;
}) {
  const a = useContentActions();
  const blank = { cliente_id: clienteId ?? "", titulo: "", data_prevista: "", canal: "Instagram", formato: "", obs: "" };
  const [f, setF] = useState(blank);
  const ideia = mode === "ideia";
  const submit = async () => {
    const id = await a.create({
      cliente_id: f.cliente_id, titulo: f.titulo, status: ideia ? "ideia" : "planejado", origem: ideia ? "ideia" : "avulso",
      data_prevista: f.data_prevista || null, canal: ideia ? null : f.canal || null, formato: f.formato || null,
      // competência: o mês selecionado no cliente; senão o mês da data prevista; senão o default do banco (mês atual)
      ...(mes ? { pipeline_mes: `${mes}-01` } : f.data_prevista ? { pipeline_mes: `${f.data_prevista.slice(0, 7)}-01` } : {}),
    });
    if (id && f.obs.trim()) await (await import("@/lib/content")).cdb("conteudos_internos").insert({ conteudo_id: id, observacoes: f.obs.trim() });
    setF(blank); onCreated(ideia ? null : id);
  };
  return (
    <Dialog open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{ideia ? "Nova ideia" : "Novo conteúdo"}</DialogTitle>
          <DialogDescription>{mes ? `Competência ${monthLabel(mes)}. ` : ""}{ideia ? "Registre rápido; complete depois." : "A data prevista pode ser de outro mês. Os demais campos ficam no detalhe."}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2.5">
          {!clienteId && <select value={f.cliente_id} onChange={(e) => setF({ ...f, cliente_id: e.target.value })} className={inputCls} aria-label="Cliente"><option value="">Cliente</option>{clientes.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select>}
          <input autoFocus value={f.titulo} onChange={(e) => setF({ ...f, titulo: e.target.value })} placeholder={ideia ? "Qual é a ideia?" : "Título interno"} className={inputCls} />
          {ideia ? (
            <textarea value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} rows={3} placeholder="Observação (opcional)" className={inputCls} />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={f.data_prevista} onChange={(e) => setF({ ...f, data_prevista: e.target.value })} className={cn(inputCls, "col-span-2")} aria-label="Data prevista" />
              <select value={f.canal} onChange={(e) => setF({ ...f, canal: e.target.value })} className={inputCls} aria-label="Canal">{CANAIS.map((x) => <option key={x}>{x}</option>)}</select>
              <select value={f.formato} onChange={(e) => setF({ ...f, formato: e.target.value })} className={inputCls} aria-label="Formato"><option value="">Formato</option>{FORMATOS.map((x) => <option key={x}>{x}</option>)}</select>
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button className={btn} onClick={onClose}>Cancelar</button>
          <button className={btnPrimary} disabled={!f.cliente_id || !f.titulo.trim()} onClick={submit}>{ideia ? "Salvar ideia" : "Criar"}</button>
        </div>
      </DialogContent>
    </Dialog>
  );
}



/* ---------- Resumo mensal (só na Produção de um cliente) ---------- */
function MonthSummary({ mes, setMes, items }: { mes: string; setMes: (v: string) => void; items: Conteudo[] }) {
  const w = items.filter((c) => c.status !== "ideia");
  const n = (ss: ContentStatus[]) => w.filter((c) => ss.includes(c.status)).length;
  const prontos = n(["aprovado", "agendado", "publicado"]);
  const stats: [string, number][] = [
    ["Conteúdos", w.length], ["Em produção", n(["planejado", "em_producao", "revisao_interna"])],
    ["Com o cliente", n(["com_cliente", "alteracao_solicitada"])], ["Aprovados", prontos],
  ];
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <MonthNav value={mes} onChange={setMes} />
        <span className="text-[12px] text-muted-foreground">Competência {monthLabel(mes)}{w.length ? ` · ${Math.round((prontos / w.length) * 100)}% aprovado` : ""}</span>
      </div>
      <div className="grid grid-cols-2 divide-border rounded-lg border border-border bg-card sm:grid-cols-4 sm:divide-x">
        {stats.map(([l, v]) => <div key={l} className="px-4 py-2.5"><div className="text-[12px] text-muted-foreground">{l}</div><div className="text-lg font-semibold text-foreground">{v}</div></div>)}
      </div>
    </div>
  );
}

/** Encerramento explícito: nunca arquiva automaticamente ao criar um mês posterior. */
function MonthlyCloseControls({ clienteId, mes, items }: { clienteId: string; mes: string; items: Conteudo[] }) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"close" | "reopen" | null>(null);
  const { data: close, isLoading, error } = useQuery({
    queryKey: ["fechamento-mensal", clienteId, mes],
    queryFn: async () => {
      const { data, error } = await supabase.from("fechamentos_mensais" as never).select("status, fechado_em").eq("cliente_id", clienteId).eq("mes", `${mes}-01`).maybeSingle();
      if (error) throw error;
      return data as { status: string; fechado_em: string | null } | null;
    },
  });
  const ativos = items.filter(c => c.status !== "ideia");
  const pendentes = ativos.filter(c => c.status !== "publicado");
  const naoInstalado = !!error && /42P01|PGRST205|could not find the table|does not exist/i.test(`${(error as { code?: string }).code ?? ""} ${error.message}`);
  const fechado = close?.status === "fechado";
  const canClose = ativos.length > 0 && pendentes.length === 0;
  const submit = async () => {
    if (!confirm || busy) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("alterar_fechamento_mensal" as never, {
        _cliente_id: clienteId, _mes: `${mes}-01`, _fechar: confirm === "close",
      } as never);
      if (error) throw error;
      toast.success(confirm === "close" ? "Mês encerrado. O portal mostrará este cronograma no histórico." : "Mês reaberto. O cronograma voltou aos planejamentos disponíveis.");
      await qc.invalidateQueries({ queryKey: ["fechamento-mensal", clienteId, mes] });
      await qc.invalidateQueries({ queryKey: ["cronogramas", clienteId] });
      setConfirm(null);
    } catch (err) { toast.error(err instanceof Error ? err.message : "Não foi possível atualizar o fechamento."); }
    finally { setBusy(false); }
  };
  return <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-3">
    <div className="space-y-1"><div className="text-sm font-medium">Fechamento de {monthLabel(mes)}</div>
      <p className="text-xs text-muted-foreground">{isLoading ? "Verificando…" : naoInstalado ? "Fechamento mensal ainda não instalado no banco — aguardando autorização da atualização." : error ? "Falha ao consultar fechamento" : fechado ? "Mês fechado e arquivado no portal" : `${ativos.filter(c => c.status === "publicado").length}/${ativos.length} publicações concluídas · ${pendentes.length} pendente(s)`}</p>
    </div>
    <button className={btn} disabled={busy || isLoading || !!error || (!fechado && !canClose)} onClick={() => setConfirm(fechado ? "reopen" : "close")}>{fechado ? "Reabrir mês" : "Concluir mês"}</button>
    <Dialog open={!!confirm} onOpenChange={(open) => !open && !busy && setConfirm(null)}><DialogContent><DialogHeader><DialogTitle>{confirm === "close" ? `Concluir ${monthLabel(mes)}?` : `Reabrir ${monthLabel(mes)}?`}</DialogTitle><DialogDescription>O histórico será mantido. {confirm === "close" ? "Somente meses com todos os conteúdos publicados podem ser encerrados. O cronograma continuará acessível no histórico do cliente." : "O cronograma voltará a aparecer entre os planejamentos em andamento no portal."}</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><button className={btn} disabled={busy} onClick={() => setConfirm(null)}>Cancelar</button><button className={btnPrimary} disabled={busy} onClick={() => void submit()}>{busy ? "Salvando…" : "Confirmar"}</button></div></DialogContent></Dialog>
  </div>;
}
