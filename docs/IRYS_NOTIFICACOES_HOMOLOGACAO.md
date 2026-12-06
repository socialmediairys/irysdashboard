# Homologação — Central de Notificações Operacionais (Irys SM)

## 1. O que foi entregue
- **Tabela `public.notificacoes`** (`drizzle/migrations/0013_central_notificacoes_operacionais.sql`):
  - Persistência por usuário (`recipient_user_id`), segregada por organização (`org_id`), com `event_id` único por destinatário (`UNIQUE (recipient_user_id, event_id)`) para idempotência.
  - **RLS estrito**: somente o próprio destinatário membro da organização lê e marca seu `read_at`; trigger `trg_guard_notificacoes_update` impede alteração de qualquer outro campo por `authenticated`; sem `INSERT`/`DELETE` para `authenticated` e sem acesso `anon`.
  - **Sem backfill de eventos antigos**: apenas eventos ocorridos após a instalação geram notificações.
  - **Realtime habilitado** na publicação `supabase_realtime` para `public.notificacoes`.
- **Gatilhos reais no banco**:
  - `trg_notify_from_conteudo_evento` (`public.conteudo_eventos`): captura `avaliacao_ideia` e `avaliacao_cliente`, classifica aprovação vs ajuste/recusa pelo `detalhe`, ignora eventos de rascunho/sistema e evita auto-notificação (`autor_id <> recipient_user_id`). Notifica membros da org com perfil `admin`, `gestor`, `social` ou `editor` (nunca `cliente`).
  - `trg_notify_from_conteudo_comentario` (`public.conteudo_comentarios`): captura comentários com `tipo = 'cliente'` e notifica a equipe editorial da organização.
  - `trg_notify_from_solicitacao_cadastro` (`public.solicitacoes_cadastro`): captura novas solicitações com `status = 'pendente'` e notifica administradores da organização.
- **Interface no Painel**:
  - Sino na barra superior (`NotificationsBell.tsx`) com contador numérico de não lidas, dropdown com até 7 últimas, marcação individual/em massa e atalho "Ver todas".
  - Página `/admin/notificacoes` com filtros (`Todas`, `Não lidas`, `Aprovações`, `Ajustes`, `Comentários`, `Outros`), datas relativas em PT-BR, estado vazio e links internos seguros derivados no frontend (`resolveNotificationTarget`, sem open redirect).
  - Atualização em tempo real via Realtime + fallback de refetch ao focar/abrir dropdown e polling a cada 45s.
  - Atalho funcional em **Configurações → Preferências e notificações** apontando para `/admin/notificacoes`.

## 2. Checklist de QA / Homologação
1. **Aprovação de ideia pela cliente**: aprovar ideia no Portal → sino atualiza com badge `+1`, item "Ideia aprovada pela cliente" aparece no dropdown e em `/admin/notificacoes` (filtro Aprovações), clique abre o conteúdo correspondente em `/admin/conteudo?c=<id>` e marca como lida.
2. **Pedido de ajuste**: solicitar ajuste de ideia, arte ou legenda → gera notificação na categoria `Ajustes` (nunca classificada como aprovação).
3. **Comentário da cliente**: enviar comentário no Portal → gera notificação na categoria `Comentários`; comentários internos da equipe não geram notificação.
4. **Eventos ignorados**: criar rascunho, mudar coluna ou enviar ideia para cliente não gera ruído.
5. **Idempotência e multiusuário**: `UNIQUE (recipient_user_id, event_id)` impede duplicação; marcar como lida afeta apenas o usuário atual.
6. **Isolamento multi-org e Portal**: cliente não vê notificações internas (nem por RLS nem por rota).

## 3. Fora de escopo nesta entrega
- Envio de WhatsApp, e-mail ou push notification (não habilitados).
- Publicação/deploy em produção.