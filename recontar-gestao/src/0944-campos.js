  /* ================================================================== */
  /* Campos em menu suspenso (Planejamento e notas da Biblioteca):        */
  /* tocar no nome edita ou tira; + cria; segurar e arrastar muda a ordem */
  /* ================================================================== */
  var CP_PLANO = [{ k: 'plataformas', t: 'Plataformas', l: 'ct.plataformas', m: 1 }, { k: 'perfis', t: 'Perfil do Instagram', l: 'ct.perfis', m: 1 }, { k: 'formatos', t: 'Formato', l: 'ct.formatos', m: 1 }, { k: 'ig_tipo', t: 'No Instagram', l: 'ct.ig', cheio: 1 },
    { k: 'linha_editorial', t: 'Linha editorial', l: 'ct.linha_editorial' }, { k: 'objetivos', t: 'Objetivo', l: 'ct.objetivos', m: 1 }, { k: 'referencia_url', t: 'Referência', l: 'ct.ref', link: 1 }];
  var CP_NOTA = [{ k: 'link', t: 'Link', l: 'ref.link', link: 1 }, { k: 'criador', t: 'Perfil', l: 'ref.perfil' }, { k: 'tags', t: 'O que gostei', l: 'ref.gostei', m: 1 }, { k: 'ideia_adaptada', t: 'Como adaptar', l: 'ref.adapt' }];
  /** id: onde ficam salvos ("conteudos.plano"); alvo(k): atributos do menu; it: o item. */
  function camposTela(id, def, it, alvo) {
    var ent = id.split('.')[0], ex = it.extras && !Array.isArray(it.extras) ? it.extras : {};
    return '<div class="form-grid plan-grid campos" data-sort="tab:' + id + '" data-sort-axis="grade">' + tabCols(id, def).map(function (c, i) {
      var u = c.link && it[c.k];
      return '<div class="field" data-sort-item><span class="campo-cab"><button type="button" class="campo-rot" data-act="campo-ed" data-tab="' + id + '" data-i="' + i + '" title="Editar">' + esc(c.t) + '</button>' +
        (c.link ? '<a class="ref-ir" href="' + esc(u || '#') + '" target="_blank" rel="noopener"' + (u ? '' : ' hidden') + '>Abrir</a>' : '') + '</span>' +
        (c.extra ? ddBtn('x.' + ent + '.' + c.k, ex[c.k] || '', false, alvo('extras') + ' data-x="' + esc(c.k) + '"') : ddBtn(c.l, it[c.k] || (c.cheio ? 'normal' : ''), !!c.m, alvo(c.k) + (c.cheio ? ' data-cheio="1"' : ''))) + '</div>';
    }).join('') + '<button type="button" class="campo-mais" data-act="campo-mais" data-tab="' + id + '" aria-label="Novo campo" title="Novo campo">' + icon('plus') + '</button></div>';
  }
  function camposSalva(id, cols, msg) { nbGuarda(); return tabSalvar(id, cols, msg); }
  ACT['campo-ed'] = function (el) {
    var c = el.closest('.campo-cab'); c.classList.add('campo-abre'); c.setAttribute('data-tab', el.getAttribute('data-tab')); c.setAttribute('data-i', el.getAttribute('data-i'));
    c.innerHTML = '<input type="text" maxlength="60" aria-label="Nome do campo" value="' + esc(el.textContent) + '"><button type="button" data-act="campo-tira" aria-label="Excluir campo" title="Excluir campo">' + icon('trash') + '</button>';
    $('input', c).focus(); $('input', c).select();
  };
  ACT['campo-tira'] = function (el) {
    var c = el.closest('.campo-cab'), id = c.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), i = +c.getAttribute('data-i');
    if (cols.length < 2) { toast('Precisa ficar pelo menos um campo.', true); return; }
    if (!confirm('Excluir o campo “' + cols[i].t + '”? Ele sai de todos.')) return;
    c.removeAttribute('data-tab'); cols.splice(i, 1); camposSalva(id, cols, 'Campo excluído.');
  };
  ACT['campo-mais'] = function (el) {
    var id = el.getAttribute('data-tab'), tem = tabCols(id, TAB_DEFS[id]).map(function (c) { return c.k; }), d = document.createElement('div');
    d.className = 'field'; d.innerHTML = '<div class="campo-cab campo-abre campo-novo" data-tab="' + id + '"><input type="text" maxlength="60" placeholder="Nome do campo" aria-label="Nome do campo"></div><div class="chips">' +
      TAB_DEFS[id].filter(function (c) { return tem.indexOf(c.k) < 0; }).map(function (c) { return '<button type="button" class="toggle" data-act="campo-volta" data-tab="' + id + '" data-k="' + c.k + '">' + icon('plus') + esc(c.t) + '</button>'; }).join('') + '</div>';
    el.before(d); el.hidden = true; $('input', d).focus();
  };
  ACT['campo-volta'] = function (el) {
    var id = el.getAttribute('data-tab'), d = TAB_DEFS[id].filter(function (c) { return c.k === el.getAttribute('data-k'); })[0]; $('.campo-novo').removeAttribute('data-tab');
    camposSalva(id, tabCols(id, TAB_DEFS[id]).concat([d]), 'Campo de volta.');
  };
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-act="campo-tira"], [data-act="campo-volta"]')) e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    if (!e.target.closest || !e.target.closest('.campo-abre')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.target.value = ''; e.target.blur(); }
  }, true);
  document.addEventListener('focusout', function (e) {
    var c = e.target.closest && e.target.closest('.campo-abre'), id = c && c.getAttribute('data-tab'); if (!id || e.target.tagName !== 'INPUT') return;
    c.removeAttribute('data-tab');
    var cols = tabCols(id, TAB_DEFS[id]), i = c.getAttribute('data-i'), t = e.target.value.replace(/\s+/g, ' ').trim();
    if (!t || (i !== null && cols[+i].t === t)) { setTimeout(renderView, 0); return; }
    if (i === null) cols.push({ k: 'x' + Date.now().toString(36), t: t, extra: true }); else cols[+i].t = t;
    camposSalva(id, cols, i === null ? 'Campo criado.' : 'Nome mudado.');
  });

  /* ---------- foto ou arquivo dentro do texto ---------- */
  function arqNotaUrl(id) { var u = CFG.api + 'arquivo/' + encodeURIComponent(id); return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_wpnonce=' + encodeURIComponent(CFG.nonce); }
  function arqNotaHTML(foto, nome, id) {
    return foto ? '<img class="nb-foto" data-arq="' + id + '" src="' + esc(arqNotaUrl(id)) + '" alt="' + nome + '">' : '<a class="nb-arq" data-arq="' + id + '" href="' + esc(arqNotaUrl(id)) + '" target="_blank" rel="noopener" contenteditable="false">' + nome + '</a>';
  }
  function arqNotaPoe(files) {
    files = [].slice.call(files || []); var ed = edRoot(), el = edAtual() || (ed && ed.lastElementChild), n = 0; if (!files.length || !ed || !el) return;
    var tb = function (x) { return x && x.getAttribute('data-t') === 'tb'; }; while (tb(el) && tb(el.nextElementSibling)) el = el.nextElementSibling;
    toast('Enviando…');
    files.reduce(function (p, f) {
      return p.then(function () { return uploadOne(f, false, 'arquivo'); }).then(function (a) {
        if (!document.contains(el)) throw new Error('A nota foi fechada antes de o arquivo terminar de subir.');
        var nome = String(a.nome || 'Arquivo').replace(/[\[\]()|*^~=+<>]/g, ' ').replace(/\s+/g, ' ').trim() || 'Arquivo', d = document.createElement('div');
        d.innerHTML = edBloco((/^image\//.test(a.tipo) ? '!' : '') + '[' + nome + '](arquivo:' + a.id + ')'); var novo = d.firstChild; el.after(novo);
        if (!el.textContent.trim() && !$('img', el) && el.getAttribute('data-t') === 'p') el.remove();
        el = novo; n++;
      });
    }, Promise.resolve()).catch(fail).then(function () {
      if (!n || !document.contains(el)) return;
      if (!el.nextElementSibling) el.insertAdjacentHTML('afterend', edBloco(''));
      ED_AT = ed; edNumeros(); edCursor(el.nextElementSibling); edMudou(); toast(n > 1 ? n + ' arquivos no texto.' : 'Arquivo no texto.');
    });
  }
  ED_FAZ.arq = function () {
    var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.hidden = true; i.className = 'arq-nota-in'; document.body.appendChild(i);
    i.onchange = function () { arqNotaPoe(i.files); i.remove(); }; i.oncancel = function () { i.remove(); }; i.click();
  };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.nb-ed [data-arq]'); if (a) { e.preventDefault(); window.open(arqNotaUrl(a.getAttribute('data-arq')), '_blank', 'noopener'); } });

  /* ================================================================== */
  /* Marketing > Visão geral: Ideias, Em produção e Pronto                */
  /* ================================================================== */
  UI.mk = { novo: '', tudo: {} };
  function mkCols() {
    var pr = ETAPAS.indexOf('Pronto'), g = etapaProducao(), col = { ideias: [], prod: [], pronto: [] };
    S.conteudos.forEach(function (c) { if (c.etapa === 'Postado') return; col[emProducao(c) ? 'prod' : pr >= 0 && ETAPAS.indexOf(c.etapa) >= pr ? 'pronto' : 'ideias'].push(c); });
    return [['ideias', 'Ideias', 'Ideia'], ['prod', 'Em produção', ETAPAS[g]], ['pronto', 'Pronto', 'Pronto']].map(function (x) {
      return { k: x[0], t: x[1], etapa: x[2], l: col[x[0]].sort(function (a, b) { return String(b.updated_at || '').localeCompare(String(a.updated_at || '')) || b.id - a.id; }) };
    });
  }
  VIEWS.marketing = function () {
    return { title: 'Marketing · Visão geral', wide: true, mount: function (root) { var i = $('.mk-novo', root); if (i) i.focus(); },
      body: '<div class="mk">' + mkCols().map(function (c) {
        var l = UI.mk.tudo[c.k] ? c.l : c.l.slice(0, 10);
        return '<section class="card mk-col" data-k="' + c.k + '"><div class="mk-cab"><b>' + c.l.length + '</b><h2>' + c.t + '</h2><button type="button" class="btn btn-primary btn-icon" data-act="mk-mais" data-k="' + c.k + '" aria-label="Adicionar em ' + c.t + '" title="Adicionar">' + icon('plus') + '</button></div>' +
          (UI.mk.novo === c.k ? '<input type="text" class="mk-novo" data-etapa="' + esc(c.etapa) + '" maxlength="200" placeholder="Título" aria-label="Título">' : '') +
          l.map(function (x) {
            return '<div class="mk-l"><button type="button" class="mk-t" data-act="ct-abrir" data-id="' + x.id + '"><span>' + esc(x.titulo || 'Sem título') + '</span>' + (x.etapa !== c.etapa || x.data_planejada ? '<small>' + [x.etapa !== c.etapa ? etapaNome(x.etapa) : '', x.data_planejada ? fmtDate(x.data_planejada) : ''].filter(Boolean).map(esc).join(' · ') + '</small>' : '') + '</button>' +
              '<button type="button" class="mk-x" data-act="mk-tira" data-id="' + x.id + '" aria-label="Excluir" title="Excluir">' + icon('trash') + '</button></div>';
          }).join('') + (c.l.length > l.length ? '<button type="button" class="linkbtn mk-tudo" data-act="mk-tudo" data-k="' + c.k + '">Ver todos</button>' : '') + '</section>';
      }).join('') + '</div>' };
  };
  ACT['mk-mais'] = function (el) { UI.mk.novo = el.getAttribute('data-k'); renderView(); };
  ACT['mk-tudo'] = function (el) { UI.mk.tudo[el.getAttribute('data-k')] = 1; renderView(); };
  ACT['mk-tira'] = function (el) {
    var c = byId(S.conteudos, el.getAttribute('data-id')); if (!c || !confirm('Excluir “' + trunc(c.titulo || 'Sem título', 60) + '”?')) return;
    deleteItem('conteudos', c.id).then(function () { gInvalidate(); toast('Excluído.'); renderView(); }, fail);
  };
  document.addEventListener('keydown', function (e) {
    if (!e.target.classList || !e.target.classList.contains('mk-novo')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape') { e.target.value = ''; e.target.blur(); }
  });
  document.addEventListener('focusout', function (e) {
    var i = e.target; if (!i.classList || !i.classList.contains('mk-novo') || !UI.mk.novo) return;
    var t = i.value.trim(); UI.mk.novo = '';
    if (!t) { setTimeout(function () { i.remove(); }, 0); return; }
    saveItem('conteudos', newConteudo({ titulo: t, etapa: i.getAttribute('data-etapa') })).then(function () { renderView(); }, fail);
  });
  window.addEventListener('hashchange', function () { UI.mk.novo = ''; });
