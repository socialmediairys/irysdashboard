import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Clipboard, FilePlus2, GraduationCap, Pencil, Search, Trash2, X, CheckCircle2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type Prompt = { id: string; titulo: string; categoria: string; conteudo: string };
type Example = { title: string; category: string; why: string; prompt: string; learn: string };

/**
 * Biblioteca educativa de domínio público do Irys. Os exemplos não contém dados
 * de clientes. Prompts particulares são persistidos na tabela public.prompts,
 * protegida pelas políticas RLS de organização existentes no projeto.
 */
const EXAMPLES: Example[] = [
  {
    title: "Diagnóstico de marca", category: "Estratégia",
    why: "Comece por evidências, não por conclusões inventadas.",
    learn: "Valide as hipóteses com o briefing e o histórico do cliente antes de transformá-las em posicionamento.",
    prompt: "Atue como estrategista de marca. Analise o briefing [BRIEFING] e os dados [DADOS]. Separe fatos documentados, hipóteses e dados ausentes. Entregue: diagnóstico, 3 diferenciais verificáveis, oportunidades, riscos e perguntas que precisamos validar. Não invente concorrentes nem resultados."
  },
  {
    title: "Planejamento editorial", category: "Conteúdo",
    why: "Transforme objetivos em pautas com critério de sucesso.",
    learn: "Revise cada pauta para evitar repetição, promessas exageradas e temas desconectados da marca.",
    prompt: "Com base no posicionamento [POSICIONAMENTO], público [PÚBLICO], objetivo [OBJETIVO] e recursos de produção [RECURSOS], desenvolva [QUANTIDADE] pautas. Para cada uma, informe objetivo, etapa da jornada, hipótese, formato, gancho, ideia central, CTA e KPI principal. Não repita ângulos e marque informações que dependem de validação."
  },
  {
    title: "Carrossel com argumento", category: "Conteúdo",
    why: "Use storytelling sem transformar todo tema em uma lista superficial.",
    learn: "Confirme os dados técnicos e ajuste o número de telas à complexidade do assunto.",
    prompt: "Crie um roteiro de carrossel para [MARCA] sobre [TEMA], direcionado a [PÚBLICO]. A mensagem central é [MENSAGEM]. Estruture até [TELAS] telas com headline instigante, progressão lógica, exemplos concretos e CTA sutil. Não use números sem fonte. Inclua uma legenda complementar que não repita literalmente as telas."
  },
  {
    title: "Roteiro de Reels", category: "Conteúdo",
    why: "Planeje falas e imagens considerando a gravação disponível.",
    learn: "Roteiros melhores partem do que realmente pode ser gravado, não de cenas imaginárias.",
    prompt: "Desenvolva um roteiro de Reels de [DURAÇÃO] para [MARCA], com objetivo [OBJETIVO], público [PÚBLICO] e cenas disponíveis [CENAS]. Entregue gancho, sequência de falas, indicações visuais viáveis, legendas de tela e CTA. Mantenha linguagem natural, sem promessas absolutas nem clichês comerciais."
  },
  {
    title: "Análise crítica de métricas", category: "Análise",
    why: "Diferencie o que os números demonstram do que é hipótese.",
    learn: "Evite atribuir causalidade apenas porque um indicador subiu ou caiu.",
    prompt: "Analise os dados [DADOS] no período [PERÍODO] frente aos objetivos [OBJETIVOS]. Identifique tendências e diferenças relevantes. Separe evidências, interpretações e limitações. Sugira 3 testes priorizados, cada um com hipótese, indicador e critério de avaliação. Não invente benchmarks."
  },
  {
    title: "Revisão estratégica de briefing", category: "Estratégia",
    why: "Transforme respostas incompletas em perguntas úteis ao cliente.",
    learn: "Uma boa pergunta deve reduzir uma incerteza operacional ou comercial real.",
    prompt: "Leia o briefing [BRIEFING]. Encontre contradições, lacunas e afirmações difíceis de comprovar. Elabore até 8 perguntas de aprofundamento, priorizadas pelo impacto na estratégia. Use linguagem acessível ao cliente e explique brevemente por que cada resposta importa."
  },
  {
    title: "Checklist de aprovação", category: "Processos",
    why: "Reduza retrabalho antes de enviar materiais ao cliente.",
    learn: "A revisão editorial não substitui validação médica, jurídica ou financeira quando necessária.",
    prompt: "Revise este conteúdo: [CONTEÚDO]. Considere público [PÚBLICO], briefing [BRIEFING], formato [FORMATO] e normas relevantes [REGRAS]. Verifique consistência, tom, clareza, ortografia, dados, CTA, riscos de interpretação e conformidade. Classifique cada achado por gravidade e proponha correção sem alterar fatos."
  },
  {
    title: "Proposta de serviços", category: "Comercial",
    why: "Deixe escopo, limites e condições claros desde o início.",
    learn: "Preço deve ser definido por custo, capacidade e estratégia comercial, não pela IA.",
    prompt: "Organize uma proposta para [TIPO DE CLIENTE] com objetivo [OBJETIVO], escopo [ESCOPO], frequência [ENTREGAS], prazo [PRAZO] e valor informado [VALOR]. Apresente entregáveis, exclusões, responsabilidades do cliente, processo de aprovação, métricas de acompanhamento e próximos passos. Não inclua serviços não acordados."
  },
];

const LESSONS = [
  { title: "IA não substitui briefing", detail: "Comece por objetivo, público, oferta, diferenciais, restrições e materiais reais. Quanto melhor o contexto, menor a chance de respostas genéricas." },
  { title: "Fatos, hipóteses e fontes", detail: "Peça que a IA marque claramente inferências e dados ausentes. Informações técnicas devem ser confirmadas em fontes confiáveis." },
  { title: "Prompts são processos reutilizáveis", detail: "Um bom prompt informa papel, contexto, tarefa, limites, formato de saída e critérios de qualidade. Adapte-o à necessidade do cliente." },
  { title: "Proteja os dados do cliente", detail: "Não copie dados pessoais, contratos confidenciais ou credenciais em serviços de IA sem autorização e avaliação de privacidade." },
];

export function AcademyPanel() {
  const qc = useQueryClient();
  const [category, setCategory] = useState("Todos");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"prompts" | "guias">("prompts");
  const [editing, setEditing] = useState<Prompt | "new" | null>(null);
  const [title, setTitle] = useState("");
  const [group, setGroup] = useState("Estratégia");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const personal = useQuery({
    queryKey: ["academy-personal-prompts"],
    queryFn: async () => {
      const { data, error } = await supabase.from("prompts").select("id,titulo,categoria,conteudo").order("updated_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Prompt[];
    }, staleTime: 60_000,
  });

  const all = useMemo(() => [
    ...EXAMPLES.map((x, i) => ({ id: `irys-${i}`, title: x.title, category: x.category, prompt: x.prompt, why: x.why, learn: x.learn, own: false })),
    ...(personal.data ?? []).map((x) => ({ id: x.id, title: x.titulo, category: x.categoria, prompt: x.conteudo, why: "Prompt da sua organização", learn: "Material privado da equipe.", own: true })),
  ], [personal.data]);
  const categories = ["Todos", "Estratégia", "Conteúdo", "Análise", "Comercial", "Processos", "Outros"];
  const shown = all.filter((x) => (category === "Todos" || x.category === category) &&
    `${x.title} ${x.why} ${x.prompt}`.toLowerCase().includes(search.toLowerCase()));

  function startEdit(p?: Prompt) {
    setEditing(p ?? "new");setTitle(p?.titulo ?? "");setGroup(p?.categoria ?? "Estratégia");setBody(p?.conteudo ?? "");
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); toast.success("Prompt copiado"); }
    catch { toast.error("Não foi possível copiar. Selecione e copie o texto."); }
  }
  async function save() {
    if (!title.trim() || !body.trim()) { toast.error("Preencha o título e o prompt.");return; }
    setBusy(true);
    try {
      const patch = { titulo: title.trim(), categoria: group, conteudo: body.trim(), updated_at: new Date().toISOString() };
      const result = editing === "new" ? await supabase.from("prompts").insert(patch) :
        await supabase.from("prompts").update(patch).eq("id", (editing as Prompt).id);
      if (result.error) throw result.error;
      await qc.invalidateQueries({ queryKey: ["academy-personal-prompts"] });
      setEditing(null);toast.success("Prompt salvo na sua organização.");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Falha ao salvar."); }
    finally { setBusy(false); }
  }
  async function remove(id: string) {
    if (!window.confirm("Excluir este prompt da sua organização?")) return;
    const { error } = await supabase.from("prompts").delete().eq("id", id);
    if (error) { toast.error(error.message);return; }
    await qc.invalidateQueries({ queryKey: ["academy-personal-prompts"] });
    toast.success("Prompt excluído.");
  }

  return <section className="space-y-5" aria-label="Academia Irys">
    <div className="rounded-xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Recursos educativos</p>
          <h2 className="mt-1 flex items-center gap-2 text-2xl font-semibold"><GraduationCap size={23}/> Academia Irys</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Ferramentas para pensar melhor, produzir com critério e desenvolver sua operação. Os modelos são pontos de partida, não respostas prontas.</p>
        </div>
        <button onClick={() => startEdit()} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background px-3 text-sm font-medium hover:bg-secondary">
          <FilePlus2 size={16}/> Meu prompt
        </button>
      </div>
    </div>
    <div className="flex flex-wrap gap-2 border-b border-border pb-3" role="tablist" aria-label="Seções educativas">
      <button role="tab" aria-selected={tab==="prompts"} onClick={()=>setTab("prompts")} className={`rounded-lg px-4 py-2 text-sm ${tab==="prompts"?"bg-secondary font-semibold":"text-muted-foreground"}`}>Prompts de IA</button>
      <button role="tab" aria-selected={tab==="guias"} onClick={()=>setTab("guias")} className={`rounded-lg px-4 py-2 text-sm ${tab==="guias"?"bg-secondary font-semibold":"text-muted-foreground"}`}>Guias práticos</button>
    </div>
    {tab === "prompts" ? <>
      <div className="flex flex-wrap items-center gap-2">
        <label className="relative flex-1 min-w-44"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16}/>
          <input aria-label="Buscar prompts" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Busque por objetivo ou tema" className="h-11 w-full rounded-lg border border-border bg-background pl-10 pr-3 text-sm"/>
        </label>
        <select aria-label="Filtrar categoria" value={category} onChange={e=>setCategory(e.target.value)} className="h-11 rounded-lg border border-border bg-background px-3 text-sm">
          {categories.map(x=><option key={x}>{x}</option>)}
        </select>
      </div>
      {personal.isError && <p role="alert" className="text-sm text-destructive">Não foi possível carregar seus prompts. Os modelos da Academia continuam disponíveis.</p>}
      <div className="grid gap-3 lg:grid-cols-2">
        {shown.map(x=><article key={x.id} className="min-w-0 rounded-xl border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-md bg-secondary px-2 py-1 text-xs text-muted-foreground">{x.category}</span>
            {x.own && <span className="text-xs text-muted-foreground">Minha organização</span>}</div>
          <h3 className="mt-3 font-semibold">{x.title}</h3><p className="mt-1 text-sm text-muted-foreground">{x.why}</p>
          <p className="mt-2 text-xs text-muted-foreground">{x.learn}</p>
          {expanded===x.id && <div className="mt-3 whitespace-pre-wrap break-words rounded-lg bg-secondary/40 p-3 text-sm leading-relaxed">{x.prompt}</div>}
          <div className="mt-4 flex flex-wrap gap-2">
            <button onClick={()=>setExpanded(v=>v===x.id?null:x.id)} className="min-h-10 rounded-lg border border-border px-3 text-xs hover:bg-secondary">{expanded===x.id?"Recolher":"Ler prompt"}</button>
            <button onClick={()=>void copy(x.prompt)} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-border px-3 text-xs hover:bg-secondary"><Clipboard size={14}/> Copiar</button>
            {x.own && <><button aria-label={`Editar ${x.title}`} onClick={()=>startEdit({id:x.id,titulo:x.title,categoria:x.category,conteudo:x.prompt})} className="min-h-10 rounded-lg border border-border px-3 text-xs hover:bg-secondary"><Pencil size={14}/></button>
              <button aria-label={`Excluir ${x.title}`} onClick={()=>void remove(x.id)} className="min-h-10 rounded-lg border border-border px-3 text-xs text-destructive hover:bg-secondary"><Trash2 size={14}/></button></>}
          </div>
        </article>)}
      </div>
      {shown.length===0 && <p className="rounded-xl border border-dashed border-border p-5 text-sm text-muted-foreground">Nenhum prompt encontrado para esse filtro.</p>}
    </> : <div className="grid gap-3 md:grid-cols-2">
      {LESSONS.map(l=><article key={l.title} className="rounded-xl border border-border bg-card p-4"><BookOpen size={20} className="text-muted-foreground"/>
        <h3 className="mt-3 font-semibold">{l.title}</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{l.detail}</p>
      </article>)}
    </div>}
    {editing && <div role="dialog" aria-modal="true" aria-label="Editor de prompt" className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3" onMouseDown={e=>{if(e.target===e.currentTarget && !busy)setEditing(null)}}>
      <div className="max-h-[90dvh] w-full max-w-xl space-y-4 overflow-y-auto rounded-xl bg-background p-5 shadow-xl">
        <div className="flex items-center justify-between"><h3 className="text-lg font-semibold">{editing==="new"?"Novo prompt":"Editar prompt"}</h3><button disabled={busy} aria-label="Fechar" onClick={()=>setEditing(null)}><X size={20}/></button></div>
        <label className="block space-y-1"><span className="text-xs font-medium">Título</span><input value={title} onChange={e=>setTitle(e.target.value)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm" maxLength={140}/></label>
        <label className="block space-y-1"><span className="text-xs font-medium">Categoria</span><select value={group} onChange={e=>setGroup(e.target.value)} className="h-11 w-full rounded-lg border border-border bg-background px-3 text-sm">{categories.filter(x=>x!=="Todos").map(x=><option key={x}>{x}</option>)}</select></label>
        <label className="block space-y-1"><span className="text-xs font-medium">Texto do prompt</span><textarea rows={9} value={body} onChange={e=>setBody(e.target.value)} className="w-full resize-y rounded-lg border border-border bg-background p-3 text-sm" placeholder="Inclua contexto, objetivo, formato e critérios de qualidade"/></label>
        <p className="text-xs text-muted-foreground">O prompt ficará disponível para os membros autorizados da sua organização.</p>
        <div className="flex justify-end gap-2"><button disabled={busy} onClick={()=>setEditing(null)} className="min-h-10 rounded-lg border border-border px-4 text-sm">Cancelar</button>
          <button disabled={busy} onClick={()=>void save()} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50"><CheckCircle2 size={16}/>{busy?"Salvando…":"Salvar"}</button></div>
      </div>
    </div>}
  </section>;
}
