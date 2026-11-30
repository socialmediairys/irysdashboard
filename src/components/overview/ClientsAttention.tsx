import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertCircle, ChevronDown, ChevronRight } from "lucide-react";
import { EmptyLine } from "./OverviewSection";
import type { AttentionClient } from "./useOverviewData";

/** Pendências existentes, agrupadas por cliente. Sem criar alertas ou pontuações artificiais. */
export function ClientsAttention({ clients }: { clients: AttentionClient[] }) {
  const [expanded, setExpanded] = useState(false);
  if (!clients.length) return <EmptyLine>Nenhum alerta de cliente identificado nos registros.</EmptyLine>;
  const ordered = [...clients].sort((a, b) => b.reasons.length - a.reasons.length || a.nome.localeCompare(b.nome, "pt-BR"));
  const shown = expanded ? ordered : ordered.slice(0, 5);
  return (
    <div>
      <div className="flex items-center gap-2 border-b border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
        <AlertCircle size={15} aria-hidden />
        <span>{clients.length} {clients.length === 1 ? "cliente com alerta" : "clientes com alertas"}</span>
        <span className="ml-auto">Clique para abrir o cliente</span>
      </div>
      <ul className="divide-y divide-border">
        {shown.map((c) => (
          <li key={c.id}>
            <Link to="/admin/clientes/$clienteId" params={{ clienteId: c.id }} search={{ tab: "visao-geral" }}
              className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-sm font-semibold text-foreground" aria-hidden>
                {c.nome.trim().charAt(0).toUpperCase() || "?"}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold text-foreground">{c.nome}</span>
                <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{c.reasons.slice(0, 2).join(" · ")}{c.reasons.length > 2 ? ` · +${c.reasons.length - 2} alertas` : ""}</span>
              </span>
              <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-secondary px-2 py-1 tabular-nums" aria-label={`${c.reasons.length} alertas`}>{c.reasons.length}</span>
                <ChevronRight size={16} aria-hidden />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {ordered.length > 5 && (
        <button type="button" onClick={() => setExpanded((v) => !v)}
          className="flex min-h-11 w-full items-center justify-center gap-2 border-t border-border px-4 text-xs font-semibold text-muted-foreground hover:bg-accent hover:text-foreground">
          {expanded ? "Mostrar menos" : `Ver todos os ${ordered.length} clientes com alertas`}
          <ChevronDown size={15} className={expanded ? "rotate-180" : ""} aria-hidden />
        </button>
      )}
    </div>
  );
}
