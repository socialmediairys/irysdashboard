import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type OrganizationSummary = {
  id: string;
  name: string;
  created_at: string;
  suspensa_em: string | null;
  suspensa_motivo: string | null;
};

export type MyOrganizationSuspension = {
  suspended: boolean;
  organizationName: string | null;
  reason: string | null;
};

async function requirePlatformAdmin(context: {
  supabase: import("@supabase/supabase-js").SupabaseClient;
  userId: string;
}) {
  const { data, error } = await context.supabase
    .from("platform_admins")
    .select("user_id")
    .eq("user_id", context.userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Acesso exclusivo da administração da plataforma.");
}

/** Retorna somente o estado da organização vinculada ao usuário autenticado. */
export const getMyOrganizationSuspension = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyOrganizationSuspension> => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("org_id, cliente_id")
      .eq("id", context.userId)
      .maybeSingle();
    if (profileError) throw profileError;

    let orgId: string | null = profile?.org_id ?? null;
    if (!orgId) {
      // Perfil de cliente pode ter org_id nulo: resolver pelo vínculo real do cliente.
      const { data: customer, error: customerError } = await supabaseAdmin
        .from("clientes")
        .select("org_id")
        .eq("auth_user_id", context.userId)
        .maybeSingle();
      if (customerError) throw customerError;
      orgId = customer?.org_id ?? null;
    }
    if (!orgId) return { suspended: false, organizationName: null, reason: null };

    const { data: organization, error } = await supabaseAdmin
      .from("organizations")
      .select("name, suspensa_em, suspensa_motivo")
      .eq("id", orgId)
      .maybeSingle();
    if (error) throw error;
    return {
      suspended: Boolean(organization?.suspensa_em),
      organizationName: organization?.name ?? null,
      reason: organization?.suspensa_motivo ?? null,
    };
  });

/** RLS não expõe organizações alheias; esta lista usa service role SOMENTE após conferir platform_admins. */
export const listPlatformOrganizations = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<OrganizationSummary[]> => {
    await requirePlatformAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("organizations")
      .select("id,name,created_at,suspensa_em,suspensa_motivo")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as OrganizationSummary[];
  });

/** Chama as RPCs já existentes COM a sessão do operador. A autorização efetiva é no banco. */
export const changePlatformOrganizationSuspension = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { orgId: string; action: "suspend" | "reactivate"; reason?: string }) => {
    const orgId = input.orgId?.trim();
    if (!orgId || !/^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(orgId)) {
      throw new Error("Organização inválida.");
    }
    if (input.action !== "suspend" && input.action !== "reactivate") {
      throw new Error("Ação inválida.");
    }
    const reason = input.reason?.trim() ?? "";
    if (input.action === "suspend" && (reason.length < 5 || reason.length > 500)) {
      throw new Error("Informe um motivo entre 5 e 500 caracteres.");
    }
    return { orgId, action: input.action, reason };
  })
  .handler(async ({ context, data }) => {
    await requirePlatformAdmin(context);
    const result = data.action === "suspend"
      ? await context.supabase.rpc("plataforma_suspender_org", { _org_id: data.orgId, _motivo: data.reason })
      : await context.supabase.rpc("plataforma_reativar_org", { _org_id: data.orgId });
    if (result.error) throw result.error;
    return { ok: true as const };
  });
