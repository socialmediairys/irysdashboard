# IRYS SM | Auditoria Bloco A — Segurança, integridade e estabilidade

Data: 08/12/2026. Escopo: somente Bloco A. Nenhuma migração aplicada, nada publicado, nenhum dado real alterado.

## Evidências coletadas
- **RLS**: todas as tabelas de `public` têm RLS ativa e ao menos uma policy. 70 de 74 tabelas têm `org_id`; sem `org_id`: `conteudos_globais`, `organizations`, `social_goals`, `social_metrics_snapshots`, `fases`.
- **Policies com papel `public`** (clientes, google_calendar_tokens, meta_business_pages, whatsapp_connections, whatsapp_envios): todas exigem `auth.uid()` + membro/papel da organização → anônimo não lê nada. Risco baixo, mas devem ser restringidas a `authenticated` (defesa em profundidade).
- **Grants**: `anon` mantém SELECT na maioria das tabelas; a RLS bloqueia, mas o ideal é revogar.
- **Storage**: os 9 buckets são privados; Portal usa URLs assinadas de 10 min.
- **Scanner de segurança**: sem achados abertos. **Linter**: 3 funções de gatilho de notificação (`notify_from_*`) executáveis por `anon`/`authenticated` via API (chamada direta falha por serem triggers; risco baixo). RPCs de cliente/admin `SECURITY DEFINER` são intencionais e validam papel/dono internamente.
- **Endpoints públicos**: `whatsapp.webhook`, `meta-business.callback`, `google-calendar.callback`. Callbacks registram em log o corpo de erro do provedor (sem token de acesso válido); revisar para registrar apenas código de erro.
- **Integridade — P0 comprovado**: `ContentModule` (Concluir/Reabrir mês) e `PortalRico` usam `fechamentos_mensais` / `alterar_fechamento_mensal`, que **não existem no banco**. A migração existe só em `supabase/migrations/20261128000000_fechamento_mensal_portal.sql`, fora do mecanismo atual (`drizzle/migrations`).

## Corrigido nesta rodada (código, sem banco)
- `ContentModule.tsx`: quando o fechamento mensal não está instalado, a tela informa isso claramente em vez de "Falha ao consultar" genérico; o botão continua bloqueado (não simula sucesso). O Portal já tratava esse caso.

## Aplicado com autorização (08/12)
- Fechamento mensal instalado (`drizzle/migrations/0014`, `0015`): tabela vazia, leitura por admin da org e pela própria cliente, escrita só pela RPC (admin, todos os conteúdos publicados). Nenhum conteúdo alterado. Pendente: homologar Concluir/Reabrir num mês de teste.

## Decisões que dependem de autorização
1. ~~Instalar fechamento mensal~~ (feito): portar `20261128000000_fechamento_mensal_portal.sql` para o mecanismo atual, com revisão de RLS por organização. Aditiva; rollback = desativar RPC.
2. **Endurecimento de acesso** (P1): `REVOKE EXECUTE` das 3 funções `notify_from_*` de `anon, authenticated`; trocar papel `public`→`authenticated` nas 5 policies; revogar grants `anon` em tabelas sem leitura pública. Aditiva/não destrutiva; rollback = re-GRANT.
3. **Multiempresa** (Bloco E): estrutura `organizations` + `memberships` já existe e é usada pela RLS. Falta: teste com segunda organização real, isolamento das 5 tabelas sem `org_id`, planos/limites e admin global. Plano detalhado antes de qualquer migração estrutural.

## Pendências de homologação
- Teste E2E com duas organizações independentes (requer criar organização de teste — autorização).
- Audiência de publicação do site (configuração do projeto, não do código).
- Revisão dos logs dos callbacks públicos.

## Próximo bloco recomendado
Após autorizar os itens 1 e 2: Bloco B (fluxo editorial, portal, fechamento mensal e notificações).

# Bloco B | 08/12/2026
- **Fechamento mensal validado** com cliente e conteúdos temporários desfeitos automaticamente (nada gravado): bloqueia mês com pendente, data inválida e mês vazio; fecha; repetir não duplica; reabre preservando data de fechamento; não-admin bloqueado. 8/8.
- **Coerência painel × portal (consulta no banco)**: 0 produções enviadas sem ideia aprovada; 0 aprovados com arte/legenda divergentes; 0 divergências entre status e versão atual (ideia e produção).
- **Central**: nova aba "Histórico de decisões" (somente leitura, últimas 50 decisões, incluindo as anteriores à central; não conta como não lida). Testada no navegador em computador e celular.
- Já funcionavam e foram preservados: aprovação em duas etapas, lote com idempotência, retirada/reabertura, sino e cadastros, histórico de meses no portal.
- Pendências: teste ponta a ponta com conta de cliente de teste (aprovar/ajustar no portal → sino), lote com dados de teste nesta versão, filtro por período na central.
