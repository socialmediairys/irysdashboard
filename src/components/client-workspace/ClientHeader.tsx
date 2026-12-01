import { Link } from "@tanstack/react-router";
import { ArrowLeft, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useCrud } from "@/components/crud/CrudProvider";
import { ClientStatusPill } from "@/components/clients/ClientStatusPill";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { clientGroup, CONTRATO_LABEL } from "@/lib/client-workspace";
import { brl, parseDate, type Workspace } from "./useClientWorkspace";
import { useStaffAccess } from "@/lib/use-staff-roles";

export function ClientHeader({ ws }: { ws: Workspace }) {
  const { openEdit, openDelete } = useCrud();
  const { admin, canTab } = useStaffAccess();
  const c = ws.cliente;
  const pending = ws.onboarding.filter((o) => !o.concluido).length;
  const group = clientGroup(c.status_contrato, pending);
  const contractExpired = c.status_contrato === "vencido" || (c.status_contrato === "ativo" && !!c.data_vencimento_contrato && parseDate(c.data_vencimento_contrato) < new Date());
  const service = c.plano_label || c.plano_atual || "Serviço não informado";

  return (
    <header className="mb-5 space-y-3 sm:mb-6">
      <Link to="/admin/clientes" className="inline-flex min-h-9 items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft size={15} /> Voltar para clientes</Link>
      <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3 sm:gap-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-sm font-semibold text-muted-foreground sm:h-12 sm:w-12">{(c.init || c.nome.charAt(0)).toUpperCase()}</span>
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2"><h1 className="break-words text-xl font-semibold tracking-tight text-foreground sm:text-2xl">{c.nome}</h1><ClientStatusPill group={group}/></div>
            <p className="text-sm text-muted-foreground">{service}</p>
            <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
              <span className="rounded-md bg-secondary px-2 py-1 text-muted-foreground">Contrato: {contractExpired ? "Vencido" : (CONTRATO_LABEL[c.status_contrato] ?? c.status_contrato)}</span>
              {pending > 0 && <span className="rounded-md bg-secondary px-2 py-1 text-muted-foreground">{pending} pendência(s) de onboarding</span>}
              {canTab("financeiro") && c.valor_mensal != null && <span className="rounded-md bg-secondary px-2 py-1 text-muted-foreground">{brl(Number(c.valor_mensal))}/mês</span>}
            </div>
          </div>
          {admin && <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => openEdit("cliente", c)} className="hidden min-h-10 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium hover:bg-accent sm:inline-flex"><Pencil size={14}/> Editar cliente</button>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex h-10 w-10 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground hover:bg-accent" aria-label="Mais ações do cliente"><MoreHorizontal size={18}/></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem className="sm:hidden" onSelect={() => openEdit("cliente", c)}><Pencil size={14}/> Editar dados</DropdownMenuItem>
                <DropdownMenuItem className="text-destructive" onSelect={() => openDelete("cliente", c)}><Trash2 size={14}/> Excluir cliente</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>}
        </div>
      </div>
    </header>
  );
}
