import { Link, useRouterState } from "@tanstack/react-router";
import { BrandLogo } from "@/components/brand/BrandLogo";
import {
  LayoutDashboard, Users, Compass, Layers3, ListTodo, TrendingUp,
  Wallet, Images, ChartNoAxesCombined, Settings, PanelLeftClose,
  PanelLeftOpen, X, CalendarDays, Scale,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { canAccess } from "@/lib/permissions";

type NavItem = {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  match?: string[];
};
type NavGroup = { title: string; items: NavItem[] };

/**
 * Reestruturação de navegação, fase 1.
 * Mantém as rotas atuais, os componentes das páginas e as permissões existentes.
 * As seções representam jornadas do usuário, não novos módulos.
 */
export const ADMIN_NAV: NavItem[] = [
  { to: "/admin/visao-geral", label: "Início", icon: LayoutDashboard },
  { to: "/admin/sprints", label: "Trabalho", icon: ListTodo },
  { to: "/admin/conteudo", label: "Produção", icon: Layers3, match: ["/admin/portal-conteudos"] },
  { to: "/admin/agenda", label: "Agenda", icon: CalendarDays },
  { to: "/admin/clientes", label: "Clientes", icon: Users },
  { to: "/admin/crm", label: "Comercial", icon: TrendingUp },
  { to: "/admin/financeiro", label: "Financeiro", icon: Wallet },
  { to: "/admin/relatorios", label: "Resultados", icon: ChartNoAxesCombined, match: ["/admin/metricas-sociais"] },
  { to: "/admin/estrategia", label: "Estratégia", icon: Compass },
  { to: "/admin/biblioteca-midia", label: "Biblioteca", icon: Images },
];

const NAV_GROUPS: NavGroup[] = [
  { title: "Operação", items: ADMIN_NAV.slice(0, 4) },
  { title: "Negócio", items: ADMIN_NAV.slice(4, 8) },
  { title: "Recursos", items: ADMIN_NAV.slice(8) },
];

export const ADMIN_SETTINGS: NavItem = {
  to: "/admin/configuracoes", label: "Configurações", icon: Settings,
  match: ["/admin/equipe", "/admin/cadastros", "/admin/juridico"],
};

function isActive(pathname: string, item: NavItem) {
  return [item.to, ...(item.match ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

export function AdminSidebar({
  collapsed, onToggleCollapsed, mobileOpen, onCloseMobile, roles = [],
}: {
  roles?: string[];
  collapsed: boolean;
  onToggleCollapsed: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const admin = roles.includes("admin");

  const renderItem = (item: NavItem) => {
    const Icon = item.icon;
    const active = isActive(pathname, item);
    return (
      <Link
        key={item.to}
        to={item.to}
        onClick={onCloseMobile}
        title={collapsed ? item.label : undefined}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm transition-colors md:min-h-10",
          active ? "bg-sidebar-accent font-semibold text-foreground" : "text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground",
          collapsed && "md:justify-center md:px-0",
        )}
      >
        {active && <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-primary" />}
        <Icon size={18} strokeWidth={1.6} className={cn("shrink-0", active && "text-primary")} aria-hidden="true" />
        <span className={cn("truncate", collapsed && "md:hidden")}>{item.label}</span>
      </Link>
    );
  };

  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-foreground/30 md:hidden" onClick={onCloseMobile} aria-hidden="true" />
      )}
      <aside className={cn(
        "fixed left-0 top-0 z-40 flex h-[100dvh] w-[min(86vw,19rem)] flex-col border-r border-sidebar-border bg-sidebar transition-[width,transform] duration-200 md:w-60",
        collapsed ? "md:w-16" : "md:w-60",
        mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0",
      )}>
        <div className={cn("flex h-16 shrink-0 items-center justify-between px-4", collapsed && "md:justify-center md:px-0")}>
          <Link to="/admin/visao-geral" className="flex items-center" onClick={onCloseMobile} aria-label="IRYS SM — Início">
            <BrandLogo className={cn("h-6", collapsed && "md:h-3.5")} />
          </Link>
          <button onClick={onCloseMobile} className="rounded-md p-2 text-muted-foreground hover:bg-sidebar-accent md:hidden" aria-label="Fechar menu">
            <X size={20} strokeWidth={1.6} />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-3 overflow-y-auto px-3 py-3" aria-label="Menu principal">
          {NAV_GROUPS.map((group) => {
            const visible = group.items.filter((n) => canAccess(n.to, roles));
            if (!visible.length) return null;
            return (
              <div key={group.title} className="space-y-0.5">
                <div className={cn("px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80", collapsed && "md:sr-only")}>
                  {group.title}
                </div>
                {visible.map(renderItem)}
              </div>
            );
          })}
          {!admin && canAccess("/admin/juridico", roles) && (
            <div className="space-y-0.5">
              <div className={cn("px-3 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80", collapsed && "md:sr-only")}>Documentos</div>
              {renderItem({ to: "/admin/juridico", label: "Jurídico", icon: Scale })}
            </div>
          )}
        </nav>

        <div className="flex flex-col gap-0.5 border-t border-sidebar-border px-3 py-3">
          {admin && renderItem(ADMIN_SETTINGS)}
          <button onClick={onToggleCollapsed}
            className={cn("hidden h-10 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground hover:bg-sidebar-accent/60 hover:text-foreground md:flex", collapsed && "md:justify-center md:px-0")}
            title={collapsed ? "Expandir menu" : "Recolher menu"}>
            {collapsed ? <PanelLeftOpen size={18} strokeWidth={1.6} /> : <PanelLeftClose size={18} strokeWidth={1.6} />}
            {!collapsed && <span>Recolher menu</span>}
          </button>
        </div>
      </aside>
    </>
  );
}
