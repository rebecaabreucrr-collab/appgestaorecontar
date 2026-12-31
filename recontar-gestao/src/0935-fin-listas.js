  /* ------------------------------------------------------------------ */
  /* Financeiro: listas dos menus suspensos                               */
  /* Categorias, clientes, fornecedores, sócios e formas se criam, tiram, */
  /* colorem e ordenam no próprio menu. Tipo e situação são fixos porque  */
  /* mudam as contas.                                                     */
  /* ------------------------------------------------------------------ */
  var FIN_CAT_COR = { receita: 'green', fixa: 'orange', variavel: 'yellow', investimento: 'blue', socio: 'purple' };
  Object.keys(FIN_CAT_COR).forEach(function (g) {
    OPC_PADRAO['fi.cat.' + g] = function () { return finCfg().categorias[g].map(function (t) { return { t: t, c: FIN_CAT_COR[g] }; }); };
  });
  function nomesPadrao(kind, cor) { return function () { return nomesDe(kind).map(function (t) { return { t: t, c: cor }; }); }; }
  OPC_PADRAO['fi.cliente'] = nomesPadrao('cliente', 'blue');
  OPC_PADRAO['fi.fornecedor'] = nomesPadrao('fornecedor', 'orange');
  OPC_PADRAO['fi.socio'] = nomesPadrao('socio', 'purple');
  OPC_PADRAO['fi.forma'] = function () { return FORMAS.map(function (t) { return { t: t, c: 'gray' }; }); };

  // Listas fixas: [[valor, nome, cor]]
  function listaFixa(id, itens) {
    var get = typeof itens === 'function' ? itens : function () { return itens; };
    OPC_ADAPT[id] = { fixa: true, get: function () { return get().map(function (x) { return { t: x[0], c: x[2] || 'gray' }; }); }, set: function () { return Promise.resolve(); } };
    OPC_NOME[id] = function (t) { var o = get().filter(function (x) { return x[0] === t; })[0]; return o ? o[1] : t; };
  }
  var FIN_TIPO_COR = { receita: 'green', despesa: 'red', investimento: 'blue', aporte: 'purple', retirada: 'pink' };
  function tiposLista(quais) { return quais.map(function (k) { return [k, FIN_TIPO_NOME[k], FIN_TIPO_COR[k]]; }); }
  listaFixa('fi.tipo', tiposLista(['receita', 'despesa', 'investimento', 'aporte', 'retirada']));
  listaFixa('fi.tipo.entra', tiposLista(['receita', 'aporte']));
  listaFixa('fi.tipo.sai', tiposLista(['despesa', 'investimento', 'retirada']));
  listaFixa('fi.nat', [['fixa', 'Fixa (todo mês)', 'orange'], ['variavel', 'Variável', 'yellow']]);
  listaFixa('fi.status.entra', [['pago', 'Recebido', 'green'], ['pendente', 'A receber', 'orange']]);
  listaFixa('fi.status.sai', [['pago', 'Pago', 'green'], ['pendente', 'A pagar', 'orange']]);
  listaFixa('fi.rep', [['0', 'Não repetir']].concat([2, 3, 6, 12, 24].map(function (n) { return [String(n), 'Todo mês, por ' + n + ' meses', 'blue']; })));

  // Filtros
  function finAnos() {
    var a = new Date().getFullYear(), o = {}; o[a] = o[a - 1] = 1;
    lancs().forEach(function (l) { [l.data, l.pago_em].forEach(function (d) { if (d) o[d.slice(0, 4)] = 1; }); });
    return Object.keys(o).sort().reverse().map(function (y) { return [y, y]; });
  }
  listaFixa('ff.ano', finAnos);
  listaFixa('ff.anot', function () { return [['todos', 'Todos']].concat(finAnos()); });
  listaFixa('ff.per', [['ano', 'Ano todo']].concat([1, 2, 3, 4].map(function (n) { return ['t' + n, n + 'º trimestre']; }), MESES.map(function (m, i) { return [pad(i + 1), m.charAt(0).toUpperCase() + m.slice(1)]; })));
  // "O que eu gostei" também é menu suspenso; a lista fica nas configurações.
  OPC_ADAPT['ref.gostei'] = { tirar: true, get: function () { return gosteiList().map(function (t) { return { t: t, c: 'pink' }; }); }, set: function (list) {
    var antes = gosteiList().slice(), n = list.map(function (o) { return o.t; });
    return api('POST', 'settings', { listas_patch: { gostei: n }, listas_base: { gostei: antes } }).then(function (st) { S.settings = st; }, fail);
  } };
  // Central de tarefas
  listaFixa('tf.mes', function () { return CP_MESES.map(function (m, i) { return [pad(i + 1), m]; }); });
  listaFixa('tf.ano', function () {
    var h = new Date(), o = {}; o[h.getFullYear()] = 1; if (h.getMonth() > 10) o[h.getFullYear() + 1] = 1; // em dezembro já dá para abrir o ano que vem
    S.controles.forEach(function (c) { if (c.ano) o[c.ano] = 1; }); S.compromissos.forEach(function (c) { o[cpQuando(c).slice(0, 4)] = 1; });
    [UI.tar.ano, UI.cp.ano, UI.ctlF.ano].forEach(function (a) { if (a) o[a] = 1; });
    return Object.keys(o).sort().reverse().map(function (a) { return [a, a]; });
  });
  listaFixa('tf.por', function () { return [['atividade', 'Atividade'], ['empresa', 'Empresa']]; });
  listaFixa('tf.setor', function () { return tfSetores().map(function (s) { return [s.k, s.t]; }); });
  listaFixa('cpf.setor', function () { return opcoes('cp.setores').map(function (o) { return [o.t, o.t]; }); });
  listaFixa('ff.tipo', [['receita', 'Receitas'], ['despesa', 'Despesas'], ['fixa', 'Despesas fixas'], ['variavel', 'Despesas variáveis']]);
  listaFixa('ff.mov', [['aporte', 'Aportes'], ['retirada', 'Retiradas']]);
  listaFixa('ff.status', [['pago', 'Pago ou recebido'], ['pendente', 'Em aberto'], ['vencido', 'Vencido']]);
  /** Opções de um filtro: o que está na lista mais o que já foi usado nos lançamentos. */
  function opcoesFiltro(listas, campo, tipos, sem) {
    return function () {
      var out = [], tem = {}, add = function (t) { if (t && !tem[t]) { tem[t] = 1; out.push([t, t]); } };
      listas().forEach(function (id) { opcoes(id).forEach(function (o) { add(o.t); }); });
      lancs().forEach(function (l) { if (tipos.indexOf(l.tipo) >= 0) add(l[campo]); });
      return (sem ? [['__sem', sem]] : []).concat(out);
    };
  }
  listaFixa('ff.cat', opcoesFiltro(function () {
    var t = UI.lan.tipo;
    return t === 'receita' ? ['fi.cat.receita'] : t === 'fixa' || t === 'variavel' ? ['fi.cat.' + t] : t === 'despesa' ? ['fi.cat.fixa', 'fi.cat.variavel'] : ['fi.cat.receita', 'fi.cat.fixa', 'fi.cat.variavel'];
  }, 'categoria', [], 'A classificar'));
  listaFixa('ff.catinv', opcoesFiltro(function () { return ['fi.cat.investimento']; }, 'categoria', ['investimento']));
  listaFixa('ff.cliente', opcoesFiltro(function () { return ['fi.cliente']; }, 'cliente', ['receita']));
  listaFixa('ff.fornecedor', opcoesFiltro(function () { return ['fi.fornecedor']; }, 'cliente', ['despesa', 'investimento']));
  listaFixa('ff.socio', opcoesFiltro(function () { return ['fi.socio']; }, 'cliente', ['aporte', 'retirada']));
  listaFixa('ff.forma', opcoesFiltro(function () { return ['fi.forma']; }, 'forma', ['receita', 'despesa']));
  listaFixa('ff.mes', function () {
    var ks = {}, k = ym(new Date()); lancs().forEach(function (l) { if (l.data) ks[l.data.slice(0, 7)] = 1; }); ks[k] = 1;
    if (UI.exp) { ks[UI.exp.de] = 1; ks[UI.exp.ate] = 1; }
    return Object.keys(ks).sort().reverse().map(function (x) { return [x, ymLabel(x, true)]; });
  });

  /** Quem está do outro lado: cliente só em receita, fornecedor em despesa e investimento, sócio em aporte e retirada. */
  function nomeTipo(tipo) { return tipo === 'receita' ? 'cliente' : tipo === 'aporte' || tipo === 'retirada' ? 'socio' : 'fornecedor'; }
  function catGrupo(l) { return l.tipo === 'despesa' ? natureza(l) || 'variavel' : l.tipo === 'aporte' || l.tipo === 'retirada' ? 'socio' : l.tipo; }
  function listaCat(l) { return 'fi.cat.' + catGrupo(l); }
  function listaStatus(l) { return 'fi.status.' + (sinal(l) > 0 ? 'entra' : 'sai'); }

  /** O que muda junto quando o tipo, a natureza ou a situação de um lançamento mudam. "antes" ainda tem o nome e a categoria antigos. */
  function lancJunto(l, k, v, tipoAntes) {
    var o = {};
    if (k === 'tipo') {
      o.natureza = v === 'despesa' ? 'variavel' : '';
      if (nomeTipo(v) !== nomeTipo(tipoAntes)) o.cliente = '';
    }
    if (k === 'tipo' || k === 'natureza') {
      var g = catGrupo(Object.assign({}, l, o));
      if (l.categoria && !opcoes('fi.cat.' + g).some(function (c) { return c.t === l.categoria; })) o.categoria = '';
      var cat = o.categoria === undefined ? l.categoria : o.categoria;
      if (v === 'aporte' && !cat) o.categoria = 'Aporte de capital';
      if (v === 'retirada' && !cat) o.categoria = 'Distribuição de lucros';
    }
    if (k === 'status') o.pago_em = v === 'pendente' ? '' : todayISO();
    return o;
  }
  // Direto na tabela
  DD_JUNTO.lancamentos = function (l, k, v, antes) {
    var o = lancJunto(l, k, v, k === 'tipo' ? antes : l.tipo);
    if (k === 'status' && v === 'pago') toast('Marcado com a data de hoje. Para mudar, abra o lançamento.');
    if (k === 'tipo' && (v === 'aporte' || v === 'retirada')) toast('Foi para a aba Aportes e retiradas.');
    if (k === 'tipo' && v === 'investimento') toast('Foi para a aba Investimentos.');
    return o;
  };
  // Na janela de lançamento
  DD_RASCUNHO['~lanc'] = function (k, v, antes) {
    var d = UI.draft;
    if (k === 'extras') return;
    Object.assign(d, lancJunto(d, k, v, k === 'tipo' ? antes : d.tipo));
    if (k === 'status') { d._igual = !d.id; if (d._igual) d.pago_em = v === 'pago' ? d.data : ''; }
    if (k === 'tipo' || k === 'natureza' || k === 'status') refreshLancForm();
  };
  FILTRO_MUDOU.lan = function (k, v) {
    var F = UI.lan;
    F.max = LANC_MAX;
    if (k === 'tipo') { F.cat = ''; if (v === 'receita') F.fornecedor = ''; else if (v) F.cliente = ''; }
    if (k === 'cliente' && v) F.fornecedor = '';
    if (k === 'fornecedor' && v) F.cliente = '';
  };
  /** Nomes que vieram do extrato entram na lista do menu, para escolher da próxima vez. */
  function guardarNomes(items) {
    var c = (S.settings.custom || {}).opcoes || {};
    return ['cliente', 'fornecedor', 'socio'].reduce(function (p, k) {
      return p.then(function () {
        var id = 'fi.' + k; if (!arr(c[id]).length) return null; // sem lista gravada, os nomes usados já aparecem sozinhos
        var ops = opcoes(id).slice(), n = ops.length;
        items.forEach(function (l) { if (l.cliente && nomeTipo(l.tipo) === k && !ops.some(function (o) { return o.t.toLowerCase() === l.cliente.toLowerCase(); })) ops.push({ t: l.cliente, c: 'gray' }); });
        return ops.length > n ? opcSalvar(id, ops) : null;
      });
    }, Promise.resolve());
  }
