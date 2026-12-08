import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/convite")({
  ssr: false,
  head: () => ({ meta: [{ title: "Convite — Irys OS" }, { name: "robots", content: "noindex" }] }),
  component: ConvitePage,
});

const KEY = "irys.convite";

function ConvitePage() {
  const navigate = useNavigate();
  const [estado, setEstado] = useState<"carregando" | "entrar" | "pronto" | "erro">("carregando");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const m = window.location.hash.match(/token=([0-9a-f]{64})/);
    if (m) {
      localStorage.setItem(KEY, m[1]);
      history.replaceState(null, "", "/convite");
    }
    const token = localStorage.getItem(KEY);
    if (!token) { setEstado("erro"); setMsg("Link de convite inválido."); return; }
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return setEstado("entrar");
      const { error } = await supabase.rpc("aceitar_convite", { _token: token });
      localStorage.removeItem(KEY);
      if (error) { setEstado("erro"); setMsg(error.message); } else setEstado("pronto");
    });
  }, []);

  return (
    <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col justify-center gap-4 p-6">
      {estado === "carregando" && <p className="text-sm text-muted-foreground">Validando convite…</p>}
      {estado === "entrar" && (<>
        <h1 className="text-xl font-semibold">Você foi convidada para uma equipe</h1>
        <p className="text-sm text-muted-foreground">Entre ou crie sua conta com o e-mail que recebeu o convite. Depois voltamos aqui automaticamente.</p>
        <Button onClick={() => navigate({ to: "/login" })}>Entrar</Button>
        <Button variant="outline" onClick={() => navigate({ to: "/auth" })}>Criar conta</Button>
      </>)}
      {estado === "pronto" && (<>
        <h1 className="text-xl font-semibold">Convite aceito</h1>
        <Button onClick={() => navigate({ to: "/admin/visao-geral" })}>Entrar na equipe</Button>
      </>)}
      {estado === "erro" && (<>
        <h1 className="text-xl font-semibold">Não foi possível aceitar</h1>
        <p role="alert" className="text-sm text-muted-foreground">{msg}</p>
        <Button variant="outline" onClick={() => navigate({ to: "/app" })}>Voltar</Button>
      </>)}
    </main>
  );
}
