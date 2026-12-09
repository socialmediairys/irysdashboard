import { useQuery } from "@tanstack/react-query";
import { UsersRound, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { SupabaseClient } from "@supabase/supabase-js";

type Info = { name: string; used: number; limit: number | null };
async function getPlanUsage(): Promise<Info> {
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError) throw authError;
  const id = auth.user?.id;
  if (!id) throw new Error("Sessão não encontrada");
  const [profile, platform] = await Promise.all([
    supabase.from("profiles").select("org_id").eq("id", id).maybeSingle(),
    supabase.from("platform_admins").select("user_id").eq("user_id", id).maybeSingle(),
  ]);
  if (profile.error) throw profile.error;
  if (platform.error) throw platform.error;
  const org = profile.data?.org_id;
  if (!org) throw new Error("Organização não encontrada");
  const { count, error: countingError } = await supabase.from("clientes")
    .select("id", { head: true, count: "exact" }).eq("org_id", org).neq("status_contrato", "cancelado");
  if (countingError) throw countingError;
  if (platform.data) return { name: "Irys · Plataforma", used: count ?? 0, limit: null };
  // As novas tabelas só entram nos tipos gerados após a migração e regeneração.
  const newTables = supabase as unknown as SupabaseClient;
  const { data: assignment, error: assignmentError } = await newTables.from("saas_organizacao_planos")
    .select("plano_codigo").eq("org_id", org).maybeSingle();
  if (assignmentError) throw assignmentError;
  const code = assignment?.plano_codigo || "solo";
  const { data: plan, error: planError } = await newTables.from("saas_planos")
    .select("nome,limite_clientes").eq("codigo", code).single();
  if (planError) throw planError;
  return { name: plan.nome, used: count ?? 0, limit: plan.limite_clientes };
}

export function ClientPlanUsage() {
  const { data, error, isLoading, refetch } = useQuery({
    queryKey: ["irys-saas-client-plan-usage"], queryFn: getPlanUsage,
    staleTime: 30_000, refetchOnWindowFocus: true,
  });
  return <section className="rounded-xl border border-border bg-card p-4" aria-label="Uso do plano">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="flex items-center gap-2 text-sm font-semibold"><UsersRound size={17}/> Uso do plano</span>
      <button type="button" onClick={() => void refetch()} className="text-xs text-muted-foreground underline">Atualizar</button>
    </div>
    {isLoading ? <p className="mt-2 text-xs text-muted-foreground">Carregando…</p> : error ?
      <p role="alert" className="mt-2 flex items-center gap-2 text-xs text-destructive"><AlertCircle size={14}/> Não foi possível consultar o plano. Verifique a migração.</p> : data ?
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs text-muted-foreground">{data.name}</span>
          <strong className="text-sm">{data.used} {data.limit===null ? "clientes" : `de ${data.limit} clientes`}</strong>
        </div>
        {data.limit!==null && <>
          <div className="h-1.5 overflow-hidden rounded-full bg-secondary"><div className="h-full rounded-full bg-primary" style={{width:`${Math.min(100,100*data.used/data.limit)}%`}}/></div>
          <p className="text-xs text-muted-foreground">{data.used>=data.limit ? "Limite atingido. Cancele um contrato ou solicite mudança de plano." : `${data.limit-data.used} vaga(s) disponível(is).`}</p>
        </>}
        <p className="text-[11px] text-muted-foreground">Contabiliza contratos ativos, pendentes e vencidos; cancelados não ocupam vaga.</p>
      </div> : null}
  </section>;
}
