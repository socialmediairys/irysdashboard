import { describe, expect, it } from "vitest";
import { canRegisterIdeaApproval } from "./panel-idea-approval";

const sent = { id: "sent", numero: 1, status: "aguardando", retirada_em: null };
describe("registro administrativo da aprovação da ideia", () => {
  it("aceita uma versão já enviada e pendente", () => expect(canRegisterIdeaApproval(true, "aguardando", 1, sent)).toBe(true));
  it("não permite contas sem administração da organização", () => expect(canRegisterIdeaApproval(false, "aguardando", 1, sent)).toBe(false));
  it("não substitui uma decisão do cliente", () => {
    expect(canRegisterIdeaApproval(true, "aprovada", 1, sent)).toBe(false);
    expect(canRegisterIdeaApproval(true, "alteracao_solicitada", 1, sent)).toBe(false);
    expect(canRegisterIdeaApproval(true, "aguardando", 1, { ...sent, status: "aprovada" })).toBe(false);
  });
  it("não aprova versão retirada", () => expect(canRegisterIdeaApproval(true, "aguardando", 1, { ...sent, retirada_em: "2026-11-18" })).toBe(false));
  it("não aprova versão substituída ou não enviada", () => {
    expect(canRegisterIdeaApproval(true, "aguardando", 2, sent)).toBe(false);
    expect(canRegisterIdeaApproval(true, "aguardando", 0)).toBe(false);
  });
});