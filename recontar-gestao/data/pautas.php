<?php
// Dados iniciais do Recontar Gestão (não acessível pela web).
if ( ! defined( 'ABSPATH' ) ) { exit; }
return json_decode( <<<'RCGJSON'
[
 {
  "titulo": "Gestão financeira",
  "categoria": "Gestão financeira",
  "notas": "• Sebrae: 29% das pequenas e médias empresas fecham antes de 5 anos; a má gestão financeira é um dos principais fatores.\n• Pilares: controle diário do fluxo de caixa e orçamento anual (metas de receita e limites de despesa, considerando sazonalidade e custos fixos/variáveis).\n• Papel consultivo do contador: sistema de controle financeiro, orçamento anual, KPIs, planejamento tributário e capacitação da equipe.\n\nIndicadores (15): faturamento, lucro bruto, ponto de equilíbrio (custos fixos ÷ margem de contribuição), margem de lucro, margem de contribuição, liquidez corrente (ativo circulante ÷ passivo circulante), EBITDA, lucratividade, rentabilidade, ROI, ticket médio, giro de estoque, custos fixos x variáveis, ROE, índice de cobertura de juros.\n\nIdeias de conteúdo:\n- Quadro “5 indicadores que você precisa saber” (1 por episódio).\n- “Por que você fatura bem e não tem lucro” (ponto de equilíbrio).\n- Aquecer o público para o BPO Financeiro.",
  "links": "https://www.contabeis.com.br/noticias/71830/ma-gestao-financeira-leva-90-das-pmes-a-crise\nhttps://www.sumup.com/pt-br/gerenciar/financas/indicadores-financeiros/\nhttps://www.youtube.com/watch?v=69l-iaw_Vz0"
 },
 {
  "titulo": "Abertura de empresa",
  "categoria": "Abertura de empresa",
  "notas": "Ser autônomo ou abrir empresa — comparação de impostos e responsabilidades.\n\nIdeias de conteúdo:\n- “Antes de abrir o seu CNPJ, responda essas 3 perguntas.”\n- Série por profissão: dentista, fisioterapeuta, psicóloga, advogada.\n- Carrossel “Autônomo x MEI x ME: quanto sobra no bolso”.",
  "links": "https://www.contabilizei.com.br/contabilizei-responde/ser-autonomo-ou-abrir-empresa\nhttps://atczanardicontabilidade.com.br/abrir-empresa-ou-ser-autonomo"
 },
 {
  "titulo": "Reforma tributária",
  "categoria": "Reforma tributária",
  "notas": "Página de estudo estava vazia no Notion — reuni aqui o que já aparece nos seus conteúdos:\n\n• CNPJ técnico: pessoas físicas que exercem atividade econômica com frequência terão inscrição no CNPJ para emitir nota e recolher IBS/CBS, a partir de 1º/03/2027, adiado pelo Ato Conjunto RFB/CGIBS nº 30 (não é abrir empresa).\n• CBS substitui PIS/COFINS; IBS substitui ISS/ICMS. Alíquota de referência da CBS calculada pelo TCU em 11,3% para 2027 (a fixar pelo Senado).\n• Simples Nacional híbrido: a consulta de optante agora mostra a situação no Regime Regular do IBS/CBS.\n\nPautas pendentes: Imposto do pecado (Imposto Seletivo); “Em 2027 você precisará alterar o valor dos seus serviços”; vida empreendedora pós-eleição.",
  "links": "https://www.gov.br/receitafederal/pt-br/assuntos/noticias/emissao-do-cnpj-e-de-documentos-fiscais-por-pessoas-fisicas-contribuintes-da-cbs-comecara-em-1o-de-janeiro-de-2027\nhttps://www.contabilizei.com.br/reforma-tributaria/artigo/cnpj-tecnico-para-pessoas-fisicas-quem-precisa-quando-comeca-e-como-se-preparar/\nhttps://jornalcontabil.com.br/noticia/imposto-do-pecado-fica-para-depois-das-eleicoes-e-adia-definicao-de-tributo/"
 },
 {
  "titulo": "Simples Nacional",
  "categoria": "Simples Nacional",
  "notas": "Página de estudo estava vazia no Notion. Sugestões de pauta para o seu nicho (prestadores de serviço):\n\n• Fator R: prestadores de serviço podem ser tributados pelo Anexo III em vez do V quando a folha (incluindo pró-labore) é igual ou maior que 28% da receita — ótimo tema para profissionais liberais.\n• Opção pelo Simples: em setembro, para valer em janeiro do ano seguinte.\n• DEFIS: declaração anual das empresas do Simples (prazo em 31 de março).\n• Simples Nacional híbrido (IBS/CBS fora do DAS) — já tem roteiro.\n\nConfira sempre a legislação e os prazos oficiais do ano antes de publicar.",
  "links": "https://www8.receita.fazenda.gov.br/SimplesNacional/"
 }
]
RCGJSON
, true );
