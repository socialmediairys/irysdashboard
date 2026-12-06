import { createFileRoute } from "@tanstack/react-router";
import { NotificationsCenter } from "@/components/notifications/NotificationsCenter";

export const Route = createFileRoute("/_authenticated/admin/notificacoes")({
  validateSearch: (search: Record<string, unknown>): { tipo?: string } =>
    typeof search["tipo"] === "string" ? { tipo: search["tipo"] } : {},
  head: () => ({ meta: [
    { title: "Notificações e pendências — Irys SM" },
    { name: "description", content: "Central de aprovações, ajustes, comentários e cadastros pendentes do Irys SM." },
    { property: "og:title", content: "Notificações e pendências — Irys SM" },
    { property: "og:description", content: "Acompanhe notificações operacionais e solicitações de acesso em uma única central." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: NotificationsCenter,
});
