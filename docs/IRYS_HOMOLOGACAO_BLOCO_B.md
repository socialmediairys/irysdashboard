# Homologação Bloco B — 08/12/2026

Ambiente: organização temporária "ZZ TESTE BLOCO B" com duas contas de teste distintas (admin da org e cliente vinculada), cada uma com sua própria sessão e permissões reais. Nenhuma conta da equipe real foi usada; nenhum dado real foi lido ou alterado. Tudo foi removido ao final (0 registros restantes na org de teste, 0 arquivos).

| Teste | Resultado |
| --- | --- |
| Envio individual e em lote de ideias; repetir lote não duplica | OK |
| Cliente não envia ideias nem lê a tabela `conteudos` | OK |
| Cliente aprova ideias; ajuste exige comentário; reavaliação bloqueada | OK |
| Retirada de ideia e de produção; cliente não avalia versão retirada | OK |
| Produção exige ideia aprovada, arte e legenda | OK |
| Aprovação de arte/legenda e pedido de ajuste | OK |
| Status idênticos entre painel e portal | OK |
| Sino recebeu 11 avisos corretos; cliente recebeu 0; org real 0 | OK |
| Clique no aviso abre o conteúdo certo e baixa a contagem | OK (navegador) |
| Histórico de decisões | Corrigido: agora mostra título, cliente e retiradas/reaberturas |
| Fechamento: bloqueia pendências, cliente não fecha, fecha, reabre, histórico | OK |
| Cliente não entra em /admin | OK |
| Aprovação administrativa (individual e em lote) | FALHA: função `registrar_aprovacao_painel` não existe no banco (migrações 20261123090000/140000 não aplicadas) |

Observações: cada pedido de ajuste com comentário gera dois avisos (ajuste + comentário); a política de arquivos `midias-conteudo` para admin não é limitada por organização.

## Pendências críticas — 08/12/2026 (49/49 verificações)

Testado com três contas temporárias (admin org A, cliente org A, admin org B); tudo removido ao final.

- Arquivos `midias-conteudo`: equipe só acessa arquivos de clientes da própria org (download, link assinado, listagem, envio, sobrescrita, exclusão). Admin B recebeu 400 em arquivo da A e em arquivo real; cliente só vê arte enviada a ela; acesso público e sem login recusados; 36/36 arquivos reais continuam ligados a uma org com admin. Nenhum bucket público.
- `registrar_aprovacao_painel` instalada (migração existente, idêntica): só admin da org; recusa cliente, outra org, versão retirada, versão antiga, ajuste pendente e repetição; lote funciona item a item.
- Aviso único: decisão + comentário da mesma ação geram um aviso com o comentário; comentário e evento seguem gravados; comentário avulso continua gerando aviso próprio.
