  /* ================================================================== */
  /* Links: tudo que é link abre fora do app                              */
  /* ================================================================== */
  var URL_RE = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
  /** Texto com os links clicáveis (o texto continua escapado). */
  function linkify(s) {
    return esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; });
  }
  /** Embaixo de um campo: botão para abrir o link (ou os links escritos no texto). */
  function fieldLinks(type, v) {
    var s = String(v == null ? '' : v);
    var links = type === 'url' ? (/^https?:\/\//.test(s.trim()) ? [s.trim()] : []) : (s.match(URL_RE) || []);
    links = links.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6);
    if (!links.length) return '';
    return '<div class="field-links">' + links.map(function (u) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + icon('ext') + esc(trunc(u.replace(/^https?:\/\/(www\.)?/, ''), 48)) + '</a>';
    }).join('') + '</div>';
  }
  // Qualquer link para outro site abre fora do app (no iPhone, abre no Safari).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!/^https?:\/\//i.test(href)) return;
    try { if (new URL(href).origin === location.origin && !a.hasAttribute('target')) return; } catch (err) { return; }
    e.preventDefault();
    window.open(href, '_blank', 'noopener');
  });

  /* ================================================================== */
  /* Biblioteca > Arquivos: pastas, fotos e documentos                    */
  /* ================================================================== */
  UI.arq = { pasta: 0 };
  function arqPasta(id) { return id ? byId(S.arquivos, id) : null; }
  function arqFilhos(id) { return S.arquivos.filter(function (a) { return (+a.pasta || 0) === (+id || 0); }); }
  function arqCaminho(id) { var out = [], p = arqPasta(id), n = 0; while (p && n++ < 20) { out.unshift(p); p = arqPasta(p.pasta); } return out; }
  function refsNa(id) { return S.referencias.filter(function (x) { return (+x.pasta || 0) === (+id || 0); }); }
  function arqEhImagem(a) { return /^image\/(jpeg|png|webp|gif)/.test((arr(a.anexos)[0] || {}).tipo || ''); }

  /** Fotos e documentos da pasta, embaixo das notas. */
  function arqLista(cur) {
    var itens = arqFilhos(cur).filter(function (a) { return a.tipo !== 'pasta'; }).sort(function (a, b) { return String(a.titulo).localeCompare(String(b.titulo), 'pt-BR'); });
    return itens.length ? '<div class="arq-grid">' + itens.map(function (a) {
      var f = arr(a.anexos)[0], tam = f && f.tam ? (f.tam > 1048576 ? (f.tam / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.ceil(f.tam / 1024) + ' KB') : '';
      var thumb = arqEhImagem(a) ? '<img src="' + esc(anexoUrl(f)) + '" alt="" loading="lazy">' : '<span class="arq-ico">' + icon('file') + '<b>' + esc(((f && f.id) || '').split('.').pop().toUpperCase().slice(0, 4)) + '</b></span>';
      return '<div class="arq-item" data-ent="arquivos" data-nota="' + a.id + '"><a class="arq-open" draggable="false" ' + (f ? 'href="' + esc(anexoUrl(f)) + '" target="_blank" rel="noopener"' : '') + '><span class="arq-thumb">' + thumb + '</span><span class="arq-nome">' + esc(a.titulo) + '</span><span class="tiny muted">' + tam + '</span></a>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm arq-mais" data-act="arq-menu" data-id="' + a.id + '" aria-label="Opções">' + icon('dots') + '</button></div>';
    }).join('') + '</div>' : '';
  }
  ACT['arq-pasta'] = function () {
    nbGuarda();
    nbPedeNome('Nova pasta', '', function (n) { return saveItem('arquivos', { titulo: n, tipo: 'pasta', pasta: UI.arq.pasta, anexos: [], cor: NB_CORES[refPastas(UI.arq.pasta).length % NB_CORES.length] }).then(function (s) { UI.nb.ver = s.id; UI.nb.busca = ''; renderView(); }); });
  };
  /** Pastas para onde dá para mover (não pode ser ela mesma nem uma pasta de dentro dela). */
  function arqDestinos(item) {
    var bloqueadas = {};
    (function marca(id) { bloqueadas[id] = 1; arqFilhos(id).forEach(function (c) { if (c.tipo === 'pasta') marca(c.id); }); })(item.tipo === 'pasta' ? item.id : -1);
    return S.arquivos.filter(function (a) { return a.tipo === 'pasta' && !bloqueadas[a.id]; });
  }
  ACT['arq-menu'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    if (!a) return;
    var nomeCaminho = function (p) { return arqCaminho(p.id).map(function (x) { return x.titulo; }).join(' / '); };
    var body = '<div class="form-grid"><div class="field full"><label for="arq-nome">Nome</label><input id="arq-nome" type="text" value="' + esc(a.titulo) + '"></div>' +
      '<div class="field full"><label for="arq-dest">Pasta</label><select id="arq-dest"><option value="0">Referências (início)</option>' + arqDestinos(a).map(function (p) {
        return '<option value="' + p.id + '"' + (+a.pasta === p.id ? ' selected' : '') + '>' + esc(nomeCaminho(p)) + '</option>';
      }).join('') + '</select></div>' + (a.tipo === 'pasta' ? nbCores(refCor(a)) : '') + '</div>' +
      (a.tipo !== 'pasta' && arr(a.anexos)[0] ? '<div class="btn-row" style="margin-top:12px"><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0])) + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir</a><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0], true)) + '" download>' + icon('download') + 'Baixar</a></div>' : '');
    openSheet(a.tipo === 'pasta' ? 'Pasta' : 'Arquivo', body, '<button class="btn btn-danger" data-act="arq-del" data-id="' + a.id + '" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="arq-salvar" data-id="' + a.id + '">Salvar</button>');
  };
  ACT['arq-salvar'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    var nome = String(($('#arq-nome') || {}).value || '').trim();
    if (!a || !nome) { toast('Dê um nome.', true); return; }
    saveItem('arquivos', Object.assign({}, a, { titulo: nome.slice(0, 120), pasta: +($('#arq-dest') || {}).value || 0 }, a.tipo === 'pasta' && NB.cor ? { cor: NB.cor } : {})).then(function () { closeSheet(); renderView(); }, fail);
  };
  ACT['arq-del'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    if (!a) return;
    var todos = [], links = [];
    (function junta(x) { links = links.concat(refsNa(x.id)); arqFilhos(x.id).forEach(function (c) { if (c.tipo === 'pasta') junta(c); todos.push(c); }); })(a);
    if (a.tipo !== 'pasta') links = [];
    if (!confirm(a.tipo === 'pasta' ? 'Excluir a pasta “' + a.titulo + '”' + (todos.length + links.length ? ' e tudo o que tem dentro (' + (todos.length + links.length) + ' item(ns))' : '') + '?' : 'Excluir “' + a.titulo + '”?')) return;
    todos.push(a); // filhos primeiro, a pasta por último
    links.reduce(function (p, x) { return p.then(function () { return deleteItem('referencias', x.id); }); }, Promise.resolve())
      .then(function () { return todos.reduce(function (p, x) { return p.then(function () { return deleteItem('arquivos', x.id); }); }, Promise.resolve()); })
      .then(function () { closeSheet(); toast('Excluído.'); if (a.tipo === 'pasta' && UI.arq.pasta === a.id) go(refHref(+a.pasta || 0)); else renderView(); }, fail);
  };


  /* Segurar uma nota (ou arquivo) e soltar em cima de uma pasta, na coluna dela ou no nome da pasta de cima, muda de lugar. */
  (function () {
    var st = null, solta = false;
    function alvo(x, y) { var e = document.elementFromPoint(x, y); return e && e.closest('.nb-lista [data-pasta]'); }
    function pega() {
      var r = st.el.getBoundingClientRect(), g = st.g = st.el.cloneNode(true); st.on = true; g.className += ' nb-voa'; g.style.width = r.width + 'px'; document.body.appendChild(g);
      st.el.classList.add('nb-pego'); $('.nb-lista').classList.add('nb-solta'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* ok */ } anda(st.x, st.y);
    }
    function anda(x, y) {
      st.g.style.transform = 'translate(' + (x - 40) + 'px,' + (y - 24) + 'px)';
      var a = alvo(x, y); if (a !== st.a) { if (st.a) st.a.classList.remove('nb-cai'); st.a = a; if (a) a.classList.add('nb-cai'); }
      var b = $('.nb-quadro'); if (b) { var bx = b.getBoundingClientRect(); if (x < bx.left + 40) b.scrollLeft -= 14; else if (x > Math.min(bx.right, window.innerWidth) - 40) b.scrollLeft += 14; }
      if (y < 90) window.scrollBy(0, -8); else if (y > window.innerHeight - 90) window.scrollBy(0, 8);
    }
    function fim(vale) {
      if (!st) return; clearTimeout(st.t); var s = st; st = null; if (!s.on) return;
      s.g.remove(); s.el.classList.remove('nb-pego'); var l = $('.nb-lista'); if (l) l.classList.remove('nb-solta'); if (s.a) s.a.classList.remove('nb-cai');
      solta = true; setTimeout(function () { solta = false; }, 350);
      if (!vale || !s.a) return;
      var ent = s.el.getAttribute('data-ent'), it = byId(S[ent], s.el.getAttribute('data-nota')), v = s.a.getAttribute('data-pasta'), k = { paginas: 'pai', modelos: 'category' }[ent] || 'pasta', d = {}; if (!it) return;
      nbGuarda(); d[k] = k === 'pasta' ? +v : v; if (String(it[k] || (k === 'pasta' ? 0 : '')) === String(d[k])) return;
      entPut(ent, it.id, d).then(function (n) { Object.assign(it, n); toast('Movido.'); renderView(); }, fail);
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.nb-lista .nb-it[data-ent], .nb-lista .arq-item'); if (!el || e.button > 0 || e.target.closest('button') || !$('.nb-lista [data-pasta]')) return;
      st = { el: el, x: e.clientX, y: e.clientY, toque: e.pointerType !== 'mouse' }; if (st.toque) st.t = setTimeout(pega, 380);
    });
    document.addEventListener('pointermove', function (e) {
      if (!st) return; if (st.on) { anda(e.clientX, e.clientY); return; }
      var m = Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y); if (st.toque) { if (m > 10) fim(false); } else if (m > 6) pega();
    });
    document.addEventListener('touchmove', function (e) { if (st && st.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', function () { fim(true); }); document.addEventListener('pointercancel', function () { fim(false); });
    document.addEventListener('contextmenu', function (e) { if (st) e.preventDefault(); });
    document.addEventListener('click', function (e) { if (solta) { e.preventDefault(); e.stopPropagation(); } }, true);
  })();
