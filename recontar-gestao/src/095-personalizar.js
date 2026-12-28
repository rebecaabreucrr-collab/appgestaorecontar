  /* ================================================================== */
  /* Personalizar: aparência, abas, menu e tela inicial                   */
  /* ================================================================== */
  var PAGES = {
    inicio: ['Início', 'home'], agenda: ['Agenda', 'calendar'], marketing: ['Marketing', 'zap'],
    conteudos: ['Conteúdos', 'kanban'], biblioteca: ['Biblioteca', 'bookmark'], financeiro: ['Financeiro', 'money'],
    lancamentos: ['Lançamentos', 'list'], aportes: ['Aportes e retiradas', 'users'], investimentos: ['Investimentos', 'brief'], precificacao: ['Precificação', 'tag'], comercial: ['CRM', 'users'], crm: ['CRM', 'users'], agendamentos: ['Agendamentos', 'calendar'], compromissos: ['Compromissos', 'kanban'], processos: ['Setores', 'folder'], clientes: ['Clientes', 'users'], documentos: ['Documentos', 'folder'], config: ['Ajustes', 'gear']
  };
  var BLOCOS = {
    atalhos: ['Atalhos', 'Botões rápidos: novo conteúdo, novo lançamento, importar extrato'],
    hoje: ['Hoje', 'Compromissos do Google Agenda e posts do dia'],
    financeiro: ['Resumo financeiro do mês', 'Receitas, despesas, lucro e saldo em caixa'],
    contas: ['Contas a pagar e a receber', 'Vencidas e próximos 7 dias'],
    compromissos: ['Compromissos do mês', 'O que está em aberto nos setores'],
    prazos: ['Próximos prazos fiscais', 'Datas fiscais dos próximos 15 dias'],
    marketing: ['Marketing da semana', 'Meta de posts, em produção e ideias'],
    posts: ['Próximos posts', 'Conteúdos com data marcada'],
    grafico: ['Gráfico receitas × despesas', 'Últimos 6 meses'],
    reunioes: ['Próximas reuniões', 'Agendamentos do Calendly'],
    setores: ['Pendências dos setores', 'O que falta no Controle de atividades do mês (Fiscal e DP)'],
    leads: ['Leads novos', 'Quem chegou pelo site, Instagram, Google ou indicação']
  };
  var BLOCOS_ORDEM = ['atalhos', 'hoje', 'compromissos', 'setores', 'leads', 'financeiro', 'contas', 'prazos', 'marketing', 'posts', 'grafico', 'reunioes'];
  var BLOCOS_OFF = ['atalhos', 'posts', 'grafico', 'reunioes'];
  var MOD_ALL = MODULOS.slice();
  var UI_DEF = { letra: 'sistema', fonte: '14', densidade: 'normal', cantos: 'redondo', fundo: '#FBF6F8', menu: 'claro', home: 'inicio', plus: 'escolher', tabs: ['inicio', 'agenda', 'conteudos', 'financeiro'], modulos: ['marketing', 'financeiro', 'comercial', 'escritorio'], ocultos: [], blocos: BLOCOS_ORDEM.slice(), blocos_off: BLOCOS_OFF.slice() };

  function normUI(u) {
    var o = Object.assign({}, UI_DEF, u || {});
    o.tabs = arr(o.tabs).slice(0, 4);
    for (var i = o.tabs.length; i < 4; i++) o.tabs.push(UI_DEF.tabs[i]);
    o.modulos = arr(o.modulos).filter(function (k) { return MOD_ALL.some(function (m) { return m.k === k; }); });
    MOD_ALL.forEach(function (m) { if (o.modulos.indexOf(m.k) < 0) o.modulos.push(m.k); });
    o.blocos = arr(o.blocos).filter(function (k) { return BLOCOS[k]; });
    // Bloco novo entra no lugar padrão (logo depois do bloco que vem antes dele), não no fim.
    BLOCOS_ORDEM.forEach(function (k, i) { if (o.blocos.indexOf(k) < 0) o.blocos.splice(i ? o.blocos.indexOf(BLOCOS_ORDEM[i - 1]) + 1 : 0, 0, k); });
    o.blocos_off = arr(u && u.blocos_off ? u.blocos_off : UI_DEF.blocos_off);
    // Fixos: abas Início, Agenda, +, Financeiro e Menu; cantos arredondados; menu na cor do tema; todos os módulos.
    o.tabs = ['inicio', 'agenda', 'financeiro', 'conteudos']; o.plus = 'escolher'; o.home = 'inicio';
    if (CLI) { o.tabs = ['financeiro', 'lancamentos', 'documentos', 'investimentos']; o.plus = LEITURA ? 'nenhum' : 'lancamento'; }
    o.cantos = 'redondo'; o.densidade = 'normal'; o.menu = 'claro';
    o.modulos = MOD_ALL.map(function (m) { return m.k; }); o.ocultos = [];
    o.fundo = FUNDO_ANTIGO[o.fundo] || (/^#[0-9a-f]{6}$/i.test(o.fundo || '') ? o.fundo : '#FBF6F8');
    o.fonte = String(tamTexto(o.fonte));
    return o;
  }
  /** Na página de Configurações, mostra a prévia do que está sendo editado. */
  function uiCfg() {
    if (UI.draftKey === 'cfg' && UI.draft && UI.draft.ui) return UI.draft.ui;
    return normUI(S.settings && S.settings.ui);
  }
  function applyUI(u) {
    u = u || uiCfg();
    var h = document.documentElement;
    h.setAttribute('data-cantos', 'redondo'); h.setAttribute('data-menu', 'claro'); h.removeAttribute('data-fundo'); h.removeAttribute('data-fs'); h.removeAttribute('data-dens');
    applyTam(u.fonte); applyFonte(u.letra); applyFundo(u.fundo);
    MODULOS.length = 0;
    u.modulos.forEach(function (k) { var m = MOD_ALL.filter(function (x) { return x.k === k; })[0]; if (m && u.ocultos.indexOf(k) < 0) MODULOS.push(m); });
  }
  function refreshShell() {
    applyUI();
    var r = UI.route || parseHash();
    var active = navAtivo(r);
    if ($('.sidebar')) $('.sidebar').innerHTML = sidebarHTML(active);
    if ($('.tabbar')) $('.tabbar').innerHTML = tabbarHTML(active);
  }
  window.addEventListener('hashchange', function () { if (UI.draftKey !== 'cfg') applyUI(); });

  function plusTab() {
    var p = uiCfg().plus;
    var inner = '<span class="plus">' + icon('plus') + '</span>';
    if (p === 'conteudo') return '<a class="tab tab-plus" href="#/conteudo/novo" aria-label="Novo conteúdo">' + inner + '</a>';
    if (p === 'lancamento') return '<button class="tab tab-plus" data-act="fin-new" aria-label="Novo lançamento">' + inner + '</button>';
    return '<button class="tab tab-plus" data-act="plus-menu" aria-label="Criar">' + inner + '</button>';
  }
  ACT['plus-menu'] = function () {
    var it = function (act, href, ico, t, d) {
      return (href ? '<a class="row" href="' + href + '" data-act="close-sheet-nav">' : '<div class="row" data-act="' + act + '">') + '<span class="module-ico">' + icon(ico) + '</span><div class="grow"><div class="title">' + t + '</div><div class="tiny muted">' + d + '</div></div>' + (href ? '</a>' : '</div>');
    };
    openSheet('Criar', '<div class="list">' + it('', '#/conteudo/novo', 'zap', 'Novo conteúdo', 'Ideia, roteiro ou post') +
      it('plus-lanc', '', 'money', 'Novo lançamento', 'Receita, despesa, investimento…') + it('plus-imp', '', 'upload', 'Importar extrato', 'Arquivo OFX ou CSV do banco') + '</div>');
  };
  ACT['plus-lanc'] = function () { closeSheet(); ACT['fin-new'](); };
  ACT['plus-imp'] = function () { closeSheet(); ACT['fin-import'](); };

  /* ------------------------------------------------------------------ */
  /* Início em blocos                                                     */
  /* ------------------------------------------------------------------ */

  function blk(title, link, inner) {
    return '<section class="card"><div class="card-head"><h2>' + esc(title) + '</h2>' + (link || '') + '</div>' + inner + '</section>';
  }
  var BLOCO_HTML = {
    atalhos: function () {
      var a = function (attr, ico, t) { return '<' + (attr.indexOf('href') === 0 ? 'a ' : 'button ') + attr + ' class="shortcut">' + icon(ico) + '<span>' + t + '</span></' + (attr.indexOf('href') === 0 ? 'a' : 'button') + '>'; };
      return { wide: true, html: '<div class="shortcuts">' + a('href="#/conteudo/novo"', 'zap', 'Novo conteúdo') + a('data-act="fin-new" data-t="receita"', 'plus', 'Nova receita') + a('data-act="fin-new" data-t="despesa"', 'money', 'Nova despesa') +
        a('data-act="fin-import"', 'upload', 'Importar extrato') + a('href="#/agenda"', 'calendar', 'Agenda') + a('href="#/lancamentos"', 'list', 'Lançamentos') + '</div>' };
    },
    hoje: function () {
      var hI = todayISO();
      // atrasados (o de hoje já aparece na lista da agenda)
      var html = pendResultados().filter(function (c) { return iso(addDays(parseISO(c.postado_em || c.data_planejada), 7)) < hI; }).slice(0, 3).map(function (c) {
        return '<a class="row" href="#/conteudo/' + c.id + '?tab=result"><div class="date-badge"><b>7</b><span>dias</span></div><div class="grow"><div class="title">Registrar resultados: ' + esc(c.titulo) + '</div><div class="tiny muted">Postado em ' + fmtDate(c.postado_em || c.data_planejada) + '</div></div></a>';
      }).join('') + gDay(hI).map(gEventRow).join('') +
        // sem Google conectado, mostra os posts do dia (só Pronto e Postado, como na agenda)
        (gOn() ? '' : S.conteudos.filter(function (c) { return c.data_planejada === hI && (c.etapa === 'Pronto' || c.etapa === 'Postado'); }).map(contentRow).join(''));
      return { html: blk('Hoje', '<a class="btn btn-sm btn-ghost" href="#/agenda">' + (gOn() ? 'Ver agenda' : 'Conectar Google Agenda') + '</a>', html ? '<div class="list">' + html + '</div>' : '<div class="empty" style="padding:18px"><p>Nada marcado para hoje </p></div>') };
    },
    compromissos: function () {
      var p = cpPainel();
      UI.cpQuadroHome = p.quadro;
      return { wide: true, html: blk('Compromissos do mês', '<button class="btn btn-sm btn-primary" data-act="cp-new">' + icon('plus') + 'Novo</button>', p.html) };
    },
    prazos: function () {
      var hoje = new Date(new Date().toDateString());
      var prazos = S.datas.map(function (d) { return { d: d, w: nextOccurrence(d, hoje) }; }).filter(function (x) { return isFiscal(x.d) && x.w && daysBetween(hoje, x.w) <= 15; }).sort(function (a, b) { return a.w - b.w; });
      return { html: blk('Próximos prazos fiscais', '<a class="btn btn-sm btn-ghost" href="#/agenda">Agenda</a>', prazos.length ? '<div class="list">' + prazos.map(function (x) {
        var dd = daysBetween(hoje, x.w);
        return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + x.w.getDate() + '</b><span>' + MES_CURTO[x.w.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(x.d.titulo) + '</div><div class="tiny muted">' + (dd === 0 ? 'Hoje' : dd === 1 ? 'Amanhã' : 'Em ' + dd + ' dias') + ' · ' + esc(trunc(x.d.descricao, 90)) + '</div></div></div>';
      }).join('') + '</div>' : '<p class="muted small">Nenhum prazo nos próximos 15 dias.</p>') };
    },
    financeiro: function () {
      var k = ym(new Date()), t = finTotals([k]), f = finCfg();
      if (!lancs().length) return { wide: true, html: blk('Financeiro do mês', '', '<p class="small muted">Nenhum lançamento ainda.</p><div class="btn-row"><button class="btn btn-sm btn-primary" data-act="fin-new">' + icon('plus') + 'Lançar</button><button class="btn btn-sm" data-act="fin-import">' + icon('upload') + 'Importar extrato</button></div>') };
      var meta = num(f.meta);
      return { wide: true, html: blk('Financeiro de ' + MESES[new Date().getMonth()], '<a class="btn btn-sm btn-ghost" href="#/financeiro">Abrir painel</a>', '<div class="ind-grid">' +
        indic('Receitas', brl(t.receita), meta ? fmtPct(pct(t.receita, meta)) + ' da meta' : (t.aReceber ? brl(t.aReceber, true) + ' a receber' : 'no mês')) +
        indic('Despesas', brl(t.despesa), t.aPagar ? brl(t.aPagar, true) + ' a pagar' : 'fixas ' + brl(t.fixa, true)) +
        indic(t.lucro >= 0 ? 'Lucro' : 'Prejuízo', brl(t.lucro), 'margem ' + fmtPct(t.margem)) +
        indic('Saldo em caixa', brl(saldoAte(todayISO())), 'pago e recebido até hoje') + '</div>' +
        (meta ? '<div class="progress"><span style="width:' + Math.min(100, pct(t.receita, meta)) + '%"></span></div>' : '')) };
    },
    contas: function () {
      var hoje = todayISO(), in7 = iso(addDays(new Date(), 7));
      var list = lancs().filter(function (l) { return isPend(l) && l.data && l.data <= in7; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
      return { html: blk('Contas a pagar e a receber', '<a class="btn btn-sm btn-ghost" href="#/lancamentos?status=pendente">Ver todas</a>', list.length ? '<div class="list">' + list.slice(0, 6).map(lancRow).join('') + '</div>' + (list.length > 6 ? '<p class="tiny muted">+ ' + (list.length - 6) + ' outras</p>' : '') : '<p class="muted small">Nada vencido nem vencendo nos próximos 7 dias. </p>') };
    },
    marketing: function () {
      var hoje = new Date(new Date().toDateString());
      var ws = iso(weekStart(hoje)), we = iso(addDays(weekStart(hoje), 6)), C = S.conteudos, meta = +S.settings.meta_semanal || 3;
      var semana = C.filter(function (c) { return c.data_planejada >= ws && c.data_planejada <= we; }).length;
      return { html: blk('Marketing da semana', '<a class="btn btn-sm btn-ghost" href="#/conteudos">Conteúdos</a>', '<div class="module-stats" style="margin-top:0"><div><b>' + semana + '<small>/' + meta + '</small></b><span>nesta semana</span></div><div><b>' + C.filter(function (c) { return emProducao(c); }).length + '</b><span>em produção</span></div><div><b>' + C.filter(function (c) { return c.etapa === 'Ideia'; }).length + '</b><span>ideias</span></div></div>' +
        '<div class="progress"><span style="width:' + Math.min(100, pct(semana, meta)) + '%"></span></div>') };
    },
    posts: function () {
      var hI = todayISO();
      var list = S.conteudos.filter(function (c) { return c.data_planejada && c.data_planejada >= hI && c.etapa !== 'Postado'; }).sort(function (a, b) { return a.data_planejada < b.data_planejada ? -1 : 1; }).slice(0, 5);
      return { html: blk('Próximos posts', '<a class="btn btn-sm btn-ghost" href="#/conteudos?v=calendario">Calendário</a>', list.length ? '<div class="list">' + list.map(contentRow).join('') + '</div>' : '<p class="muted small">Nenhum post com data marcada.</p>') };
    },
    grafico: function () {
      var months = ymRange(ymAdd(ym(new Date()), -5), ym(new Date())), tr = months.map(function (k) { return finTotals([k]); });
      return { html: chartBox('home-recdesp', 'Receitas × despesas', 'Últimos 6 meses', legendItem('s1', 'Receitas') + legendItem('s2', 'Despesas'), function (el) {
        drawGrouped(el, months, [{ cls: 's1', label: 'Receitas', values: tr.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tr.map(function (x) { return x.despesa; }) }]);
      }, { h: 200 }) };
    },
    reunioes: function () {
      if (!S.calendly && !UI._calLoading) {
        UI._calLoading = true;
        api('GET', 'calendly').then(function (r) { S.calendly = r; UI._calLoading = false; if (UI.route && UI.route.name === 'inicio') renderView(); }, function () { UI._calLoading = false; S.calendly = { token: false, eventos: [] }; });
      }
      var ev = S.calendly;
      var inner = !ev ? '<p class="muted small">Carregando…</p>' : !ev.token ? '<p class="small muted">Conecte o Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a> para ver aqui quem marcou.</p>' :
        !arr(ev.eventos).length ? '<p class="muted small">Nenhuma reunião marcada.</p>' : '<div class="list">' + ev.eventos.slice(0, 4).map(function (e) {
          var d = parseISO(e.data);
          return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(e.inicio + ' · ' + e.nome) + '</div><div class="tiny muted">' + esc(arr(e.quem).map(function (q) { return q.nome; }).join(', ')) + '</div></div></div>';
        }).join('') + '</div>';
      return { html: blk('Próximas reuniões', '<a class="btn btn-sm btn-ghost" href="#/agendamentos">Agendamentos</a>', inner) };
    },
    setores: function () {
      var h = new Date(), ano = h.getFullYear(), mes = h.getMonth() + 1;
      var linhas = ['fiscal', 'dp'].filter(function (setor) { return podeVer('processos/' + setor); }).map(function (setor) {
        var pg = pgByChave(setor), cols = ctlCols(setor) || [], l = ctlLinhas(setor, ano, mes), pend = 0;
        l.forEach(function (x) { cols.forEach(function (c) { if (CTL_PEND.indexOf((x.valores || {})[c.k]) >= 0) pend++; }); });
        return '<a class="row" href="#/processos/ctl-' + setor + '?a=' + ano + '&m=' + mes + '"><div class="grow"><div class="title">' + esc(pg ? pg.titulo : setor) + '</div><div class="tiny muted">' +
          (l.length ? l.length + (l.length === 1 ? ' empresa' : ' empresas') + ' em ' + CP_MESES[mes - 1] : 'Mês ainda não começado') + '</div></div>' +
          (pend ? chip(pend + (pend === 1 ? ' pendência' : ' pendências'), 'red', true) : (l.length ? chip('Tudo em dia', 'green', true) : '')) + '</a>';
      }).join('');
      return { html: blk('Pendências dos setores', '<a class="btn btn-sm btn-ghost" href="#/processos">Setores</a>', '<div class="list">' + linhas + '</div>') };
    },
    leads: function () {
      if (!RCG.crm) return { html: '' };
      if (!UI.leadsHome && !UI._leadsLoad) {
        UI._leadsLoad = true;
        fetch(RCG.crm.config.rest + 'leads', { credentials: 'same-origin', headers: { 'X-WP-Nonce': RCG.crm.config.nonce } }).then(function (r) { return r.json(); }).then(function (list) {
          UI.leadsHome = Array.isArray(list) ? list : []; UI._leadsLoad = false;
          if (UI.route && UI.route.name === 'inicio') renderView();
        }, function () { UI._leadsLoad = false; UI.leadsHome = []; });
      }
      var ORIG = { site: 'Site', indicacao: 'Indicação', prospeccao: 'Prospecção ativa', instagram: 'Bio do Instagram', google: 'Google' };
      var l = (UI.leadsHome || []).slice().sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 5);
      return { html: blk('Leads novos', '<a class="btn btn-sm btn-ghost" href="#/crm">Ver todos</a>', !UI.leadsHome ? '<p class="muted small">Carregando…</p>' : l.length ? '<div class="list">' + l.map(function (x) {
        return '<a class="row" href="#/crm"><div class="grow"><div class="title">' + esc(x.trade_name || x.company) + '</div><div class="tiny muted">' + esc([x.contact_name, x.phone, x.email].filter(Boolean).join(' · ')) + '</div></div>' +
          chip(ORIG[x.source] || 'Outro', x.source === 'site' ? 'blue' : x.source === 'instagram' ? 'pink' : x.source === 'google' ? 'green' : 'gray') + '</a>';
      }).join('') + '</div>' : '<p class="muted small">Nenhum lead ainda.</p>') };
    }
  };

  VIEWS.inicio = function () {
    var u = uiCfg();
    var hoje = new Date();
    var nome = CFG.userName ? ', ' + CFG.userName : '';
    var BLOCO_MOD = { hoje: 'agenda', compromissos: 'compromissos', setores: 'processos', leads: 'crm', financeiro: 'financeiro', contas: 'financeiro', grafico: 'financeiro', prazos: 'agenda', marketing: 'marketing', posts: 'marketing', reunioes: 'agendamentos' };
    var blocks = u.blocos.filter(function (k) { return u.blocos_off.indexOf(k) < 0 && BLOCO_HTML[k] && (!BLOCO_MOD[k] || podeVer(BLOCO_MOD[k])); }).map(function (k) {
      var b = BLOCO_HTML[k]();
      return '<div class="hb' + (b.wide ? ' hb-wide' : '') + '" data-b="' + k + '">' + b.html + '</div>';
    }).join('');
    var body = '<div class="hero"><div><h2>' + esc(NOMES.saudacao) + esc(nome) + '!</h2><p>' + esc(DIAS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p></div>' +
      (CFG.gerente ? '<a class="btn btn-sm" href="#/config?s=inicio">' + icon('gear') + 'Personalizar</a>' : '') + '</div>' +
      (blocks ? '<div class="home-grid section">' + blocks + '</div>' : '<div class="empty card section"><p>Todos os blocos estão escondidos. Escolha o que mostrar em <a href="#/config?s=inicio">Personalizar</a>.</p></div>');
    return { title: 'Início', body: body, mount: function (root) { mountCharts(root); var q = UI.cpQuadroHome && $('[data-b=compromissos]', root); if (q) cpMountQuadro(q); } };
  };

  /* ------------------------------------------------------------------ */
  /* Seções da página Configurações                                       */
  /* ------------------------------------------------------------------ */
  function segUI(label, key, opts) {
    var u = UI.draft.ui;
    return '<div class="field full"><span class="field-label">' + esc(label) + '</span><div class="seg">' + opts.map(function (o) {
      return '<button type="button" aria-selected="' + (u[key] === o[0]) + '" data-act="ui-set" data-k="' + key + '" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  // Linha de lista ordenável: marca/desmarca e, segurando, arrasta para mudar a ordem.
  function moveRow(act, i, n, label, desc, on, toggleAct) {
    return '<div class="order-row' + (on ? '' : ' off') + '" data-sort-item><label class="order-on"><input type="checkbox" data-act="' + toggleAct + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><span><b>' + esc(label) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span></label>' +
      '<span class="order-grip" aria-hidden="true">' + icon('menu') + '</span></div>';
  }
  function cfgInicio() {
    var u = UI.draft.ui;
    return '<p class="small muted">Marque o que aparece na tela inicial. Para mudar a ordem, segure um item e arraste.</p><div class="order-list" data-sort="ui-blk">' +
      u.blocos.map(function (k, i) { return moveRow('', i, u.blocos.length, BLOCOS[k][0], BLOCOS[k][1], u.blocos_off.indexOf(k) < 0, 'ui-blk-on'); }).join('') + '</div>';
  }
  function uiChanged() { markDirty(); refreshShell(); renderView(); }
  ACT['ui-set'] = function (el) { UI.draft.ui[el.getAttribute('data-k')] = el.getAttribute('data-v'); uiChanged(); };
  function move(list, i, d) { var j = i + d; if (j < 0 || j >= list.length) return; var x = list[i]; list[i] = list[j]; list[j] = x; }
  function toggleIn(list, k) { var i = list.indexOf(k); if (i >= 0) list.splice(i, 1); else list.push(k); }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || UI.draftKey !== 'cfg' || !UI.draft || !UI.draft.ui) return;
    var a = el.getAttribute('data-act');
    if (a === 'ui-blk-on') { toggleIn(UI.draft.ui.blocos_off, UI.draft.ui.blocos[+el.getAttribute('data-i')]); uiChanged(); }
  });
