import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

export type ContentProductionCounts = {
  producao: number;
  revisao: number;
  comCliente: number;
  aprovados: number;
  publicados: number;
};
const stages: { key: keyof ContentProductionCounts; label: string; detail: string }[] = [
  { key: "producao", label: "Em produção", detail: "Em desenvolvimento" },
  { key: "revisao", label: "Em revisão", detail: "Conferência interna" },
  { key: "comCliente", label: "Com cliente", detail: "Aguardando aprovação" },
  { key: "aprovados", label: "Aprovados", detail: "Inclui agendados" },
  { key: "publicados", label: "Publicados", detail: "Já divulgados" },
];

/** Resumo de status existentes. Nenhum percentual de performance é inferido daqui. */
export function ContentProduction({ counts }: { counts?: ContentProductionCounts }) {
  const total = counts ? stages.reduce((sum, stage) => sum + counts[stage.key], 0) : 0;
  return (
    <div>
      <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2 xl:grid-cols-5">
        {stages.map((stage) => (
          <div key={stage.key} className="min-w-0 bg-card px-4 py-4">
            <span className="block text-xs text-muted-foreground">{stage.label}</span>
            <span className="mt-1 block text-2xl font-semibold tabular-nums text-foreground">{counts ? counts[stage.key] : "—"}</span>
            <span className="mt-1 block text-[11px] text-muted-foreground">{stage.detail}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <span>{counts ? `${total} conteúdos distribuídos nos status exibidos` : "Indicadores indisponíveis no momento"}</span>
        <Link to="/admin/conteudo" className="inline-flex min-h-9 items-center gap-1 font-semibold text-foreground hover:underline">Abrir produção <ArrowUpRight size={14} aria-hidden /></Link>
      </div>
    </div>
  );
}
