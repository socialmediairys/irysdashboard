export type BillingConsentRecord = {
  authorized: boolean;
  consent_evidence: string | null;
  consent_recorded_at: string | null;
  paused: boolean;
};

export type BillingConsentUpsert = {
  org_id: string;
  cliente_id: string;
  authorized: boolean;
  consent_evidence: string | null;
  consent_recorded_at: string | null;
  paused: boolean;
  updated_at: string;
};

export function hasValidWhatsAppPhone(phone: string | null | undefined): boolean {
  const digits = (phone ?? "").replace(/\D+/g, "");
  return digits.length >= 10 && digits.length <= 13;
}

export function validateBillingConsent(input: {
  authorized: boolean;
  consent_evidence: string;
  telefone: string | null;
  canEditConsent: boolean;
}): { telefone?: string; whatsapp_consent_evidence?: string } {
  if (!input.canEditConsent || !input.authorized) return {};
  const errors: { telefone?: string; whatsapp_consent_evidence?: string } = {};
  if (!hasValidWhatsAppPhone(input.telefone)) {
    errors.telefone = "Informe um telefone/WhatsApp válido com DDD para habilitar os avisos";
  }
  if (!input.consent_evidence.trim()) {
    errors.whatsapp_consent_evidence = "Informe a evidência do aceite do cliente (ex.: cláusula do contrato e data)";
  }
  return errors;
}

export function buildBillingConsentUpsert(params: {
  orgId: string;
  clienteId: string;
  authorized: boolean;
  consentEvidence: string;
  existing: BillingConsentRecord | null;
  nowIso?: string;
}): BillingConsentUpsert | null {
  const { orgId, clienteId, authorized, existing } = params;
  const trimmedEvidence = consentEvidenceTrim(params.consentEvidence);
  const nowIso = params.nowIso ?? new Date().toISOString();

  if (!authorized) {
    if (!existing) return null;
    if (!existing.authorized && existing.paused) return null;
    return {
      org_id: orgId,
      cliente_id: clienteId,
      authorized: false,
      consent_evidence: existing.consent_evidence ?? null,
      consent_recorded_at: existing.consent_recorded_at ?? null,
      paused: true,
      updated_at: nowIso,
    };
  }

  const existingEvidence = consentEvidenceTrim(existing?.consent_evidence ?? "");
  if (existing && existing.authorized && existingEvidence === trimmedEvidence) {
    return null;
  }

  const keepRecordedAt =
    Boolean(existing?.authorized) &&
    Boolean(existing?.consent_recorded_at) &&
    existingEvidence === trimmedEvidence;

  return {
    org_id: orgId,
    cliente_id: clienteId,
    authorized: true,
    consent_evidence: trimmedEvidence,
    consent_recorded_at: keepRecordedAt ? existing!.consent_recorded_at : nowIso,
    paused: existing?.authorized ? existing.paused : false,
    updated_at: nowIso,
  };
}

function consentEvidenceTrim(value: string): string {
  return value.trim();
}