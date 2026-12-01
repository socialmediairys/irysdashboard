# IRYS | Resultados por publicação do Reportei

## Pedido registrado
Mostrar, para cliente/rede/período, posts que aparecem no Reportei com imagem de capa, data, formato, URL pública e métricas individuais (alcance, visualizações, curtidas, comentários, salvamentos, compartilhamentos e taxa de engajamento, quando presentes).

## Estado comprovado no código atual
- `src/lib/reportei.functions.ts` usa GET /v2/metrics para filtrar somente definições `component === "number_v1"` sem dimensões.
- `src/components/metricas/ReporteiMetrics.tsx` mostra apenas valores agregados.
- Precisamos inspecionar as definições de métricas tabulares existentes na conta e a resposta de POST /v2/metrics/get-data para verificar a existência de imagem/thumbnail e dados de cada post.
- Não exibir números simulados, nem inferir uma imagem com base no título.

## Implementação a seguir, após validar a resposta da API
1. Server function autenticada por organização e cliente para buscar dados de publicações, com cache e limite de requisições.
2. Normalizador tipado para cada rede, preservando campos ausentes como nulos.
3. Cards com thumbnail quando fornecida pela fonte ou por integração autorizada, e ícone neutro quando não houver.
4. Ordenação de posts por alcance, engajamento, salvamentos, data, sem somar dados incompatíveis.
5. Estados de loading, falha parcial, sem permissões e sem dados com ação de tentar novamente.
6. Quando Reportei não fornecer mídia por post, avaliar integração direta Meta Business como fonte suplementar, identificada separadamente.
7. Preservar a navegação e relatórios existentes; não misturar dados manuais e Reportei sem legenda de origem.

## Arquivos previstos (não incluídos como funcionais neste pacote)
- `src/lib/reportei.functions.ts`
- `src/components/metricas/ReporteiMetrics.tsx`
- `src/components/metricas/RelatorioGlobal.tsx`
- Componente próprio de cards, se a API permitir imagens.

Referência: https://developers.reportei.com/ (API v2 de métricas)
