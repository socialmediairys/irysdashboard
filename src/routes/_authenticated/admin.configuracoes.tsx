import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowUpRight, CalendarDays, CreditCard, FileText, Fingerprint,
  Globe2, LockKeyhole, Palette, Scale, Settings2, ShieldCheck,
  SlidersHorizontal, UserCheck, Users, Workflow, type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import Painel360 from "@/components/Painel360";

export const Route = createFileRoute("/_authenticated/admin/configuracoes")({
  head: () => ({ meta: [{ title: "Configurações — Irys SM" }] }),
  component: ConfigRoute,
});

type Setting = {
  label: string;
  description: string;
  icon: LucideIcon;
  to?: "/admin/equipe" | "/admin/cadastros" | "/admin/juridico" | "/admin/portal-conteudos" | "/admin/agenda" | "/admin/notificacoes";
};
const ACTIVE_GROUPS: { title: string; detail: string; items: Setting[] }[] = [
  {
    title: "Equipe e acessos",
    detail: "Pessoas e permissões da operação.",
    items: [
      { label: "Equipe", description: "Membros e papéis cadastrados", icon: Users, to: "/admin/equipe" },
      { label: "Cadastros pendentes", description: "Solicitações de acesso e aprovação", icon: UserCheck, to: "/admin/cadastros" },
    ],
  },
  {
    title: "Operação e clientes",
    detail: "Documentos, experiência dos clientes e ferramentas de trabalho.",
    items: [
      { label: "Modelos de contratos", description: "Documentos da prestação de serviços", icon: Scale, to: "/admin/juridico" },
      { label: "Conteúdos do portal", description: "Materiais de orientação para clientes", icon: FileText, to: "/admin/portal-conteudos" },
      { label: "Agenda", description: "Compromissos e Google Calendar", icon: CalendarDays, to: "/admin/agenda" },
      { label: "Preferências e notificações", description: "Central de alertas de aprovações, ajustes e comentários", icon: SlidersHorizontal, to: "/admin/notificacoes" },
    ],
  },
];

const ROADMAP_ITEMS: Setting[] = [
  { label: "Segurança e acessos", description: "Políticas por organização e registros de acesso", icon: LockKeyhole },
  { label: "Fluxos de aprovação", description: "Prazos, responsáveis e padrões de revisão", icon: Workflow },
  { label: "Dados da organização", description: "Nome comercial, documentos e dados de contato", icon: Settings2 },
  { label: "Identidade da marca", description: "Marca da agência no portal, preservando o design do Irys", icon: Palette },
  { label: "Domínio personalizado", description: "Endereço do portal e marca da agência", icon: Globe2 },
  { label: "Planos e pagamentos", description: "Checkout, cobranças e gestão da assinatura", icon: CreditCard },
  { label: "Privacidade e dados", description: "Exportação, retenção e controles da organização", icon: ShieldCheck },
  { label: "Identificação da organização", description: "Código interno, membros e isolamento de dados", icon: Fingerprint },
];

function SettingTile({ item }: { item: Setting }) {
  const Icon = item.icon;
  const contents = (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-muted-foreground">
        <Icon size={18} strokeWidth={1.6} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-foreground">{item.label}</span>
        <span className="mt-1 block text-xs leading-relaxed text-muted-foreground">{item.description}</span>
      </span>
      {item.to ? <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden /> :
        <span className="shrink-0 rounded-full border border-border px-2 py-1 text-[10px] text-muted-foreground">Planejado</span>}
    </>
  );
  const cls = "flex min-h-24 items-start gap-3 rounded-xl border border-border bg-card p-4 text-left transition-colors";
  return item.to ? (
    <Link to={item.to} className={`${cls} hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring`}>
      {contents}
    </Link>
  ) : (
    <div className={`${cls} opacity-80`} aria-label={`${item.label}: funcionalidade planejada`}>
      {contents}
    </div>
  );
}

function ConfigRoute() {
  return (
    <div className="space-y-8">
      <PageHeader title="Configurações" description="Administre sua operação e prepare sua organização para crescer." className="mb-0" />
      <Painel360 section="config" />
      {ACTIVE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="space-y-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">{group.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{group.detail}</p>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((item) => <SettingTile key={item.label} item={item} />)}
          </div>
        </section>
      ))}
      <section aria-label="Roteiro de evolução" className="space-y-3 border-t border-border pt-6">
        <div>
          <h2 className="text-base font-semibold text-foreground">Roteiro de evolução (Planejado)</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Recursos previstos para próximas fases do Irys SM. Ainda não estão disponíveis nem habilitam cobrança SaaS.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {ROADMAP_ITEMS.map((item) => <SettingTile key={item.label} item={item} />)}
        </div>
      </section>
    </div>
  );
}
