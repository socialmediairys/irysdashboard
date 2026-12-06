import { createFileRoute } from "@tanstack/react-router";
import { NotificationsCenter } from "@/components/notifications/NotificationsCenter";

// A rota antiga continua válida, mas agora abre a Central unificada.
export const Route = createFileRoute("/_authenticated/admin/cadastros")({
  validateSearch: (search: Record<string, unknown>): { tipo?: string } =>
    typeof search["tipo"] === "string" ? { tipo: search["tipo"] } : {},
  head: () => ({ meta: [
    { title: "Cadastros na central de notificações — Irys SM" },
    { name: "description", content: "Revise cadastros pendentes na central unificada do Irys SM." },
    { property: "og:title", content: "Cadastros na central de notificações — Irys SM" },
    { property: "og:description", content: "Solicitações de cadastro e notificações operacionais reunidas no painel Irys SM." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NotificationsCenter,
});
