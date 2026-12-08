# Irys SaaS — Etapa 1: diagnóstico da arquitetura (organizações)

Somente leitura; nenhuma migração aplicada.

## O que já existe e será reaproveitado
- `organizations` (2: Irys e "Agência Teste (isolamento)") e `memberships` (user_id, org_id, role).
- Helpers `private.is_org_member`, `private.has_org_role`, `private.current_org_id` (via `profiles.org_id`), `private.set_org_id_from_profile`.
- 64 das 74 tabelas têm `org_id` com RLS por organização; storage `midias-conteudo` isolado por org (Bloco B).
- Portal da cliente isolado por `current_cliente_id`.

## Lacunas encontradas
1. **Papéis globais**: `user_roles` não tem org. Quem for `admin` ali é admin em qualquer contexto que use `has_role` sem org. Política "Admin gerencia papéis" deixa qualquer admin alterar papéis de **todos** os usuários. Seguro hoje (1 admin), inseguro com várias agências.
2. **Catálogos globais editáveis por qualquer admin**: `topicos_fase` e `conteudos_globais` (insert/update/delete) — admin de uma agência alteraria o conteúdo de todas.
3. **Sem administrador da plataforma**: não há papel separado "Irys plataforma" x "admin da agência".
4. **Cadastro**: `bootstrap_first_admin` dá `cliente` a todo novo usuário; não há fluxo de criar organização assinante + admin.
5. **Sem convites** de colaboradores (tabela/fluxo inexistentes).
6. **Sem status da organização** (ativa/suspensa) nem bloqueio de acesso por suspensão.
7. **Org ativa única por usuário** (`profiles.org_id`): usuário em duas orgs não troca de org.
8. Tabelas sem `org_id` a revisar: social_goals, social_metrics_snapshots, task_comments, tarefa_comentarios, task_tags (herdam pelo pai — conferir policies).

## Alterações propostas (aguardam autorização — aditivas, sem DROP)
- A. `platform_admins` (user_id) + `private.is_platform_admin()`; incluir a conta da Irys.
- B. Restringir "Admin gerencia papéis", `topicos_fase` e `conteudos_globais` a admin da plataforma (para a Irys nada muda: ela será admin da plataforma).
- C. `organizations`: colunas `status` (ativa/suspensa, default ativa), `suspensa_em`, `onboarding_concluido_em`, `owner_user_id`; `is_org_member` passa a exigir org ativa (suspensão bloqueia sem apagar).
- D. `org_convites` (org, email, papel, token hash, expira, aceito) + RPCs `convidar_colaborador`, `aceitar_convite` (só admin da org; cliente não pode ser convidado como equipe).
- E. RPC `criar_organizacao_assinante(nome)`: cria org, membership admin e define `profiles.org_id` do criador.
- F. Testes com duas organizações temporárias e limpeza total, como no Bloco B.

Fica para depois: tela de primeiro acesso (UI mínima) e troca de organização.
