import { createFileRoute } from "@tanstack/react-router";
import { BillingAutomation } from "@/components/finance/BillingAutomation";
export const Route = createFileRoute("/_authenticated/admin/cobrancas")({
  head: () => ({meta:[{title:"Cobranças automáticas | Irys SM"}]}),
  component: BillingAutomation,
});
