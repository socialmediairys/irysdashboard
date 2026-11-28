export type SentIdea = { id: string; numero: number; status: string; retirada_em: string | null };

export function canRegisterIdeaApproval(isOrgAdmin: boolean, status: string, currentVersion: number, sent?: SentIdea) {
  return isOrgAdmin && status === "aguardando" && currentVersion > 0 &&
    sent?.numero === currentVersion && sent.status === "aguardando" && sent.retirada_em === null;
}

type ProductionApprovalTarget = {
  status: string;
  versao_atual: number;
  enviado_cliente_em: string | null;
  status_arte: string;
  status_legenda: string;
};

export function canPanelApproveProduction(
  isOrgAdmin: boolean,
  c: ProductionApprovalTarget,
  parte: "arte" | "legenda" | "arte_legenda",
) {
  if (!isOrgAdmin) return false;
  const waiting = c.status === "com_cliente" && c.versao_atual > 0 && !!c.enviado_cliente_em &&
    c.status_arte !== "alteracao_solicitada" && c.status_legenda !== "alteracao_solicitada";
  if (!waiting) return false;
  if (parte === "arte") return c.status_arte === "pendente";
  if (parte === "legenda") return c.status_legenda === "pendente";
  return c.status_arte === "pendente" && c.status_legenda === "pendente";
}

export function canPanelApproveBatchItem(
  isOrgAdmin: boolean,
  c: ProductionApprovalTarget & { status_ideia: string; ideia_versao_atual: number },
  etapa: "aprovar_ideia" | "aprovar_arte" | "aprovar_legenda" | "aprovar_arte_legenda",
) {
  if (!isOrgAdmin) return false;
  if (etapa === "aprovar_ideia") return c.status_ideia === "aguardando" && c.ideia_versao_atual > 0;
  return canPanelApproveProduction(isOrgAdmin, c, etapa.replace("aprovar_", "") as "arte" | "legenda" | "arte_legenda");
}