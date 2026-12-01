import { CLIENT_TABS, type ClientTabKey } from "@/lib/client-workspace";
import { cn } from "@/lib/utils";
import { useStaffAccess } from "@/lib/use-staff-roles";

/** Navegação compacta, acessível e com rolagem horizontal no mobile. */
export function ClientTabs({ value, onChange }: { value: ClientTabKey; onChange: (t: ClientTabKey) => void }) {
  const { canTab } = useStaffAccess();
  const tabs = CLIENT_TABS.filter((tab) => canTab(tab.key));
  return <nav className="mb-5 rounded-xl border border-border bg-card px-2 py-1.5 sm:px-3" aria-label="Seções do cliente">
    <div className="mobile-scroll-tabs flex gap-1 overflow-x-auto overscroll-x-contain" role="tablist">
      {tabs.map((tab)=><button type="button" key={tab.key} role="tab" aria-selected={tab.key===value} onClick={()=>onChange(tab.key)} className={cn("min-h-10 shrink-0 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors sm:text-sm",value===tab.key ? "bg-secondary text-foreground" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground")}>{tab.label}</button>)}
    </div>
  </nav>;
}
