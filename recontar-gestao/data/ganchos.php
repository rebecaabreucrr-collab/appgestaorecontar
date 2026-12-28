<?php
// Dados iniciais do Recontar Gestão (não acessível pela web).
if ( ! defined( 'ABSPATH' ) ) { exit; }
return json_decode( <<<'RCGJSON'
[
 {
  "texto": "Ninguém fala disso, mas todo empreendedor vive [situação].",
  "tipo": "Curiosidade",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Vamos descobrir juntos se [pergunta do público]?",
  "tipo": "Pergunta",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "É assim que você sabe que [sinal/problema].",
  "tipo": "Curiosidade",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Milhares de pessoas estão sendo enganadas nesse momento e você pode ser uma delas!",
  "tipo": "Alerta",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Se você é empreendedor, fica nesse vídeo. Se não é, pula.",
  "tipo": "Alerta",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Coisas que eu não fiz antes no meu escritório, mas decidi fazer esse mês.",
  "tipo": "História",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Se eu tivesse que começar do zero hoje, eu começaria por [ação].",
  "tipo": "História",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "O erro que quase todo [profissão] comete ao [ação].",
  "tipo": "Erro",
  "origem": "Notion",
  "favorito": true,
  "usos": 0
 },
 {
  "texto": "Vamos criar [entregável] do zero, juntos.",
  "tipo": "Lista",
  "origem": "Referência @leticiavaz",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Por que, do nada, todo mundo começou a falar de [tema]? E o que isso muda na sua empresa.",
  "tipo": "Curiosidade",
  "origem": "Referência @leticiavaz",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Passo a passo para você [resultado desejado] sem [dor].",
  "tipo": "Lista",
  "origem": "Referência @leticiavaz",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Como eu decido se [decisão] vale a pena ou não.",
  "tipo": "Opinião",
  "origem": "Referência @leticiavaz",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "A Receita está de olho em quem [comportamento arriscado].",
  "tipo": "Alerta",
  "origem": "Referência @leandro.quagliato",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Você tem empresa? Então você vai [obrigação] sim — e eu vou te explicar por quê.",
  "tipo": "Opinião",
  "origem": "Referência @bibianabenitescastro",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "[Despesa] é dedutível no Imposto de Renda e muita gente não sabe disso.",
  "tipo": "Curiosidade",
  "origem": "Referência @brunameyercon",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Você sabe me dizer como o MEI paga imposto?",
  "tipo": "Pergunta",
  "origem": "Referência @thaleswdias.explica",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Por que quase nunca vale a pena [comprar/fazer X] no CNPJ.",
  "tipo": "Opinião",
  "origem": "Referência @contabilidadeporisabela",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Se eu fosse a contadora de [marca/pessoa famosa], eu faria exatamente isso.",
  "tipo": "Curiosidade",
  "origem": "Referência @leticiavaz",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "O dia em que [acontecimento real] — e o que eu aprendi com isso.",
  "tipo": "História",
  "origem": "Referência @sou.lele",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Fofoca contábil de hoje: [história curta]. Vem que eu te conto.",
  "tipo": "História",
  "origem": "Referência @contadoraarolp",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "[Empresa conhecida] fez [movimento] — e a estratégia por trás é genial.",
  "tipo": "Resultado",
  "origem": "Referência @uana_amorim",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "O que [famoso 1] e [famoso 2] têm em comum que pode salvar a sua empresa.",
  "tipo": "Comparação",
  "origem": "Referência @isabelamatte",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "3 coisas que você precisa fazer em [mês] se tem CNPJ.",
  "tipo": "Lista",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Se você é MEI, presta atenção nesse prazo: [data].",
  "tipo": "Alerta",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Atenção, [profissão]: isso muda na sua empresa em 2027.",
  "tipo": "Alerta",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "3 erros que fazem você pagar mais imposto sem perceber.",
  "tipo": "Erro",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Pare de misturar o dinheiro da PF com o da PJ (antes que vire problema).",
  "tipo": "Erro",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "5 números que toda empresária deveria olhar todo mês.",
  "tipo": "Lista",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Autônomo ou CNPJ: quem paga menos imposto em [ano]?",
  "tipo": "Comparação",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "MEI ou ME: quando vale a pena mudar?",
  "tipo": "Comparação",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Quanto você paga de imposto hoje? Aposto que é mais do que deveria.",
  "tipo": "Pergunta",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Como uma [profissão] pagou menos imposto dentro da lei — sem truque.",
  "tipo": "Resultado",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Eu vou te explicar em 1 minuto por que você não consegue ter lucro, mesmo faturando bem.",
  "tipo": "Resultado",
  "origem": "Notion (post que você já fez)",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Opinião impopular: nem todo mundo deveria abrir um MEI.",
  "tipo": "Opinião",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Contabilidade não é só mandar guia — e eu vou te provar em 30 segundos.",
  "tipo": "Opinião",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Você recebeu [mensagem/notificação] da Receita? Não entre em pânico, faz isso:",
  "tipo": "Alerta",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Isso é dedutível? Episódio de hoje: [despesa].",
  "tipo": "Pergunta",
  "origem": "Sugestão (quadro fixo)",
  "favorito": false,
  "usos": 0
 },
 {
  "texto": "Antes de abrir o seu CNPJ, responda essas 3 perguntas.",
  "tipo": "Lista",
  "origem": "Sugestão",
  "favorito": false,
  "usos": 0
 }
]
RCGJSON
, true );
