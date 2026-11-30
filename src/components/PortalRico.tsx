import { useQuery } from "@tanstack/react-query";
import { useClientContents } from "@/components/portal/PortalConteudosEditoriais";
import { supabase } from "@/integrations/supabase/client";
import { cdb, monthKey, monthLabel } from "@/lib/content";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Video,
  Headphones,
  FileText,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  Play,
  Pause,
  Instagram,
  FolderOpen,
  Archive,
  LockKeyhole,
  CheckCircle2,
  Circle,
  ExternalLink,
  Link2,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { VisuallyHidden } from "@radix-ui/react-visually-hidden";

/* ---------- design tokens (Notion-like, mesmo do Painel360) ---------- */
const C = {
  dark: "var(--primary)",
  mid: "var(--muted-foreground)",
  gold: "var(--muted-foreground)",
  beige: "var(--border)",
  beigeLight: "var(--secondary)",
  bg: "var(--background)",
  text: "var(--foreground)",
  textMid: "var(--muted-foreground)",
  textMuted: "var(--muted-foreground)",
};
const SHADOW = "var(--shadow-card)";

/* ---------- tipos ---------- */
export type Fase = { id: number; nome: string; descricao: string | null };
export type Topico = { id: string; fase_id: number; nome: string; ordem: number };
export type ConteudoTipo = "video" | "audio" | "documento" | "link";
export type Conteudo = { 
  id: string; 
  topico_id: string; 
  tipo: ConteudoTipo; 
  titulo: string | null; 
  url: string | null;
  descricao?: string | null;
  fase_id?: number;
  topicos_fase?: { nome: string } | null;
  storage_path?: string | null;
  storage_bucket?: string | null;
  ordem?: number;

};
export type ClientePortal = {
  id: string;
  nome: string;
  plano: string | null;
  status?: string | null;
  status_cadastro?: string | null;
};

/* ---------- conteúdo fixo (mesmo do design original do portal) ---------- */
const ETAPAS_TIMELINE = [
  { fase: 1, nome: "Onboarding & Alinhamento Base", desc: "Assinatura do contrato, liberação de acessos no cofre e alinhamento inicial.", subitens: ["Contrato", "Cofre", "Briefing", "Onboarding"], ativa: true },
  { fase: 2, nome: "Diagnóstico de Perfil & Análise de Concorrentes", desc: "Investigação profunda do seu mercado, auditoria de Instagram e mapeamento.", subitens: ["Diagnóstico de Perfil", "Análise de Concorrentes"], ativa: false },
  { fase: 3, nome: "Universo Visual & Identidade Verbal", desc: "Definição da estética da sua marca pessoal (cores, tipografias, fotos premium) e tom de voz.", subitens: ["Estética", "Tom de Voz", "Drive"], ativa: false },
  { fase: 4, nome: "Estratégia de Conteúdo & Funil de Vendas", desc: "Criação do seu primeiro cronograma oficial de postagens estruturado para gerar desejo.", subitens: ["Cronograma 1", "Funil de Vendas"], ativa: false },
  { fase: 5, nome: "Produção, Gravações & Aprovação", desc: "Envio de roteiros rápidos, edição impecável por nossa conta e validação final.", subitens: ["Roteiros", "Edição", "Vídeos"], ativa: false },
  { fase: 6, nome: "Análise de Métricas & Próximo Ciclo", desc: "Reunião mensal de fechamento. Analisamos o crescimento e desenhamos o próximo mês.", subitens: ["Reunião 1", "Apresentação"], ativa: false },
];

const BLOQUEADORES = [
  { n: 1, t: "Panfletagem digital", sub: "Excesso de posts de venda direta", por: "O algoritmo penaliza perfis que só vendem. Sem entregar valor, o feed perde alcance e o público se desconecta — vira ruído comercial." },
  { n: 2, t: "Uso de linguagem muito técnica", sub: "Explicar termos clínicos sem traduzir para benefícios reais", por: "O cliente não compra procedimento, compra transformação. Termos técnicos afastam quem ainda não entende o que precisa." },
  { n: 3, t: "Perfil 'fantasma'", sub: "Falta de humanização e bastidores reais nos stories", por: "Sem rosto, sem voz e sem rotina, o perfil vira catálogo. A conexão humana é o que gera desejo e confiança para agendar." },
  { n: 4, t: "Falta de consistência e ritmo", sub: "Postagens instáveis e quebra de algoritmo", por: "O algoritmo recompensa frequência. Sumir por semanas zera o aquecimento da conta e força recomeçar do zero." },
  { n: 5, t: "Atração de público errado", sub: "Trends sem nexo ou puramente por curtidas vazias", por: "Viralizar com público que nunca vai te contratar infla vaidade, mas não gera agenda. Métrica que importa é qualificação." },
  { n: 6, t: "Link da bio quebrado ou complexo", sub: "Falta de canal direto facilitado para WhatsApp", por: "Cada clique a mais é um cliente perdido. Link direto, sem intermediários, é o que converte interesse em agendamento." },
];

const JORNADA = [
  { t: "Topo de Funil", s: "Atração · Público Frio", c: "var(--secondary)", fg: "var(--muted-foreground)" },
  { t: "Meio de Funil", s: "Conexão/Consideração · Público Morno", c: "#FFF3CD", fg: "#8A6914" },
  { t: "Base de Funil", s: "Conversão · Público Quente", c: "#FFE5D9", fg: "#A8431E" },
];

/* ---------- átomos visuais ---------- */
function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: C.textMid }}>
      {children}
    </div>
  );
}

function SectionLabel({ children }: { children: ReactNode }) {
  return (
    <div className="text-[11px] font-bold uppercase tracking-[0.18em] mb-2" style={{ color: C.mid }}>
      {children}
    </div>
  );
}

function TagBadge({ label }: { label: string }) {
  return (
    <span
      className="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
      style={{ background: C.beigeLight, color: C.mid, border: `1px solid ${C.beige}` }}
    >
      {label}
    </span>
  );
}

function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-[18px] p-5 sm:p-6 ${className}`} style={{ background: "#fff", boxShadow: SHADOW }}>
      {children}
    </div>
  );
}

/* ---------- Áudio player ---------- */
function AudioItem({
  id,
  title,
  desc,
  url,
  activeId,
  setActiveId,
}: {
  id: string;
  title: string;
  desc: string;
  url: string | null;
  activeId: string | null;
  setActiveId: (id: string | null) => void;
}) {
  const isPlaying = activeId === id;
  const [progress, setProgress] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.play().catch(() => {
        // autoplay pode ser bloqueado pelo navegador; usuário pode tentar de novo
        setActiveId(null);
      });
    } else {
      audio.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    if (!isPlaying) setProgress(0);
  }, [isPlaying]);

  const handleTimeUpdate = () => {
    const audio = audioRef.current;
    if (!audio || !audio.duration) return;
    setProgress((audio.currentTime / audio.duration) * 100);
  };

  const handleEnded = () => {
    setProgress(0);
    setActiveId(null);
  };

  return (
    <div className="rounded-[14px] p-3 sm:p-4 flex items-center gap-3 sm:gap-4" style={{ background: "#fff", boxShadow: SHADOW }}>
      {url && (
        <audio
          ref={audioRef}
          src={url}
          preload="none"
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
        />
      )}
      <button
        type="button"
        disabled={!url}
        onClick={() => setActiveId(isPlaying ? null : id)}
        className="h-11 w-11 sm:h-12 sm:w-12 rounded-full flex items-center justify-center shrink-0 transition-transform hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ background: isPlaying ? "#333333" : C.dark, color: isPlaying ? "#FFFFFF" : "#fff" }}
        aria-label={isPlaying ? "Pausar" : "Reproduzir"}
      >
        {isPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
      </button>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between gap-2">
          <div className="font-semibold truncate text-sm" style={{ color: C.text }}>{title}</div>
        </div>
        {desc && <div className="text-[11px] sm:text-xs mt-0.5 mb-2 line-clamp-2" style={{ color: C.textMid }}>{desc}</div>}
        <div className="h-1.5 w-full rounded-full overflow-hidden" style={{ background: C.beigeLight }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${progress}%`, background: `linear-gradient(90deg, ${C.mid}, ${C.gold})` }} />
        </div>
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="shrink-0 text-[11px] font-semibold underline"
          style={{ color: C.mid }}
        >
          Abrir
        </a>
      ) : (
        <span
          className="shrink-0 text-[10px] font-bold uppercase tracking-wider rounded-full px-2.5 py-1"
          style={{ color: C.textMid, border: `1px solid ${C.beige}` }}
        >
          Pendente de upload
        </span>
      )}

    </div>
  );
}

function iconeConteudo(tipo: ConteudoTipo) {
  if (tipo === "video") return Video;
  if (tipo === "audio") return Headphones;
  return FileText;
}

function rotuloPadrao(tipo: ConteudoTipo) {
  if (tipo === "video") return "Assistir vídeo";
  if (tipo === "audio") return "Ouvir áudio";
  return "Ver documento";
}

function nomeDoArquivo(src: string | null | undefined): string | null {
  if (!src) return null;
  try {
    const u = new URL(src);
    const pathname = u.pathname;
    const last = pathname.split("/").pop();
    if (last && last.includes(".")) return decodeURIComponent(last);
  } catch {
    // não é URL — trata como path
    const last = src.split("/").pop();
    if (last && last.includes(".")) return decodeURIComponent(last);
  }
  return null;
}

/* ---------- Detecção de origem do vídeo → URL embed ---------- */
function toEmbedUrl(rawUrl: string): { kind: "iframe" | "video"; src: string } {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.replace(/^www\./, "");
    // YouTube
    if (host === "youtu.be") {
      return { kind: "iframe", src: `https://www.youtube.com/embed/${u.pathname.replace(/^\//, "")}` };
    }
    if (host.endsWith("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return { kind: "iframe", src: `https://www.youtube.com/embed/${v}` };
      const m = u.pathname.match(/^\/(embed|shorts)\/([^/]+)/);
      if (m) return { kind: "iframe", src: `https://www.youtube.com/embed/${m[2]}` };
    }
    // Loom
    if (host.endsWith("loom.com")) {
      const m = u.pathname.match(/\/(share|embed)\/([^/?]+)/);
      if (m) return { kind: "iframe", src: `https://www.loom.com/embed/${m[2]}` };
    }
    // Vimeo
    if (host.endsWith("vimeo.com")) {
      const m = u.pathname.match(/\/(\d+)/);
      if (m) return { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}` };
    }
    // Google Drive
    if (host.endsWith("drive.google.com")) {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      const id = m?.[1] || u.searchParams.get("id");
      if (id) return { kind: "iframe", src: `https://drive.google.com/file/d/${id}/preview` };
    }
  } catch {
    // não é URL válida — trata como arquivo direto
  }
  return { kind: "video", src: rawUrl };
}

/* ---------- Modal para vídeo/áudio inline ---------- */
function MediaModal({
  open,
  onOpenChange,
  tipo,
  url,
  titulo,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  tipo: "video" | "audio";
  url: string | null;
  titulo: string;
}) {
  if (!url) return null;
  const embed = tipo === "video" ? toEmbedUrl(url) : null;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl p-0 overflow-hidden bg-black border-0">
        <VisuallyHidden>
          <DialogTitle>{titulo}</DialogTitle>
        </VisuallyHidden>
        {tipo === "video" && embed?.kind === "iframe" && (
          <div className="relative w-full" style={{ aspectRatio: "16 / 9" }}>
            <iframe
              src={embed.src}
              title={titulo}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        )}
        {tipo === "video" && embed?.kind === "video" && (
          <video src={embed.src} controls autoPlay className="w-full h-auto max-h-[80vh] bg-black" />
        )}
        {tipo === "audio" && (
          <div className="bg-primary p-6 flex flex-col gap-3">
            <div className="text-sm font-semibold text-white truncate">{titulo}</div>
            <audio src={url} controls autoPlay className="w-full" />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ---------- Fase 4 · Cronogramas mensais (contagem a partir de conteudos.pipeline_mes; sem criar registros) ---------- */
function CronogramasMensais({ clienteId, onOpenMonth }: { clienteId: string; onOpenMonth?: (mes: string) => void }) {
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const copiarLink = async (mes: string) => {
    const url = `${window.location.origin}/meu-portal?tab=conteudos&mes=${encodeURIComponent(mes)}`;
    try {
      await navigator.clipboard.writeText(url);
      window.alert("Link do planejamento copiado com sucesso.");
    } catch {
      window.prompt("Copie o link do planejamento:", url);
    }
  };
  const { data: cronogramas = { contagens: {} as Record<string, number>, fechados: [] as string[] }, isLoading, isError } = useQuery({
    queryKey: ["cronogramas", clienteId],
    queryFn: async () => {
      // A lista de conteúdos é a fonte dos meses VISÍVEIS ao cliente.
      // Fechamento mensal é um sinal explícito, nunca inferido por mês posterior.
      const conteudos = await supabase.rpc("portal_conteudos" as never, { _cliente_id: clienteId } as never);
      if (conteudos.error) throw conteudos.error;
      const rows = ((conteudos.data ?? []) as unknown as { pipeline_mes: string | null; status: string }[]).filter((c) => c.status !== "ideia");
      const contagens: Record<string, number> = {};
      for (const item of rows) {
        if (!item.pipeline_mes) continue;
        const mes = item.pipeline_mes.slice(0, 7);
        contagens[mes] = (contagens[mes] ?? 0) + 1;
      }

      // Compatibilidade com ambientes em que a migration de fechamento ainda não foi aplicada.
      // Nesses ambientes, TODOS os meses disponibilizados ficam em andamento.
      // Não ocultar cronogramas por falta de tabela.
      const encerramentos = await supabase.from("fechamentos_mensais" as never)
        .select("mes").eq("cliente_id", clienteId).eq("status", "fechado");
      if (encerramentos.error) {
        const codigo = encerramentos.error.code;
        const mensagem = encerramentos.error.message ?? "";
        const tabelaAusente = codigo === "42P01" || codigo === "PGRST205"
          || /could not find the table.*fechamentos_mensais|relation.*fechamentos_mensais.*does not exist/i.test(mensagem);
        if (!tabelaAusente) throw encerramentos.error;
        return { contagens, fechados: [] as string[] };
      }
      return { contagens, fechados: ((encerramentos.data ?? []) as { mes: string }[]).map((r) => r.mes.slice(0, 7)) };
    },
    staleTime: 15_000,
  });
  const porMes = cronogramas.contagens;
  const fechados = new Set(cronogramas.fechados);
  const disponiveis = Object.keys(porMes).filter((mes) => porMes[mes] > 0).sort();
  const ativos = disponiveis.filter((mes) => !fechados.has(mes)).reverse();
  const historico = disponiveis.filter((mes) => fechados.has(mes)).reverse();
  const ultimo = ativos[0];
  const proximos = disponiveis.length
    ? Array.from({ length: 3 }, (_, i) => {
        const [ano, mes] = disponiveis[disponiveis.length - 1].split("-").map(Number);
        const d = new Date(ano, mes + i, 1);
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      })
    : [];
  return (
    <li className="space-y-3 rounded-xl border border-border bg-secondary/40 p-3 sm:p-4">
      <div className="text-sm font-semibold text-foreground">Cronogramas mensais</div>
      {isLoading ? <p className="text-xs text-muted-foreground">Carregando planejamentos…</p> : isError ? <p className="text-xs text-destructive">Não foi possível carregar os cronogramas. Atualize a página ou entre em contato com a agência.</p> : disponiveis.length ? (
        <>
          {ultimo && <div className="rounded-xl border border-border bg-card p-3">
            <div className="mb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Último planejamento disponível</div>
            <button type="button" disabled={!onOpenMonth} onClick={() => onOpenMonth?.(ultimo)} className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg p-2 text-left hover:bg-secondary disabled:cursor-default">
              <span className="font-semibold text-foreground">{monthLabel(ultimo)}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">{porMes[ultimo]} conteúdos <ChevronRight size={16}/></span>
            </button>
            <button type="button" onClick={() => void copiarLink(ultimo)} className="mt-2 inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary"><Link2 size={14}/> Copiar link deste planejamento</button>
          </div>}
          {ativos.length > 1 && <div className="rounded-lg border border-border bg-card p-3">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Outros planejamentos disponíveis</div>
            <div className="divide-y divide-border">{ativos.slice(1).map((mes) => <div key={mes} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-1 last:pb-1">
              <button type="button" disabled={!onOpenMonth} onClick={() => onOpenMonth?.(mes)} className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left hover:bg-secondary disabled:cursor-default">
                <span className="block text-sm font-medium text-foreground">{monthLabel(mes)}</span>
                <span className="block text-[11px] text-muted-foreground">{porMes[mes]} conteúdos</span>
              </button>
              <button type="button" onClick={() => void copiarLink(mes)} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary" aria-label={`Copiar link do planejamento de ${monthLabel(mes)}`}><Link2 size={14}/> Copiar link</button>
            </div>)}</div>
          </div>}
          {historico.length > 0 && <div className="rounded-lg border border-border bg-card">
            <button type="button" onClick={() => setHistoricoAberto((v) => !v)} aria-expanded={historicoAberto} className="flex w-full items-center gap-2 rounded-lg px-3 py-3 text-left text-sm">
              <Archive size={16} className="text-muted-foreground"/><span className="flex-1">Outros planejamentos ({historico.length})</span><ChevronDown size={16} className={historicoAberto ? "rotate-180" : ""}/>
            </button>
            {historicoAberto && <div className="divide-y divide-border border-t border-border p-2">{historico.map((mes) => <div key={mes} className="flex flex-wrap items-center justify-between gap-2 px-1 py-2">
              <button type="button" disabled={!onOpenMonth} onClick={() => onOpenMonth?.(mes)} className="min-w-0 flex-1 rounded-lg px-2 py-2 text-left hover:bg-secondary disabled:cursor-default">
                <span className="block text-xs font-medium text-foreground">{monthLabel(mes)}</span>
                <span className="block text-[11px] text-muted-foreground">{porMes[mes]} conteúdos · Finalizado</span>
              </button>
              <button type="button" onClick={() => void copiarLink(mes)} className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary" aria-label={`Copiar link do planejamento finalizado de ${monthLabel(mes)}`}><Link2 size={14}/> Copiar link</button>
            </div>)}</div>}
          </div>}
          <div className="space-y-2"><p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Próximos planejamentos</p>
            {proximos.filter((mes) => !disponiveis.includes(mes)).map((mes) => <div key={mes} className="flex items-center justify-between rounded-lg border border-border/60 px-3 py-2 text-xs text-muted-foreground"><span>{monthLabel(mes)}</span><span className="inline-flex items-center gap-1"><LockKeyhole size={12}/> Em breve</span></div>)}
          </div>
        </>
      ) : <p className="text-xs text-muted-foreground">Nenhum planejamento disponibilizado ainda.</p>}
    </li>
  );
}

/* ---------- Fase accordion ---------- */
function FaseAccordion({
  fase,
  nome,
  desc,
  topicos,
  conteudosPorTopico,
  ativa,
  open,
  onToggle,
  onOpenMedia,
  clienteId,
  onOpenMonth,
}: {
  clienteId?: string;
  onOpenMonth?: (mes: string) => void;
  fase: number;
  nome: string;
  desc: string;
  topicos: Topico[];
  conteudosPorTopico: Record<string, Conteudo[]>;
  ativa: boolean;
  open: boolean;
  onToggle: () => void;
  onOpenMedia: (c: Conteudo) => void;
}) {
  const count = useMemo(() => {
    return topicos.reduce((acc: number, t: Topico) => {
      const lista = conteudosPorTopico[t.id];
      return acc + (lista ? lista.length : 0);
    }, 0);
  }, [topicos, conteudosPorTopico]);

  return (
    <div className="rounded-[18px] overflow-hidden" style={{ background: "#fff", boxShadow: SHADOW }}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full p-4 sm:p-5 flex items-center gap-3 sm:gap-4 text-left transition-colors">
        <div
          className="h-10 w-10 sm:h-11 sm:w-11 rounded-full flex items-center justify-center shrink-0 text-sm font-extrabold"
          style={open ? { background: "#333333", color: "#FFFFFF" } : { background: C.beigeLight, color: C.dark }}
        >
          {fase}
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: ativa ? C.mid : C.textMid }}>
            Fase {fase} {ativa && "· Em andamento"}
          </div>
          <div className="font-extrabold mt-0.5 text-sm sm:text-base break-words" style={{ color: C.text }}>{nome}</div>
        </div>
        <span
          className="hidden sm:inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-bold"
          style={{ background: C.beigeLight, color: C.mid, border: `1px solid ${C.beige}` }}
        >
          {count} conteúdos
        </span>
        {open ? <ChevronDown size={18} style={{ color: C.textMid }} className="shrink-0" /> : <ChevronRight size={18} style={{ color: C.textMid }} className="shrink-0" />}
      </button>
      {open && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 sm:pl-[76px]">
          <p className="text-sm mb-3" style={{ color: C.textMid }}>{desc}</p>
          {topicos.length === 0 ? (
            <div className="text-sm italic" style={{ color: C.textMid }}>Nenhum tópico configurado nesta fase.</div>
          ) : (
            <ul className="space-y-2">
              {topicos.map((t) => {
                if (fase === 4 && /^cronograma/i.test(t.nome?.trim() ?? "") && clienteId)
                  return <CronogramasMensais key={t.id} clienteId={clienteId} onOpenMonth={onOpenMonth} />;
                const itens = conteudosPorTopico[t.id] || [];
                const temConteudo = itens.length > 0;
                return (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-3 rounded-[12px] p-2.5 sm:p-3 flex-wrap"
                    style={{ background: C.beigeLight, border: `1px solid ${C.beige}` }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {temConteudo ? (
                        <CheckCircle2 size={15} style={{ color: C.mid }} className="shrink-0" />
                      ) : (
                        <Circle size={15} style={{ color: C.textMuted }} className="shrink-0" />
                      )}
                      <span className="text-sm font-semibold truncate" style={{ color: C.text }}>{t.nome}</span>
                    </div>
                    {temConteudo ? (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {itens.map((c) => {
                          const Icon = iconeConteudo(c.tipo);
                          const isMedia = c.tipo === "video" || c.tipo === "audio";
                          const label =
                            c.tipo === "audio"
                              ? c.titulo || nomeDoArquivo(c.url) || nomeDoArquivo(c.storage_path) || "Áudio"
                              : c.titulo || rotuloPadrao(c.tipo);
                          if (isMedia && c.url) {
                            return (
                              <button
                                key={c.id}
                                type="button"
                                onClick={() => onOpenMedia(c)}
                                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold transition-transform hover:scale-[1.02]"
                                style={{ background: "#fff", color: C.mid, border: `1px solid ${C.beige}` }}
                              >
                                <Icon size={12} />
                                {label}
                                <Play size={11} />
                              </button>
                            );
                          }
                          return c.url ? (
                            <a
                              key={c.id}
                              href={c.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                              style={{ background: "#fff", color: C.mid, border: `1px solid ${C.beige}` }}
                            >
                              <Icon size={12} />
                              {label}
                              <ExternalLink size={11} />
                            </a>
                          ) : (
                            <span
                              key={c.id}
                              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
                              style={{ background: "#fff", color: C.textMuted, border: `1px solid ${C.beige}` }}
                            >
                              <Icon size={12} />
                              {label}
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <span
                        className="shrink-0 text-[10px] font-bold uppercase tracking-wider rounded-full px-2.5 py-1"
                        style={{ color: C.textMuted, border: `1px solid ${C.beige}` }}
                      >
                        Pendente
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- Bloqueador ---------- */
function BloqueadorCard({
  n, t, sub, por, open, onToggle,
}: { n: number; t: string; sub: string; por: string; open: boolean; onToggle: () => void }) {
  return (
    <div className="rounded-[18px] overflow-hidden" style={{ background: "#fff", boxShadow: SHADOW }}>
      <button type="button" onClick={onToggle} aria-expanded={open} className="w-full p-4 sm:p-5 flex items-center gap-3 sm:gap-4 text-left transition-colors">
        <div
          className="h-10 w-10 rounded-[12px] flex items-center justify-center shrink-0 text-sm font-extrabold"
          style={open ? { background: "#333333", color: "#FFFFFF" } : { background: C.beigeLight, color: C.dark }}
        >
          {n}
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-extrabold text-sm sm:text-base break-words" style={{ color: C.text }}>{t}</div>
          <div className="text-[11px] sm:text-xs mt-0.5 break-words" style={{ color: C.textMid }}>{sub}</div>
        </div>
        {open ? <ChevronDown size={18} style={{ color: C.textMid }} className="shrink-0" /> : <ChevronRight size={18} style={{ color: C.textMid }} className="shrink-0" />}
      </button>
      {open && (
        <div className="px-4 sm:px-5 pb-4 sm:pb-5 sm:pl-[72px]">
          <div className="text-[11px] font-bold uppercase tracking-[0.18em] mb-1" style={{ color: C.mid }}>Por que bloqueia</div>
          <p className="text-sm" style={{ color: C.text }}>{por}</p>
        </div>
      )}
    </div>
  );
}

/* ---------- Componente principal ---------- */
export function PortalRico({
  cliente,
  fases = [],
  topicos = [],
  conteudos = [],
  variant = "cliente",
  onOpenMonth,
}: {
  onOpenMonth?: (mes: string) => void;
  cliente: ClientePortal | null;
  fases: Fase[];
  topicos: Topico[];
  conteudos: Conteudo[];
  variant?: "admin" | "cliente";
}) {
  const [activeAudioId, setActiveAudioId] = useState<string | null>(null);
  const [openFase, setOpenFase] = useState<number | null>(null);
  const [openBloq, setOpenBloq] = useState<number | null>(null);
  const [mediaModal, setMediaModal] = useState<{ tipo: "video" | "audio"; url: string; titulo: string } | null>(null);
  const [welcomePlaying, setWelcomePlaying] = useState(false);
  const [guiaAberto, setGuiaAberto] = useState(false);
  const { data: aprovacoesVisiveis = [], isLoading: carregandoAprovacoes } = useClientContents(cliente?.id ?? "");
  const pendencias = aprovacoesVisiveis.filter((item) => {
    const ideiaAtual = item.ideias?.find((v) => v.numero === item.ideia_versao_atual) ?? item.ideias?.[0];
    const versaoAtual = item.versoes?.find((v) => v.numero === item.versao_atual) ?? item.versoes?.[0];
    const ideiaPendente = item.status_ideia === "aguardando" && !ideiaAtual?.retirada_em;
    const producaoPendente = ["com_cliente", "alteracao_solicitada"].includes(item.status) && !versaoAtual?.retirada_em;
    return ideiaPendente || producaoPendente;
  });

  const openMediaFor = (c: Conteudo) => {
    if (!c.url) return;
    if (c.tipo === "video" || c.tipo === "audio") {
      const titulo =
        c.tipo === "audio"
          ? c.titulo || nomeDoArquivo(c.url) || nomeDoArquivo(c.storage_path) || "Áudio"
          : c.titulo || rotuloPadrao(c.tipo);
      setMediaModal({ tipo: c.tipo, url: c.url, titulo });
    }
  };

  const normalizarNome = (txt: string | null | undefined): string => {
    if (!txt) return "";
    return String(txt).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  };

  const safeConteudos = useMemo(() => Array.isArray(conteudos) ? conteudos : [], [conteudos]);
  const safeTopicos = useMemo(() => Array.isArray(topicos) ? topicos : [], [topicos]);
  const safeFases = useMemo(() => Array.isArray(fases) ? fases : [], [fases]);

  // Bloco 1: Vídeo de boas-vindas
  const videoBoasVindas = useMemo(() => {
    return safeConteudos.find((c) => {
      const nomeTopico = c?.topicos_fase?.nome;
      return normalizarNome(nomeTopico) === "video de boas-vindas";
    }) || null;
  }, [safeConteudos]);

  // Bloco 3: Áudios da Dinâmica
  const audiosDinamica = useMemo(() => {
    return safeConteudos
      .filter((c) => {
        const nomeTopico = c?.topicos_fase?.nome;
        return c?.tipo === "audio" && normalizarNome(nomeTopico) === "audios da dinamica";
      })
      .sort((a, b) => (a.ordem ?? 0) - (b.ordem ?? 0) || String(a.id).localeCompare(String(b.id)));
  }, [safeConteudos]);


  // Bloco 5: Documentos de insights
  const documentosInsights = useMemo(() => {
    return safeConteudos.filter((c) => {
      const nomeTopico = c?.topicos_fase?.nome;
      const ehFaseValida = c?.fase_id && c.fase_id >= 1 && c.fase_id <= 6;
      return c?.tipo === "documento" && normalizarNome(nomeTopico) === "documentos de insights" && !ehFaseValida;
    });
  }, [safeConteudos]);

  // Bloco 5: Link do banco de insights
  const linkBancoInsights = useMemo(() => {
    return safeConteudos.find((c) => {
      const nomeTopico = c?.topicos_fase?.nome;
      return normalizarNome(nomeTopico) === "link do banco de insights";
    }) || null;
  }, [safeConteudos]);

  // Separador de conteúdos por tópicos da linha do tempo
  const conteudosPorTopico = useMemo(() => {
    const m: Record<string, Conteudo[]> = {};
    for (const c of safeConteudos) {
      if (!c || !c.topico_id) continue;
      const nomeTopico = normalizarNome(c?.topicos_fase?.nome);
      if (
        nomeTopico === "video de boas-vindas" ||
        nomeTopico === "audios da dinamica" ||
        nomeTopico === "documentos de insights" ||
        nomeTopico === "link do banco de insights"
      ) {
        if (c.fase_id && c.fase_id >= 1 && c.fase_id <= 6) {
          // deixa passar se estiver fixado estruturalmente
        } else {
          continue; 
        }
      }
      if (!m[c.topico_id]) m[c.topico_id] = [];
      m[c.topico_id].push(c);
    }
    for (const items of Object.values(m)) items.sort((a,b) => (a.ordem ?? 0) - (b.ordem ?? 0) || String(a.id).localeCompare(String(b.id)));
    return m;
  }, [safeConteudos]);

  const topicosPorFase = useMemo(() => {
    const m: Record<number, Topico[]> = {};
    for (const t of safeTopicos) {
      if (!t || !t.fase_id) continue;
      if (!m[t.fase_id]) m[t.fase_id] = [];
      m[t.fase_id].push(t);
    }
    for (const chave of Object.keys(m)) {
      const numChave = Number(chave);
      if (m[numChave]) {
        m[numChave].sort((a, b) => (a.ordem || 0) - (b.ordem || 0));
      }
    }
    return m;
  }, [safeTopicos]);

  const timeline = useMemo(() => {
    return ETAPAS_TIMELINE.map((et) => {
      const real = safeFases.find((f) => f && f.id === et.fase);
      return {
        ...et,
        nome: real?.nome || et.nome,
        desc: real?.descricao || et.desc,
      };
    });
  }, [safeFases]);

  return (
    <div className="rounded-[20px] p-4 sm:p-6 lg:p-8 space-y-8 sm:space-y-10" style={{ background: C.bg, color: C.text }}>
      {/* Header do preview */}
      <div className="rounded-[16px] px-5 py-4 sm:px-6 sm:py-5 flex items-center gap-3 sm:gap-4 bg-card border border-border text-foreground" style={{ boxShadow: SHADOW }}>
        <div
          className="h-11 w-11 rounded-full flex items-center justify-center text-sm font-extrabold shrink-0 bg-secondary text-foreground"
        >
          {cliente?.nome ? cliente.nome[0].toUpperCase() : "•"}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
            {variant === "admin" ? "Preview · Portal exclusivo" : "Portal exclusivo"}
          </div>
          <div className="font-extrabold text-sm sm:text-base truncate">{cliente?.nome || "Cliente"}</div>
          {cliente?.plano && (
            <div className="text-[11px] sm:text-xs mt-0.5 text-muted-foreground">Plano: {cliente.plano}</div>
          )}
        </div>
      </div>

      {/* Central operacional: primeiro as tarefas do cliente, depois o material educativo. */}
      <section className="space-y-4" aria-label="Central do cliente">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">Seu espaço de trabalho</h2>
          <p className="text-sm text-muted-foreground">Acompanhe seus planejamentos e veja o que depende da sua avaliação.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Aprovações</span>
              <CheckCircle2 size={19} strokeWidth={1.6} className="text-muted-foreground" aria-hidden />
            </div>
            <p className="mt-4 text-3xl font-semibold tabular-nums text-foreground">{carregandoAprovacoes ? "…" : pendencias.length}</p>
            <p className="mt-1 text-xs text-muted-foreground">{carregandoAprovacoes ? "Buscando conteúdos enviados" : pendencias.length === 1 ? "Item aguardando avaliação" : "Itens aguardando avaliação"}</p>
            {variant === "cliente" ? (
              <a href="/meu-portal?tab=aprovacoes" className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
                {pendencias.length ? "Revisar pendências" : "Abrir aprovações"}<ChevronRight size={16}/>
              </a>
            ) : <p className="mt-4 text-xs text-muted-foreground">As avaliações são realizadas no portal do cliente.</p>}
          </div>
          <div className="rounded-xl border border-border bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">Resultados e arquivos</span>
              <FileText size={19} strokeWidth={1.6} className="text-muted-foreground" aria-hidden />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Consulte as entregas, os indicadores e os materiais da parceria.</p>
            {variant === "cliente" && (
              <div className="mt-4 flex flex-wrap gap-2">
                <a href="/meu-portal?tab=resultados" className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">Ver resultados</a>
                <a href="/meu-portal?tab=contrato" className="inline-flex min-h-10 items-center rounded-lg border border-border px-3 py-2 text-xs font-medium hover:bg-secondary">Ver arquivos</a>
              </div>
            )}
          </div>
        </div>
        {cliente?.id && <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div><h3 className="text-base font-semibold">Seus planejamentos</h3><p className="mt-1 text-xs text-muted-foreground">Meses disponíveis e histórico de planejamentos efetivamente encerrados.</p></div>
            {variant === "cliente" && <a href="/meu-portal?tab=conteudos" className="shrink-0 text-xs font-semibold text-foreground underline underline-offset-4">Ver todos</a>}
          </div>
          <ul className="list-none p-0"><CronogramasMensais clienteId={cliente.id} onOpenMonth={onOpenMonth} /></ul>
        </div>}
      </section>

      <section className="overflow-hidden rounded-xl border border-border bg-card" aria-label="Guia da parceria">
        <button type="button" onClick={() => setGuiaAberto((v) => !v)} aria-expanded={guiaAberto} aria-controls="irys-guia-expandido" className="flex w-full min-h-16 items-center gap-3 px-4 py-4 text-left hover:bg-secondary sm:px-6">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary"><Play size={18} aria-hidden /></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">Guia da parceria</span><span className="mt-1 block text-xs text-muted-foreground">Vídeo de boas-vindas, 6 etapas, orientações, áudios e dicas de comunicação</span></span>
          <ChevronDown size={18} aria-hidden className={guiaAberto ? "rotate-180 transition-transform" : "transition-transform"}/>
        </button>
        {guiaAberto && <div id="irys-guia-expandido" className="space-y-8 border-t border-border p-4 sm:space-y-10 sm:p-6">
      <nav aria-label="Acesso rápido ao guia" className="flex flex-wrap gap-2 rounded-xl border border-border bg-card p-3 sm:p-4">
        <span className="mr-1 self-center text-xs font-semibold text-muted-foreground">Ir para</span>
        <a href="#irys-guia-parceria" className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary">Jornada da parceria</a>
        <a href="#irys-guia-conteudos" className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary">Conteúdos e orientações</a>
        <a href="#irys-guia-bloqueadores" className="rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-secondary">Dicas de comunicação</a>
      </nav>

      {/* Bloco 1 · Boas-vindas */}
      <section className="rounded-[18px] p-5 sm:p-8" style={{ background: C.beigeLight }}>
        <Eyebrow>Bloco 1 · Boas-vindas</Eyebrow>
        <h2 className="text-xl sm:text-3xl font-extrabold mt-2 mb-3 sm:mb-4 leading-tight" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          Bem-vindo ao seu espaço de trabalho.
        </h2>
        <p className="text-sm sm:text-base leading-relaxed" style={{ color: C.text }}>
          Este é o espaço para acompanhar sua <strong>estratégia, conteúdos, aprovações e resultados</strong>.
          Este é o espaço onde toda a estratégia da sua marca pessoal acontece — da primeira reunião à análise mensal.
          Confira primeiro os planejamentos e conteúdos que aguardam sua avaliação. As orientações da parceria continuam disponíveis abaixo.
        </p>
      </section>

      {/* Vídeo de boas-vindas + guia */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6 items-center">
        {welcomePlaying && videoBoasVindas?.url ? (
          (() => {
            const embed = toEmbedUrl(videoBoasVindas.url);
            const titulo = videoBoasVindas.titulo || "Vídeo de boas-vindas";
            return (
              <div className="aspect-video rounded-[18px] overflow-hidden relative bg-black" style={{ boxShadow: SHADOW }}>
                {embed.kind === "iframe" ? (
                  <iframe
                    src={embed.src + (embed.src.includes("?") ? "&" : "?") + "autoplay=1"}
                    title={titulo}
                    className="absolute inset-0 h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={embed.src}
                    title={titulo}
                    controls
                    autoPlay
                    playsInline
                    className="absolute inset-0 h-full w-full object-contain bg-black"
                  />
                )}
              </div>
            );
          })()
        ) : (
        <button
          type="button"
          aria-label="Reproduzir vídeo de boas-vindas"
          className="aspect-video rounded-[18px] overflow-hidden relative flex items-center justify-center cursor-pointer group text-left"
          style={{ background: `linear-gradient(135deg, ${C.dark}, #4A2510)`, boxShadow: SHADOW }}
          onClick={() => {
            if (videoBoasVindas?.url) setWelcomePlaying(true);
          }}
          disabled={!videoBoasVindas?.url}
        >
          <div className="absolute inset-0 flex items-center justify-center">
            <div
              className="h-16 w-16 sm:h-20 sm:w-20 rounded-full flex items-center justify-center transition-transform group-hover:scale-105"
              style={{ background: "rgba(255,255,255,0.88)", color: "#333333", boxShadow: "0 6px 20px rgba(0,0,0,0.18)", backdropFilter: "blur(4px)" }}
            >
              <Play size={24} className="ml-1" fill="#333333" strokeWidth={1.5} />
            </div>
          </div>
          <div className="absolute bottom-3 left-3 sm:bottom-4 sm:left-4 flex items-center gap-2 text-[11px] sm:text-xs font-semibold" style={{ color: "rgba(255,255,255,0.85)" }}>
            <Video size={13} /> {videoBoasVindas?.titulo || "Vídeo de boas-vindas"}
          </div>
          {!videoBoasVindas && (
            <div className="absolute top-3 right-3 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full" style={{ background: "rgba(255,255,255,0.15)", color: "#fff" }}>
              Vídeo indisponível
            </div>
          )}
        </button>
        )}
        <div>
          <Eyebrow>Guia de navegação</Eyebrow>
          <h3 className="text-lg sm:text-2xl font-extrabold mt-2 mb-2 sm:mb-3" style={{ color: C.text, letterSpacing: "-0.02em" }}>
            Comece por aqui.
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: C.textMid }}>
            O vídeo ao lado contém orientações fundamentais sobre como funciona a nossa plataforma
            e o que você deve preencher até o dia do nosso encontro estratégico.
          </p>
        </div>
      </section>

      {/* Bloco 2 · Linha do tempo */}
      <section id="irys-guia-parceria" className="scroll-mt-24">
        <Eyebrow>Bloco 2 · Linha do tempo da parceria</Eyebrow>
        <h2 className="text-lg sm:text-2xl font-extrabold mt-2 mb-4 sm:mb-5" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          As 6 fases da nossa parceria.
        </h2>
        <div className="space-y-3">
          {timeline.map((f) => (
            <FaseAccordion
              key={f.fase}
              fase={f.fase}
              nome={f.nome}
              desc={f.desc}
              ativa={f.ativa}
              topicos={topicosPorFase[f.fase] || []}
              conteudosPorTopico={conteudosPorTopico}
              open={openFase === f.fase}
              onToggle={() => setOpenFase(openFase === f.fase ? null : f.fase)}
              onOpenMedia={openMediaFor}
              clienteId={cliente?.id}
              onOpenMonth={onOpenMonth}
            />
          ))}
        </div>
      </section>

      {/* Bloco 3 · Áudios (Nossa Dinâmica) */}
      <section>
        <Eyebrow>Bloco 3 · Gestão de expectativas</Eyebrow>
        <h2 className="text-lg sm:text-2xl font-extrabold mt-2 mb-1 sm:mb-2" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          Nossa Dinâmica.
        </h2>
        <p className="text-sm mb-4 sm:mb-5" style={{ color: C.textMid }}>
          Áudios de alinhamento gravados especialmente para a nossa operação — ouça antes do primeiro encontro estratégico.
        </p>
        {audiosDinamica.length === 0 ? (
          <Card>
            <div className="flex items-center gap-3">
              <Headphones size={18} style={{ color: C.mid }} />
              <div className="text-sm" style={{ color: C.textMid }}>
                {variant === "admin" ? (
                  <span>Nenhum áudio cadastrado ainda para o tópico <strong>Áudios da dinâmica</strong>.</span>
                ) : (
                  <span>Nenhum áudio disponível ainda. Assim que forem liberados, aparecerão aqui.</span>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {audiosDinamica.map((a) => (
              <AudioItem
                key={a.id}
                id={a.id}
                title={a.titulo || nomeDoArquivo(a.url) || nomeDoArquivo(a.storage_path) || "Áudio da dinâmica"}
                desc={a.descricao || ""}
                url={a.url}
                activeId={activeAudioId}
                setActiveId={setActiveAudioId}
              />
            ))}
          </div>
        )}
      </section>

      {/* Bloco 4 · Referencial de entrega */}
      <section>
        <Eyebrow>Bloco 4 · Referencial de entrega</Eyebrow>
        <h2 className="text-lg sm:text-2xl font-extrabold mt-2 mb-4 sm:mb-5" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          O que está incluso na sua marca pessoal.
        </h2>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Instagram size={18} style={{ color: C.mid }} />
                <div className="font-extrabold">Instagram Feed</div>
                <TagBadge label="3x semana" />
              </div>
              <p className="text-sm" style={{ color: C.textMid }}>
                Reels de posicionamento, bastidores refinados e carrosséis educativos de alto valor.
              </p>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-2 flex-wrap">
                <Instagram size={18} style={{ color: C.mid }} />
                <div className="font-extrabold">Instagram Stories</div>
                <TagBadge label="Diário" />
              </div>
              <p className="text-sm" style={{ color: C.textMid }}>
                Mínimo de 3 blocks de narrativa ao longo do dia para gerar conexão e desejo.
              </p>
            </div>
          </div>
        </Card>
      </section>

      {/* Bloco 5 · Insights & jornada */}
      <section id="irys-guia-conteudos" className="scroll-mt-24">
        <Eyebrow>Bloco 5 · Insights & jornada</Eyebrow>
        <h2 className="text-lg sm:text-2xl font-extrabold mt-2 mb-4 sm:mb-5" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          Onde você deposita ideias e como seu cliente decide comprar.
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          <Card className="flex flex-col justify-between">
            <div>
              <SectionLabel>Banco de Insights</SectionLabel>
              <p className="text-sm mb-4" style={{ color: C.textMid }}>
                Envie aqui ideias espontâneas, dúvidas de balcão, prints de conversas com clientes
                e qualquer faísca que possa virar conteúdo. Nada se perde — tudo entra no radar editorial.
              </p>
              
              {documentosInsights.length > 0 && (
                <ul className="space-y-2 mb-4">
                  {documentosInsights.map((d) => (
                    <li key={d.id} className="flex items-center gap-2 rounded-lg border p-2" style={{ borderColor: C.beige, background: C.beigeLight }}>
                      <FileText size={14} style={{ color: C.mid }} className="shrink-0" />
                      <span className="flex-1 text-xs truncate" style={{ color: C.text }}>{d.titulo || "Documento de insights"}</span>
                      {d.url && (
                        <a href={d.url} target="_blank" rel="noopener noreferrer" className="text-[11px] font-semibold underline shrink-0" style={{ color: C.mid }}>
                          Abrir
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Botão Dourado Dinâmico por Link do Tópico */}
            {linkBancoInsights && linkBancoInsights.url ? (
              <a
                href={linkBancoInsights.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold w-full sm:w-auto transition-transform hover:scale-[1.01]"
                style={{ background: C.gold, color: C.dark }}
              >
                <FolderOpen size={14} /> Acessar Banco de Insights do Cliente
                <ExternalLink size={12} />
              </a>
            ) : (
              <button
                disabled
                className="inline-flex items-center justify-center gap-2 rounded-full px-4 py-2 text-sm font-bold w-full sm:w-auto opacity-50 cursor-not-allowed"
                style={{ background: C.beige, color: C.textMid }}
              >
                <FolderOpen size={14} /> Banco de Insights Indisponível
              </button>
            )}
          </Card>
          
          <Card>
            <SectionLabel>Jornada de compra do cliente</SectionLabel>
            <div className="space-y-3">
              {JORNADA.map((x, i) => (
                <div key={i} className="p-3 rounded-[12px] flex items-center gap-3" style={{ background: x.c }}>
                  <div
                    className="h-8 w-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0"
                    style={{ background: "#fff", color: x.fg }}
                  >
                    {i + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="font-extrabold text-sm" style={{ color: x.fg }}>{x.t}</div>
                    <div className="text-xs" style={{ color: x.fg, opacity: 0.85 }}>{x.s}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </section>

      {/* Bloco 6 · Bloqueadores */}
      <section id="irys-guia-bloqueadores" className="scroll-mt-24">
        <Eyebrow>Bloco 6 · Bloqueadores de crescimento</Eyebrow>
        <h2 className="text-lg sm:text-2xl font-extrabold mt-2 mb-1 sm:mb-2" style={{ color: C.text, letterSpacing: "-0.02em" }}>
          6 práticas que podem limitar seus resultados.
        </h2>
        <p className="text-sm mb-4 sm:mb-5" style={{ color: C.textMid }}>
          Explore cada card para entender como melhorar a comunicação e a consistência da sua marca.
        </p>
        <div className="space-y-3">
          {BLOQUEADORES.map((b) => (
            <BloqueadorCard
              key={b.n}
              {...b}
              open={openBloq === b.n}
              onToggle={() => setOpenBloq(openBloq === b.n ? null : b.n)}
            />
          ))}
        </div>
      </section>

        </div>}
      </section>

      <footer className="pt-2 pb-2 text-center text-[11px]" style={{ color: C.textMuted }}>
        Portal exclusivo {cliente?.nome || ""} · Organizado no Irys SM
      </footer>

      <MediaModal
        open={!!mediaModal}
        onOpenChange={(v) => { if (!v) setMediaModal(null); }}
        tipo={mediaModal?.tipo ?? "video"}
        url={mediaModal?.url ?? null}
        titulo={mediaModal?.titulo ?? ""}
      />
    </div>
  );
}
