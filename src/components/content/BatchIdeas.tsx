import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Send, CheckCheck, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { canSendProduction, ideaEligible, producaoFaltando, useContentActions, type Conteudo } from "@/lib/content";
import { canPanelApproveBatchItem } from "@/lib/panel-idea-approval";
import { toast } from "sonner";

type Result = { id: string; ok: boolean; motivo?: string; versao?: number };
type Etapa = "ideias" | "producao" | "aprovar_ideia" | "aprovar_arte" | "aprovar_legenda" | "aprovar_arte_legenda";
const LIMITE = 100;

function motivoProducao(c: Conteudo): string | null {
  const statusPermitido = ["planejado", "em_producao", "revisao_interna", "alteracao_solicitada"].includes(c.status);
  if (!statusPermitido) return c.status === "com_cliente" ? "Já enviada" : "Fora da etapa de produção";
  const jaEnviado = !!c.enviado_cliente_em || ["alteracao_solicitada", "aprovado", "agendado", "publicado"].includes(c.status);
  if (!canSendProduction(c.status_ideia, jaEnviado, !!c.ideia_reaberta_em)) return "Aguardando aprovação da ideia";
  return producaoFaltando(c.formato, c.legenda, c.midias ?? []);
}

function formatPill(c: Conteudo) {
  if (c.status === "com_cliente") return "Com cliente";
  if (c.status === "aprovado") return "Pronto para agendar";
  if (c.status === "agendado") return "Agendado";
  if (c.status === "publicado") return "Publicado";
  if (c.status === "revisao_interna") return "Revisão interna";
  if (c.status === "em_producao") return "Em produção";
  if (c.status === "planejado") return "Planejado";
  return c.status;
}

function helperText(modo: "envio" | "administrativa", etapa: Etapa) {
  if (modo === "administrativa") {
    if (etapa === "aprovar_ideia") return "Você vai registrar a aprovação da ideia em nome da administradora. O histórico deixará isso explícito.";
    if (etapa === "aprovar_arte") return "Você vai registrar somente a aprovação da arte para os conteúdos selecionados.";
    if (etapa === "aprovar_legenda") return "Você vai registrar somente a aprovação da legenda para os conteúdos selecionados.";
    return "Você vai registrar a aprovação da arte e da legenda em uma única ação administrativa.";
  }
  return etapa === "ideias"
    ? "Escolha as ideias prontas para enviar ao cliente na primeira aprovação."
    : "Escolha os conteúdos já produzidos para enviar arte e legenda à aprovação final do cliente.";
}

export function BatchIdeas({ items, scope }: { items: Conteudo[]; scope: string }) {
  const [etapa, setEtapa] = useState<Etapa>("ideias");
  const [modo, setModo] = useState<"envio" | "administrativa">("envio");
  const [selected, setSelected] = useState<string[]>([]);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [showBlocked, setShowBlocked] = useState(false);
  const attempt = useRef<{ key: string; items: { id: string; versao: number }[] } | null>(null);
  const a = useContentActions();
  const { data: adminOrgIds = [] } = useQuery({
    queryKey: ["panel-admin-org-ids"],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return [] as string[];
      const [membership, roles] = await Promise.all([
        supabase.from("memberships").select("org_id, role").eq("user_id", user.id).eq("role", "admin"),
        supabase.from("user_roles").select("role").eq("user_id", user.id),
      ]);
      if (membership.error || roles.error || roles.data.some((r) => r.role === "cliente")) return [] as string[];
      return membership.data.map((m) => m.org_id);
    },
  });
  const isAdmin = adminOrgIds.length > 0;

  useEffect(() => {
    if (!isAdmin && modo === "administrativa") {
      setModo("envio");
      setEtapa("ideias");
    }
  }, [isAdmin, modo]);

  useEffect(() => {
    setSelected([]);
    setResults([]);
    setShowBlocked(false);
    attempt.current = null;
  }, [scope, etapa, modo]);

  const aprovacao = etapa.startsWith("aprovar_");
  const canSelect = (c: Conteudo) => {
    if (etapa === "ideias") return ideaEligible(c);
    if (etapa === "producao") return motivoProducao(c) === null;
    return canPanelApproveBatchItem(!!c.org_id && adminOrgIds.includes(c.org_id), c, etapa);
  };

  const reason = (c: Conteudo) =>
    etapa === "ideias"
      ? c.status_ideia === "aguardando"
        ? "Já enviada ao cliente"
        : c.status_ideia === "aprovada"
          ? "Ideia já aprovada"
          : "Ideia incompleta"
      : etapa === "producao"
        ? motivoProducao(c)
        : c.status_ideia === "aprovada" && etapa === "aprovar_ideia"
          ? "Ideia já aprovada"
          : c.status === "alteracao_solicitada" || c.status_arte === "alteracao_solicitada" || c.status_legenda === "alteracao_solicitada"
            ? "Alteração solicitada: corrigir e reenviar"
            : "Não está aguardando esta aprovação";

  const eligible = items.filter(canSelect);
  const blocked = items.filter((c) => !canSelect(c));
  const chosen = items.filter((c) => selected.includes(c.id) && canSelect(c));
  const acaoLabel = etapa === "aprovar_ideia"
    ? "Aprovar ideias"
    : etapa === "aprovar_arte"
      ? "Aprovar artes"
      : etapa === "aprovar_legenda"
        ? "Aprovar legendas"
        : "Aprovar arte e legenda";

  const run = async () => {
    if (busy) return;
    if (etapa === "ideias") {
      attempt.current ??= { key: crypto.randomUUID(), items: chosen.map((c) => ({ id: c.id, versao: c.ideia_versao_atual })) };
    }
    setBusy(true);
    try {
      let outcome: Result[] = [];
      if (etapa === "ideias") {
        const { data, error } = await supabase.rpc("enviar_ideias_lote", { _itens: attempt.current!.items, _chave: attempt.current!.key });
        if (error) throw error;
        outcome = data as unknown as Result[];
        attempt.current = null;
      } else if (aprovacao) {
        const tabela = etapa === "aprovar_ideia" ? "conteudo_ideia_versoes" : "conteudo_versoes";
        const parte = etapa.replace("aprovar_", "");
        for (const c of chosen) {
          try {
            const numero = etapa === "aprovar_ideia" ? c.ideia_versao_atual : c.versao_atual;
            const { data: versao, error: buscaErro } = await supabase.from(tabela).select("id").eq("conteudo_id", c.id).eq("numero", numero).maybeSingle();
            if (buscaErro || !versao?.id) throw new Error(buscaErro?.message ?? "Versão atual não encontrada");
            const { error: rpcErro } = await (supabase as any).rpc("registrar_aprovacao_painel", { _versao_id: versao.id, _parte: parte });
            if (rpcErro) throw new Error(rpcErro.message);
            outcome.push({ id: c.id, ok: true });
          } catch (e) {
            outcome.push({ id: c.id, ok: false, motivo: e instanceof Error ? e.message : "Erro não identificado" });
          }
        }
      } else {
        for (const c of chosen) {
          const { data, error } = await supabase.from("conteudos").update({ status: "com_cliente" }).eq("id", c.id).eq("status", c.status).select("id");
          outcome.push({ id: c.id, ok: !error && !!data?.length, motivo: error?.message ?? (!data?.length ? "Status alterado. Atualize a página e tente novamente." : undefined) });
        }
      }

      setResults(outcome);
      setSelected(outcome.filter((r) => !r.ok).map((r) => r.id));
      setConfirm(false);
      a.refresh();

      const ok = outcome.filter((r) => r.ok).length;
      if (ok) {
        toast.success(aprovacao ? `${ok} aprovação(ões) administrativa(s) registrada(s).` : `${ok} ${etapa === "ideias" ? "ideia(s) enviada(s)" : "produção(ões) enviada(s)"} ao cliente.`);
      }
      if (outcome.some((r) => !r.ok)) {
        toast.warning("Alguns conteúdos não foram processados. Veja os motivos abaixo.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Não foi possível concluir a operação. Tente novamente.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4" aria-label="Envios e aprovações em lote">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold">Central de envios e aprovações</h3>
        <p className="text-xs text-muted-foreground">Escolha a ação, depois a etapa, e o sistema exibirá somente o que realmente pode ser processado agora.</p>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-lg border border-border p-3">
          <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">1. O que você quer fazer?</div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant={modo === "envio" ? "default" : "outline"} disabled={busy} onClick={() => { setModo("envio"); setEtapa("ideias"); }}>
              Enviar ao cliente
            </Button>
            {isAdmin && (
              <Button size="sm" variant={modo === "administrativa" ? "default" : "outline"} disabled={busy} onClick={() => { setModo("administrativa"); setEtapa("aprovar_ideia"); }}>
                Registrar aprovação administrativa
              </Button>
            )}
          </div>
        </div>

        <div className="rounded-lg border border-border p-3">
          <div className="mb-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">2. Qual etapa?</div>
          <div className="flex flex-wrap gap-2">
            {modo === "envio" ? (
              <>
                <Button size="sm" variant={etapa === "ideias" ? "default" : "outline"} disabled={busy} onClick={() => setEtapa("ideias")}>Ideias</Button>
                <Button size="sm" variant={etapa === "producao" ? "default" : "outline"} disabled={busy} onClick={() => setEtapa("producao")}>Arte e legenda</Button>
              </>
            ) : (
              ([
                ["aprovar_ideia", "Ideias"],
                ["aprovar_arte", "Artes"],
                ["aprovar_legenda", "Legendas"],
                ["aprovar_arte_legenda", "Arte + legenda"],
              ] as const).map(([valor, rotulo]) => (
                <Button key={valor} size="sm" variant={etapa === valor ? "default" : "outline"} disabled={busy} onClick={() => setEtapa(valor)}>
                  {rotulo}
                </Button>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-secondary/30 p-3 text-xs text-muted-foreground">
        {helperText(modo, etapa)}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-border p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Elegíveis</div>
          <div className="mt-1 text-2xl font-semibold">{eligible.length}</div>
        </div>
        <div className="rounded-lg border border-border p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Selecionados</div>
          <div className="mt-1 text-2xl font-semibold">{chosen.length}</div>
        </div>
        <div className="rounded-lg border border-border p-3">
          <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Fora da etapa</div>
          <div className="mt-1 text-2xl font-semibold">{blocked.length}</div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" disabled={busy || !eligible.length} onClick={() => { attempt.current = null; setSelected(eligible.slice(0, LIMITE).map((c) => c.id)); }}>
          Selecionar todas as elegíveis
        </Button>
        <Button size="sm" variant="ghost" disabled={busy || !selected.length} onClick={() => { attempt.current = null; setSelected([]); }}>
          Limpar seleção
        </Button>
        <div className="ml-auto flex items-center gap-2">
          <Button size="sm" variant="ghost" disabled={!blocked.length} onClick={() => setShowBlocked((v) => !v)}>
            {showBlocked ? <ChevronUp className="mr-1 h-4 w-4" /> : <ChevronDown className="mr-1 h-4 w-4" />}
            {showBlocked ? "Ocultar não elegíveis" : "Ver não elegíveis"}
          </Button>
          <Button size="sm" disabled={busy || (!chosen.length && !(etapa === "ideias" && attempt.current))} onClick={() => setConfirm(true)}>
            {aprovacao ? <CheckCheck className="mr-1 h-4 w-4" /> : <Send className="mr-1 h-4 w-4" />}
            {aprovacao ? acaoLabel : etapa === "ideias" ? "Enviar ideias" : "Enviar arte e legenda"}
          </Button>
        </div>
      </div>

      <div className="rounded-lg border border-border overflow-hidden">
        <div className="border-b border-border bg-secondary/20 px-3 py-2 text-xs font-medium text-muted-foreground">
          3. Selecione os conteúdos que serão processados agora
        </div>
        {!eligible.length ? (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">Nenhum conteúdo elegível nesta etapa com os filtros atuais.</div>
        ) : (
          <div className="max-h-72 overflow-y-auto divide-y divide-border">
            {eligible.map((c) => {
              const checked = selected.includes(c.id);
              return (
                <label key={c.id} className="flex items-start gap-3 px-3 py-3 text-sm hover:bg-secondary/20">
                  <Checkbox
                    aria-label={`Selecionar ${c.titulo || "Sem título"}`}
                    checked={checked}
                    disabled={busy}
                    onCheckedChange={(value) => {
                      attempt.current = null;
                      setSelected((old) => value ? [...old, c.id].slice(0, LIMITE) : old.filter((id) => id !== c.id));
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-medium">{c.titulo || "Sem título"}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span>{c.formato || "Sem formato"}</span>
                      <span>•</span>
                      <span>{formatPill(c)}</span>
                      {c.canal && (<><span>•</span><span>{c.canal}</span></>)}
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {showBlocked && !!blocked.length && (
        <div className="rounded-lg border border-border overflow-hidden">
          <div className="border-b border-border bg-secondary/20 px-3 py-2 text-xs font-medium text-muted-foreground">
            Conteúdos fora desta etapa
          </div>
          <div className="max-h-56 overflow-y-auto divide-y divide-border">
            {blocked.map((c) => (
              <div key={c.id} className="flex items-start justify-between gap-3 px-3 py-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{c.titulo || "Sem título"}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{reason(c)}</div>
                </div>
                <span className="rounded-full border border-border px-2 py-1 text-[11px] text-muted-foreground">{formatPill(c)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {!!results.length && (
        <div role="status" className="space-y-1 rounded-lg border border-border p-3 text-sm">
          <p className="font-medium">{results.filter((r) => r.ok).length} concluída(s) · {results.filter((r) => !r.ok).length} com erro</p>
          {results.filter((r) => !r.ok).map((r) => (
            <p key={r.id} className="text-muted-foreground">{items.find((c) => c.id === r.id)?.titulo ?? r.id}: {r.motivo}</p>
          ))}
        </div>
      )}

      <AlertDialog open={confirm} onOpenChange={(open) => !busy && setConfirm(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {aprovacao
                ? `Registrar ${chosen.length} aprovação(ões) administrativa(s)?`
                : `Enviar ${etapa === "ideias" ? attempt.current?.items.length ?? chosen.length : chosen.length} ${etapa === "ideias" ? "ideia(s)" : "produção(ões) final(is)"}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {aprovacao
                ? `Ação: ${acaoLabel}. Somente versões atuais e pendentes serão aprovadas. O histórico registrará que a ação foi feita por você, não pelo cliente.`
                : etapa === "ideias"
                  ? "Cada ideia será enviada para a primeira aprovação do cliente."
                  : "Cada arte e legenda será enviada à aprovação final do cliente. Somente conteúdos completos serão processados."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={(e) => { e.preventDefault(); void run(); }}>
              {busy ? "Processando…" : (aprovacao ? "Registrar aprovação" : "Confirmar envio")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
