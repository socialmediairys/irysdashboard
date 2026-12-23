# Download original de postagens — desenvolvimento

## Escopo e acesso

- Painel: `ContentDetail` oferece **Baixar original** para cada mídia e **Baixar carrossel (.zip)** quando há várias mídias.
- Portal: o controle acompanha a mídia selecionada no carrossel. O ZIP inclui apenas a lista do snapshot já exibido pelo Portal, nunca a lista editável do painel.
- O Portal oferece downloads somente quando `status_arte = aprovado` e a versão não foi retirada/reaberta. Isso também vale para versões históricas já visíveis. Aprovação da legenda continua independente.
- Cada leitura usa `supabase.storage.from("midias-conteudo").download(storage_path)` com a sessão do navegador. Nenhum cliente privilegiado, URL pública ou alteração de permissão foi adicionado. As políticas existentes continuam autorizando cada leitura.
- Não há consulta adicional de mídias em rascunho, nem busca por nome original em tabelas internas.
- Imagem e vídeo são baixados como Blob original; o ZIP usa `STORE`, sem reencodificação, canvas, captura ou transformação.
- Nome original é usado quando presente no registro/snapshot. Snapshots antigos sem esse campo usam o nome do objeto armazenado (por exemplo, UUID.png). Não foram modificados snapshots nem dados para recuperar nomes ausentes.
- Entradas ZIP têm prefixo ordinal para preservar a ordem e impedir sobrescrita de nomes repetidos. Caracteres de caminho ou incompatíveis com sistemas de arquivos são substituídos apenas no nome, nunca nos bytes.

## Como testar no preview

1. Abra um conteúdo no painel administrativo, na seção **Mídia**.
2. Clique em **Baixar original** de uma imagem e de um vídeo. Compare tamanho e hash do arquivo baixado com o original enviado.
3. Em conteúdo com várias mídias, clique em **Baixar carrossel (.zip)**. Extraia o ZIP e compare os bytes de cada arquivo, a ordem e os nomes.
4. Entre no Portal com uma conta de cliente que tenha acesso ao conteúdo. Abra uma versão com arte aprovada, use **Baixar original**, troque de slide e baixe outra mídia; teste também o ZIP.
5. Verifique que versão com arte aguardando aprovação, ajustes ou retirada não oferece os novos controles de download. A prévia e as avaliações existentes permanecem iguais.
6. No celular, o primeiro toque prepara o arquivo. Toque em **Salvar original** ou **Salvar carrossel (.zip)**; quando suportado, a opção de compartilhamento permite **Salvar em Arquivos**. A segunda ação mantém a ativação exigida por navegadores móveis.
7. Simule falha de rede ou acesso negado: o app mostra mensagem legível e não entrega ZIP parcial. Teste sem alterar dados reais nem suas permissões.

## Verificações executadas

- Vitest: integridade dos bytes de imagem/vídeo; uso exato do storage_path; nomes e fallback; ZIP ordenado com nomes repetidos e bytes individuais idênticos; cancelamento de ZIP parcial; rejeição de buckets/caminhos inválidos; mensagens de falha de rede; limite de memória e carrossel vazio; elegibilidade do Portal para arte aprovada, aguardando, ajustes e retirada.
- Regressão: suítes TypeScript existentes executadas pelo Vitest; a suíte JavaScript de cadastros usa `bun:test` e foi executada separadamente pelo Bun. A chamada inicial sem separar executores falhou por incompatibilidade de `bun:test` com Vitest, não por erro do aplicativo.
- Navegador Chromium: telas reais de desenvolvimento em 1280×1800 e 390×844, com sessão autenticada e respostas simuladas de conteúdo/Storage. Downloads foram capturados pelo navegador e seus bytes comparados: imagem e vídeo no painel, ZIP com três mídias, imagem/slides/vídeo no Portal, bloqueio visual de arte não aprovada, mensagem de acesso negado e preparação/salvamento no celular.
- Nenhuma gravação de conteúdo ou Storage foi permitida pelo teste de navegador; arquivos simulados ficaram apenas em `/tmp`. Nenhum erro JavaScript ocorreu nesse teste.
- Verificação automática após alterações: `build OK`.

## Limitações explicitamente não homologadas

- Os testes de navegador usam respostas simuladas, não contas reais distintas de cliente/agência. Não comprovam o comportamento das políticas existentes em produção. Não foram alteradas nem rehomologadas RLS, autenticação ou isolamento do bucket.
- Safari/iOS físico, compartilhamento nativo e restrições de download dentro do iframe de preview não foram testados. O fluxo de segundo toque para salvar foi exercitado no Chromium com condição de dispositivo móvel simulada.
- ZIP usa memória do navegador: limite de 300 MB somando os originais; acima disso o usuário deve baixar individualmente. Dispositivos com pouca memória podem falhar antes desse limite. Downloads individuais de vídeos grandes também dependem da memória disponível.
- Sem publicação, deploy, migrações, mudanças de domínio/configuração, alterações de dados reais ou envio externo.

## Arquivos da alteração

- `src/components/content/ContentDetail.tsx`
- `src/components/content/OriginalMediaDownload.tsx`
- `src/components/portal/PortalConteudosEditoriais.tsx`
- `src/lib/original-media.ts`
- `src/lib/original-media.test.ts`
- `package.json` e `bun.lock` (JSZip)
- `roadmap.md`
- Este documento.