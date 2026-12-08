import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Building2, PauseCircle, PlayCircle, RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  listPlatformOrganizations,
  changePlatformOrganizationSuspension,
  type OrganizationSummary,
} from "@/lib/organization-suspension.functions";

export const Route = createFileRoute("/_authenticated/admin/plataforma")({
  head: () => ({ meta: [{ title: "Administração da plataforma — Irys SM" }] }),
  component: PlataformaPage,
});

type Lib = {
  email: string;
  criado_em: string;
  expira_em: string | null;
  usado_em: string | null;
  revogado_em: string | null;
  liberado_por: string | null;
};

type PendingAction = { org: OrganizationSummary; kind: "suspend" | "reactivate" } | null;

const IRYS_ORG_ID = "1c6d3cbc-1e65-4f3f-be49-f3fb95fd189b";

function status(l: Lib) {
  if (l.usado_em) return "utilizada";
  if (l.revogado_em) return "revogada";
  if (l.expira_em && new Date(l.expira_em) <= new Date()) return "expirada";
  return "pendente";
}

function PlataformaPage() {
  const listOrganizations = useServerFn(listPlatformOrganizations);
  const changeSuspension = useServerFn(changePlatformOrganizationSuspension);
  const [permitido, setPermitido] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Lib[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationSummary[]>([]);
  const [email, setEmail] = useState("");
  const [dias, setDias] = useState(14);
  const [erro, setErro] = useState<string | null>(null);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [busyOrg, setBusyOrg] = useState(false);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [pending, setPending] = useState<PendingAction>(null);
  const [reason, setReason] = useState("");
  const [success, setSuccess] = useState<string | null>(null);

  async function carregar() {
    const { data, error } = await supabase
      .from("saas_liberacoes")
      .select("email,criado_em,expira_em,usado_em,revogado_em,liberado_por")
      .order("criado_em", { ascending: false });
    if (error) setErro(error.message);
    else setLista((data ?? []) as Lib[]);
  }

  async function carregarOrganizacoes() {
    setLoadingOrgs(true);
    setOrgError(null);
    try { setOrganizations(await listOrganizations()); }
    catch (err) { setOrgError(err instanceof Error ? err.message : "Não foi possível carregar as organizações."); }
    finally { setLoadingOrgs(false); }
  }

  useEffect(() => {
    let mounted = true;
    void supabase.from("platform_admins").select("user_id").then(({ data, error }) => {
      if (!mounted) return;
      const ok = !error && Boolean(data?.length);
      setPermitido(ok);
      if (ok) { void carregar(); void carregarOrganizacoes(); }
    });
    return () => { mounted = false; };
    // Intencional: carregamento inicial da página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function liberar(e: React.FormEvent) {
    e.preventDefault(); setErro(null);
    const { error } = await supabase.rpc("plataforma_liberar_email", { _email: email, _dias: dias });
    if (error) setErro(error.message);
    else { setEmail(""); await carregar(); }
  }
  async function revogar(em: string) {
    setErro(null);
    const { error } = await supabase.rpc("plataforma_revogar_liberacao", { _email: em });
    if (error) setErro(error.message);
    else await carregar();
  }
  async function confirmAction() {
    if (!pending || busyOrg) return;
    setBusyOrg(true);
    setOrgError(null);
    setSuccess(null);
    try {
      await changeSuspension({ data: {
        orgId: pending.org.id,
        action: pending.kind,
        ...(pending.kind === "suspend" ? { reason: reason.trim() } : {}),
      } });
      setSuccess(pending.kind === "suspend" ? `Organização ${pending.org.name} suspensa.` : `Organização ${pending.org.name} reativada.`);
      setPending(null);
      setReason("");
      await carregarOrganizacoes();
    } catch (err) { setOrgError(err instanceof Error ? err.message : "Não foi possível alterar a organização."); }
    finally { setBusyOrg(false); }
  }

  if (permitido === null) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!permitido) return <p className="text-sm text-muted-foreground">Área exclusiva da administração da plataforma Irys.</p>;

  return (
    <div className="space-y-6">
      <PageHeader title="Administração da plataforma" description="Gerencie agências e autorizações de cadastro. Os dados de cada organização continuam privados." />

      <section className="space-y-3 rounded-2xl border border-border bg-card p-4 sm:p-5" aria-labelledby="org-title">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="org-title" className="flex items-center gap-2 text-sm font-semibold"><Building2 size={17} /> Organizações</h2>
            <p className="mt-1 text-xs text-muted-foreground">Suspender bloqueia acessos sem apagar dados. Só a plataforma pode reativar.</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => void carregarOrganizacoes()} disabled={loadingOrgs}>
            <RefreshCw size={14} className={loadingOrgs ? "animate-spin" : ""}/> Atualizar
          </Button>
        </div>
        {success && <p role="status" className="rounded-md bg-secondary p-3 text-sm">{success}</p>}
        {orgError && <p role="alert" className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{orgError}</p>}
        {loadingOrgs && organizations.length === 0 ? <p className="text-sm text-muted-foreground">Carregando organizações…</p> : (
          <ul className="divide-y divide-border">
            {organizations.map(org => {
              const isMain = org.id === IRYS_ORG_ID;
              const suspended = Boolean(org.suspensa_em);
              return <li key={org.id} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{org.name} {isMain && <span className="text-xs text-muted-foreground">(Irys · protegida)</span>}</p>
                  <p className="text-xs text-muted-foreground">{suspended ? `Suspensa desde ${new Date(org.suspensa_em!).toLocaleString("pt-BR")}` : "Ativa"}</p>
                  {suspended && org.suspensa_motivo && <p className="mt-1 text-xs text-muted-foreground">Motivo: {org.suspensa_motivo}</p>}
                </div>
                <Button type="button" size="sm" variant="outline" disabled={isMain || busyOrg}
                  onClick={() => { setPending({ org, kind: suspended ? "reactivate" : "suspend" }); setReason(""); setOrgError(null); }}>
                  {suspended ? <PlayCircle size={15}/> : <PauseCircle size={15}/>}
                  {suspended ? "Reativar" : "Suspender"}
                </Button>
              </li>;
            })}
            {organizations.length === 0 && !loadingOrgs && <li className="py-3 text-sm text-muted-foreground">Nenhuma organização encontrada.</li>}
          </ul>
        )}
        {pending && <div className="space-y-3 rounded-xl border border-border bg-secondary/30 p-4" role="group" aria-label="Confirmar alteração de organização">
          <h3 className="text-sm font-semibold">{pending.kind === "suspend" ? "Confirmar suspensão" : "Confirmar reativação"} de {pending.org.name}</h3>
          <p className="text-xs text-muted-foreground">{pending.kind === "suspend" ? "Equipe e clientes perderão acesso aos dados enquanto a organização permanecer suspensa. Nenhum registro será apagado." : "O acesso será restaurado conforme as permissões existentes."}</p>
          {pending.kind === "suspend" && <div className="space-y-1"><Label htmlFor="suspend-reason">Motivo da suspensão</Label><Textarea id="suspend-reason" maxLength={500} rows={3} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explique por que o acesso será suspenso"/></div>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant={pending.kind === "suspend" ? "destructive" : "default"} disabled={busyOrg || (pending.kind === "suspend" && reason.trim().length < 5)} onClick={() => void confirmAction()}>
              {busyOrg ? "Processando…" : pending.kind === "suspend" ? "Confirmar suspensão" : "Confirmar reativação"}
            </Button>
            <Button type="button" variant="outline" disabled={busyOrg} onClick={() => { setPending(null); setReason(""); }}>Cancelar</Button>
          </div>
        </div>}
      </section>

      <section className="space-y-3" aria-labelledby="allow-title">
        <h2 id="allow-title" className="text-sm font-semibold">Liberação de novas agências</h2>
        <p className="text-xs text-muted-foreground">Somente e-mails liberados podem criar uma agência. O cadastro público permanece desativado.</p>
        <form onSubmit={liberar} className="grid gap-3 rounded-2xl bg-card p-5 shadow-card sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
          <div className="space-y-1"><Label htmlFor="lib-email">E-mail</Label>
            <Input id="lib-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></div>
          <div className="space-y-1"><Label htmlFor="lib-dias">Validade (dias)</Label>
            <Input id="lib-dias" type="number" min={1} max={90} className="w-24" value={dias} onChange={e => setDias(Number(e.target.value))} /></div>
          <Button type="submit">Liberar</Button>
        </form>
        {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
        <ul className="divide-y divide-border rounded-2xl bg-card px-5 text-sm shadow-card">
          {lista.length === 0 && <li className="py-3 text-xs text-muted-foreground">Nenhuma liberação.</li>}
          {lista.map(l => <li key={l.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3">
            <div className="min-w-0"><p className="truncate">{l.email}</p><p className="text-xs text-muted-foreground">{status(l)} · liberada em {new Date(l.criado_em).toLocaleDateString("pt-BR")}{l.expira_em ? ` · expira ${new Date(l.expira_em).toLocaleDateString("pt-BR")}` : ""}</p></div>
            {status(l) === "pendente" && <Button size="sm" variant="ghost" onClick={() => void revogar(l.email)}>Revogar</Button>}
          </li>)}
        </ul>
      </section>
    </div>
  );
}
