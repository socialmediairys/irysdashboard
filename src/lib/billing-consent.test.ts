import { describe, expect, it } from "vitest";
import {
  buildBillingConsentUpsert,
  hasValidWhatsAppPhone,
  validateBillingConsent,
} from "./billing-consent";

describe("hasValidWhatsAppPhone", () => {
  it("aceita telefones brasileiros com 10 ou 11 dígitos e com DDI 55", () => {
    expect(hasValidWhatsAppPhone("(11) 99999-9999")).toBe(true);
    expect(hasValidWhatsAppPhone("(11) 3333-4444")).toBe(true);
    expect(hasValidWhatsAppPhone("+55 11 99999-9999")).toBe(true);
  });

  it("rejeita telefones vazios ou incompletos", () => {
    expect(hasValidWhatsAppPhone(null)).toBe(false);
    expect(hasValidWhatsAppPhone("")).toBe(false);
    expect(hasValidWhatsAppPhone("(11) 9999")).toBe(false);
  });
});

describe("validateBillingConsent", () => {
  it("não exige telefone nem evidência quando autorização está desligada", () => {
    expect(
      validateBillingConsent({
        authorized: false,
        consent_evidence: "",
        telefone: null,
        canEditConsent: true,
      }),
    ).toEqual({});
  });

  it("exige telefone válido e evidência quando autorização está ligada para admin", () => {
    const errs = validateBillingConsent({
      authorized: true,
      consent_evidence: "   ",
      telefone: "(11) 999",
      canEditConsent: true,
    });
    expect(errs.telefone).toBeTruthy();
    expect(errs.whatsapp_consent_evidence).toBeTruthy();
  });

  it("ignora validação de consentimento quando usuário não pode editar consentimento", () => {
    expect(
      validateBillingConsent({
        authorized: true,
        consent_evidence: "",
        telefone: null,
        canEditConsent: false,
      }),
    ).toEqual({});
  });
});

describe("buildBillingConsentUpsert", () => {
  const nowIso = "2026-12-02T03:00:00.000Z";

  it("não cria registro quando cliente novo ou sem registro anterior está desautorizado", () => {
    expect(
      buildBillingConsentUpsert({
        orgId: "org-1",
        clienteId: "cli-1",
        authorized: false,
        consentEvidence: "",
        existing: null,
        nowIso,
      }),
    ).toBeNull();
  });

  it("cria registro de autorização com evidência e timestamp ao habilitar", () => {
    expect(
      buildBillingConsentUpsert({
        orgId: "org-1",
        clienteId: "cli-1",
        authorized: true,
        consentEvidence: "  Cláusula 5 do contrato assinado em 01/12/2026  ",
        existing: null,
        nowIso,
      }),
    ).toEqual({
      org_id: "org-1",
      cliente_id: "cli-1",
      authorized: true,
      consent_evidence: "Cláusula 5 do contrato assinado em 01/12/2026",
      consent_recorded_at: nowIso,
      paused: false,
      updated_at: nowIso,
    });
  });

  it("ao desmarcar autorização existente, marca authorized=false, paused=true e preserva evidência antiga", () => {
    expect(
      buildBillingConsentUpsert({
        orgId: "org-1",
        clienteId: "cli-1",
        authorized: false,
        consentEvidence: "",
        existing: {
          authorized: true,
          consent_evidence: "Aceite via WhatsApp em 10/11/2026",
          consent_recorded_at: "2026-11-10T12:00:00.000Z",
          paused: false,
        },
        nowIso,
      }),
    ).toEqual({
      org_id: "org-1",
      cliente_id: "cli-1",
      authorized: false,
      consent_evidence: "Aceite via WhatsApp em 10/11/2026",
      consent_recorded_at: "2026-11-10T12:00:00.000Z",
      paused: true,
      updated_at: nowIso,
    });
  });

  it("não grava novamente se já estiver desautorizado e pausado", () => {
    expect(
      buildBillingConsentUpsert({
        orgId: "org-1",
        clienteId: "cli-1",
        authorized: false,
        consentEvidence: "Aceite antigo",
        existing: {
          authorized: false,
          consent_evidence: "Aceite antigo",
          consent_recorded_at: "2026-11-10T12:00:00.000Z",
          paused: true,
        },
        nowIso,
      }),
    ).toBeNull();
  });
});