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
