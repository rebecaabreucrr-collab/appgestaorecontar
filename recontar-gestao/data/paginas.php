<?php
// Dados iniciais copiados do Notion (Rebeca Contabilidade HQ).
if ( ! defined( 'ABSPATH' ) ) {
	exit;
}
return json_decode( '[
 {
  "setor": "fiscal",
  "chave": "fiscal",
  "pai": "",
  "titulo": "Fiscal e Tributário",
  "conteudo": "Garante a correta apuração dos tributos e o cumprimento das obrigações fiscais, otimizando a carga tributária dos clientes de forma segura, eficiente e dentro da legalidade.\\n\\n## Obrigações comuns no Fiscal para acompanhar\\n\\n> Sempre fazer atualizações para ficar bem detalhada e personalizada para rotina.\\n\\n### Diárias/Semanais\\n- Verificação da movimentação fiscal (se o cliente teve emissão ou recebeu NF ou não)\\n- Organização dos documentos fiscais e pastas no google drive\\n- Solicitação de documentos faltantes ou pendências com o cliente\\n- Acompanhamento de pendências no portal do Simples Nacional (débitos em aberto, parcelamentos etc.)\\n\\n### Anuais\\n- Envio da DEFIS – Declaração de Informações Socioeconômicas e Fiscais (até 31/03)\\n- Geração de informe de rendimentos (caso haja retenções de IR ou INSS durante o ano)\\n\\n### Mensais\\n- Conferência das notas fiscais emitidas (serviços e produtos)\\n- Baixa e organização dos arquivos XML de entrada e saída\\n- Verificação de retenções (ISS, INSS, IR) nas notas\\n- Preenchimento, emissão e envio da guia DAS para pagamento\\n- Envio e emissão das notas fiscais para o cliente (se necessário)",
  "ordem": 0
 },
 {
  "setor": "fiscal",
  "chave": "fiscal-sites",
  "pai": "fiscal",
  "titulo": "Sites relevantes",
  "conteudo": "- Nome do site para verificar as EFD - ICMS/IPI: https://agnet.fazenda.df.gov.br/ - Consultar consolidação EFD",
  "ordem": 1
 },
 {
  "setor": "contabil",
  "chave": "contabil",
  "pai": "",
  "titulo": "Contábil",
  "conteudo": "",
  "ordem": 2
 },
 {
  "setor": "societario",
  "chave": "societario",
  "pai": "",
  "titulo": "Societário",
  "conteudo": "- Verificar tabela de preços para abertura e alteração de empresa: https://jucis.df.gov.br/tabela-de-precos/\\n- Pegar a inscrição estadual da empresa: http://www.sintegra.gov.br",
  "ordem": 3
 },
 {
  "setor": "societario",
  "chave": "abertura",
  "pai": "societario",
  "titulo": "Abertura de empresa",
  "conteudo": "",
  "ordem": 4
 },
 {
  "setor": "societario",
  "chave": "abertura-checklist",
  "pai": "abertura",
  "titulo": "Checklist",
  "conteudo": "> Criar a ficha do cliente e colocar o checklist abaixo da tabela dentro da pasta.\\n> Terminando a abertura, **não esquece de excluir o checklist e alterar o serviço para assessoria mensal.**\\n\\nFicha do cliente (Visualização de Clientes): Nome da empresa, CNPJ / CPF, Serviço, Fixo ou esporádico, Data que virou meu cliente, Valor do honorário do mês, Regime tributário, WhatsApp, E-mail, Observação.\\n\\n- [ ] Proposta [incluir na proposta de honorário se tem a inscrição no conselho devido a atividade]\\n- [ ] Contrato de Abertura\\n- [ ] Pagamento dos honorários\\n- [ ] Forms\\n- [ ] Passo a passo das etapas de abertura, para a cada vez que for avançando ir informando para o cliente. (ARQUIVO DO CANVA COM AS ETAPAS)\\n- [ ] Taxa da junta comercial\\n- [ ] Assinatura do processo de abertura\\n- [ ] (ARQUIVO DO CANVA) Orientações da empresa recém aberta\\n- [ ] Documentação [CNPJ e Contrato social da empresa aberta.]\\n- [ ] Certificado digital\\n- [ ] Enviar o contrato social de assessoria mensal\\n- [ ] Marcação da reunião de onboarding: [Agenda Rebeca Abreu Contabilidade](https://calendly.com/rebecaacontadora/agenda-rebeca-abreu-contabilidade)\\n- [ ] Materiais auxiliares após a reunião de onboarding\\n- [ ] Compartilhamento da pasta do google drive\\n- [ ] **Implementar um brinde ao abrir um CNPJ. [AINDA NÃO TEMOS]**",
  "ordem": 5
 },
 {
  "setor": "societario",
  "chave": "abertura-df",
  "pai": "abertura",
  "titulo": "BRASÍLIA/DF",
  "conteudo": "### Passo a passo de como abrir uma empresa ME e EPP\\n\\n> [Consulta Prévia de Viabilidade](https://www.gov.br/empresas-e-negocios/pt-br/redesim/abrir-cnpj/viabilidade)\\n\\n1. Seleciona o evento de inscrição que será na maioria das vezes o \\"**101- inscrição de primeiro estabelecimento (Matriz)**\\"\\n2. \\"**Esta consulta de viabilidade é SOMENTE para fins de regularização de dados cadastrais perante a Receita Federal do Brasil?**\\" NÃO\\n3. Selecione o enquadramento que é: ME ou EPP.\\n4. O órgão é o da Junta Comercial e provavelmente será \\"**sociedade empresaria limitada.**\\"\\n5. Selecione o município e a região administrativa\\n6. Selecione também se a empresa terá estabelecimento\\n7. Digitar o CPF dos sócios\\n8. Três opções de nome para razão social\\n9. Nome fantasia\\n10. Endereço do estabelecimento: Pesquisar endereço e clicar na parte que tem \\"**clique aqui caso não encontre seu endereço.**\\" Digitar: IPTU, CEP, Região administrativa, tipo logradouro, logradouro, número, bairro, município, complemento, área total da edificação, e área utilizada\\n11. Horário de funcionamento da empresa\\n12. **Unidade Produtiva:** É o local operacional que produz bens ou vende serviços diretamente para terceiros (clientes). **Unidade Auxiliar:** Serve exclusivamente de apoio interno (ex: sede administrativa, almoxarifado, depósito, centro de treinamento) e não atende clientes nem vende produtos. **Unidade Produtiva e Auxiliar:** Abrange endereços mistos, onde a operação principal ocorre junto a atividades de apoio administrativo\\n13. Escolha do CNAE\\n14. Responder essas perguntas. A maioria dos casos a resposta é não\\n    - Além do estabelecimento, as atividades da empresa também serão exercidas em local público?\\n    - Além do estabelecimento, as atividades da empresa também serão exercidas na casa e/ou estabelecimento do contratante ou cliente?\\n    - No estabelecimento haverá a execução de música ao vivo, mecanizada e/ou eletrônica?\\n    - Caso possua uma viabilidade deferida do Sistema RLE antigo ou Processo SEI para Termo de Permissão de Uso de Área Pública, favor informar o número da consulta ou processo para agilizar a resposta de sua solicitação.\\n    - Caso já possua algum licenciamento ou Termo de Permissão de Uso de Área Pública ou Formulário de Anuência dos Vizinhos, favor anexar o documento no formato PDF a fim de agilizar o andamento de sua solicitação.\\n\\n> **NÃO PRECISA MAIS DE DBE!**\\n> https://www.contabeis.com.br/forum/legalizacao-de-empresas/390909/dbe-abertura-de-empresa-distrito-federal/\\n\\n### Módulo Integrador\\n\\n1. Natureza Jurídica: 2062 - Sociedade Empresaria Limitada\\n2. Ato: 090 - Contrato\\n3. **Pula a parte dos eventos**\\n4. Buscar o protocolo do Rede Sim\\n5. Integrar o protocolo e a viabilidade\\n6. Valor capital social (R$) **O que foi definido no formulário**\\n7. Valor nominal de quotas (R$) **1.00**\\n8. Capital Integralizado (R$) **O mesmo valor do capital social**\\n9. Data do documento (DD/MM/YYYY) **O dia que está preenchendo**\\n10. Data de início das atividades (DD/MM/YYYY)\\n11. Colocar o número comercial e e-mail comercial da empresa\\n12. Acrescentar informações do Sócio, como: Data de nascimento, nacionalidade, número de identidade, sexo, estado civil, órgão emissor, profissão, e-mail do sócio, telefone.\\n13. Dados do sócio e o valor da participação, se for único sócio é o valor todo do capital social, caso seja mais de um precisa verificar o valor que cada um entrou.\\n14. Se o sócio for o responsável ele detém todos os poderes da empresa.\\n15. Endereço do sócio\\n16. Informar sempre os dados do contador responsável\\n17. Conferir o contrato\\n18. Emitir a taxa da junta\\n19. Após a confirmação do pagamento no registro digital\\n20. Vai aparecer o número da DAR (Documento arrecadação) no registro digital\\n21. Salva o contrato social\\n\\n**Será direcionado para a Receita Federal pra escolher o regime tributário, caso não seja pode ir através desse link:** [REDESIM - Consulta Pedido](https://redesimservicos.rfb.gov.br/consultapedido/)\\n\\n1. Colocar o protocolo da Rede Sim\\n2. Escolher o regime tributário, Simples Nacional.\\n3. Ler tudo e marcar como Ciente.\\n4. Colocar os dados da contadora e assinar a parte da contadora e depois sair do gov.br da contadora\\n5. Entrar no gov.br da representante da empresa\\n6. Solicitar o código de acesso e o outro código que irá aparecer no aplicativo\\n7. Assinar pela represente da empresa.\\n8. Após isso você terá o número do CNPJ",
  "ordem": 6
 },
 {
  "setor": "societario",
  "chave": "orgaos",
  "pai": "societario",
  "titulo": "Órgãos regulamentadores",
  "conteudo": "",
  "ordem": 7
 },
 {
  "setor": "societario",
  "chave": "orgaos-crp",
  "pai": "orgaos",
  "titulo": "CRP - DF",
  "conteudo": "Conselho Regional de Psicologia\\n\\n> **ISENÇÃO PARA PESSOA JURÍDICA CONSTITUÍDA POR UM ÚNICO SÓCIO**\\n\\n**Por esse link tem todo o passo a passo, documentos e valores que serão necessários:** [Registro no CRP - PJ](https://www.crp-01.org.br/page_4005/REGISTRO%2520NO%2520CRP%252001%252FDF%2520-%2520PESSOA%2520JUR%C3%8DDICA)",
  "ordem": 8
 },
 {
  "setor": "societario",
  "chave": "orgaos-crn",
  "pai": "orgaos",
  "titulo": "CRN - DF",
  "conteudo": "Conselho Regional de Nutrição\\n\\n**Por esse link tem todo o passo a passo e os documentos necessários:** [Registro e cadastro no CRN - PJ](https://novoportal.crn1.org.br/empresas/)",
  "ordem": 9
 },
 {
  "setor": "societario",
  "chave": "orgaos-crea",
  "pai": "orgaos",
  "titulo": "CREA - DF",
  "conteudo": "Conselho Regional de engenharia e agronomia.\\n\\n> **ISENÇÃO DA ANUIDADE DE PF QUANDO PAGA A DE PJ**\\n\\n- Informando sobre a isenção da PJ: https://www.confea.org.br/perguntas-x-respostas-isencao-atual\\n- Algumas informações sobre o Registro: https://sitenovo.creadf.org.br/regjuri\\n- Sobre as taxas dos serviços: https://creadf.org.br/valores-multas-2026\\n- Valores de taxas para registro de ART: https://creadf.org.br/art-2026\\n\\n---\\n\\n## Resumo do registro de pessoa jurídica no CREA-DF\\n\\n> Os valores que constam no documento são de 2026.\\n\\n### 1. ART de cargo ou função\\n\\n> **Precisa pagar antes do protocolo completo do registro da empresa, pois o CREA-DF exige o número da ART já registrada.**\\n\\nA **Anotação de Responsabilidade Técnica (ART)** identifica formalmente o profissional responsável pela atividade técnica, obra, serviço, cargo ou função exercida.\\n\\n**Valor em 2026:** R$ 108,39.\\n\\nMesmo que o engenheiro seja sócio, a ART continua necessária**: o contrato social comprova a participação societária**, enquanto a ART comprova que ele assumiu a função de responsável técnico.\\n\\nA ART não é uma cobrança anual. Se o profissional sair, mudar de função ou houver alteração relevante no vínculo, poderá ser necessário dar baixa, substituir ou complementar a ART.\\n\\n### 2. Taxa de registro da empresa\\n\\n**Valor em 2026:** R$ 324,63.\\n\\nÉ a taxa administrativa para análise e abertura do cadastro da pessoa jurídica no CREA. A análise pode envolver:\\n\\n- contrato social;\\n- objeto social e CNAEs;\\n- vínculo do responsável técnico, ART.\\n\\nEm regra, é cobrada uma única vez no registro inicial da matriz e não se confunde com a anuidade.\\n\\n### 3. Anuidade da pessoa jurídica\\n\\nA anuidade mantém a empresa registrada e regular no Sistema Confea/Crea. O valor integral depende do capital social:\\n\\n| Capital social | Anuidade integral de 2026 |\\n| Até R$ 50.000,00 | R$ 666,35 |\\n| De R$ 50.000,01 a R$ 200.000,00 | R$ 1.332,69 |\\n| De R$ 200.000,01 a R$ 500.000,00 | R$ 1.999,05 |\\n| De R$ 500.000,01 a R$ 1.000.000,00 | R$ 2.665,37 |\\n| De R$ 1.000.000,01 a R$ 2.000.000,00 | R$ 3.331,74 |\\n| De R$ 2.000.000,01 a R$ 10.000.000,00 | R$ 3.998,07 |\\n| Acima de R$ 10.000.000,00 | R$ 5.330,73 |\\n\\nQuando a empresa é aberta no decorrer do ano, o valor da anuidade é calculado proporcionalmente ao mês do **deferimento** até dezembro, considerando a fração de mês como mês inteiro.\\n\\nExemplos para capital social de até R$ 50.000,00:\\n\\n| Mês do deferimento | Cálculo | Valor estimado |\\n| Junho | 7/12 de R$ 666,35 | Aproximadamente R$ 388,70 |\\n| Julho | 6/12 de R$ 666,35 | Aproximadamente R$ 333,18 |\\n| Agosto | 5/12 de R$ 666,35 | Aproximadamente R$ 277,65 |\\n\\n> Para o cálculo, vale o mês em que o registro foi iniciado no CREA.\\n\\n**Além disso tudo é também cobrado a emissão de certidão dos documentos que fica no valor de R$66,66**\\n\\n> **Conclusão:** Iniciado a solicitação da ART, após isso é realizado o registro em um único boleto já vem o valor do registro, anuidade e a emissão da certidão. Então, se estiver realizado a abertura da empresa no final do mês é interessante aguardar o próximo mês para iniciar o registro no CREA-DF\\n\\n> **Observação:** valores referentes ao exercício de 2026. Eles podem sofrer atualização normativa e variar conforme o capital social, a data do deferimento e a situação cadastral do profissional e da empresa.",
  "ordem": 10
 },
 {
  "setor": "societario",
  "chave": "cfdf",
  "pai": "societario",
  "titulo": "Cadastro Fiscal do autônomo - CF/DF",
  "conteudo": "> Guia para iniciar a solicitação de inscrição de pessoa física que exerce atividade profissional autônoma no **Cadastro Fiscal do Distrito Federal - CF/DF**.\\n\\n> **Atualização:** informações baseadas nas orientações da Receita do DF consultadas em 15/07/2026. Como os portais podem alterar menus e documentos exigidos, em caso de divergência prevalece a informação exibida no serviço oficial.\\n\\n> Ao fazer o cadastro é necessário pagar o ISS que está no valor de R$3.308,00 fazendo a solicitação em janeiro e pode ser parcelado em 4x. Nesse link você consegue mais informações: https://www.legisweb.com.br/noticia/?id=29990\\n\\n> **ATENÇÃO:** O valor da taxa pode variar dependendo do mês da solicitação, pois a taxa é proporcional, o valor diminuindo possivelmente só poderá fazer o parcelamento em 3x.\\n\\n## Documentos para preparar antes de acessar o portal\\n\\n- [ ] Documento oficial de identificação e CPF do profissional;\\n- [ ] comprovante de residência atual e legível;\\n- [ ] comprovante de registro no conselho ou órgão de classe, quando a atividade for regulamentada;\\n\\n## Passo a passo para iniciar a solicitação\\n\\n### 1. Obter e preencher a FAC do autônomo\\n\\nA **FAC - Ficha de Atualização Cadastral** é utilizada para informar os dados do contribuinte e da atividade.\\n\\nPara profissional autônomo, as orientações da Receita do DF admitem o preenchimento manual da FAC.\\n\\n- Entrar por esse link: http://publica.agnet.fazenda.df.gov.br/FAC/SolicitarInscricao/#/SolicitarInscricao\\n- preencher os dados pessoais, endereço [OBS: O endereço deve ser o mesmo do local de atendimento.], atividade exercida e demais campos aplicáveis;\\n- revisar todas as informações;\\n- datar e assinar o documento.\\n\\n**Sugestão de nome do arquivo:** FAC_NOME_DO_AUTONOMO.pdf\\n\\n### 2. Acessar o Atendimento Virtual da Receita do DF\\n\\n- Acessar [Atendimento Virtual da Receita do DF](https://atendimentovirtual.fazenda.df.gov.br/);\\n- entrar com a forma de autenticação disponibilizada, como conta Gov.br ou certificado digital;\\n- acessar o menu **Pessoa Física**;\\n- selecionar a área **Todos os Serviços**.\\n\\n### 3. Escolher o assunto e o tipo de atendimento\\n\\n- **Assunto:** Cadastro Fiscal do DF;\\n- **Tipo de atendimento:** opção que contenha **Pessoa Física - ISS Autônomo - Solicitar Inscrição**.\\n\\nSe o portal apresentar uma opção conjunta, como **Solicitar Inscrição ou Alteração**, ela poderá ser utilizada para a inscrição inicial.\\n\\n> Na parte de colocar o e-mail, sempre colocar o e-mail do escritório.\\n\\nPara **solicitar sua inscrição** o contribuinte deverá anexar:\\n\\n- cópia do documento de identidade ou de documento equivalente;\\n- comprovante de residência em nome do titular ou declaração de residência de acordo com a Lei nº 4.225, de 24 de outubro de 2008, que estabelece normas para a comprovação de residência no âmbito do Distrito Federal. **A declaração de residência deverá ser feita no campo \\"Descrição da Solicitação\\" deste Atendimento Virtual**;\\n- comprovante de registro em órgão de classe, comprovante de conclusão de ensino médio ou superior reconhecido pelo Ministério da Educação - MEC, conforme o caso;\\n- comprovante de inscrição no Cadastro de Pessoas Físicas - CPF (informar o nº no campo \\"Descrição da Solicitação\\" deste Atendimento Virtual).\\n\\nPara **alteração na sua inscrição** o contribuinte deverá anexar:\\n\\n- cópia do documento que comprove a alteração solicitada.\\n\\n### Texto sugerido para a descrição\\n\\n> Solicito a inscrição no Cadastro Fiscal do Distrito Federal - CF/DF, na condição de profissional autônomo, pessoa física, para o exercício da atividade. Seguem anexos a FAC e os documentos comprobatórios.\\n\\n### 6. Enviar e guardar o protocolo\\n\\n- Concluir o envio;\\n- salvar o número do protocolo e o comprovante de atendimento;\\n- acompanhar pelo atendimento virtual - consultar;\\n- verificar regularmente o e-mail informado, pois a Receita pode solicitar complementação de documentos.\\n\\n### 8. Após o deferimento, emitir o comprovante\\n\\n- Acessar [AgenciaNET](http://publica.agnet.fazenda.df.gov.br/CFDF/IDIF/#/IDIF)\\n- procurar a opção para imprimir o comprovante de inscrição e situação no CF/DF;\\n- emitir e salvar o **Documento de Identificação Fiscal - DIF** ou o comprovante cadastral disponível;\\n- conferir nome, CPF, endereço, atividade, número do CF/DF e situação cadastral.\\n\\n### 9. Taxa\\n\\nAtravés desse link, você consegue fazer a emissão do DAR - Documento de Arrecadação do ISS autônomo: https://ww1.receita.fazenda.df.gov.br/emissao-segunda-via/iss-autonomo",
  "ordem": 11
 },
 {
  "setor": "dp",
  "chave": "dp",
  "pai": "",
  "titulo": "Departamento Pessoal",
  "conteudo": "Garante o cumprimento das obrigações trabalhistas, cuidando de admissões, demissões, folha de pagamento e encargos.\\n\\n## Obrigações comuns no DP para acompanhar\\n\\n> Sempre fazer atualizações para ficar bem detalhada e explicativa.\\n\\n### Mensais\\n- Apuração de ponto\\n- Cálculo da folha\\n- Envio do eSocial (S-1200, S-1210, S-1299.)\\n- DCTFWeb\\n- Alterações salariais (Atualizar na Dexion Folha.)\\n- Guia de FGTS (Se tiver) E INSS\\n- Recibos de pagamento\\n- IRRF (Se tiver)\\n- Envio de holerites\\n- Conferência de encargos\\n\\n### Eventuais\\n- Admissão\\n- Férias\\n- Demissão\\n- Atestados / afastamentos (S-2230)\\n\\n### Anuais\\n- 13º salário (1ª e 2ª parcelas)\\n- DIRF (substituída pelo eSocial em muitos casos)\\n- Informe de Rendimentos",
  "ordem": 12
 },
 {
  "setor": "dp",
  "chave": "dp-sites",
  "pai": "dp",
  "titulo": "Sites relevantes",
  "conteudo": "- Para fazer a contribuição do INSS de forma individual: https://sal.rfb.gov.br/PortalSalInternet/faces/pages/calcContribuicoesCI/filiadosApos/selecionarOpcoesCalculoApos.xhtml\\n- 11% é um salário mínimo - código: 1163\\n- 20% é qualquer quantidade - código: 1007",
  "ordem": 13
 }
]', true );
