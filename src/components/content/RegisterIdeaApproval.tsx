import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCheck } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { canRegisterIdeaApproval, type SentIdea } from "@/lib/panel-idea-approval";
import type { Conteudo } from "@/lib/content";

export function RegisterIdeaApproval({ c, sent, onDone }: { c: Conteudo; sent?: SentIdea; onDone: () => void }) {
  const [selected, setSelected] = useState<SentIdea | null>(null);
  const [busy, setBusy] = useState(false);
  const { data: isAdmin = false } = useQuery({
    queryKey: ["panel-idea-admin", c.org_id],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !c.org_id) return false;
      const [membership, roles] = await Promise.all([
        supabase.from("memberships").select("role").eq("org_id", c.org_id).eq("user_id", user.id),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      return !membership.error && !roles.error && membership.data.some((m) => m.role === "admin") &&
        roles.data.every((r) => r.role !== "cliente");
    },
  });
  const confirm = async () => {
    if (busy || !selected) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc("registrar_aprovacao_ideia_painel", { _versao_id: selected.id });
      if (error) {
        toast.error(error.message.includes("Atualize a tela") ? error.message : "Não foi possível registrar a aprovação. Atualize a tela e tente novamente.");
        setSelected(null); onDone(); return;
      }
      toast.success("Aprovação da ideia registrada pelo painel.");
      setSelected(null); onDone();
    } catch {
      toast.error("Não foi possível registrar a aprovação. Atualize a tela e tente novamente.");
      setSelected(null); onDone();
    } finally { setBusy(false); }
  };
  return <>
    {canRegisterIdeaApproval(isAdmin, c.status_ideia, c.ideia_versao_atual, sent) &&
      <Button size="sm" variant="outline" disabled={busy} onClick={() => sent && setSelected({ ...sent })}><CheckCheck />Registrar aprovação</Button>}
    <AlertDialog open={!!selected} onOpenChange={(open) => !open && !busy && setSelected(null)}>
      <AlertDialogContent><AlertDialogHeader>
        <AlertDialogTitle>Registrar aprovação da ideia V{selected?.numero}?</AlertDialogTitle>
        <AlertDialogDescription>Use esta opção se o cliente já confirmou esta versão por outro canal. A aprovação será registrada no histórico como realizada pelo painel.</AlertDialogDescription>
      </AlertDialogHeader><AlertDialogFooter>
        <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
        <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void confirm(); }}>{busy ? "Aguarde…" : "Confirmar"}</AlertDialogAction>
      </AlertDialogFooter></AlertDialogContent>
    </AlertDialog>
  </>;
}