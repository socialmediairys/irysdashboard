export type SentIdea = { id: string; numero: number; status: string; retirada_em: string | null };

export function canRegisterIdeaApproval(isOrgAdmin: boolean, status: string, currentVersion: number, sent?: SentIdea) {
  return isOrgAdmin && status === "aguardando" && currentVersion > 0 &&
    sent?.numero === currentVersion && sent.status === "aguardando" && sent.retirada_em === null;
}