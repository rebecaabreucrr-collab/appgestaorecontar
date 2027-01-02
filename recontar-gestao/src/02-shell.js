
  /* ================================================================== */
  /* Regras de negócio                                                   */
  /* ================================================================== */
  function hasMetrics(c) {
    var m = c.metricas || {};
    return Object.keys(m).some(function (p) {
      var o = m[p] || {};
      return Object.keys(o).some(function (k) { return num(o[k]) > 0; });
    });
  }
  function metricTotals(c, plat) {
    var m = c.metricas || {};
    var t = {};
    METRICAS.forEach(function (k) { t[k[0]] = 0; });
    Object.keys(m).forEach(function (p) {
      if (plat && p !== plat) return;
      var o = m[p] || {};
      METRICAS.forEach(function (k) { t[k[0]] += num(o[k[0]]); });
    });
    t.interacoes = t.curtidas + t.comentarios + t.compartilhamentos + t.salvamentos;
    t.engajamento = t.visualizacoes ? 100 * t.interacoes / t.visualizacoes : 0;
    return t;
  }

  /** Próxima ocorrência de uma data de oportunidade (mes 0 = todo mês). */
  function nextOccurrence(d, from) {
    from = from || new Date(new Date().toDateString());
    var dia = +d.dia || 1, mes = +d.mes || 0, ano = +d.ano || 0;
    var cand;
    if (ano) {
      cand = new Date(ano, Math.max(0, mes - 1), dia);
      return cand >= from ? cand : null;
    }
    if (!mes) {
      cand = new Date(from.getFullYear(), from.getMonth(), dia);
      if (cand < from) cand = new Date(from.getFullYear(), from.getMonth() + 1, dia);
      return cand;
    }
    cand = new Date(from.getFullYear(), mes - 1, dia);
    if (cand < from) cand = new Date(from.getFullYear() + 1, mes - 1, dia);
    return cand;
  }
  function datasNoMes(year, month) {
    var out = [];
    S.datas.forEach(function (d) {
      var dia = +d.dia, mes = +d.mes, ano = +d.ano;
      if (ano && ano !== year) return;
      if (mes && mes - 1 !== month) return;
      var last = new Date(year, month + 1, 0).getDate();
      out.push({ data: iso(new Date(year, month, Math.min(dia, last))), item: d });
    });
    return out;
  }

  function sortByDate(list, dir) {
    return list.slice().sort(function (a, b) {
      var da = a.data_planejada || '', db = b.data_planejada || '';
      if (da === db) return (b.id - a.id);
      if (!da) return 1;
      if (!db) return -1;
      return dir === 'asc' ? (da < db ? -1 : 1) : (da < db ? 1 : -1);
    });
  }

  function newConteudo(over) {
    return Object.assign({
      id: 0, titulo: '', etapa: 'Ideia', data_planejada: '', horario: '', plataformas: [], formatos: [],
      linha_editorial: '', objetivos: [], referencia_url: '', gancho: '', roteiro: '', cta: '', legenda: '', hashtags: '',
      observacoes: '', link_publicado: '', metricas: {}, checklist: {}, ordem: 0
    }, over || {});
  }

  /* ================================================================== */
  /* Formulários (ligação de campos ao rascunho)                         */
  /* ================================================================== */
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var keys = path.split('.');
    var o = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      var cur = o[keys[i]], nextNum = /^\d+$/.test(keys[i + 1]);
      if (cur == null || typeof cur !== 'object' || (Array.isArray(cur) && !nextNum)) o[keys[i]] = Array.isArray(cur) && !nextNum ? Object.assign({}, cur) : (cur && typeof cur === 'object' ? cur : {});
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = val;
  }
  function inputField(label, path, type, opts) {
    opts = opts || {};
    var v = getPath(UI.draft, path);
    v = v == null ? '' : v;
    var id = 'f-' + path.replace(/\W/g, '-');
    var attrs = 'id="' + id + '" data-bind="' + esc(path) + '"' + (type === 'number' ? ' data-type="number" inputmode="numeric" min="0"' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + (opts.max ? ' data-max="' + opts.max + '"' : '');
    var control;
    if (type === 'textarea') {
      control = '<textarea ' + attrs + (opts.tall ? ' class="tall"' : '') + (opts.rows ? ' rows="' + opts.rows + '"' : '') + '>' + esc(v) + '</textarea>';
    } else if (type === 'select') {
      control = '<select ' + attrs + '>' + (opts.empty !== false ? '<option value="">' + esc(opts.empty || '—') + '</option>' : '') +
        opts.options.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    } else {
      control = '<input type="' + type + '" ' + attrs + ' value="' + esc(v) + '">';
    }
    var counter = opts.max ? '<div class="counter" data-counter="' + esc(path) + '">' + String(v).length + ' / ' + opts.max + '</div>' : '';
    counter += fieldLinks(type, v);
    return '<div class="field' + (opts.full ? ' full' : '') + '">' + (label ? '<label for="' + id + '">' + esc(label) + '</label>' : '') + control + counter +
      (opts.help ? '<div class="help">' + opts.help + '</div>' : '') + '</div>';
  }
  function toggles(label, path, options, single, colorMap, labelMap) {
    var cur = getPath(UI.draft, path);
    var html = options.map(function (o) {
      var on = single ? cur === o : arr(cur).indexOf(o) >= 0;
      return '<button type="button" class="toggle" aria-pressed="' + on + '" data-act="toggle" data-bind="' + esc(path) + '" data-val="' + esc(o) + '"' + (single ? ' data-single="1"' : '') + '>' + esc(labelMap && labelMap[o] ? labelMap[o] : o) + '</button>';
    }).join('');
    return '<div class="field full"><span class="field-label">' + esc(label) + '</span><div class="chips">' + html + '</div></div>';
  }

  function markDirty() {
    if (UI.draftKey && UI.draftKey.charAt(0) === '~') return;
    UI.dirty = true;
    if (UI.draftKey && UI.draftKey.indexOf('c:') === 0) { scheduleAutosave(); return; }
    var st = $('.savebar .status');
    if (st) st.textContent = 'Alterações não salvas';
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    var path = el.getAttribute && el.getAttribute('data-bind');
    if (!path || !UI.draft) return;
    var v = el.value;
    if (el.getAttribute('data-type') === 'number') v = v === '' ? '' : num(v);
    setPath(UI.draft, path, v);
    markDirty();
    var c = $('[data-counter="' + path + '"]');
    if (c) {
      var max = +el.getAttribute('data-max');
      c.textContent = String(el.value).length + ' / ' + max;
      c.classList.toggle('over', String(el.value).length > max);
    }
    if (el.classList.contains('title-input')) autoGrow(el);
    if (el.hasAttribute('data-live')) liveUpdate(el.getAttribute('data-live'));
  });
  /* Filtros: data-filter="grupo.chave" guarda em UI[grupo][chave] e redesenha mantendo o foco. */
  var filterTimer = null;
  function onFilter(el) {
    var p = el.getAttribute('data-filter').split('.');
    UI[p[0]][p[1]] = el.type === 'checkbox' ? el.checked : el.value;
    var sel = '[data-filter="' + el.getAttribute('data-filter') + '"]';
    var start = el.selectionStart, end = el.selectionEnd, focused = document.activeElement === el;
    renderView();
    var again = $(sel);
    if (again && focused) {
      again.focus();
      try { again.setSelectionRange(start, end); } catch (err) { /* select */ }
    }
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-filter')) return;
    clearTimeout(filterTimer);
    if (el.tagName === 'SELECT' || el.type === 'checkbox') { onFilter(el); return; }
    filterTimer = setTimeout(function () { onFilter(el); }, 180);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-bind') && el.hasAttribute('data-rerender')) renderView();
  });

  function autoGrow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }

  /* ================================================================== */
  /* Navegação                                                           */
  /* ================================================================== */
  // Início = menu principal de todos os módulos. Cada módulo tem poucas páginas.
  var MODULOS = [
    { k: 'marketing', t: 'Marketing', i: 'zap', pages: [
      { k: 'marketing', t: 'Visão geral', i: 'chart' },
      { k: 'conteudos', t: 'Conteúdos', i: 'kanban' },
      { k: 'biblioteca', t: 'Biblioteca', i: 'bookmark' }
    ] },
    { k: 'financeiro', t: 'Financeiro', i: 'money', pages: [
      { k: 'financeiro', t: 'Painel financeiro', i: 'chart' },
      { k: 'lancamentos', t: 'Lançamentos', i: 'list' },
      { k: 'aportes', t: 'Aportes e retiradas', i: 'users' },
      { k: 'investimentos', t: 'Investimentos', i: 'brief' }
    ] },
    { k: 'comercial', t: 'Comercial', i: 'brief', pages: [
      { k: 'crm', t: 'CRM', i: 'users' },
      { k: 'agendamentos', t: 'Reuniões', i: 'calendar' },
      { k: 'script', t: 'Script', i: 'file' }
    ] },
    { k: 'escritorio', t: 'Setores', i: 'folder', pages: [
      { k: 'tarefas', t: 'Central de tarefas', i: 'check' },
      { k: 'processos/fiscal', t: 'Fiscal e Tributário', i: 'folder' },
      { k: 'processos/dp', t: 'Departamento Pessoal', i: 'folder' },
      { k: 'processos/contabil', t: 'Contábil', i: 'folder' },
      { k: 'processos/societario', t: 'Societário', i: 'folder' },
      { k: 'processos/escritorio', t: 'Escritório', i: 'folder' }
    ] }
  ];
  // No alto do menu, sem título de grupo.
  var MENU_TOPO = CLI ? [] : [['inicio', 'home'], ['agenda', 'calendar'], ['clientes', 'brief'], ['equipe', 'users']];
  function topoNome(k) { return NOMES[k] || PAGES[k][0]; }
  // Área do cliente: só Financeiro e Documentos.
  if (CLI) MODULOS = [MODULOS[1], { k: 'documentos', t: 'Documentos', i: 'folder', pages: [{ k: 'documentos', t: 'Documentos', i: 'folder' }] }];
  var SOON = [];
  var ROUTE_PARENT = { extrato: 'lancamentos', conteudo: 'conteudos' };
  // Endereços antigos continuam funcionando.
  var ALIASES = {
    painel: '#/inicio', fluxo: '#/conteudos?v=quadro', calendario: '#/conteudos?v=calendario', roteiros: '#/conteudo/novo?roteiro=1',
    ganchos: '#/biblioteca?f=ganchos', referencias: '#/biblioteca?f=referencias', estudos: '#/biblioteca?f=referencias',
    metricas: '#/marketing', dna: '#/config?s=dna', compromissos: '#/processos/escritorio', datas: '#/agenda', precificacao: '#/financeiro', documento: '#/lancamentos', referencia: '#/biblioteca?f=referencias', estudo: '#/biblioteca?f=referencias'
  };
  if (CLI) ALIASES = { inicio: CLI.fin ? '#/financeiro' : '#/documentos', precificacao: '#/financeiro', documento: '#/lancamentos' };

  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var q = {};
    var qi = h.indexOf('?');
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
      });
      h = h.slice(0, qi);
    }
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'inicio', id: parts[1] || null, q: q, raw: location.hash };
  }
  function navAtivo(r) { var s = r.name === 'processos' && setorDaRota(r.id); return s ? 'processos/' + s : ROUTE_PARENT[r.name] || r.name; }
  function go(hash) { location.hash = hash; }

  window.addEventListener('hashchange', function () {
    if (UI.skipHash) { UI.skipHash = false; return; }
    if (UI.dirty && UI.draftKey && UI.draftKey.indexOf('c:') === 0) autoSave(); // conteúdo: salva sozinho, nunca perde o texto
    else if (UI.dirty && !confirm('Você tem alterações não salvas. Deseja sair sem salvar?')) {
      UI.skipHash = true;
      location.hash = UI.lastHash;
      return;
    }
    UI.dirty = false;
    UI.draftKey = null;
    UI.draft = null;
    closeSheet();
    render(true);
  });
  window.addEventListener('beforeunload', function (e) {
    if (UI.dirty && UI.draftKey && UI.draftKey.indexOf('c:') === 0) { autoSave(); return; } // cópia fica guardada no aparelho
    if (UI.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // O que cada pessoa da equipe pode ver (a gerente vê tudo).
  var PAGE_MOD = { agenda: 'agenda', marketing: 'marketing', conteudos: 'marketing', conteudo: 'marketing', biblioteca: 'marketing', referencia: 'marketing', estudo: 'marketing',
    financeiro: 'financeiro', lancamentos: 'financeiro', aportes: 'financeiro', investimentos: 'financeiro', extrato: 'financeiro', documento: 'financeiro', crm: 'crm', script: 'crm', agendamentos: 'agendamentos', comercial: 'crm', compromissos: 'compromissos',
    'processos/fiscal': 'setor:fiscal', 'processos/dp': 'setor:dp', 'processos/contabil': 'setor:contabil', 'processos/societario': 'setor:societario', 'processos/escritorio': 'compromissos' };
  function podeVer(k) {
    if (CLI) return k === 'documentos' ? CLI.docs : k === 'instalar' ? !LEITURA : !!CLI.fin && PAGE_MOD[k] === 'financeiro';
    if (k === 'documentos') return false;
    if (k === 'clientes') return !!CFG.gerente || arr(CFG.acesso).some(function (m) { return m.indexOf('cli:') === 0; });
    if (CFG.acesso === 'tudo' || k === 'inicio' || k === 'instalar') return true;
    if (k === 'config' || k === 'equipe' || k === 'crm-admin') return !!CFG.gerente;
    if (k === 'processos' || k === 'tarefas') return arr(CFG.acesso).some(function (m) { return m.indexOf('setor:') === 0 || m === 'compromissos'; });
    return arr(CFG.acesso).indexOf(PAGE_MOD[k] || k) >= 0;
  }
  function navItem(k, t, i, active, extra) {
    if (!podeVer(k)) return '';
    return '<a class="nav-item" href="#/' + k + '"' + (active === k ? ' aria-current="page"' : '') + '>' + icon(i) + '<span>' + esc(t) + '</span>' + (extra || '') + '</a>';
  }
  /** Documentos que o outro lado colocou e ninguém baixou ainda. */
  function navNovos(k) {
    var n = k === 'clientes' ? S.clientes.reduce(function (a, c) { return a + num(c.novos); }, 0) : k === 'documentos' ? S.documentos.filter(docNovo).length : 0;
    return n ? '<span class="count count-novo">' + n + '</span>' : '';
  }
  function sidebarHTML(active) {
    var html = '<button class="btn btn-ghost btn-icon menu-guardar" data-act="menu-lado" aria-label="Guardar menu" title="Guardar menu (página inteira)">' + icon('back') + '</button>' +
      '<div class="brand"><div class="brand-mark" role="img" aria-label="Logo"></div><div class="brand-name">' + esc(CFG.marca || 'Recontar') + '<small>' + esc(CLI ? CLI.nome : NOMES.subtitulo) + '</small></div></div>';
    MENU_TOPO.forEach(function (p) { html += navItem(p[0], topoNome(p[0]), p[1], active, navNovos(p[0])); });
    MODULOS.forEach(function (m) {
      var itens = m.pages.map(function (p) { return navItem(p.k, p.t, p.i, active, p.k === 'conteudos' ? '<span class="count">' + S.conteudos.length + '</span>' : navNovos(p.k)); }).join('');
      if (itens) html += '<div class="nav-label">' + esc(m.t) + '</div>' + itens;
    });
    if (SOON.length) html += '<div class="nav-label">Outros módulos</div>';
    SOON.forEach(function (n) { html += '<span class="nav-item nav-soon" title="Em breve">' + icon(n.i) + '<span>' + esc(n.t) + '</span><em>em breve</em></span>'; });
    html += '<div class="spacer"></div>';
    html += navItem('config', 'Configurações', 'gear', active);
    if (CLI && !LEITURA) html += navItem('instalar', 'Instalar no celular', 'phone', active);
    html += '<a class="nav-item" href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + '<span>Sair</span></a>';
    return html;
  }
  function tabbarHTML(active) {
    var u = uiCfg();
    var pg = function (k) { return [k, PAGES[k][0], PAGES[k][1]]; };
    var tabs = u.plus === 'nenhum' ? [pg(u.tabs[0]), pg(u.tabs[1]), pg(u.tabs[2]), pg(u.tabs[3]), ['__more']] : [pg(u.tabs[0]), pg(u.tabs[1]), ['__new'], pg(u.tabs[2]), ['__more']];
    tabs = tabs.filter(function (t) { return t[0].indexOf('__') === 0 || podeVer(t[0]); });
    var main = tabs.map(function (t) { return t[0]; });
    return tabs.map(function (t) {
      if (t[0] === '__new') return plusTab();
      if (t[0] === '__more') return '<button class="tab" data-act="more"' + (main.indexOf(active) < 0 ? ' aria-current="page"' : '') + '>' + icon('more') + '<span>Menu</span></button>';
      return '<a class="tab" href="#/' + t[0] + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + '<span>' + t[1] + '</span>' + navNovos(t[0]) + '</a>';
    }).join('');
  }
  function openMore() {
    var tile = function (k, t, i) { return podeVer(k) ? '<a href="#/' + k + '" data-act="close-sheet-nav">' + icon(i) + '<span>' + esc(t) + '</span></a>' : ''; };
    var html = (CLI ? '' : '<div class="menu-grid" style="margin-bottom:18px">' + MENU_TOPO.map(function (p) { return tile(p[0], topoNome(p[0]), p[1]); }).join('') + '</div>') + MODULOS.map(function (m) {
      var t = m.pages.map(function (p) { return tile(p.k, p.t, p.i); }).join('');
      return t ? '<h3 style="margin:20px 0 10px">' + esc(m.t) + '</h3><div class="menu-grid">' + t + '</div>' : '';
    }).join('') +
      (!SOON.length ? '' : '<h3 style="margin:20px 0 10px">Outros módulos</h3><div class="menu-grid">' + SOON.map(function (n) {
        return '<span class="soon-tile" aria-disabled="true">' + icon(n.i) + '<span>' + esc(n.t) + '</span><em>em breve</em></span>';
      }).join('') + '</div>') +
      '<h3 style="margin:20px 0 10px">App</h3><div class="menu-grid">' + tile('config', 'Configurações', 'gear') + tile('instalar', 'Instalar', 'phone') +
      '<a href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + '<span>Sair</span></a></div>';
    openSheet('Menu', html);
  }

  var VIEWS = {};
  var currentView = null;

  function render(navigated) {
    if (!S.loaded) return;
    var r = parseHash();
    UI.route = r;
    if (ALIASES[r.name]) {
      var target = ALIASES[r.name];
      if (r.name === 'documento') UI.docAbrir = true; // o documento abre por cima dos lançamentos
      if (r.name === 'referencia' && +r.id) target += '&n=' + r.id;
      UI.skipHash = true;
      location.replace(target + (r.q.tema ? '&titulo=' + encodeURIComponent(r.q.tema) : ''));
      r = parseHash();
      UI.route = r;
    }
    UI.lastHash = location.hash || '#/inicio';
    var view = VIEWS[r.name] || VIEWS.inicio;
    var chave = r.name === 'processos' && r.id ? 'processos/' + setorDaRota(r.id) : r.name;
    if (!podeVer(chave)) view = function () { return { title: 'Sem acesso', body: '<div class="empty card"><p>Esta parte não foi liberada para você. Fale com a gerente.</p></div>' }; };
    var active = navAtivo(r);
    if (!VIEWS[r.name]) active = 'inicio';
    var app = $('#app');
    if (!$('.shell', app)) {
      app.innerHTML = '<div class="shell"><nav class="sidebar" aria-label="Menu principal"></nav><div class="main">' +
        '<header class="topbar"><button class="btn btn-ghost btn-icon menu-abrir" data-act="menu-lado" aria-label="Mostrar menu" title="Mostrar menu">' + icon('menu') + '</button><a class="btn btn-ghost btn-icon back" href="#/inicio" aria-label="Voltar">' + icon('back') + '</a><h1></h1><div class="btn-row actions"></div></header>' +
        '<main class="content" id="content"></main></div><nav class="tabbar" aria-label="Navegação"></nav></div>';
    }
    $('.sidebar').innerHTML = sidebarHTML(active);
    $('.tabbar').innerHTML = tabbarHTML(active);
    currentView = view;
    renderView(navigated);
  }

  function renderView(navigated) {
    var r = UI.route;
    var y = window.scrollY;
    var nbA = nbOnde(), out = currentView(r) || {};
    var ttl = (NOMES_CUSTOM[r.name] && !r.id) ? NOMES_CUSTOM[r.name] : out.title;
    $('.topbar h1').textContent = ttl || '';
    document.title = (ttl ? ttl + ' · ' : '') + (CFG.marca || 'Recontar');
    $('.topbar .actions').innerHTML = out.actions || '';
    var back = $('.topbar .back');
    back.setAttribute('href', out.back || '#/inicio');
    back.hidden = !out.back;
    var c = $('#content');
    c.className = 'content' + (out.wide ? ' wide' : '');
    c.innerHTML = faixaCliente() + (out.body || '');
    soLeitura($('.topbar .actions')); soLeitura(c); cartoes(c);
    if (out.mount) out.mount(c);
    crmHost(out.crm || false);
    $all('.title-input', c).forEach(autoGrow);
    $all('.setor-abas [aria-pressed=true]', c).forEach(function (b) { var n = b.closest('.setor-abas'), x = b.getBoundingClientRect(), y = n.getBoundingClientRect(); n.scrollLeft += x.left - y.left - (y.width - x.width) / 2; });
    window.scrollTo(0, nbVolta(nbA) || !navigated ? y : 0);
    if (UI.docAbrir) { UI.docAbrir = false; docJanela(); } else docPinta();
  }

  window.addEventListener('scroll', function () {
    var tb = $('.topbar');
    if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
  }, { passive: true });

  /* ================================================================== */
  /* Ações (delegação de cliques)                                         */
  /* ================================================================== */
  var ACT = {};
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  ACT['close-sheet'] = function () { closeSheet(); };
  /** Guardar / mostrar o menu lateral (computador). Fica lembrado neste aparelho. */
  function menuLado(fechado) { document.documentElement.classList.toggle('menu-guardado', fechado); try { localStorage.setItem('rcg-menu', fechado ? '0' : '1'); } catch (e) { /* modo privado */ } }
  try { if (localStorage.getItem('rcg-menu') === '0') document.documentElement.classList.add('menu-guardado'); } catch (e) { /* ok */ }
  ACT['menu-lado'] = function () { menuLado(!document.documentElement.classList.contains('menu-guardado')); };
  ACT['close-sheet-nav'] = function (el) { var h = el.getAttribute('href'); closeSheet(); go(h); };
  ACT.more = function () { openMore(); };
  ACT.go = function (el) { go(el.getAttribute('data-href')); };
  ACT.toggle = function (el) {
    if (!UI.draft) return;
    var path = el.getAttribute('data-bind');
    var val = el.getAttribute('data-val');
    if (el.hasAttribute('data-single')) {
      setPath(UI.draft, path, getPath(UI.draft, path) === val ? '' : val);
    } else {
      var a = arr(getPath(UI.draft, path)).slice();
      var i = a.indexOf(val);
      if (i >= 0) a.splice(i, 1); else a.push(val);
      setPath(UI.draft, path, a);
    }
    markDirty();
    renderView();
  };
  ACT.copy = function (el) { copyText(el.getAttribute('data-text') || ''); };
