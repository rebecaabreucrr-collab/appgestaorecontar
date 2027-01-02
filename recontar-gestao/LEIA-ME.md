# Recontar Gestão (plugin WordPress)

Aplicativo de gestão da empresa — módulos **Financeiro**, **Marketing** e **Comercial**. Funciona no computador e no iPhone (instalado como app pela tela de início, sem App Store e sem custo).

## Como o app está organizado

- **Início** — menu principal: sua agenda de hoje e os módulos da empresa.
- **Marketing**
  - **Visão geral** — metas da semana, alertas, equilíbrio editorial e resultados (métricas).
  - **Conteúdos** — tudo numa página: **Quadro** (etapas Ideia → Postado), **Calendário** e **Lista**.
  - **Biblioteca** — referências (links de vídeos, fotos e arquivos, em pastas) e ganchos.
- **Agenda** — todas as agendas do Google, com as cores e os prazos fiscais.
- **Datas estratégicas** — prazos fiscais e datas boas para conteúdo, num lugar só.
- **Avisos oficiais na Agenda** — duas vezes por dia o site consulta Receita Federal, Ministério da Fazenda, Comitê Gestor do IBS e Senado e mostra, junto de cada prazo, as notícias que falam de adiamento ou mudança. Clicar no prazo edita o dia, a descrição e a fonte.
- **Comercial** — CRM (Base cadastral, Dashboard, **Captação**: Prospecção e Quadro, Operações), Reuniões (Calendly) e **Script** (Prospecção ativa, Central de primeiras abordagens, Modelos e Objeções).
- **Financeiro**
  - **Painel financeiro** — filtros de ano e período; saldo em caixa, aportes, retiradas e investimentos do período; receitas, despesas, resultado líquido com a margem e pendências; comparativo mês a mês; composição do período; recebimentos por cliente, pagamentos por fornecedor e os dois por categoria; saldo em caixa, DRE e indicadores.
  - **Lançamentos** — só receitas (com cliente) e despesas (com fornecedor), em tabela com menus suspensos.
  - **Aportes e retiradas** — dinheiro que o sócio coloca ou tira. Não entra em receita, despesa nem resultado; só no saldo em caixa.
  - **Investimentos** — equipamentos, móveis, site e capacitação, por categoria e fornecedor. Também fora do resultado.
  - Categoria, cliente, fornecedor, sócio e forma de pagamento se criam, colorem, tiram e ordenam no próprio menu. **Caixa** conta o que foi pago ou recebido, no dia em **Pago em / Recebido em**; **Competência** conta tudo pela data do lançamento.
- **Início**: resumo do financeiro, das tarefas dos setores e do dia.
- **Setores**
  - **Central de tarefas** — visão geral do Controle de atividades de todos os setores e das tarefas do Escritório, só do mês e ano escolhidos: a fazer, atrasadas, prontas para enviar e enviadas, por setor e por empresa.
  - Cada setor tem seu item no menu e abre como pasta: **Fiscal e Tributário**, **Departamento Pessoal**, **Contábil**, **Societário** e **Escritório** (as tarefas, em Lista ou Quadro). Os quatro primeiros têm o Controle de atividades, com ano e período em menu suspenso; Contábil e Societário começam sem empresas. Fiscal e DP já vêm com o **Controle de atividades** de 2026 (uma tabela por mês, com os status em cores; mudou o status, já salva) e **Sites relevantes**. Societário tem **Abertura de empresa** (Checklist e Brasília/DF), **Órgãos regulamentadores** (CRP, CRN e CREA) e **Cadastro Fiscal do autônomo - CF/DF**. Todas as páginas podem ser editadas (botão do lápis) e você pode criar páginas novas. Nas listas com caixinha (checklist), marcar já salva.
  - **Mês novo no controle:** abra o mês vazio e toque em **Copiar as empresas do mês anterior**. Vêm as empresas, a observação, Pró labore/Funcionário e o que não muda (________, SUSPENSO, SÓ ANO QUE VEM); os status do mês começam em branco.
- **Clientes** — próximo módulo (em breve).
- **Configurações** — cores da marca, link do projeto no Claude, DNA de marca, metas, opções dos conteúdos, Comercial, importação e backup.

**Equipe e permissões:** só a gerente conecta e configura o Google Agenda e o Calendly, cria ou altera eventos e importa fontes. Quem tem a parte Agenda vê os eventos e escolhe, no próprio aparelho, quais agendas aparecem. Opções, cores e colunas criadas por duas pessoas ao mesmo tempo são somadas: uma não apaga a da outra.

**Testes (desenvolvimento):** `WP=/caminho/do/wordpress php tests/seguranca.php`, só em site de teste.

**Salva sozinho:** tudo o que você escreve no conteúdo (planejamento, gancho, roteiro, CTA, legenda, hashtags e resultados) é salvo automaticamente enquanto você digita, mesmo sem tocar em Salvar, e também ao sair da página ou trocar de app. Sem internet, o texto fica guardado no aparelho e é enviado quando você abrir o post de novo. Voltar de etapa nunca apaga o que já foi escrito.

**Arrastar no celular:** no Quadro, segure o cartão por meio segundo e arraste para outra etapa; perto da borda da tela o quadro rola sozinho. Toque rápido abre o post e deslizar continua rolando o quadro.

**Copiar a legenda:** o cartão em Pronto, no Quadro, tem **Copiar legenda** (legenda com as hashtags, sem as marcas de formato).

**Perfil do Instagram:** no conteúdo, com Instagram ou Stories marcado, escolha em qual perfil vai: **@rebecacontadora** ou **@recontarcontabilidade**. Pode marcar os dois, ou tocar em **＋ Outro @** para criar outro. O perfil aparece como etiqueta no cartão. No **Quadro** e na **Lista**, o filtro **Perfis** fica junto com os outros filtros (plataforma, data, Instagram normal/teste, linha, formato).

**Opções dos menus:** plataformas, perfis, formatos, linhas, objetivos, hashtags, tipos de gancho e as listas das referências e dos modelos do CRM se criam, mudam de nome e de cor, ordenam e tiram no próprio menu suspenso. Mudar o nome atualiza o que já usa.

**Página do conteúdo por etapa:** ao abrir um cartão, a página já mostra o que importa naquela etapa:
- **Ideia:** a página inteira, com planejamento, roteiro e legenda. Ao começar a escrever o gancho, o roteiro ou o CTA, o post vai sozinho para **Roteiro** no fluxo.
- **Roteiro, Gravação, Edição e Pronto:** abre em **Roteiro e legenda** (roteiro, legenda e hashtags).
- **Postado:** abre em **Resultados**, com as abas anteriores ao lado.

No topo ficam **Voltar ao fluxo de produção** (salva e volta ao quadro) e **voltar etapa**. Em **Roteiro** aparece também o botão **Ir para Gravação**. Da Gravação em diante, você avança as etapas pelo **Quadro** (botão do cartão ou arrastando). Marcar como Postado no Quadro também cria o lembrete dos resultados.

**Agendar a postagem (Pronto):** os cartões em **Pronto** têm **Postar em**, com o dia e o horário. Escolha ali mesmo, sem abrir o post:
- o horário vai para a agenda **Marketing & Conteúdo** do Google com o título do post e aparece no calendário do app;
- quando chega o dia e a hora, o post passa **sozinho para Postado** (o app confere a cada minuto enquanto está aberto e o site confere de hora em hora);
- nessa hora é criado o lembrete **Registrar resultados** para 7 dias depois.

Só entra nessa regra o post em Pronto que tem dia **e** horário.

**Lembrete dos resultados:** ao marcar como **Postado**, o app cria um lembrete para **7 dias depois**:
- na sua agenda de marketing do Google (às 9h), se ela estiver conectada;
- no app: aparece no **Calendário de Conteúdos**, na **Agenda**, em **Hoje** (Início) e na **Visão geral** do Marketing. Depois de registrar os números, vira "Resultados registrados".

Tocar no lembrete (na Agenda do app ou no link do evento no Google Agenda) abre direto a aba **Resultados** do post. No iPhone, o link do Google abre no Safari; se pedir login, depois de entrar você cai na página certa.

**Editar e voltar:** o **＋ editar** leva às Configurações com o botão **Voltar para onde eu estava** (e **Salvar e voltar**). O que você estava escrevendo no post fica guardado.

Cada conteúdo abre numa página só, que vai crescendo junto com a etapa: na **Ideia** aparece o planejamento e o botão **Criar roteiro** (que já move para Roteiro); depois surgem Roteiro, Legenda e Resultados.

**Página inteira (computador):** a seta no canto do menu lateral guarda o menu e deixa a página ocupando a tela toda; o botão de três linhas no topo traz o menu de volta. O app lembra a escolha.

## Personalizar o app

Em **Configurações**:
- **Aparência:** marca, cores, tema, tipo de letra e tamanho do texto.
- **Tela inicial** e **Painel financeiro:** marque o que aparece; segure e arraste para mudar a ordem.
- **DNA de marca** e **Metas.**
- **Etapas do fluxo:** nome, cor, ordem, criar e excluir. Ideia é sempre a primeira e Postado a última; Roteiro e Pronto não saem (têm automações).
- **Nomes do menu e das páginas** e **Métricas dos resultados.**
- **Comercial (Calendly)**, **Administração do CRM**, **Importar e backup** e **WordPress e atualizações.**

O que já se faz em outro lugar não se repete aqui: etiquetas e CTAs ficam na **Biblioteca**; categorias e formas de pagamento, no próprio **menu do lançamento** (a bolinha muda a cor e o nome, e os lançamentos que já usam acompanham); **Instalar** e **Sair**, no menu do celular (Sair também no do computador); **Exportar CSV**, em Conteúdos.

As mudanças aparecem na hora, como prévia. Toque em **Salvar configurações** para guardar.

## 1. Instalar o plugin no WordPress

1. Entre no painel do seu site: `seusite.com.br/wp-admin`.
2. Vá em **Plugins → Adicionar novo → Enviar plugin**.
3. Escolha o arquivo **recontar-gestao.zip** e clique em **Instalar agora**.
4. Clique em **Ativar**.
5. No menu lateral aparece **Recontar Gestão**. Lá está o endereço do app (padrão: `seusite.com.br/gestao/`) e o botão **Abrir aplicativo**.

Na ativação o plugin já cria tudo com os dados do seu Notion: 59 conteúdos do *Planejamento de conteúdo*, DNA de marca, 38 ganchos, 20 referências analisadas, estudos e datas estratégicas.

**Requisitos:** WordPress 6.0+, PHP 7.4+ e o site com **HTTPS** (cadeado). Sem HTTPS o app abre, mas o iPhone não instala como app.

> Dica: se em *Configurações → Links permanentes* estiver “Simples”, o endereço fica `seusite.com.br/?rcg_app=app`. Escolha “Nome do post” para ter `seusite.com.br/gestao/`.

## 2. Instalar no iPhone 14 Pro Max (grátis)

1. Abra o **Safari** (precisa ser o Safari) e acesse `seusite.com.br/gestao/`.
2. Entre com seu usuário e senha do WordPress.
3. Toque em **Compartilhar** (quadrado com a seta para cima). No iOS 26, toque em **•••** e depois em **Compartilhar**.
4. Role e toque em **Adicionar à Tela de Início**. Deixe ligado **Abrir como app da Web** e toque em **Adicionar**.
5. Abra pelo novo ícone e faça login **mais uma vez** (o app instalado guarda o login separado do Safari).

Pronto: abre em tela cheia, com ícone próprio, respeitando a Dynamic Island e a barra inferior. Quando o plugin for atualizado, o app atualiza sozinho.

## 3. Computador

- **Chrome/Edge:** ícone de instalar no fim da barra de endereço → Instalar.
- **Safari no Mac:** Arquivo → Adicionar ao Dock.
- Ou só salve nos favoritos.

## 4. Google Agenda — entrar com o e-mail que você quiser

Na página **Agenda**, siga os passos de **Conectar Google Agenda** (ponte do Apps Script, 5 minutos) ou use **Conectar com Google**, escolha a conta (ex.: conta Google da agenda) e autorize. Para trocar de e-mail depois: **Trocar de conta**.

Com a agenda conectada:
- a página **Agenda** (e o **Início**) mostra todas as suas agendas com as cores e a divisão “Minhas agendas / Outras agendas” do Google;
- todo conteúdo com data é gravado sozinho na agenda de **marketing e conteúdo** (muda se a data mudar, sai se tirar a data ou excluir);
- o calendário de **Conteúdos** mostra só a agenda de marketing.

**Configuração única (antes do primeiro “Conectar”)** — o Google exige que cada site tenha uma “chave” própria. Uns 10 minutos, no computador; o passo a passo aparece na tela:
1. console.cloud.google.com → criar projeto **Recontar Gestão**.
2. Ativar a **Google Calendar API**.
3. **Google Auth Platform** → Começar: nome **Recontar Gestão**, seu e-mail, público **Externo**. Em **Público**, toque em **Publicar app** (assim a conexão não expira em 7 dias).
4. **Clientes → Criar cliente → Aplicativo da Web**, colando o endereço de redirecionamento que o app mostra (termina em `/gestao/google`).
5. Copie o **ID do cliente** e a **Chave secreta** para o app → Salvar → **Conectar com Google**.

Ao conectar, se aparecer “O Google não verificou este app”, toque em **Avançado → Acessar Recontar Gestão**: o app é seu. O site precisa estar em **https://**.

Alternativa sem Google Cloud: na mesma tela, “Outra forma: ponte do Apps Script”.

**Agenda e calendário ligados ao Google (nos dois sentidos):**
- Na **Agenda**, toque no dia: a lista aparece ao lado. Para criar um evento, use **+ Evento**: você escolhe a agenda, o dia e o horário de início e fim. Tocar num evento permite alterar ou excluir. Tudo vai direto para o Google Agenda.
- Eventos que se repetem (rotina, academia…) não são alterados pelo app, para não mudar a série inteira; o app mostra o botão para abrir no Google.
- O que você mudar no Google aparece no app em até 2 minutos (ou toque em **Atualizar**). Se você arrastar o evento de um post para outro dia ou horário no Google, a data do post no app muda junto.
- **Data só de Pronto em diante.** Em Ideia, Roteiro, Gravação e Edição o post não tem data. A data é marcada no cartão em Pronto (ou fica a do clique em Postado). Se o post voltar para uma etapa anterior, perde a data e sai da agenda e do calendário.
- Na agenda (Google e app) e no **Calendário de Conteúdos** só aparecem posts em **Pronto** com data, posts **Postados** e o lembrete de resultados.
- Títulos no Google: post em Pronto aparece como **Postar: título**; depois de postado vira **Postado: título**. Se você clicar em **Postado**, vale o dia e a hora do clique: o evento sai do dia programado e vai para esse momento. Se só agendou em Pronto, ele vira Postado sozinho no dia e hora programados; se o post sair de Postado e voltar para qualquer etapa anterior, o evento e o lembrete são apagados da agenda e o post fica sem data; o lembrete é **Registrar resultados: título**.

Para os eventos criados pelo app respeitarem o horário de término, atualize uma vez o código da ponte: **Agenda → Conexão com o Google → Copiar código**, cole no seu projeto do Apps Script, salve e em **Implantar → Gerenciar implantações → editar → Nova versão → Implantar**. Sem isso, os eventos criados pelo app ficam com 30 minutos.

## Biblioteca

- **Referências:** tudo junto e em pastas. **Link** guarda um vídeo que você gostou (com anotações); **Nova pasta** cria pastas (e pastas dentro de pastas); **Enviar arquivos** sobe fotos, vídeos, PDFs, Word, Excel e PowerPoint (até 64 MB, ou o limite da sua hospedagem) e, no celular, use **Tirar foto**. Toque no arquivo para abrir; no botão de três pontos você renomeia, muda de pasta, baixa ou exclui. Os arquivos ficam protegidos: só abrem para quem está logado no app.
- **Estudos:** a aba saiu; os estudos que você tinha viraram referências (com as anotações e os links). Em cada referência, **Criar conteúdo** abre a ideia já preenchida.
- **Links:** todo link do app é clicável e abre fora do app (no iPhone, no Safari). Embaixo dos campos que têm link aparece o atalho para abrir.

## Datas estratégicas

Ficam todas em um lugar: menu **Datas estratégicas**. Cada data diz embaixo para que serve: **Prazo fiscal** (lembrete — aparece na Agenda e no Início) e/ou **Bom pra criar conteúdo** (aparece no calendário de Conteúdos, com botão **Criar post**).

## Comercial (Calendly)

Em **Comercial → Reuniões**: seu link do Calendly, com botões **Copiar** e **Enviar no WhatsApp**. Para ver no app as próximas reuniões e quem marcou: no Calendly, **Integrações → API e webhooks → Gerar token**, e cole em **Configurações → Comercial**.

## 5. Roteiros com o seu projeto do Claude (“Roteiro - Instagram”)

1. Uma vez só: em **Configurações → Claude (roteiros)**, cole o link do projeto (abra claude.ai → Projetos → Roteiro - Instagram e copie o endereço, que começa com `https://claude.ai/project/`).
2. No conteúdo, toque em **Criar roteiro** → **Abrir no Claude**. O app copia o pedido (tema, formato, plataformas, objetivo, observações) e abre o projeto.
3. No Claude, cole o pedido e envie. As instruções e os arquivos do projeto continuam valendo.
4. Copie a resposta, volte ao app e toque em **Colar resposta**: gancho, roteiro, CTA, legenda e hashtags vão para os campos certos. Confira e salve.

Gerar o roteiro sem sair do app exigiria a API da Anthropic, que é cobrada à parte (por uso). Se um dia quiser, dá para acrescentar.

## 6. Financeiro

**Primeiro passo:** em **Financeiro → Configurar**, informe o capital social, o saldo que havia na conta numa data, a meta de faturamento mensal e a alíquota de imposto (ex.: 6% no Simples Anexo III). As categorias já vêm prontas para prestadora de serviço e podem ser editadas no próprio menu. Em Configurar também dá para colar de uma vez suas listas de **clientes** e **fornecedores** (um nome por linha); quem você já usou num lançamento entra sozinho.

**Lançar:** toque em **Lançar**. Escolha Receita, Despesa (fixa ou variável), Investimento, Aporte ou Retirada. Informe o valor, a categoria, o cliente ou fornecedor e se já foi pago ou está em aberto. Para gastos e honorários mensais, use **Repetir** e o app cria os próximos meses como "a pagar" ou "a receber". O menu mostra **clientes** só nas receitas e **fornecedores** nas despesas e investimentos; para um nome novo, escreva no menu e toque em **Criar**. Em **Tirar foto** você fotografa o comprovante ou a nota; também dá para anexar PDF ou XML.

**Subir extrato:** no app do banco, exporte o extrato em **OFX** (ou CSV) → **Lançamentos → Importar extrato**. Cada lançamento fica na sua linha.
- Clique no lançamento para mudar o nome; o texto do banco continua embaixo e fica guardado.
- **Categoria** é um menu só, separado por grupo (receita, despesa fixa, variável, investimento, sócio). Escreva para criar uma nova e diga onde ela entra no relatório.
- Ao classificar um, os iguais recebem a mesma sugestão (**Confira**). Nos próximos meses o app repete o que você já ensinou.
- **Parcelado:** o app lê "PARC 02/06" e lança as parcelas que faltam como "a pagar" (ou "a receber"). No extrato do mês seguinte, a parcela que chega dá baixa na que já estava lançada. Se o banco só escreve "08/10", fica para conferir; se não escreve nada, clique no lançamento e em **Informar parcelas**.
- O que já foi importado é reconhecido e não entra de novo, mesmo se um arquivo for OFX e o outro CSV com o mesmo texto.
- Também aceita a **planilha do aplicativo**: baixe, mude nome, categoria, data ou valor e suba de novo. A coluna Código liga cada linha ao lançamento; linha sem código entra como nova. Apagar linha na planilha não apaga no app.

**Painel:** escolha Mês, Trimestre, Ano ou 12 meses. O painel mostra:
- receitas, despesas, lucro, margem e saldo em caixa (com quantos meses de despesas ele cobre);
- gráficos de receitas × despesas, lucro mês a mês e saldo;
- para onde vai o dinheiro e despesas por categoria;
- receita por cliente, com alerta quando um único cliente pesa mais de 30%, e receita por serviço;
- contas a receber e a pagar e DRE simplificada;
- indicadores: ponto de equilíbrio, margem de contribuição, ticket médio, carga tributária, imposto estimado, investimentos, retiradas, capital social e reserva de emergência.

**Saldo em caixa:** é o que deveria estar na conta da empresa. Soma o saldo inicial com tudo o que já foi recebido ou pago desde aquela data (meses anteriores, aportes, investimentos e retiradas), não só o mês da tela. O que está em aberto não entra. Toque em **Ver a conta ›** para conferir parte por parte; em **Acertar com o banco**, digite o saldo que aparece no app do banco e o app ajusta para bater.

**Exportar:** abre uma janela por cima da página em que você está, com o documento como vai sair. Escolha o período e o que entra (resumo, gráficos, por categoria, lançamentos, a pagar e a receber, DRE, comprovantes) e baixe em:
- **PDF** (abre a impressão; escolha "Salvar como PDF");
- **Planilha** do Excel (.xlsx), com fórmulas e abas de resumo, lançamentos e contas em aberto;
- **OFX** e **comprovantes**, embaixo do documento.

O documento usa o dia em que o dinheiro entrou ou saiu. A conferência do saldo aparece quando o saldo inicial está informado em Configurar.

**Privacidade dos comprovantes:** os arquivos ficam numa pasta própria do site (`wp-content/uploads/rcg-anexos/`), com nomes aleatórios. O app só os mostra para quem está logado.

## 7. Quem pode usar

Administradores e editores do WordPress. Para dar acesso a alguém da equipe, crie um usuário com função **Editor** em *Usuários → Adicionar novo*.

## 8. Atualizar o plugin no futuro

*Plugins → Adicionar novo → Enviar plugin* → escolha o novo .zip → **Substituir o atual pelo enviado**. Seus dados ficam guardados no banco do WordPress e não se perdem.

Não use “Excluir” no plugin se quiser manter os dados — faça antes um backup em **Configurações do app → Baixar backup**.

## Para desenvolvedores

O JavaScript fica em `src/` e é unido em `assets/app.js` com `./build.sh`. Não há dependências externas nem etapa de build com npm. API REST em `/wp-json/rcg/v1/` (exige login e permissão `rcg_manage`).

## 1.18.0 — CRM na aba Comercial
- O CRM Comercial (antigo plugin "RECONTAR — CRM Comercial" 4.7.2) agora vem dentro deste plugin e abre em Comercial > CRM. A página Reuniões mantém o Calendly.
- Os dados continuam nas mesmas tabelas (wp_rcrm_*): nada se perde.
- Se o plugin "RECONTAR — CRM Comercial" separado ainda estiver ativo, ele é usado no lugar do embutido. Depois de instalar esta versão, pode desativar e excluir o plugin separado.
- O CRM também abre em tela cheia em /comercial.

## Captação automática pela Receita (CRM > Captação > Prospecção)
Empresas novas do DF, nos CNAEs configurados no CRM, entram sozinhas na Captação pelos dados abertos da Receita Federal. O processamento roda de graça no GitHub Actions toda segunda-feira. Passo a passo em `crm/tools/COMO-USAR.txt`.

## Comercial: CRM e Reuniões
São duas páginas no menu. O CRM é desenhado dentro da própria página do app (sem janela embutida): trocar de página e voltar não recarrega. Reuniões tem o link do Calendly e as próximas reuniões. O Dashboard do CRM é uma página só: números, funil, o que fazer agora, metas do mês e origem dos leads.

## Setores
Cada setor abre com abas no topo. Os setores abrem no Controle de atividades; o Escritório, nas Tarefas. As outras abas são **quadros**: cada pasta é uma coluna com a cor dela, cada nota é um cartão e abre num painel por cima; arrastar o cartão muda de pasta. Busca e texto que salva sozinho (negrito, itálico, sublinhado, riscado, marca-texto, link, recuo, mover linha, citação, listas, tarefa, título e tabela). "Nova aba" cria outra aba. A Biblioteca do Marketing funciona do mesmo jeito.

## CRM: Base cadastral (Leads)
A primeira aba do CRM é a Base cadastral. Em Leads ficam todos os contatos, com a origem (Site, Indicação, Prospecção ativa, Bio do Instagram, Google, Outro) e filtro por origem. Na tabela dá para abrir, editar e excluir cada lead, e criar um novo.
O formulário "uma pergunta por vez" e o chat "Agendar reunião" do site recontarcontabilidade.com.br entram sozinhos como lead (origem Site; quem chega pelo link do Instagram ou do Google fica com essa origem). Cada pessoa vira um lead só, completado a cada etapa. Formulários de plugins (Elementor, Contact Form 7, WPForms, Gravity Forms, Fluent Forms, Ninja Forms) também entram. A mesma pessoa de novo não duplica: o novo contato vai para o histórico dela.
A Administração do CRM fica em Configurações > Administração do CRM.

## Setores: editar ao clicar
Clique no bloco de informações para editar ali mesmo. No Controle de atividades, clique no nome de uma coluna para mudar ou tirar, e em "+ Coluna" para criar.

## Tabelas com cabeçalho editável
Tarefas do escritório, Conteúdos (lista), Controle de atividades e Leads do CRM: clique no nome de uma coluna para renomear, mudar a ordem ou tirar; "+ Coluna" cria uma coluna nova (texto que se preenche na própria tabela) ou traz de volta uma que foi tirada.

## Reunião marcada pelo site
Quem agenda a conversa gratuita pelo chat do site recebe no lead o dia, a hora e o link do Meet (lido do Calendly de hora em hora, pelo e-mail da pessoa). Todas as respostas do formulário e do chat vão para as observações do lead.

## Configurações > Aparência
Cor principal, cor de destaque e cor de fundo lado a lado, com seletor de cor como o do Canva (quadro de tom, faixa de cores, código e conta-gotas). Tipo de letra em lista como a do Word: Padrão, Poppins, Playfair Display, Literata, Cormorant Garamond, Montserrat e Bebas Neue, mais as fontes importadas (.ttf, .otf, .woff). Tamanho do texto de 8 a 20 (14 = normal). Cantos sempre arredondados; menu acompanha o tema; abas fixas (Início, Agenda, +, Financeiro, Menu).

## Mudar a ordem: segurar e arrastar
Em todas as listas e tabelas que têm ordem (tela inicial, painel financeiro, etapas, etiquetas, colunas das tabelas), não há setas: no computador, clique e arraste; no celular, segure um instante e arraste.

## Biblioteca
Referências, Ganchos e CTAs. Ganchos e CTAs são listas: o texto se altera clicando nele e salva sozinho. Nas referências, Link, Perfil, O que gostei e Como adaptar são menus suspensos.

## Menus suspensos com cores
Status, setor, classificação, tipo, mês e responsável das tarefas, e etapa, plataformas, perfis, formato, linha e objetivos dos Conteúdos, são menus suspensos na própria tabela e na janela. No menu: escrever e Enter cria uma opção; a bolinha troca a cor (9 cores ou um código); o × tira a opção; segurando, muda a ordem. Colunas novas viram menu suspenso também e aparecem na janela.
Compromisso tem o campo "Como fazer / observações". Conteúdo abre numa janela na própria página ("Abrir completo" leva ao editor); em "Minha ordem (arrastar)" as linhas se arrastam.

## Equipe
Menu Equipe (só a gerente): cadastrar responsável com nome, usuário, e-mail e senha e marcar o que cada um pode ver. Cada pessoa entra com o próprio login e só vê e grava o que foi liberado.

## Área dos clientes
Endereço: `seusite/cliente` (se o site já tiver uma página com esse nome, o app usa `/app-cliente`; o endereço certo aparece em Clientes > Configurar). Cada cliente instala no celular como um aplicativo.
- **Convidar**: Clientes > Novo cliente, com nome e e-mail. Aparece um link (vale 7 dias, serve uma vez) para copiar ou mandar pelo WhatsApp. O cliente cria a própria senha e aceita o termo. Esqueceu a senha: gere outro link.
- **O cliente** lança, importa extrato e altera o próprio Financeiro, e envia e baixa documentos. Não vê o Gestão nem outros clientes.
- **A gerente** abre "Ver área": vê tudo, baixa o documento em PDF ou planilha, baixa e coloca documentos. Não altera o financeiro: o servidor recusa. Cada lado só altera ou apaga os documentos que colocou.
- **A equipe**: em Equipe, marque "Clientes: ver o financeiro", "Clientes: baixar e colocar documentos" ou os dois, e escolha quais clientes.
- **Bloquear** tira o acesso na hora e guarda os dados. Excluir só funciona em cadastro sem lançamentos nem documentos.
- **Entrar com o Google** (grátis, opcional): passo a passo em Clientes > Configurar. Só entra e-mail já cadastrado. A gerente entra sempre com senha.
- **Termo de uso e privacidade**: é um modelo; leia e ajuste antes de convidar o primeiro cliente.
- **Backup**: os dados dos clientes não entram no backup do app; mantenha ligado o backup da hospedagem.
- Quem administra o site e a hospedagem tem acesso técnico ao banco de dados. O "nunca edita" vale para o aplicativo.

Teste da separação entre clientes (só em site de teste): `WP=/caminho php tests/clientes.php`.

Em Equipe, "O que pode ver" e "Quais clientes pode abrir" são menus suspensos de marcar; o × da etiqueta tira.

## Importar extrato em PDF e imagem
Em Lançamentos, **Importar extrato** aceita PDF (inclusive com senha ou escaneado), foto, print da tela (vários de uma vez), OFX, CSV e a planilha do aplicativo. A leitura acontece no próprio aparelho: o extrato não vai para nenhum serviço de fora. Depois de ler, compare com o original (botão **Ver original**) e clique na data ou no valor para corrigir. "Talvez já esteja" marca o que tem a mesma data e o mesmo valor de um lançamento que já existe. Os programas livres usados ficam em `assets/leitor/`.

## 1.35.0 — Captação, Script e Conteúdo em bloco de notas
- CRM: Captação (Prospecção e Quadro) e Script (Prospecção ativa, Central de primeiras abordagens, Modelos e Objeções). As Propostas saíram da tela por enquanto; o que estava registrado continua guardado.
- Modelos: filtros em cima, em menu suspenso, e a mensagem em bloco de notas. No WhatsApp, negrito, itálico e riscado viram as marcas do próprio WhatsApp.
- Blocos de notas: lista sem o ano, só com a data da última edição.
- Conteúdo: planejamento em menus suspensos; gancho e chamada para ação escolhidos no banco ou escritos (com Adicionar no banco); observações, roteiro, legenda e hashtags em bloco de notas.

## 1.35.1
- Script saiu das abas do CRM e virou item do menu, abaixo de Reuniões.

## 1.36.0

- Conteúdo: saiu o botão Opções; no topo ficam + (novo conteúdo) e a lixeira.
- Planejamento e notas de Referências: tocar no nome do campo muda o nome ou exclui (lixeira); + cria um menu novo ou traz de volta um excluído; arrastar muda a ordem.
- Referências: os menus ficam lado a lado, como no Planejamento, com Abrir junto do Link.
- Barra de formatação: clipe para pôr foto ou arquivo dentro do texto. Os arquivos ficam em `rcg-anexos/notas`, só com login.
- Corrigido: a equipe de marketing agora consegue salvar os menus das notas de Referências.

## 1.36.1

- Marketing > Visão geral: o painel completo voltou. Nos quadradinhos ficam só Ideias, Em produção (Gravação e Edição) e Pronto; saiu o botão Criar roteiro.

## 1.36.2

- Marketing > Visão geral: Ideias, Em produção e Pronto no mesmo desenho dos cartões do CRM; tocar abre o quadro.
- Conteúdos em quadro: cartões sem botões. Tocar edita, arrastar muda de etapa.
- Corrigido: aparelhos que já tinham aberto o CRM continuavam com o arquivo antigo, e o Script mostrava o Dashboard. O endereço dos arquivos do CRM agora muda a cada versão do app.

## 1.36.3

- Quadro: a coluna de destino não se desalinha mais enquanto o cartão é arrastado.

## 1.36.4

- Script: Prospecção ativa é uma pasta; dentro dela ficam Central de primeiras abordagens, Modelos e Objeções (além das notas). O conteúdo de cada parte não mudou.

## 1.36.5

- Script: abas Modelos e Objeções (notas antigas de Prospecção ativa continuam numa aba, só enquanto existirem).
- Central de primeiras abordagens voltou para CRM > Captação.
- Modelos: Segmento, Tipo de mensagem e Canal principal são campos editáveis como no marketing (mudar o nome, criar, excluir, arrastar); os filtros acompanham.

## 1.37.0

- Setores e Central: Quadro (cartão com a atividade; embaixo, empresa e setor) e Lista (tocar marca, tocar de novo desmarca). Status em menu suspenso com as opções editáveis no próprio menu.
- Saíram "Todas / Com pendência", a aba "Sobre o setor" do Escritório e os botões Pasta, Criar conteúdo e Arquivo da Biblioteca.
- Notas: clipe de arquivo no começo da barra de formatação, sempre visível; segurar e arrastar a nota para uma pasta (ou para o nome da pasta de cima) muda de lugar.
- Menos botões: títulos e avisos clicáveis, etapa do conteúdo em menu, quadro do CRM com arrastar, linha do lead abre a ficha.

## 1.38.0

- Setores e Central, Lista: grupos que abrem e fecham, por atividade (empresas dentro) ou por empresa (atividades dentro), com a situação em cor cheia no lugar das bolinhas. Tocar no nome marca; tocar na cor escolhe a situação.
- Atividade pode ter dia de vencimento (do próprio mês ou do seguinte): aparece na lista e no quadro e passa a contar como atrasada só depois do dia.
- Nome da empresa sempre inteiro. Saiu o cartão de porcentagem da Central.

## 1.40.0 — Notas em quadro

- Setores, Biblioteca e Script: no lugar do visual de bloco de notas, cada pasta é uma coluna e cada nota é um cartão. A nota abre num painel por cima (no celular, na tela toda).
- Cor em cada pasta, nos três pontinhos da coluna. O + da coluna cria a nota naquela pasta.
- Modelos do Script: uma coluna para cada tipo de mensagem.
- Correção: escolher um campo logo depois de escrever o título de uma nota nova não apaga mais o título.

## 1.41.0 — Controle em planilha e caixinhas

- Controle de atividades dos setores: empresas na vertical e obrigações na horizontal. No computador é uma planilha com a situação escrita; no celular, caixinhas de marcar. Entra no lugar do Quadro e da Lista.
- Tocar marca como feito e desmarca. Segurar (ou o botão direito, ou a setinha no computador) abre as outras situações.
- Tocar no nome da obrigação edita; o + no fim das colunas cria. Arrastar muda a ordem. Tocar no nome da empresa mostra tudo dela.
- Situações em etiquetas: × tira, a bolinha muda a cor, escrever cria.
- O lápis saiu do aplicativo: para editar, é só clicar no que quer mudar.

## 1.42.0 — Planilha também no celular

- O controle dos setores é a mesma planilha no celular e no computador, com a situação escrita.
- Cursor em cima da planilha para levar para o lado (aparece quando as colunas não cabem). O nome da empresa e o das obrigações ficam parados.
- Segurar uma célula perto do fim da tela não escolhe mais uma situação ao soltar o dedo.
