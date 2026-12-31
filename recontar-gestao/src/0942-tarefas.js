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

  function tfSelect(i) {
    var c = i.col, opts = c.o.indexOf(i.v) < 0 && i.v ? c.o.concat([i.v]) : c.o;
    return '<select class="ctl-sel c-' + (CTL_COR[i.v] || 'none') + '" data-ctl="' + i.id + '" data-k="' + esc(c.k) + '" aria-label="' + esc(c.t + ' de ' + i.emp) + '"><option value="">A fazer</option>' + opts.map(function (o) { return '<option' + (o === i.v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
  }
  function tfLinha(i) {
    var et = i.atraso ? chip(i.tipo === 'cp' && i.c.prazo ? 'Venceu ' + fmtDateShort(i.c.prazo) : 'Atrasada', 'red', true) : i.tipo === 'cp' && i.c.prazo ? '<span class="tiny muted">Prazo ' + fmtDateShort(i.c.prazo) + '</span>' : '';
    if (i.tipo === 'ctl') return '<div class="tf-l"><div class="grow"><span class="tf-t">' + esc(i.t) + '</span> <span class="tf-set">' + esc(pgByChave(i.setores[0]).titulo) + '</span>' + et + '</div>' + tfSelect(i) + '</div>';
    return '<div class="tf-l tf-cp" data-act="cp-edit" data-id="' + i.id + '"><div class="grow"><span class="tf-t">' + esc(i.t) + '</span> ' + et + '</div>' + ddBtn('cp.status', cpStatus(i.c), false, 'data-ent="compromissos" data-id="' + i.id + '" data-k="status" data-cheio="1"') + '</div>';
  }
  var TF_VER = [['falta', 'A fazer'], ['atraso', 'Atrasadas'], ['pronto', 'Prontas para enviar'], ['feito', 'Enviadas e concluídas']];
  function tfPega(l, v) { return l.filter(function (i) { return v === 'atraso' ? i.atraso : v === 'falta' ? i.e === 'fazer' && !i.atraso : i.e === v; }); }
  function tfGeral(itens) {
    var F = UI.tar, sel = F.setor ? itens.filter(function (i) { return i.setores.indexOf(F.setor) >= 0; }) : itens, n = tfConta(sel);
    var num = function (v, rot, x, sub, cls) { return '<button type="button" class="card tf-num ' + cls + '" data-act="tf-ver" data-v="' + v + '" aria-pressed="' + (F.ver === v) + '"><span>' + rot + '</span><b>' + x + '</b><small>' + sub + '</small></button>'; };
    var topo = '<div class="tf-topo"><div class="card tf-pct">' + tfAnel(n.pct) + '<div><b>' + n.feito + ' de ' + n.total + '</b><span>feitas em ' + CP_MESES[+F.mes - 1].toLowerCase() + '</span></div></div>' +
      num('falta', 'A fazer', n.fazer, 'falta começar ou terminar', 'fz') + num('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', 'at') + num('pronto', 'Prontas', n.pronto, 'falta enviar', 'pr') + num('feito', 'Enviadas', n.feito, 'enviadas ou concluídas', 'ok') + '</div>';
    // por setor: escolhe o setor; a seta abre o controle dele
    var setores = tfSetores().map(function (s) { return { s: s, n: tfConta(itens.filter(function (i) { return i.setores.indexOf(s.k) >= 0; })) }; });
    var h = '<section class="card tf-setores"><div class="card-head"><h2>Por setor</h2></div><div class="tf-leg"><span><i class="ok"></i>Feito</span><span><i class="pr"></i>Falta enviar</span><span><i class="fz"></i>A fazer</span><span><i class="at"></i>Atrasado</span></div>' + setores.map(function (x) {
      var semMes = CTL_COLS[x.s.k] && !ctlLinhas(x.s.k, +F.ano, +F.mes).length, ant = semMes && +F.mes > 1 ? ctlLinhas(x.s.k, +F.ano, +F.mes - 1).length : semMes ? ctlLinhas(x.s.k, +F.ano - 1, 12).length : 0;
      return '<div class="tf-setor"><button type="button" class="tf-s" data-act="tf-setor" data-k="' + esc(x.s.k) + '" aria-pressed="' + (F.setor === x.s.k) + '"><span class="tf-st"><b>' + esc(x.s.t) + '</b><small>' + (x.n.total ? x.n.feito + ' de ' + x.n.total + (x.n.atraso ? ' · <em>' + nbQtd(x.n.atraso, 'atrasada', 'atrasadas') + '</em>' : '') : 'Sem tarefas no mês') + '</small></span>' + tfBarra(x.n) + '</button>' +
        (ant ? '<button class="btn btn-sm" data-act="ctl-copiar" data-setor="' + x.s.k + '" data-a="' + F.ano + '" data-m="' + (+F.mes) + '">Começar o mês</button>' : '<a class="btn btn-sm btn-ghost btn-icon" href="#/processos/' + (x.s.k === 'escritorio' ? 'escritorio-tarefas' : 'ctl-' + x.s.k) + '?a=' + F.ano + '&m=' + (+F.mes) + '" aria-label="Abrir ' + esc(x.s.t) + '">' + icon('next') + '</a>') + '</div>';
    }).join('') + '</section>';
    // a lista: por empresa, juntando todos os setores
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
    var lista = '<section class="card tf-lista"><div class="chips tf-ver">' + TF_VER.map(function (v) { return '<button class="toggle" data-act="tf-ver" data-v="' + v[0] + '" aria-pressed="' + (F.ver === v[0]) + '">' + v[1] + ' <b>' + tfPega(sel, v[0]).length + '</b></button>'; }).join('') + '</div>' +
      (corpo || '<p class="muted" style="padding:18px 0;margin:0">' + (q ? 'Nada encontrado.' : { falta: 'Nada para fazer aqui.', atraso: 'Nenhuma tarefa atrasada.', pronto: 'Nada esperando envio.', feito: 'Nada enviado ainda neste mês.' }[F.ver]) + '</p>') +
      (ordem.length > F.max ? '<div class="btn-row" style="justify-content:center"><button class="btn" data-act="tf-mais">Mostrar mais (' + (ordem.length - F.max) + ')</button></div>' : '') + '</section>';
    return topo + '<div class="tf-corpo">' + h + lista + '</div>';
  }
  VIEWS.tarefas = function (r) {
    var F = UI.tar;
    if (r.q.ver && F._q !== r.raw) { var h = new Date(); F.ver = r.q.ver; F._q = r.raw; F.setor = ''; F.ano = String(h.getFullYear()); F.mes = pad(h.getMonth() + 1); }
    return { title: 'Central de tarefas', wide: true, body: '<div class="vista-bar"><div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'tar', 'ano') + ddFiltro('tf.mes', 'Período', 'tar', 'mes') + ddFiltro('tf.setor', 'Setor', 'tar', 'setor', 'Todos') + '</div>' +
      '<input class="search" type="search" placeholder="Buscar empresa ou tarefa…" data-filter="tar.busca" value="' + esc(F.busca) + '"></div>' + tfGeral(tfItens(F.ano, F.mes)) };
  };
  // Trocou o mês: se a lista aberta ficou vazia, mostra a primeira que tem alguma coisa.
  FILTRO_MUDOU.tar = function (k) {
    var F = UI.tar, l = tfItens(F.ano, F.mes).filter(function (i) { return !F.setor || i.setores[0] === F.setor; }); F.max = 30;
    if (k === 'setor' || tfPega(l, F.ver).length) return;
    var v = ['falta', 'atraso', 'pronto', 'feito'].filter(function (x) { return tfPega(l, x).length; })[0]; if (v) F.ver = v;
  };
  ACT['tf-ver'] = function (el) { var topo = el.classList.contains('tf-num'); UI.tar.ver = el.getAttribute('data-v'); UI.tar.max = 30; renderView(); if (ehCel() && topo) $('.tf-lista').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  ACT['tf-setor'] = function (el) { var k = el.getAttribute('data-k'); UI.tar.setor = UI.tar.setor === k ? '' : k; UI.tar.max = 30; renderView(); };
  ACT['tf-mais'] = function () { UI.tar.max += 100; renderView(); };

  /* ------------------------------------------------------------------ */
  /* Controle de atividades no celular: um cartão por empresa             */
  /* ------------------------------------------------------------------ */
  UI.ctl = { aberto: {}, so: '' };
  function ctlCartoes(linhas, cols) {
    var com = 0, html = linhas.map(function (l) {
      var v = l.valores || {}, n = { fazer: 0, pronto: 0, feito: 0 }, ab = !!UI.ctl.aberto[l.id];
      cols.forEach(function (c) { var e = ctlEstado(c, v[c.k]); if (e !== 'na') n[e]++; });
      var tot = n.fazer + n.pronto + n.feito, falta = n.fazer + n.pronto;
      if (falta) com++; else if (UI.ctl.so && !ab) return '';
      return '<section class="card ctl-card' + (ab ? ' on' : '') + '"><button type="button" class="ctl-topo" data-act="ctl-abre" data-id="' + l.id + '" aria-expanded="' + ab + '"><span class="ctl-n"><b>' + esc(l.empresa) + '</b><small>' + (tot ? n.feito + ' de ' + tot + (n.fazer ? ' · ' + n.fazer + ' a fazer' : '') + (n.pronto ? ' · ' + n.pronto + ' para enviar' : '') + (!falta ? ' · tudo em dia' : '') : 'Nada neste mês') + '</small></span>' + icon('next') + tfBarra(n) + '</button>' +
        (ab ? '<div class="ctl-dentro">' + cols.map(function (c) {
          var x = v[c.k] || '';
          if (!c.o) return '<label class="ctl-l txt"><span>' + esc(c.t) + '</span><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(x) + '" placeholder="Escrever"></label>';
          var opts = c.o.indexOf(x) < 0 && x ? c.o.concat([x]) : c.o;
          return '<label class="ctl-l"><span>' + esc(c.t) + '</span><select class="ctl-sel c-' + (CTL_COR[x] || 'none') + '" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '"><option value="">—</option>' + opts.map(function (o) { return '<option' + (o === x ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></label>';
        }).join('') + '<button class="btn btn-sm btn-ghost" data-act="ctl-emp" data-id="' + l.id + '">Mudar nome ou excluir</button></div>' : '') + '</section>';
    }).join('');
    return '<div class="chips ctl-so"><button class="toggle" data-act="ctl-so" data-v="" aria-pressed="' + !UI.ctl.so + '">Todas ' + linhas.length + '</button><button class="toggle" data-act="ctl-so" data-v="1" aria-pressed="' + !!UI.ctl.so + '">Com pendência ' + com + '</button></div>' +
      '<div class="ctl-cards">' + (html || '<div class="empty card"><p>Nenhuma empresa com pendência.</p></div>') + '</div>';
  }
  ACT['ctl-abre'] = function (el) { var i = el.getAttribute('data-id'); if (UI.ctl.aberto[i]) delete UI.ctl.aberto[i]; else UI.ctl.aberto[i] = 1; renderView(); };
  ACT['ctl-so'] = function (el) { UI.ctl.so = el.getAttribute('data-v'); UI.ctl.aberto = {}; renderView(); };
  ACT['ctl-colunas'] = function (el) {
    var setor = el.getAttribute('data-setor');
    openSheet('Atividades', '<div class="list" data-sort="ctl:' + setor + '" data-sort-axis="y">' + ctlCols(setor).map(function (c, i) { return '<div class="row" data-sort-item data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '"><div class="grow"><div class="title">' + esc(c.t) + '</div></div>' + icon('next') + '</div>'; }).join('') + '</div><p class="tiny muted" style="margin-top:10px">Toque para mudar. Segure e arraste para mudar a ordem.</p>',
      '<button class="btn btn-primary" data-act="ctl-col" data-setor="' + setor + '" data-i="-1">' + icon('plus') + 'Atividade</button>');
  };
