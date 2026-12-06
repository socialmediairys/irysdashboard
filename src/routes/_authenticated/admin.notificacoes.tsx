import { createFileRoute } from "@tanstack/react-router";
import { NotificationsCenter } from "@/components/notifications/NotificationsCenter";

export const Route = createFileRoute("/_authenticated/admin/notificacoes")({
  head: () => ({ meta: [{ title: "Notificações e pendências — Irys SM" }] }),
  component: NotificationsCenter,
});
