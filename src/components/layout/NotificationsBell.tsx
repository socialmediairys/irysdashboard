import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlertCircle, Bell, Check, CheckCheck, CheckCircle2, MessageSquare, UserPlus } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  formatRelativeTimePt,
  notificationCategoryLabel,
  resolveNotificationTarget,
  useNotifications,
  type AppNotification,
} from "@/lib/notifications";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useStaffAccess } from "@/lib/use-staff-roles";
import { usePendingRegistrations } from "@/lib/pending-registrations";

export function NotificationIcon({ categoria }: { categoria: AppNotification["categoria"] }) {
  if (categoria === "aprovacoes") return <CheckCircle2 size={15} strokeWidth={1.7} className="text-emerald-600" />;
  if (categoria === "ajustes") return <AlertCircle size={15} strokeWidth={1.7} className="text-amber-600" />;
  if (categoria === "comentarios") return <MessageSquare size={15} strokeWidth={1.7} className="text-primary" />;
  return <UserPlus size={15} strokeWidth={1.7} className="text-muted-foreground" />;
}

export function NotificationsBell() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { admin } = useStaffAccess();
  const pending = usePendingRegistrations(admin);
  const pendingCount = admin ? (pending.data?.length ?? 0) : 0;
  const { items, unreadCount, refetch, markAsRead, markAllAsRead } = useNotifications();
  const recent = items.slice(0, 7);

  const openItem = (n: AppNotification) => {
    if (!n.read_at) markAsRead.mutate(n.id);
    const target = resolveNotificationTarget(n);
    setOpen(false);
    void navigate(target as Parameters<typeof navigate>[0]);
  };

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <DropdownMenu open={open} modal={false} onOpenChange={(nextOpen) => {
      setOpen(nextOpen);
      if (nextOpen) {
        void refetch();
        if (admin) void pending.refetch();
      }
    }}>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon"
          className="relative h-11 w-11 text-muted-foreground"
          aria-label={`Notificações (${unreadCount} não lidas${pendingCount ? `, ${pendingCount} cadastros pendentes` : ""})`}
          title="Notificações e pendências">
        <Bell size={17} strokeWidth={1.6} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none text-primary-foreground">
            {badgeLabel}
          </span>
        )}
        {pendingCount > 0 && unreadCount === 0 && (
          <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-primary" aria-label="Há cadastros pendentes" />
        )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} collisionPadding={12}
        aria-label="Notificações e pendências"
        className="z-[100] flex max-h-[min(80dvh,var(--radix-dropdown-menu-content-available-height))] w-[min(24rem,calc(100vw-1.5rem))] flex-col overflow-hidden p-0">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground">Notificações e pendências</span>
            {unreadCount > 0 && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                {unreadCount} não lida{unreadCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button variant="ghost" size="sm"
              type="button"
              onClick={() => markAllAsRead.mutate()}
              disabled={markAllAsRead.isPending}
              className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground disabled:opacity-50"
            >
              <CheckCheck size={13} /> Marcar todas como lidas
            </Button>
          )}
        </div>
        <DropdownMenuSeparator className="my-0" />

        <div className="min-h-0 overflow-y-auto">
        {recent.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="text-sm font-medium text-foreground">Tudo em dia</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Aprovações, ajustes e comentários de clientes aparecerão aqui.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((n) => (
              <li key={n.id}>
                <DropdownMenuItem asChild>
                <Button variant="ghost"
                  type="button"
                  onClick={() => openItem(n)}
                  className={cn(
                    "flex h-auto w-full items-start gap-2.5 whitespace-normal rounded-none px-3 py-2.5 text-left transition-colors hover:bg-accent/70",
                    !n.read_at && "bg-primary/[0.04]",
                  )}
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-secondary">
                    <NotificationIcon categoria={n.categoria} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="mb-0.5 block text-[11px] text-muted-foreground">{notificationCategoryLabel(n)}</span>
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
                </Button>
                </DropdownMenuItem>
              </li>
            ))}
          </ul>
        )}
        {admin && pendingCount > 0 && (
          <div className="border-t border-border px-3 py-3">
            <p className="text-sm font-medium">Cadastros pendentes ({pendingCount})</p>
            <p className="mt-1 text-xs text-muted-foreground">Contagem separada das notificações não lidas.</p>
            <DropdownMenuItem asChild>
              <Link to="/admin/notificacoes" search={{ tipo: "cadastros" }} onClick={() => setOpen(false)}
                className="mt-2 block rounded-md py-2 text-xs font-medium text-primary">Revisar cadastros pendentes</Link>
            </DropdownMenuItem>
          </div>
        )}
        </div>

        <DropdownMenuSeparator className="my-0" />
        <div className="shrink-0 p-2">
          <DropdownMenuItem asChild>
          <Link
            to="/admin/notificacoes"
            search={{}}
            onClick={() => setOpen(false)}
            className="flex w-full items-center justify-center rounded-md py-1.5 text-xs font-medium text-primary hover:bg-accent"
          >
            Ver todas
          </Link>
          </DropdownMenuItem>
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}