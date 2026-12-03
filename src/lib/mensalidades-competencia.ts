export type MensalidadeRecorrente = {
  id: string;
  org_id: string;
  cliente_id: string;
  valor: number;
  dia_vencimento: number;
  competencia_inicial: string; // YYYY-MM-01
  efetivo_de: string; // YYYY-MM-01
  ativo: boolean;
  pausado_em: string | null;
  cancelado_em: string | null;
  observacao: string | null;
  created_at?: string;
  updated_at?: string;
};

export type EntradaCompetencia = {
  id: string;
  cliente_id: string | null;
  descricao: string;
  valor: number;
  data_ref: string;
  competencia?: string | null;
  data_vencimento?: string | null;
  data_pagamento?: string | null;
  status_pagamento: string;
  mensalidade_recorrente_id?: string | null;
};

export type GeracaoAcao = "a_gerar" | "gerada" | "ja_gerada" | "conflito" | "ignorado";

export type GeracaoItem = {
  mensalidade_id: string;
  cliente_id: string;
  cliente_nome: string;
  valor: number;
  data_vencimento: string;
  acao: GeracaoAcao;
  motivo: string;
  entrada_id?: string;
  status_pagamento?: string;
  conflito_entrada_id?: string;
  conflito_valor?: number;
  conflito_status?: string;
  conflito_descricao?: string;
};

export type GeracaoResultado = {
  competencia: string;
  dry_run: boolean;
  resumo: {
    geradas: number;
    a_gerar: number;
    ja_geradas: number;
    conflitos: number;
    ignoradas: number;
  };
  itens: GeracaoItem[];
};

const COMPETENCIA_RE = /^(\d{4})-(0[1-9]|1[0-2])-01$/;
const MONTH_INPUT_RE = /^(\d{4})-(0[1-9]|1[0-2])$/;

export function toCompetenciaDate(monthValue: string): string | null {
  const trimmed = monthValue.trim();
  if (COMPETENCIA_RE.test(trimmed)) return trimmed;
  if (MONTH_INPUT_RE.test(trimmed)) return `${trimmed}-01`;
  return null;
}

export function currentCompetenciaMonth(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function formatCompetenciaLabel(competencia: string | null | undefined): string {
  if (!competencia) return "—";
  const m = /^(\d{4})-(\d{2})/.exec(competencia);
  if (!m) return competencia;
  return `${m[2]}/${m[1]}`;
}

export function lastDayOfCompetencia(competencia: string): number {
  const match = COMPETENCIA_RE.exec(competencia);
  if (!match) throw new Error("Competência inválida (use YYYY-MM-01)");
  const year = Number(match[1]);
  const month = Number(match[2]);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function computeDueDateForCompetencia(competencia: string, diaVencimento: number): string {
  if (!Number.isInteger(diaVencimento) || diaVencimento < 1 || diaVencimento > 31) {
    throw new Error("Dia de vencimento deve ser um número inteiro entre 1 e 31.");
  }
  const match = COMPETENCIA_RE.exec(competencia);
  if (!match) throw new Error("Competência inválida (use YYYY-MM-01).");
  const lastDay = lastDayOfCompetencia(competencia);
  const clamped = Math.min(diaVencimento, lastDay);
  return `${match[1]}-${match[2]}-${String(clamped).padStart(2, "0")}`;
}

export function validateMensalidadeConfig(input: {
  valor: number;
  dia_vencimento: number;
  competencia_inicial: string;
}): string | null {
  if (!Number.isFinite(input.valor) || input.valor <= 0) {
    return "Informe um valor de mensalidade maior que zero.";
  }
  if (!Number.isInteger(input.dia_vencimento) || input.dia_vencimento < 1 || input.dia_vencimento > 31) {
    return "O dia de vencimento deve estar entre 1 e 31.";
  }
  if (!toCompetenciaDate(input.competencia_inicial)) {
    return "Informe um mês inicial válido.";
  }
  return null;
}

export function resolveBillingDueDate(entry: {
  data_vencimento?: string | null;
  data_ref: string;
}): string {
  return entry.data_vencimento || entry.data_ref;
}

export function isSchemaUnavailableError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const e = err as { code?: string; message?: string; details?: string };
  if (e.code === "42P01" || e.code === "42883" || e.code === "42703" || e.code === "PGRST205" || e.code === "PGRST202") {
    return true;
  }
  const msg = `${e.message ?? ""} ${e.details ?? ""}`;
  return /mensalidades_recorrentes|gerar_mensalidades_competencia|column .*competencia.* does not exist/i.test(msg);
}

/**
 * Avaliador puro (espelha a RPC `gerar_mensalidades_competencia`) para validação e testes determinísticos.
 */
export function evaluateCompetenciaGeneration(params: {
  competencia: string;
  mensalidades: Array<MensalidadeRecorrente & { cliente_nome: string; status_contrato: string }>;
  entradasExistentes: EntradaCompetencia[];
}): GeracaoResultado {
  const { competencia, mensalidades, entradasExistentes } = params;
  if (!COMPETENCIA_RE.test(competencia)) {
    throw new Error("Competência inválida (use YYYY-MM-01).");
  }

  const itens: GeracaoItem[] = [];
  let a_gerar = 0;
  let ja_geradas = 0;
  let conflitos = 0;
  let ignoradas = 0;

  for (const m of mensalidades) {
    if (m.cancelado_em) continue;
    const data_vencimento = computeDueDateForCompetencia(competencia, m.dia_vencimento);

    if (!m.ativo || m.pausado_em) {
      ignoradas += 1;
      itens.push({
        mensalidade_id: m.id,
        cliente_id: m.cliente_id,
        cliente_nome: m.cliente_nome,
        valor: m.valor,
        data_vencimento,
        acao: "ignorado",
        motivo: m.pausado_em ? "Mensalidade pausada" : "Opt-in desativado",
      });
      continue;
    }

    if (m.status_contrato !== "ativo") {
      ignoradas += 1;
      itens.push({
        mensalidade_id: m.id,
        cliente_id: m.cliente_id,
        cliente_nome: m.cliente_nome,
        valor: m.valor,
        data_vencimento,
        acao: "ignorado",
        motivo: "Contrato do cliente não está ativo",
      });
      continue;
    }

    if (m.valor <= 0 || m.competencia_inicial > competencia) {
      ignoradas += 1;
      itens.push({
        mensalidade_id: m.id,
        cliente_id: m.cliente_id,
        cliente_nome: m.cliente_nome,
        valor: m.valor,
        data_vencimento,
        acao: "ignorado",
        motivo: "Competência anterior ao início da cobrança",
      });
      continue;
    }

    const sameRec = entradasExistentes.find(
      (e) => e.mensalidade_recorrente_id === m.id && e.competencia === competencia,
    );
    if (sameRec) {
      ja_geradas += 1;
      itens.push({
        mensalidade_id: m.id,
        cliente_id: m.cliente_id,
        cliente_nome: m.cliente_nome,
        valor: sameRec.valor,
        data_vencimento: sameRec.data_vencimento ?? sameRec.data_ref,
        entrada_id: sameRec.id,
        status_pagamento: sameRec.status_pagamento,
        acao: "ja_gerada",
        motivo: "Cobrança já existente para esta competência",
      });
      continue;
    }

    const conflict = entradasExistentes.find(
      (e) =>
        e.cliente_id === m.cliente_id &&
        (e.competencia === competencia || (!e.competencia && e.data_ref.slice(0, 7) === competencia.slice(0, 7))),
    );
    if (conflict) {
      conflitos += 1;
      itens.push({
        mensalidade_id: m.id,
        cliente_id: m.cliente_id,
        cliente_nome: m.cliente_nome,
        valor: m.valor,
        data_vencimento,
        acao: "conflito",
        motivo: `Já existe lançamento no mês (${conflict.status_pagamento} · R$ ${conflict.valor}). Revise antes de gerar manualmente.`,
        conflito_entrada_id: conflict.id,
        conflito_valor: conflict.valor,
        conflito_status: conflict.status_pagamento,
        conflito_descricao: conflict.descricao,
      });
      continue;
    }

    a_gerar += 1;
    itens.push({
      mensalidade_id: m.id,
      cliente_id: m.cliente_id,
      cliente_nome: m.cliente_nome,
      valor: m.valor,
      data_vencimento,
      acao: "a_gerar",
      motivo: "Pronta para gerar como pendente",
    });
  }

  return {
    competencia,
    dry_run: true,
    resumo: { geradas: 0, a_gerar, ja_geradas, conflitos, ignoradas },
    itens,
  };
}