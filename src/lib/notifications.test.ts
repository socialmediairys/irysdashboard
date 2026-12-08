import { describe, expect, it } from "vitest";
import {
  classifyEditorialEvent,
  filterNotifications,
  formatRelativeTimePt,
  resolveNotificationTarget,
  resolveNotificationTab,
  type AppNotification,
} from "./notifications";

const makeItem = (overrides: Partial<AppNotification>): AppNotification => ({
  id: "00000000-0000-4000-8000-000000000001",
  org_id: "1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b",
  recipient_user_id: "a8e67b3e-b0a1-4c06-85ce-2baf6aa9870d",
  tipo: "aprovacao_ideia",
  categoria: "aprovacoes",
  titulo: "Ideia aprovada pela cliente",
  resumo: "Unaessential · Post 1",
  entity_type: "conteudo",
  entity_id: "11111111-1111-4111-8111-111111111111",
  cliente_id: "22222222-2222-4222-8222-222222222222",
  actor_user_id: "33333333-3333-4333-8333-333333333333",
  event_id: "conteudo_evento:evt-1",
  metadata: {},
  read_at: null,
  created_at: "2026-12-06T23:00:00.000Z",
  ...overrides,
});

describe("classifyEditorialEvent", () => {
  it("classifica aprovação e ajuste de ideia corretamente", () => {
    expect(classifyEditorialEvent("avaliacao_ideia", "Ideia V1: aprovada")).toEqual({
      tipo: "aprovacao_ideia",
      categoria: "aprovacoes",
      titulo: "Ideia aprovada pela cliente",
    });
    expect(classifyEditorialEvent("avaliacao_ideia", "Ideia V2: alteracao_solicitada")).toEqual({
      tipo: "ajuste_ideia",
      categoria: "ajustes",
      titulo: "Ajuste solicitado na ideia",
    });
  });

  it("classifica aprovação e ajuste de arte e legenda corretamente", () => {
    expect(classifyEditorialEvent("avaliacao_cliente", "V1 · arte: aprovado")).toEqual({
      tipo: "aprovacao_conteudo",
      categoria: "aprovacoes",
      titulo: "Arte aprovada pela cliente",
    });
    expect(classifyEditorialEvent("avaliacao_cliente", "V1 · legenda: aprovado")).toEqual({
      tipo: "aprovacao_conteudo",
      categoria: "aprovacoes",
      titulo: "Legenda aprovada pela cliente",
    });
    expect(classifyEditorialEvent("avaliacao_cliente", "V1 · arte: alteracao_solicitada")).toEqual({
      tipo: "ajuste_conteudo",
      categoria: "ajustes",
      titulo: "Ajuste solicitado em arte",
    });
  });

  it("ignora eventos de sistema/rascunho e detalhes sem decisão", () => {
    expect(classifyEditorialEvent("criado", "Criado")).toBeNull();
    expect(classifyEditorialEvent("status", "rascunho -> producao")).toBeNull();
    expect(classifyEditorialEvent("ideia_enviada", "Ideia V1 enviada")).toBeNull();
    expect(classifyEditorialEvent("avaliacao_ideia", "Ideia V1: pendente")).toBeNull();
  });
});

describe("resolveNotificationTarget", () => {
  it("deriva rotas internas seguras e nunca aceita open redirect", () => {
    expect(
      resolveNotificationTarget({
        entity_type: "conteudo",
        entity_id: "11111111-1111-4111-8111-111111111111",
        cliente_id: null,
      }),
    ).toEqual({ to: "/admin/conteudo", search: { c: "11111111-1111-4111-8111-111111111111" } });

    expect(
      resolveNotificationTarget({
        entity_type: "conteudo",
        entity_id: "https://evil.example/phish",
        cliente_id: null,
      }),
    ).toEqual({ to: "/admin/notificacoes" });

    expect(resolveNotificationTarget({ entity_type: "cadastro", entity_id: null, cliente_id: null })).toEqual({
      to: "/admin/notificacoes", search: { tipo: "cadastros" },
    });
  });
});

describe("unified center routing", () => {
  it("opens the registrations tab for an admin from the bell", () => {
    expect(resolveNotificationTab("cadastros", true)).toBe("cadastros");
  });
  it("defaults the old registrations route to registrations for admins", () => {
    expect(resolveNotificationTab(undefined, true, true)).toBe("cadastros");
  });
  it("does not expose registrations tabs to non-admins", () => {
    expect(resolveNotificationTab("cadastros", false)).toBe("todas");
    expect(resolveNotificationTab(undefined, false, true)).toBe("todas");
  });
  it("opens all notifications with no filter and ignores injected URLs", () => {
    expect(resolveNotificationTab(undefined, true)).toBe("todas");
    expect(resolveNotificationTab("https://evil.example", true)).toBe("todas");
  });
  it("keeps valid notification tabs in the URL", () => {
    expect(resolveNotificationTab("aprovacoes", true)).toBe("aprovacoes");
    expect(resolveNotificationTab("nao_lidas", false)).toBe("nao_lidas");
  });
});

describe("filterNotifications & formatRelativeTimePt", () => {
  it("filtra por não lidas e categorias sem perder itens", () => {
    const list = [
      makeItem({ id: "1", categoria: "aprovacoes", read_at: null }),
      makeItem({ id: "2", categoria: "ajustes", read_at: "2026-12-06T23:10:00.000Z" }),
      makeItem({ id: "3", categoria: "comentarios", read_at: null }),
      makeItem({ id: "4", categoria: "outros", read_at: null }),
    ];
    expect(filterNotifications(list, "todas")).toHaveLength(4);
    expect(filterNotifications(list, "nao_lidas").map((i) => i.id)).toEqual(["1", "3", "4"]);
    expect(filterNotifications(list, "aprovacoes").map((i) => i.id)).toEqual(["1"]);
    expect(filterNotifications(list, "ajustes").map((i) => i.id)).toEqual(["2"]);
    expect(filterNotifications(list, "comentarios").map((i) => i.id)).toEqual(["3"]);
    expect(filterNotifications(list, "outros").map((i) => i.id)).toEqual(["4"]);
  });

  it("formata datas relativas em português", () => {
    const now = Date.parse("2026-12-06T23:30:00.000Z");
    expect(formatRelativeTimePt("2026-12-06T23:29:40.000Z", now)).toBe("agora");
    expect(formatRelativeTimePt("2026-12-06T23:15:00.000Z", now)).toBe("há 15 min");
    expect(formatRelativeTimePt("2026-12-06T20:30:00.000Z", now)).toBe("há 3 h");
    expect(formatRelativeTimePt("2026-12-05T20:30:00.000Z", now)).toBe("ontem");
  });
});
import { classifyDecisionEvent, resolveNotificationTab as rTab } from "./notifications";
describe("histórico de decisões", () => {
  it("classifica aprovação, ajuste e registro pelo painel", () => {
    expect(classifyDecisionEvent({ tipo: "avaliacao_ideia", detalhe: "Ideia V1: aprovada" }).kind).toBe("aprovacao");
    expect(classifyDecisionEvent({ tipo: "avaliacao_cliente", detalhe: "V2 · arte: alteracao_solicitada" }).kind).toBe("ajuste");
    expect(classifyDecisionEvent({ tipo: "producao_retirada", detalhe: "Produção V1 retirada" })).toEqual({ label: "Produção: retirada para revisão", kind: "outro" });
    expect(classifyDecisionEvent({ tipo: "ideia_reaberta", detalhe: "Ideia V1 reaberta" }).label).toBe("Ideia: aprovação reaberta");
    expect(classifyDecisionEvent({ tipo: "aprovacao_administrativa", detalhe: "Produção V1 · arte · Aprovação registrada pelo painel" })).toEqual({ label: "Arte/legenda aprovada (registrada pelo painel)", kind: "aprovacao" });
    expect(classifyDecisionEvent({ tipo: "ideia_aprovacao_registrada_painel", detalhe: null }).kind).toBe("aprovacao");
  });
  it("abre a aba de histórico pela URL", () => { expect(rTab("historico", false)).toBe("historico"); });
});
