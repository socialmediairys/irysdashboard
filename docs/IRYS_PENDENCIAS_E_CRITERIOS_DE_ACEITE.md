# Inventário priorizado de pendências do Irys SM

## P0 | Bloqueios antes de produção/comercialização
- [ ] Corrigir audiência de publicação (`public` foi reportado na consulta do projeto) para acesso conforme política definida. Validar com navegador anônimo.
- [ ] Homologar RLS multi-organização (tabelas + arquivos Storage) e papéis interno/cliente.
- [ ] Aplicar a migração `fechamentos_mensais` e validar fechar/reabrir sem arquivamento automático.
- [ ] Testar fluxo completo de ideia → aprovação → arte/legenda → agendamento → publicado → resultado.
- [ ] Build e TypeScript na branch real, testes em desktop/mobile, backup e rollback.

## P1 | Uso diário
- [ ] Otimizar primeira abertura de Operação: paginação, consultas leves, miniaturas geradas.
- [ ] Vincular tarefas a conteúdos sem duplicar atividades; considerar automação posterior.
- [ ] Testar operações de Aprovação em lote, acesso e rastreabilidade administrativa.
- [ ] Ajustar portal cliente para mês aberto mais recente + histórico de fechados.
- [ ] Confirmar a publicação do redesign de Agenda e integrar prazos das tarefas.
- [ ] Testar todos os PDFs: estratégia, briefing, contratos, relatórios.
- [ ] Integrar 13 etapas de estratégia, briefing e planejamento no workspace do cliente.
- [ ] Validar financeiro, CRM e relatórios sem cálculos enganosos.

## P2 | Produto SaaS e receita
- [ ] Configurações persistentes por organização: marca, equipe, preferências, notificações.
- [ ] Templates contratuais privados por organização, versões, vigência, status e assinatura externa GOV.BR.
- [ ] Biblioteca de mídia com busca paginada, links privados e tratamento de falhas.
- [ ] Academia: trilhas, lições versionadas, controle de acesso por plano, biblioteca própria e prompt guiado por briefing.
- [ ] Criar organização de teste distinta e testar isolamento integral.
- [ ] Escolher gateway e implementar catálogo de planos, checkout, assinatura, webhooks idempotentes, pagamentos e cancelamento.
- [ ] Área do administrador da plataforma, separada do administrador de agência.
- [ ] Observabilidade, registros de auditoria, limitação de acesso, backups e termos jurídicos revisados.

## Critério de aceite por pacote
- Código revisado e sincronizado com GitHub (sem sobrescrever alterações recentes)
- Migrações aplicadas quando necessárias com backup
- Build/TypeScript sem falhas
- E2E por perfil e organização
- Fluxo funcionando no celular e desktop
- Ambiente de publicação restrito confirmado
