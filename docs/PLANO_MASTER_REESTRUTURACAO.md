# IRYS SM | Plano mestre de reestruturação UX e SaaS

## Princípios
1. Evoluir o projeto atual, não criar outro aplicativo.
2. Uma fonte de verdade por domínio; evitar registros duplicados em módulos diferentes.
3. Um conteúdo possui status operacional e avaliações independentes de ideia, arte e legenda.
4. Um planejamento permanece disponível até um fechamento formal por cliente e competência.
5. Status e ações devem ser claros, com autor, data, histórico e próximo responsável.
6. Mobile-first e acessibilidade: toque >= 44 px, controles claros, vídeo com thumbnail real, visualização 4:5.
7. Acesso multi-organização deve ser testado no Supabase (RLS), não apenas no frontend.
8. Nenhum checkout, plano, automação ou integração deve ser apresentado como ativo antes da validação real.

## Arquitetura de navegação
- Início: saúde financeira, comercial, clientes, operação e prioridades do dia.
- Trabalho: tarefas, sprints, agenda, horas.
- Produção: conteúdo, aprovações, acompanhamento pós-publicação, fechamento mensal.
- Clientes: cadastro e espaço individual; estratégia, entregas, relatórios, documentos, finanças filtrados pelo cliente.
- Comercial: prospecção, CRM, propostas e follow-ups.
- Financeiro: obrigações, liquidações, contas fixas, reembolsos, retiradas e conciliação.
- Resultados: métricas por conteúdo, relatório mensal, aprendizados para próximo ciclo.
- Recursos: estratégia e biblioteca de mídia.
- Configurações: organização, marca, equipe, integrações, contrato-modelo, notificações, plano e assinatura.
- Irys Platform Admin: área separada e exclusiva do fornecedor do software para catálogo de planos, assinaturas e suporte.

## Fluxo editorial obrigatório
Ideia -> Envio ao cliente -> Avaliação ideia (cliente/admin) -> Produção -> Revisão interna -> Envio final -> Avaliação arte/legenda (cliente/admin) -> Pronto para agendar -> Agendado -> Publicado -> Acompanhamento e métricas -> Relatório -> Aprendizados.

- Pedido de alteração volta para a etapa correspondente com nova versão.
- Ações em lote: enviar ideias, enviar produção e registrar avaliação administrativa; somente elegíveis.
- Aprovação administrativa nunca é atribuída ao cliente.
- Publicação não equivale a análise de resultados.
- Fechamento de produção e fechamento de relatório são controles separados.
- Fechar mês somente após conferir entregas e exceções documentadas.
- Página do portal: último planejamento disponível, outros disponíveis e outros planejamentos concluídos.
- Link individual disponível em todos os meses. Copiar link não sugere WhatsApp.

## Portal do cliente
- Abertura com ação pendente prioritária, vídeo curto de boas-vindas, instruções de uso resumidas.
- Seis fases da parceria disponíveis sob demanda, sem eliminar o conteúdo de orientação.
- Guia estratégico com bloqueadores de crescimento, revisados para evitar afirmações absolutas sobre algoritmos.
- Conteúdos com artes 1080x1350, vídeos com miniaturas reais e swipe acessível.
- Aprovação simples; histórico claro; sem exposição de tarefas e financeiro internos.

## Financeiro
- Receitas previstas vs. recebidas, despesas previstas vs. pagas, competência/vencimento/liquidação separados.
- Recorrências idempotentes; pagamentos parciais e liquidação de múltiplas competências.
- Cartão pessoal: custo empresarial + eventual dívida para proprietária + reembolso sem duplicar custo.
- Retirada pessoal não é custo operacional; transferências entre contas não são receita.
- Dados não conciliados devem ser claramente identificados.
- Rentabilidade por cliente somente com custos/tempos suficientes.
- Nada de migração destrutiva sem backup, inventário e aceite.

## Comercial e clientes
- CRM com próximo passo obrigatório, follow-ups e histórico.
- Lead ganho: iniciar onboarding após validação; contrato e recebíveis apenas após confirmação.
- Espaço individual usa os mesmos registros dos módulos globais, filtrados por cliente.

## SaaS comercial (Solo/Agência)
- Organizações com isolamento de dados, permissões por escopo, convite de equipe, limites por plano.
- Página de planos e assinatura para assinante: comparação, checkout, pagamento, faturas, upgrade, downgrade, cancelamento.
- Admin proprietário da plataforma separado do admin da agência: catálogo e preços, assinaturas, cobranças, suporte.
- Gateway em sandbox, webhooks autenticados, idempotência, histórico e nenhum segredo no frontend.
- Sem cobrança real nem alteração de acesso antes de homologação.

## Cronograma de releases
### Fase 1 | Navegação e linguagem
- Reorganizar menu usando rotas existentes (arquivo desta entrega).
- Validar em desktop e mobile e todos os papéis; sem migração.
### Fase 2 | Produção e portal
- Normalizar transições, corrigir RPCs, aprovações em lote, miniaturas de vídeo e fechamento mensal.
- Validar portal com meses simultaneamente disponíveis e encerrados.
### Fase 3 | Trabalho, clientes e estratégia
- Unificar tarefas, agenda, visão do cliente, estratégia em modos editar/consultar.
### Fase 4 | Financeiro seguro
- Auditoria e migrações aditivas; conciliação; reembolsos; retiradas; indicadores.
### Fase 5 | Resultados
- Pós-publicação, métricas, relatórios, aprendizados e vínculo a planejamento.
### Fase 6 | SaaS comercial
- Organizações, planos, permissões, checkout sandbox, webhooks e área do proprietário.
### Fase 7 | Qualidade
- Testes reais por papel, organização, dispositivo; acessibilidade; backups e rollback.

## Checklist de aceite da Fase 1
- [ ] Nenhuma rota do menu está quebrada.
- [ ] Perfis sem permissão não veem links indevidos.
- [ ] Menu mobile abre/fecha, rola e permite tocar cada item.
- [ ] Recolhimento no desktop conserva a configuração anterior.
- [ ] A alteração não modifica conteúdos, aprovações, clientes ou dados financeiros.
- [ ] O frontend compila na branch de teste.
- [ ] Após deploy, confirmar SHA/commit publicado antes de avaliar o resultado.
