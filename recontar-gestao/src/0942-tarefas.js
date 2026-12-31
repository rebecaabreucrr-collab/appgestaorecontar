  /* ================================================================== */
  /* Central de tarefas: visão geral do Controle de atividades de cada    */
  /* setor e das tarefas do Escritório, só do mês e ano escolhidos.       */
  /* ================================================================== */
  var TF_HOJE = new Date();
  UI.tar = { ano: String(TF_HOJE.getFullYear()), mes: pad(TF_HOJE.getMonth() + 1), setor: '', busca: '', ver: 'falta', max: 30 };

  /**
   * Em que pé está uma atividade do controle:
   * 'na' não se aplica, 'fazer' falta fazer, 'pronto' feito mas falta enviar, 'feito' enviado ou concluído.
   */
  function ctlEstado(col, v) {
    v = String(v || '').trim().toUpperCase();
    if (!col.o || col.fixo || /^_+$|^SUSPENS|^SÓ |^NÃO ENVIO$|^NÃO SE APLICA|^N\/A$/.test(v)) return 'na';
    if (!v || /^(NÃO|NAO|AINDA|FALTA|PENDENTE|A FAZER|AGUARD|EM ANDAMENTO)/.test(v)) return 'fazer';
    if (/^(EMITID|FEIT)/.test(v) && col.o.some(function (o) { return /^ENVIAD/i.test(o); })) return 'pronto';
    return 'feito';
  }
  function tfSetores() { return PI_SETORES.filter(function (s) { return podeVer('processos/' + s); }).map(function (k) { return { k: k, t: pgByChave(k).titulo }; }); }
  /** Só o que é do mês e ano escolhidos. item: {tipo, setores, emp, t, e (estado), atraso, mes, ...} */
  function tfItens(ano, mes) {
    var chave = ano + '-' + mes, agora = ym(new Date()), hoje = todayISO(), out = [];
    S.controles.forEach(function (l) {
      var cols = CTL_COLS[l.setor] && ctlCols(l.setor);
      if (!cols || l.ano + '-' + pad(l.mes) !== chave || !podeVer('processos/' + l.setor)) return;
      cols.forEach(function (c) {
        var v = (l.valores || {})[c.k] || '', e = ctlEstado(c, v);
        if (e !== 'na') out.push({ tipo: 'ctl', id: l.id, col: c, setores: [l.setor], emp: l.empresa, t: c.t, v: v, e: e, atraso: e === 'fazer' && chave < agora, mes: chave });
      });
    });
    if (podeVer('compromissos')) S.compromissos.forEach(function (c) {
      if (cpQuando(c) !== chave) return;
      var e = cpStatus(c) === 'Concluído' ? 'feito' : 'fazer';
      out.push({ tipo: 'cp', id: c.id, c: c, setores: ['escritorio'], emp: '', t: c.servico || 'Sem título', e: e, atraso: e === 'fazer' && (c.prazo ? c.prazo < hoje : chave < agora), mes: chave });
    });
    return out;
  }
  /** Cada tarefa conta uma vez: a fazer, atrasada, pronta ou feita. */
  function tfConta(l) {
    var n = { total: l.length, fazer: 0, pronto: 0, feito: 0, atraso: 0 };
    l.forEach(function (i) { n[i.atraso ? 'atraso' : i.e]++; });
    n.pct = n.total ? Math.round(100 * n.feito / n.total) : 0;
    return n;
  }
  function tfAnel(p) {
    var a = 2 * Math.PI * Math.min(.9999, p / 100);
    return '<svg class="tf-anel" viewBox="0 0 64 64" role="img" aria-label="' + p + '% concluído"><circle cx="32" cy="32" r="27" class="anel-f"/>' + (p > 0 ? '<path class="anel-v" d="' + arco(32, 32, 27, 0, a) + '"/>' : '') + '<text x="32" y="37" text-anchor="middle">' + p + '%</text></svg>';
  }
  function tfBarra(n) {
    var p = function (c, v) { return v ? '<span class="' + c + '" style="flex:' + v + '"></span>' : ''; };
    return '<div class="tf-barra" role="img" aria-label="' + n.feito + ' concluídas, ' + n.pronto + ' prontas para enviar, ' + n.fazer + ' a fazer, ' + n.atraso + ' atrasadas">' + p('ok', n.feito) + p('pr', n.pronto) + p('at', n.atraso) + p('fz', n.fazer) + '</div>';
  }
  /** Resumo do Início, no mesmo jeito do financeiro. */
  function tarefasResumo() {
    var h = new Date(), n = tfConta(tfItens(String(h.getFullYear()), pad(h.getMonth() + 1)));
    var ir = function (v, r, x, sub, cls) { return '<a class="ind' + (cls ? ' ' + cls : '') + '" href="#/tarefas?ver=' + v + '"><span>' + r + '</span><b>' + x + '</b><small>' + sub + '</small></a>'; };
    return blk('Tarefas de ' + MESES[h.getMonth()], '<a class="btn btn-sm btn-ghost" href="#/tarefas">Abrir</a>', n.total ? '<div class="ind-grid">' +
      ir('falta', 'A fazer', n.fazer, 'em todos os setores') + ir('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', n.atraso ? 'ruim' : '') + ir('pronto', 'Prontas', n.pronto, 'falta enviar') + ir('feito', 'Enviadas ou concluídas', n.feito, n.pct + '% do mês') + '</div>' +
      '<div class="progress"><span style="width:' + n.pct + '%"></span></div>' : '<p class="muted small" style="margin:0">Nenhuma tarefa neste mês ainda. <a href="#/tarefas">Abrir a central</a></p>');
  }

  var SETOR_COR = { fiscal: 'blue', dp: 'purple', contabil: 'green', societario: 'orange', escritorio: 'yellow' };
  function setorChip(k) { return chip(pgByChave(k).titulo, SETOR_COR[k] || 'gray'); }
  /** Bolinha de marcar: vazia, laranja (falta enviar) ou verde (feito). */
  function ckBola(e, atr, nome) { return '<button type="button" class="ck-o e-' + e + '" ' + atr + ' role="checkbox" aria-checked="' + (e === 'feito' ? 'true' : e === 'pronto' ? 'mixed' : 'false') + '" aria-label="' + esc(nome) + '"><i>' + (e === 'feito' ? icon('check') : e === 'pronto' ? icon('next') : '') + '</i></button>'; }

  /* As opções de cada atividade são um menu suspenso como os outros: criar, cor, tirar e ordem no próprio menu. */
  function ctlOpc(setor, k) {
    var id = 'ctl.' + setor + '.' + k; if (OPC_ADAPT[id]) return id;
    var col = function (l) { return l.filter(function (c) { return c.k === k; })[0] || { o: [] }; };
    OPC_NOME[id] = function (t) { return /^_+$/.test(t) ? 'Não se aplica' : t; };
    OPC_ADAPT[id] = {
      get: function () { var c = col(ctlCols(setor)); return arr(c.o).map(function (t) { return { t: t, c: (c.cor && c.cor[t]) || CTL_COR[t] || 'gray' }; }); },
      set: function (list) {
        var cols = clone(ctlCols(setor)), c = col(cols); c.o = list.map(function (x) { return x.t; }); c.cor = {}; list.forEach(function (x) { c.cor[x.t] = x.c; });
        return salvarCustom('ctl_cols', setor, cols, ctlCols(setor)).catch(fail);
      }
    };
    return id;
  }
  DD_ALVO.ctl = { item: function (id) { return Object.assign({}, (byId(S.controles, id) || {}).valores, { _id: id }); }, mudou: function (it, k, v) { ctlPoe(it._id, k, v); } };
  function ctlDd(l, c, some) { // some: sem aparecer (o cartão do quadro abre o menu)
    var i = ctlCols(l.setor).map(function (x) { return x.k; }).indexOf(c.k);
    return ddBtn(ctlOpc(l.setor, c.k), (l.valores || {})[c.k] || '', false, 'data-alvo="ctl" data-id="' + l.id + '" data-k="' + esc(c.k) + '" data-vazio="' + (c.fixo ? 'Deixar em branco' : 'A fazer') + '" data-ed="' + l.setor + '|' + i + '" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"' + (some ? ' hidden' : ''))
      .replace('<span class="dd-vazio">—</span>', '<span class="dd-vazio">' + (c.fixo ? '—' : 'A fazer') + '</span>');
  }
  function ctlPoe(id, k, v) { var l = byId(S.controles, id); if (!l) return; var p = ctlSalvar(l, k, v); renderView(); return p; }
  /** O que gravar para a atividade ficar "a fazer", "falta enviar" ou "feita", usando as opções dela. */
  function ctlValor(c, e) {
    if (e === 'fazer') return '';
    var l = arr(c.o).filter(function (o) { return ctlEstado(c, o) === e; });
    return l.filter(function (o) { return /^(ENVIAD|RECEBID|FEIT|EMITID|SIM|CONCLU)/i.test(o); })[0] || l.filter(function (o) { return !/^SEM MOV/i.test(o); })[0] || l[0] || (e === 'feito' ? 'FEITO' : null);
  }
  var CK_ANTES = {}; // desmarcar devolve o que estava antes
  ACT['ctl-ok'] = function (el) {
    var id = el.getAttribute('data-id'), k = el.getAttribute('data-k'), l = byId(S.controles, id), c = l && ctlCols(l.setor).filter(function (x) { return x.k === k; })[0]; if (!c) return;
    var v = (l.valores || {})[k] || '', ch = id + k;
    if (ctlEstado(c, v) === 'feito') { ctlPoe(id, k, CK_ANTES[ch] || ''); return; }
    CK_ANTES[ch] = v; ctlPoe(id, k, ctlValor(c, 'feito'));
  };
  ACT['cp-ok'] = function (el) {
    var id = el.getAttribute('data-id'), c = byId(S.compromissos, id); if (!c) return;
    if (cpStatus(c) !== 'Concluído') { CK_ANTES['cp' + id] = cpStatus(c); cpMover(id, 'Concluído'); }
    else cpMover(id, CK_ANTES['cp' + id] || cpStatusList().filter(function (s) { return s !== 'Concluído'; })[0]);
  };

  function tfAtraso(i) { return i.atraso ? (i.tipo === 'cp' && i.c.prazo ? 'Venceu ' + fmtDateShort(i.c.prazo) : 'Atrasada') : ''; }
  function tfLinha(i) {
    var cp = i.tipo === 'cp', at = tfAtraso(i), sub = '<small>' + esc(cp ? (i.c.prazo && !at ? 'Prazo ' + fmtDateShort(i.c.prazo) : '') : pgByChave(i.setores[0]).titulo) + (at ? ' <em>' + at + '</em>' : '') + '</small>';
    if (!cp) return '<div class="ck-l e-' + i.e + '">' + ckBola(i.e, 'data-act="ctl-ok" data-id="' + i.id + '" data-k="' + esc(i.col.k) + '"', i.t + ' de ' + i.emp) + '<span class="ck-t" data-act="ctl-ok" data-id="' + i.id + '" data-k="' + esc(i.col.k) + '">' + esc(i.t) + sub + '</span>' + ctlDd(byId(S.controles, i.id), i.col) + '</div>';
    return '<div class="ck-l e-' + i.e + '">' + ckBola(i.e, 'data-act="cp-ok" data-id="' + i.id + '"', i.t) + '<span class="ck-t" data-act="cp-edit" data-id="' + i.id + '">' + esc(i.t) + sub + '</span>' + ddBtn('cp.status', cpStatus(i.c), false, 'data-ent="compromissos" data-id="' + i.id + '" data-k="status" data-cheio="1"') + '</div>';
  }

  /* Quadro: cartão com a atividade e, embaixo, a empresa e o setor. Arrastar muda a etapa; tocar abre as opções. */
  var TF_COL = [['fazer', 'A fazer', 'gray'], ['pronto', 'Falta enviar', 'orange'], ['feito', 'Feito', 'green']];
  UI.tfMais = {};
  function tfTemEnvio(i) { return i.tipo === 'ctl' && ctlValor(i.col, 'pronto'); }
  function tfQuadro(itens) {
    var cols = TF_COL.filter(function (c) { return c[0] !== 'pronto' || itens.some(tfTemEnvio); });
    return '<div class="board tf-board">' + cols.map(function (c) {
      var l = itens.filter(function (i) { return i.e === c[0]; }).sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0); }), max = UI.tfMais[c[0]] ? l.length : 60;
      return '<section class="col" data-etapa="' + c[0] + '" aria-label="' + c[1] + '"><div class="col-head">' + chip(c[1], c[2], true) + '<span class="count" style="margin-right:auto">' + l.length + '</span></div><div class="col-body">' + l.slice(0, max).map(function (i) {
        var at = tfAtraso(i);
        return '<article class="kcard" tabindex="0" data-id="' + i.tipo + ':' + i.id + (i.col ? ':' + esc(i.col.k) : '') + '"><div class="t">' + esc(i.t) + '</div><div class="m">' + (i.emp ? chip(i.emp, 'pink', true) : '') + setorChip(i.setores[0]) + '</div>' +
          (at ? '<div class="foot"><span class="d tf-at">' + at + '</span></div>' : '') + (i.tipo === 'ctl' ? ctlDd(byId(S.controles, i.id), i.col, true) : '') + '</article>';
      }).join('') + (l.length > max ? '<button class="btn btn-sm btn-ghost board-more" data-act="tf-todos" data-k="' + c[0] + '">Ver todos (' + l.length + ')</button>' : '') + (l.length ? '' : '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>') + '</div></section>';
    }).join('') + '</div>';
  }
  ACT['tf-todos'] = function (el) { UI.tfMais[el.getAttribute('data-k')] = 1; renderView(); };
  function tfQuadroMount(root) {
    quadroMount(root, function (ref, e) {
      var p = ref.split(':'), l, c;
      if (p[0] === 'cp') { if (e === 'pronto') return; c = byId(S.compromissos, p[1]); if (c && (cpStatus(c) === 'Concluído') !== (e === 'feito')) cpMover(p[1], e === 'feito' ? 'Concluído' : CK_ANTES['cp' + p[1]] || cpStatusList().filter(function (s) { return s !== 'Concluído'; })[0]); return; }
      l = byId(S.controles, p[1]); c = l && ctlCols(l.setor).filter(function (x) { return x.k === p[2]; })[0];
      if (!c || ctlEstado(c, (l.valores || {})[c.k]) === e) return;
      var v = ctlValor(c, e); if (v === null) { toast('Esta atividade não tem envio.', true); return; }
      ctlPoe(l.id, c.k, v);
    }, function (card) { var p = card.getAttribute('data-id').split(':'), b = $('.dd', card); if (b) ACT.dd(b); else if (p[0] === 'cp') cpAbrir(clone(byId(S.compromissos, p[1]))); });
  }
  var TF_VER = [['falta', 'A fazer'], ['atraso', 'Atrasadas'], ['pronto', 'Prontas para enviar'], ['feito', 'Enviadas e concluídas']];
  function tfPega(l, v) { return l.filter(function (i) { return v === 'atraso' ? i.atraso : v === 'falta' ? i.e === 'fazer' && !i.atraso : i.e === v; }); }
  function tfGeral(itens) {
    var F = UI.tar, sel = F.setor ? itens.filter(function (i) { return i.setores.indexOf(F.setor) >= 0; }) : itens, n = tfConta(sel);
    var num = function (v, rot, x, sub, cls) { return '<button type="button" class="card tf-num ' + cls + '" data-act="tf-ver" data-v="' + v + '" aria-pressed="' + (F.ver === v) + '"><span>' + rot + '</span><b>' + x + '</b><small>' + sub + '</small></button>'; };
    var topo = '<div class="tf-topo"><div class="card tf-pct">' + tfAnel(n.pct) + '<div><b>' + n.feito + ' de ' + n.total + '</b><span>feitas em ' + CP_MESES[+F.mes - 1].toLowerCase() + '</span></div></div>' +
      num('falta', 'A fazer', n.fazer, 'falta começar ou terminar', 'fz') + num('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', 'at') + num('pronto', 'Prontas', n.pronto, 'falta enviar', 'pr') + num('feito', 'Enviadas', n.feito, 'enviadas ou concluídas', 'ok') + '</div>';
    // por setor: tocar abre o controle dele
    var setores = tfSetores().map(function (s) { return { s: s, n: tfConta(itens.filter(function (i) { return i.setores.indexOf(s.k) >= 0; })) }; });
    var h = '<section class="card tf-setores"><div class="card-head"><h2>Por setor</h2></div><div class="tf-leg"><span><i class="ok"></i>Feito</span><span><i class="pr"></i>Falta enviar</span><span><i class="fz"></i>A fazer</span><span><i class="at"></i>Atrasado</span></div>' + setores.map(function (x) {
      var semMes = CTL_COLS[x.s.k] && !ctlLinhas(x.s.k, +F.ano, +F.mes).length, ant = semMes && +F.mes > 1 ? ctlLinhas(x.s.k, +F.ano, +F.mes - 1).length : semMes ? ctlLinhas(x.s.k, +F.ano - 1, 12).length : 0;
      var href = '#/processos/' + (x.s.k === 'escritorio' ? 'escritorio-tarefas' : 'ctl-' + x.s.k) + '?a=' + F.ano + '&m=' + (+F.mes);
      return '<div class="tf-setor"><a class="tf-s" href="' + href + '"><span class="tf-st"><b>' + esc(x.s.t) + '</b><small>' + (x.n.total ? x.n.feito + ' de ' + x.n.total + (x.n.atraso ? ' · <em>' + nbQtd(x.n.atraso, 'atrasada', 'atrasadas') + '</em>' : '') : 'Sem tarefas no mês') + '</small></span>' + tfBarra(x.n) + '</a>' +
        (ant ? '<button class="btn btn-sm" data-act="ctl-copiar" data-setor="' + x.s.k + '" data-a="' + F.ano + '" data-m="' + (+F.mes) + '">Começar o mês</button>' : '') + '</div>';
    }).join('') + '</section>';
    // a lista: por empresa, juntando todos os setores
    if (getVista('tar') === 'quadro') {
      var qb = slugify(F.busca);
      return topo + '<div class="tf-corpo tf-cq">' + h + '<div class="tf-qd">' + tfQuadro(sel.filter(function (i) { return !qb || slugify(i.emp + ' ' + i.t).indexOf(qb) >= 0; })) + '</div></div>';
    }
    var q = slugify(F.busca), l = tfPega(sel, F.ver).filter(function (i) { return !q || slugify(i.emp + ' ' + i.t).indexOf(q) >= 0; }), gr = {}, ordem = [];
    l.forEach(function (i) { var k = i.emp || ''; if (!gr[k]) { gr[k] = []; ordem.push(k); } gr[k].push(i); });
    ordem.sort(function (a, b) {
      if (!a || !b) return a ? 1 : -1; // tarefas do escritório primeiro
      var x = tfConta(gr[a]).atraso, y = tfConta(gr[b]).atraso; return y - x || a.localeCompare(b, 'pt-BR');
    });
    var corpo = ordem.slice(0, F.max).map(function (k) {
      var g = gr[k].sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0) || String((a.c || {}).prazo || '9').localeCompare(String((b.c || {}).prazo || '9')); });
      return '<div class="tf-emp"><h3>' + esc(k || 'Escritório') + '<small>' + g.length + '</small></h3>' + g.map(tfLinha).join('') + '</div>';
    }).join('');
    var lista = '<section class="card tf-lista"><div class="card-head"><h2>' + TF_VER.filter(function (v) { return v[0] === F.ver; })[0][1] + ' <span class="count">' + l.length + '</span></h2></div>' +
      (corpo || '<p class="muted" style="padding:18px 0;margin:0">' + (q ? 'Nada encontrado.' : { falta: 'Nada para fazer aqui.', atraso: 'Nenhuma tarefa atrasada.', pronto: 'Nada esperando envio.', feito: 'Nada enviado ainda neste mês.' }[F.ver]) + '</p>') +
      (ordem.length > F.max ? '<div class="btn-row" style="justify-content:center"><button class="btn" data-act="tf-mais">Mostrar mais (' + (ordem.length - F.max) + ')</button></div>' : '') + '</section>';
    return topo + '<div class="tf-corpo">' + h + lista + '</div>';
  }
  VIEWS.tarefas = function (r) {
    var F = UI.tar;
    if (r.q.ver && F._q !== r.raw) { var h = new Date(); F.ver = r.q.ver; F._q = r.raw; F.setor = ''; F.ano = String(h.getFullYear()); F.mes = pad(h.getMonth() + 1); }
    return { title: 'Central de tarefas', wide: true, mount: getVista('tar') === 'quadro' ? tfQuadroMount : null, body: '<div class="vista-bar">' + vistaSeg('tar') + '<div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'tar', 'ano') + ddFiltro('tf.mes', 'Período', 'tar', 'mes') + ddFiltro('tf.setor', 'Setor', 'tar', 'setor', 'Todos') + '</div>' +
      '<input class="search" type="search" placeholder="Buscar empresa ou tarefa…" data-filter="tar.busca" value="' + esc(F.busca) + '"></div>' + tfGeral(tfItens(F.ano, F.mes)) };
  };
  // Trocou o mês: se a lista aberta ficou vazia, mostra a primeira que tem alguma coisa.
  FILTRO_MUDOU.tar = function (k) {
    var F = UI.tar, l = tfItens(F.ano, F.mes).filter(function (i) { return !F.setor || i.setores[0] === F.setor; }); F.max = 30;
    if (k === 'setor' || tfPega(l, F.ver).length) return;
    var v = ['falta', 'atraso', 'pronto', 'feito'].filter(function (x) { return tfPega(l, x).length; })[0]; if (v) F.ver = v;
  };
  ACT['tf-ver'] = function (el) {
    var v = el.getAttribute('data-v'); UI.tar.ver = v; UI.tar.max = 30; renderView();
    if (getVista('tar') === 'quadro') { // o número leva até a coluna
      var b = $('.tf-board'), c = b && $('.col[data-etapa="' + (v === 'pronto' || v === 'feito' ? v : 'fazer') + '"]', b); if (!c) return;
      if (ehCel()) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); b.scrollLeft += c.getBoundingClientRect().left - b.getBoundingClientRect().left - 16;
    } else if (ehCel()) $('.tf-lista').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  ACT['tf-mais'] = function () { UI.tar.max += 100; renderView(); };

  /* ------------------------------------------------------------------ */
  /* Lista do setor: um cartão por empresa. Tocar na atividade marca ou   */
  /* desmarca; segurar e arrastar muda a ordem; + cria outra.             */
  /* ------------------------------------------------------------------ */
  function ctlLista(linhas, cols, setor) {
    if (!linhas.length) return '<div class="empty card"><p>Nada encontrado.</p></div>';
    return '<div class="ck-grade">' + linhas.map(function (l) {
      var v = l.valores || {}, n = { fazer: 0, pronto: 0, feito: 0, atraso: 0 };
      cols.forEach(function (c) { var e = ctlEstado(c, v[c.k]); if (e !== 'na') n[e]++; });
      return '<section class="card ck-emp"><button type="button" class="ck-nome" data-act="ctl-emp" data-id="' + l.id + '"><b>' + esc(l.empresa) + '</b><small>' + n.feito + ' de ' + (n.fazer + n.pronto + n.feito) + '</small></button>' + tfBarra(n) +
        '<div data-sort="ctl:' + setor + '" data-sort-axis="y">' + cols.map(function (c, i) {
          var x = v[c.k] || '', e = ctlEstado(c, x), at = 'data-act="ctl-ok" data-id="' + l.id + '" data-k="' + esc(c.k) + '"', ed = 'data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '"';
          if (!c.o) return '<div class="ck-l txt" data-sort-item><span class="ck-t" ' + ed + '>' + esc(c.t) + '</span><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(x) + '" placeholder="Escrever" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"></div>';
          return '<div class="ck-l e-' + e + '" data-sort-item>' + (c.fixo ? '<span class="ck-o"></span><span class="ck-t" ' + ed + '>' : ckBola(e === 'na' ? 'na' : e, at, c.t + ' de ' + l.empresa) + '<span class="ck-t" ' + at + '>') + esc(c.t) + '</span>' + ctlDd(l, c) + '</div>';
        }).join('') + '</div><button type="button" class="ck-mais" data-act="ctl-col" data-setor="' + setor + '" data-i="-1" aria-label="Nova atividade" title="Nova atividade">' + icon('plus') + '</button></section>';
    }).join('') + '</div>';
  }
