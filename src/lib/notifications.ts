import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type NotificationCategory = "aprovacoes" | "ajustes" | "comentarios" | "outros";
export type NotificationFilter = "todas" | "nao_lidas" | NotificationCategory;
export type NotificationEntityType = "conteudo" | "cadastro" | "cliente" | "tarefa";

export interface AppNotification {
  id: string;
  org_id: string;
  recipient_user_id: string;
  tipo: string;
  categoria: NotificationCategory;
  titulo: string;
  resumo: string | null;
  entity_type: NotificationEntityType;
  entity_id: string | null;
  cliente_id: string | null;
  actor_user_id: string | null;
  event_id: string;
  metadata: Record<string, unknown> | null;
  read_at: string | null;
  created_at: string;
}

export type SafeNotificationTarget =
  | { to: "/admin/conteudo"; search?: { c?: string } }
  | { to: "/admin/clientes/$clienteId"; params: { clienteId: string }; search: { tab: "conteudos" } }
  | { to: "/admin/sprints" }
  | { to: "/admin/notificacoes"; search?: { tipo: "cadastros" } };

export type NotificationCenterTab = NotificationFilter | "cadastros" | "historico";
export function resolveNotificationTab(tipo: unknown, admin: boolean, legacy = false): NotificationCenterTab {
  if (tipo === "cadastros" || (legacy && tipo === undefined)) return admin ? "cadastros" : "todas";
  if (tipo === "historico") return "historico";
  if (tipo === "nao_lidas" || tipo === "aprovacoes" || tipo === "ajustes" || tipo === "comentarios") return tipo;
  return "todas";
}

export function notificationCategoryLabel(n: Pick<AppNotification, "entity_type" | "categoria">): string {
  if (n.entity_type === "cadastro") return "Cadastros";
  return { aprovacoes: "Aprovações", ajustes: "Ajustes", comentarios: "Comentários", outros: "Outros" }[n.categoria];
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Deriva rota interna segura exclusivamente no frontend (nunca open redirect vindo do banco). */
export function resolveNotificationTarget(n: Pick<AppNotification, "entity_type" | "entity_id" | "cliente_id">): SafeNotificationTarget {
  const entityId = n.entity_id && UUID_RE.test(n.entity_id) ? n.entity_id : null;
  const clienteId = n.cliente_id && UUID_RE.test(n.cliente_id) ? n.cliente_id : null;

  if (n.entity_type === "conteudo" && entityId) {
    return { to: "/admin/conteudo", search: { c: entityId } };
  }
  if (n.entity_type === "cadastro") {
    return { to: "/admin/notificacoes", search: { tipo: "cadastros" } };
  }
  const resolvedClienteId = entityId ?? clienteId;
  if (n.entity_type === "cliente" && resolvedClienteId) {
    return { to: "/admin/clientes/$clienteId", params: { clienteId: resolvedClienteId }, search: { tab: "conteudos" } };
  }
  if (n.entity_type === "tarefa") {
    return { to: "/admin/sprints" };
  }
  return { to: "/admin/notificacoes" };
}

/** Classifica eventos editoriais (espelha a regra do trigger no banco para validação e testes). */
export function classifyEditorialEvent(
  tipo: string,
  detalhe: string | null | undefined,
): { tipo: string; categoria: NotificationCategory; titulo: string } | null {
  if (tipo !== "avaliacao_ideia" && tipo !== "avaliacao_cliente") return null;
  const d = (detalhe ?? "").toLowerCase();
  const isAjuste = /(alteracao|ajuste|reprov|recus|rejeit)/.test(d);
  const isAprovacao = !isAjuste && /aprovad/.test(d);
  if (!isAjuste && !isAprovacao) return null;

  if (tipo === "avaliacao_ideia") {
    return isAjuste
      ? { tipo: "ajuste_ideia", categoria: "ajustes", titulo: "Ajuste solicitado na ideia" }
      : { tipo: "aprovacao_ideia", categoria: "aprovacoes", titulo: "Ideia aprovada pela cliente" };
  }

  const parte = d.includes("arte") ? "arte" : d.includes("legenda") ? "legenda" : "conteúdo";
  if (isAjuste) {
    return { tipo: "ajuste_conteudo", categoria: "ajustes", titulo: `Ajuste solicitado em ${parte}` };
  }
  const cap = parte.charAt(0).toUpperCase() + parte.slice(1);
  return { tipo: "aprovacao_conteudo", categoria: "aprovacoes", titulo: `${cap} aprovada pela cliente` };
}

export function filterNotifications(items: AppNotification[], filter: NotificationFilter): AppNotification[] {
  if (filter === "todas") return items;
  if (filter === "nao_lidas") return items.filter((n) => !n.read_at);
  return items.filter((n) => n.categoria === filter);
}

export function formatRelativeTimePt(iso: string, nowMs = Date.now()): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return "";
  const diffSec = Math.max(0, Math.floor((nowMs - ts) / 1000));
  if (diffSec < 60) return "agora";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `há ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return "ontem";
  if (diffDays < 7) return `há ${diffDays} dias`;
  return new Date(ts).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" });
}

export const NOTIFICATIONS_LIMIT = 50;
export const NOTIFICATIONS_QUERY_KEY = ["admin-notificacoes"] as const;

export function useNotifications() {
  const queryClient = useQueryClient();
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (active) setUserId(data.user?.id ?? null);
    });
    return () => {
      active = false;
    };
  }, []);

  const query = useQuery({
    queryKey: [...NOTIFICATIONS_QUERY_KEY, userId],
    enabled: Boolean(userId),
    refetchInterval: 45_000,
    refetchOnWindowFocus: true,
    queryFn: async (): Promise<AppNotification[]> => {
      const { data, error } = await supabase
        .from("notificacoes")
        .select("id,org_id,recipient_user_id,tipo,categoria,titulo,resumo,entity_type,entity_id,cliente_id,actor_user_id,event_id,metadata,read_at,created_at")
        .order("created_at", { ascending: false })
        .limit(NOTIFICATIONS_LIMIT);
      if (error) throw error;
      return (data ?? []) as AppNotification[];
    },
  });

  // Realtime filtrado por destinatário (com limpeza no unmount)
  useEffect(() => {
    if (!userId) return;
    const channel = supabase
      .channel(`notificacoes-${userId}-${Math.random().toString(36).slice(2)}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notificacoes",
          filter: `recipient_user_id=eq.${userId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notificacoes",
          filter: `recipient_user_id=eq.${userId}`,
        },
        () => {
          void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);

  const markAsRead = useMutation({
    mutationFn: async (id: string) => {
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("notificacoes")
        .update({ read_at: now })
        .eq("id", id)
        .is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: async () => {
      if (!userId) return;
      const now = new Date().toISOString();
      const { error } = await supabase
        .from("notificacoes")
        .update({ read_at: now })
        .eq("recipient_user_id", userId)
        .is("read_at", null);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY });
    },
  });

  const items = query.data ?? [];
  const unreadCount = items.reduce((acc, n) => acc + (n.read_at ? 0 : 1), 0);

  return {
    items,
    unreadCount,
    isLoading: query.isLoading,
    refetch: () => queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_QUERY_KEY }),
    markAsRead,
    markAllAsRead,
  };
}
export type DecisionEvent = { id: string; conteudo_id: string; tipo: string; detalhe: string | null; created_at: string };
/** Classifica um evento editorial do histórico (decisões anteriores à central). */
export function classifyDecisionEvent(e: Pick<DecisionEvent, "tipo" | "detalhe">): { label: string; kind: "aprovacao" | "ajuste" | "outro" } {
  const d = (e.detalhe ?? "").toLowerCase();
  const ajuste = /(alteracao|ajuste|reprov|recus|rejeit)/.test(d);
  const etapa = e.tipo === "avaliacao_cliente" ? "Arte/legenda" : "Ideia";
  if (e.tipo === "ideia_aprovacao_registrada_painel") return { label: "Ideia aprovada (registrada pelo painel)", kind: "aprovacao" };
  if (e.tipo === "aprovacao_administrativa") return { label: /^ideia/i.test(e.detalhe ?? "") ? "Ideia aprovada (registrada pelo painel)" : "Arte/legenda aprovada (registrada pelo painel)", kind: "aprovacao" };
  if (e.tipo === "ideia_retirada" || e.tipo === "producao_retirada") return { label: `${e.tipo.startsWith("ideia") ? "Ideia" : "Produção"}: retirada para revisão`, kind: "outro" };
  if (e.tipo === "ideia_reaberta" || e.tipo === "producao_reaberta") return { label: `${e.tipo.startsWith("ideia") ? "Ideia" : "Produção"}: aprovação reaberta`, kind: "outro" };
  if (ajuste) return { label: `${etapa}: ajuste solicitado`, kind: "ajuste" };
  if (/aprovad/.test(d)) return { label: `${etapa}: aprovada pela cliente`, kind: "aprovacao" };
  return { label: `${etapa}: decisão registrada`, kind: "outro" };
}
