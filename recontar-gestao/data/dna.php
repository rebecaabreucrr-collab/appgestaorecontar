<?php
// Dados iniciais do Recontar Gestão (não acessível pela web).
if ( ! defined( 'ABSPATH' ) ) { exit; }
return json_decode( <<<'RCGJSON'
[
 {
  "id": "quem_somos",
  "titulo": "Quem somos",
  "texto": "Empresa: Rebeca Abreu Contabilidade (marca RECONTAR)\nFundadora: Rebeca Abreu Correa — Contadora\nLocalização: atendimento em todos os estados; escritório home office em Brasília/DF (Taguatinga Sul)\nPúblico principal: MEIs, autônomos e micro e pequenas empresas do Simples Nacional\nNicho: prestadores de serviço, principalmente profissionais liberais (médicos, dentistas, fisioterapeutas, advogados etc.)"
 },
 {
  "id": "adjetivos_atuais",
  "titulo": "Adjetivos que descrevem a Rebeca hoje",
  "texto": "Organizada\nAtenciosa\nHonesta\nDidática\nResponsável"
 },
 {
  "id": "adjetivos_desejados",
  "titulo": "Adjetivos que quero alcançar",
  "texto": "Estratégica\nVisionária\nConsultiva\nResolutiva\nProativa"
 },
 {
  "id": "posicionamento",
  "titulo": "Posicionamento",
  "texto": "Comunicação simples, sem linguagem técnica\nAtendimento próximo e humanizado\nFoco em reduzir impostos dentro da lei\nAtuação consultiva (não só envio de guias)\nExplicação didática para o cliente entender o próprio negócio"
 },
 {
  "id": "servicos",
  "titulo": "Serviços prestados",
  "texto": "Abertura de empresas (MEI, ME e EPP)\nRegularização de empresas\nEncerramento de empresas\nAssessoria contábil mensal\nPlanejamento tributário\nDeclaração de IRPF\nDeclaração anual do MEI (DASN-SIMEI)\nCertificado digital"
 },
 {
  "id": "servicos_dev",
  "titulo": "Serviços em desenvolvimento",
  "texto": "BPO Financeiro / Assessoria financeira\nConsultoria estratégica (gestão e crescimento)\nRegistro de marca"
 },
 {
  "id": "modelo",
  "titulo": "Modelo de negócio",
  "texto": "Cobrança mensal para assessoria contábil\nServiços avulsos (encerramento, regularizações, IRPF, certificado digital etc.)\nFidelização com atendimento próximo"
 },
 {
  "id": "objetivos",
  "titulo": "Objetivos e visão de futuro",
  "texto": "Expandir a carteira de clientes\nSer referência em contabilidade para prestadores de serviço\nAtender também negócios digitais e nichar mais o escritório\nImplementar BPO Financeiro / assessoria financeira\nAtuar de forma mais consultiva e estratégica\nMelhorar habilidades de venda\nCrescer presença no Instagram e TikTok"
 },
 {
  "id": "publico",
  "titulo": "Perfil do cliente ideal",
  "texto": "Idade: 23 a 40 anos\nProfissão: prestadores de serviço\nSituação: querem abrir empresa ou organizar a atual\nDores: pagar muito imposto; não entender contabilidade; medo de errar com o governo\nDesejos: pagar menos imposto; crescer com segurança; ter alguém confiável ao lado"
 },
 {
  "id": "tom",
  "titulo": "Tom de voz",
  "texto": "Linguagem simples e fácil de entender\nDidática (explica como se fosse para leigo)\nSem excesso de termos técnicos\nFala como uma especialista que quer auxiliar, não vender a qualquer custo"
 },
 {
  "id": "detalhes",
  "titulo": "Detalhes estratégicos",
  "texto": "Está no início e quer crescer\nTem insegurança em vendas\nQuer melhorar a abordagem comercial\nQuer estruturar processos\nQuer sair do operacional e ir para o estratégico"
 },
 {
  "id": "diferenciais",
  "titulo": "Diferencial competitivo",
  "texto": "Não é só contabilidade operacional\nAjuda o cliente a tomar decisões\nExplica o “porquê” das coisas\nAtua como parceira do cliente\nNão deixa o cliente perdido"
 }
]
RCGJSON
, true );
