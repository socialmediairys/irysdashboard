import { createFileRoute } from "@tanstack/react-router";
import { GoogleAgendaPage } from "@/components/agenda/GoogleAgendaPage";

export const Route = createFileRoute("/_authenticated/admin/agenda")({
  head: () => ({ meta: [{ title: "Agenda — Irys SM" }, { name: "description", content: "Agenda conectada ao Google Calendar, organizada por dia e por compromissos." }] }),
  component: GoogleAgendaPage,
});
