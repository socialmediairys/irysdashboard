# Irys — homologação do sino e central unificada

## Escopo entregue
- Sino controlado, sem navegação ao abrir, com menu portado acima da barra superior, contenção no viewport e rolagem interna.
- Cabeçalho “Notificações e pendências”, até sete alertas recentes, categoria, leitura individual/em massa e “Ver todas”.
- “Ver todas” fecha o painel e abre `/admin/notificacoes`, sem filtro anterior.
- Cadastros abrem `/admin/notificacoes?tipo=cadastros`; `/admin/cadastros` reutiliza a mesma central e seleciona cadastros para admins.
- Badge numérico continua **somente de notificações não lidas**. Cadastros têm contador separado na seção e ponto no sino quando não há não lidas; nunca são somados duas vezes. Leitura de uma notificação não resolve uma solicitação pendente.
- Consulta existente `listarPendentes` continua exigindo admin no servidor. Cache por usuário, 30 segundos de frescor, atualização a cada 45 segundos e ao retomar a janela; nenhuma consulta a clientes no sino. Clientes elegíveis carregam apenas no painel de revisão da central.
- Aprovar/rejeitar cadastro e Realtime existentes foram preservados. Destinos são derivados de tipos e UUIDs, nunca de URLs injetadas; conteúdo abre `/admin/conteudo?c=<UUID>`, já consumido pelo detalhe existente.

## Validação executada no preview local
- 11 testes Vitest de classificação, filtro, destinos internos e seleção de abas; 8 testes Bun de preservação dos cadastros existentes.
- Navegador autenticado como administradora, sem escrita: Início → sino → painel aparece sem mudar URL → Ver todas → central → Cadastros pendentes → voltar. Verificada também `/admin/cadastros`.
- Desktop 1280×1800 e celular 390×844: painel dentro do viewport, sem rolagem horizontal; nenhuma exceção de execução observada.
- Estado real da conta durante o teste: zero notificações e zero cadastros pendentes; ausência da seção de cadastros no sino é correta nesse estado.
- Validação automática do projeto: `build OK`. Nenhum build manual ou publicação executados.

## Roteiro exato de homologação adicional
1. No preview do Lovable, entrar como admin e abrir **Início**.
2. Clicar o sino: conferir painel “Notificações e pendências” visível acima da página, sem navegar; fechar por Escape, fora do painel e pelo sino, depois reabrir.
3. Clicar **Ver todas**: painel fecha, central aparece, aba **Todas** ativa.
4. Clicar **Cadastros pendentes**: aba e URL correspondem; em estado vazio, “Nenhum cadastro aguardando aprovação”, sem erro.
5. Voltar pelo navegador: conferir retorno à aba anterior. Abrir `/admin/cadastros`: mesma central, aba de cadastros.
6. Quando houver solicitação legítima pendente, conferir a seção do sino, seu contador separado e **Revisar cadastros pendentes**. Não aprovar/rejeitar como parte deste teste sem autorização específica.
7. Em sessão não admin já existente, conferir ausência de seção, contador e consulta de cadastros; `?tipo=cadastros` não apresenta controles administrativos. Permissões do servidor permanecem inalteradas.
8. Após autorização específica, usar conteúdo de teste controlado no Portal: registrar aprovação real da cliente, verificar alerta e contador no painel; clicar alerta, conferir abertura daquele conteúdo e marcação de leitura. Repetir para ajuste e comentário. Não usar os 12 conteúdos reais da Beatriz.
9. Havendo cadastro e notificação do mesmo cadastro, conferir que o badge não soma a solicitação: contador de pendentes permanece separado. “Marcar todas como lidas” não aprova cadastros.
10. Repetir em desktop/mobile com sete itens, textos longos e janela baixa; conferir rolagem, fechamento, categorias e navegação. Retomar foco da janela e aguardar até 45 segundos para conferir atualização de pendentes.

## Limites e pendências
- Aprovação real controlada, leitura de alerta real e CTA com cadastros reais pendentes não foram exercitados: esses eventos não existiam e esta rodada proíbe alteração de dados.
- Não foram criadas contas ou solicitações para testar outro perfil; validação adicional de não admin fica no roteiro acima.
- Não houve migração, alteração de banco/dados, notificação externa, WhatsApp, cron, deploy, republicação ou mudança de visibilidade.
- A versão publicada **não foi atualizada** por esta tarefa. Conferir esta entrega no preview; publicação exige autorização independente.