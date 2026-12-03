import { useCallback, useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { StatusBadge } from "@/components/ui/status-badge";
import { EmptyState } from "@/components/ui/empty-state";
import { MetricCard } from "@/components/ui/metric-card";
import { toast } from "sonner";
import { AlertTriangle, CalendarCheck2, CheckCircle2, PauseCircle, PlayCircle, Repeat, XCircle } from "lucide-react";
import {
  currentCompetenciaMonth,
  formatCompetenciaLabel,
  isSchemaUnavailableError,
  resolveBillingDueDate,
  toCompetenciaDate,
  validateMensalidadeConfig,
  type EntradaCompetencia,
  type GeracaoResultado,
  type MensalidadeRecorrente,
} from "@/lib/mensalidades-competencia";

type ClienteMin = { id: string; nome: string; status_contrato: string; valor_mensal: number | null };

const brl = (v: number) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDate = (d: string | null | undefined) => (d ? new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("pt-BR") : "—");
const todayIso = () => new Date().toISOString().slice(0, 10);

export function MensalidadesCompetencia({ onUpdated }: { onUpdated?: () => void }) {
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [clientes, setClientes] = useState<ClienteMin[]>([]);
  const [mensalidades, setMensalidades] = useState<MensalidadeRecorrente[]>([]);
  const [entradas, setEntradas] = useState<EntradaCompetencia[]>([]);
  const [mesSelecionado, setMesSelecionado] = useState(currentCompetenciaMonth());
  const [preview, setPreview] = useState<GeracaoResultado | null>(null);
  const [busy, setBusy] = useState(false);

  const [editingClienteId, setEditingClienteId] = useState<string | null>(null);
  const [cfg, setCfg] = useState({ valor: "", dia_vencimento: "10", competencia_inicial: currentCompetenciaMonth(), ativo: false, observacao: "" });

  const [baixaId, setBaixaId] = useState<string | null>(null);
  const [baixaData, setBaixaData] = useState(todayIso());

  const carregar = useCallback(async () => {
    setLoading(true);
    setSchemaMissing(false);
    try {
      const [cRes, mRes, eRes] = await Promise.all([
        supabase.from("clientes").select("id,nome,status_contrato,valor_mensal").order("nome"),
        supabase.from("mensalidades_recorrentes").select("*").is("cancelado_em", null).order("created_at", { ascending: false }),
        supabase
          .from("entradas_financeiras")
          .select("id,cliente_id,descricao,valor,data_ref,competencia,data_vencimento,data_pagamento,status_pagamento,mensalidade_recorrente_id")
          .order("data_ref", { ascending: false })
          .limit(300),
      ]);
      for (const r of [cRes, mRes, eRes]) if (r.error) throw r.error;
      setClientes((cRes.data ?? []) as ClienteMin[]);
      setMensalidades((mRes.data ?? []) as MensalidadeRecorrente[]);
      setEntradas((eRes.data ?? []) as EntradaCompetencia[]);
    } catch (err) {
      if (isSchemaUnavailableError(err)) setSchemaMissing(true);
      else toast.error(err instanceof Error ? err.message : "Não foi possível carregar as mensalidades.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  const clienteMap = useMemo(() => new Map(clientes.map((c) => [c.id, c])), [clientes]);
  const mensalidadePorCliente = useMemo(() => new Map(mensalidades.map((m) => [m.cliente_id, m])), [mensalidades]);

  const compIso = toCompetenciaDate(mesSelecionado);
  const hoje = todayIso();

  const entradasDoMes = useMemo(() => {
    if (!compIso) return [];
    const ym = compIso.slice(0, 7);
    return entradas.filter((e) => (e.competencia ? e.competencia === compIso : e.data_ref.slice(0, 7) === ym));
  }, [entradas, compIso]);

  const metricas = useMemo(() => {
    let previsto = 0;
    let recebido = 0;
    let atrasadas = 0;
    let pendentes = 0;
    for (const e of entradasDoMes) {
      const v = Number(e.valor || 0);
      previsto += v;
      if (e.status_pagamento === "pago") recebido += v;
      else {
        pendentes += v;
        if (resolveBillingDueDate(e) < hoje) atrasadas += v;
      }
    }
    return { previsto, recebido, atrasadas, pendentes };
  }, [entradasDoMes, hoje]);

  function abrirConfig(cliente: ClienteMin) {
    const existing = mensalidadePorCliente.get(cliente.id);
    setEditingClienteId(cliente.id);
    setCfg({
      valor: existing ? String(existing.valor) : cliente.valor_mensal && cliente.valor_mensal > 0 ? String(cliente.valor_mensal) : "",
      dia_vencimento: existing ? String(existing.dia_vencimento) : "10",
      competencia_inicial: existing ? existing.competencia_inicial.slice(0, 7) : mesSelecionado,
      ativo: existing ? existing.ativo : false,
      observacao: existing?.observacao ?? "",
    });
  }

  async function salvarConfig(e: React.FormEvent) {
    e.preventDefault();
    if (!editingClienteId) return;
    const valor = Number(cfg.valor);
    const dia = Number(cfg.dia_vencimento);
    const err = validateMensalidadeConfig({ valor, dia_vencimento: dia, competencia_inicial: cfg.competencia_inicial });
    if (err) {
      toast.error(err);
      return;
    }
    const compInicial = toCompetenciaDate(cfg.competencia_inicial)!;
    const existing = mensalidadePorCliente.get(editingClienteId);
    setBusy(true);
    try {
      if (existing) {
        const { error } = await supabase
          .from("mensalidades_recorrentes")
          .update({
            valor,
            dia_vencimento: dia,
            competencia_inicial: compInicial,
            efetivo_de: compIso ?? compInicial,
            ativo: cfg.ativo,
            observacao: cfg.observacao.trim() || null,
          })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("mensalidades_recorrentes").insert({
          cliente_id: editingClienteId,
          valor,
          dia_vencimento: dia,
          competencia_inicial: compInicial,
          efetivo_de: compInicial,
          ativo: cfg.ativo,
          observacao: cfg.observacao.trim() || null,
        });
        if (error) throw error;
      }
      toast.success("Configuração de mensalidade salva.");
      setEditingClienteId(null);
      setPreview(null);
      await carregar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar a configuração.");
    } finally {
      setBusy(false);
    }
  }

  async function alternarPausa(m: MensalidadeRecorrente) {
    setBusy(true);
    try {
      const { error } = await supabase
        .from("mensalidades_recorrentes")
        .update({ pausado_em: m.pausado_em ? null : new Date().toISOString() })
        .eq("id", m.id);
      if (error) throw error;
      toast.success(m.pausado_em ? "Mensalidade retomada." : "Mensalidade pausada.");
      setPreview(null);
      await carregar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar.");
    } finally {
      setBusy(false);
    }
  }

  async function cancelarMensalidade(m: MensalidadeRecorrente) {
    if (!confirm("Cancelar esta recorrência? Lançamentos já gerados ou pagos serão preservados.")) return;
    setBusy(true);
    try {
      const { error } = await supabase
        .from("mensalidades_recorrentes")
        .update({ ativo: false, cancelado_em: new Date().toISOString() })
        .eq("id", m.id);
      if (error) throw error;
      toast.success("Recorrência cancelada.");
      setPreview(null);
      await carregar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível cancelar.");
    } finally {
      setBusy(false);
    }
  }

  async function executarGeracao(dryRun: boolean) {
    if (!compIso) {
      toast.error("Selecione uma competência válida.");
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("gerar_mensalidades_competencia", {
        _competencia: compIso,
        _dry_run: dryRun,
      });
      if (error) throw error;
      const resultado = data as unknown as GeracaoResultado;
      setPreview(resultado);
      if (!dryRun) {
        toast.success(`${resultado.resumo.geradas} cobrança(s) pendente(s) gerada(s) para ${formatCompetenciaLabel(compIso)}.`);
        await carregar();
        onUpdated?.();
      }
    } catch (error) {
      if (isSchemaUnavailableError(error)) setSchemaMissing(true);
      else toast.error(error instanceof Error ? error.message : "Não foi possível processar a competência.");
    } finally {
      setBusy(false);
    }
  }

  async function registrarPagamento(entrada: EntradaCompetencia) {
    if (!baixaData) {
      toast.error("Informe a data do pagamento.");
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase
        .from("entradas_financeiras")
        .update({ status_pagamento: "pago", data_pagamento: baixaData })
        .eq("id", entrada.id);
      if (error) throw error;
      toast.success("Pagamento registrado.");
      setBaixaId(null);
      await carregar();
      onUpdated?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível registrar o pagamento.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p className="py-8 text-sm text-muted-foreground">Carregando mensalidades por competência...</p>;

  if (schemaMissing) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-start gap-3">
          <AlertTriangle className="mt-0.5 text-destructive" size={18} />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-foreground">Instalação de mensalidades recorrentes pendente neste ambiente</p>
            <p className="text-muted-foreground">
              A tabela <code>mensalidades_recorrentes</code> ou os campos de competência ainda não foram aplicados neste banco.
              Aplique a migração versionada antes de ativar a geração de mensalidades.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricCard label={`Previsto (${formatCompetenciaLabel(compIso)})`} value={brl(metricas.previsto)} />
        <MetricCard label="Recebido na competência" value={brl(metricas.recebido)} />
        <MetricCard label="Pendente" value={brl(metricas.pendentes)} />
        <MetricCard label="Atrasadas" value={brl(metricas.atrasadas)} />
      </div>

      {/* Geração manual com preview */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <CalendarCheck2 size={17} /> Gerar competências do mês
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Acionamento manual apenas para clientes com mensalidade ativa (opt-in). Sempre revise a prévia antes de gerar.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-2">
            <div>
              <Label htmlFor="mes-competencia" className="text-xs">Competência</Label>
              <Input
                id="mes-competencia"
                type="month"
                value={mesSelecionado}
                onChange={(e) => {
                  setMesSelecionado(e.target.value);
                  setPreview(null);
                }}
                className="h-9 w-40"
              />
            </div>
            <Button type="button" variant="outline" disabled={busy} onClick={() => void executarGeracao(true)}>
              Pré-visualizar
            </Button>
            <Button
              type="button"
              disabled={busy || !preview || !preview.dry_run || preview.resumo.a_gerar === 0}
              onClick={() => void executarGeracao(false)}
            >
              Gerar pendentes ({preview?.dry_run ? preview.resumo.a_gerar : 0})
            </Button>
          </div>
        </div>

        {preview && (
          <div className="space-y-3 border-t border-border pt-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <StatusBadge variant="info">A gerar: {preview.resumo.a_gerar}</StatusBadge>
              {preview.resumo.geradas > 0 && <StatusBadge variant="success">Geradas: {preview.resumo.geradas}</StatusBadge>}
              <StatusBadge variant="neutral">Já geradas: {preview.resumo.ja_geradas}</StatusBadge>
              {preview.resumo.conflitos > 0 && <StatusBadge variant="warning">Conflitos: {preview.resumo.conflitos}</StatusBadge>}
              <StatusBadge variant="neutral">Ignoradas: {preview.resumo.ignoradas}</StatusBadge>
            </div>
            {preview.itens.length === 0 ? (
              <p className="text-xs text-muted-foreground">Nenhuma mensalidade recorrente configurada ainda.</p>
            ) : (
              <div className="divide-y divide-border rounded-xl border border-border">
                {preview.itens.map((item) => (
                  <div key={item.mensalidade_id} className="flex flex-col gap-1 p-3 text-xs sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-medium text-foreground">{item.cliente_nome} · {brl(item.valor)} · Venc. {fmtDate(item.data_vencimento)}</p>
                      <p className="text-muted-foreground">{item.motivo}</p>
                    </div>
                    <StatusBadge
                      variant={
                        item.acao === "gerada" ? "success"
                          : item.acao === "a_gerar" ? "info"
                            : item.acao === "conflito" ? "warning"
                              : "neutral"
                      }
                    >
                      {item.acao === "a_gerar" ? "A gerar"
                        : item.acao === "gerada" ? "Gerada"
                          : item.acao === "ja_gerada" ? "Já gerada"
                            : item.acao === "conflito" ? "Conflito"
                              : "Ignorada"}
                    </StatusBadge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Configuração por cliente */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-4">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Repeat size={17} /> Configuração de mensalidade por cliente
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Nenhuma cobrança é gerada sem ativação explícita. Reajustes valem para competências futuras sem alterar lançamentos pagos.
          </p>
        </div>

        {editingClienteId && (
          <form onSubmit={salvarConfig} className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-secondary/30 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-4 flex items-center justify-between">
              <p className="text-sm font-semibold">{clienteMap.get(editingClienteId)?.nome}</p>
              <Button type="button" variant="ghost" size="sm" onClick={() => setEditingClienteId(null)}>Fechar</Button>
            </div>
            <div>
              <Label className="text-xs">Valor mensal (R$)</Label>
              <Input type="number" step="0.01" min="0.01" value={cfg.valor} onChange={(e) => setCfg({ ...cfg, valor: e.target.value })} required />
            </div>
            <div>
              <Label className="text-xs">Dia de vencimento (1–31)</Label>
              <Input type="number" min={1} max={31} value={cfg.dia_vencimento} onChange={(e) => setCfg({ ...cfg, dia_vencimento: e.target.value })} required />
            </div>
            <div>
              <Label className="text-xs">Competência inicial</Label>
              <Input type="month" value={cfg.competencia_inicial} onChange={(e) => setCfg({ ...cfg, competencia_inicial: e.target.value })} required />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <Switch id="mensalidade-ativa" checked={cfg.ativo} onCheckedChange={(v) => setCfg({ ...cfg, ativo: v })} />
              <Label htmlFor="mensalidade-ativa" className="cursor-pointer text-xs">Ativar geração (opt-in)</Label>
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label className="text-xs">Observação interna (opcional)</Label>
              <Input value={cfg.observacao} onChange={(e) => setCfg({ ...cfg, observacao: e.target.value })} placeholder="Ex.: adicional de R$ 50 cobrado à parte" />
            </div>
            <div className="flex items-end justify-end">
              <Button type="submit" disabled={busy}>Salvar configuração</Button>
            </div>
          </form>
        )}

        <div className="divide-y divide-border">
          {clientes.map((c) => {
            const m = mensalidadePorCliente.get(c.id);
            return (
              <div key={c.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">{c.nome}</p>
                    <StatusBadge variant={c.status_contrato === "ativo" ? "success" : "neutral"}>{c.status_contrato}</StatusBadge>
                    {m ? (
                      <StatusBadge variant={m.pausado_em ? "warning" : m.ativo ? "info" : "neutral"}>
                        {m.pausado_em ? "Pausada" : m.ativo ? "Ativa" : "Inativa (opt-in pendente)"}
                      </StatusBadge>
                    ) : (
                      <StatusBadge variant="neutral">Não configurada</StatusBadge>
                    )}
                  </div>
                  {m && (
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {brl(m.valor)} · Dia {m.dia_vencimento} · Início {formatCompetenciaLabel(m.competencia_inicial)}
                      {m.observacao ? ` · ${m.observacao}` : ""}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => abrirConfig(c)}>
                    {m ? "Editar" : "Configurar"}
                  </Button>
                  {m && (
                    <>
                      <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => void alternarPausa(m)}>
                        {m.pausado_em ? <><PlayCircle size={14} className="mr-1" />Retomar</> : <><PauseCircle size={14} className="mr-1" />Pausar</>}
                      </Button>
                      <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={() => void cancelarMensalidade(m)}>
                        <XCircle size={14} className="mr-1" />Cancelar
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Histórico da competência + baixa manual */}
      <section className="rounded-2xl border border-border bg-card p-5 shadow-card space-y-3">
        <h2 className="text-base font-semibold">Lançamentos da competência {formatCompetenciaLabel(compIso)}</h2>
        {entradasDoMes.length === 0 ? (
          <EmptyState
            icon={<CalendarCheck2 size={20} />}
            title="Nenhum lançamento nesta competência"
            description="Use o botão Pré-visualizar acima para verificar mensalidades elegíveis."
          />
        ) : (
          <div className="divide-y divide-border">
            {entradasDoMes.map((e) => {
              const venc = resolveBillingDueDate(e);
              const pago = e.status_pagamento === "pago";
              const atrasada = !pago && venc < hoje;
              return (
                <div key={e.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium">
                      {e.cliente_id ? clienteMap.get(e.cliente_id)?.nome ?? "Cliente" : "Sem cliente"} · {e.descricao}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Competência {formatCompetenciaLabel(e.competencia ?? e.data_ref)} · Venc. {fmtDate(venc)}
                      {e.data_pagamento ? ` · Pago em ${fmtDate(e.data_pagamento)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{brl(e.valor)}</span>
                    <StatusBadge variant={pago ? "success" : atrasada ? "danger" : "warning"}>
                      {pago ? "Pago" : atrasada ? "Atrasada" : "Pendente"}
                    </StatusBadge>
                    {!pago && (
                      baixaId === e.id ? (
                        <div className="flex items-center gap-1.5">
                          <Input type="date" value={baixaData} onChange={(ev) => setBaixaData(ev.target.value)} className="h-8 w-36 text-xs" />
                          <Button type="button" size="sm" disabled={busy} onClick={() => void registrarPagamento(e)}>
                            <CheckCircle2 size={14} className="mr-1" />Confirmar
                          </Button>
                          <Button type="button" size="sm" variant="ghost" onClick={() => setBaixaId(null)}>Cancelar</Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => {
                            setBaixaId(e.id);
                            setBaixaData(todayIso());
                          }}
                        >
                          Registrar pagamento
                        </Button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}