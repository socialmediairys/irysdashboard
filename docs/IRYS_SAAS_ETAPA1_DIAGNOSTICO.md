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

## Aplicado (autorizado): admin da plataforma x admin da agência
Migrações `0018_admin_plataforma_x_admin_agencia` e `0019_user_roles_admin_org_select_definer` (aditivas).
- `platform_admins` + `private.is_platform_admin()`; conta principal da Irys incluída.
- `user_roles`: edição direta só pela plataforma; admin da agência lê papéis só de usuários da própria org e altera via RPC `org_definir_papel(_user_id,_role,_ativo)` (mesma org, nunca conta da plataforma, mantém ≥1 admin). Tela Equipe passou a usar a RPC.
- `topicos_fase`, `conteudos_globais`, escrita em `videos-sistema`, cadastros sem org: só plataforma.
- Buckets audios-cliente, videos-cliente, documentos, recursos-marca, geral: admin só da própria org (`private.objeto_da_org`); arquivo sem org só plataforma.
- Trigger: um usuário pertence a uma única organização.
- RPCs editoriais revisadas: usam checagem cliente/equipe + org; sem mudança.

Testes (2 orgs temporárias, 3 contas): 43/43. Irys: 67/67 arquivos reais continuam acessíveis; papéis reais inalterados (1 admin, 5 clientes). Limpeza: 0 registros e 0 arquivos de teste.

Pendente (não autorizado ainda): suspensão, convites, cadastro de agência, primeiro acesso. Residual: papéis continuam por usuário (não por org) — seguro enquanto vale "uma org por usuário".

## Aplicado (autorizado): cadastro de agência em modo fechado + primeiro acesso
Migração `0020_cadastro_agencia_modo_fechado` (aditiva).
- `saas_liberacoes` (e-mails liberados; só a plataforma gerencia). Sem cadastro público.
- `pode_criar_agencia()` / `criar_agencia(_nome,_responsavel)`: só conta liberada, sem organização, sem papel de equipe e não vinculada a cliente; cria org, vínculo admin, papel admin (remove o "cliente" automático), marca a liberação como usada. Repetição devolve a mesma org (índice único `criada_por` + lock).
- `organizations`: `criada_por`, `responsavel_nome`, `onboarding_concluido_em`.
- Tela `/primeiro-acesso` (nome da agência, responsável, orientações) e `/app` encaminha contas liberadas para ela.

Testes: navegador — /app → primeiro acesso → duplo clique em Criar não duplica → painel; Equipe do admin X lista só os 2 usuários da X, atribui/remove papel; admin Y não vê colaboradores da X; conta não liberada vê "indisponível". API: 42/42 (12 tabelas vazias e restritas à própria org, sem acesso à Irys, sem criação/alteração cruzada, admin de agência não libera cadastros). Limpeza: 0 registros de teste; Irys intacta.

Como liberar uma agência hoje: a plataforma insere o e-mail em `saas_liberacoes` (ainda sem tela). A pessoa cria conta normalmente e entra em /app.

## Aplicado (autorizado): liberações de agência + convites de colaboradores
Migração `0021_liberacoes_e_convites` (aditiva).
- `saas_liberacoes` + `expira_em`, `liberado_por`, `revogado_em`; RPCs `plataforma_liberar_email` (1–90 dias, sem duplicar ativa) e `plataforma_revogar_liberacao` (só não usadas). `pode_criar_agencia` recusa vencidas/revogadas. Tela `/admin/plataforma` (só plataforma; link na Equipe).
- `org_convites` (token só como hash SHA-256, coluna não legível pela API; 1 convite ativo por e-mail/org). RPCs `org_criar_convite` (1–30 dias, nunca papel cliente, nunca e-mail já em organização ou admin da plataforma), `org_revogar_convite`, `org_renovar_convite` (revoga e gera novo), `aceitar_convite` (e-mail precisa bater, uso único, idempotente para a mesma pessoa).
- Equipe: painel de convites (gerar, pendente/aceito/expirado/revogado, revogar, gerar novo link). Sem provedor de e-mail: link copiado e enviado manualmente.
- `/convite#token=…`: token no fragmento (não vai a logs do servidor), removido da barra; sem login guarda e volta após entrar.

Testes: navegador 9/9 (plataforma libera e recusa duplicada; admin de agência bloqueado; 2 agências criadas; convite gerado; aceito pela convidada e entrada no painel). API 37/37 (uso repetido, outro e-mail, expirado, revogado, token inventado, acesso cruzado de revogar/renovar/ver, duplicado, papel cliente, admin da plataforma, não-admin convidando, e-mail não autorizado, liberação revogada, registro de quem liberou). Limpeza: 0 registros de teste; Irys intacta.
