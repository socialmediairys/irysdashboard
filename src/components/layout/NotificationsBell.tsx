import { Link, useNavigate } from "@tanstack/react-router";
import { AlertCircle, Bell, Check, CheckCheck, CheckCircle2, MessageSquare, UserPlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  formatRelativeTimePt,
  resolveNotificationTarget,
  useNotifications,
  type AppNotification,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";

export function NotificationIcon({ categoria }: { categoria: AppNotification["categoria"] }) {
  if (categoria === "aprovacoes") return <CheckCircle2 size={15} strokeWidth={1.7} className="text-emerald-600" />;
  if (categoria === "ajustes") return <AlertCircle size={15} strokeWidth={1.7} className="text-amber-600" />;
  if (categoria === "comentarios") return <MessageSquare size={15} strokeWidth={1.7} className="text-primary" />;
  return <UserPlus size={15} strokeWidth={1.7} className="text-muted-foreground" />;
}

export function NotificationsBell() {
  const navigate = useNavigate();
  const { items, unreadCount, refetch, markAsRead, markAllAsRead } = useNotifications();
  const recent = items.slice(0, 7);

  const openItem = (n: AppNotification) => {
    if (!n.read_at) markAsRead.mutate(n.id);
    const target = resolveNotificationTarget(n);
    void navigate(target as Parameters<typeof navigate>[0]);
  };

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <DropdownMenu onOpenChange={(open) => { if (open) void refetch(); }}>
      <DropdownMenuTrigger
        className="relative flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground focus:outline-none focus:ring-2 focus:ring-ring/30"
        aria-label={unreadCount > 0 ? `Notificações (${unreadCount} não lidas)` : "Notificações"}
        title={unreadCount > 0 ? `${unreadCount} não lida(s)` : "Central de notificações"}
      >
        <Bell size={17} strokeWidth={1.6} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
            {badgeLabel}
          </span>
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-[min(22rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Notificações</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {unreadCount} nova{unreadCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => markAllAsRead.mutate()}
              disabled={markAllAsRead.isPending}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <CheckCheck size={13} /> Marcar todas
            </button>
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />

        {recent.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">Tudo em dia</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Aprovações, ajustes e comentários de clientes aparecerão aqui.
            </p>
          </div>
        ) : (
          <ul className="max-h-96 divide-y divide-border overflow-y-auto">
            {recent.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn(
                    "flex w-full items-start gap-2.5 px-3 py-2.5 text-left transition-colors hover:bg-accent/70",
                    !n.read_at && "bg-primary/[0.04]",
                  )}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary">
                    <NotificationIcon categoria={n.categoria} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className={cn("truncate text-xs text-foreground", !n.read_at ? "font-semibold" : "font-medium")}>
                        {n.titulo}
                      </span>
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        {formatRelativeTimePt(n.created_at)}
                      </span>
                    </span>
                    {n.resumo && (
                      <span className="mt-0.5 line-clamp-2 block text-xs text-muted-foreground">
                        {n.resumo}
                      </span>
                    )}
                  </span>
                  {!n.read_at ? (
                    <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" aria-label="Não lida" />
                  ) : (
                    <Check size={12} className="mt-1 shrink-0 text-muted-foreground/50" aria-hidden />
                  )}
                </button>
              </li>
            ))}
          </ul>
        )}

        <DropdownMenuSeparator className="my-0" />
        <div className="p-2">
          <Link
            to="/admin/notificacoes"
            className="flex w-full items-center justify-center rounded-md py-1.5 text-xs font-medium text-primary hover:bg-accent"
          >
            Ver todas as notificações
          </Link>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}