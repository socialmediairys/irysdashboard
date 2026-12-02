import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

export type ContentProductionCounts = { producao: number; revisao: number; comCliente: number; aprovados: number; publicados: number };
const stages: { key: keyof ContentProductionCounts; label: string; detail: string }[] = [
  { key: "producao", label: "Em produção", detail: "Em desenvolvimento" },
  { key: "revisao", label: "Em revisão", detail: "Conferência interna" },
  { key: "comCliente", label: "Com cliente", detail: "Aguardando aprovação" },
  { key: "aprovados", label: "Aprovados", detail: "Inclui agendados" },
  { key: "publicados", label: "Publicados", detail: "Já divulgados" },
];
export function ContentProduction({ counts }: { counts?: ContentProductionCounts }) {
  const total = counts ? stages.reduce((sum, stage) => sum + counts[stage.key], 0) : 0;
  const ratio = total && counts ? Math.round(counts.publicados / total * 100) : 0;
  return <div>
    <div className="border-b border-border px-4 py-4">
      <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-medium text-foreground">Conclusão dos conteúdos registrados</p><p className="mt-1 text-[11px] text-muted-foreground">Proporção de itens publicados nos status exibidos</p></div><span className="text-xl font-semibold tabular-nums">{counts?`${ratio}%`:"—"}</span></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={ratio} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-primary" style={{width:`${ratio}%`}}/></div>
    </div>
    <div className="grid grid-cols-2 gap-px bg-border sm:grid-cols-3 xl:grid-cols-5">{stages.map(s=><div key={s.key} className="min-w-0 bg-card px-4 py-4"><span className="block text-xs text-muted-foreground">{s.label}</span><span className="mt-1 block text-2xl font-semibold tabular-nums text-foreground">{counts?counts[s.key]:"—"}</span><span className="mt-1 block text-[11px] text-muted-foreground">{s.detail}</span></div>)}</div>
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground"><span>{counts?`${total} conteúdos distribuídos nos status exibidos`:"Indicadores indisponíveis"}</span><Link to="/admin/conteudo" className="inline-flex min-h-9 items-center gap-1 font-semibold text-foreground hover:underline">Abrir produção <ArrowUpRight size={14}/></Link></div>
  </div>;
}
