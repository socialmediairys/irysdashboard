import { describe, expect, it, vi } from "vitest";

const fake = vi.hoisted(() => {
  const material = { id: "a", topico_id: "topic", tipo: "documento", titulo: "Material", url: null, ordem: 7 };
  const client = {
    from: (table: string) => {
      let projection = "";
      const q = {
        select: (fields: string) => { projection = fields; return q; },
        eq: () => q, in: () => q, order: () => q,
        maybeSingle: async () => ({ data: { id: "client", nome: "Test", status_cadastro: "ativo" }, error: null }),
        then: (resolve: (v: unknown) => unknown) => resolve({
          data: table === "conteudos_cliente" ? [{ ...material, ordem: projection.split(",").map((s) => s.trim()).includes("ordem") ? material.ordem : undefined }] : [],
          error: null,
        }),
      };
      return q;
    },
    rpc: async () => ({ data: true, error: null }),
  };
  return { client };
});
vi.mock("@tanstack/react-start", () => ({ createServerFn: () => {
  const builder = { middleware: () => builder, inputValidator: () => builder, handler: (fn: unknown) => fn };
  return builder;
} }));
vi.mock("@/integrations/supabase/auth-middleware", () => ({ requireSupabaseAuth: {} }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: fake.client }));

import { getMeuPortal, getPortalBySlug, getPortalPreviewByClienteId } from "./portal-conteudos.functions";

describe("saved client material order", () => {
  it.each([
    ["signed-in Portal", getMeuPortal, {}],
    ["slug Portal", getPortalBySlug, { slug: "test" }],
    ["admin preview", getPortalPreviewByClienteId, { clienteId: "client" }],
  ])("%s returns the saved order instead of zero", async (_, handler, data) => {
    const run = handler as unknown as (arg: unknown) => Promise<{ conteudos: { ordem: number }[] }>;
    const result = await run({ data, context: { supabase: fake.client, userId: "user" } });
    expect(result.conteudos[0].ordem).toBe(7);
  });
});