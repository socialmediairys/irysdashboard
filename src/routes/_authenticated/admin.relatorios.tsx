import { createFileRoute, Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import Painel360 from "@/components/Painel360";
import { PageHeader } from "@/components/layout/PageHeader";
import { RelatorioGlobal } from "@/components/metricas/RelatorioGlobal";
import { OperationInsights } from "@/components/overview/OperationInsights";

export const Route = createFileRoute("/_authenticated/admin/relatorios")({
  head: () => ({ meta: [{ title: "Resultados — Irys" }] }),
  component: RelatoriosRoute,
});

function RelatoriosRoute() {
  return (
    <div className="space-y-7">
      <PageHeader title="Resultados" description="Acompanhe a evolução dos indicadores sociais e o andamento real da produção. Fontes distintas não são somadas." />
      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Desempenho das redes</h2>
        <p className="text-xs text-muted-foreground">Registros manuais e métricas do Reportei, quando disponíveis. Selecione um cliente para consultar a integração.</p>
        <RelatorioGlobal />
      </div>
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Instagram conectado</h2><Link to="/admin/metricas-sociais" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground">Lançamentos manuais <ExternalLink size={13}/></Link></div>
        <Painel360 section="social" />
      </section>
      <div className="border-t border-border pt-6"><OperationInsights /></div>
    </div>
  );
}
