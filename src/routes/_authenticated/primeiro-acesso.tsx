import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/_authenticated/primeiro-acesso")({
  ssr: false,
  component: PrimeiroAcesso,
});

function PrimeiroAcesso() {
  const navigate = useNavigate();
  const [etapa, setEtapa] = useState<"carregando" | "form" | "pronto" | "bloqueado">("carregando");
  const [nome, setNome] = useState("");
  const [responsavel, setResponsavel] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    void supabase.rpc("pode_criar_agencia").then(({ data }) => setEtapa(data === true ? "form" : "bloqueado"));
  }, []);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setErro(null);
    const { error } = await supabase.rpc("criar_agencia", { _nome: nome, _responsavel: responsavel });
    setEnviando(false);
    if (error) return setErro(error.message);
    setEtapa("pronto");
  }

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-lg flex-col justify-center gap-6 p-6">
      {etapa === "carregando" && <p className="text-sm text-muted-foreground">Carregando…</p>}
      {etapa === "bloqueado" && (
        <div className="space-y-3">
          <h1 className="text-xl font-semibold">Cadastro de agência indisponível</h1>
          <p className="text-sm text-muted-foreground">
            Esta conta não está liberada para criar uma agência ou já pertence a uma organização.
          </p>
          <Button onClick={() => navigate({ to: "/app" })}>Voltar</Button>
        </div>
      )}
      {etapa === "form" && (
        <form onSubmit={enviar} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold">Configure sua agência</h1>
            <p className="text-sm text-muted-foreground">Primeiro acesso: leva menos de um minuto.</p>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="nome-agencia">Nome da agência</Label>
            <Input id="nome-agencia" value={nome} onChange={(e) => setNome(e.target.value)} required minLength={2} maxLength={120} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="responsavel">Nome do responsável</Label>
            <Input id="responsavel" value={responsavel} onChange={(e) => setResponsavel(e.target.value)} required minLength={2} maxLength={120} />
          </div>
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <Button type="submit" disabled={enviando}>{enviando ? "Criando…" : "Criar agência"}</Button>
        </form>
      )}
      {etapa === "pronto" && (
        <div className="space-y-3">
          <h1 className="text-xl font-semibold">Agência criada</h1>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Cadastre seus clientes em Clientes.</li>
            <li>Planeje e envie conteúdos para aprovação em Conteúdo.</li>
            <li>Dê papéis à sua equipe em Equipe.</li>
          </ul>
          <Button onClick={() => navigate({ to: "/admin/visao-geral" })}>Começar</Button>
        </div>
      )}
    </main>
  );
}
