import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  getMyOrganizationSuspension,
  type MyOrganizationSuspension,
} from "@/lib/organization-suspension.functions";
import { SuspendedOrganization } from "@/components/organization/SuspendedOrganization";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) throw redirect({ to: "/auth" });
    return { user: data.user };
  },
  component: AuthenticatedGate,
});

/** A interface não é a barreira de segurança: RLS/RPCs no Supabase continuam sendo a fonte de autorização. */
function AuthenticatedGate() {
  const getSuspension = useServerFn(getMyOrganizationSuspension);
  const [state, setState] = useState<
    | { status: "loading" }
    | { status: "ready"; data: MyOrganizationSuspension }
    | { status: "error" }
  >({ status: "loading" });

  const reload = useCallback(async () => {
    try {
      const data = await getSuspension();
      setState({ status: "ready", data });
    } catch {
      // Falha de rede não equivale a organização ativa. Não liberar a área até confirmar.
      setState({ status: "error" });
    }
  }, [getSuspension]);

  useEffect(() => {
    void reload();
    const onFocus = () => void reload();
    window.addEventListener("focus", onFocus);
    const interval = window.setInterval(() => void reload(), 45_000);
    return () => { window.removeEventListener("focus", onFocus); window.clearInterval(interval); };
  }, [reload]);

  if (state.status === "loading") {
    return <main className="grid min-h-screen place-items-center bg-background text-sm text-muted-foreground">Verificando acesso…</main>;
  }
  if (state.status === "error") {
    return <main className="grid min-h-screen place-items-center bg-background p-5"><section className="space-y-3 text-center"><h1 className="text-lg font-semibold">Não foi possível verificar o acesso</h1><p className="text-sm text-muted-foreground">Tente novamente. Nenhum dado foi alterado.</p><Button onClick={() => { setState({ status: "loading" }); void reload(); }}>Tentar novamente</Button></section></main>;
  }
  if (state.data.suspended) {
    return <SuspendedOrganization organizationName={state.data.organizationName} reason={state.data.reason} onRetry={reload} />;
  }
  return <Outlet />;
}
