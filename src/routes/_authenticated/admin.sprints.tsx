import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { OperationHub } from "@/components/operation/OperationHub";

export const Route = createFileRoute("/_authenticated/admin/sprints")({
  validateSearch: z.object({
    task: z.string().optional(),
    area: z.enum(["tarefas", "producao", "aprovacoes", "vinculos"]).optional(),
  }),
  head: () => ({
    meta: [
      { title: "Operação — Irys" },
      { name: "description", content: "Tarefas, produção, aprovações e vínculos numa única central." },
    ],
  }),
  component: OperacaoRoute,
});
function OperacaoRoute() {
  const { task, area } = Route.useSearch();
  return <OperationHub area={area ?? "tarefas"} task={task} />;
}
