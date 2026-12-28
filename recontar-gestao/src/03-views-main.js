
  /* ================================================================== */
  /* Painel                                                              */
  /* ================================================================== */
  function igChip(c) { return c.ig_tipo === 'teste' && arr(c.plataformas).indexOf('INSTAGRAM') >= 0 ? chip('Reels de teste', 'orange') : ''; }
  function contentRow(c) {
    var d = parseISO(c.data_planejada);
    var badge = d ? '<div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div>' : '<div class="date-badge"><b>–</b><span>s/ data</span></div>';
    return '<a class="row" href="#/conteudo/' + c.id + '">' + badge + '<div class="grow"><div class="title">' + esc(c.titulo || 'Sem título') + '</div><div class="meta">' +
      etapaChip(c.etapa || 'Ideia') + platChips(c.plataformas) + perfChips(c.perfis) + igChip(c) + arr(c.formatos).slice(0, 1).map(function (f) { return chip(f, FORMATO_COR[f]); }).join('') +
      '</div></div></a>';
  }

  function barRow(label, value, total, target, color) {
    var p = pct(value, total);
    return '<div class="bar-row"><div class="bar-top"><span>' + esc(label) + '</span><b>' + fmtPct(p) + (target != null ? ' <span class="muted small">/ meta ' + target + '%</span>' : '') + '</b></div>' +
      '<div class="bar-track"><span style="width:' + Math.min(100, p) + '%;background:var(--c-' + (color || 'gray') + '-fg)"></span>' + (target != null ? '<i style="left:' + target + '%"></i>' : '') + '</div></div>';
  }

  VIEWS.painel = function () {
    var hoje = new Date(new Date().toDateString());
    var hojeISO = iso(hoje);
    var ws = weekStart(hoje), we = addDays(ws, 6);
    var wsI = iso(ws), weI = iso(we);
    var C = S.conteudos;
    var semana = C.filter(function (c) { return c.data_planejada >= wsI && c.data_planejada <= weI; });
    var meta = +S.settings.meta_semanal || 3;
    var producao = C.filter(function (c) { return emProducao(c); });
    var ideias = C.filter(function (c) { return c.etapa === 'Ideia'; });
    var mesI = hojeISO.slice(0, 7);
    var postMes = C.filter(function (c) { return c.etapa === 'Postado' && (c.data_planejada || '').slice(0, 7) === mesI; });
    var proxI = iso(addDays(hoje, 14));
    var proximos = sortByDate(C.filter(function (c) { return c.etapa !== 'Postado' && c.data_planejada >= hojeISO && c.data_planejada <= proxI; }), 'asc');

    // Alertas inteligentes
    var alerts = [];
    var prox7 = C.filter(function (c) { return c.data_planejada >= hojeISO && c.data_planejada <= iso(addDays(hoje, 7)); });
    if (!prox7.length) alerts.push(['warn', '', 'Nenhum post agendado para os próximos 7 dias.', 'Consistência é o que mais pesa no alcance. Leve 2 conteúdos até Pronto e marque o dia de postar.', '#/fluxo', 'Ver ideias']);
    var parados = C.filter(function (c) { return emProducao(c) && c.updated_at && daysBetween(new Date(c.updated_at.replace(' ', 'T')), new Date()) > 14; });
    if (parados.length) alerts.push(['warn', '', parados.length + ' conteúdo(s) parados há mais de 14 dias.', 'Grave em lote: separe 1 manhã para gravar tudo que está em Roteiro.', '#/fluxo', 'Ver fluxo']);
    var postados = C.filter(function (c) { return c.etapa === 'Postado'; });
    var semMetrica = postados.filter(function (c) { return !hasMetrics(c); });
    if (postados.length && semMetrica.length / postados.length > 0.5) alerts.push(['info', '', semMetrica.length + ' de ' + postados.length + ' posts sem métricas registradas.', 'Sem números não dá para saber qual formato vence. Registre visualizações e salvamentos após 7 dias.', '#/metricas', 'Registrar']);
    var recentes = sortByDate(postados, 'desc').slice(0, 20);
    var usados = {};
    recentes.forEach(function (c) { arr(c.objetivos).forEach(function (o) { usados[o] = (usados[o] || 0) + 1; }); });
    var esquecidos = ['Captação de Lead', 'Salvamento', 'Engajamento'].filter(function (o) { return !usados[o]; });
    if (esquecidos.length && recentes.length >= 5) alerts.push(['info', '', 'Nos últimos ' + recentes.length + ' posts você não usou: ' + esquecidos.join(', ') + '.', 'Um post de Captação de Lead por semana (ex.: “comenta MEI que eu te mando a planilha”) transforma seguidores em contatos.', '#/conteudo/novo?roteiro=1', 'Criar roteiro']);
    var platUso = {};
    C.forEach(function (c) { arr(c.plataformas).forEach(function (p) { platUso[p] = (platUso[p] || 0) + 1; }); });
    if (!platUso.YOUTUBE && C.length > 10) alerts.push(['info', '▶', 'Você ainda não publica no YouTube.', 'Seus Reels falados podem virar YouTube Shorts sem esforço extra — e o YouTube é muito buscado para temas como IR e MEI.', null, null]);

    // Equilíbrio editorial
    var base = sortByDate(C.filter(function (c) { return c.linha_editorial; }), 'desc').slice(0, 30);
    var mix = S.settings.mix || {};
    var linhaCount = {};
    base.forEach(function (c) { linhaCount[c.linha_editorial] = (linhaCount[c.linha_editorial] || 0) + 1; });
    var fmtCount = {};
    var baseF = sortByDate(C, 'desc').slice(0, 40);
    baseF.forEach(function (c) { arr(c.formatos).forEach(function (f) { fmtCount[f] = (fmtCount[f] || 0) + 1; }); });
    var fmtTotal = Object.keys(fmtCount).reduce(function (a, k) { return a + fmtCount[k]; }, 0);


    var nome = CFG.userName ? ', ' + CFG.userName : '';
    var hojeG = arr(S.agenda).filter(function (g) { return g.data === hojeISO; });
    var dataLonga = hoje.getDate() + ' de ' + MESES[hoje.getMonth()];
    var body = '<div class="hero"><div><h2>Marketing</h2><p>' + semana.length + ' de ' + meta + ' conteúdos planejados nesta semana · ' + esc(dataLonga) + '</p></div>' +
      '<div class="btn-row"><a class="btn" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a><a class="btn" href="#/conteudo/novo?roteiro=1">' + icon('pen') + 'Criar roteiro</a></div></div>';

    body += '<div class="grid grid-4 section">' +
      statCard('Esta semana', semana.length + '<span class="muted" style="font-size:16px"> / ' + meta + '</span>', 'meta semanal', Math.min(100, pct(semana.length, meta))) +
      statCard('Em produção', producao.length, 'roteiro → pronto') +
      statCard('Banco de ideias', ideias.length, 'prontas para virar roteiro') +
      statCard('Postados no mês', postMes.length, MESES[hoje.getMonth()]) + '</div>';

    body += '<div class="grid grid-2 section">';
    body += '<section class="card"><div class="card-head"><h2>Próximos 14 dias</h2><a class="btn btn-sm btn-ghost" href="#/conteudos?v=calendario">Calendário</a></div>' +
      (proximos.length ? '<div class="list">' + proximos.slice(0, 7).map(contentRow).join('') + '</div>' :
        '<div class="empty"><div class="big"></div><p>Nada agendado ainda.</p><a class="btn btn-primary btn-sm" href="#/fluxo">Escolher uma ideia</a></div>') + '</section>';
    body += '<section class="card"><div class="card-head"><h2>Atenção</h2></div>' +
      (alerts.length ? alerts.map(function (a) {
        return '<div class="alert ' + a[0] + '"><span class="ico">' + a[1] + '</span><div class="grow"><b>' + esc(a[2]) + '</b><div class="small">' + esc(a[3]) + '</div></div>' + (a[4] ? '<a class="btn btn-sm" href="' + a[4] + '">' + esc(a[5]) + '</a>' : '') + '</div>';
      }).join('') : '<div class="alert good"><span class="ico"></span><div class="grow"><b>Tudo em dia!</b><div class="small">Calendário com conteúdo, métricas registradas e objetivos variados.</div></div></div>') + '</section>';
    body += '</div>';

    body += '<div class="grid grid-3 section">';
    body += '<section class="card"><div class="card-head"><h2>Equilíbrio editorial</h2><span class="tiny muted">últimos ' + base.length + '</span></div><div class="bars">' +
      LINHAS.map(function (l) { return barRow(l, linhaCount[l] || 0, base.length, mix[l] != null ? mix[l] : null, LINHA_COR[l]); }).join('') +
      '</div><p class="tiny muted" style="margin-top:12px">O traço mostra a meta definida em Configurações.</p></section>';
    body += '<section class="card"><div class="card-head"><h2>Formatos mais usados</h2><span class="tiny muted">últimos ' + baseF.length + '</span></div><div class="bars">' +
      (fmtTotal ? Object.keys(fmtCount).sort(function (a, b) { return fmtCount[b] - fmtCount[a]; }).slice(0, 5).map(function (f) { return barRow(f, fmtCount[f], fmtTotal, null, FORMATO_COR[f]); }).join('') : '<p class="muted">Sem dados ainda.</p>') +
      '</div></section>';
    body += '</div>';

    return { title: 'Painel', body: body };
  };

  function statCard(label, value, hint, progress) {
    return '<div class="card stat"><div class="label">' + esc(label) + '</div><div class="value">' + value + '</div><div class="hint">' + esc(hint) + '</div>' +
      (progress != null ? '<div class="progress"><span style="width:' + progress + '%"></span></div>' : '') + '</div>';
  }

  ACT['from-data'] = function (el) {
    var d = byId(S.datas, el.getAttribute('data-id'));
    if (!d) return;
    var when = nextOccurrence(d);
    go('#/conteudo/novo?titulo=' + encodeURIComponent(d.ideia || d.titulo));
  };

  /* ================================================================== */
  /* Fluxo de produção (kanban)                                          */
  /* ================================================================== */
  function matchBusca(c, q) {
    if (!q) return true;
    q = slugify(q);
    return slugify([c.titulo, c.gancho, c.roteiro, c.legenda, c.observacoes].join(' ')).indexOf(q) >= 0;
  }

  VIEWS.fluxo = function () {
    var list = filteredConteudos(true);
    var cols = ETAPAS.map(function (et) {
      var items = list.filter(function (c) { return (c.etapa || 'Ideia') === et; });
      items = et === 'Postado' ? sortByDate(items, 'desc') : sortByDate(items, 'asc');
      var total = items.length;
      var limited = et === 'Postado' && !UI.showAllPosted ? items.slice(0, 8) : items;
      var idx = ETAPAS.indexOf(et);
      return '<section class="col" data-etapa="' + esc(et) + '"><div class="col-head">' + etapaChip(et, true) + '<span class="count">' + total + '</span>' +
        '<a class="btn btn-ghost btn-icon btn-sm" href="#/conteudo/novo?etapa=' + encodeURIComponent(et) + '" aria-label="Novo em ' + esc(et) + '" style="margin-left:auto">' + icon('plus') + '</a></div>' +
        '<div class="col-body">' + limited.map(function (c) {
          return '<article class="kcard" data-id="' + c.id + '" tabindex="0">' +
            '<div class="t">' + esc(c.titulo || 'Sem título') + '</div>' +
            '<div class="m">' + platChips(c.plataformas) + perfChips(c.perfis) + igChip(c) + arr(c.formatos).slice(0, 1).map(function (f) { return chip(f, FORMATO_COR[f]); }).join('') + '</div>' +
            (et === 'Pronto' ? '<div class="kdate" data-kag="' + c.id + '"><span class="kdate-t">Postar em</span><div class="kdate-in"><input type="date" data-kdate="' + c.id + '" value="' + esc(c.data_planejada || '') + '" aria-label="Dia da postagem">' +
              '<input type="time" data-ktime="' + c.id + '" value="' + esc(/^\d{2}:\d{2}$/.test(c.horario || '') ? c.horario : '') + '" aria-label="Horário da postagem"></div>' +
              '<span class="tiny muted">' + (c.data_planejada && /^\d{2}:\d{2}$/.test(c.horario || '') ? 'Vai para ' + esc(etapaNome('Postado')) + ' sozinho em ' + fmtDateShort(c.data_planejada) + ' às ' + esc(c.horario) : 'Escolha o dia e o horário: no horário ele vai para ' + esc(etapaNome('Postado')) + ' sozinho.') + '</span></div>' : '') +
            '<div class="foot">' + (et === 'Pronto' ? '<span class="d"></span>' :
              '<span class="d">' + (et === 'Postado' && c.data_planejada ? 'Postado ' + fmtDateShort(c.data_planejada) : '') + '</span>') +
            (et === 'Gravação' && (c.roteiro || c.gancho) ? '<button class="btn btn-sm btn-icon btn-ghost" data-act="copy-card" data-what="roteiro" data-id="' + c.id + '" title="Copiar roteiro" aria-label="Copiar roteiro">' + icon('copy') + '</button>' : '') +
            (et === 'Pronto' && c.legenda ? '<button class="btn btn-sm btn-ghost" data-act="copy-card" data-what="legenda" data-id="' + c.id + '" title="Copiar legenda">' + icon('copy') + 'Legenda</button>' : '') +
            (idx > 0 && idx < ETAPAS.length - 1 ? '<button class="btn btn-sm" data-act="advance" data-id="' + c.id + '" title="Mover para ' + esc(ETAPAS[idx + 1]) + '">' + esc(ETAPAS[idx + 1]) + icon('next') + '</button>' : '') +
            '</div></article>';
        }).join('') +
        (total > limited.length ? '<button class="btn btn-sm btn-ghost board-more" data-act="all-posted">Ver todos (' + total + ')</button>' : '') +
        (!total ? '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>' : '') +
        '</div></section>';
    }).join('');

    var toolbar = contentToolbar(true);
    var hint = window.matchMedia('(pointer: fine)').matches ? 'Arraste os cartões entre as colunas ou use o botão de avançar.' : 'Segure um cartão por meio segundo e arraste para outra etapa, ou use o botão. Deslize para o lado para ver as etapas.';
    return {
      title: 'Fluxo de produção', wide: true,
      actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a>',
      body: toolbar + '<p class="tiny muted" style="margin:-4px 0 10px">' + hint + '</p><div class="board">' + cols + '</div>',
      mount: mountBoard
    };
  };

  function mountBoard(root) {
    var fine = window.matchMedia('(pointer: fine)').matches;
    touchDrag(root);
    $all('.kcard', root).forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-act], .kdate') || Date.now() < touchDragUntil) return;
        go('#/conteudo/' + card.getAttribute('data-id'));
      });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter') go('#/conteudo/' + card.getAttribute('data-id')); });
      if (!fine) return;
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', function () { card.classList.remove('dragging'); });
    });
    if (!fine) return;
    $all('.col', root).forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('drop'); });
      col.addEventListener('drop', function (e) {
        e.preventDefault();
        col.classList.remove('drop');
        moveTo(e.dataTransfer.getData('text/plain'), col.getAttribute('data-etapa'));
      });
    });
  }

  /** Data da postagem direto no cartão (etapa Pronto). Vai para a agenda de marketing. */
  document.addEventListener('change', function (e) {
    var el = e.target;
    var id = el.getAttribute && (el.getAttribute('data-kdate') || el.getAttribute('data-ktime'));
    if (!id) return;
    var c = byId(S.conteudos, id), box = el.closest('.kdate');
    if (!c || !box) return;
    var dia = ($('[data-kdate]', box) || {}).value || '', hora = ($('[data-ktime]', box) || {}).value || '';
    api('PUT', 'conteudos/' + c.id, { data_planejada: dia, horario: hora }).then(function (saved) {
      Object.assign(c, saved);
      if (!dia) toast('Data removida.');
      else if (!hora) toast('Dia marcado. Agora escolha o horário da postagem.');
      else toast('Postagem marcada para ' + fmtDate(dia) + ' às ' + hora + (S.google && S.google.configured ? '. Já está no Google Agenda.' : '.') + ' No horário ele vai para ' + etapaNome('Postado') + ' sozinho.');
      if (dia && hora && (dia + ' ' + hora) <= (todayISO() + ' ' + pad(new Date().getHours()) + ':' + pad(new Date().getMinutes()))) syncSoon();
      renderView();
    }, fail);
  });
  /** Horário já passou: pede ao servidor para mover para Postado agora. */
  function syncSoon() { setTimeout(function () { sync(true); }, 300); }
  /**
   * Arrastar no celular: segure o cartão (meio segundo) e arraste até outra coluna.
   * Perto das bordas o quadro rola sozinho. Toque rápido abre o post; deslizar rola o quadro.
   */
  var touchDragUntil = 0;
  function touchDrag(root, soltar) {
    soltar = soltar || moveTo;
    var board = $('.board', root);
    if (!board || !('ontouchstart' in window)) return;
    var timer = null, drag = null, sx = 0, sy = 0, lx = 0, ly = 0, raf = null;
    function colAt(x, y) { var el = document.elementFromPoint(x, y); return el && el.closest ? el.closest('.col') : null; }
    function start(card) {
      var r = card.getBoundingClientRect();
      var ghost = card.cloneNode(true);
      ghost.className = 'kcard kghost';
      ghost.style.width = r.width + 'px';
      document.body.appendChild(ghost);
      drag = { card: card, ghost: ghost, dx: sx - r.left, dy: sy - r.top, col: null };
      card.classList.add('dragging');
      board.style.scrollSnapType = 'none';
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* ok */ } }
      move(sx, sy); loop();
    }
    function move(x, y) {
      lx = x; ly = y;
      drag.ghost.style.transform = 'translate(' + (x - drag.dx) + 'px,' + (y - drag.dy) + 'px) rotate(2deg)';
      var c = colAt(x, y);
      if (c !== drag.col) { if (drag.col) drag.col.classList.remove('drop'); drag.col = c; if (c) c.classList.add('drop'); }
    }
    function loop() {
      if (!drag) return;
      var edge = 48, sp = 14;
      if (lx < edge) board.scrollLeft -= sp; else if (lx > window.innerWidth - edge) board.scrollLeft += sp;
      if (ly < 90) window.scrollBy(0, -10); else if (ly > window.innerHeight - 110) window.scrollBy(0, 10);
      move(lx, ly);
      raf = requestAnimationFrame(loop);
    }
    function end(cancel) {
      clearTimeout(timer); timer = null;
      if (!drag) return;
      cancelAnimationFrame(raf);
      var d = drag; drag = null;
      d.ghost.remove(); d.card.classList.remove('dragging');
      if (d.col) d.col.classList.remove('drop');
      board.style.scrollSnapType = '';
      touchDragUntil = Date.now() + 500; // não abre o post ao soltar
      if (!cancel && d.col) soltar(d.card.getAttribute('data-id'), d.col.getAttribute('data-etapa'));
    }
    board.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var card = e.target.closest('.kcard');
      if (!card || e.target.closest('[data-act], .kdate, input, button, a')) return;
      sx = lx = e.touches[0].clientX; sy = ly = e.touches[0].clientY;
      clearTimeout(timer);
      timer = setTimeout(function () { timer = null; start(card); }, 450);
    }, { passive: true });
    board.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (!drag) {
        if (timer && (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10)) { clearTimeout(timer); timer = null; }
        return;
      }
      e.preventDefault();
      move(t.clientX, t.clientY);
    }, { passive: false });
    board.addEventListener('touchend', function () { end(false); });
    board.addEventListener('touchcancel', function () { end(true); });
    board.addEventListener('contextmenu', function (e) { if (drag || e.target.closest('.kcard')) e.preventDefault(); });
  }

  function moveTo(id, etapa) {
    var c = byId(S.conteudos, id);
    if (!c || c.etapa === etapa) return;
    var prev = c.etapa;
    c.etapa = etapa;
    renderView();
    api('PUT', 'conteudos/' + c.id, { etapa: etapa, agora_local: agoraLocal() }).then(function (saved) {
      Object.assign(c, saved);
      if (prev === 'Postado' || etapa === 'Postado') gInvalidate();
      toast('Movido para ' + etapaNome(etapa) + (prev === 'Postado' ? '. O evento e o lembrete saíram da agenda.' : '') + (etapa === 'Postado' ? ' Lembrete criado para ' + fmtDate(iso(addDays(parseISO(saved.postado_em || todayISO()), 7))) + ': registrar os resultados.' : ''));
    }).catch(function (e) { c.etapa = prev; renderView(); fail(e); });
  }
  ACT.advance = function (el) {
    var c = byId(S.conteudos, el.getAttribute('data-id'));
    if (!c) return;
    var i = ETAPAS.indexOf(c.etapa || 'Ideia');
    if (i < ETAPAS.length - 1) moveTo(c.id, ETAPAS[i + 1]);
  };
  ACT['all-posted'] = function () { UI.showAllPosted = true; renderView(); };

  /* ================================================================== */
  /* Calendário                                                          */
  /* ================================================================== */
  VIEWS.calendario = function () {
    var now = new Date();
    if (!UI.calMonth) UI.calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    var y = UI.calMonth.getFullYear(), m = UI.calMonth.getMonth();
    var first = new Date(y, m, 1);
    var start = weekStart(first);
    var todayI = todayISO();
    var byDay = {};
    // mesma regra da agenda: só Pronto (com data) e Postado
    S.conteudos.forEach(function (c) { if (c.data_planejada && (c.etapa === 'Pronto' || c.etapa === 'Postado')) (byDay[c.data_planejada] = byDay[c.data_planejada] || []).push(c); });
    var fiscal = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      var d = new Date(y, mm, 1);
      datasNoMes(d.getFullYear(), d.getMonth()).forEach(function (x) { (fiscal[x.data] = fiscal[x.data] || []).push(x.item); });
    });
    var gcal = {};
    [m - 1, m, m + 1].forEach(function (mm) { gMonth(y, mm).filter(isMarketing).forEach(function (g) { (gcal[g.data] = gcal[g.data] || []).push(g); }); });
    if (!UI.calSel) UI.calSel = todayI;

    var cells = DIAS_CURTO.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = addDays(start, i);
      if (i >= 35 && d.getMonth() !== m) break;
      var k = iso(d);
      var evs = byDay[k] || [];
      var fs = fiscal[k] || [];
      var gs = gcal[k] || [];
      var cls = 'day' + (d.getMonth() !== m ? ' out' : '') + (k === todayI ? ' today' : '') + (k === UI.calSel ? ' sel' : '');
      var inner = '<span class="num">' + d.getDate() + '</span>';
      evs.slice(0, 3).forEach(function (c) {
        var col = PLAT_COR[arr(c.plataformas)[0]] || ETAPA_COR[c.etapa] || 'gray';
        inner += '<span class="ev g" style="--ev:' + corVar(col) + '" title="' + esc(c.titulo) + '">' + (c.horario ? '<b>' + esc(c.horario) + '</b> ' : '') + esc(c.titulo || 'Sem título') + '</span>';
      });
      fs.slice(0, 1).forEach(function (f) { inner += '<span class="ev fiscal c-' + (isFiscal(f) ? 'red' : 'orange') + '" title="' + esc(f.titulo) + '">' + esc(f.titulo) + '</span>'; });
      gs.slice(0, Math.max(0, 3 - evs.length)).forEach(function (g) { inner += gChip(g); });
      var extra = evs.length + gs.length - Math.min(3, evs.length) - Math.max(0, Math.min(gs.length, 3 - evs.length));
      if (extra > 0) inner += '<span class="more">+' + extra + '</span>';
      var dots = evs.slice(0, 4).map(function (c) { var col = PLAT_COR[arr(c.plataformas)[0]] || ETAPA_COR[c.etapa] || 'gray'; return '<i style="color:' + corVar(col) + '"></i>'; }).join('') +
        (fs.length ? '<i style="color:var(--c-orange-fg);opacity:.5"></i>' : '') + (gs.length ? '<i style="color:var(--muted)"></i>' : '');
      inner += '<span class="dots">' + dots + '</span>';
      cells += '<button class="' + cls + '" data-act="cal-day" data-d="' + k + '" aria-label="' + d.getDate() + ' de ' + MESES[d.getMonth()] + ', ' + evs.length + ' conteúdos, ' + gs.length + ' compromissos">' + inner + '</button>';
    }

    var sel = UI.calSel;
    var selEvs = sortByDate(byDay[sel] || [], 'asc');
    var selF = fiscal[sel] || [];
    var selG = gcal[sel] || [];
    var sd = parseISO(sel);
    var dayPanel = '<section class="card day-card"><div class="card-head"><h2>' + esc(dayTitle(sel)) + '</h2>' +
      '<a class="linkbtn-add" href="#/conteudo/novo">+ Conteúdo</a></div>' +
      selF.map(function (f) { return '<div class="alert warn"><span class="ico"></span><div class="grow"><b>' + esc(f.titulo) + '</b>' + dataTags(f) + '<div class="small">' + esc(f.descricao) + (f.ideia ? '<br>' + esc(f.ideia) : '') + '</div></div><button class="btn btn-sm" data-act="from-data" data-id="' + f.id + '">Criar post</button></div>'; }).join('') +
      (selEvs.length ? '<div class="list">' + selEvs.map(contentRow).join('') + '</div>' : (selF.length ? '' : '<p class="muted">Nenhum conteúdo neste dia.</p>')) +
      (selG.length ? '<div class="field-label" style="margin:14px 0 4px">Agenda de marketing</div><div class="list">' + selG.map(gEventRow).join('') + '</div>' : '') +
      (gEditable().length ? '<button class="linkbtn-add" style="margin-top:10px" data-act="ev-new" data-d="' + sel + '">+ Evento na agenda</button>' : '') + '</section>';

    var semData = S.conteudos.filter(function (c) { return c.etapa === 'Pronto' && !c.data_planejada; }).length;
    var head = '<div class="cal-head"><button class="btn btn-ghost btn-icon" data-act="cal-nav" data-n="-1" aria-label="Mês anterior">' + icon('back') + '</button>' +
      '<h2>' + MESES[m] + ' ' + y + '</h2>' +
      '<button class="btn btn-sm" data-act="cal-today">Hoje</button><button class="btn btn-ghost btn-icon" data-act="cal-nav" data-n="1" aria-label="Próximo mês">' + icon('next') + '</button></div>';
    var legend = '<div class="chips" style="margin-top:10px">' + PLATAFORMAS.map(function (p) { return chip(PLAT_NOME[p], PLAT_COR[p], true); }).join('') + chip('Data estratégica', 'orange', true) +
      chip('Prazo fiscal', 'red', true) +
      (gOn() && S.google.marketing_id ? '<span class="chip" style="background:color-mix(in srgb,' + esc((gCal(S.google.marketing_id) || {}).cor || '#F6BF26') + ' 22%,transparent)">' + esc((gCal(S.google.marketing_id) || {}).nome || 'Agenda de marketing') + '</span>' : ' <a class="small" href="#/agenda">Conectar Google Agenda</a>') +
      (semData ? ' <a class="small" href="#/conteudos?v=quadro" style="margin-left:auto">' + semData + ' pronto(s) sem dia de postar →</a>' : '') + '</div>';
    return { title: 'Calendário editorial', actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo</a>', body: '<div class="agenda-wrap cal-layout"><div>' + head + '<div class="cal">' + cells + '</div>' + legend + '</div><aside>' + dayPanel + '</aside></div>' };
  };
  ACT['cal-nav'] = function (el) { UI.calMonth = new Date(UI.calMonth.getFullYear(), UI.calMonth.getMonth() + (+el.getAttribute('data-n')), 1); renderView(); };
  ACT['cal-today'] = function () { var n = new Date(); UI.calMonth = new Date(n.getFullYear(), n.getMonth(), 1); UI.calSel = todayISO(); renderView(); };
  ACT['cal-day'] = function (el) {
    UI.calSel = el.getAttribute('data-d');
    var d = parseISO(UI.calSel);
    if (d.getMonth() !== UI.calMonth.getMonth()) UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
    renderView();
    var panel = $('#content .section');
    if (panel && window.matchMedia('(max-width: 700px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ================================================================== */
  /* Lista de conteúdos                                                   */
  /* ================================================================== */
  function filteredConteudos(board) {
    var f = UI.f, hojeI = todayISO();
    var list = S.conteudos.filter(function (c) {
      if (!board && f.etapa && c.etapa !== f.etapa) return false;
      if (f.perfil === '__sem' && arr(c.perfis).length) return false;
      if (f.perfil && f.perfil !== '__sem' && arr(c.perfis).indexOf(f.perfil) < 0) return false;
      if (f.plataforma && arr(c.plataformas).indexOf(f.plataforma) < 0) return false;
      if (f.linha && c.linha_editorial !== f.linha) return false;
      if (f.formato && arr(c.formatos).indexOf(f.formato) < 0) return false;
      if (f.data === 'sem' && c.data_planejada) return false;
      if (f.data === 'hoje' && c.data_planejada !== hojeI) return false;
      if (f.data === 'dia' && f.dia && c.data_planejada !== f.dia) return false;
      if (f.data === 'mes' && f.mes && String(c.data_planejada || '').slice(0, 7) !== f.mes) return false;
      if (f.ig && (arr(c.plataformas).indexOf('INSTAGRAM') < 0 || (c.ig_tipo || 'normal') !== f.ig)) return false;
      if (f.data === 'com' && !c.data_planejada) return false;
      if (f.data === 'futuras' && !(c.data_planejada >= hojeI)) return false;
      if (f.data === 'passadas' && !(c.data_planejada && c.data_planejada < hojeI)) return false;
      return matchBusca(c, f.busca);
    });
    if (f.ordem === 'titulo') return list.sort(function (a, b) { return (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR'); });
    if (f.ordem === 'manual') {
      var ord = arr(S.settings.custom && S.settings.custom.ordem_conteudos), pos = function (c) { var i = ord.indexOf(c.id); return i < 0 ? 1e9 : i; };
      return sortByDate(list, 'desc').sort(function (a, b) { return pos(a) - pos(b); });
    }
    return sortByDate(list, f.ordem === 'data_asc' ? 'asc' : 'desc');
  }
  /** Filtro por mês: '' = todos, 'sem' = sem data, 'YYYY-MM'. */
  function mesOk(c, mes) {
    if (!mes) return true;
    if (mes === 'sem') return !c.data_planejada;
    return String(c.data_planejada || '').slice(0, 7) === mes;
  }
  function mesSelect(path, cur) {
    var n = new Date(), opts = [];
    for (var i = -3; i <= 6; i++) { var d = new Date(n.getFullYear(), n.getMonth() + i, 1); opts.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); }
    S.conteudos.forEach(function (c) { var k = String(c.data_planejada || '').slice(0, 7); if (k && opts.indexOf(k) < 0) opts.push(k); });
    opts.sort();
    var label = function (k) { var p = k.split('-'); return MESES[+p[1] - 1].charAt(0).toUpperCase() + MESES[+p[1] - 1].slice(1) + ' ' + p[0]; };
    return '<select data-filter="' + path + '" aria-label="Mês"><option value="">Todos os meses</option>' +
      opts.map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + label(k) + '</option>'; }).join('') +
      '<option value="sem"' + (cur === 'sem' ? ' selected' : '') + '>Sem data</option></select>';
  }
  function sel(path, options, cur, all, labels) {
    return '<select data-filter="' + path + '">' + '<option value="">' + esc(all) + '</option>' + options.map(function (o) {
      return '<option value="' + esc(o) + '"' + (cur === o ? ' selected' : '') + '>' + esc(labels && labels[o] ? labels[o] : o) + '</option>';
    }).join('') + '</select>';
  }

  VIEWS.conteudos = function (r) {
    if (r.q.data && UI.f._fromQ !== r.raw) { UI.f.data = r.q.data; UI.f._fromQ = r.raw; }
    var list = filteredConteudos();
    var f = UI.f;
    var toolbar = contentToolbar(false);
    return listBody(list, toolbar);
  };
  /** Filtros iguais no Quadro e na Lista (ficam valendo nas duas). */
  function contentToolbar(board) {
    var f = UI.f;
    var perfOpts = [['', 'Perfis']].concat(PERFIS.map(function (p) { return [p, p]; })).concat([['__sem', 'Sem perfil']]);
    var nAtivos = ['plataforma', 'perfil', 'data', 'ig', 'linha', 'formato'].filter(function (k) { return f[k]; }).length + (!board && f.etapa ? 1 : 0);
    return '<div class="toolbar"><input class="search" type="search" placeholder="Buscar conteúdo…" data-filter="f.busca" value="' + esc(f.busca) + '">' +
      (board ? '' : sel('f.etapa', ETAPAS, f.etapa, 'Todas as etapas', ETAPA_NOME)) + sel('f.plataforma', PLATAFORMAS, f.plataforma, 'Plataformas', PLAT_NOME) +
      '<select data-filter="f.perfil" aria-label="Perfil do Instagram">' + perfOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + ((f.perfil || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select data-filter="f.data" aria-label="Data">' + [['', 'Qualquer data'], ['hoje', 'Hoje'], ['mes', 'Por mês'], ['dia', 'Dia específico'], ['sem', 'Sem data']].map(function (o) { return '<option value="' + o[0] + '"' + (f.data === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      (f.data === 'mes' ? mesSelect('f.mes', f.mes).replace('<option value="">Todos os meses</option>', '<option value="">Escolha o mês</option>').replace(/<option value="sem"[^>]*>Sem data<\/option>/, '') : '') +
      (f.data === 'dia' ? '<input type="date" data-filter="f.dia" value="' + esc(f.dia || todayISO()) + '" aria-label="Dia" style="width:auto">' : '') +
      '<select data-filter="f.ig" aria-label="Instagram">' + [['', 'Instagram: todos'], ['normal', 'Postado normal'], ['teste', 'Reels de teste']].map(function (o) { return '<option value="' + o[0] + '"' + ((f.ig || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      sel('f.linha', LINHAS, f.linha, 'Linhas editoriais') + sel('f.formato', FORMATOS, f.formato, 'Formatos') +
      (board ? '' : '<select data-filter="f.ordem">' + [['data_desc', 'Mais recentes'], ['data_asc', 'Mais antigos'], ['titulo', 'A–Z'], ['manual', 'Minha ordem (arrastar)']].map(function (o) { return '<option value="' + o[0] + '"' + (f.ordem === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') +
      (nAtivos ? '<button class="btn btn-sm btn-ghost" data-act="f-limpar">Limpar filtros (' + nAtivos + ')</button>' : '') + '</div>';
  }
  ACT['f-perfil'] = function (el) { UI.f.perfil = el.getAttribute('data-v'); renderView(); };
  ACT['f-limpar'] = function () { ['busca', 'etapa', 'plataforma', 'perfil', 'data', 'mes', 'dia', 'ig', 'linha', 'formato'].forEach(function (k) { UI.f[k] = ''; }); renderView(); };
  function listBody(list, toolbar) {
    var dd = function (c, lista, k, multi) { return '<td>' + ddBtn(lista, c[k], multi, 'data-ent="conteudos" data-id="' + c.id + '" data-k="' + k + '"') + '</td>'; };
    var CEL = {
      titulo: function (c) { return '<td><b>' + esc(trunc(c.titulo || 'Sem título', 90)) + '</b></td>'; },
      etapa: function (c) { return '<td>' + ddBtn('ct.etapa', c.etapa || 'Ideia', false, 'data-ent="conteudos" data-id="' + c.id + '" data-k="etapa"') + '</td>'; },
      data: function (c) { return '<td class="num">' + (c.data_planejada ? fmtDate(c.data_planejada) + '<div class="tiny muted">' + weekday(c.data_planejada) + '</div>' : '<span class="muted">—</span>') + '</td>'; },
      plataformas: function (c) { return dd(c, 'ct.plataformas', 'plataformas', true); },
      formato: function (c) { return dd(c, 'ct.formatos', 'formatos', true); },
      linha: function (c) { return dd(c, 'ct.linha_editorial', 'linha_editorial'); },
      objetivos: function (c) { return dd(c, 'ct.objetivos', 'objetivos', true); }
    };
    var cols = tabCols('conteudos', [{ k: 'titulo', t: 'Título' }, { k: 'etapa', t: 'Etapa' }, { k: 'data', t: 'Data' }, { k: 'plataformas', t: 'Plataformas' }, { k: 'formato', t: 'Formato' }, { k: 'linha', t: 'Linha' }, { k: 'objetivos', t: 'Objetivos' }]);
    // Em "Minha ordem", as linhas se arrastam; tocar numa linha abre o conteúdo aqui mesmo.
    var manual = UI.f.ordem === 'manual';
    var table = '<div class="table-wrap hide-mobile"><table><thead><tr data-sort="tab:conteudos" data-sort-axis="x">' + tabHead('conteudos', cols) + '</tr></thead><tbody' + (manual ? ' data-sort="ct-ordem"' : '') + '>' +
      list.map(function (c) {
        return '<tr data-act="ct-abrir" data-id="' + c.id + '"' + (manual ? ' data-sort-item' : '') + '>' + cols.map(function (col) { return col.extra ? tabExtra('conteudos', c, col) : CEL[col.k](c); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>';
    var mobile = '<div class="card hide-desktop" style="padding:4px 12px"><div class="list"' + (manual ? ' data-sort="ct-ordem"' : '') + '>' + list.map(function (c) {
      return contentRow(c).replace('<a class="row" href="#/conteudo/' + c.id + '"', '<a class="row" href="#/conteudo/' + c.id + '" data-act="ct-abrir" data-id="' + c.id + '"' + (manual ? ' data-sort-item' : ''));
    }).join('') + '</div></div>';
    var empty = '<div class="empty"><div class="big"></div><p>Nenhum conteúdo encontrado com esses filtros.</p></div>';
    return {
      title: 'Conteúdos',
      actions: '<button class="btn hide-mobile" data-act="export-csv">' + icon('download') + 'Exportar CSV</button><a class="btn btn-primary" href="#/conteudo/novo">' + icon('plus') + '<span class="hide-mobile">Novo</span></a>',
      body: toolbar + '<p class="small muted">' + list.length + ' de ' + S.conteudos.length + ' conteúdos</p>' + (list.length ? table + mobile : empty)
    };
  }
  document.addEventListener('click', function (e) {
    var i = e.target && e.target.matches && e.target.matches('[data-kdate], [data-ktime]') ? e.target : null;
    if (i && i.showPicker) { try { i.showPicker(); } catch (err) { /* iPhone abre sozinho */ } }
  });

  /* Conteúdo aberto numa janela na própria página (como os compromissos). O editor completo continua em "Abrir completo". */
  function ctForm() {
    var d = UI.draft;
    var dd = function (label, lista, k, multi) { return '<div class="field"><span class="field-label">' + label + '</span>' + ddBtn(lista, d[k], multi, 'data-draft="' + k + '"') + '</div>'; };
    var extras = tabCols('conteudos', TAB_DEFS.conteudos || []).filter(function (c) { return c.extra; }).map(function (c) {
      return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.conteudos.' + c.k, (d.extras || {})[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>';
    }).join('');
    return '<div class="btn-row" style="margin-bottom:12px"><button class="btn btn-sm" data-act="copy-script">' + icon('copy') + 'Copiar roteiro</button>' +
      '<button class="btn btn-sm" data-act="ct-dup">' + icon('copy') + 'Duplicar</button></div>' +
      '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true }) +
      dd('Etapa', 'ct.etapa', 'etapa') + inputField('Data', 'data_planejada', 'date') + inputField('Horário', 'horario', 'time') +
      dd('Plataformas', 'ct.plataformas', 'plataformas', true) + dd('Perfis', 'ct.perfis', 'perfis', true) + dd('Formato', 'ct.formatos', 'formatos', true) +
      dd('Linha editorial', 'ct.linha_editorial', 'linha_editorial') + dd('Objetivos', 'ct.objetivos', 'objetivos', true) + extras +
      inputField('Gancho', 'gancho', 'textarea', { full: true, rows: 2 }) + inputField('Observações', 'observacoes', 'textarea', { full: true, rows: 4 }) + '</div>';
  }
  ACT['ct-abrir'] = function (el) {
    var c = byId(S.conteudos, el.getAttribute('data-id'));
    if (!c) return;
    UI.draft = clone(c); UI.draftKey = '~ct';
    openSheet(c.titulo || 'Conteúdo', ctForm(),
      '<button class="btn btn-danger" data-act="ct-del" style="margin-right:auto">Excluir</button><a class="btn" href="#/conteudo/' + c.id + '" data-act="close-sheet-nav">' + icon('ext') + 'Abrir completo</a>' +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ct-save">Salvar</button>', function () { UI.draft = null; UI.draftKey = null; });
  };
  ACT['ct-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Escreva o título.', true); return; }
    el.disabled = true;
    saveItem('conteudos', d).then(function () { gInvalidate(); closeSheet(); toast('Conteúdo salvo.'); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ct-dup'] = function () {
    var d = clone(UI.draft);
    d.id = 0; d.titulo = (d.titulo || 'Conteúdo') + ' (cópia)'; d.etapa = 'Ideia'; d.metricas = {}; d.checklist = {}; d.link_publicado = ''; delete d.gcal_id;
    saveItem('conteudos', d).then(function () { closeSheet(); toast('Duplicado.'); renderView(); }, fail);
  };
  ACT['ct-del'] = function () {
    var d = UI.draft;
    if (!d || !confirm('Excluir este conteúdo?')) return;
    deleteItem('conteudos', d.id).then(function () { gInvalidate(); closeSheet(); toast('Conteúdo excluído.'); renderView(); }, fail);
  };
  SORT['ct-ordem'] = function (de, para, box) {
    var vis = [].map.call(box.querySelectorAll('[data-sort-item]'), function (r) { return +r.getAttribute('data-id'); });
    var resto = arr(S.settings.custom && S.settings.custom.ordem_conteudos).filter(function (id) { return vis.indexOf(id) < 0; });
    var ordem = vis.concat(resto).slice(0, 200); // shortcut: as configurações guardam até 200 itens por lista; acima disso os mais antigos voltam a ir pela data
    api('POST', 'settings', { custom_patch: { ordem_conteudos: ordem } }).then(function (st) { S.settings = st; toast('Ordem salva.'); renderView(); }, fail);
  };
