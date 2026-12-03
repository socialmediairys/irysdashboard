# Financeiro — Mensalidades Recorrentes por Competência

## 1. Arquitetura
- **Tabela `public.mensalidades_recorrentes`** (escopo por `org_id` + `cliente_id`):
  - Armazena `valor (> 0)`, `dia_vencimento (1–31)`, `competencia_inicial (YYYY-MM-01)`, `efetivo_de`, `ativo` (**default `false`**, opt-in explícito), `pausado_em`, `cancelado_em` e `observacao`.
  - Índice único parcial `(org_id, cliente_id) WHERE cancelado_em IS NULL` garante no máximo uma recorrência vigente por cliente na organização.
  - RLS restrito a membros da organização com papel `admin` ou `financeiro`.
- **Campos aditivos em `public.entradas_financeiras`**:
  - `competencia` (`date`, sempre 1º dia do mês), `data_vencimento` (`date`), `data_pagamento` (`date`) e `mensalidade_recorrente_id` (`uuid`).
  - Índice único parcial `(mensalidade_recorrente_id, competencia) WHERE mensalidade_recorrente_id IS NOT NULL AND competencia IS NOT NULL` garante idempotência no banco.
  - Nenhum lançamento existente foi alterado, migrado ou reaberto; o default legado `status_pagamento = 'pago'` permanece intacto fora do fluxo de geração.
- **RPC `public.gerar_mensalidades_competencia(_competencia date, _dry_run boolean DEFAULT true)`**:
  - Exige sessão autenticada e papel `admin` ou `financeiro` na organização.
  - Ajusta `dia_vencimento` para o último dia do mês (ex.: dia 31 em fevereiro → 28 ou 29).
  - Ignora contratos inativos, mensalidades com `ativo = false`, pausadas, canceladas ou com `competencia_inicial > _competencia`.
  - Detecta lançamentos históricos/manuais no mesmo mês para o mesmo cliente (ex.: nov/2026 já pago) e sinaliza **conflito** sem duplicar.
  - Em `_dry_run = false`, cria lançamentos com `status_pagamento = 'pendente'` e `data_pagamento = NULL`.

## 2. Migração aplicada
- Arquivo versionado: `drizzle/migrations/0012_financeiro_mensalidades_recorrentes_competencia.sql` (aditiva, sem inserção de cobranças reais nem alteração de histórico).
- Caso o app rode em um ambiente sem a migração aplicada, a aba **Financeiro → Mensalidades** detecta o erro de schema (`42P01` / `42883`) e exibe aviso de instalação pendente sem quebrar a tela.

## 3. O que NÃO foi aplicado / permanece desligado
- **Nenhuma mensalidade foi ativada automaticamente** para clientes existentes (FL Contabilidade, Dra. Beatriz Abel, Unaessential, Irys SM ou outros).
- **Nenhuma cobrança real ou retroativa foi gerada** e **nenhum pagamento foi registrado**.
- **WhatsApp / Billing Reminders permanecem desligados** (`BILLING_DISPATCH_ENABLED` e Cron não foram ativados; o gate de consentimento em `billing_reminder_contacts` não foi alterado).
- **App não publicado** no domínio de produção.

## 4. Passo a passo de ativação gradual por cliente
1. Acesse **Financeiro → Mensalidades**.
2. Clique em **Configurar** no cliente desejado:
   - **FL Contabilidade**: informar valor mensal (`300`), dia de vencimento acordado e competência inicial `2026-12` (nov/2026 já consta pago).
   - **Dra. Beatriz Abel**: informar valor mensal (`300`), dia de vencimento acordado e competência inicial `2026-12`.
   - **Unaessential**: informar valor mensal correto (`600`), dia de vencimento acordado, competência inicial `2026-12` e anotar na observação que o adicional de `R$ 50` fica fora da recorrência (os `R$ 650` pagos de nov/2026 permanecem preservados).
   - **Irys SM / contas internas sem valor**: manter **não configurada** ou com opt-in desligado.
3. Marque **Ativar geração (opt-in)** apenas quando os dados do cliente estiverem confirmados e salve.
4. Na seção **Gerar competências do mês**, escolha o mês (ex.: `2026-12`) e clique em **Pré-visualizar**.
5. Revise cada item (especialmente eventuais **Conflitos** com lançamentos já existentes).
6. Somente após conferir a prévia, clique em **Gerar pendentes**.
7. Quando o cliente pagar, use **Registrar pagamento** no lançamento correspondente informando a `data_pagamento` real.

## 5. Checklist de QA
- [ ] Abrir **Financeiro → Mensalidades** em desktop e mobile sem overflow horizontal.
- [ ] Conferir que nenhum lançamento foi criado ao carregar a página.
- [ ] Testar prévia para `2026-11` com cliente que já tem lançamento pago → deve sinalizar **Conflito** e não duplicar.
- [ ] Testar prévia para `2026-02` com dia de vencimento `31` → vencimento ajustado para `28/02/2026`.
- [ ] Rodar `bunx vitest run src/lib/mensalidades-competencia.test.ts` → todos os testes verdes.