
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
      selPz.map(function (p) { return dataCard(p); }).join('') +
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
    api('POST', 'oficial').then(function (l) { S.oficial = arr(l); if (!busy()) renderView(); }, function () { /* os avisos guardados continuam */ });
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
    var linkCard = '<section class="card"><div class="card-head"><h2>Seu link de agendamento</h2></div>' +
      (cal.url ? '<p style="word-break:break-all"><a href="' + esc(cal.url) + '" target="_blank" rel="noopener">' + esc(cal.url) + '</a></p>' +
        '<div class="btn-row"><button class="btn btn-primary btn-sm" data-act="copy" data-text="' + esc(cal.url) + '">' + icon('copy') + 'Copiar link</button>' +
        '<a class="btn btn-sm" href="' + esc(waLink(cal.url)) + '" target="_blank" rel="noopener">Enviar no WhatsApp</a>' +
        '<a class="btn btn-sm" href="https://calendly.com/app/scheduled_events/user/me" target="_blank" rel="noopener">' + icon('ext') + 'Abrir Calendly</a></div>' :
        '<p class="muted">Cadastre o seu link do Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a>.</p>') + '</section>';
    var ev = S.calendly;
    var prox = '<section class="card"><div class="card-head"><h2>Próximas reuniões</h2>' + (ev && ev.token ? '<button class="btn btn-sm btn-ghost" data-act="cal-refresh">Atualizar</button>' : '') + '</div>' +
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
    return { title: 'Reuniões', body: '<div class="grid grid-2 reunioes" style="align-items:start">' + linkCard + prox + '</div>' };
  };
  // Comercial tem duas páginas: CRM (embutido) e Reuniões (Calendly). O endereço antigo leva para a certa.
  VIEWS.agendamentos = VIEWS.comercial;
  VIEWS.comercial = function (r) { location.replace(r.q.aba === 'agenda' ? '#/agendamentos' : '#/crm'); return { title: '' }; };
  // Script: item próprio no menu; as partes são desenhadas pelo módulo do CRM.
  var SCRIPT_IR = { ativa: 'ativa', modelos: 'modelos', objecoes: 'objecoes' };
  VIEWS.script = function () {
    if (!RCG.crm) return { title: 'Script', body: '<div class="empty card"><p>O Script não está disponível para o seu usuário.</p></div>' };
    return { title: 'Script', wide: true, crm: 'script', body: '' };
  };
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
      h.innerHTML = '<div id="rcrm-root" class="rcrm-app-page"></div><div id="crm-nb"></div>';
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
    if (!on) { scriptDesenha(); return; }
    // Base (abas do CRM) ou Administração (sem as abas): troca só quando muda.
    h.classList.toggle('crm-admin', on !== 'base');
    var parte = on === 'script' ? (SCRIPT_IR[UI.route.q.s] ? UI.route.q.s : 'modelos') : '';
    if (UI.crmModo === on && (!parte || parte === UI.scriptS)) { scriptDesenha(); return; }
    var ir = parte ? SCRIPT_IR[parte] : on === 'administracao' ? on : UI.crmModo ? 'relacionamento' : '', vez = UI.crmIndo = (UI.crmVez = (UI.crmVez || 0) + 1);
    UI.crmModo = on; if (parte) UI.scriptS = parte;
    if (!ir) { UI.crmIndo = 0; return; }
    UI.crmPronto.then(function () { if (UI.crmIndo !== vez) return; UI.crmIndo = 0; if (window.RCRMNavigateTo) window.RCRMNavigateTo(ir); });
  }
  ACT['cal-refresh'] = function () { api('GET', 'calendly?refresh=1').then(function (r) { S.calendly = r; renderView(); }, fail); };

  /* ================================================================== */
  /* Biblioteca: Referências | abas da equipe | Ganchos | CTAs             */
  /* ================================================================== */
  var GOSTEI = ['Edição', 'Conteúdo', 'Gancho', 'Roteiro', 'Só a legislação', 'Conteúdo legal — adaptar', 'Formato', 'Legenda', 'Áudio / música', 'Capa'];
  function gosteiList() { return arr(S.settings.listas && S.settings.listas.gostei).length ? S.settings.listas.gostei : GOSTEI; }
  function hostOf(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0]; }

  /** Abas da Biblioteca: Referências e as que a equipe criar são quadros de notas; Ganchos e CTAs são bancos de textos. */
  function bibBarra(ativa) {
    var abas = [['referencias', 'Referências']].concat(pgFilhas('biblioteca').map(function (p) { return [p.chave, p.titulo]; }), [['ganchos', 'Ganchos'], ['ctas', 'CTAs']]);
    return '<div class="chips setor-abas">' + abas.map(function (t) { return '<a class="toggle" href="#/biblioteca?f=' + esc(t[0]) + '" aria-pressed="' + (ativa === t[0]) + '">' + esc(t[1]) + '</a>'; }).join('') +
      '<button class="toggle" data-act="pg-pasta" data-pai="biblioteca" aria-label="Nova aba" title="Nova aba">' + icon('plus') + '</button></div>';
  }
  VIEWS.biblioteca = function (r) {
    var f = r.q.f || 'referencias', pg = pgByChave(r.q.c || f), out;
    if (['referencias', 'ganchos', 'ctas'].indexOf(f) < 0 && !(pg && pgRaiz(pg).chave === 'biblioteca')) f = 'referencias';
    if (f === 'ganchos') out = V_GANCHOS(r);
    else if (f === 'ctas') out = bnTela('ctas');
    else out = f === 'referencias' ? viewRefs(r) : pgCaderno(pg, r.q.eu);
    return { title: 'Biblioteca', wide: f === 'referencias' || !!out.mount, actions: out.actions, back: out.back, mount: out.mount, body: bibBarra(f) + out.body };
  };

  /* Referências: pastas, notas (com o link do vídeo) e arquivos. */
  function refHref(pasta, id) { return '#/biblioteca?f=referencias' + (pasta ? '&p=' + pasta : '') + (id ? '&n=' + id : ''); }
  function refNotas(pasta, fundo) {
    var out = refsNa(pasta).map(function (x) { return { ent: 'referencias', it: x, href: refHref(+x.pasta, x.id) }; });
    if (fundo) arqFilhos(pasta).forEach(function (a) { if (a.tipo === 'pasta') out = out.concat(refNotas(a.id, true)); });
    return out;
  }
  function refArquivos(pasta) { return arqFilhos(pasta).reduce(function (n, a) { return n + (a.tipo === 'pasta' ? refArquivos(a.id) : 1); }, 0); }
  function refAberta(x) {
    return { ent: 'referencias', it: x, menu: 'data-act="ref-del" data-id="' + x.id + '"', icone: 'trash',
      props: camposTela('referencias.nota', CP_NOTA, x, function (k) { return 'data-ent="referencias" data-id="' + x.id + '" data-k="' + k + '"'; }) };
  }
  function refPastas(id) { return arqFilhos(id).filter(function (a) { return a.tipo === 'pasta'; }).sort(function (a, b) { return String(a.titulo).localeCompare(String(b.titulo), 'pt-BR'); }); }
  function refCor(a) { return nbCorDe(a, refPastas(a.pasta).indexOf(a)); }
  function viewRefs(r) {
    var x = r.q.n ? byId(S.referencias, r.q.n) : null, cur = +r.q.p || 0, dono = x ? +x.pasta || 0 : 0, ab = null;
    if (x) {
      cur = +nbQuadro(arqCaminho(dono).map(function (p) { return 'r' + p.id; }).reverse().concat('r0')).slice(1); ab = refAberta(x);
      if (dono !== cur && arqPasta(dono)) ab.dentro = { t: arqPasta(dono).titulo, cor: refCor(arqPasta(dono)) };
    }
    var P = arqPasta(cur); if (!P) cur = 0;
    UI.arq.pasta = cur; UI.nb.em = 'r' + cur;
    var pai = P && +P.pasta ? arqPasta(P.pasta) : null, nova = function (id) { return 'data-act="ref-nova" data-em="' + id + '"'; }, menu = function (id) { return 'data-act="arq-menu" data-id="' + id + '"'; };
    var subs = function (id) { return refPastas(id).map(function (a) { return { t: a.titulo, n: refNotas(a.id, true).length + refArquivos(a.id), href: refHref(a.id), v: a.id, f: a }; }); };
    return { actions: '', mount: nbMount, back: x ? refHref(cur) : P ? refHref(pai ? pai.id : 0) : null, body: nbTela({
      id: 'r' + cur, titulo: P ? P.titulo : '', voltar: P ? { t: pai ? pai.titulo : 'Referências', href: refHref(pai ? pai.id : 0), v: pai ? pai.id : 0 } : null, fechar: refHref(cur),
      menu: P ? menu(P.id) : '', aberta: ab,
      colunas: subs(cur).map(function (c) { return Object.assign(c, { cor: refCor(c.f), menu: menu(c.v), notas: refNotas(c.v), subs: subs(c.v), extra: arqLista(c.v), nova: nova(c.v) }); }),
      soltas: { notas: refNotas(cur), v: cur, extra: arqLista(cur), nova: nova(cur) }, todas: refNotas(cur, true),
      tag: function (n) { var a = +n.it.pasta !== cur && arqPasta(n.it.pasta); return a ? { t: a.titulo, cor: refCor(a) } : null; },
      novaPasta: 'data-act="arq-pasta"'
    }) };
  }
  ACT['ref-nova'] = function (el) {
    el.disabled = true; nbGuarda();
    saveItem('referencias', { titulo: '', criador: '', link: '', tags: [], por_que: '', ideia_adaptada: '', status: 'Analisado', plataformas: [], metricas: {}, data_analise: todayISO(), pasta: el.hasAttribute('data-em') ? +el.getAttribute('data-em') : UI.arq.pasta }).then(function (s) {
      UI.nb.busca = ''; NB.foco = true; go(refHref(+s.pasta, s.id)); setTimeout(function () { NB.nova = { ent: 'referencias', id: s.id }; }, 0);
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ref-del'] = function (el) {
    var x = byId(S.referencias, el.getAttribute('data-id')); if (!x || !confirm('Excluir "' + nbNome('referencias', x) + '"?')) return;
    deleteItem('referencias', x.id).then(function () { closeSheet(); toast('Excluído.'); nbSai(refHref(UI.arq.pasta)); }, fail);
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
      '<li>Toque em <b>Copiar código</b> abaixo. Depois entre em <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener"><b>script.google.com</b></a> logada na conta Google da sua agenda (abre um projeto novo).</li>' +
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

  /* Avisos dos sites oficiais (o site consulta sozinho, duas vezes por dia) junto da data que eles podem mudar. */
  var OFI_MUDA = /adia|prorrog|poste?rga|ficam? para|efeitos da decis|antecipa|nov[oa]s? (prazo|data)|prazos? (para|de|da|do)|altera/i;
  var OFI_TEMA = [
    [/reforma|cnpj t|\bcbs\b/i, /cnpj|inconstitucionalidade|reforma tribut/i],
    [/\bmei\b|simei/i, /\bmei\b|simei|microempreendedor/i],
    [/defis|simples/i, /simples nacional|defis/i],
    [/fgts|inss/i, /fgts|dctfweb|esocial/i],
    [/irpf|carn[êe]/i, /irpf|imposto de renda|carn[êe]/i],
    [/13º/i, /13º|d[ée]cimo terceiro/i]
  ];
  function ofiDa(d) {
    if (!isFiscal(d)) return [];
    var temas = OFI_TEMA.filter(function (t) { return t[0].test(d.titulo); });
    return arr(S.oficial).filter(function (n) {
      return n.url !== d.fonte && OFI_MUDA.test(n.titulo) && temas.some(function (t) { return t[1].test(n.titulo); });
    }).slice(0, 2);
  }
  function fonteNome(u) {
    return /cgibs/.test(u) ? 'Comitê Gestor do IBS' : /receita/.test(u) ? 'Receita Federal' : /fazenda/.test(u) ? 'Ministério da Fazenda' : /senado/.test(u) ? 'Senado' : /planalto/.test(u) ? 'Planalto' : String(u).replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  }
  function dataCard(d, post) {
    var ofi = ofiDa(d), ed = CFG.gerente;
    return '<div class="alert warn data-card"' + (ed ? ' data-act="data-ed" data-id="' + d.id + '" role="button" tabindex="0"' : '') + '><div class="grow"><b>' + esc(d.titulo) + '</b>' + dataTags(d) +
      '<div class="small">' + esc(d.descricao) + (post && d.ideia ? '<br>' + esc(d.ideia) : '') + '</div>' +
      (d.fonte || ofi.length ? '<div class="data-ofi">' + (d.fonte ? '<a href="' + esc(d.fonte) + '" data-act="abre-fora">' + icon('link') + '<span>' + esc(fonteNome(d.fonte)) + '</span></a>' : '') +
        ofi.map(function (n) { return '<a href="' + esc(n.url) + '" data-act="abre-fora" title="' + esc(n.titulo) + '">' + icon('link') + '<span><b>' + esc(n.fonte) + ', ' + fmtDate(n.data) + '</b> ' + esc(n.titulo) + '</span></a>'; }).join('') + '</div>' : '') +
      '</div>' + (post ? '<button class="btn btn-sm" data-act="from-data" data-id="' + d.id + '">Criar post</button>' : '') + '</div>';
  }
  ACT['abre-fora'] = function (el) { var u = el.getAttribute('href') || ''; if (/^https?:/.test(u)) window.open(u, '_blank', 'noopener'); };
  ACT['data-ed'] = function (el) {
    var d = byId(S.datas, el.getAttribute('data-id'));
    if (!d) return;
    var prev = UI.draft, prevKey = UI.draftKey, w = nextOccurrence(d, new Date(new Date().toDateString())) || new Date(+d.ano || new Date().getFullYear(), Math.max(0, +d.mes - 1), +d.dia);
    UI.draft = Object.assign(clone(d), { _data: iso(w), _rep: +d.ano ? 'uma' : (+d.mes ? 'ano' : 'mes') }); UI.draftKey = '~data';
    openSheet('Data', '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true }) +
      '<div class="field"><label for="dt-d">Dia</label><input id="dt-d" type="date" data-bind="_data" value="' + esc(UI.draft._data) + '"></div>' +
      '<div class="field"><label for="dt-r">Repete</label><select id="dt-r" data-bind="_rep">' + [['uma', 'Não repete'], ['mes', 'Todo mês'], ['ano', 'Todo ano']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === UI.draft._rep ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field full"><label for="dt-t">Descrição</label><textarea id="dt-t" rows="4" data-bind="descricao">' + esc(d.descricao) + '</textarea></div>' +
      inputField('Fonte oficial', 'fonte', 'url', { full: true, placeholder: 'https://' }) + '</div>',
      '<button class="btn btn-danger" data-act="data-del" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="data-save">Salvar</button>',
      function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  ACT['data-save'] = function (el) {
    var d = UI.draft, p = String(d._data || '').split('-');
    if (!String(d.titulo || '').trim() || p.length !== 3) { toast('Preencha o título e o dia.', true); return; }
    el.disabled = true;
    var dia = d._data, x = Object.assign({}, d, { dia: +p[2], mes: d._rep === 'mes' ? 0 : +p[1], ano: d._rep === 'uma' ? +p[0] : null });
    saveItem('datas', x).then(function () {
      closeSheet(); UI.agSel = UI.calSel = dia; var m = parseISO(dia); UI.agMonth = UI.calMonth = new Date(m.getFullYear(), m.getMonth(), 1);
      toast('Data salva.'); renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['data-del'] = function () {
    var d = UI.draft;
    if (!confirm('Excluir “' + d.titulo + '”?')) return;
    deleteItem('datas', d.id).then(function () { closeSheet(); toast('Data excluída.'); renderView(); }, fail);
  };

  ACT.df = function (el) { UI.df = el.getAttribute('data-f'); renderView(); };
