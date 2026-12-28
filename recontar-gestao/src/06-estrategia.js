
  /* ================================================================== */
  /* Métricas                                                            */
  /* ================================================================== */
  VIEWS.metricas = function () {
    var f = UI.mf;
    var hoje = new Date(new Date().toDateString());
    var desde = f.periodo === 'todos' ? '' : iso(addDays(hoje, -(+f.periodo)));
    var postados = S.conteudos.filter(function (c) { return (c.etapa === 'Postado' || hasMetrics(c)) && (!desde || (c.data_planejada && c.data_planejada >= desde)); });
    var comM = postados.filter(function (c) { return hasMetrics(c) && (!f.plataforma || (c.metricas && c.metricas[f.plataforma])); });
    var rows = comM.map(function (c) { return { c: c, t: metricTotals(c, f.plataforma) }; });
    var tot = { visualizacoes: 0, salvamentos: 0, compartilhamentos: 0, leads: 0, seguidores: 0, interacoes: 0 };
    rows.forEach(function (r) { Object.keys(tot).forEach(function (k) { tot[k] += r.t[k]; }); });
    var n = rows.length;

    function groupTable(title, keyFn, keys, colors) {
      var g = {};
      rows.forEach(function (r) {
        arr(keyFn(r.c)).forEach(function (k) {
          var x = g[k] = g[k] || { n: 0, v: 0, s: 0, sh: 0, i: 0 };
          x.n++; x.v += r.t.visualizacoes; x.s += r.t.salvamentos; x.sh += r.t.compartilhamentos; x.i += r.t.interacoes;
        });
      });
      var ks = Object.keys(g).sort(function (a, b) { return (g[b].v / g[b].n) - (g[a].v / g[a].n); });
      if (!ks.length) return '';
      return '<section class="card"><h2 style="margin-bottom:10px">' + esc(title) + '</h2><div class="table-wrap" style="box-shadow:none"><table><thead><tr><th></th><th class="num">Posts</th><th class="num">Média views</th><th class="num">Média salv.</th><th class="num">Engaj.</th></tr></thead><tbody>' +
        ks.map(function (k) { var x = g[k]; return '<tr style="cursor:default"><td>' + chip(keys && keys[k] ? keys[k] : k, colors ? colors[k] : 'gray') + '</td><td class="num">' + x.n + '</td><td class="num">' + fmtNum(x.v / x.n) + '</td><td class="num">' + fmtNum(x.s / x.n) + '</td><td class="num">' + fmtPct(pct(x.i, x.v)) + '</td></tr>'; }).join('') +
        '</tbody></table></div></section>';
    }
    function top(title, key) {
      var t = rows.slice().sort(function (a, b) { return b.t[key] - a.t[key]; }).slice(0, 5).filter(function (r) { return r.t[key] > 0; });
      return '<section class="card"><h2 style="margin-bottom:8px">' + esc(title) + '</h2>' + (t.length ? '<div class="list">' + t.map(function (r, i) {
        return '<a class="row" href="#/conteudo/' + r.c.id + '?tab=result"><b style="width:22px;color:var(--brand)">' + (i + 1) + '</b><div class="grow"><div class="title">' + esc(r.c.titulo) + '</div><div class="meta">' + arr(r.c.formatos).map(function (x) { return chip(x, FORMATO_COR[x]); }).join('') + '</div></div><b>' + fmtNum(r.t[key]) + '</b></a>';
      }).join('') + '</div>' : '<p class="muted small">Sem dados.</p>') + '</section>';
    }

    var toolbar = '<div class="toolbar"><select data-filter="mf.periodo">' + [['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias'], ['365', 'Últimos 12 meses'], ['todos', 'Todo o período']].map(function (o) { return '<option value="' + o[0] + '"' + (f.periodo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      sel('mf.plataforma', PLATAFORMAS, f.plataforma, 'Todas as plataformas', PLAT_NOME) + '</div>';

    var pend = sortByDate(postados.filter(function (c) { return !hasMetrics(c); }), 'desc');
    var pendCard = '<section class="card section"><div class="card-head"><h2>Registrar métricas</h2><span class="tiny muted">' + pend.length + ' posts sem números</span></div>' +
      (pend.length ? '<div class="list">' + pend.slice(0, 8).map(function (c) {
        return '<a class="row" href="#/conteudo/' + c.id + '?tab=result"><div class="grow"><div class="title">' + esc(c.titulo) + '</div><div class="meta">' + platChips(c.plataformas) + '<span class="tiny muted">' + (c.data_planejada ? fmtDate(c.data_planejada) : 'sem data') + '</span></div></div><span class="btn btn-sm">Registrar</span></a>';
      }).join('') + '</div>' : '<p class="muted small">Tudo registrado </p>') + '</section>';

    if (!n) {
      return { title: 'Métricas', body: toolbar + '<div class="empty card"><div class="big"></div><h2>Ainda não há métricas registradas</h2><p style="max-width:520px;margin:8px auto 0">Abra um conteúdo postado → seção <b>Resultados</b> e anote visualizações, curtidas, comentários, compartilhamentos e salvamentos (7 dias depois de postar). Com 8 a 10 posts registrados você já enxerga quais formatos e temas vencem.</p></div>' + pendCard };
    }
    var body = toolbar + '<div class="grid grid-4">' +
      statCard('Posts com métricas', n, 'de ' + postados.length + ' postados no período') +
      statCard('Média de visualizações', fmtNum(tot.visualizacoes / n), 'por post') +
      statCard('Engajamento médio', fmtPct(pct(tot.interacoes, tot.visualizacoes)), 'interações ÷ visualizações') +
      statCard('Leads gerados', fmtNum(tot.leads), fmtNum(tot.seguidores) + ' novos seguidores') + '</div>' +
      '<div class="grid grid-2 section">' + top('Mais salvos', 'salvamentos') + top('Mais compartilhados', 'compartilhamentos') + '</div>' +
      '<div class="grid grid-3 section">' + groupTable('Por formato', function (c) { return c.formatos; }, null, FORMATO_COR) +
      groupTable('Por linha editorial', function (c) { return c.linha_editorial ? [c.linha_editorial] : []; }, null, LINHA_COR) +
      groupTable('Por objetivo', function (c) { return c.objetivos; }, null, OBJ_COR) + '</div>' + pendCard;
    return { title: 'Métricas', body: body };
  };

  /* ================================================================== */
  /* DNA de marca                                                        */
  /* ================================================================== */
  VIEWS.dna = function () {
    if (UI.dnaEdit) {
      if (UI.draftKey !== 'dna') { UI.draftKey = 'dna'; UI.draft = { sections: clone(S.dna) }; UI.dirty = false; }
      var secs = UI.draft.sections;
      var body = '<p class="small muted">Uma informação por linha. Essas informações alimentam o gerador de roteiros (serviços, público e tom de voz).</p><div class="grid grid-2">' +
        secs.map(function (s, i) {
          return '<section class="card"><div class="form-grid" style="grid-template-columns:1fr">' + inputField('Título', 'sections.' + i + '.titulo', 'text') + inputField('Conteúdo', 'sections.' + i + '.texto', 'textarea', { rows: 6 }) +
            '<div><button class="btn btn-sm btn-danger" data-act="dna-del" data-i="' + i + '">' + icon('trash') + 'Remover seção</button></div></div></section>';
        }).join('') + '</div>' +
        '<div class="savebar"><button class="btn" data-act="dna-add" style="margin-right:auto">' + icon('plus') + 'Nova seção</button><button class="btn" data-act="dna-cancel">Cancelar</button><button class="btn btn-primary" data-act="dna-save">Salvar</button></div>';
      return { title: 'Editar DNA de marca', body: body };
    }
    var body2 = '<div class="grid grid-3">' + S.dna.map(function (s) {
      var items = linesOf(s.texto);
      return '<section class="card dna-section"><h2 style="margin-bottom:8px">' + esc(s.titulo) + '</h2><ul>' + items.map(function (l) {
        var p = l.indexOf(':');
        return '<li>' + (p > 0 && p < 30 ? '<b>' + esc(l.slice(0, p)) + ':</b>' + esc(l.slice(p + 1)) : esc(l)) + '</li>';
      }).join('') + '</ul></section>';
    }).join('') + '</div>';
    if (!S.dna.length) body2 = '<div class="empty"><p>DNA de marca vazio.</p></div>';
    return { title: 'DNA de marca', actions: '<button class="btn" data-act="dna-edit">' + icon('pen') + 'Editar</button>', body: body2 };
  };
  ACT['dna-edit'] = function () { UI.dnaEdit = true; renderView(); };
  ACT['dna-cancel'] = function () { if (UI.dirty && !confirm('Descartar alterações?')) return; UI.dnaEdit = false; UI.dirty = false; UI.draftKey = null; renderView(); };
  ACT['dna-add'] = function () { UI.draft.sections.push({ id: 's' + Date.now(), titulo: 'Nova seção', texto: '' }); markDirty(); renderView(); };
  ACT['dna-del'] = function (el) { if (!confirm('Remover esta seção?')) return; UI.draft.sections.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };
  ACT['dna-save'] = function () {
    api('POST', 'dna', { sections: UI.draft.sections }).then(function (dna) {
      S.dna = dna; UI.dnaEdit = false; UI.dirty = false; UI.draftKey = null; toast('DNA de marca salvo.'); renderView();
    }, fail);
  };

  /* ================================================================== */
  /* Estudos e pautas                                                    */
  /* ================================================================== */
  VIEWS.estudos = function () {
    var list = S.pautas.slice().sort(function (a, b) { return (b.updated_at || '').localeCompare(a.updated_at || ''); });
    var body = '<div class="alert info" style="margin-bottom:14px"><span class="ico"></span><div class="grow small">Guarde aqui o que você estuda (notícias, legislação, links). Quando virar ideia, toque em <b>Transformar em conteúdo</b>.</div></div>' +
      (list.length ? '<div class="grid grid-2">' + list.map(function (p) {
        var vazio = !String(p.notas || '').trim();
        return '<div class="card estudo-card"><a href="#/estudo/' + p.id + '" style="text-decoration:none;color:inherit;display:block"><div class="chips" style="margin-bottom:8px">' + chip(p.categoria || 'Geral', 'blue') + (vazio ? chip('vazio', 'yellow') : '') + '</div>' +
          '<h3>' + esc(p.titulo) + '</h3></a><p class="small muted" style="margin-top:6px;white-space:pre-line">' + linkify(trunc(p.notas, 220)) + '</p>' +
          '<a class="btn btn-sm" href="#/conteudo/novo?pauta=' + p.id + '" style="margin-top:10px">' + icon('plus') + 'Transformar em conteúdo</a></div>';
      }).join('') + '</div>' : '<div class="empty"><p>Nenhum estudo ainda.</p></div>');
    return { title: 'Estudos e pautas', actions: '<a class="btn btn-primary" href="#/estudo/novo">' + icon('plus') + '<span class="hide-mobile">Novo estudo</span></a>', body: body };
  };
  VIEWS.estudo = function (r) {
    var key = 'p:' + r.id;
    if (UI.draftKey !== key) {
      UI.draftKey = key; UI.dirty = false;
      if (r.id === 'novo') UI.draft = { id: 0, titulo: '', categoria: '', notas: '', links: '' };
      else { var f = byId(S.pautas, r.id); if (!f) return { title: 'Não encontrado', back: '#/estudos', body: '<div class="empty"><p>Esse estudo não existe mais.</p></div>' }; UI.draft = clone(f); }
    }
    var d = UI.draft;
    var cats = S.pautas.map(function (p) { return p.categoria; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var links = linesOf(d.links).filter(function (l) { return /^https?:\/\//.test(l); });
    var body = '<div class="editor"><div><textarea class="title-input" rows="1" data-bind="titulo" placeholder="Tema do estudo">' + esc(d.titulo) + '</textarea>' +
      (d.id ? '<div class="btn-row" style="margin:4px 0 6px"><button class="btn btn-primary" data-act="pauta-conteudo">' + icon('plus') + 'Transformar em conteúdo</button></div>' : '') +
      '<section class="card" style="margin-top:8px"><div class="form-grid">' +
      '<div class="field full"><label for="f-categoria">Categoria</label><input id="f-categoria" type="text" list="cats" data-bind="categoria" value="' + esc(d.categoria) + '" placeholder="Reforma tributária, MEI, IRPF…"><datalist id="cats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
      inputField('Anotações', 'notas', 'textarea', { full: true, tall: true }) + inputField('Links (um por linha)', 'links', 'textarea', { full: true, rows: 4 }) + '</div></section>' +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : (d.id ? 'Salvo' : 'Novo estudo')) + '</span><a class="btn" href="#/estudos">Fechar</a><button class="btn btn-primary" data-act="save-pauta">Salvar</button></div></div>' +
      '<aside><div class="card"><h3 style="margin-bottom:8px">Fontes</h3>' + (links.length ? '<div class="list">' + links.map(function (l) { var host = l.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]; return '<a class="src-link" href="' + esc(l) + '" target="_blank" rel="noopener">' + esc(host) + '</a>'; }).join('') + '</div>' : '<p class="small muted">Nenhum link.</p>') + '</div>' +
      (d.id ? '<button class="btn btn-danger" data-act="del-pauta">' + icon('trash') + 'Excluir</button>' : '') + '</aside></div>';
    return { title: d.id ? 'Estudo' : 'Novo estudo', back: '#/estudos', body: body };
  };
  ACT['save-pauta'] = function (el) {
    if (!String(UI.draft.titulo || '').trim()) { toast('Dê um título ao estudo.', true); return; }
    el.disabled = true;
    var isNew = !UI.draft.id;
    saveItem('pautas', UI.draft).then(function (saved) {
      UI.dirty = false; UI.draft = clone(saved); toast('Estudo salvo!');
      if (isNew) { UI.draftKey = 'p:' + saved.id; UI.skipHash = true; location.replace('#/estudo/' + saved.id); UI.route = parseHash(); UI.lastHash = location.hash; }
      renderView();
    }, fail).then(function () { el.disabled = false; });
  };
  /** Salva o estudo (se mudou) e abre a ideia já preenchida com o que foi estudado. */
  ACT['pauta-conteudo'] = function () {
    var d = UI.draft;
    var abrir = function (id) { UI.dirty = false; go('#/conteudo/novo?pauta=' + id); };
    if (UI.dirty) saveItem('pautas', d).then(function (s) { abrir(s.id); }, fail); else abrir(d.id);
  };
  ACT['del-pauta'] = function () {
    if (!confirm('Excluir este estudo?')) return;
    deleteItem('pautas', UI.draft.id).then(function () { UI.dirty = false; go('#/estudos'); }, fail);
  };

  /* ================================================================== */
  /* Configurações, backup e importação                                   */
  /* ================================================================== */
  function getTheme() { try { return localStorage.getItem('rcg-theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  VIEWS.config = function () {
    if (UI.draftKey !== '~cfg') { UI.draftKey = '~cfg'; UI.draft = clone(S.settings); UI.draft.mix = UI.draft.mix || {}; }
    var t = getTheme();
    var mixSum = LINHAS.reduce(function (a, l) { return a + num(UI.draft.mix[l]); }, 0);
    var body = '<div class="grid grid-2">' +
      '<section class="card"><h2 style="margin-bottom:12px">Marca e metas</h2><div class="form-grid">' +
      inputField('Nome da marca', 'marca', 'text') +
      '<div class="field"><label for="f-cor">Cor principal</label><input id="f-cor" type="color" data-bind="cor" value="' + esc(UI.draft.cor || '#04316A') + '"></div>' +
      inputField('Meta de conteúdos por semana', 'meta_semanal', 'number', { full: true }) +
      '<div class="field full"><span class="field-label">Mix ideal de linhas editoriais (%)</span><div class="form-grid" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
      LINHAS.map(function (l) { return inputField(l, 'mix.' + l, 'number'); }).join('') + '</div><div class="help">Soma atual: ' + mixSum + '%. Sugestão para crescer com vendas: 50% educacional, 30% bastidores + vendas, 20% inspiracional/humor.</div></div>' +
      '</div><div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" data-act="save-settings">Salvar</button></div></section>' +
      '<section class="card"><h2 style="margin-bottom:12px">Aparência</h2><div class="seg">' + [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(function (o) { return '<button aria-selected="' + (t === o[0]) + '" data-act="theme" data-t="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>' +
      googleSection() +
      '<h2 style="margin:22px 0 10px">Importar do Notion</h2><p class="small muted">No Notion, abra “Planejamento de conteúdo” → ••• → <b>Exportar</b> → formato <b>Markdown e CSV</b>. Descompacte e escolha o arquivo <span class="kbd">.csv</span>. Conteúdos que já existem (mesmo título e data) são ignorados.</p>' +
      '<label class="btn">' + icon('upload') + 'Escolher CSV do Notion<input type="file" accept=".csv,text/csv" data-file="csv" hidden></label>' +
      '<h2 style="margin:22px 0 10px">Backup</h2><p class="small muted">Baixe uma cópia completa dos dados do app (recomendado 1x por mês).</p><div class="btn-row">' +
      '<button class="btn" data-act="backup">' + icon('download') + 'Baixar backup</button><label class="btn">' + icon('upload') + 'Restaurar backup<input type="file" accept=".json,application/json" data-file="restore" hidden></label>' +
      '<button class="btn" data-act="export-csv">' + icon('download') + 'Exportar conteúdos (CSV)</button></div>' +
      '<h2 style="margin:22px 0 10px">Conta</h2><div class="btn-row"><a class="btn" href="' + esc(CFG.adminUrl) + '">Painel do WordPress</a><a class="btn btn-danger" href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + 'Sair</a></div>' +
      '<p class="tiny muted" style="margin-top:16px">Recontar Gestão v' + esc(CFG.version) + '</p></section></div>';
    return { title: 'Configurações', body: body };
  };
  ACT.theme = function (el) { var t = el.getAttribute('data-t'); try { localStorage.setItem('rcg-theme', t); } catch (e) { /* privado */ } applyTheme(t); renderView(); };
  ACT['save-settings'] = function () {
    api('POST', 'settings', UI.draft).then(function (s) {
      S.settings = s; CFG.marca = s.marca; document.documentElement.style.setProperty('--brand', s.cor); toast('Configurações salvas.'); render();
    }, fail);
  };
  ACT.backup = function () {
    api('GET', 'backup').then(function (data) { download('recontar-backup-' + todayISO() + '.json', JSON.stringify(data, null, 1), 'application/json'); }, fail);
  };

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-file') || !el.files || !el.files[0]) return;
    var kind = el.getAttribute('data-file');
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '').replace(/^﻿/, '');
      if (kind === 'restore') {
        var data;
        try { data = JSON.parse(text); } catch (err) { toast('Arquivo inválido.', true); return; }
        if (!confirm('Restaurar o backup vai SUBSTITUIR todos os dados atuais do app. Continuar?')) return;
        api('POST', 'restore', data).then(function () { toast('Backup restaurado.'); return loadAll(); }, fail);
      } else {
        importNotionCSV(text);
      }
      el.value = '';
    };
    reader.readAsText(el.files[0], 'utf-8');
  });

  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }
  var MES_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function parseAnyDate(s) {
    s = String(s || '').trim();
    if (!s) return '';
    var m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
    var low = slugify(s);
    m = low.match(/([a-z]+)\s+(\d{1,2}),\s*(\d{4})/);
    if (m && MES_EN.indexOf(m[1]) >= 0) return m[3] + '-' + pad(MES_EN.indexOf(m[1]) + 1) + '-' + pad(+m[2]);
    m = low.match(/(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/);
    var mesesN = MESES.map(slugify);
    if (m && mesesN.indexOf(m[2]) >= 0) return m[3] + '-' + pad(mesesN.indexOf(m[2]) + 1) + '-' + pad(+m[1]);
    return '';
  }
  function importNotionCSV(text) {
    var rows = parseCSV(text);
    if (rows.length < 2) { toast('CSV vazio.', true); return; }
    var head = rows[0].map(function (h) { return slugify(h.trim()); });
    function col(names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(slugify(names[i])); if (k >= 0) return k; } return -1; }
    var ix = {
      titulo: col(['Título do conteúdo', 'Titulo do conteudo', 'Name', 'Nome', 'Título']), etapa: col(['Etapa de produção']), data: col(['Data planejada']),
      plat: col(['Plataforma']), fmt: col(['Formato de conteúdo']), linha: col(['Linha editorial']), obj: col(['Objetivo']),
      ref: col(['Referência / Inspiração', 'Referencia / Inspiracao']), obs: col(['Observações', 'Observacoes'])
    };
    if (ix.titulo < 0) { toast('Não encontrei a coluna de título. É o CSV do “Planejamento de conteúdo”?', true); return; }
    function split(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
    var exist = {};
    S.conteudos.forEach(function (c) { exist[slugify(c.titulo) + '|' + (c.data_planejada || '')] = 1; });
    var items = [];
    rows.slice(1).forEach(function (r) {
      var titulo = (r[ix.titulo] || '').trim();
      if (!titulo) return;
      var data = ix.data >= 0 ? parseAnyDate(r[ix.data]) : '';
      if (exist[slugify(titulo) + '|' + data]) return;
      if (ix.etapa >= 0 && (r[ix.etapa] || '').trim() === 'Postado') return; // só o que ainda vai ser postado
      exist[slugify(titulo) + '|' + data] = 1;
      var obs = ix.obs >= 0 ? (r[ix.obs] || '').trim() : '';
      var c = newConteudo({
        titulo: titulo, data_planejada: data,
        etapa: ix.etapa >= 0 && ETAPAS.indexOf((r[ix.etapa] || '').trim()) >= 0 ? r[ix.etapa].trim() : 'Ideia',
        plataformas: ix.plat >= 0 ? split(r[ix.plat]).map(function (p) { return p.toUpperCase(); }) : [],
        formatos: ix.fmt >= 0 ? split(r[ix.fmt]) : [], linha_editorial: ix.linha >= 0 ? (r[ix.linha] || '').trim() : '',
        objetivos: ix.obj >= 0 ? split(r[ix.obj]) : [], referencia_url: ix.ref >= 0 ? (r[ix.ref] || '').trim() : ''
      });
      if (/^\[legenda\]/i.test(obs)) c.legenda = obs.replace(/^\[legenda\]\s*/i, ''); else c.observacoes = obs;
      items.push(c);
    });
    if (!items.length) { toast('Nada novo para importar — tudo já está no app.'); return; }
    if (!confirm('Importar ' + items.length + ' conteúdo(s) novo(s) do Notion?')) return;
    api('POST', 'conteudos/bulk', { items: items }).then(function (saved) {
      S.conteudos = saved.concat(S.conteudos); toast(saved.length + ' conteúdo(s) importados!'); render();
    }, fail);
  }

  ACT['export-csv'] = function () {
    var cols = [['titulo', 'Título do conteúdo'], ['etapa', 'Etapa de produção'], ['data_planejada', 'Data planejada'], ['horario', 'Horário'], ['plataformas', 'Plataforma'], ['perfis', 'Perfil do Instagram'], ['ig_tipo', 'Instagram (normal/teste)'], ['formatos', 'Formato de conteúdo'], ['linha_editorial', 'Linha editorial'], ['objetivos', 'Objetivo'], ['referencia_url', 'Referência / Inspiração'], ['gancho', 'Gancho'], ['roteiro', 'Roteiro'], ['cta', 'CTA'], ['legenda', 'Legenda'], ['hashtags', 'Hashtags'], ['observacoes', 'Observações'], ['link_publicado', 'Link publicado']];
    var q = function (v) { v = Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v); return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = [cols.map(function (c) { return q(c[1]); }).join(',')].concat(sortByDate(S.conteudos, 'desc').map(function (c) { return cols.map(function (k) { return q(c[k[0]]); }).join(','); }));
    download('conteudos-' + todayISO() + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  };

  /* ================================================================== */
  /* Instalar no celular                                                  */
  /* ================================================================== */
  VIEWS.instalar = function () {
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var body = (standalone ? '<div class="alert good" style="margin-bottom:14px"><span class="ico"></span><div class="grow"><b>Você já está usando o app instalado.</b><div class="small">Ele abre em tela cheia, sem a barra do navegador.</div></div></div>' : '') +
      '<div class="grid grid-2"><section class="card"><h2 style="margin-bottom:14px">iPhone (grátis, sem App Store)</h2><ol class="steps-ios">' +
      '<li>Abra este endereço no <b>Safari</b> (não funciona pelo Instagram, WhatsApp ou Chrome):<br><span class="kbd" style="word-break:break-all">' + esc(CFG.appUrl) + '</span> <button class="btn btn-sm btn-ghost" data-act="copy" data-text="' + esc(CFG.appUrl) + '">' + icon('copy') + 'Copiar</button></li>' +
      '<li>Toque no botão <b>Compartilhar</b> ' + '<span style="display:inline-block;width:18px;vertical-align:-3px">' + icon('share') + '</span> na barra de baixo (no iOS 26, toque em ••• e depois em Compartilhar).</li>' +
      '<li>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</li>' +
      '<li>Deixe ativado “Abrir como app da Web” e toque em <b>Adicionar</b>.</li>' +
      '<li>Abra o ícone <b>' + esc(CFG.marca) + '</b> na tela inicial e faça login uma vez. Pronto!</li></ol>' +
      '<p class="small muted">O app instalado guarda o login separado do Safari, por isso pede a senha na primeira vez. As atualizações do plugin chegam sozinhas — não precisa reinstalar.</p></section>' +
      '<section class="card"><h2 style="margin-bottom:14px">Computador</h2><ul class="small" style="padding-left:18px;margin:0">' +
      '<li style="margin-bottom:8px"><b>Chrome ou Edge:</b> clique no ícone de instalar (monitor com seta) no fim da barra de endereço → <b>Instalar</b>.</li>' +
      '<li style="margin-bottom:8px"><b>Safari no Mac:</b> menu <b>Arquivo → Adicionar ao Dock</b>.</li>' +
      '<li>Ou simplesmente salve nos favoritos: o app funciona normalmente no navegador.</li></ul>' +
      '<h2 style="margin:22px 0 10px">Dicas</h2><ul class="small" style="padding-left:18px;margin:0"><li style="margin-bottom:6px">Sem internet, o app mostra a última versão dos dados (só leitura).</li><li style="margin-bottom:6px">No conteúdo, <b>Copiar roteiro</b> e <b>Copiar legenda</b> copiam o texto com um toque para colar no teleprompter ou no Instagram.</li><li>Seu site precisa de <b>HTTPS</b> (cadeado) para instalar.</li></ul>' +
      (ios && !standalone ? '<div class="alert info" style="margin-top:14px"><span class="ico"></span><div class="grow small">Você está no iPhone agora: siga os passos ao lado pelo Safari.</div></div>' : '') + '</section></div>';
    return { title: 'Instalar no celular', body: body };
  };

