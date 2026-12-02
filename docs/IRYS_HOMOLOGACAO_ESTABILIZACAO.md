# IRYS SM — Homologação e Estabilização

Este documento consolida os passos de QA, diagnóstico somente leitura, instalação manual pendente e limitações conhecidas após o pacote incremental de correções e estabilização.

## 1. Regras de segurança desta entrega

- Nenhuma alteração foi executada no banco de dados de produção.
- Nenhuma migração foi aplicada automaticamente.
- Nenhum envio de WhatsApp foi disparado.
- `BILLING_DISPATCH_ENABLED` permanece desativado e nenhum Cron foi ativado.
- Nenhum bucket privado de storage foi tornado público.

---

## 2. SQL de diagnóstico somente leitura

Execute apenas consultas `SELECT` para validar o estado atual do ambiente antes de qualquer ação:

```sql
-- 2.1 Verificar existência das tabelas de cobrança automática
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN (
    'billing_reminder_settings',
    'billing_reminder_contacts',
    'billing_reminder_attempts'
  )
ORDER BY table_name;

-- 2.2 Verificar RLS e policies caso as tabelas já existam
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename LIKE 'billing_reminder_%';

SELECT tablename, policyname, cmd, roles
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename LIKE 'billing_reminder_%'
ORDER BY tablename, policyname;

-- 2.3 Verificar distribuição de status_pagamento em entradas_financeiras
SELECT status_pagamento, count(*) AS total
FROM public.entradas_financeiras
GROUP BY status_pagamento
ORDER BY total DESC;

-- 2.4 Verificar imagens cadastradas com tipo_arquivo = 'documento' na Biblioteca
SELECT count(*) AS imagens_como_documento
FROM public.arquivos
WHERE tipo_arquivo = 'documento'
  AND lower(nome_original) ~ '\.(jpe?g|png|webp|gif|avif|svg)$';
```

---

## 3. Ordem de migração e instalação da Central de Cobranças

1. **Pré-requisito:** confirmar que as tabelas `organizations`, `clientes`, `entradas_financeiras`, `whatsapp_connections` e as funções `private.is_org_member` e `private.has_org_role` existem.
2. **Aplicação manual:** revisar e aplicar `supabase/migrations/20261201010000_billing_reminders.sql` em janela controlada (nunca pelo navegador).
3. **Verificação pós-migração:** rodar as queries 2.1 e 2.2 acima e confirmar que:
   - As 3 tabelas existem com RLS habilitado.
   - `authenticated` possui `GRANT SELECT, INSERT, UPDATE, DELETE` em `billing_reminder_settings` e `billing_reminder_contacts`, e apenas `GRANT SELECT` em `billing_reminder_attempts` (sem escrita pelo navegador).
   - `public.claim_billing_reminder` tem `EXECUTE` restrito a `service_role`.
4. **Risco de faturamento (`status_pagamento` default `'pago'`):**
   - Caso novos lançamentos em `entradas_financeiras` sejam criados com `status_pagamento = 'pago'` por padrão, eles **não** serão cobrados.
   - A função `claim_billing_reminder` e a prévia da tela exigem explicitamente `status_pagamento IN ('pendente','atrasado','em_aberto','aberto')` e `valor > 0`.
   - Nunca cobrar sem lançamento pendente confirmado.

---

## 4. Permissões Meta (Resultados / Instagram)

- O feed de publicações e métricas de **Resultados → Instagram** vem diretamente da **Meta Graph API** (não do Reportei).
- Quando o erro `(#10) Application does not have permission for this action` ocorre em `/{media-id}/insights` (`reach,saved`):
  - A lista de posts continua carregando com legenda, miniatura (`thumbnail_url` / `media_url`), link, curtidas e comentários.
  - Alcance e salvamentos indisponíveis exibem `—` (nunca `0` enganoso).
  - Um aviso legível informa a falta de permissão sem derrubar a tela.
- Para liberar `reach` e `saved` na Meta:
  - Confirmar no App da Meta as permissões `instagram_basic`, `pages_show_list`, `pages_read_engagement` e `instagram_manage_insights` (com App Review quando aplicável a contas externas) e reconectar a conta em **Configurações → Integrações**.

---

## 5. Templates WhatsApp Business (Cobranças)

- A Central de Cobranças aceita apenas templates com:
  - `status = APPROVED`
  - `category = UTILITY`
  - Exatamente `2` variáveis (`{{1}}` nome do cliente, `{{2}}` valor formatado).
- O envio efetivo só ocorre quando:
  1. A migração das tabelas de cobrança está aplicada.
  2. O template aprovado está selecionado e a organização está ativa.
  3. O cliente possui consentimento registrado e não está pausado.
  4. `BILLING_DISPATCH_ENABLED=true` e o Cron estão configurados no servidor.

---

## 6. Passos de QA (Desktop e Mobile)

### Financeiro / Central de Cobranças
- [ ] Abrir `/admin/financeiro/cobrancas` como **admin** sem as tabelas instaladas: deve exibir diagnóstico claro do erro `42P01` com os passos de instalação (sem erro genérico).
- [ ] Abrir como **não-admin** sem as tabelas: deve exibir aviso neutro orientando acionar um administrador.
- [ ] Confirmar que nenhuma tabela é criada automaticamente e nenhum WhatsApp é enviado.

### Resultados / Instagram
- [ ] Selecionar cliente com Página Meta vinculada e testar com permissão de insights ausente (`#10`):
  - [ ] Cards de Alcance e Salvamentos exibem `—` (não `0`).
  - [ ] "Posts com melhor desempenho" exibe aviso legível + lista de posts com miniaturas reais (quando fornecidas pela Meta), legendas, curtidas e comentários.
  - [ ] Clicar em um post abre o permalink no Instagram.

### Biblioteca de Mídia
- [ ] Abrir `/admin/biblioteca-midia` e verificar que arquivos `.jpg`/`.png` gravados com `tipo_arquivo = 'documento'` exibem prévia real de imagem via URL assinada em cache.
- [ ] Verificar que arquivos `.pdf` exibem cartão de PDF com botão "Abrir PDF" funcional em nova aba.
- [ ] Verificar que o filtro **Imagens** encontra imagens mesmo quando cadastradas como `documento`.
- [ ] Verificar que **Academia Irys** e os demais filtros (cliente, contexto, bucket, busca) continuam funcionando.
- [ ] Conferir na aba Network que URLs assinadas não são solicitadas repetidamente a cada re-render.

### Estratégia e Configurações
- [ ] Abrir `/admin/estrategia`: confirmar coluna de ação ("Abrir estratégia →") e que clientes com `0%` em andamento exibem `0% · etapa iniciada`.
- [ ] Abrir `/admin/configuracoes`: confirmar abas de Perfil/Integrações/Planos preservadas, atalhos ativos no topo e itens **Planejado** agrupados em "Roteiro de evolução (Planejado)".

### Responsividade (Desktop e Mobile)
- [ ] Validar ausência de overflow horizontal em 375px e 1280px nas telas acima.
- [ ] Confirmar legibilidade dos cards, tabelas com scroll horizontal controlado e botões clicáveis no celular.

---

## 7. Riscos e Status Pendentes

| Item | Status | Observação |
| --- | --- | --- |
| Migração `20261201010000_billing_reminders.sql` | Pendente de aplicação manual | Não executada nesta entrega conforme restrição. |
| `BILLING_DISPATCH_ENABLED` e Cron | Desativados | Manter desativados até homologação completa. |
| Permissões Meta (`instagram_manage_insights`) | Pendente no App da Meta | Necessário para liberar alcance e salvamentos. |
| Recategorização de `arquivos.tipo_arquivo` | Não executada no banco | Corrigido na camada de visualização sem alterar registros. |
| Publicação / Redeploy em produção | Não executado | Aguardando validação e autorização explícita. |