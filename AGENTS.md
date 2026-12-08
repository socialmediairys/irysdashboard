<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Admin shell: `_authenticated/admin.tsx` renders the single AdminSidebar + AdminTopbar for every /admin route; Painel360 sections are mounted per-route via `<Painel360 section=... />` — one shell, no nested sidebars.
- Client workspace: `/admin/clientes/$clienteId?tab=` uses modular components in `src/components/client-workspace/`; legacy tab names are mapped in `src/lib/client-workspace.ts` so old links keep working.
- Estratégia (Fase 4): `estrategia_etapas` guarda só estado da jornada; conteúdo estruturado fica em tabelas próprias (fontes, evidências, achados+vínculos, definições por campo, editorial_*) — why: rastreabilidade evidência→hipótese→decisão e reuso pelo módulo Conteúdo.
- Conteúdo (Fase 5): `conteudos` é a fonte única (global e tab do cliente); views são filtros; observações internas em `conteudos_internos`, versões imutáveis em `conteudo_versoes` criadas por trigger ao ir para `com_cliente` — why: aprovação da Fase 6 sem perder histórico e sem expor dados internos.
- Aprovações (Fase 6): cliente só lê `conteudos` enviados/`conteudo_versoes` via RLS e só avalia pela RPC `cliente_avaliar_conteudo` (valida dono, versão atual e comentário) — why: segurança não depende da interface. Tarefas ligam a conteúdo por `tarefas.conteudo_id` opcional.
- Kanban order (tarefas, conteudos): manual position in "ordem" (fractional midpoint, default = insert time so new cards go last); only the moved card is written — why: persistent order with minimal concurrent conflicts. Drag rules for content live in src/lib/kanban.ts.
- Sprint deletion goes through RPC excluir_sprint (relocates/unlinks tasks then deletes, one transaction, SECURITY INVOKER) — why: never cascade-delete tasks or their history.
- Competência mensal de conteúdo = `conteudos.pipeline_mes` (1º dia do mês, default mês atual), independente de `data_prevista`; Produção do cliente e Portal filtram por ela e lembram o mês por escopo em localStorage — why: reaproveita o campo já usado pelo Planejamento, sem duplicar registros.
- Portal x Painel: o Portal (`/meu-portal`, aba em `?tab=`, detalhe em `/meu-portal/conteudo/$conteudoId`) nunca linka para `/admin`; cliente vem da sessão (`current_cliente_id`), nunca da URL — why: separação de ambientes e nenhum ID manipulável.
- Acesso ao Painel: perfis internos (`user_roles` != cliente) entram em /admin; seções por perfil em `src/lib/permissions.ts` (guard em admin.tsx + filtro do menu), espelhando as policies do banco, que continuam sendo a barreira real — why: equipe com acesso parcial sem virar admin.
- Clientes não leem a tabela `conteudos` (guarda rascunhos de legenda/desenvolvimento); o Portal usa a RPC `portal_conteudos` (só colunas seguras) e versões/ideias/mídias são liberadas via `private.cliente_tem_conteudo` — why: rascunho nunca chega à cliente por API, só o que foi enviado.
- Editorial lifecycle uses parent-first row locks, independent per-item batch subtransactions with request keys, and withdrawal metadata on immutable snapshots; Portal reads only sent snapshots, polling pending state, while SQL rejects withdrawn evaluations and invalidated idea prerequisites — why: retries cannot duplicate versions and withdrawal preserves decisions without exposing drafts.
- Publication format options share the content catalog; normalize legacy video publication labels at mutable write boundaries and in historical display, never media types — why: one production format without rewriting sent snapshots or unrelated media.
- Panel-recorded idea approval uses a dedicated organization-admin RPC with parent-first locks and an explicit audit event; the confirmation captures the sent snapshot ID — why: external confirmation cannot overwrite a concurrent client decision or a replacement version.
- Unit tests use a standalone Vitest configuration without the Start transport transform — why: mocked server-function handlers must execute locally rather than become generated RPC wrappers.
- Notifications and legacy registrations share one center with URL-selected tabs; pending registrations use an admin-only, user-keyed shared query cache and a separate count from unread alerts — why: avoids duplicate badges, parallel screens and loading client records on every page.
- Storage `midias-conteudo`: staff access requires the path's client (conteudos/<cliente>/… or <cliente>/…) to belong to a member org, or a matching `arquivos` row — why: no cross-org file or signed-URL access.
- A client decision and its comment written in the same transaction produce one notification (event trigger absorbs the comment notice); both rows stay — why: no duplicate bell noise without losing history.
- Platform vs agency admin: `platform_admins` + `private.is_platform_admin()` own global catalogs, direct `user_roles` writes and org-less files; agency admins change roles only via RPC `org_definir_papel`; one org per user (trigger) — why: roles are per user, so cross-org membership would leak admin power.
- Invites/agency release: tokens are random 32 bytes returned once, stored only as SHA-256 (column not granted), carried in the URL fragment; all writes via SECURITY DEFINER RPCs (platform: `plataforma_*`, agency: `org_*_convite`, `aceitar_convite`) — why: server-side validation, no token leakage, no direct table writes.
- Organization suspension: `organizations.suspensa_em` checked inside private.is_org_member/has_org_role/current_org_id and current_cliente_id; only platform RPCs `plataforma_suspender_org`/`plataforma_reativar_org` change it, the main org is refused — why: one backend gate blocks every table and bucket without deleting data.
