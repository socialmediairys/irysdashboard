# IRYS SM | Auditoria de código e pendências

Data da verificação: 01/12/2026. Projeto Lovable: Airys Dashboard. Revisão baseada em arquivos consultados do repositório e inspeções SELECT no Supabase. **Não substitui revisão completa de segurança, testes end-to-end nem publicação controlada.**

## Confirmado no código / banco

| Área | Evidência | Ação |
| --- | --- | --- |
| Operação | `OperationHub` agrupa Tarefas, Produção e Aprovações, reaproveitando `SprintsBoard` e `ContentModule` | Nova aba Vínculos neste pacote |
| Tarefas x conteúdos | `tarefas.conteudo_id` já existe; 68 tarefas consultadas, nenhuma com vínculo | Vincular manualmente, validando organização e cliente |
| Fechamento de mês | `ContentModule` chama `alterar_fechamento_mensal`, mas a tabela e RPC não estão no banco consultado | Executar migração já existente de 28/11, com revisão e backup |
| Portal | `PortalRico` separa cronogramas abertos dos fechados; componente usa `fechamentos_mensais` | Revalidar usando conta de cliente após migração |
| Aprovações | Fluxos próprios de ideia e de arte/legenda existem | Manter status distintos, testar aprovações em lote e recusas |
| Configurações | Vários cartões estão rotulados Planejado e não têm destino funcional | Implementação adicional necessária; não apresentar como pronto |
| Assinaturas | Nenhuma tabela `assinaturas` e nenhum contrato de cobrança específico foi encontrado nesta inspeção | Não habilitar vendas/checkout até backend, pagamentos e webhooks |
| Publicação | Metadados de projeto mostram `publish_audience: public` | Corrigir audiência de publicação em Lovable. O código não controla sozinho essa configuração |

## Testes obrigatórios antes de considerar pronto

- [ ] O pacote faz build completo no projeto real (TypeScript, Vite/TanStack, rotas geradas).
- [ ] Usuário editor/social vê apenas recursos permitidos; usuário cliente não acessa `/admin`.
- [ ] Vincular tarefa A ao conteúdo A não altera status da tarefa nem do conteúdo.
- [ ] Bloqueio de vínculo entre clientes/organizações diferentes ocorre no backend, inclusive por acesso direto à API.
- [ ] Desvincular preserva tarefa, tempo registrado, comentários e histórico.
- [ ] Mês de cliente com conteúdo ainda não publicado não pode ser concluído.
- [ ] Mês com todos conteúdos publicados pode ser concluído e aparece em histórico no portal do mesmo cliente.
- [ ] Reabertura torna o mês disponível novamente sem apagar as publicações.
- [ ] Um mês mais recente não arquiva automaticamente o mês anterior.
- [ ] Aprovação de ideia, arte e legenda registram usuário e data; rejeição não publica conteúdo.
- [ ] Carrossel funciona com toque, teclado e setas, inclusive no iPhone.
- [ ] Vídeo com MOV/HEVC e MP4 é testado; thumbnail não é garantida sem poster processado.
- [ ] Exportações PDF funcionam, com arquivo legível e sem erro de download.
- [ ] Cliente não vê rascunhos, dados de outros clientes ou dados internos de equipe.
- [ ] Todas as telas principais funcionam em viewport móvel e desktop.
- [ ] Publicação restrita foi confirmada nas configurações Lovable e em URL anônima.

## Ainda não implementado por este pacote

1. **Automação real tarefas/conteúdos:** decidir quando gerar tarefa ao criar conteúdo, prevenir duplicação, mapear responsáveis/prazos e registrar trilha de eventos.
2. **Arquivamento operacional completo:** tornar fechamento mensal uma transação com regras de autorização e reabertura, integrar relatórios e critérios de aceite por cliente.
3. **Contratos persistentes por organização:** guardar modelos e versões com controle de acesso, sem expor os documentos específicos da Irys aos assinantes.
4. **Cobrança de SaaS:** cadastro de planos, checkout seguro, recorrência, emissão de cobrança e webhook idempotente; nunca armazenar cartão no Supabase.
5. **Organizações e marca:** revisar RLS em todas as tabelas, políticas de Storage, isolamento dos arquivos, convite de equipes, co-branding e personalização.
6. **Validação final:** build, testes E2E, revisão de erros de console, fluxos de usuário, monitoramento de falhas e recuperação de dados.

## Critério de lançamento comercial

Não prometer uma versão SaaS vendável apenas pela troca de arquivos TSX. Para disponibilizar a outros assinantes, fechar segurança multi-tenant, checkout e assinatura, termos jurídicos revisados, backups, suporte, observabilidade e homologação mobile/desktop.
