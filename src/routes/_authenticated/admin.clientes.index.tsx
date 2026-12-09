import { createFileRoute } from "@tanstack/react-router";
import { CrudProvider } from "@/components/crud/CrudProvider";
import { ClientsList } from "@/components/clients/ClientsList";
import { ClientPlanUsage } from "@/components/clients/ClientPlanUsage";

export const Route = createFileRoute("/_authenticated/admin/clientes/")({
  head: () => ({ meta: [{ title: "Clientes — Irys" }] }),
  component: () => (
    <CrudProvider>
      <div className="space-y-4">
        <ClientPlanUsage />
        <ClientsList />
      </div>
    </CrudProvider>
  ),
});
