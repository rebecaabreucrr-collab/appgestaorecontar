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

  function viewArquivos() {
    var cur = UI.arq.pasta;
    if (cur && !arqPasta(cur)) cur = UI.arq.pasta = 0;
    var itens = arqFilhos(cur).sort(function (a, b) {
      if ((a.tipo === 'pasta') !== (b.tipo === 'pasta')) return a.tipo === 'pasta' ? -1 : 1;
      return String(a.titulo).localeCompare(String(b.titulo), 'pt-BR');
    });
    var trilha = '<nav class="arq-trilha"><button class="linkbtn" data-act="arq-ir" data-id="0">Referências</button>' + arqCaminho(cur).map(function (p) {
      return ' / <button class="linkbtn" data-act="arq-ir" data-id="' + p.id + '">' + esc(p.titulo) + '</button>';
    }).join('') + '</nav>';
    var botoes = '<div class="btn-row" style="margin:10px 0 14px"><a class="btn btn-sm btn-primary" href="#/referencia/novo?pasta=' + cur + '">' + icon('plus') + 'Link</a>' +
      '<button class="btn btn-sm" data-act="arq-pasta">' + icon('folder') + 'Nova pasta</button>' +
      '<label class="btn btn-sm">' + icon('upload') + 'Enviar arquivos<input type="file" multiple data-arq-up hidden></label>' +
      '<label class="btn btn-sm hide-desktop">' + icon('camera') + 'Tirar foto<input type="file" accept="image/*" capture="environment" data-arq-up hidden></label>' +
      '<span class="tiny muted arq-status"></span></div>';
    var grid = itens.length ? '<div class="arq-grid">' + itens.map(function (a) {
      var f = arr(a.anexos)[0];
      var thumb = a.tipo === 'pasta' ? '<span class="arq-ico">' + icon('folder') + '</span>' :
        arqEhImagem(a) ? '<img src="' + esc(anexoUrl(f)) + '" alt="" loading="lazy">' :
        '<span class="arq-ico">' + icon('file') + '<b>' + esc(((f && f.id) || '').split('.').pop().toUpperCase().slice(0, 4)) + '</b></span>';
      var sub = a.tipo === 'pasta' ? (arqFilhos(a.id).length + refsNa(a.id).length) + ' item(ns)' : (f && f.tam ? (f.tam > 1048576 ? (f.tam / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.ceil(f.tam / 1024) + ' KB') : '');
      var abrir = a.tipo === 'pasta' ? 'data-act="arq-ir" data-id="' + a.id + '"' : (f ? 'href="' + esc(anexoUrl(f)) + '" target="_blank" rel="noopener"' : '');
      return '<div class="arq-item">' + (a.tipo === 'pasta' ? '<button type="button" class="arq-open" ' + abrir + '>' : '<a class="arq-open" ' + abrir + '>') +
        '<span class="arq-thumb">' + thumb + '</span><span class="arq-nome">' + esc(a.titulo) + '</span><span class="tiny muted">' + esc(sub) + '</span>' + (a.tipo === 'pasta' ? '</button>' : '</a>') +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm arq-mais" data-act="arq-menu" data-id="' + a.id + '" aria-label="Opções">' + icon('dots') + '</button></div>';
    }).join('') + '</div>' : '';
    return { body: trilha + botoes + grid, vazio: !itens.length };
  }
  ACT['arq-ir'] = function (el) { UI.arq.pasta = +el.getAttribute('data-id') || 0; renderView(); };
  ACT['arq-pasta'] = function () {
    var nome = String(window.prompt('Nome da pasta:', '') || '').trim().slice(0, 120);
    if (!nome) return;
    saveItem('arquivos', { titulo: nome, tipo: 'pasta', pasta: UI.arq.pasta, anexos: [] }).then(function () { renderView(); }, fail);
  };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute('data-arq-up')) return;
    var files = Array.prototype.slice.call(el.files || []), pasta = UI.arq.pasta;
    el.value = '';
    if (!files.length) return;
    var st = $('.arq-status'), feitos = 0;
    var msg = function () { if (st) st.textContent = 'Enviando ' + (feitos + 1) + ' de ' + files.length + '…'; };
    msg();
    files.reduce(function (p, f) {
      return p.then(function () {
        return uploadOne(f).then(function (a) {
          return saveItem('arquivos', { titulo: a.nome || f.name, tipo: 'arquivo', pasta: pasta, anexos: [a] });
        }).then(function () { feitos++; msg(); renderView(); });
      });
    }, Promise.resolve()).then(function () { toast(files.length > 1 ? files.length + ' arquivos enviados.' : 'Arquivo enviado.'); renderView(); },
      function (err) { fail(err); renderView(); });
  });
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
      }).join('') + '</select></div></div>' +
      (a.tipo !== 'pasta' && arr(a.anexos)[0] ? '<div class="btn-row" style="margin-top:12px"><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0])) + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir</a><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0], true)) + '" download>' + icon('download') + 'Baixar</a></div>' : '');
    openSheet(a.tipo === 'pasta' ? 'Pasta' : 'Arquivo', body, '<button class="btn btn-danger" data-act="arq-del" data-id="' + a.id + '" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="arq-salvar" data-id="' + a.id + '">Salvar</button>');
  };
  ACT['arq-salvar'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    var nome = String(($('#arq-nome') || {}).value || '').trim();
    if (!a || !nome) { toast('Dê um nome.', true); return; }
    saveItem('arquivos', Object.assign({}, a, { titulo: nome.slice(0, 120), pasta: +($('#arq-dest') || {}).value || 0 })).then(function () { closeSheet(); renderView(); }, fail);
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
      .then(function () { closeSheet(); toast('Excluído.'); renderView(); }, fail);
  };

  /* ================================================================== */
  /* Etiquetas: tocar abre nome + cor                                     */
  /* ================================================================== */
  ACT['tag-open'] = function (el) {
    var g = el.getAttribute('data-g'), i = +el.getAttribute('data-i'), t = UI.draft.tags[g][i];
    var temCor = !!COR_MAPS[g];
    UI.tagEd = { g: g, i: i, cor: temCor ? tagCor(g, t) : '' };
    var body = '<div class="field"><label for="tag-nome-ed">Nome</label><input id="tag-nome-ed" type="text" value="' + esc(t) + '" maxlength="60"></div>' +
      (temCor ? '<div class="field" style="margin-top:14px"><label for="tag-cor-ed">Cor</label><div class="cor-linha"><input type="color" id="tag-cor-ed" class="cor-pick cor-pick-g" value="' + corHex(UI.tagEd.cor) + '"><span class="tiny muted">Toque no quadrado para abrir a paleta de cores.</span></div></div>' : '');
    openSheet('Editar etiqueta', body, '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="tag-ok">Aplicar</button>');
  };
  ACT['tag-cor-pick'] = function (el) {
    UI.tagEd.cor = el.getAttribute('data-c');
    $all('.cor-escolha [data-act=tag-cor-pick]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
  };
  ACT['tag-ok'] = function () {
    var e = UI.tagEd, L = UI.draft.tags[e.g], old = L[e.i];
    var v = tagNorm(e.g, ($('#tag-nome-ed') || {}).value);
    if (!v) { toast('Escreva o nome.', true); return; }
    if (v !== old && L.indexOf(v) >= 0) { toast('Já existe uma etiqueta com esse nome.', true); return; }
    UI.draft.c.cores[e.g] = UI.draft.c.cores[e.g] || {};
    if (v !== old) {
      UI.draft.ren.push({ g: e.g, de: old, para: v });
      delete UI.draft.c.cores[e.g][old];
      if (e.g === 'linhas' && UI.draft.s.mix[old] != null) { UI.draft.s.mix[v] = UI.draft.s.mix[old]; delete UI.draft.s.mix[old]; }
      L[e.i] = v;
    }
    var pick = $('#tag-cor-ed');
    if (pick) UI.draft.c.cores[e.g][v] = pick.value;
    closeSheet(); markDirty(); renderView();
    toast('Toque em Salvar configurações para guardar.');
  };
