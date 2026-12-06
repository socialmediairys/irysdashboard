import { createFileRoute } from "@tanstack/react-router";
import { NotificationsCenter } from "@/components/notifications/NotificationsCenter";

// A rota antiga continua válida, mas agora abre a Central unificada.
export const Route = createFileRoute("/_authenticated/admin/cadastros")({
  head: () => ({ meta: [{ title: "Notificações e pendências — Irys SM" }] }),
  component: NotificationsCenter,
});
