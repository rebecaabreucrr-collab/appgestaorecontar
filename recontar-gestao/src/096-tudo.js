  /* ================================================================== */
  /* Personalizar tudo: etapas, cores das etiquetas, nomes, listas,       */
  /* métricas, sugestões de CTA e blocos do painel financeiro             */
  /* ================================================================== */
  var DEF_NOMES = {
    subtitulo: 'Gestão da empresa', saudacao: 'Olá',
    inicio: 'Início', agenda: 'Agenda',
    'm:marketing': 'Marketing', marketing: 'Visão geral', conteudos: 'Conteúdos', biblioteca: 'Biblioteca',
    'm:financeiro': 'Financeiro', financeiro: 'Painel financeiro', lancamentos: 'Lançamentos', aportes: 'Aportes e retiradas', investimentos: 'Investimentos',
    'm:comercial': 'Comercial', crm: 'CRM', agendamentos: 'Reuniões',
    'm:escritorio': 'Setores', tarefas: 'Central de tarefas',
    'processos/fiscal': 'Fiscal e Tributário', 'processos/dp': 'Departamento Pessoal', 'processos/contabil': 'Contábil', 'processos/societario': 'Societário', 'processos/escritorio': 'Escritório'
  };
  var NOMES = Object.assign({}, DEF_NOMES), NOMES_CUSTOM = {};
  var PAGES_DEF = clone(PAGES);
  var DEF_ETAPA_COR = Object.assign({}, ETAPA_COR), DEF_ETAPAS = ETAPAS.slice();
  var ETAPA_FIXA = { 'Ideia': 'primeira', 'Postado': 'última', 'Roteiro': 'fixa', 'Pronto': 'fixa' }; // têm automações: não podem sair
  var COR_HEX = { gray: '#58504F', pink: '#A1245C', purple: '#5B35A6', blue: '#1F5596', green: '#1D6E47', yellow: '#7A5A00', orange: '#9A4A0C', red: '#A3271F', brown: '#74492D' };
  function corOk(c) { return CORES.indexOf(c) >= 0 || isHex(c); }
  function corHex(c) { return isHex(c) ? c : (COR_HEX[c] || '#58504F'); }
  var DEF_FORMAS = FORMAS.slice(), DEF_TIPOS = TIPOS_GANCHO.slice(), DEF_CTAS = clone(CTAS), DEF_METRICAS = METRICAS.slice();
  var CORES = ['gray', 'pink', 'purple', 'blue', 'green', 'yellow', 'orange', 'red', 'brown'];
  var COR_NOME = { gray: 'Cinza', pink: 'Rosa', purple: 'Roxo', blue: 'Azul', green: 'Verde', yellow: 'Amarelo', orange: 'Laranja', red: 'Vermelho', brown: 'Marrom' };
  var COR_MAPS = { perfis: PERFIL_COR, plataformas: PLAT_COR, formatos: FORMATO_COR, linhas: LINHA_COR, objetivos: OBJ_COR, tipos_gancho: TIPO_COR };
  var DEF_COR_MAPS = {}; Object.keys(COR_MAPS).forEach(function (k) { DEF_COR_MAPS[k] = Object.assign({}, COR_MAPS[k]); });
  var FIN_BLOCOS = {
    alertas: ['Avisos', 'Contas vencidas, lançamentos sem categoria, prejuízo', true],
    kpis: ['Números principais', 'Receitas, despesas, resultado líquido e pendências', true],
    movimentos: ['Caixa, aportes, retiradas e investimentos', 'O dinheiro que mexe no caixa sem ser receita nem despesa', true],
    recdesp: ['Receitas e despesas', 'Comparativo mês a mês do ano'],
    rosca: ['Composição do período', 'Receitas, despesas e o resultado no centro'],
    clientes: ['Recebimentos por cliente', 'Quem mais traz receita'],
    fornecedores: ['Pagamentos por fornecedor', 'Para quem a empresa mais paga'],
    servicos: ['Recebimentos por categoria', 'Por tipo de serviço'],
    categorias: ['Pagamentos por categoria', 'Despesas por categoria'],
    saldo: ['Saldo em caixa', 'No fim de cada mês, com a conta do saldo'],
    contas: ['Contas a receber e a pagar', 'Em aberto e próximos 7 dias'],
    dre: ['DRE simplificada', 'Do faturamento ao resultado'],
    composicao: ['Despesas fixas e variáveis', 'Quanto é fixo e quanto varia'],
    lucro: ['Lucro mês a mês', 'Receitas menos despesas'],
    indicadores: ['Indicadores do período', 'Ponto de equilíbrio, ticket médio, reserva…', true]
  };
  var FIN_ORDEM = ['alertas', 'kpis', 'movimentos', 'recdesp', 'rosca', 'clientes', 'fornecedores', 'servicos', 'categorias', 'saldo', 'dre', 'contas', 'composicao', 'lucro', 'indicadores'];

  function customCfg() {
    var c = (UI.draftKey === 'cfg' && UI.draft && UI.draft.c) ? UI.draft.c : ((S.settings && S.settings.custom) || {});
    return c;
  }
  function normCustom(c) {
    c = clone(c || {});
    // o servidor devolve [] quando um grupo está vazio: precisa ser objeto, senão o que for gravado nele some
    var obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
    c.etapas = obj(c.etapas);
    // ordem das etapas: Ideia sempre primeira, Postado sempre última, Roteiro e Pronto não saem
    var ordem = arr(c.etapa_ordem).filter(function (k, i, a) { return k && a.indexOf(k) === i && k !== 'Ideia' && k !== 'Postado' && (DEF_ETAPAS.indexOf(k) >= 0 || c.etapas[k]); });
    if (!arr(c.etapa_ordem).length) ordem = DEF_ETAPAS.slice(1, -1);
    ['Roteiro', 'Pronto'].forEach(function (k) { if (ordem.indexOf(k) < 0) ordem.push(k); });
    c.etapa_ordem = ['Ideia'].concat(ordem, ['Postado']);
    c.etapa_ordem.forEach(function (e) { c.etapas[e] = Object.assign({ n: e, c: DEF_ETAPA_COR[e] || 'gray' }, c.etapas[e] || {}); });
    c.cores = c.cores || {};
    c.cores = obj(c.cores);
    Object.keys(COR_MAPS).forEach(function (k) { c.cores[k] = obj(c.cores[k]); });
    c.nomes = Object.assign({}, DEF_NOMES, c.nomes || {});
    if (c.nomes.agendamentos === 'Agendamentos') c.nomes.agendamentos = DEF_NOMES.agendamentos; // nome padrão antigo
    c.ctas = obj(c.ctas);
    c.metricas = arr(c.metricas).length ? c.metricas : DEF_METRICAS.map(function (m) { return { k: m[0], n: m[1] }; });
    // Painel novo (1.26): quem tinha a ordem antiga recebe a nova; dois blocos repetidos ficam desligados.
    if (arr(c.fin_blocos).indexOf('rosca') < 0) { c.fin_blocos = []; c.fin_off = arr(c.fin_off).filter(function (k) { return k !== 'composicao' && k !== 'lucro'; }).concat(['composicao', 'lucro']); }
    c.fin_blocos = arr(c.fin_blocos).filter(function (k) { return FIN_BLOCOS[k]; });
    FIN_ORDEM.forEach(function (k, i) { if (c.fin_blocos.indexOf(k) < 0) c.fin_blocos.splice(i ? c.fin_blocos.indexOf(FIN_ORDEM[i - 1]) + 1 : 0, 0, k); }); // bloco novo entra no lugar padrão
    c.fin_off = arr(c.fin_off);
    c.fin_blocos = c.fin_blocos.filter(function (k) { return !finRepete(c, k); }).concat(c.fin_blocos.filter(function (k) { return finRepete(c, k); }));
    return c;
  }
  /** Blocos que repetem outro do painel (o lucro já está em Receitas e despesas; fixas e variáveis, na DRE): só aparecem para quem deixou ligado. */
  function finRepete(c, k) { return (k === 'composicao' || k === 'lucro') && c.fin_off.indexOf(k) >= 0; }
  function applyMore() {
    var st = S.settings || {}, c = normCustom(st.custom), L = st.listas || {};
    ETAPAS.length = 0;
    c.etapa_ordem.forEach(function (e) {
      ETAPAS.push(e);
      ETAPA_NOME[e] = String(c.etapas[e].n || e).trim() || e;
      ETAPA_COR[e] = corOk(c.etapas[e].c) ? c.etapas[e].c : (DEF_ETAPA_COR[e] || 'gray');
    });
    Object.keys(COR_MAPS).forEach(function (k) {
      var m = COR_MAPS[k], cc = c.cores[k] || {};
      Object.assign(m, DEF_COR_MAPS[k]);
      Object.keys(cc).forEach(function (t) { if (corOk(cc[t])) m[t] = cc[t]; });
    });
    TIPOS_GANCHO = arr(L.tipos_gancho).length ? L.tipos_gancho.slice() : DEF_TIPOS.slice();
    TIPOS_GANCHO.forEach(function (x, i) { if (!TIPO_COR[x]) TIPO_COR[x] = CORES[(i + 1) % CORES.length]; });
    FORMAS = arr(L.formas).length ? L.formas.slice() : DEF_FORMAS.slice();
    Object.keys(CTAS).forEach(function (k) { delete CTAS[k]; });
    Object.keys(DEF_CTAS).forEach(function (k) { CTAS[k] = DEF_CTAS[k].slice(); });
    Object.keys(c.ctas).forEach(function (k) { if (arr(c.ctas[k]).length) CTAS[k] = c.ctas[k].slice(); });
    METRICAS = c.metricas.map(function (m) { return [m.k, m.n || m.k]; }).filter(function (m) { return m[0]; });
    DEF_METRICAS.forEach(function (m) { if (!METRICAS.some(function (x) { return x[0] === m[0]; })) METRICAS.push(m.slice()); });
    NOMES = Object.assign({}, DEF_NOMES);
    NOMES_CUSTOM = {};
    Object.keys(c.nomes).forEach(function (k) { var v = String(c.nomes[k] || '').trim(); if (v) { NOMES[k] = v; if (v !== DEF_NOMES[k]) NOMES_CUSTOM[k] = v; } });
    MOD_ALL.forEach(function (m) {
      m.t = NOMES['m:' + m.k] || m.t;
      m.pages.forEach(function (p) { p.t = NOMES[p.k] || p.t; });
    });
    Object.keys(PAGES).forEach(function (k) { PAGES[k][0] = NOMES_CUSTOM[k] || NOMES_CUSTOM['m:' + k] || PAGES_DEF[k][0]; });
  }

  /** Painel financeiro em blocos, na ordem escolhida. */
  function finBlocks(pieces) {
    var c = normCustom(customCfg());
    return '<div class="home-grid fin-grid">' + c.fin_blocos.filter(function (k) { return c.fin_off.indexOf(k) < 0 && pieces[k]; }).map(function (k) {
      var html = String(pieces[k]).replace(/class="card section"/g, 'class="card"').replace(/class="card fin-chart"/, 'class="card fin-chart"');
      return '<div class="hb' + (FIN_BLOCOS[k][2] ? ' hb-wide' : '') + '" data-b="' + k + '">' + html + '</div>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Seções de Configurações                                              */
  /* ------------------------------------------------------------------ */
  function corBtn(act, attrs, cor) {
    return '<button type="button" class="cor-dot c-' + esc(cor || 'gray') + '" data-act="' + act + '" ' + attrs + ' title="Trocar cor (' + (COR_NOME[cor] || 'cor') + ')" aria-label="Trocar cor"></button>';
  }
  function nextCor(cor) { return CORES[(CORES.indexOf(cor) + 1) % CORES.length]; }
  function cfgEtapas() {
    var c = UI.draft.c, o = c.etapa_ordem;
    return '<p class="small muted"><b>Ideia</b> é sempre a primeira e <b>Postado</b> a última. <b>Roteiro</b> e <b>Pronto</b> não saem porque têm automações. Os posts de uma etapa excluída vão para a etapa anterior.</p><div class="etapa-ed" data-sort="etapas">' +
      o.map(function (e, i) {
        var fixo = e === 'Ideia' || e === 'Postado';
        return '<div class="etapa-row"' + (fixo ? '' : ' data-sort-item') + '><span class="tiny muted etapa-n">' + (i + 1) + '</span>' +
          '<input type="color" class="cor-pick" value="' + corHex(c.etapas[e].c) + '" data-etapa-cor="' + esc(e) + '" aria-label="Cor da etapa">' +
          '<input type="text" data-bind="c.etapas.' + esc(e) + '.n" value="' + esc(c.etapas[e].n) + '" aria-label="Nome da etapa" maxlength="30">' +
          '<span class="etapa-acoes">' + (fixo ? '' : '<span class="order-grip" aria-hidden="true">' + icon('menu') + '</span>') +
          (ETAPA_FIXA[e] ? '<span class="btn-icon btn-sm" title="Não pode ser excluída"></span>' : '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="c-etapa-del" data-e="' + esc(e) + '" aria-label="Excluir">' + icon('trash') + '</button>') + '</span></div>';
      }).join('') + '</div><div class="tag-add" style="margin-top:10px"><input type="text" id="etapa-nova" placeholder="Nova etapa (ex.: Aprovação)" maxlength="30"><button type="button" class="btn btn-sm" data-act="c-etapa-add">' + icon('plus') + 'Adicionar</button></div>';
  }
  ACT['c-etapa-del'] = function (el) {
    var e = el.getAttribute('data-e'), o = UI.draft.c.etapa_ordem;
    var n = S.conteudos.filter(function (c) { return c.etapa === e; }).length;
    if (!confirm('Excluir a etapa “' + UI.draft.c.etapas[e].n + '”?' + (n ? ' ' + n + ' post(s) vão para a etapa anterior.' : ''))) return;
    o.splice(o.indexOf(e), 1); markDirty(); renderView();
  };
  ACT['c-etapa-add'] = function () {
    var nome = String(($('#etapa-nova') || {}).value || '').trim().slice(0, 30);
    if (!nome) { toast('Escreva o nome da etapa.', true); return; }
    var c = UI.draft.c, k = 'e-' + slugify(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
    if (c.etapa_ordem.indexOf(k) >= 0 || k === 'e-') k += '-' + Date.now().toString(36).slice(-4);
    c.etapas[k] = { n: nome, c: '#5B35A6' };
    c.etapa_ordem.splice(c.etapa_ordem.length - 1, 0, k); // antes de Postado
    markDirty(); renderView();
  };
  document.addEventListener('input', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-etapa-cor');
    if (k && UI.draft && UI.draft.c) { UI.draft.c.etapas[k].c = e.target.value; markDirty(); }
  });
  /** Etapas excluídas: os posts delas vão para a etapa anterior (na ordem antiga) que continua existindo. */
  function moverEtapasExcluidas(antes) {
    var jobs = [];
    S.conteudos.forEach(function (c) {
      if (ETAPAS.indexOf(c.etapa || 'Ideia') >= 0) return;
      var i = antes.indexOf(c.etapa), dest = 'Ideia';
      for (var j = i - 1; j >= 0; j--) { if (ETAPAS.indexOf(antes[j]) >= 0) { dest = antes[j]; break; } }
      jobs.push(function () { return api('PUT', 'conteudos/' + c.id, { etapa: dest }).then(function (s) { Object.assign(c, s); }); });
    });
    return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return jobs.length; });
  }

  function cfgNomes() {
    var n = UI.draft.c.nomes;
    var f = function (k, label) { return '<div class="field"><label for="nm-' + k.replace(/\W/g, '') + '">' + esc(label) + '</label><input id="nm-' + k.replace(/\W/g, '') + '" type="text" maxlength="40" data-bind="c.nomes.' + k + '" value="' + esc(n[k]) + '" placeholder="' + esc(DEF_NOMES[k]) + '"></div>'; };
    var so = function (k) { return '<input type="text" maxlength="40" data-bind="c.nomes.' + k + '" value="' + esc(n[k]) + '" placeholder="' + esc(DEF_NOMES[k]) + '" aria-label="' + esc(DEF_NOMES[k]) + '" title="Nome padrão: ' + esc(DEF_NOMES[k]) + '">'; };
    // Uma linha por grupo do menu: o nome do grupo em destaque e as páginas dele, sem repetir o nome de cada uma.
    return '<div class="form-grid">' + f('subtitulo', 'Texto abaixo da marca') + f('saudacao', 'Saudação no Início') + '</div>' +
      '<div class="nomes-g"><div class="nomes-p">' + so('inicio') + so('agenda') + '</div></div>' +
      MOD_ALL.filter(function (m) { return DEF_NOMES['m:' + m.k]; }).map(function (m) {
        return '<div class="nomes-g"><div class="field">' + so('m:' + m.k) + '</div><div class="nomes-p">' + m.pages.filter(function (p) { return DEF_NOMES[p.k]; }).map(function (p) { return so(p.k); }).join('') + '</div></div>';
      }).join('') +
      '<button class="btn btn-sm" data-act="c-nomes-reset" style="margin-top:14px">Voltar aos nomes padrão</button>';
  }
  ACT['c-nomes-reset'] = function () { UI.draft.c.nomes = Object.assign({}, DEF_NOMES); markDirty(); renderView(); };

  function cfgMetricas() {
    var ms = UI.draft.c.metricas;
    var core = DEF_METRICAS.map(function (m) { return m[0]; });
    return '<div class="etapa-ed">' +
      ms.map(function (m, i) {
        return '<div class="etapa-row"><input type="text" data-bind="c.metricas.' + i + '.n" value="' + esc(m.n) + '" maxlength="40" aria-label="Nome da métrica">' +
          (core.indexOf(m.k) < 0 ? '<button type="button" class="btn btn-sm btn-ghost btn-icon" data-act="c-met-del" data-i="' + i + '" aria-label="Remover">' + icon('x') + '</button>' : '') + '</div>';
      }).join('') + '</div><div class="tag-add" style="margin-top:8px"><input type="text" id="met-new" placeholder="Nova métrica (ex.: Alcance)"><button type="button" class="btn btn-sm" data-act="c-met-add">' + icon('plus') + 'Adicionar</button></div>';
  }
  ACT['c-met-add'] = function () {
    var i = $('#met-new'), v = String(i && i.value || '').trim().slice(0, 40);
    if (!v) { toast('Escreva o nome da métrica.', true); return; }
    var k = slugify(v).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'm' + Date.now();
    if (UI.draft.c.metricas.some(function (m) { return m.k === k; })) { toast('Já existe.', true); return; }
    UI.draft.c.metricas.push({ k: k, n: v }); markDirty(); renderView();
  };
  ACT['c-met-del'] = function (el) { if (!confirm('Remover esta métrica? Os números já anotados ficam guardados.')) return; UI.draft.c.metricas.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };

  function cfgCtas() {
    var c = UI.draft.c.ctas;
    return '<p class="small muted">Frases sugeridas na seção Roteiro, conforme o objetivo do post. Uma por linha.</p><div class="form-grid">' +
      OBJETIVOS.map(function (o) {
        var v = arr(c[o]).length ? c[o] : arr(DEF_CTAS[o]);
        return '<div class="field"><label>' + esc(o) + '</label><textarea rows="3" data-cta="' + esc(o) + '">' + esc(v.join('\n')) + '</textarea></div>';
      }).join('') + '</div>';
  }
  document.addEventListener('input', function (e) {
    var o = e.target && e.target.getAttribute && e.target.getAttribute('data-cta');
    if (o && UI.draft && UI.draft.c) { UI.draft.c.ctas[o] = linesOf(e.target.value); markDirty(); }
  });

  function cfgFinBlocos() {
    var c = UI.draft.c;
    return '<div class="order-list" data-sort="c-fin">' +
      c.fin_blocos.map(function (k, i) { return finRepete(c, k) ? '' : moveRow('c-fin-move', i, c.fin_blocos.length, FIN_BLOCOS[k][0], FIN_BLOCOS[k][1], c.fin_off.indexOf(k) < 0, 'c-fin-on'); }).join('') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-act') === 'c-fin-on' && UI.draft && UI.draft.c) {
      toggleIn(UI.draft.c.fin_off, UI.draft.c.fin_blocos[+el.getAttribute('data-i')]); markDirty(); renderView();
    }
  });

  /** Cor de cada etiqueta, no editor de etiquetas. */
  function tagCor(g, t) {
    var m = UI.draft.c.cores[g] || {};
    return m[t] || (COR_MAPS[g] && COR_MAPS[g][t]) || 'gray';
  }
  ACT['tag-cor'] = function (el) {
    var g = el.getAttribute('data-g'), t = UI.draft.tags[g][+el.getAttribute('data-i')];
    UI.draft.c.cores[g] = UI.draft.c.cores[g] || {};
    UI.draft.c.cores[g][t] = nextCor(tagCor(g, t));
    markDirty(); renderView();
  };

  /* ------------------------------------------------------------------ */
  /* Voltar das Configurações para onde estava                           */
  /* ------------------------------------------------------------------ */

  function cfgBackBar(r) {
    var b = r.q.back;
    if (!b || b.indexOf('#/') !== 0) return '';
    return '<div class="cfg-back"><button class="btn btn-sm" data-act="cfg-back">' + icon('back') + 'Voltar para onde eu estava</button><span class="tiny muted">As mudanças salvas já valem lá.</span></div>';
  }
  ACT['cfg-back'] = function () {
    var b = UI.route.q.back;
    if (UI.dirty) {
      if (!confirm('Salvar as alterações antes de voltar?')) { UI.dirty = false; go(b); return; }
      UI._afterSave = b; var sb = $('[data-act=save-cfg]'); if (sb) ACT['save-cfg'](sb); return;
    }
    go(b);
  };
