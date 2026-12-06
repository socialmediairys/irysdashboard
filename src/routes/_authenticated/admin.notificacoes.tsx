import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { BellOff, Check, CheckCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { NotificationIcon } from "@/components/layout/NotificationsBell";
import { Button } from "@/components/ui/button";
import {
  filterNotifications,
  formatRelativeTimePt,
  resolveNotificationTarget,
  useNotifications,
  type AppNotification,
  type NotificationFilter,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin/notificacoes")({
  head: () => ({
    meta: [
      { title: "Notificações — Irys SM" },
      { name: "description", content: "Central de notificações operacionais: aprovações, ajustes, comentários e pendências." },
      { property: "og:title", content: "Notificações — Irys SM" },
      { property: "og:description", content: "Central de notificações operacionais: aprovações, ajustes, comentários e pendências." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotificacoesPage,
});

const FILTERS: { id: NotificationFilter; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "nao_lidas", label: "Não lidas" },
  { id: "aprovacoes", label: "Aprovações" },
  { id: "ajustes", label: "Ajustes" },
  { id: "comentarios", label: "Comentários" },
  { id: "outros", label: "Outros" },
];

function NotificacoesPage() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<NotificationFilter>("todas");
  const { items, unreadCount, isLoading, markAsRead, markAllAsRead } = useNotifications();
  const visible = filterNotifications(items, filter);

  const openNotification = (n: AppNotification) => {
    if (!n.read_at) markAsRead.mutate(n.id);
    const target = resolveNotificationTarget(n);
    void navigate(target as Parameters<typeof navigate>[0]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notificações"
        description="Acompanhe aprovações, pedidos de ajuste, comentários de clientes e novos cadastros em tempo real."
        actions={
          unreadCount > 0 ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => markAllAsRead.mutate()}
              disabled={markAllAsRead.isPending}
            >
              <CheckCheck size={15} /> Marcar todas como lidas ({unreadCount})
            </Button>
          ) : null
        }
      />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar notificações">
        {FILTERS.map((f) => {
          const active = filter === f.id;
          const count = f.id === "nao_lidas" ? unreadCount : undefined;
          return (
            <button
              key={f.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setFilter(f.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
              )}
            >
              <span>{f.label}</span>
              {typeof count === "number" && count > 0 && (
                <span className={cn("rounded-full px-1.5 py-0.5 text-[10px]", active ? "bg-primary-foreground/20" : "bg-secondary")}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {isLoading ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Carregando notificações…
        </div>
      ) : visible.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-card px-6 py-14 text-center">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <BellOff size={20} strokeWidth={1.6} />
          </span>
          <h2 className="mt-4 text-sm font-semibold text-foreground">Nenhuma notificação por aqui</h2>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {filter === "nao_lidas"
              ? "Você já leu todas as notificações recentes."
              : "Quando uma cliente aprovar uma ideia, pedir ajuste, comentar ou solicitar cadastro, o aviso aparecerá aqui."}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
          {visible.map((n) => (
            <li
              key={n.id}
              className={cn(
                "flex flex-col gap-3 p-4 transition-colors sm:flex-row sm:items-center sm:justify-between",
                !n.read_at && "bg-primary/[0.04]",
              )}
            >
              <button
                type="button"
                onClick={() => openNotification(n)}
                className="flex min-w-0 flex-1 items-start gap-3 text-left"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-secondary">
                  <NotificationIcon categoria={n.categoria} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className={cn("text-sm text-foreground", !n.read_at ? "font-semibold" : "font-medium")}>
                      {n.titulo}
                    </span>
                    {!n.read_at && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Não lida" />}
                    <span className="text-xs text-muted-foreground">{formatRelativeTimePt(n.created_at)}</span>
                  </span>
                  {n.resumo && (
                    <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">
                      {n.resumo}
                    </span>
                  )}
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                {!n.read_at && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => markAsRead.mutate(n.id)}
                    disabled={markAsRead.isPending}
                    className="h-8 text-xs text-muted-foreground"
                  >
                    <Check size={14} /> Marcar lida
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => openNotification(n)} className="h-8 text-xs">
                  Abrir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}