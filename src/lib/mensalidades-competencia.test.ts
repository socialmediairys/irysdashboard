import { describe, expect, it } from "vitest";
import {
  computeDueDateForCompetencia,
  evaluateCompetenciaGeneration,
  resolveBillingDueDate,
  toCompetenciaDate,
  validateMensalidadeConfig,
  type EntradaCompetencia,
  type MensalidadeRecorrente,
} from "./mensalidades-competencia";

function baseMensalidade(
  overrides: Partial<MensalidadeRecorrente & { cliente_nome: string; status_contrato: string }> = {},
): MensalidadeRecorrente & { cliente_nome: string; status_contrato: string } {
  return {
    id: "m-1",
    org_id: "org-1",
    cliente_id: "c-1",
    cliente_nome: "FL Contabilidade",
    status_contrato: "ativo",
    valor: 300,
    dia_vencimento: 10,
    competencia_inicial: "2026-11-01",
    efetivo_de: "2026-11-01",
    ativo: true,
    pausado_em: null,
    cancelado_em: null,
    observacao: null,
    ...overrides,
  };
}

describe("mensalidades por competência — datas e validação", () => {
  it("normaliza YYYY-MM para YYYY-MM-01 e rejeita formatos inválidos", () => {
    expect(toCompetenciaDate("2026-12")).toBe("2026-12-01");
    expect(toCompetenciaDate("2026-12-01")).toBe("2026-12-01");
    expect(toCompetenciaDate("2026-12-15")).toBeNull();
    expect(toCompetenciaDate("2026-13")).toBeNull();
  });

  it("ajusta dia 31 para 28 em fevereiro não bissexto e 29 em bissexto", () => {
    expect(computeDueDateForCompetencia("2026-02-01", 31)).toBe("2026-02-28");
    expect(computeDueDateForCompetencia("2028-02-01", 31)).toBe("2028-02-29");
    expect(computeDueDateForCompetencia("2026-04-01", 31)).toBe("2026-04-30");
    expect(computeDueDateForCompetencia("2026-12-01", 31)).toBe("2026-12-31");
  });

  it("exige valor > 0 e dia entre 1 e 31", () => {
    expect(validateMensalidadeConfig({ valor: 0, dia_vencimento: 10, competencia_inicial: "2026-12" })).toBeTruthy();
    expect(validateMensalidadeConfig({ valor: 600, dia_vencimento: 32, competencia_inicial: "2026-12" })).toBeTruthy();
    expect(validateMensalidadeConfig({ valor: 600, dia_vencimento: 10, competencia_inicial: "2026-12" })).toBeNull();
  });
});

describe("mensalidades por competência — idempotência, duplicidades e Unaessential", () => {
  it("não gera cobrança sem opt-in explícito, quando pausada ou antes da competência inicial", () => {
    const res = evaluateCompetenciaGeneration({
      competencia: "2026-12-01",
      mensalidades: [
        baseMensalidade({ id: "m-off", cliente_id: "c-off", cliente_nome: "Irys SM", ativo: false }),
        baseMensalidade({ id: "m-paused", cliente_id: "c-paused", cliente_nome: "Pausado", pausado_em: "2026-11-20T00:00:00Z" }),
        baseMensalidade({ id: "m-future", cliente_id: "c-future", cliente_nome: "Futuro", competencia_inicial: "2027-01-01" }),
      ],
      entradasExistentes: [],
    });

    expect(res.resumo.a_gerar).toBe(0);
    expect(res.resumo.ignoradas).toBe(3);
  });

  it("é idempotente quando já existe cobrança vinculada à recorrência na competência", () => {
    const mensalidade = baseMensalidade({ id: "m-fl", cliente_id: "c-fl", valor: 300 });
    const existente: EntradaCompetencia = {
      id: "e-1",
      cliente_id: "c-fl",
      descricao: "Mensalidade 12/2026",
      valor: 300,
      data_ref: "2026-12-10",
      competencia: "2026-12-01",
      data_vencimento: "2026-12-10",
      status_pagamento: "pendente",
      mensalidade_recorrente_id: "m-fl",
    };

    const res = evaluateCompetenciaGeneration({
      competencia: "2026-12-01",
      mensalidades: [mensalidade],
      entradasExistentes: [existente],
    });

    expect(res.resumo.a_gerar).toBe(0);
    expect(res.resumo.ja_geradas).toBe(1);
    expect(res.itens[0]?.acao).toBe("ja_gerada");
  });

  it("sinaliza conflito e não duplica quando há pagamento histórico de nov/2026 (caso Unaessential R$ 650 vs R$ 600)", () => {
    const unaessential = baseMensalidade({
      id: "m-una",
      cliente_id: "c-una",
      cliente_nome: "Unaessential",
      valor: 600,
      dia_vencimento: 15,
      competencia_inicial: "2026-11-01",
    });

    const pagamentoNov: EntradaCompetencia = {
      id: "e-una-nov",
      cliente_id: "c-una",
      descricao: "Mensalidade + adicional nov/2026",
      valor: 650,
      data_ref: "2026-11-15",
      competencia: null,
      status_pagamento: "pago",
      mensalidade_recorrente_id: null,
    };

    // Em nov/2026: deve detectar conflito e preservar o lançamento pago de R$ 650 sem gerar duplicata
    const nov = evaluateCompetenciaGeneration({
      competencia: "2026-11-01",
      mensalidades: [unaessential],
      entradasExistentes: [pagamentoNov],
    });
    expect(nov.resumo.conflitos).toBe(1);
    expect(nov.resumo.a_gerar).toBe(0);
    expect(nov.itens[0]?.conflito_valor).toBe(650);
    expect(nov.itens[0]?.conflito_status).toBe("pago");

    // Em dez/2026: gera a mensalidade correta de R$ 600 sem incluir os R$ 50 adicionais
    const dez = evaluateCompetenciaGeneration({
      competencia: "2026-12-01",
      mensalidades: [unaessential],
      entradasExistentes: [pagamentoNov],
    });
    expect(dez.resumo.a_gerar).toBe(1);
    expect(dez.itens[0]?.valor).toBe(600);
    expect(dez.itens[0]?.data_vencimento).toBe("2026-12-15");
  });

  it("prioriza data_vencimento sobre data_ref no preview de lembretes", () => {
    expect(resolveBillingDueDate({ data_ref: "2026-12-01", data_vencimento: "2026-12-15" })).toBe("2026-12-15");
    expect(resolveBillingDueDate({ data_ref: "2026-12-01", data_vencimento: null })).toBe("2026-12-01");
  });
});