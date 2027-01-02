  /* ================================================================== */
  /* Central de tarefas: visão geral do Controle de atividades de cada    */
  /* setor e das tarefas do Escritório, só do mês e ano escolhidos.       */
  /* ================================================================== */
  var TF_HOJE = new Date();
  UI.tar = { ano: String(TF_HOJE.getFullYear()), mes: pad(TF_HOJE.getMonth() + 1), setor: '', busca: '', ver: 'falta', max: 30, por: porLer('tar', 'empresa') };
  function porLer(k, p) { try { return localStorage.getItem('rcg-por-' + k) || p; } catch (e) { return p; } }
  function porGrava(k, v) { try { localStorage.setItem('rcg-por-' + k, v); } catch (e) { /* ok */ } }

  /**
   * Em que pé está uma atividade do controle:
   * 'na' não se aplica, 'fazer' falta fazer, 'pronto' feito mas falta enviar, 'feito' enviado ou concluído.
   */
  function ctlEstado(col, v) {
    v = String(v || '').trim().toUpperCase();
    if (!col.o || col.fixo || /^_+$|^SUSPENS|^SÓ |^NÃO ENVIO$|^NÃO SE APLICA|^N\/A$/.test(v)) return 'na';
    if (!v || /^(NÃO|NAO|AINDA|FALTA|PENDENTE|A FAZER|AGUARD|EM ANDAMENTO)/.test(v)) return 'fazer';
    if (/^FALTA ENVIAR/.test(v)) return 'pronto';
    if (/^(EMITID|FEIT)/.test(v) && col.o.some(function (o) { return /^ENVIAD/i.test(o); })) return 'pronto';
    return 'feito';
  }
  function tfSetores() { return PI_SETORES.filter(function (s) { return podeVer('processos/' + s); }).map(function (k) { return { k: k, t: pgByChave(k).titulo }; }); }
  /** Dia em que a atividade vence: o dia definido nela, no próprio mês ou no seguinte. */
  function ctlPrazo(c, ano, mes) {
    if (!+c.dia) return '';
    var a = +ano, m = +mes + (c.prox ? 1 : 0); if (m > 12) { m = 1; a++; }
    return a + '-' + pad(m) + '-' + pad(Math.min(+c.dia, new Date(a, m, 0).getDate()));
  }
  function ctlItem(l, c) {
    var v = (l.valores || {})[c.k] || '', e = ctlEstado(c, v), pz = ctlPrazo(c, l.ano, l.mes);
    return { tipo: 'ctl', id: l.id, col: c, setores: [l.setor], emp: l.empresa, t: c.t, v: v, e: e, prazo: pz, atraso: e === 'fazer' && (pz ? pz < todayISO() : l.ano + '-' + pad(l.mes) < ym(new Date())), mes: l.ano + '-' + pad(l.mes) };
  }
  /** Só o que é do mês e ano escolhidos. item: {tipo, setores, emp, t, e (estado), atraso, mes, ...} */
  function tfItens(ano, mes) {
    var chave = ano + '-' + mes, agora = ym(new Date()), hoje = todayISO(), out = [];
    S.controles.forEach(function (l) {
      var cols = CTL_COLS[l.setor] && ctlCols(l.setor);
      if (!cols || l.ano + '-' + pad(l.mes) !== chave || !podeVer('processos/' + l.setor)) return;
      cols.forEach(function (c) {
        var i = ctlItem(l, c); if (i.e !== 'na') out.push(i);
      });
    });
    if (podeVer('compromissos')) S.compromissos.forEach(function (c) {
      if (cpQuando(c) !== chave) return;
      var e = cpStatus(c) === 'Concluído' ? 'feito' : 'fazer';
      out.push({ tipo: 'cp', id: c.id, c: c, setores: ['escritorio'], emp: '', t: c.servico || 'Sem título', e: e, prazo: c.prazo || '', atraso: e === 'fazer' && (c.prazo ? c.prazo < hoje : chave < agora), mes: chave });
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
  /* As opções de cada atividade são um menu suspenso como os outros: criar, cor, tirar e ordem no próprio menu. */
  function ctlNome(t) { t = String(t || ''); return /^_+$/.test(t) ? 'Não se aplica' : (t.length > 3 || t === 'SIM') && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; }
  function ctlOpc(setor, k) {
    var id = 'ctl.' + setor + '.' + k; if (OPC_ADAPT[id]) return id;
    var col = function (l) { return l.filter(function (c) { return c.k === k; })[0] || { o: [] }; };
    OPC_NOME[id] = ctlNome;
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
    return ddBtn(ctlOpc(l.setor, c.k), (l.valores || {})[c.k] || '', false, 'data-alvo="ctl" data-id="' + l.id + '" data-k="' + esc(c.k) + '" data-vazio="' + (c.fixo ? 'Deixar em branco' : 'A fazer') + '"" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"' + (some ? ' hidden' : ''))
      .replace('<span class="dd-vazio">—</span>', '<span class="dd-vazio">' + (c.fixo ? '—' : 'A fazer') + '</span>');
  }
  function ctlPoe(id, k, v) { var l = byId(S.controles, id); if (!l) return; var p = ctlSalvar(l, k, v); renderView(); gdAtualiza(); return p; }
  /** O que gravar para a atividade ficar "a fazer", "falta enviar" ou "feita", usando as opções dela. */
  function ctlValor(c, e) {
    if (e === 'fazer') return '';
    var l = arr(c.o).filter(function (o) { return ctlEstado(c, o) === e; });
    return l.filter(function (o) { return /^(ENVIAD|RECEBID|FEIT|EMITID|SIM|CONCLU)/i.test(o); })[0] || l.filter(function (o) { return !/^SEM MOV/i.test(o); })[0] || l[0] || (e === 'feito' ? 'FEITO' : null);
  }
  var CK_ANTES = {}, CK_FEZ = {}; // desmarcar devolve o que estava antes, marcar de novo também
  ACT['ctl-ok'] = function (el) {
    var id = el.getAttribute('data-id'), k = el.getAttribute('data-k'), l = byId(S.controles, id), c = l && ctlCols(l.setor).filter(function (x) { return x.k === k; })[0]; if (!c) return;
    var v = (l.valores || {})[k] || '', ch = id + k;
    if (ctlEstado(c, v) === 'feito') { CK_FEZ[ch] = v; ctlPoe(id, k, CK_ANTES[ch] || ''); return; }
    CK_ANTES[ch] = v; ctlPoe(id, k, CK_FEZ[ch] || ctlValor(c, 'feito'));
  };
  /** "Vence 20/01", "Venceu 20/01" ou "Atrasada". */
  function tfPrazo(i) {
    if (i.e === 'feito' || i.e === 'na') return '';
    if (i.atraso) return '<em>' + (i.prazo ? 'Venceu ' + fmtDateShort(i.prazo) : 'Atrasada') + '</em>';
    return i.prazo ? (i.prazo === todayISO() ? '<strong>Vence hoje</strong>' : 'Vence ' + fmtDateShort(i.prazo)) : '';
  }
  /** Uma linha: nome inteiro à esquerda (tocar marca ou desmarca) e a situação em cor cheia à direita (tocar escolhe). */
  function tfLinha(i, nome, sub, semPrazo) {
    var pe = [sub, semPrazo ? '' : tfPrazo(i)].filter(Boolean).join(' · '), n = esc(nome) + (pe ? '<small>' + pe + '</small>' : '');
    if (i.tipo === 'cp') return '<div class="ln e-' + i.e + '"><button type="button" class="ln-t" data-act="cp-edit" data-id="' + i.id + '">' + n + '</button>' + ddBtn('cp.status', cpStatus(i.c), false, 'data-ent="compromissos" data-id="' + i.id + '" data-k="status" data-cheio="1"') + '</div>';
    var l = byId(S.controles, i.id), c = i.col;
    if (!c.o) return '<div class="ln txt"><button type="button" class="ln-t" data-act="ctl-col" data-setor="' + l.setor + '" data-i="' + ctlCols(l.setor).map(function (x) { return x.k; }).indexOf(c.k) + '">' + n + '</button><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(i.v) + '" placeholder="Escrever" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"></div>';
    return '<div class="ln e-' + i.e + '">' + (c.fixo ? '<span class="ln-t">' + n + '</span>' : '<button type="button" class="ln-t" data-act="ctl-ok" data-id="' + i.id + '" data-k="' + esc(c.k) + '" aria-pressed="' + (i.e === 'feito') + '">' + n + '</button>') + ctlDd(l, c) + '</div>';
  }
  /* Grupos que abrem e fecham: por atividade (as empresas dentro) ou por empresa (as atividades dentro). */
  UI.grAb = {};
  function tfGrupos(ctx, gr, todos) {
    if (!UI.grAb[ctx]) { // na primeira vez já abre o primeiro que tem o que fazer
      var p = gr.filter(function (g) { return g.itens.some(function (i) { return i.e === 'fazer' || i.e === 'pronto'; }); })[0] || gr[0]; UI.grAb[ctx] = {}; if (p) UI.grAb[ctx][p.k] = 1;
    }
    return gr.map(function (g) {
      var n = tfConta(g.itens.filter(function (i) { return i.e !== 'na'; })), ab = todos || UI.grAb[ctx][g.k];
      var ct = [[n.atraso, 'at', nbQtd(n.atraso, 'atrasada', 'atrasadas')], [n.fazer, 'fz', n.fazer + ' a fazer'], [n.pronto, 'pr', n.pronto + ' falta enviar'], [n.feito, 'ok', nbQtd(n.feito, 'feita', 'feitas')]].filter(function (x) { return x[0]; })
        .map(function (x) { return '<span class="' + x[1] + '">' + x[2] + '</span>'; }).join('');
      return '<section class="card gr' + (ab ? ' aberto' : '') + '"><div class="gr-h"><button type="button" class="gr-b" data-act="gr-abre" data-ctx="' + esc(ctx) + '" data-k="' + esc(g.k) + '" aria-expanded="' + !!ab + '"><b>' + esc(g.t) + '</b>' + (g.sub ? '<small>' + g.sub + '</small>' : '') + '<span class="gr-n">' + ct + '</span></button>' +
        '<span class="gr-c">' + icon('down') + '</span></div>' + (n.total ? tfBarra(n) : '') +
        (ab ? '<div class="gr-l">' + g.linhas() + '</div>' : '') + '</section>';
    }).join('');
  }
  ACT['gr-abre'] = function (el) { var c = UI.grAb[el.getAttribute('data-ctx')], k = el.getAttribute('data-k'); if (!c) return; c[k] = c[k] ? 0 : 1; renderView(); };

  /* Quadro: cartão com a atividade e, embaixo, a empresa e o setor. Arrastar muda a etapa; tocar abre as opções. */
  var TF_COL = [['fazer', 'A fazer', 'gray'], ['pronto', 'Falta enviar', 'orange'], ['feito', 'Feito', 'green']];
  UI.tfMais = {};
  function tfTemEnvio(i) { return i.tipo === 'ctl' && ctlValor(i.col, 'pronto'); }
  function tfQuadro(itens) {
    var cols = TF_COL.filter(function (c) { return c[0] !== 'pronto' || itens.some(tfTemEnvio); });
    return '<div class="board tf-board">' + cols.map(function (c) {
      var l = itens.filter(function (i) { return i.e === c[0]; }).sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0) || (a.prazo || '9').localeCompare(b.prazo || '9'); }), max = UI.tfMais[c[0]] ? l.length : 60;
      return '<section class="col" data-etapa="' + c[0] + '" aria-label="' + c[1] + '"><div class="col-head">' + chip(c[1], c[2], true) + '<span class="count" style="margin-right:auto">' + l.length + '</span></div><div class="col-body">' + l.slice(0, max).map(function (i) {
        var at = tfPrazo(i);
        return '<article class="kcard" tabindex="0" data-id="' + i.tipo + ':' + i.id + (i.col ? ':' + esc(i.col.k) : '') + '"><div class="t">' + esc(i.t) + '</div><div class="m">' + (i.emp ? chip(i.emp, 'pink', true) : '') + setorChip(i.setores[0]) + '</div>' +
          (at ? '<div class="foot"><span class="d tf-pz">' + at + '</span></div>' : '') + (i.tipo === 'ctl' ? ctlDd(byId(S.controles, i.id), i.col, true) : '') + '</article>';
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
    var topo = '<div class="tf-topo">' + num('falta', 'A fazer', n.fazer, 'falta começar ou terminar', 'fz') + num('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', 'at') + num('pronto', 'Prontas', n.pronto, 'falta enviar', 'pr') + num('feito', 'Enviadas', n.feito, 'enviadas ou concluídas', 'ok') + '</div>';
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
    var porAtv = F.por === 'atividade';
    l.forEach(function (i) { var k = !i.emp ? '' : porAtv ? i.setores[0] + '|' + i.t : i.emp; if (!gr[k]) { gr[k] = []; ordem.push(k); } gr[k].push(i); });
    ordem.sort(function (a, b) {
      if (!a || !b) return a ? 1 : -1; // tarefas do escritório primeiro
      var x = tfConta(gr[a]).atraso, y = tfConta(gr[b]).atraso; return y - x || (porAtv ? 0 : a.localeCompare(b, 'pt-BR'));
    });
    var corpo = tfGrupos(['tar', F.por, F.ver, F.ano, F.mes, F.setor].join('|'), ordem.slice(0, F.max).map(function (k) {
      var g = gr[k].sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0) || (a.prazo || '9').localeCompare(b.prazo || '9'); }), at = porAtv && k;
      return { k: k, t: !k ? 'Escritório' : at ? g[0].t : k, sub: at ? esc(pgByChave(g[0].setores[0]).titulo) : '', itens: g, linhas: function () {
        return g.map(function (i) { return at ? tfLinha(i, i.emp) : tfLinha(i, i.t, i.emp ? esc(pgByChave(i.setores[0]).titulo) : ''); }).join('');
      } };
    }), !!q);
    var lista = '<div class="tf-lista"><h2 class="tf-tit">' + TF_VER.filter(function (v) { return v[0] === F.ver; })[0][1] + ' <span class="count">' + l.length + '</span></h2>' +
      (corpo || '<div class="card"><p class="muted" style="margin:0">' + (q ? 'Nada encontrado.' : { falta: 'Nada para fazer aqui.', atraso: 'Nenhuma tarefa atrasada.', pronto: 'Nada esperando envio.', feito: 'Nada enviado ainda neste mês.' }[F.ver]) + '</p></div>') +
      (ordem.length > F.max ? '<div class="btn-row" style="justify-content:center"><button class="btn" data-act="tf-mais">Mostrar mais (' + (ordem.length - F.max) + ')</button></div>' : '') + '</div>';
    return topo + '<div class="tf-corpo tf-cl">' + h + lista + '</div>';
  }
  VIEWS.tarefas = function (r) {
    var F = UI.tar;
    if (r.q.ver && F._q !== r.raw) { var h = new Date(); F.ver = r.q.ver; F._q = r.raw; F.setor = ''; F.ano = String(h.getFullYear()); F.mes = pad(h.getMonth() + 1); }
    return { title: 'Central de tarefas', wide: true, mount: getVista('tar') === 'quadro' ? tfQuadroMount : null, body: '<div class="vista-bar">' + vistaSeg('tar') + '<div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'tar', 'ano') + ddFiltro('tf.mes', 'Período', 'tar', 'mes') + ddFiltro('tf.setor', 'Setor', 'tar', 'setor', 'Todos') + (getVista('tar') === 'lista' ? ddFiltro('tf.por', 'Juntar por', 'tar', 'por') : '') + '</div>' +
      '<input class="search" type="search" placeholder="Buscar empresa ou tarefa…" data-filter="tar.busca" value="' + esc(F.busca) + '"></div>' + tfGeral(tfItens(F.ano, F.mes)) };
  };
  // Trocou o mês: se a lista aberta ficou vazia, mostra a primeira que tem alguma coisa.
  FILTRO_MUDOU.tar = function (k) {
    if (k === 'por') { porGrava('tar', UI.tar.por); return; }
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
  /* Controle do setor: empresas na vertical, obrigações na horizontal.   */
  /* Planilha com a situação escrita; o cursor em cima leva para o lado.  */
  /* Tocar marca e desmarca; segurar (ou botão direito) abre as situações.*/
  /* Tocar no nome da obrigação ou da empresa edita.                      */
  /* ------------------------------------------------------------------ */
  function gdFixo(c, v) { return c.fixo && v && !/^_+$|^SUSPENS/i.test(v); }
  function gdCel(l, c) {
    var i = ctlItem(l, c), nome = i.v ? ctlNome(i.v) : c.fixo ? '' : i.atraso ? 'Atrasada' : 'A fazer', e = gdFixo(c, i.v) ? 'feito' : i.atraso ? 'atraso' : i.e;
    if (!c.o) return '<td class="gd-tx"><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(i.v) + '" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"></td>';
    var cor = i.v && !/^_+$/.test(i.v) ? opcCor(ctlOpc(l.setor, c.k), i.v) : '', est = !cor ? '' : isHex(cor) ? ' style="background:color-mix(in srgb,' + cor + ' 18%,var(--surface));color:' + corVar(cor) + '"' : ' style="background:var(--c-' + cor + '-bg);color:var(--c-' + cor + '-fg)"';
    return '<td class="gd-t ' + e + '"' + est + '><button type="button" class="gd-c" data-act="' + (i.e === 'na' ? 'gd-menu' : 'ctl-ok') + '" data-id="' + l.id + '" data-k="' + esc(c.k) + '"' + (i.e === 'na' ? '' : ' aria-pressed="' + (i.e === 'feito') + '"') + ' aria-label="' + esc(c.t + ' de ' + l.empresa + ': ' + (nome || 'em branco')) + '">' + esc(nome) + '</button><button type="button" class="gd-m" data-act="gd-menu" tabindex="-1" aria-label="Situações">' + icon('down') + '</button>' + ctlDd(l, c, true) + '</td>';
  }
  function ctlGrade(linhas, cols, setor, da) {
    if (!linhas.length) return '<div class="empty card"><p>Nada encontrado.</p></div>';
    var cel = ehCel(), larg = '<colgroup><col class="gd-c1">' + cols.map(function (c) { return '<col' + (c.o ? '' : ' class="gd-ct"') + '>'; }).join('') + '<col class="gd-c2"></colgroup>';
    var tab = '<table style="--gd-w:' + cols.reduce(function (s, c) { return s + (c.o ? 1 : 1.4); }, 0) + '">' + larg;
    var cab = '<thead><tr data-sort="ctl:' + setor + '" data-sort-axis="x"><th class="gd-n">Empresa</th>' + cols.map(function (c, i) {
      var pz = ctlPrazo(c, linhas[0].ano, linhas[0].mes);
      return '<th data-sort-item data-i="' + i + '"><button type="button" data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '" title="' + esc(c.t) + '"><span>' + esc(c.t.replace(/\s*\(.*\)\s*$/, '') || c.t) + '</span>' + (pz ? '<small>Vence ' + fmtDateShort(pz) + '</small>' : '') + '</button></th>';
    }).join('') + '<th class="gd-add"><button type="button" data-act="ctl-col" data-setor="' + setor + '" data-i="-1" aria-label="Nova obrigação" title="Nova obrigação">' + icon('plus') + '</button></th></tr></thead>';
    var corpo = '<tbody>' + linhas.map(function (l) {
      return '<tr><th class="gd-n" scope="row"><button type="button" data-act="ctl-emp" data-id="' + l.id + '">' + esc(l.empresa) + '</button></th>' + cols.map(function (c) { return gdCel(l, c); }).join('') + '<td></td></tr>';
    }).join('') + '</tbody><tfoot><tr><th class="gd-n">Prontas</th>' + cols.map(function (c) {
      var n = tfConta(linhas.map(function (l) { return ctlItem(l, c); }).filter(function (i) { return i.e !== 'na'; }));
      return '<td>' + (n.total ? n.feito + ' de ' + n.total : '') + '</td>';
    }).join('') + '<td></td></tr></tfoot>';
    var cursor = '<div class="gd-cur" hidden><span aria-hidden="true">' + icon('back') + '<i></i>' + icon('next') + '</span></div>';
    // No celular a página rola: o cabeçalho é uma tabela à parte, presa no alto, que anda junto para o lado.
    return '<div class="gd-box' + (cel ? ' gd-cel' : '') + '" data-pos="' + setor + '">' + (cel ? '<div class="gd-topo">' + cursor + '<div class="gd-cab">' + tab + cab + '</table></div></div>' : cursor) +
      '<div class="gd">' + tab + (cel ? '' : cab) + corpo + '</table></div></div>' +
      '<button type="button" class="gr-mais" data-act="ctl-add"' + da + ' aria-label="Nova empresa" title="Nova empresa">' + icon('plus') + 'Empresa</button>';
  }
  /** A empresa aberta: todas as obrigações dela, com a situação escrita. */
  function gdEmpresa(l) { return ctlCols(l.setor).map(function (c) { return tfLinha(ctlItem(l, c), c.t); }).join(''); }
  function gdAtualiza() { var b = $('.gd-emp'), l = b && byId(S.controles, b.getAttribute('data-id')); if (l) b.innerHTML = gdEmpresa(l); }
  /** O cursor e o cabeçalho andam com a planilha; marcar redesenha a tela e ela volta para onde estava. */
  function gdMount(root) {
    var x = $('.gd-box', root); if (!x) return;
    var g = $('.gd', x), cab = $('.gd-cab', x), cur = $('.gd-cur', x), dedo = cur.firstChild, b = $('.topbar'), k = x.getAttribute('data-pos'), p = UI.gdPos, pega = null;
    if (b) x.style.setProperty('--gd-topo', b.offsetHeight + 'px');
    var sobra = function () { return g.scrollWidth - g.clientWidth; }, curso = function () { return cur.clientWidth - dedo.offsetWidth; };
    var anda = function () {
      var s = sobra(); if (cab && Math.abs(cab.scrollLeft - g.scrollLeft) > 1) cab.scrollLeft = g.scrollLeft;
      if (s > 1) dedo.style.transform = 'translateX(' + curso() * Math.max(0, Math.min(1, g.scrollLeft / s)) + 'px)';
      x.classList.toggle('gd-ini', g.scrollLeft < 2); x.classList.toggle('gd-fim', g.scrollLeft > s - 2);
    };
    var mede = function () { cur.hidden = sobra() < 2; if (!cur.hidden) dedo.style.width = Math.max(96, cur.clientWidth * g.clientWidth / g.scrollWidth) + 'px'; anda(); };
    mede(); if (p && p.k === k) { g.scrollLeft = p.x; g.scrollTop = p.y; anda(); }
    g.addEventListener('scroll', function () { UI.gdPos = { k: k, x: g.scrollLeft, y: g.scrollTop }; anda(); }, { passive: true });
    if (cab) cab.addEventListener('scroll', function () { if (Math.abs(cab.scrollLeft - g.scrollLeft) > 1) g.scrollLeft = cab.scrollLeft; }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(mede).observe(g);
    var leva = function (e) { var c = curso(); if (c > 0) g.scrollLeft = sobra() * Math.max(0, Math.min(1, (e.clientX - cur.getBoundingClientRect().left - pega) / c)); };
    cur.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; e.preventDefault();
      var r = dedo.getBoundingClientRect(); pega = e.clientX >= r.left && e.clientX <= r.right ? e.clientX - r.left : r.width / 2; // tocar fora do cursor leva ele até ali
      cur.setPointerCapture(e.pointerId); cur.classList.add('pego'); leva(e);
    });
    cur.addEventListener('pointermove', function (e) { if (pega !== null) leva(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cur.addEventListener(n, function () { pega = null; cur.classList.remove('pego'); }); });
  }
  function gdAbre(td) { var b = td && $('.dd', td); if (b) ACT.dd(b); }
  ACT['gd-menu'] = function (el) { gdAbre(el.closest('td')); };
  (function () {
    var t = 0, x, y, segurou = false, toque = false;
    var solta = function () { clearTimeout(t); t = 0; };
    document.addEventListener('pointerdown', function (e) {
      segurou = false; toque = e.pointerType !== 'mouse'; solta();
      var b = toque && e.target.closest && e.target.closest('.gd-c'); if (!b) return;
      x = e.clientX; y = e.clientY;
      t = setTimeout(function () { t = 0; if (!document.contains(b)) b = $('.gd-c[data-id="' + b.getAttribute('data-id') + '"][data-k="' + b.getAttribute('data-k') + '"]'); if (!b) return; segurou = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) { /* sem vibração */ } gdAbre(b.closest('td')); }, 420);
    });
    document.addEventListener('pointermove', function (e) { if (t && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 10) solta(); });
    document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);
    document.addEventListener('click', function (e) { if (segurou) { segurou = false; e.preventDefault(); e.stopPropagation(); } }, true); // soltar o dedo não escolhe nada, nem no menu que abriu embaixo dele
    document.addEventListener('contextmenu', function (e) { var td = e.target.closest && e.target.closest('.gd-t'); if (!td) return; e.preventDefault(); if (!toque) gdAbre(td); });
  })();
