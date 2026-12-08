import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const PAPEIS = ["admin", "gestor", "editor", "social", "financeiro", "juridico"] as const;
type Papel = (typeof PAPEIS)[number];
type Convite = { id: string; email: string; role: string; criado_em: string; expira_em: string; aceito_em: string | null; revogado_em: string | null };

export function conviteStatus(c: Pick<Convite, "aceito_em" | "revogado_em" | "expira_em">, agora = new Date()) {
  if (c.aceito_em) return "aceito";
  if (c.revogado_em) return "revogado";
  if (new Date(c.expira_em) <= agora) return "expirado";
  return "pendente";
}

const linkDe = (token: string) => `${window.location.origin}/convite#token=${token}`;

export function InvitesPanel() {
  const [lista, setLista] = useState<Convite[]>([]);
  const [email, setEmail] = useState("");
  const [papel, setPapel] = useState<Papel>("editor");
  const [dias, setDias] = useState(7);
  const [link, setLink] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function carregar() {
    const { data } = await supabase
      .from("org_convites")
      .select("id, email, role, criado_em, expira_em, aceito_em, revogado_em")
      .order("criado_em", { ascending: false })
      .limit(50);
    setLista((data ?? []) as Convite[]);
  }
  useEffect(() => { void carregar(); }, []);

  async function run(fn: () => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
    if (ocupado) return;
    setOcupado(true); setErro(null); setLink(null);
    const { data, error } = await fn();
    setOcupado(false);
    if (error) setErro(error.message);
    else if (typeof data === "string") setLink(linkDe(data));
    await carregar();
  }

  return (
    <div className="space-y-4 rounded-2xl bg-card p-5 shadow-card">
      <div>
        <h2 className="font-semibold">Convites de colaboradores</h2>
        <p className="text-xs text-muted-foreground">
          O envio automático por e-mail ainda não está configurado: copie o link gerado e envie você mesma. Ele aparece uma única vez.
        </p>
      </div>
      <form
        className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:items-end"
        onSubmit={(e) => { e.preventDefault(); void run(() => supabase.rpc("org_criar_convite", { _email: email, _role: papel, _dias: dias })); }}
      >
        <div className="space-y-1"><Label htmlFor="conv-email">E-mail</Label>
          <Input id="conv-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="conv-papel">Papel</Label>
          <select id="conv-papel" className="h-10 rounded-md border border-border bg-background px-2 text-sm" value={papel} onChange={(e) => setPapel(e.target.value as Papel)}>
            {PAPEIS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select></div>
        <div className="space-y-1"><Label htmlFor="conv-dias">Validade (dias)</Label>
          <Input id="conv-dias" type="number" min={1} max={30} className="w-24" value={dias} onChange={(e) => setDias(Number(e.target.value))} /></div>
        <Button type="submit" disabled={ocupado}>Gerar convite</Button>
      </form>
      {erro && <p role="alert" className="text-sm text-destructive">{erro}</p>}
      {link && (
        <div className="space-y-1 rounded-lg border border-border p-3">
          <p className="text-xs text-muted-foreground">Link do convite (copie agora):</p>
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
            <Input readOnly value={link} aria-label="Link do convite" onFocus={(e) => e.currentTarget.select()} />
            <Button type="button" variant="outline" onClick={() => void navigator.clipboard?.writeText(link)}>Copiar</Button>
          </div>
        </div>
      )}
      <ul className="divide-y divide-border text-sm">
        {lista.length === 0 && <li className="py-2 text-xs text-muted-foreground">Nenhum convite ainda.</li>}
        {lista.map((c) => {
          const st = conviteStatus(c);
          return (
            <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 py-2" data-testid="convite">
              <div className="min-w-0">
                <p className="truncate">{c.email} · {c.role}</p>
                <p className="text-xs text-muted-foreground">{st} · expira {new Date(c.expira_em).toLocaleDateString("pt-BR")}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {st !== "aceito" && (
                  <Button size="sm" variant="outline" disabled={ocupado} onClick={() => void run(() => supabase.rpc("org_renovar_convite", { _id: c.id, _dias: dias }))}>Gerar novo link</Button>
                )}
                {st === "pendente" && (
                  <Button size="sm" variant="ghost" disabled={ocupado} onClick={() => void run(() => supabase.rpc("org_revogar_convite", { _id: c.id }))}>Revogar</Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
