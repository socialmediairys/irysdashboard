import { LockKeyhole, RefreshCw, LogOut } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";

export function SuspendedOrganization({
  organizationName, reason, onRetry,
}: {
  organizationName: string | null;
  reason: string | null;
  onRetry: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const retry = async () => { setBusy(true); try { await onRetry(); } finally { setBusy(false); } };
  const signOut = async () => {
    await supabase.auth.signOut();
    void navigate({ to: "/login" });
  };
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <section className="w-full max-w-lg space-y-4 rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8" aria-labelledby="suspension-title">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-foreground"><LockKeyhole size={22} /></span>
        <h1 id="suspension-title" className="text-xl font-semibold text-foreground">Acesso temporariamente suspenso</h1>
        <p className="text-sm text-muted-foreground">
          {organizationName ? `O acesso à organização ${organizationName} está temporariamente suspenso.` : "O acesso à sua organização está temporariamente suspenso."}
          {" "}Seus dados não foram excluídos.
        </p>
        {reason && <div className="rounded-lg bg-secondary p-3 text-left text-sm text-foreground"><strong>Motivo informado:</strong> {reason}</div>}
        <p className="text-sm text-muted-foreground">Para solicitar informações ou regularizar o acesso, entre em contato com o suporte do Irys pelos canais de atendimento habituais.</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button type="button" onClick={() => void retry()} disabled={busy}><RefreshCw size={15} className={busy ? "animate-spin" : ""} /> Verificar acesso novamente</Button>
          <Button type="button" variant="outline" onClick={() => void signOut()}><LogOut size={15}/> Sair da conta</Button>
        </div>
      </section>
    </main>
  );
}
