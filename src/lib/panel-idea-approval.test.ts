import { describe, expect, it } from "vitest";
import { canPanelApproveBatchItem, canPanelApproveProduction, canRegisterIdeaApproval } from "./panel-idea-approval";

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

const pendingProduction = {
  status: "com_cliente",
  versao_atual: 1,
  enviado_cliente_em: "2026-11-20T12:00:00Z",
  status_arte: "pendente",
  status_legenda: "pendente",
  status_ideia: "aguardando",
  ideia_versao_atual: 1,
};

describe("aprovação administrativa de produção e lote", () => {
  it("oculta aprovações para membros sem perfil administrador", () => {
    expect(canPanelApproveProduction(false, pendingProduction, "arte")).toBe(false);
    expect(canPanelApproveProduction(false, pendingProduction, "legenda")).toBe(false);
    expect(canPanelApproveProduction(false, pendingProduction, "arte_legenda")).toBe(false);
    expect(canPanelApproveBatchItem(false, pendingProduction, "aprovar_ideia")).toBe(false);
    expect(canPanelApproveBatchItem(false, pendingProduction, "aprovar_arte_legenda")).toBe(false);
  });

  it("permite ao administrador aprovar apenas itens pendentes enviados", () => {
    expect(canPanelApproveProduction(true, pendingProduction, "arte")).toBe(true);
    expect(canPanelApproveProduction(true, pendingProduction, "legenda")).toBe(true);
    expect(canPanelApproveProduction(true, pendingProduction, "arte_legenda")).toBe(true);
    expect(canPanelApproveBatchItem(true, pendingProduction, "aprovar_ideia")).toBe(true);
    expect(canPanelApproveProduction(true, { ...pendingProduction, status_arte: "aprovado" }, "arte")).toBe(false);
    expect(canPanelApproveProduction(true, { ...pendingProduction, status_arte: "aprovado" }, "arte_legenda")).toBe(false);
    expect(canPanelApproveProduction(true, { ...pendingProduction, status_arte: "aprovado" }, "legenda")).toBe(true);
  });
});