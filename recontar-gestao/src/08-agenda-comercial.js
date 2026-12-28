
  /* ================================================================== */
  /* Google Agenda: eventos de todas as agendas (com as cores do Google)  */
  /* ================================================================== */
  S.gm = {};
  var gmLoading = {}, gmAt = {}, gmForce = 0;
  function gOn() { return !!(S.google && S.google.configured); }
  function gCals() { return arr(S.google && S.google.calendars).filter(function (c) { return !c.oculta; }); }
  function gCal(id) { return gCals().filter(function (c) { return c.id === id; })[0]; }
  // Agendas marcadas: as da gerente valem para todos; cada pessoa da equipe muda só no próprio aparelho.
  function gOcultas() {
    if (!CFG.gerente) { try { var l = JSON.parse(localStorage.getItem('rcg-ocultas')); if (Array.isArray(l)) return l; } catch (e) { /* sem escolha própria */ } }
    return arr(S.google && S.google.ocultas);
  }
  function gOcultar(oc) {
    if (!CFG.gerente) { try { localStorage.setItem('rcg-ocultas', JSON.stringify(oc)); } catch (e) { /* modo privado */ } renderView(); return; }
    S.google.ocultas = oc; renderView();
    api('POST', 'google/config', { ocultas: oc }).catch(fail);
  }
  function gHidden(id) { return gOcultas().indexOf(id) >= 0; }
  function syncedIds() { return S.conteudos.map(function (c) { return c.gcal_id; }).filter(Boolean); }
  function isMarketing(e) { return e._app || (S.google && e.cal === S.google.marketing_id && syncedIds().indexOf(e.id) < 0); }
  /**
   * Lembretes "Registrar resultados" vêm do próprio app (7 dias depois de postado),
   * então aparecem no calendário e na agenda mesmo antes de o Google responder.
   * O evento igual que está no Google não aparece duplicado.
   */
  function appReminders(y, m) {
    var key = y + '-' + pad(m + 1), out = [];
    var mk = S.google && S.google.marketing_id, cor = (mk && gCal(mk) && gCal(mk).cor) || '#F6BF26';
    S.conteudos.forEach(function (c) {
      var base = c.etapa === 'Postado' && (c.postado_em || c.data_planejada);
      if (!base) return;
      var dia = iso(addDays(parseISO(base), 7));
      if (dia.slice(0, 7) !== key) return;
      var ok = hasMetrics(c);
      out.push({ id: 'app-lemb-' + c.id, _app: true, _link: '#/conteudo/' + c.id + '?tab=result', cal: mk || 'app', cor: cor, data: dia, inicio: '09:00', fim: '09:30',
        titulo: (ok ? 'Resultados registrados: ' : 'Registrar resultados: ') + (c.titulo || 'post') });
    });
    return out;
  }
  function withApp(y, m, list) {
    var d0 = new Date(y, m, 1), lemb = {};
    S.conteudos.forEach(function (c) { if (c.lembrete_gcal) lemb[c.lembrete_gcal] = 1; });
    return list.filter(function (e) { return !lemb[e.id]; }).concat(appReminders(d0.getFullYear(), d0.getMonth()));
  }

  /** Eventos do mês (carrega sob demanda e redesenha quando chegam). */
  function gMonth(y, m) {
    if (!gOn() || !podeVer('agenda')) return withApp(y, m, []);
    var d0 = new Date(y, m, 1);
    var key = d0.getFullYear() + '-' + pad(d0.getMonth() + 1);
    var fresh = gmAt[key] && Date.now() - gmAt[key] < 2 * 60000;
    if ((!S.gm[key] || !fresh) && !gmLoading[key]) {
      gmLoading[key] = true;
      var de = iso(d0), ate = iso(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
      api('GET', 'google/events?de=' + de + '&ate=' + ate + (Date.now() - gmForce < 8000 ? '&refresh=1' : '')).then(function (r) {
        var before = JSON.stringify(S.gm[key] || null);
        var evs = arr(r.events), cnt = {};
        evs.forEach(function (e) { cnt[e.id] = (cnt[e.id] || 0) + 1; });
        evs.forEach(function (e) { if (cnt[e.id] > 1 && !e.dia_todo) e.rec = true; }); // ponte antiga: mesmo id em vários dias = série
        S.gm[key] = evs; gmAt[key] = Date.now(); gmLoading[key] = false;
        if (arr(r.atualizados).length) {
          r.atualizados.forEach(function (c) { if (!c) return; var x = byId(S.conteudos, c.id); if (x) Object.assign(x, c); else S.conteudos.unshift(c); });
          if (!busy()) renderView();
        }
        if (r.error && UI.route && UI.route.name === 'agenda') toast(r.error, true);
        if (before !== JSON.stringify(S.gm[key]) && !busy() && UI.route && ['agenda', 'conteudos', 'inicio'].indexOf(UI.route.name) >= 0) renderView();
      }, function () { gmLoading[key] = false; });
    }
    return withApp(y, m, S.gm[key] || []);
  }
  function gDay(isoDay) {
    var d = parseISO(isoDay);
    return gMonth(d.getFullYear(), d.getMonth()).filter(function (e) { return e.data === isoDay && !gHidden(e.cal); });
  }
  function loadAgenda(force) {
    if (CLI) return Promise.resolve();
    if (force) { gmAt = {}; }
    var n = new Date();
    gMonth(n.getFullYear(), n.getMonth());
    return Promise.resolve();
  }
  function evStyle(cor) { return 'style="--ev:' + esc(cor || '#9E9E9E') + '"'; }
  /** Evento criado pelo app (post ou lembrete de resultados) abre o post certo. */
  function gEventLink(g) {
    if (!g.id) return '';
    for (var i = 0; i < S.conteudos.length; i++) {
      var c = S.conteudos[i];
      if (c.lembrete_gcal && c.lembrete_gcal === g.id) return '#/conteudo/' + c.id + '?tab=result';
      if (c.gcal_id && c.gcal_id === g.id) return '#/conteudo/' + c.id;
    }
    return '';
  }
  /** Linha do evento na lista do dia (horário, título e agenda), clicável. */
  UI.evReg = {};
  function gEventRow(g) {
    var cal = gCal(g.cal), k = (g.id || '') + '|' + g.data;
    UI.evReg[k] = g;
    var hora = g.inicio ? g.inicio + (g.fim ? '–' + g.fim : '') : 'Dia todo';
    var sub = g._app ? 'Lembrete do app' : (cal ? cal.nome : 'Google Agenda');
    return '<button type="button" class="row gev" data-act="ev-open" data-ev="' + esc(k) + '" style="--ev:' + esc(g.cor || '#9E9E9E') + '"><span class="gev-h">' + esc(hora) + '</span>' +
      '<span class="grow"><span class="title">' + esc(g.titulo || '(sem título)') + '</span><span class="tiny muted">' + esc(sub) + (g.local ? ' · ' + esc(g.local) : '') + '</span></span></button>';
  }
  function gChip(e) { return '<span class="ev g" ' + evStyle(e.cor) + ' title="' + esc(e.titulo) + '">' + (e.inicio ? '<b>' + e.inicio + '</b> ' : '') + esc(e.titulo) + '</span>'; }
  function gEditable() { return !CFG.gerente ? [] : gCals().filter(function (c) { return c.minha !== false; }); }
  function dayTitle(isoDay) { var d = parseISO(isoDay); return isoDay === todayISO() ? 'Hoje' : DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function gRefresh() { gmAt = {}; S.gm = {}; renderView(); }
  /** Avisos que explicam quando algo some da agenda. */
  function agendaAvisos() {
    var out = '', mk = S.google && S.google.marketing_id;
    if (mk && gHidden(mk)) {
      out += '<div class="alert warn" style="margin-bottom:12px"><div class="grow small">A agenda <b>' + esc((gCal(mk) || {}).nome || 'de marketing') + '</b> está desmarcada, por isso os posts (Postar / Postado) e os lembretes de resultados não aparecem aqui.</div><button class="btn btn-sm" data-act="mk-mostrar">Mostrar</button></div>';
    }
    out += fusoAviso();
    return out;
  }
  function fusoAviso() {
    if (!S.fusoDif || Math.abs(S.fusoDif) < 30) return '';
    var h = Math.round(Math.abs(S.fusoDif) / 60 * 10) / 10;
    return '<div class="alert warn" style="margin-bottom:12px"><div class="grow small">O relógio do WordPress está <b>' + String(h).replace('.', ',') + ' h ' + (S.fusoDif > 0 ? 'adiantado' : 'atrasado') + '</b> em relação a este aparelho. Isso muda a hora em que os posts agendados viram Postado. Para corrigir: no painel do WordPress, <b>Configurações → Geral → Fuso horário</b>, escolha <b>São Paulo</b> e salve.</div>' +
      (CFG.adminUrl ? '<a class="btn btn-sm" href="' + esc(CFG.adminUrl.replace(/\/?$/, '/') + 'options-general.php') + '" target="_blank" rel="noopener">Abrir</a>' : '') + '</div>';
  }
  ACT['mk-mostrar'] = function () {
    var mk = S.google.marketing_id;
    gOcultar(gOcultas().filter(function (x) { return x !== mk; }));
  };
  /** A agenda mudou por causa de um post: busca de novo na próxima vez que aparecer. */
  function gInvalidate() { gmAt = {}; gmForce = Date.now(); }

  ACT['ev-open'] = function (el) {
    var e = UI.evReg[el.getAttribute('data-ev')];
    if (!e) return;
    var link = e._link || gEventLink(e);
    if (link) { go(link); return; }
    var d = parseISO(e.data);
    if (e.rec) {
      openSheet(e.titulo || 'Evento', '<p class="small">' + esc(dayTitle(e.data)) + (e.inicio ? ', ' + esc(e.inicio) + (e.fim ? '–' + esc(e.fim) : '') : ', dia todo') + ' · ' + esc((gCal(e.cal) || {}).nome || '') + '</p>' +
        '<div class="alert info"><div class="grow small">Este evento se repete. Para não mudar a série inteira sem querer, altere ou exclua no Google Agenda.</div></div>',
        '<a class="btn" href="https://calendar.google.com/calendar/r/day/' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir no Google Agenda</a><button class="btn btn-primary" data-act="close-sheet">Ok</button>');
      return;
    }
    if (!CFG.gerente) {
      openSheet(e.titulo || 'Evento', '<p class="small">' + esc(dayTitle(e.data)) + (e.inicio ? ', ' + esc(e.inicio) + (e.fim ? '–' + esc(e.fim) : '') : ', dia todo') + ' · ' + esc((gCal(e.cal) || {}).nome || '') + '</p>' + (e.local ? '<p class="small muted">' + esc(e.local) + '</p>' : ''),
        '<button class="btn btn-primary" data-act="close-sheet">Ok</button>');
      return;
    }
    openEvento({ id: e.id, cal: e.cal, titulo: e.titulo, data: e.data, dia_todo: !!e.dia_todo || !e.inicio, hora: e.inicio || '09:00', fim: e.fim || '' });
  };
  ACT['ev-new'] = function (el) {
    var cals = gEditable();
    if (!gOn() || !cals.length) { go('#/agenda'); toast('Conecte o Google Agenda para criar eventos.', true); return; }
    var dia = (el && el.getAttribute('data-d')) || UI.agSel || UI.calSel || todayISO();
    var pref = cals.filter(function (c) { return c.id === UI.evCal; })[0] || cals.filter(function (c) { return /@gmail|@/.test(c.id) && c.id.indexOf('group.') < 0; })[0] || cals[0];
    openEvento({ id: '', cal: pref.id, titulo: '', data: dia, dia_todo: false, hora: '09:00', fim: '10:00' });
  };
  function eventoForm() {
    var d = UI.draft;
    return '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true, placeholder: 'Ex.: Reunião com cliente' }) +
      '<div class="field full"><label for="ev-cal">Agenda</label><select id="ev-cal" data-bind="cal">' + gEditable().map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === d.cal ? ' selected' : '') + '>' + esc(c.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ev-data">Dia</label><input id="ev-data" type="date" data-bind="data" value="' + esc(d.data) + '"></div>' +
      '<div class="field"><span class="field-label">Horário</span><label class="check" style="border:0;padding:8px 0"><input type="checkbox" data-ev-dia' + (d.dia_todo ? ' checked' : '') + '><span>Dia todo</span></label></div>' +
      (d.dia_todo ? '' : '<div class="field"><label for="ev-h">Início</label><input id="ev-h" type="time" data-bind="hora" value="' + esc(d.hora) + '"></div><div class="field"><label for="ev-f">Fim</label><input id="ev-f" type="time" data-bind="fim" value="' + esc(d.fim) + '"></div>') + '</div>' +
      '<p class="tiny muted" style="margin-top:10px">Salvo direto no Google Agenda.</p>';
  }
  function openEvento(ev) {
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = ev; UI.draftKey = '~ev';
    var foot = (ev.id ? '<button class="btn btn-danger" data-act="ev-del" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ev-save">Salvar</button>';
    openSheet(ev.id ? 'Editar evento' : 'Novo evento', eventoForm(), foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  }
  document.addEventListener('change', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-ev-dia') && UI.draftKey === '~ev') {
      UI.draft.dia_todo = e.target.checked;
      var b = $('.sheet-body'); if (b) b.innerHTML = eventoForm();
    }
  });
  ACT['ev-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Dê um título ao evento.', true); return; }
    if (!d.data) { toast('Escolha o dia.', true); return; }
    if (!d.dia_todo && d.fim && d.fim <= d.hora) { toast('O fim precisa ser depois do início.', true); return; }
    UI.evCal = d.cal;
    el.disabled = true;
    api('POST', 'google/evento', { id: d.id, cal: d.cal, titulo: d.titulo, data: d.data, dia_todo: d.dia_todo, hora: d.dia_todo ? '' : d.hora, fim: d.dia_todo ? '' : d.fim }).then(function () {
      closeSheet(); toast(d.id ? 'Evento alterado no Google Agenda.' : 'Evento criado no Google Agenda.');
      UI.agSel = d.data; gRefresh();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ev-del'] = function () {
    var d = UI.draft;
    if (!confirm('Excluir “' + d.titulo + '” do Google Agenda?')) return;
    api('POST', 'google/evento', { id: d.id, cal: d.cal, excluir: 1 }).then(function () { closeSheet(); toast('Evento excluído.'); gRefresh(); }, fail);
  };

  VIEWS.agenda = function () {
    if (!gOn() && !CFG.gerente) return { title: 'Agenda', body: '<div class="empty card"><p>O Google Agenda ainda não foi conectado. Fale com a gerente.</p></div>' };
    if (!gOn()) {
      return { title: 'Agenda', body: '<div class="card" style="max-width:760px"><div style="text-align:center"><div class="big" style="font-size:34px"></div><h2>Conectar Google Agenda</h2>' +
        '<p class="small muted" style="margin:6px auto 0;max-width:500px">Faça uma vez só, no computador. Depois disso, todas as suas agendas aparecem aqui com as cores do Google, e os conteúdos com data vão sozinhos para a agenda de marketing.</p></div>' +
        googleSection() + '</div>' };
    }
    var now = new Date();
    if (!UI.agMonth) UI.agMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    if (!UI.agSel) UI.agSel = todayISO();
    var y = UI.agMonth.getFullYear(), m = UI.agMonth.getMonth();
    var byDay = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      gMonth(y, mm).forEach(function (e) { if (!gHidden(e.cal)) (byDay[e.data] = byDay[e.data] || []).push(e); });
    });
    var prazos = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      var d = new Date(y, mm, 1);
      datasNoMes(d.getFullYear(), d.getMonth()).forEach(function (x) { if (isFiscal(x.item)) (prazos[x.data] = prazos[x.data] || []).push(x.item); });
    });
    var todayI = todayISO();
    var start = weekStart(new Date(y, m, 1));
    var cells = DIAS_CURTO.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = addDays(start, i);
      if (i >= 35 && d.getMonth() !== m) break;
      var k = iso(d), evs = byDay[k] || [], pz = prazos[k] || [];
      var inner = '<span class="num">' + d.getDate() + '</span>';
      var max = 3 - Math.min(1, pz.length);
      pz.slice(0, 1).forEach(function (p) { inner += '<span class="ev fiscal c-red" title="' + esc(p.titulo) + '">' + esc(p.titulo) + '</span>'; });
      evs.slice(0, max).forEach(function (e) { inner += gChip(e); });
      var extra = evs.length - max + Math.max(0, pz.length - 1);
      if (extra > 0) inner += '<span class="more">+' + extra + '</span>';
      inner += '<span class="dots">' + evs.slice(0, 4).map(function (e) { return '<i style="color:' + esc(e.cor) + '"></i>'; }).join('') + (pz.length ? '<i style="color:var(--c-red-fg)"></i>' : '') + '</span>';
      cells += '<button class="day' + (d.getMonth() !== m ? ' out' : '') + (k === todayI ? ' today' : '') + (k === UI.agSel ? ' sel' : '') + '" data-act="ag-day" data-d="' + k + '">' + inner + '</button>';
    }
    var selEv = byDay[UI.agSel] || [], selPz = prazos[UI.agSel] || [];
    var dayCard = '<section class="card day-card"><div class="card-head"><h2>' + esc(dayTitle(UI.agSel)) + '</h2></div>' +
      selPz.map(function (p) { return '<div class="alert warn"><div class="grow"><b>' + esc(p.titulo) + '</b>' + dataTags(p) + '<div class="small">' + esc(p.descricao) + '</div></div></div>'; }).join('') +
      (selEv.length ? '<div class="list">' + selEv.map(gEventRow).join('') + '</div>' : (selPz.length ? '' : '<p class="muted small">Nenhum compromisso neste dia.</p>')) + '</section>';
    var mine = gCals().filter(function (c) { return c.minha !== false; }), others = gCals().filter(function (c) { return c.minha === false; });
    var tog = function (c) { return '<label class="cal-tog" ' + evStyle(c.cor) + '><input type="checkbox" data-gcal="' + esc(c.id) + '"' + (gHidden(c.id) ? '' : ' checked') + '><i></i><span>' + esc(c.nome) + '</span></label>'; };
    var legend = '<section class="card section"><div class="cal-legend"><div><span class="field-label">Minhas agendas</span>' + mine.map(tog).join('') + '</div>' +
      (others.length ? '<div><span class="field-label">Outras agendas</span>' + others.map(tog).join('') + '</div>' : '') +
      '<div><label class="cal-tog" style="--ev:var(--c-red-fg)"><input type="checkbox" checked disabled><i></i><span>Prazos fiscais</span></label></div></div>' +
      (CFG.gerente ? '<details class="alt-method"><summary>Conexão com o Google</summary>' + googleSection() + '</details>' : '') + '</section>';
    var head = '<div class="cal-head"><button class="btn btn-ghost btn-icon" data-act="ag-nav" data-n="-1" aria-label="Mês anterior">' + icon('back') + '</button><h2>' + MESES[m] + ' ' + y + '</h2>' +
      '<button class="btn btn-sm" data-act="ag-today">Hoje</button><button class="btn btn-ghost btn-icon" data-act="ag-nav" data-n="1" aria-label="Próximo mês">' + icon('next') + '</button></div>';
    return {
      title: 'Agenda',
      actions: '<button class="btn btn-sm btn-ghost" data-act="ag-refresh">Atualizar</button>' + (gEditable().length ? '<button class="btn btn-sm btn-add" data-act="ev-new">+ Evento</button>' : ''),
      body: agendaAvisos() + '<div class="agenda-wrap cal-layout"><div>' + head + '<div class="cal">' + cells + '</div></div><aside>' + dayCard + legend + '</aside></div>'
    };
  };
  ACT['ag-nav'] = function (el) { UI.agMonth = new Date(UI.agMonth.getFullYear(), UI.agMonth.getMonth() + (+el.getAttribute('data-n')), 1); renderView(); };
  ACT['ag-today'] = function () { var n = new Date(); UI.agMonth = new Date(n.getFullYear(), n.getMonth(), 1); UI.agSel = todayISO(); renderView(); };
  ACT['ag-day'] = function (el) {
    UI.agSel = el.getAttribute('data-d');
    var d = parseISO(UI.agSel);
    if (d.getMonth() !== UI.agMonth.getMonth()) UI.agMonth = new Date(d.getFullYear(), d.getMonth(), 1);
    renderView();
    var p = $('#content .section'); if (p && window.matchMedia('(max-width: 700px)').matches) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  ACT['ag-refresh'] = function () {
    gmAt = {}; gmForce = Date.now();
    if (!CFG.gerente) { S.gm = {}; renderView(); toast('Agenda atualizada.'); return; }
    api('POST', 'google/config', { refresh: 1 }).then(function (g) { S.google = g; S.gm = {}; renderView(); toast('Agenda atualizada.'); }, fail);
  };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.hasAttribute('data-gcal')) return;
    var id = el.getAttribute('data-gcal');
    var oc = gOcultas().filter(function (x) { return x !== id; });
    if (!el.checked) oc.push(id);
    gOcultar(oc);
  });

  /* ================================================================== */
  /* Início: sem botões; hoje + prazos + módulos                          */
  /* ================================================================== */
  VIEWS.inicio = function () {
    var hoje = new Date(new Date().toDateString());
    var hI = iso(hoje);
    var ws = iso(weekStart(hoje)), we = iso(addDays(weekStart(hoje), 6));
    var C = S.conteudos;
    var semana = C.filter(function (c) { return c.data_planejada >= ws && c.data_planejada <= we; }).length;
    var meta = +S.settings.meta_semanal || 3;
    var prod = C.filter(function (c) { return emProducao(c); }).length;
    var ideias = C.filter(function (c) { return c.etapa === 'Ideia'; }).length;
    var hojeG = gDay(hI);
    var hojeC = C.filter(function (c) { return c.data_planejada === hI; });
    var prazos = S.datas.map(function (d) { return { d: d, w: nextOccurrence(d, hoje) }; })
      .filter(function (x) { return isFiscal(x.d) && x.w && daysBetween(hoje, x.w) <= 15; })
      .sort(function (a, b) { return a.w - b.w; });
    var nome = CFG.userName ? ', ' + CFG.userName : '';

    var hojeHTML = hojeG.map(gEventRow).join('') + hojeC.map(contentRow).join('');
    var cal = S.settings.calendly || {};
    var mk = '<a class="card module" href="#/marketing"><div class="module-top"><span class="module-ico">' + icon('zap') + '</span><div><h2>Marketing</h2><div class="small muted">Conteúdo, roteiros e resultados</div></div>' + icon('next') + '</div>' +
      '<div class="module-stats"><div><b>' + semana + '<small>/' + meta + '</small></b><span>nesta semana</span></div><div><b>' + prod + '</b><span>em produção</span></div><div><b>' + ideias + '</b><span>ideias</span></div></div></a>';
    var cm = '<a class="card module" href="#/comercial"><div class="module-top"><span class="module-ico">' + icon('brief') + '</span><div><h2>Comercial</h2><div class="small muted">Agendamentos pelo Calendly</div></div>' + icon('next') + '</div>' +
      (cal.url ? '<div class="small muted" style="margin-top:10px">' + esc(cal.url.replace(/^https:\/\//, '')) + '</div>' : '') + '</a>';
    var fm = finTotals([ym(hoje)]);
    var fn = '<a class="card module" href="#/financeiro"><div class="module-top"><span class="module-ico">' + icon('money') + '</span><div><h2>Financeiro</h2><div class="small muted">Receitas, despesas, lucro e caixa</div></div>' + icon('next') + '</div>' +
      (lancs().length ? '<div class="module-stats"><div><b class="fin-mini">' + esc(brlShort(fm.receita)) + '</b><span>receitas no mês</span></div><div><b class="fin-mini">' + esc(brlShort(fm.lucro)) + '</b><span>' + (fm.lucro >= 0 ? 'lucro' : 'prejuízo') + '</span></div><div><b class="fin-mini">' + esc(brlShort(saldoAte(hI))) + '</b><span>em caixa</span></div></div>' :
        '<div class="small muted" style="margin-top:10px">Comece lançando receitas e despesas ou importe o extrato do banco.</div>') + '</a>';
    var soon = SOON.map(function (n) {
      return '<div class="card module soon"><div class="module-top"><span class="module-ico">' + icon(n.i) + '</span><div><h2>' + esc(n.t) + '</h2><div class="small muted">Em breve</div></div></div></div>';
    }).join('');

    var body = '<div class="hero"><div><h2>Olá' + esc(nome) + '!</h2><p>' + esc(DIAS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p></div></div>' +
      '<div class="grid grid-2 section" style="align-items:start"><div>' +
      '<section class="card"><div class="card-head"><h2>Hoje</h2><a class="btn btn-sm btn-ghost" href="#/agenda">' + (gOn() ? 'Ver agenda' : 'Conectar Google Agenda') + '</a></div>' +
      (hojeHTML ? '<div class="list">' + hojeHTML + '</div>' : '<div class="empty" style="padding:18px"><p>Nada marcado para hoje </p></div>') + '</section>' +
      '<section class="card section"><div class="card-head"><h2>Próximos prazos fiscais</h2><a class="btn btn-sm btn-ghost" href="#/agenda">Todas as datas</a></div>' +
      (prazos.length ? '<div class="list">' + prazos.map(function (x) {
        var dd = daysBetween(hoje, x.w);
        return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + x.w.getDate() + '</b><span>' + MES_CURTO[x.w.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(x.d.titulo) + '</div><div class="tiny muted">' + (dd === 0 ? 'Hoje' : dd === 1 ? 'Amanhã' : 'Em ' + dd + ' dias') + ' · ' + esc(trunc(x.d.descricao, 90)) + '</div></div></div>';
      }).join('') + '</div>' : '<p class="muted small">Nenhum prazo nos próximos 15 dias.</p>') + '</section></div>' +
      '<section><div class="section-head"><h2>Módulos</h2></div><div class="modules">' + mk + fn + cm + soon + '</div></section></div>';
    return { title: 'Início', body: body };
  };

  /* ================================================================== */
  /* Comercial: Calendly                                                 */
  /* ================================================================== */
  function waLink(url, nome) {
    return 'https://wa.me/?text=' + encodeURIComponent('Olá! Para agendar ' + (nome ? '(' + nome + ') ' : '') + 'é só escolher o melhor horário aqui: ' + url);
  }
  VIEWS.comercial = function () {
    var cal = S.settings.calendly || {};
    if (!S.calendly && !UI._calLoading) {
      UI._calLoading = true;
      api('GET', 'calendly').then(function (r) { S.calendly = r; UI._calLoading = false; if (UI.route && UI.route.name === 'agendamentos') renderView(); }, function () { UI._calLoading = false; S.calendly = { token: false, eventos: [] }; if (UI.route && UI.route.name === 'agendamentos') renderView(); });
    }
    var tipos = arr(cal.tipos);
    var linkCard = '<section class="card"><div class="card-head"><h2>Seu link de agendamento</h2></div>' +
      (cal.url ? '<p style="word-break:break-all"><a href="' + esc(cal.url) + '" target="_blank" rel="noopener">' + esc(cal.url) + '</a></p>' +
        '<div class="btn-row"><button class="btn btn-primary btn-sm" data-act="copy" data-text="' + esc(cal.url) + '">' + icon('copy') + 'Copiar link</button>' +
        '<a class="btn btn-sm" href="' + esc(waLink(cal.url)) + '" target="_blank" rel="noopener">Enviar no WhatsApp</a>' +
        '<a class="btn btn-sm" href="https://calendly.com/app/scheduled_events/user/me" target="_blank" rel="noopener">' + icon('ext') + 'Abrir Calendly</a></div>' :
        '<p class="muted">Cadastre o seu link do Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a>.</p>') + '</section>';
    var tiposCard = tipos.length ? '<section class="card section"><div class="card-head"><h2>Tipos de reunião</h2></div><div class="list">' + tipos.map(function (t) {
      return '<div class="row" style="cursor:default;flex-wrap:wrap"><div class="grow"><div class="title">' + esc(t.nome) + '</div><div class="tiny muted">' + (t.duracao ? t.duracao + ' min · ' : '') + esc(t.desc || '') + '</div></div>' +
        '<div class="btn-row"><button class="btn btn-sm" data-act="copy" data-text="' + esc(t.url) + '">' + icon('copy') + 'Copiar</button><a class="btn btn-sm" href="' + esc(waLink(t.url, t.nome)) + '" target="_blank" rel="noopener">WhatsApp</a><a class="btn btn-sm btn-ghost" href="' + esc(t.url) + '" target="_blank" rel="noopener">' + icon('ext') + '</a></div></div>';
    }).join('') + '</div></section>' : '';
    var ev = S.calendly;
    var prox = '<section class="card section"><div class="card-head"><h2>Próximas reuniões</h2>' + (ev && ev.token ? '<button class="btn btn-sm btn-ghost" data-act="cal-refresh">Atualizar</button>' : '') + '</div>' +
      (!ev ? '<p class="muted small">Carregando…</p>' :
        !ev.token ? '<p class="small muted">Para ver aqui quem marcou e quando, conecte o Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a>. As reuniões marcadas também aparecem na sua <a href="#/agenda">Agenda</a>, porque o Calendly grava no Google.</p>' :
        ev.error ? '<p class="small" style="color:var(--danger)">' + esc(ev.error) + '</p>' :
        !arr(ev.eventos).length ? '<p class="muted small">Nenhuma reunião marcada.</p>' :
        '<div class="list">' + ev.eventos.map(function (e) {
          var d = parseISO(e.data);
          return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(e.inicio + '–' + e.fim + ' · ' + e.nome) + '</div>' +
            '<div class="tiny muted">' + esc(arr(e.quem).map(function (q) { return q.nome + (q.email ? ' (' + q.email + ')' : ''); }).join(', ') || '—') + '</div></div>' +
            (e.link ? '<a class="btn btn-sm" href="' + esc(e.link) + '" target="_blank" rel="noopener">Entrar</a>' : '') + '</div>';
        }).join('') + '</div>') + '</section>';
    return { title: 'Agendamentos', body: '<div class="grid grid-2" style="align-items:start"><div>' + linkCard + tiposCard + '</div><div>' + prox + '</div></div>' };
  };
  /* Comercial = CRM (embutido) | Agendamentos (Calendly) */
  // Comercial virou duas páginas: CRM e Agendamentos. O endereço antigo leva para a certa.
  VIEWS.agendamentos = VIEWS.comercial;
  VIEWS.comercial = function (r) { location.replace(r.q.aba === 'agenda' ? '#/agendamentos' : '#/crm'); return { title: '' }; };
  VIEWS.crm = function () {
    if (!RCG.crm) return { title: 'CRM', body: '<div class="empty card"><p>O CRM não está disponível para o seu usuário.</p></div>' };
    return { title: 'CRM', wide: true, crm: 'base', body: '' };
  };
  // Administração do CRM: aberta pelas Configurações do app.
  VIEWS['crm-admin'] = function () {
    if (!RCG.crm || !RCG.crm.config.canSystemAdmin) return { title: 'Administração do CRM', back: '#/config', body: '<div class="empty card"><p>Só administradores podem abrir esta parte.</p></div>' };
    return { title: 'Administração do CRM', back: '#/config?s=crm', wide: true, crm: 'administracao', body: '' };
  };
  // O CRM é desenhado dentro da página (sem iframe), numa área que fica guardada:
  // sair e voltar não recarrega nem volta ao início.
  function crmHost(on) {
    var h = $('#crm-host');
    if (!on && !h) return;
    if (!h) {
      h = document.createElement('div');
      h.id = 'crm-host'; h.className = 'content wide crm-host';
      h.innerHTML = '<div id="rcrm-root" class="rcrm-app-page"></div>';
      $('#content').after(h);
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = RCG.crm.css; document.head.appendChild(css);
      window.RCRM = RCG.crm.config;
      // Na ordem: os outros arquivos do CRM dependem do primeiro.
      UI.crmPronto = RCG.crm.js.reduce(function (p, src) {
        return p.then(function () { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.body.appendChild(sc); }); });
      }, Promise.resolve()).catch(function () { $('#rcrm-root').innerHTML = '<div class="empty card"><p>Não consegui carregar o CRM. Recarregue a página.</p></div>'; });
    }
    h.hidden = !on;
    $('#content').classList.toggle('crm-on', !!on);
    if (!on) return;
    // Base (abas do CRM) ou Administração (sem as abas): troca só quando muda.
    h.classList.toggle('crm-admin', on === 'administracao');
    if (UI.crmModo !== on) {
      var ir = (UI.crmModo || on === 'administracao') ? (on === 'administracao' ? 'administracao' : 'relacionamento') : null;
      UI.crmModo = on;
      if (ir) UI.crmPronto.then(function () { if (window.RCRMNavigateTo) window.RCRMNavigateTo(ir); });
    }
  }
  ACT['cal-refresh'] = function () { api('GET', 'calendly?refresh=1').then(function (r) { S.calendly = r; renderView(); }, fail); };

  /* ================================================================== */
  /* Biblioteca: Referências | Ganchos | Fontes | Estudos                  */
  /* ================================================================== */
  var GOSTEI = ['Edição', 'Conteúdo', 'Gancho', 'Roteiro', 'Só a legislação', 'Conteúdo legal — adaptar', 'Formato', 'Legenda', 'Áudio / música', 'Capa'];
  function gosteiList() { return arr(S.settings.listas && S.settings.listas.gostei).length ? S.settings.listas.gostei : GOSTEI; }
  function hostOf(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0]; }

  VIEWS.biblioteca = function (r) {
    if (r.q.f && UI.bf._q !== r.raw) { UI.bf.f = r.q.f; UI.bf._q = r.raw; }
    var f = UI.bf.f;
    if (['referencias', 'ganchos', 'etiquetas', 'ctas'].indexOf(f) < 0) f = 'referencias';
    var tabs = [['referencias', 'Referências', S.referencias.length + S.arquivos.filter(function (a) { return a.tipo !== 'pasta'; }).length], ['ganchos', 'Ganchos', S.ganchos.length], ['etiquetas', 'Etiquetas', ''], ['ctas', 'CTAs', '']];
    var seg = '<div class="seg view-switch" role="tablist" style="max-width:720px">' + tabs.map(function (t) {
      return '<button role="tab" aria-selected="' + (f === t[0]) + '" data-act="bf" data-f="' + t[0] + '">' + t[1] + ' <span class="muted">' + t[2] + '</span></button>';
    }).join('') + '</div>';
    var out;
    if (f === 'ganchos') out = V_GANCHOS(r);
    else if (f === 'etiquetas' || f === 'ctas') {
      // Etiquetas dos conteúdos e Sugestões de CTA (vieram das Configurações).
      cfgPrepara();
      out = { actions: '', body: '<section class="card section">' + (f === 'ctas' ? '<p class="small muted">Frases sugeridas para cada objetivo, usadas no roteiro.</p>' + cfgCtas() : cfgListas(UI.draft)) + '</section>' +
        '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : 'Tudo salvo') + '</span><button class="btn btn-primary" data-act="save-cfg">Salvar</button></div>' };
    } else out = viewRefs();
    return { title: 'Biblioteca', actions: out.actions, body: seg + out.body };
  };

  function viewRefs() {
    var cur = UI.arq.pasta;
    var arq = viewArquivos();
    var list = S.referencias.filter(function (x) { return (+x.pasta || 0) === cur; }).sort(function (a, b) { return b.id - a.id; });
    var body = '<p class="small muted">Guarde vídeos que você gostou (link), fotos e arquivos, organizados em pastas.</p>' + arq.body +
      (list.length ? '<div class="grid grid-2 section">' + list.map(function (x) {
        return '<a class="card" href="#/referencia/' + x.id + '" style="text-decoration:none;color:inherit;display:block">' +
          '<h3>' + esc(x.titulo || hostOf(x.link) || 'Referência') + '</h3><div class="small muted">' + esc([x.criador, hostOf(x.link)].filter(Boolean).join(' · ')) + '</div>' +
          (arr(x.tags).length ? '<div class="chips" style="margin-top:8px">' + x.tags.map(function (t) { return chip(t, 'pink'); }).join('') + '</div>' : '') +
          (x.por_que ? '<p class="small" style="margin-top:8px">' + esc(trunc(x.por_que, 160)) + '</p>' : '') + '</a>';
      }).join('') + '</div>' : (arq.vazio ? '<div class="empty card section"><p>' + (cur ? 'Pasta vazia.' : 'Nada aqui ainda.') + ' Use <b>Link</b>, <b>Enviar arquivos</b> ou <b>Nova pasta</b>.</p></div>' : ''));
    return { body: body, actions: '' };
  }

  VIEWS.referencia = function (r) {
    var key = 'ref:' + r.id;
    if (UI.draftKey !== key) {
      UI.draftKey = key; UI.dirty = false;
      if (r.id === 'novo') UI.draft = { id: 0, titulo: '', criador: '', link: '', tags: [], por_que: '', ideia_adaptada: '', status: 'Analisado', plataformas: [], metricas: {}, data_analise: todayISO(), pasta: +r.q.pasta || 0 };
      else {
        var found = byId(S.referencias, r.id);
        if (!found) return { title: 'Não encontrado', back: '#/biblioteca?f=referencias', body: '<div class="empty"><p>Essa referência não existe mais.</p></div>' };
        UI.draft = clone(found);
      }
    }
    var d = UI.draft;
    var body = '<div style="max-width:760px"><a class="btn btn-sm btn-ghost back-flow" href="#/biblioteca?f=referencias">' + icon('back') + 'Voltar para referências</a>' +
      '<section class="card" style="margin-top:8px"><div class="form-grid">' +
      inputField('Link do vídeo', 'link', 'url', { full: true, placeholder: 'https://www.instagram.com/reel/…' }) +
      inputField('Título (opcional)', 'titulo', 'text', { placeholder: 'Do que se trata' }) + inputField('Perfil / criador', 'criador', 'text', { placeholder: '@perfil' }) +
      '<div class="field full"><label for="f-pasta-ref">Pasta</label><select id="f-pasta-ref" data-bind="pasta" data-type="number"><option value="0">Referências (início)</option>' + S.arquivos.filter(function (a) { return a.tipo === 'pasta'; }).map(function (pa) {
        return '<option value="' + pa.id + '"' + (+d.pasta === pa.id ? ' selected' : '') + '>' + esc(arqCaminho(pa.id).map(function (x) { return x.titulo; }).join(' / ')) + '</option>';
      }).join('') + '</select></div>' +
      toggles('O que eu gostei', 'tags', gosteiList()) +
      inputField('Anotações', 'por_que', 'textarea', { full: true, rows: 4, placeholder: 'O que chamou a atenção? Ex.: a edição com legenda grande, o gancho, a explicação da lei…' }) +
      inputField('Como adaptar para mim', 'ideia_adaptada', 'textarea', { full: true, rows: 3, placeholder: 'Ex.: usar o mesmo formato para falar de Fator R' }) +
      '</div></section>' +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : (d.id ? 'Salvo' : 'Nova referência')) + '</span>' +
      (d.id ? '<button class="btn btn-danger" data-act="del-ref2">Excluir</button><a class="btn" href="#/conteudo/novo?ref=' + d.id + '">' + icon('plus') + 'Criar conteúdo</a>' : '') +
      (d.link ? '<a class="btn" href="' + esc(d.link) + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir vídeo</a>' : '') +
      '<button class="btn btn-primary" data-act="save-ref2">Salvar</button></div></div>';
    return { title: d.id ? 'Referência' : 'Nova referência', back: '#/biblioteca?f=referencias', body: body };
  };
  ACT['save-ref2'] = function (el) {
    var d = UI.draft;
    if (!String(d.link || '').trim() && !String(d.titulo || '').trim()) { toast('Cole o link do vídeo.', true); return; }
    if (!d.titulo) d.titulo = hostOf(d.link);
    el.disabled = true;
    var isNew = !d.id;
    saveItem('referencias', d).then(function (saved) {
      UI.dirty = false; UI.draft = clone(saved); toast('Referência salva!');
      if (isNew) { UI.draftKey = 'ref:' + saved.id; UI.skipHash = true; location.replace('#/referencia/' + saved.id); UI.route = parseHash(); UI.lastHash = location.hash; }
      renderView();
    }, fail).then(function () { el.disabled = false; });
  };
  ACT['del-ref2'] = function () {
    if (!confirm('Excluir esta referência?')) return;
    deleteItem('referencias', UI.draft.id).then(function () { UI.dirty = false; go('#/biblioteca?f=referencias'); }, fail);
  };

  function viewFontes() {
    var groups = {};
    S.fontes.forEach(function (x) { (groups[x.categoria || 'Outras'] = groups[x.categoria || 'Outras'] || []).push(x); });
    var body = '<p class="small muted">Sites onde você confere as informações antes de postar.</p>' + (S.fontes.length ? Object.keys(groups).sort().map(function (g) {
      return '<section class="card section"><h3 style="margin-bottom:6px">' + esc(g) + '</h3><ul class="fontes">' + groups[g].map(function (x) {
        return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.titulo || hostOf(x.url)) + '</a> <button class="linkbtn" data-act="edit-fonte" data-id="' + x.id + '">editar</button></li>';
      }).join('') + '</ul></section>';
    }).join('') : '<div class="empty card"><p>Nenhuma fonte ainda.</p></div>');
    return { body: body, actions: '<button class="btn btn-primary" data-act="edit-fonte">' + icon('plus') + '<span class="hide-mobile">Nova fonte</span></button>' };
  }
  ACT['edit-fonte'] = function (el) {
    var id = el.getAttribute('data-id');
    var f = id ? clone(byId(S.fontes, id)) : { titulo: '', url: '', categoria: '' };
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = f; UI.draftKey = '~fonte';
    var cats = S.fontes.map(function (x) { return x.categoria; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var body = '<div class="form-grid" style="grid-template-columns:1fr">' + inputField('Link', 'url', 'url', { placeholder: 'https://…' }) + inputField('Nome', 'titulo', 'text', { placeholder: 'Ex.: Receita Federal — notícias' }) +
      '<div class="field"><label for="f-cat">Categoria</label><input id="f-cat" type="text" list="fcats" data-bind="categoria" value="' + esc(f.categoria) + '" placeholder="Oficial, Notícias…"><datalist id="fcats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div></div>';
    var foot = (id ? '<button class="btn btn-danger" data-act="del-fonte" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="save-fonte">Salvar</button>';
    openSheet(id ? 'Editar fonte' : 'Nova fonte', body, foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  ACT['save-fonte'] = function () {
    var f = UI.draft;
    if (!/^https?:\/\//.test(String(f.url || ''))) { toast('Cole um link que comece com https://', true); return; }
    if (!f.titulo) f.titulo = hostOf(f.url);
    saveItem('fontes', f).then(function () { closeSheet(); toast('Fonte salva.'); renderView(); }, fail);
  };
  ACT['del-fonte'] = function (el) {
    if (!confirm('Excluir esta fonte?')) return;
    deleteItem('fontes', el.getAttribute('data-id')).then(function () { closeSheet(); renderView(); }, fail);
  };

  /* ================================================================== */
  /* Configurações: Google Agenda (ponte) e Comercial (Calendly)          */
  /* ================================================================== */
  function gasSteps() {
    if (!S.gScript) {
      api('GET', 'google?script=1').then(function (r) { S.gScript = r.script; if (UI.route && ['config', 'agenda'].indexOf(UI.route.name) >= 0) renderView(); }, fail);
    }
    return '<ol class="steps-ios small" style="margin-top:12px">' +
      '<li>Toque em <b>Copiar código</b> abaixo. Depois entre em <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener"><b>script.google.com</b></a> logada em <b>rebecaacontadora@gmail.com</b> (abre um projeto novo).</li>' +
      '<li>Apague o que estiver escrito e cole o código. Clique no disquete (Salvar).<br><button class="btn btn-sm" style="margin-top:6px" data-act="copy-gas" ' + (S.gScript ? '' : 'disabled') + '>' + icon('copy') + 'Copiar código</button></li>' +
      '<li><b>Implantar → Nova implantação</b> → engrenagem → <b>App da Web</b>. “Executar como”: <b>Eu</b>; “Quem pode acessar”: <b>Qualquer pessoa</b> → <b>Implantar</b>.</li>' +
      '<li>Autorize: sua conta → <b>Avançado</b> → <b>Acessar projeto</b> → <b>Permitir</b>.</li>' +
      '<li>Copie o <b>URL do app da Web</b> e cole aqui.</li></ol>' +
      '<div class="field"><input type="url" id="gas-url" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn btn-sm" data-act="gas-connect">Conectar pelo Apps Script</button></div>';
  }
  function googleSection() {
    var g = S.google || {};
    if (g.configured) {
      var cals = gCals();
      return '<div class="alert good"><span class="ico"></span><div class="grow small"><b>Conectado</b>' + (g.email ? ' · ' + esc(g.email) : '') +
        '<div class="tiny">' + (g.modo === 'google' ? 'Pelo login do Google' : 'Pela ponte do Apps Script') + '</div></div>' +
        '<div class="btn-row">' + (g.client ? '<a class="btn btn-sm" href="' + esc(g.start_url) + '">Trocar de conta</a>' : '') + '<button class="btn btn-sm" data-act="gas-disconnect">Desconectar</button></div></div>' +
        '<div class="field" style="margin-top:14px"><label for="mk-cal">Agenda de marketing e conteúdo</label><select id="mk-cal">' +
        '<option value="">— não gravar conteúdos no Google —</option>' + cals.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === g.marketing_id ? ' selected' : '') + '>' + esc(c.nome) + '</option>'; }).join('') + '</select>' +
        '<div class="help">Conteúdos com data entram sozinhos nesta agenda (e saem se você tirar a data ou excluir). O calendário de Conteúdos mostra só esta agenda.</div></div>' +
        '<h3 style="margin:16px 0 6px">Suas agendas</h3><div class="cal-legend">' + cals.map(function (c) { return '<span class="cal-tog" ' + evStyle(c.cor) + '><i></i><span>' + esc(c.nome) + (c.id === g.marketing_id ? ' <b>(marketing)</b>' : '') + '</span></span>'; }).join('') + '</div>' +
        '<button class="btn btn-sm" data-act="ag-refresh" style="margin-top:10px">Atualizar lista de agendas</button>';
    }
    var https = /^https:/.test(g.redirect_uri || '');
    var setup = '<p class="small"><b>Configuração única</b> (uns 10 minutos, no computador). Depois disso, conectar ou trocar de e-mail é só tocar em “Conectar com Google”.</p>' +
      (https ? '' : '<div class="alert warn"><span class="ico"></span><div class="grow small">O Google só aceita sites com <b>https://</b>. Ative o certificado SSL na sua hospedagem antes.</div></div>') +
      '<ol class="steps-ios small" style="margin-top:10px">' +
      '<li>Abra <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener"><b>console.cloud.google.com</b></a> e crie um projeto chamado <b>Recontar Gestão</b>.</li>' +
      '<li>Ative a agenda: <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener"><b>Google Calendar API</b></a> → <b>Ativar</b>.</li>' +
      '<li>Em <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener"><b>Google Auth Platform</b></a> → <b>Começar</b>: nome do app <b>Recontar Gestão</b>, seu e-mail, público <b>Externo</b> → Criar. Depois, em <b>Público</b>, toque em <b>Publicar app</b> (assim a conexão não expira em 7 dias).</li>' +
      '<li>Em <b>Clientes</b> → <b>Criar cliente</b> → tipo <b>Aplicativo da Web</b>. Em “URIs de redirecionamento autorizados”, cole:<br><span class="kbd" style="word-break:break-all">' + esc(g.redirect_uri || '') + '</span> <button class="btn btn-sm btn-ghost" data-act="copy" data-text="' + esc(g.redirect_uri || '') + '">' + icon('copy') + 'Copiar</button><br>→ <b>Criar</b>.</li>' +
      '<li>Copie o <b>ID do cliente</b> e a <b>Chave secreta do cliente</b> e cole aqui.</li></ol>' +
      '<div class="form-grid"><div class="field"><label for="gc-id">ID do cliente</label><input type="text" id="gc-id" value="' + esc(g.client_id || '') + '" placeholder="…apps.googleusercontent.com"></div>' +
      '<div class="field"><label for="gc-secret">Chave secreta do cliente</label><input type="password" id="gc-secret" placeholder="' + (g.client ? 'Guardada — cole outra para trocar' : 'GOCSPX-…') + '"></div></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn btn-sm btn-primary" data-act="gclient-save">Salvar</button></div>';
    var oauth = g.client && !UI.gEdit ?
      '<div class="connect-google"><a class="btn btn-primary" href="' + esc(g.start_url) + '">' + icon('google') + 'Conectar com Google</a>' +
      '<p class="small muted" style="margin:8px 0 0">Você escolhe o e-mail e autoriza. Se aparecer “O Google não verificou este app”, toque em <b>Avançado</b> → <b>Acessar Recontar Gestão</b>.</p>' +
      '<button class="linkbtn" data-act="gclient-edit" style="margin-top:8px">Ver ou trocar a configuração do Google Cloud</button></div>' : setup;
    if (g.client) {
      return oauth + '<details class="alt-method"><summary>Outra forma: ponte do Apps Script</summary>' + gasSteps() + '</details>';
    }
    return gasSteps() + '<details class="alt-method"><summary>Outra forma: botão “Conectar com Google” (precisa de configuração no Google Cloud)</summary>' + oauth + '</details>';
  }
  ACT['gclient-edit'] = function () { UI.gEdit = true; renderView(); };
  ACT['gclient-save'] = function () {
    var id = (($('#gc-id') || {}).value || '').trim(), secret = (($('#gc-secret') || {}).value || '').trim();
    if (!id || (!secret && !(S.google && S.google.client))) { toast('Cole o ID do cliente e a chave secreta.', true); return; }
    api('POST', 'google/client', { id: id, secret: secret }).then(function (g) { S.google = g; UI.gEdit = false; toast('Configuração salva. Agora toque em “Conectar com Google”.'); renderView(); }, fail);
  };
  ACT['copy-gas'] = function () { copyText(S.gScript || ''); };
  ACT['gas-connect'] = function (el) {
    var url = (($('#gas-url') || {}).value || '').trim();
    if (!url) { toast('Cole o URL do app da Web.', true); return; }
    el.disabled = true; el.textContent = 'Conectando…';
    api('POST', 'google', { url: url }).then(function (g) {
      S.google = g; S.gm = {}; gmAt = {};
      toast('Google Agenda conectado! ' + gCals().length + ' agendas encontradas.');
      loadAll();
    }, function (e) { fail(e); el.disabled = false; el.textContent = 'Conectar'; });
  };
  ACT['gas-disconnect'] = function () {
    if (!confirm('Desconectar o Google Agenda do app?')) return;
    api('POST', 'google', { url: '' }).then(function (g) { S.google = g; S.gm = {}; renderView(); }, fail);
  };
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'mk-cal') return;
    var id = e.target.value;
    toast('Atualizando a agenda de marketing…');
    api('POST', 'google/config', { marketing_id: id }).then(function (g) {
      S.google = g; S.gm = {}; gmAt = {};
      toast(id ? 'Pronto! Os conteúdos com data estão nessa agenda.' : 'Conteúdos não serão gravados no Google.');
      loadAll();
    }, fail);
  });

  function comercialSection(D) {
    var tipos = arr(D.s.calendly && D.s.calendly.tipos);
    return '<div class="form-grid">' + inputField('Link principal do Calendly', 's.calendly.url', 'url', { full: true, placeholder: 'https://calendly.com/…' }) + '</div>' +
      '<h3 style="margin:16px 0 8px">Tipos de reunião</h3>' + tipos.map(function (t, i) {
        return '<div class="dna-edit" style="margin-bottom:10px"><div class="form-grid">' + inputField('Nome', 's.calendly.tipos.' + i + '.nome', 'text') + inputField('Duração (min)', 's.calendly.tipos.' + i + '.duracao', 'number') +
          inputField('Link', 's.calendly.tipos.' + i + '.url', 'url', { full: true }) + inputField('Para que serve', 's.calendly.tipos.' + i + '.desc', 'text', { full: true }) + '</div>' +
          '<button class="btn btn-sm btn-ghost btn-danger" data-act="cal-del" data-i="' + i + '">' + icon('trash') + 'Remover</button></div>';
      }).join('') + '<button class="btn btn-sm" data-act="cal-add">' + icon('plus') + 'Adicionar tipo de reunião</button>' +
      '<h3 style="margin:18px 0 6px">Ver as próximas reuniões no app (opcional)</h3>' +
      '<p class="small muted">No Calendly: <b>Integrações → API e webhooks → Gerar novo token</b>. Copie o token e cole aqui. Ele fica guardado só no seu WordPress.</p>' +
      '<div class="btn-row"><input type="password" id="cal-token" placeholder="' + (S.calendly && S.calendly.token ? 'Conectado — cole outro para trocar' : 'Token pessoal do Calendly') + '" style="flex:1;min-width:200px">' +
      '<button class="btn btn-sm btn-primary" data-act="cal-token">Conectar</button>' + (S.calendly && S.calendly.token ? '<button class="btn btn-sm" data-act="cal-token-off">Desconectar</button>' : '') + '</div>';
  }
  ACT['cal-add'] = function () { UI.draft.s.calendly = UI.draft.s.calendly || { url: '', tipos: [] }; UI.draft.s.calendly.tipos = arr(UI.draft.s.calendly.tipos); UI.draft.s.calendly.tipos.push({ nome: '', duracao: 30, url: '', desc: '' }); markDirty(); renderView(); };
  ACT['cal-del'] = function (el) { UI.draft.s.calendly.tipos.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };
  ACT['cal-token'] = function () {
    var t = (($('#cal-token') || {}).value || '').trim();
    if (!t) { toast('Cole o token do Calendly.', true); return; }
    api('POST', 'calendly/token', { token: t }).then(function (r) { S.calendly = null; toast('Calendly conectado' + (r.nome ? ' (' + r.nome + ')' : '') + '!'); renderView(); }, fail);
  };
  ACT['cal-token-off'] = function () { api('POST', 'calendly/token', { token: '' }).then(function () { S.calendly = null; renderView(); }, fail); };

  /* ================================================================== */
  /* Datas estratégicas: uma página só, com "para que serve" em cada data */
  /* ================================================================== */
  function isFiscal(d) { return d.tipo === 'fiscal' || d.tipo === 'ambos'; }
  function isConteudo(d) { return d.tipo === 'conteudo' || d.tipo === 'ambos' || !d.tipo || !!String(d.ideia || '').trim(); }
  function dataTags(d) {
    return '<div class="chips data-tags">' + (isFiscal(d) ? '<span class="chip c-red">Prazo fiscal</span>' : '') +
      (isConteudo(d) ? '<span class="chip c-yellow">Bom pra criar conteúdo</span>' : '') + '</div>';
  }

  ACT.df = function (el) { UI.df = el.getAttribute('data-f'); renderView(); };
