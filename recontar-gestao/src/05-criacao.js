
  /* Prévia ao vivo das cores nas Configurações. */
  function liveUpdate(what) {
    if (what === 'cor' && UI.draft && UI.draft.s) {
      document.documentElement.style.setProperty('--brand', UI.draft.s.cor || '#04316A');
      document.documentElement.style.setProperty('--accent', UI.draft.s.cor2 || '#D33B76');
    }
  }

  /* ================================================================== */
  /* Banco de ganchos                                                     */
  /* ================================================================== */
  VIEWS.ganchos = function () {
    var f = UI.gf;
    var list = S.ganchos.filter(function (g) {
      return (!f.tipo || g.tipo === f.tipo) && (!f.fav || g.favorito) && (!f.busca || slugify(g.texto + ' ' + g.origem).indexOf(slugify(f.busca)) >= 0);
    });
    var groups = {};
    list.forEach(function (g) { (groups[g.tipo || 'Outros'] = groups[g.tipo || 'Outros'] || []).push(g); });
    var order = TIPOS_GANCHO.concat(['Outros']).filter(function (t) { return groups[t]; });
    var toolbar = '<div class="toolbar"><input class="search" type="search" placeholder="Buscar gancho…" data-filter="gf.busca" value="' + esc(f.busca) + '">' +
      sel('gf.tipo', TIPOS_GANCHO, f.tipo, 'Todos os tipos') +
      '<label class="toggle" style="cursor:pointer"><input type="checkbox" data-filter="gf.fav"' + (f.fav ? ' checked' : '') + ' style="accent-color:var(--brand)"> Só favoritos</label></div>';
    var intro = '<div class="alert info" style="margin-bottom:14px"><span class="ico"></span><div class="grow small">O gancho decide se a pessoa assiste. Escolha um, troque o que está entre [colchetes] e toque em <b>Usar</b> para criar um conteúdo com ele. Os mais usados sobem para o topo no editor.</div></div>';
    var body = toolbar + intro + (order.length ? '<div class="grid grid-2">' + order.map(function (t) {
      return '<section class="card"><div class="card-head"><h2>' + chip(t, TIPO_COR[t], true) + '</h2><span class="tiny muted">' + groups[t].length + '</span></div><div class="list">' +
        groups[t].map(function (g) {
          return '<div class="hook"><button class="star' + (g.favorito ? ' on' : '') + '" data-act="fav-hook" data-id="' + g.id + '" aria-label="Favorito">' + (g.favorito ? '★' : '☆') + '</button>' +
            '<div class="txt">' + esc(g.texto) + '<div class="src">' + esc(g.origem || '') + (g.usos ? ' · usado ' + g.usos + 'x' : '') + '</div></div>' +
            '<div class="btn-row" style="flex-wrap:nowrap"><button class="btn btn-sm btn-icon" data-act="copy" data-text="' + esc(g.texto) + '" aria-label="Copiar">' + icon('copy') + '</button>' +
            '<button class="btn btn-sm btn-icon" data-act="edit-hook" data-id="' + g.id + '" aria-label="Editar">' + icon('pen') + '</button>' +
            '<a class="btn btn-sm btn-primary" href="#/conteudo/novo?gancho=' + g.id + '">Usar</a></div></div>';
        }).join('') + '</div></section>';
    }).join('') + '</div>' : '<div class="empty"><div class="big"></div><p>Nenhum gancho encontrado.</p></div>');
    return { title: 'Banco de ganchos', actions: '<button class="btn btn-primary" data-act="edit-hook">' + icon('plus') + '<span class="hide-mobile">Novo gancho</span></button>', body: body };
  };
  ACT['fav-hook'] = function (el) {
    var g = byId(S.ganchos, el.getAttribute('data-id'));
    if (!g) return;
    saveItem('ganchos', Object.assign({}, g, { favorito: !g.favorito })).then(renderView, fail);
  };
  ACT['edit-hook'] = function (el) {
    var id = el.getAttribute('data-id');
    var g = id ? clone(byId(S.ganchos, id)) : { texto: '', tipo: 'Curiosidade', origem: 'Meus ganchos', favorito: false, usos: 0 };
    var prevDraft = UI.draft, prevKey = UI.draftKey;
    UI.draft = g; UI.draftKey = '~hook';
    var body = '<div class="form-grid" style="grid-template-columns:1fr">' + inputField('Gancho', 'texto', 'textarea', { rows: 3, placeholder: 'Use [colchetes] para as partes que mudam' }) +
      inputField('Tipo', 'tipo', 'select', { options: TIPOS_GANCHO, empty: false }) + inputField('Origem', 'origem', 'text', { placeholder: 'De onde veio a ideia' }) + '</div>';
    var foot = (id ? '<button class="btn btn-danger" data-act="del-hook" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="save-hook-sheet">Salvar</button>';
    openSheet(id ? 'Editar gancho' : 'Novo gancho', body, foot, function () { UI.draft = prevDraft; UI.draftKey = prevKey; });
  };
  ACT['save-hook-sheet'] = function () {
    var g = UI.draft;
    if (!String(g.texto || '').trim()) { toast('Escreva o gancho.', true); return; }
    saveItem('ganchos', g).then(function () { closeSheet(); toast('Gancho salvo.'); renderView(); }, fail);
  };
  ACT['del-hook'] = function (el) {
    if (!confirm('Excluir este gancho?')) return;
    deleteItem('ganchos', el.getAttribute('data-id')).then(function () { closeSheet(); renderView(); }, fail);
  };

