
  /* ================================================================== */
  /* Personalização (listas e cores vindas das Configurações)             */
  /* ================================================================== */
  var DEF = {
    plataformas: PLATAFORMAS.slice(), perfis: PERFIS.slice(), formatos: FORMATOS.slice(), linhas: LINHAS.slice(), objetivos: OBJETIVOS.slice(),
    checklist: CHECKLIST.slice(), hashtags: HASHTAGS.slice()
  };
  var PALETTE = ['pink', 'purple', 'blue', 'orange', 'green', 'yellow', 'red', 'brown', 'gray'];

  function colorFor(map, list) { list.forEach(function (x, i) { if (!map[x]) map[x] = PALETTE[i % PALETTE.length]; }); }
  function pick(list, def) { return arr(list).length ? arr(list).slice() : def.slice(); }
  function applyCustom() {
    var st = S.settings || {};
    var L = st.listas || {};
    PLATAFORMAS = pick(L.plataformas, DEF.plataformas); colorFor(PLAT_COR, PLATAFORMAS);
    FORMATOS = pick(L.formatos, DEF.formatos); colorFor(FORMATO_COR, FORMATOS);
    PERFIS = pick(L.perfis, DEF.perfis); PERFIS.forEach(function (x, i) { if (!PERFIL_COR[x]) PERFIL_COR[x] = ['blue', 'green', 'brown', 'purple', 'orange', 'red', 'yellow'][i % 7]; });
    LINHAS = pick(L.linhas, DEF.linhas); colorFor(LINHA_COR, LINHAS);
    OBJETIVOS = pick(L.objetivos, DEF.objetivos); colorFor(OBJ_COR, OBJETIVOS);
    CHECKLIST = pick(st.checklist, DEF.checklist);
    var root = document.documentElement.style;
    root.setProperty('--brand', st.cor || '#04316A');
    root.setProperty('--accent', st.cor2 || '#D33B76');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && st.cor) meta.setAttribute('content', st.cor);
    if (st.marca) CFG.marca = st.marca;
    applyMore();
    applyUI();
  }
  function hashtagList() { return pick(S.settings && S.settings.hashtags, DEF.hashtags); }

  /* ================================================================== */
  /* Início: menu principal de todos os módulos                          */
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
    var hojeC = C.filter(function (c) { return c.data_planejada === hI; });
    var hojeG = arr(S.agenda).filter(function (g) { return g.data === hI; });
    var hojeD = S.datas.filter(function (d) { var w = nextOccurrence(d, hoje); return w && iso(w) === hI; });
    var nome = CFG.userName ? ', ' + CFG.userName : '';

    var agenda = hojeG.map(function (g) {
      return '<div class="row" style="cursor:default"><div class="date-badge" style="width:58px"><b style="font-size:14px">' + (g.inicio || 'Dia') + '</b><span>' + (g.fim ? 'até ' + g.fim : 'todo') + '</span></div><div class="grow"><div class="title">' + esc(g.titulo) + '</div><div class="tiny muted">Google Agenda' + (g.local ? ' · ' + esc(g.local) : '') + '</div></div></div>';
    }).join('') + hojeC.map(contentRow).join('') + hojeD.map(function (d) {
      return '<div class="row" data-act="from-data" data-id="' + d.id + '"><div class="date-badge"><b>' + icon('flag') + '</b><span>data</span></div><div class="grow"><div class="title">' + esc(d.titulo) + '</div><div class="tiny muted">' + esc(trunc(d.ideia, 90)) + '</div></div></div>';
    }).join('');

    var mk = '<a class="card module" href="#/marketing"><div class="module-top"><span class="module-ico">' + icon('zap') + '</span><div><h2>Marketing</h2><div class="small muted">Conteúdo, roteiros e resultados</div></div>' + icon('next') + '</div>' +
      '<div class="module-stats"><div><b>' + semana + '<small>/' + meta + '</small></b><span>nesta semana</span></div><div><b>' + prod + '</b><span>em produção</span></div><div><b>' + ideias + '</b><span>ideias</span></div></div></a>';
    var soon = SOON.map(function (n) {
      return '<div class="card module soon"><div class="module-top"><span class="module-ico">' + icon(n.i) + '</span><div><h2>' + esc(n.t) + '</h2><div class="small muted">Em breve</div></div></div></div>';
    }).join('');

    var body = '<div class="hero"><div><h2>Olá' + esc(nome) + '!</h2><p>' + esc(DIAS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p></div>' +
      '<div class="btn-row"><a class="btn" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a><a class="btn" href="#/conteudos?v=calendario">' + icon('calendar') + 'Agenda</a></div></div>' +
      '<div class="grid grid-2 section" style="align-items:start"><section class="card"><div class="card-head"><h2>Hoje</h2>' + (S.agendaOn ? '' : '<a class="btn btn-sm btn-ghost" href="#/agenda">Conectar Google Agenda</a>') + '</div>' +
      (agenda ? '<div class="list">' + agenda + '</div>' : '<div class="empty" style="padding:18px"><p>Nada marcado para hoje </p></div>') + '</section>' +
      '<section><div class="section-head"><h2>Módulos</h2></div><div class="modules">' + mk + soon + '</div></section></div>';
    return { title: 'Início', body: body };
  };

  /* ================================================================== */
  /* Marketing: visão geral (painel + resultados juntos)                  */
  /* ================================================================== */
  var V_PAINEL = VIEWS.painel, V_MET = VIEWS.metricas;
  VIEWS.marketing = function (r) {
    var a = V_PAINEL(r), m = V_MET(r);
    return {
      title: 'Marketing · Visão geral',
      actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a>',
      body: resultadosAlert() + a.body + '<div class="section"><div class="section-head"><h2>Resultados</h2></div>' + m.body + '</div>'
    };
  };
  /** Posts com 7 dias ou mais de postados e sem números registrados. */
  function pendResultados() {
    var hoje = todayISO();
    return S.conteudos.filter(function (c) {
      var base = c.postado_em || c.data_planejada;
      return c.etapa === 'Postado' && base && !hasMetrics(c) && iso(addDays(parseISO(base), 7)) <= hoje;
    }).sort(function (a, b) { return (b.postado_em || b.data_planejada) < (a.postado_em || a.data_planejada) ? -1 : 1; });
  }
  function resultadosAlert() {
    var l = pendResultados();
    if (!l.length) return '';
    return '<div class="alert warn" style="margin-bottom:14px"><span class="ico"></span><div class="grow"><b>Registrar resultados</b> (7 dias depois de postar):<div class="small">' +
      l.slice(0, 5).map(function (c) { return '<a href="#/conteudo/' + c.id + '?tab=result">' + esc(trunc(c.titulo, 60)) + '</a>'; }).join(' · ') + (l.length > 5 ? ' e mais ' + (l.length - 5) : '') + '</div></div></div>';
  }

  /* ================================================================== */
  /* Conteúdos: quadro + calendário + lista em uma página                 */
  /* ================================================================== */
  var V_QUADRO = VIEWS.fluxo, V_CAL = VIEWS.calendario, V_LISTA = VIEWS.conteudos;
  function getCV() { try { return localStorage.getItem('rcg-cv') || 'quadro'; } catch (e) { return 'quadro'; } }
  VIEWS.conteudos = function (r) {
    var v = r.q.v || getCV();
    if (['quadro', 'calendario', 'lista'].indexOf(v) < 0) v = 'quadro';
    var out = (v === 'calendario' ? V_CAL : v === 'lista' ? V_LISTA : V_QUADRO)(r);
    var seg = '<div class="seg view-switch" role="tablist">' + [['quadro', 'Quadro', 'kanban'], ['calendario', 'Calendário', 'calendar'], ['lista', 'Lista', 'list']].map(function (o) {
      return '<button role="tab" aria-selected="' + (v === o[0]) + '" data-act="cv" data-v="' + o[0] + '">' + icon(o[2]) + o[1] + '</button>';
    }).join('') + '</div>';
    return {
      title: 'Conteúdos', wide: v === 'quadro', mount: out.mount,
      actions: '<a class="btn btn-primary" href="#/conteudo/novo' + (v === 'calendario' && UI.calSel ? '?data=' + UI.calSel : '') + '">' + icon('plus') + '<span class="hide-mobile">Novo conteúdo</span></a>',
      body: seg + out.body
    };
  };
  ACT.cv = function (el) {
    var v = el.getAttribute('data-v');
    try { localStorage.setItem('rcg-cv', v); } catch (e) { /* privado */ }
    UI.skipHash = true;
    location.replace('#/conteudos?v=' + v);
    UI.route = parseHash(); UI.lastHash = location.hash;
    renderView(true);
  };


  /* ================================================================== */
  /* Biblioteca: ganchos + estudos                                         */
  /* ================================================================== */
  var V_GANCHOS = VIEWS.ganchos, V_EST = VIEWS.estudos;
  VIEWS.biblioteca = function (r) {
    if (r.q.f && UI.bf._q !== r.raw) { UI.bf.f = r.q.f; UI.bf._q = r.raw; }
    var f = UI.bf.f || 'tudo';
    if (['tudo', 'ganchos', 'estudos'].indexOf(f) < 0) f = 'tudo';
    var filtros = [['tudo', 'Tudo', 0], ['ganchos', 'Ganchos', S.ganchos.length], ['estudos', 'Estudos', S.pautas.length]];
    var bar = '<div class="chips" style="margin-bottom:14px">' + filtros.map(function (x) {
      return '<button class="toggle" aria-pressed="' + (f === x[0]) + '" data-act="bf" data-f="' + x[0] + '">' + x[1] + (x[2] ? ' · ' + x[2] : '') + '</button>';
    }).join('') + '</div>';
    var body, actions;
    if (f === 'ganchos') { var g = V_GANCHOS(r); body = g.body; actions = g.actions; }
    else if (f === 'estudos') { var es = V_EST(r); body = es.body; actions = es.actions; }
    else {
      var gs = S.ganchos.slice().sort(function (a, b) { return (b.favorito - a.favorito) || (b.usos - a.usos); }).slice(0, 6);
      var ps = S.pautas.slice(0, 4);
      body = '<p class="small muted" style="margin-top:-4px">Tudo o que inspira os seus conteúdos em um só lugar: frases de abertura (ganchos) e seus estudos.</p>' +
        '<section class="card section"><div class="card-head"><h2>' + icon('zap') + ' Ganchos</h2><button class="btn btn-sm btn-ghost" data-act="bf" data-f="ganchos">Ver todos (' + S.ganchos.length + ')</button></div><div class="list">' +
        gs.map(function (h) { return '<div class="hook"><div class="txt">' + esc(h.texto) + '<div class="src">' + chip(h.tipo, TIPO_COR[h.tipo]) + '</div></div><a class="btn btn-sm btn-primary" href="#/conteudo/novo?gancho=' + h.id + '">Usar</a></div>'; }).join('') + '</div></section>' +
        '<section class="section"><div class="section-head"><h2>Estudos</h2><button class="btn btn-sm btn-ghost" data-act="bf" data-f="estudos">Ver todos (' + S.pautas.length + ')</button></div><div class="grid grid-2">' +
        ps.map(function (p) { return '<a class="card" href="#/estudo/' + p.id + '" style="text-decoration:none;color:inherit;display:block">' + chip(p.categoria || 'Geral', 'blue') + '<h3 style="margin-top:6px">' + esc(p.titulo) + '</h3></a>'; }).join('') + '</div></section>';
      actions = '<button class="btn btn-primary" data-act="bib-add">' + icon('plus') + '<span class="hide-mobile">Adicionar</span></button>';
    }
    return { title: 'Biblioteca', actions: actions, body: bar + body };
  };
  ACT.bf = function (el) { UI.bf.f = el.getAttribute('data-f'); UI.bf._q = location.hash; renderView(true); };
  ACT['bib-add'] = function () {
    openSheet('Adicionar à biblioteca', '<div class="menu-grid">' +
      '<a href="#" data-act="bib-add-hook">' + icon('zap') + '<span>Gancho</span></a>' +
      '<a href="#/estudo/novo" data-act="close-sheet-nav">' + icon('book') + '<span>Estudo</span></a></div>');
  };
  ACT['bib-add-hook'] = function () { closeSheet(); ACT['edit-hook']({ getAttribute: function () { return null; } }); };

  /* ================================================================== */
  /* Claude: projeto "Roteiro - Instagram"                                */
  /* ================================================================== */


  ACT['claude-paste'] = function () {
    var body = '<p class="small muted">Cole o texto pronto. Se ele tiver os títulos GANCHO, ROTEIRO, CTA, LEGENDA e HASHTAGS, o app separa cada parte sozinho.</p>' +
      '<textarea id="cl-txt" class="tall" placeholder="Cole aqui o texto"></textarea>';
    var ov = openSheet('Colar texto', body, '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="claude-apply">Aplicar no conteúdo</button>');
    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText().then(function (t) { var ta = $('#cl-txt', ov); if (ta && !ta.value && t) ta.value = t; }).catch(function () { /* o usuário cola manualmente */ });
    }
  };
  /** Separa a resposta pelos títulos GANCHO / ROTEIRO / CTA / LEGENDA / HASHTAGS (aceita **negrito** e # títulos). */
  function parseClaude(t) {
    var keys = { GANCHO: 'gancho', ROTEIRO: 'roteiro', CTA: 'cta', LEGENDA: 'legenda', HASHTAGS: 'hashtags' };
    var re = /^[\s#>*_-]*(GANCHO|ROTEIRO|CTA|LEGENDA|HASHTAGS)[\s*_]*(:|$)[\s*_]*(.*)$/i;
    var out = {}, cur = null;
    String(t).replace(/\r/g, '').split('\n').forEach(function (line) {
      var m = line.match(re);
      if (m && (m[2] === ':' || /^\s*#|\*\*/.test(line) || line.trim().toUpperCase() === m[1].toUpperCase())) {
        cur = keys[m[1].toUpperCase()];
        out[cur] = m[3] ? m[3].replace(/\*+\s*$/, '').trim() : '';
        return;
      }
      if (cur) out[cur] += (out[cur] ? '\n' : '') + line;
    });
    Object.keys(out).forEach(function (k) { out[k] = out[k].replace(/^\s+|\s+$/g, '').replace(/^-{3,}$/gm, '').trim(); });
    return out;
  }
  ACT['claude-apply'] = function () {
    var t = ($('#cl-txt') || {}).value || '';
    if (!t.trim()) { toast('Cole a resposta primeiro.', true); return; }
    var d = UI.draft, p = parseClaude(t);
    var found = Object.keys(p).filter(function (k) { return p[k]; });
    if ((d.gancho || d.roteiro) && !confirm('Substituir o roteiro atual pelo texto colado?')) return;
    if (found.length) found.forEach(function (k) { d[k] = p[k]; });
    else d.roteiro = t.trim();
    if (d.etapa === 'Ideia') d.etapa = 'Roteiro';
    UI.sec.roteiro = true; if (p.legenda) UI.sec.legenda = true; UI.scrollTo = 'roteiro';
    markDirty(); closeSheet(); ideiaParaRoteiro(); renderView();
    toast(found.length ? 'Pronto! Preenchido: ' + found.join(', ') + '. Confira e salve.' : 'Texto colado no roteiro. Confira e salve.');
  };

  /* ================================================================== */
  /* Configurações: tudo personalizável em um só lugar                    */
  /* ================================================================== */
  function cfgSec(id, title, desc, inner) {
    return '<details class="card cfg" data-sec="' + id + '"' + (UI.cfgOpen[id] ? ' open' : '') + '><summary><div><b>' + esc(title) + '</b><div class="small muted">' + esc(desc) + '</div></div></summary><div class="cfg-body">' + inner + '</div></details>';
  }
  function listToText(list) { return arr(list).join('\n'); }

  function cfgPrepara() {
    if (UI.draftKey !== 'cfg') {
      var st = S.settings || {};
      UI.draftKey = 'cfg'; UI.dirty = false;
      UI.draft = {
        s: { calendly: clone(st.calendly || { url: '', tipos: [] }), claude_url: st.claude_url || '', marca: st.marca || '', cor: st.cor || '#04316A', cor2: st.cor2 || '#D33B76', meta_semanal: st.meta_semanal || 3, mix: Object.assign({}, st.mix || {}) },
        ui: clone(normUI(st.ui)),
        c: normCustom(st.custom),
        dna: clone(S.dna),
        tags: (function () { var fc = finCfg().categorias; return { perfis: PERFIS.slice(), plataformas: PLATAFORMAS.slice(), formatos: FORMATOS.slice(), linhas: LINHAS.slice(), objetivos: OBJETIVOS.slice(), hashtags: hashtagList(),
          fin_receita: fc.receita.slice(), fin_fixa: fc.fixa.slice(), fin_variavel: fc.variavel.slice(), fin_investimento: fc.investimento.slice(), fin_socio: fc.socio.slice(), tipos_gancho: TIPOS_GANCHO.slice(), gostei: gosteiList().slice(), formas: opcoes('fi.forma').map(function (o) { return o.t; }) }; })(), ren: [],
        lt: { perfis: listToText(PERFIS), plataformas: listToText(PLATAFORMAS), formatos: listToText(FORMATOS), linhas: listToText(LINHAS), objetivos: listToText(OBJETIVOS), hashtags: hashtagList().join(' ') },
        ck: {
          antes: CHECKLIST.filter(function (c) { return c.fase !== 'Depois de postar'; }).map(function (c) { return c.t; }).join('\n'),
          depois: CHECKLIST.filter(function (c) { return c.fase === 'Depois de postar'; }).map(function (c) { return c.t; }).join('\n')
        }
      };
    }
  }
  function cfgListas(D) {
    return '<p class="small muted">Toque numa etiqueta para mudar o nome e a cor; segure e arraste para mudar a ordem (os conteúdos que já usam são atualizados). No × remove; para criar, escreva e toque em <b>Adicionar</b>.</p>' +
      tagEditor('perfis', 'Perfis do Instagram', D.tags.perfis) + tagEditor('plataformas', 'Plataformas', D.tags.plataformas, PLAT_NOME) +
      tagEditor('formatos', 'Formatos', D.tags.formatos) + tagEditor('linhas', 'Linhas editoriais', D.tags.linhas) +
      tagEditor('objetivos', 'Objetivos', D.tags.objetivos) + tagEditor('hashtags', 'Hashtags favoritas', D.tags.hashtags) +
      tagEditor('tipos_gancho', 'Tipos de gancho (Biblioteca)', D.tags.tipos_gancho) + tagEditor('gostei', 'O que gostei (Referências)', D.tags.gostei);
  }
  VIEWS.config = function (r) {
    if (r.q.s && UI.cfgOpen._q !== r.raw) { UI.cfgOpen[r.q.s] = true; UI.cfgOpen._q = r.raw; UI.scrollTo = 'cfg-' + r.q.s; }
    cfgPrepara();
    var D = UI.draft;
    var t = getTheme();
    var mixSum = LINHAS.reduce(function (a, l) { return a + num(D.s.mix[l]); }, 0);

    // Cores lado a lado (como no Canva), tema, tipo de letra (como no Word) e tamanho de 8 a 20.
    var aparencia = '<div class="form-grid">' + inputField('Nome da marca', 's.marca', 'text', { full: true }) + '</div>' +
      '<div class="cores-linha">' + corCampo('s.cor', 'Cor principal') + corCampo('s.cor2', 'Cor de destaque') + corCampo('ui.fundo', 'Cor de fundo') + '</div>' +
      '<div class="form-grid" style="margin-top:14px"><div class="field full"><span class="field-label">Tema</span><div class="seg">' + [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(function (o) { return '<button aria-selected="' + (t === o[0]) + '" data-act="theme" data-t="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="letra-linha">' + fonteCampo() + tamCampo() + '</div></div>';

    var dna = '<p class="small muted">Uma informação por linha. Serve de referência para você e para a equipe.</p><div class="grid grid-2">' +
      D.dna.map(function (s, i) {
        return '<div class="dna-edit">' + inputField('', 'dna.' + i + '.titulo', 'text') + inputField('', 'dna.' + i + '.texto', 'textarea', { rows: 5 }) +
          '<button class="btn btn-sm btn-ghost btn-danger" data-act="dna-del2" data-i="' + i + '">' + icon('trash') + 'Remover</button></div>';
      }).join('') + '</div><button class="btn btn-sm" data-act="dna-add2" style="margin-top:10px">' + icon('plus') + 'Nova seção</button>';

    var metas = '<div class="form-grid">' + inputField('Meta de conteúdos por semana', 's.meta_semanal', 'number', { full: true }) +
      '<div class="field full"><span class="field-label">Mix ideal de linhas editoriais (%)</span><div class="form-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
      LINHAS.map(function (l) { return inputField(l, 's.mix.' + l, 'number'); }).join('') + '</div><div class="help">Soma atual: ' + mixSum + '%. Sugestão: 50% educacional, 30% bastidores + vendas, 20% inspiracional/humor.</div></div></div>';

    var fincats = '<p class="small muted">Categorias usadas nos lançamentos. Renomear atualiza os lançamentos que já usam.</p>' +
      [['fin_receita', 'Receitas (serviços)'], ['fin_fixa', 'Despesas fixas'], ['fin_variavel', 'Despesas variáveis'], ['fin_investimento', 'Investimentos'], ['fin_socio', 'Sócio'], ['formas', 'Formas de pagamento']].map(function (g) { return tagEditor(g[0], g[1], D.tags[g[0]]); }).join('');

    var checklist = '<div class="form-grid">' + inputField('Antes de postar (um item por linha)', 'ck.antes', 'textarea', { rows: 7 }) + inputField('Depois de postar', 'ck.depois', 'textarea', { rows: 7 }) + '</div>';


    var dados = '<h3 style="margin-bottom:6px">Importar do Notion</h3><p class="small muted">No Notion: “Planejamento de conteúdo” → ••• → <b>Exportar</b> → <b>Markdown e CSV</b>. Descompacte e escolha o arquivo <span class="kbd">.csv</span>. Só entra o que ainda não foi postado; o que já existe é ignorado.</p>' +
      '<label class="btn btn-sm">' + icon('upload') + 'Escolher CSV do Notion<input type="file" accept=".csv,text/csv" data-file="csv" hidden></label>' +
      '<h3 style="margin:18px 0 6px">Backup</h3><p class="small muted">Baixe uma cópia completa (recomendado 1x por mês).</p><div class="btn-row">' +
      '<button class="btn btn-sm" data-act="backup">' + icon('download') + 'Baixar backup</button><label class="btn btn-sm">' + icon('upload') + 'Restaurar backup<input type="file" accept=".json,application/json" data-file="restore" hidden></label>' +
      '<button class="btn btn-sm" data-act="export-csv">' + icon('download') + 'Exportar conteúdos (CSV)</button></div>';

    var conta = '<div class="btn-row"><a class="btn btn-sm" href="#/instalar">' + icon('phone') + 'Instalar no celular</a><a class="btn btn-sm" href="' + esc(CFG.adminUrl) + '">Painel do WordPress</a><a class="btn btn-sm btn-danger" href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + 'Sair</a></div>' +
      '<h3 style="margin:18px 0 6px">Atualizações</h3><div id="upd-box"><p class="small muted">Versão instalada: <b>' + esc(CFG.version) + '</b>. O app se atualiza sozinho (o plugin verifica de hora em hora).</p>' +
      '<button class="btn btn-sm" data-act="upd-now">' + icon('download') + 'Buscar atualização agora</button></div>';

    var body = cfgBackBar(r) + '<div class="cfg-list">' +
      cfgSec('aparencia', 'Aparência', 'Cores, tema, tipo de letra e tamanho do texto', aparencia) +
      cfgSec('inicio', 'Tela inicial', 'Marque o que aparece no Início; segure e arraste para mudar a ordem', cfgInicio()) +
      cfgSec('dna', 'DNA de marca', 'Quem você é, público, serviços, tom de voz', dna) +
      cfgSec('metas', 'Metas', 'Conteúdos por semana e mix de linhas editoriais', metas) +
      cfgSec('fincats', 'Categorias do financeiro', 'Receitas, despesas fixas e variáveis, investimentos, sócio e formas de pagamento', fincats) +
      cfgSec('etapas', 'Etapas do fluxo', 'Ordem, nome e cor de cada etapa; adicionar ou excluir etapas', cfgEtapas()) +
      cfgSec('nomes', 'Nomes do menu e das páginas', 'Renomear módulos, páginas, subtítulo e saudação', cfgNomes()) +
      cfgSec('metricas', 'Métricas dos resultados', 'Campos que você anota depois de postar', cfgMetricas()) +
      cfgSec('finpainel', 'Painel financeiro', 'Quais blocos aparecem e em que ordem', cfgFinBlocos()) +
      cfgSec('comercial', 'Comercial (Calendly)', 'Links de agendamento e próximas reuniões', comercialSection(D)) +
      (RCG.crm && RCG.crm.config.canSystemAdmin ? cfgSec('crm', 'Administração do CRM', 'Usuários e acessos, integrações, automações, auditoria, segurança e atualizações do CRM',
        '<p class="small muted">Tudo o que antes ficava na aba Administração do CRM.</p><a class="btn btn-primary" href="#/crm-admin">Abrir administração do CRM</a>') : '') +
      cfgSec('dados', 'Importar e backup', 'Trazer do Notion, baixar ou restaurar dados', dados) +
      cfgSec('conta', 'Conta e app', 'Instalar no celular, WordPress e sair', conta) + '</div>' +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : 'Tudo salvo') + '</span>' + (r.q.back ? '<button class="btn" data-act="cfg-back">' + icon('back') + 'Voltar</button>' : '') + '<button class="btn btn-primary" data-act="save-cfg">' + (r.q.back ? 'Salvar e voltar' : 'Salvar configurações') + '</button></div>';

    return {
      title: 'Configurações', body: body, mount: function (root) {
        $all('details.cfg', root).forEach(function (el) {
          el.id = 'cfg-' + el.getAttribute('data-sec');
          el.addEventListener('toggle', function () { UI.cfgOpen[el.getAttribute('data-sec')] = el.open; });
        });
        if (UI.scrollTo && UI.scrollTo.indexOf('cfg-') === 0) { var t2 = document.getElementById(UI.scrollTo); UI.scrollTo = null; if (t2) setTimeout(function () { t2.scrollIntoView({ block: 'start' }); }, 30); }
      }
    };
  };

  ACT['upd-now'] = function (el) {
    el.disabled = true; el.textContent = 'Verificando…';
    api('GET', 'update').then(function (u) {
      if (!u.latest) { toast('Não consegui verificar agora. Tente mais tarde.', true); return; }
      if (u.latest === u.version) { toast('Você já está na versão mais nova (' + u.version + ').'); return; }
      el.textContent = 'Instalando ' + u.latest + '…';
      return api('POST', 'update').then(function (r) {
        if (r.updated) { toast('Atualizado para ' + r.version + '! Recarregando…'); setTimeout(function () { location.reload(); }, 1200); }
        else toast(r.error || 'Não foi possível atualizar agora.', true);
      });
    }).catch(fail).then(function () { el.disabled = false; el.innerHTML = icon('download') + 'Buscar atualização agora'; });
  };

  ACT['dna-add2'] = function () { UI.draft.dna.push({ id: 's' + Date.now(), titulo: 'Nova seção', texto: '' }); markDirty(); renderView(); };
  ACT['dna-del2'] = function (el) { if (!confirm('Remover esta seção do DNA?')) return; UI.draft.dna.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };

  ACT['save-cfg'] = function (el) {
    var D = UI.draft;
    var lines = function (t) { return linesOf(t).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 40); };
    var old = CHECKLIST;
    var mk = function (txt, fase) {
      return lines(txt).map(function (t) {
        var prev = old.filter(function (c) { return c.t === t; })[0];
        return { id: prev ? prev.id : slugify(t).replace(/[^a-z0-9]+/g, '-').slice(0, 40), t: t, fase: fase };
      });
    };
    var payload = {
      ui: D.ui, calendly: D.s.calendly, claude_url: D.s.claude_url, marca: D.s.marca, cor: D.s.cor, cor2: D.s.cor2, meta_semanal: D.s.meta_semanal, mix: D.s.mix,
      listas: { perfis: D.tags.perfis, plataformas: D.tags.plataformas, formatos: D.tags.formatos, linhas: D.tags.linhas, objetivos: D.tags.objetivos, tipos_gancho: D.tags.tipos_gancho, gostei: D.tags.gostei, formas: D.tags.formas },
      custom: D.c,
      hashtags: D.tags.hashtags,
      fin: { categorias: { receita: D.tags.fin_receita, fixa: D.tags.fin_fixa, variavel: D.tags.fin_variavel, investimento: D.tags.fin_investimento, socio: D.tags.fin_socio } },
      checklist: mk(D.ck.antes, 'Antes de postar').concat(mk(D.ck.depois, 'Depois de postar'))
    };
    el.disabled = true;
    var etapasAntes = ETAPAS.slice();
    Promise.all([api('POST', 'settings', payload), api('POST', 'dna', { sections: D.dna })]).then(function (res) {
      S.settings = res[0]; S.dna = res[1];
      applyCustom();
      UI.dirty = false; UI.draftKey = null;
      return moverEtapasExcluidas(etapasAntes).then(function () { return applyRenames(D.ren); }).then(function (n) {
        toast('Configurações salvas!' + (n ? ' ' + n + ' item(ns) atualizados com os novos nomes.' : ''));
        var back = UI.route && UI.route.q.back;
        if (back && back.indexOf('#/') === 0) { go(back); return; }
        render();
      });
    }).catch(fail).then(function () { el.disabled = false; });
  };

  /* ------------------------------------------------------------------ */
  /* Editor de etiquetas (adicionar, renomear, remover)                   */
  /* ------------------------------------------------------------------ */
  function tagEditor(g, label, list, labelMap) {
    return '<div class="tag-ed" id="tags-' + g + '"><div class="field-label">' + esc(label) + '</div><div class="chips" data-sort="tag:' + g + '" data-sort-axis="x">' + arr(list).map(function (t, i) {
      return '<span class="tag-chip" data-sort-item>' + '<button type="button" class="tag-name" data-act="tag-open" data-g="' + g + '" data-i="' + i + '" title="Editar nome e cor">' + (COR_MAPS[g] ? '<i class="cor-dot" style="background:' + corVar(tagCor(g, t)) + '"></i>' : '') + esc(labelMap && labelMap[t] ? labelMap[t] : t) + '</button>' +
        '<button type="button" data-act="tag-del" data-g="' + g + '" data-i="' + i + '" aria-label="Remover" title="Remover">×</button></span>';
    }).join('') + '</div><div class="tag-add"><input type="text" id="tag-new-' + g + '" data-tag-new="' + g + '" placeholder="' + (g === 'perfis' ? '@novoperfil' : g === 'hashtags' ? '#novahashtag' : 'Nova opção') + '"><button type="button" class="btn btn-sm" data-act="tag-add" data-g="' + g + '">' + icon('plus') + 'Adicionar</button></div></div>';
  }
  function tagNorm(g, v) {
    v = String(v || '').replace(/\s+/g, ' ').trim().slice(0, 60);
    if (!v) return '';
    if (g === 'perfis') { v = v.replace(/\s/g, ''); if (v.charAt(0) !== '@') v = '@' + v; }
    if (g === 'hashtags') { v = v.replace(/\s/g, ''); if (v.charAt(0) !== '#') v = '#' + v; }
    return v;
  }
  function tagRefresh(g) {
    markDirty(); renderView();
    var i = document.getElementById('tag-new-' + g); if (i && window.matchMedia('(pointer: fine)').matches) i.focus();
  }
  ACT['tag-add'] = function (el) {
    var g = el.getAttribute('data-g'), inp = document.getElementById('tag-new-' + g);
    var v = tagNorm(g, inp && inp.value);
    if (!v) { toast('Escreva o nome primeiro.', true); return; }
    var L = UI.draft.tags[g];
    if (L.indexOf(v) >= 0) { toast('Já existe.', true); return; }
    L.push(v); tagRefresh(g);
  };
  ACT['tag-del'] = function (el) {
    var g = el.getAttribute('data-g'), i = +el.getAttribute('data-i'), L = UI.draft.tags[g];
    if (!confirm('Remover “' + L[i] + '” da lista? O que já usa essa opção continua com ela.')) return;
    L.splice(i, 1); tagRefresh(g);
  };
  ACT['tag-ren'] = function (el) {
    var g = el.getAttribute('data-g'), i = +el.getAttribute('data-i'), L = UI.draft.tags[g];
    var v = tagNorm(g, window.prompt('Novo nome para “' + L[i] + '”:', L[i]));
    if (!v || v === L[i]) return;
    if (L.indexOf(v) >= 0) { toast('Já existe uma opção com esse nome.', true); return; }
    UI.draft.ren.push({ g: g, de: L[i], para: v });
    var cm = UI.draft.c.cores[g];
    if (cm) { cm[v] = tagCor(g, L[i]); delete cm[L[i]]; }
    if (g === 'linhas' && UI.draft.s.mix[L[i]] != null) { UI.draft.s.mix[v] = UI.draft.s.mix[L[i]]; delete UI.draft.s.mix[L[i]]; }
    L[i] = v; tagRefresh(g);
  };
  document.addEventListener('keydown', function (e) {
    var g = e.target && e.target.getAttribute && e.target.getAttribute('data-tag-new');
    if (g && e.key === 'Enter') { e.preventDefault(); ACT['tag-add'](e.target.nextElementSibling); }
  });
  /** Renomear uma etiqueta atualiza os conteúdos e lançamentos que já usavam o nome antigo. */
  function applyRenames(ren) {
    if (!arr(ren).length) return Promise.resolve(0);
    var FIELD = { perfis: 'perfis', plataformas: 'plataformas', formatos: 'formatos', objetivos: 'objetivos', linhas: 'linha_editorial' };
    var jobs = [];
    S.conteudos.forEach(function (c) {
      var ch = {};
      ren.forEach(function (r) {
        var f = FIELD[r.g]; if (!f) return;
        var cur = ch[f] !== undefined ? ch[f] : c[f];
        if (Array.isArray(cur)) { if (cur.indexOf(r.de) >= 0) ch[f] = cur.map(function (x) { return x === r.de ? r.para : x; }); }
        else if (cur === r.de) ch[f] = r.para;
      });
      if (Object.keys(ch).length) jobs.push(function () { return api('PUT', 'conteudos/' + c.id, ch).then(function (s) { Object.assign(c, s); }); });
    });
    S.ganchos.forEach(function (h) {
      var t = h.tipo;
      ren.forEach(function (r) { if (r.g === 'tipos_gancho' && t === r.de) t = r.para; });
      if (t !== h.tipo) jobs.push(function () { return api('PUT', 'ganchos/' + h.id, { tipo: t }).then(function (s) { Object.assign(h, s); }); });
    });
    lancs().forEach(function (l) {
      var fo = l.forma;
      ren.forEach(function (r) { if (r.g === 'formas' && fo === r.de) fo = r.para; });
      if (fo !== l.forma) jobs.push(function () { return api('PUT', 'lancamentos/' + l.id, { forma: fo }).then(function (s) { Object.assign(l, s); }); });
    });
    lancs().forEach(function (l) {
      var cat = l.categoria;
      ren.forEach(function (r) { if (r.g.indexOf('fin_') === 0 && cat === r.de) cat = r.para; });
      if (cat !== l.categoria) jobs.push(function () { return api('PUT', 'lancamentos/' + l.id, { categoria: cat }).then(function (s) { Object.assign(l, s); }); });
    });
    return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return jobs.length; });
  }
