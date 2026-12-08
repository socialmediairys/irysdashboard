import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/admin/plataforma")({
  head: () => ({ meta: [{ title: "Liberação de agências — Irys OS" }] }),
  component: PlataformaPage,
});

type Lib = { email: string; criado_em: string; expira_em: string | null; usado_em: string | null; revogado_em: string | null; liberado_por: string | null };

function status(l: Lib) {
  if (l.usado_em) return "utilizada";
  if (l.revogado_em) return "revogada";
  if (l.expira_em && new Date(l.expira_em) <= new Date()) return "expirada";
  return "pendente";
}

function PlataformaPage() {
  const [permitido, setPermitido] = useState<boolean | null>(null);
  const [lista, setLista] = useState<Lib[]>([]);
  const [email, setEmail] = useState("");
  const [dias, setDias] = useState(14);
  const [erro, setErro] = useState<string | null>(null);

  async function carregar() {
    const { data } = await supabase.from("saas_liberacoes").select("email, criado_em, expira_em, usado_em, revogado_em, liberado_por").order("criado_em", { ascending: false });
    setLista((data ?? []) as Lib[]);
  }
  useEffect(() => {
    void supabase.from("platform_admins").select("user_id").then(({ data }) => {
      const ok = (data ?? []).length > 0;
      setPermitido(ok);
      if (ok) void carregar();
    });
  }, []);

  async function liberar(e: React.FormEvent) {
    e.preventDefault(); setErro(null);
    const { error } = await supabase.rpc("plataforma_liberar_email", { _email: email, _dias: dias });
    if (error) setErro(error.message); else setEmail("");
    await carregar();
  }
  async function revogar(em: string) {
    setErro(null);
    const { error } = await supabase.rpc("plataforma_revogar_liberacao", { _email: em });
    if (error) setErro(error.message);
    await carregar();
  }

  if (permitido === null) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (!permitido) return <p className="text-sm text-muted-foreground">Área exclusiva da administração da plataforma Irys.</p>;

  return (
    <div className="space-y-4">
      <PageHeader title="Liberação de agências" description="E-mails autorizados a criar uma agência no primeiro acesso. Cadastro público continua desativado." />
      <form onSubmit={liberar} className="grid gap-3 rounded-2xl bg-card p-5 shadow-card sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-end">
        <div className="space-y-1"><Label htmlFor="lib-email">E-mail</Label>
          <Input id="lib-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="lib-dias">Validade (dias)</Label>
          <Input id="lib-dias" type="number" min={1} max={90} className="w-24" value={dias} onChange={(e) => setDias(Number(e.target.value))} /></div>
        <Button type="submit">Liberar</Button>
      </form>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      <ul className="divide-y divide-border rounded-2xl bg-card px-5 text-sm shadow-card">
        {lista.length === 0 && <li className="py-3 text-xs text-muted-foreground">Nenhuma liberação.</li>}
        {lista.map((l) => (
          <li key={l.email} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-3" data-testid="liberacao">
            <div className="min-w-0">
              <p className="truncate">{l.email}</p>
              <p className="text-xs text-muted-foreground">
                {status(l)} · liberada em {new Date(l.criado_em).toLocaleDateString("pt-BR")}
                {l.expira_em ? ` · expira ${new Date(l.expira_em).toLocaleDateString("pt-BR")}` : ""}
              </p>
            </div>
            {status(l) === "pendente" && <Button size="sm" variant="ghost" onClick={() => void revogar(l.email)}>Revogar</Button>}
          </li>
        ))}
      </ul>
    </div>
  );
}
