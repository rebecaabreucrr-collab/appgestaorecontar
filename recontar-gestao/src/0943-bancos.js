  /* ================================================================== */
  /* Bancos de textos (ganchos e CTAs), textos do Conteúdo em bloco de    */
  /* notas e a parte Script do CRM.                                       */
  /* ================================================================== */

  /* ---------- opções dos menus suspensos ---------- */
  function semRepetir(l) { var v = {}; return l.filter(function (x) { x = String(x || '').trim(); if (!x || v[x]) return false; return (v[x] = 1); }); }
  function opcCores(l) { return l.map(function (t, i) { return { t: t, c: CORES[i % CORES.length] }; }); }
  function linkCurto(u) { return trunc(String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, ''), 44); }
  function linkNorm(u) { u = String(u || '').trim(); return !u ? '' : /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^[a-z]+:\/*/i, ''); }
  // Links: a lista é o que já foi usado nas referências; escrever um novo já escolhe.
  function listaLinks(extra) {
    return { uso: true, get: function () { return semRepetir((extra ? extra() : []).concat(S.referencias.map(function (r) { return r.link; }))).map(function (u) { return { t: u, c: 'gray' }; }); }, set: function () { return Promise.resolve(); },
      criar: function (nome, el, ok) { var u = linkNorm(nome); if (!/^https?:\/\/[^\s.]+\.\S+$/.test(u)) { toast('Esse link não parece certo.', true); return; } ok(u); } };
  }
  OPC_ADAPT['ref.link'] = listaLinks();
  OPC_ADAPT['ct.ref'] = listaLinks(function () { return [UI.draft && UI.draft.referencia_url]; });
  OPC_NOME['ref.link'] = linkCurto;
  OPC_NOME['ct.ref'] = function (u) { var r = S.referencias.filter(function (x) { return x.link === u; })[0]; return r && String(r.titulo || '').trim() ? trunc(r.titulo, 44) : linkCurto(u); };
  OPC_PADRAO['ref.perfil'] = function () { return opcCores(semRepetir(S.referencias.map(function (r) { return r.criador; }))); };
  OPC_PADRAO['ref.adapt'] = function () { return opcCores(semRepetir(['Usar o mesmo gancho', 'Usar o mesmo formato', 'Trazer para a contabilidade', 'Contar com um caso real'].concat(S.referencias.map(function (r) { var t = String(r.ideia_adaptada || '').trim(); return t.length <= 120 && t.indexOf('\n') < 0 ? t : ''; })))); };
  OPC_ADAPT['gc.tipo'] = etiquetaAdapt('tipos_gancho', function () { return TIPOS_GANCHO; }, function () { return TIPO_COR; });
  OPC_ADAPT['ct.hashtags'] = { get: function () { return hashtagList().map(function (t) { return { t: t, c: 'gray' }; }); }, set: function (l) {
    return api('POST', 'settings', { hashtags: l.map(function (o) { return o.t; }) }).then(function (st) { S.settings = st; applyCustom(); }, fail);
  } };
  listaFixa('ct.ig', [['normal', 'Postado normal'], ['teste', 'Reels de teste']]);
  OPC_PADRAO['crm.seg'] = function () { return opcCores(semRepetir(['Geral'].concat(S.modelos.map(function (m) { return m.segment; }).sort(function (a, b) { return String(a).localeCompare(String(b), 'pt-BR'); })))); };
  OPC_PADRAO['crm.tipo'] = function () { return opcCores(semRepetir(['Primeiro contato', 'Follow-up', 'Diagnóstico', 'Pós-reunião', 'Proposta', 'Objeção', 'Reativação', 'Indicação', 'Outro'].concat(S.modelos.map(function (m) { return m.category; })))); };
  OPC_PADRAO['crm.canal'] = function () { return opcCores(semRepetir(['WhatsApp', 'Instagram', 'E-mail', 'Telefone / roteiro', 'Outro'].concat(S.modelos.map(function (m) { return m.channel; })))); };

  // Como o nome novo entra na lista, e até que tamanho.
  OPC_NORM['ct.perfis'] = function (v) { v = v.replace(/\s/g, ''); return v.charAt(0) === '@' ? v : '@' + v; };
  OPC_NORM['ct.hashtags'] = function (v) { return '#' + v.replace(/[^\wÀ-ÿ]/g, ''); };
  OPC_NORM['ref.link'] = OPC_NORM['ct.ref'] = linkNorm;
  Object.assign(OPC_MAX, { 'ref.link': 500, 'ct.ref': 500, 'ref.adapt': 280, 'ref.perfil': 120 });

  // Mudou o nome de uma opção: o que já usa acompanha.
  Object.assign(NOMEAR, {
    'ref.link': ['referencias', 'link'], 'ref.perfil': ['referencias', 'criador'], 'ref.adapt': ['referencias', 'ideia_adaptada'], 'ref.gostei': ['referencias', 'tags'], 'gc.tipo': ['ganchos', 'tipo'],
    'ct.plataformas': ['conteudos', 'plataformas'], 'ct.formatos': ['conteudos', 'formatos'], 'ct.linha_editorial': ['conteudos', 'linha_editorial'], 'ct.objetivos': ['conteudos', 'objetivos'], 'ct.perfis': ['conteudos', 'perfis'], 'ct.ref': ['conteudos', 'referencia_url'], 'ct.hashtags': ['', ''],
    'crm.seg': ['modelos', 'segment'], 'crm.tipo': ['modelos', 'category'], 'crm.canal': ['modelos', 'channel']
  });
  function nomearUsos(lista, de, para) {
    var ent = NOMEAR[lista][0], k = NOMEAR[lista][1], jobs = [];
    if (!ent) return Promise.resolve(0);
    var troca = function (v) { return Array.isArray(v) ? (v.indexOf(de) >= 0 ? v.map(function (x) { return x === de ? para : x; }) : null) : v === de ? para : null; };
    var x = NOMEAR[lista][2]; if (x) troca = function (e) { return e && e[x] === de ? (function (o) { o[x] = para; return o; })(Object.assign({}, e)) : null; };
    S[ent].forEach(function (it) { var v = troca(it[k]); if (v !== null) jobs.push(function () { var d = {}; d[k] = v; return entPut(ent, it.id, d).then(function (s) { it[k] = s[k]; }); }); });
    var d = UI.draft; if (ent === 'conteudos' && d && /^(c:|~)/.test(UI.draftKey || '') && troca(d[k]) !== null) d[k] = troca(d[k]);
    if (lista === 'ct.objetivos') { var b = ctaBanco(); if (b.some(function (x) { return x.g === de; })) ctaSalva(b.map(function (x) { return x.g === de ? { t: x.t, g: para, f: x.f } : x; })); }
    if (lista === 'ct.linha_editorial' && S.settings.mix && S.settings.mix[de] != null) { var mx = Object.assign({}, S.settings.mix); mx[para] = mx[de]; delete mx[de]; jobs.push(function () { return api('POST', 'settings', { mix: mx }).then(function (st) { S.settings = st; }); }); }
    return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return jobs.length; });
  }

  /* ---------- banco de CTAs: textos com objetivo, na ordem da equipe ---------- */
  var CTA_PEND = 0, CTA_FILA = Promise.resolve(), CTA_ULT = null;
  function ctaBanco() {
    if (CTA_ULT) return CTA_ULT;
    var s = S.settings.custom && S.settings.custom.opcoes && S.settings.custom.opcoes['ct.cta'];
    if (Array.isArray(s)) return s;
    var out = [], v = {}; Object.keys(CTAS).forEach(function (o) { arr(CTAS[o]).forEach(function (t) { t = String(t).trim(); if (t && !v[t]) { v[t] = 1; out.push({ t: t, g: o }); } }); });
    return out;
  }
  function ctaSalva(novo) {
    var antes = ctaBanco(), limpa = function (l) { return l.map(function (x) { return { t: x.t, g: x.g || '', f: x.f ? 1 : 0 }; }); };
    CTA_ULT = novo; CTA_PEND++;
    CTA_FILA = CTA_FILA.then(function () { return salvarCustom('opcoes', 'ct.cta', limpa(novo), limpa(antes)); }).catch(fail).then(function () { if (!--CTA_PEND) CTA_ULT = null; });
    return CTA_FILA;
  }

  /* ---------- a tela dos bancos: escrever no lugar, tipo no menu suspenso, tirar no × ---------- */
  UI.ctaf = { tipo: '', fav: false, busca: '' };
  var BN = {
    ganchos: { f: 'gf', lista: 'gc.tipo', nome: 'Novo gancho', ph: 'Escreva o gancho', itens: function () { return S.ganchos.map(function (g) { return { id: g.id, texto: g.texto, tipo: g.tipo, fav: g.favorito, usos: g.usos || 0 }; }); },
      dd: function (x) { return ddBtn('gc.tipo', x.tipo, false, 'data-ent="ganchos" data-id="' + x.id + '" data-k="tipo"'); }, tipos: function () { return TIPOS_GANCHO; },
      poe: function (id, d) { var g = byId(S.ganchos, id); if (!g) return Promise.resolve(); if (d.texto !== undefined) g.texto = d.texto; if (d.fav !== undefined) d = { favorito: d.fav }; Object.assign(g, d); return api('PUT', 'ganchos/' + g.id, d).catch(fail); },
      cria: function (t, tipo) { return saveItem('ganchos', { texto: t, tipo: tipo, origem: 'Meus ganchos', favorito: false, usos: 0 }); },
      tira: function (id) { return deleteItem('ganchos', id); } },
    ctas: { f: 'ctaf', lista: 'ct.objetivos', nome: 'Nova CTA', ph: 'Escreva a chamada para ação', itens: function () { return ctaBanco().map(function (x, i) { return { id: i, texto: x.t, tipo: x.g, fav: !!x.f, usos: 0 }; }); },
      dd: function (x) { return ddBtn('ct.objetivos', x.tipo, false, 'data-alvo="cta" data-id="' + x.id + '" data-k="g"'); }, tipos: function () { return OBJETIVOS; },
      poe: function (id, d) { return ctaSalva(ctaBanco().map(function (x, i) { return i !== +id ? x : { t: d.texto !== undefined ? d.texto : x.t, g: d.tipo !== undefined ? d.tipo : x.g, f: d.fav !== undefined ? d.fav : x.f }; })); },
      cria: function (t, tipo) { return ctaSalva([{ t: t, g: tipo }].concat(ctaBanco())); },
      tira: function (id) { return ctaSalva(ctaBanco().filter(function (x, i) { return i !== +id; })); } }
  };
  DD_ALVO.cta = { item: function (id) { return Object.assign({}, ctaBanco()[+id], { _i: +id }); }, mudou: function (it, k, v) { BN.ctas.poe(it._i, { tipo: v }); } };
  function bnTem(k, t, menos) { t = slugify(String(t).trim()); return BN[k].itens().some(function (x) { return x.id !== menos && slugify(x.texto.trim()) === t; }); }
  function bnOrdem(k) { var t = BN[k].tipos(); return BN[k].itens().sort(function (a, b) { var x = t.indexOf(a.tipo), y = t.indexOf(b.tipo); return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }); }
  function bnLinha(k, x) {
    return '<div class="bn-l" data-bn="' + k + '" data-id="' + x.id + '"><button type="button" class="star' + (x.fav ? ' on' : '') + '" data-act="bn-fav" aria-label="Favorito" aria-pressed="' + !!x.fav + '">' + (x.fav ? '★' : '☆') + '</button>' +
      '<textarea rows="1" maxlength="290" aria-label="Texto">' + esc(x.texto) + '</textarea>' + BN[k].dd(x) + '<button type="button" class="dd-tira" data-act="bn-tira" aria-label="Tirar">' + icon('x') + '</button></div>';
  }
  function bnTela(k) {
    var B = BN[k], f = UI[B.f], q = slugify(f.busca);
    var l = bnOrdem(k).filter(function (x) { return (!f.tipo || x.tipo === f.tipo) && (!f.fav || x.fav) && (!q || slugify(x.texto).indexOf(q) >= 0); });
    return { actions: '', mount: function (root) { $all('.bn-l textarea', root).forEach(autoGrow); var n = $('.bn-novo textarea', root); if (n) n.focus(); },
      body: '<div class="vista-bar bn-bar"><input class="search" type="search" placeholder="Buscar" aria-label="Buscar" data-filter="' + B.f + '.busca" value="' + esc(f.busca) + '">' + ddFiltro(B.lista, 'Tipo', B.f, 'tipo', 'Todos') +
        '<button type="button" class="btn btn-icon bn-so" data-act="bn-so" data-k="' + k + '" aria-pressed="' + !!f.fav + '" aria-label="Só favoritos" title="Só favoritos">' + (f.fav ? '★' : '☆') + '</button>' +
        '<button type="button" class="btn btn-primary btn-icon" data-act="bn-nova" data-k="' + k + '" aria-label="' + B.nome + '" title="' + B.nome + '">' + icon('plus') + '</button></div>' +
        '<section class="card bn">' + (UI.bnNovo === k ? '<div class="bn-l bn-novo" data-bn="' + k + '"><span class="star">☆</span><textarea rows="1" maxlength="290" placeholder="' + B.ph + '" aria-label="' + B.nome + '"></textarea></div>' : '') +
        (l.map(function (x) { return bnLinha(k, x); }).join('') || (UI.bnNovo === k ? '' : '<div class="empty">Nada por aqui.</div>')) + '</section>' };
  }
  ACT['bn-so'] = function (el) { var f = UI[BN[el.getAttribute('data-k')].f]; f.fav = !f.fav; renderView(); };
  ACT['bn-nova'] = function (el) { UI.bnNovo = el.getAttribute('data-k'); renderView(); };
  ACT['bn-fav'] = function (el) {
    var l = el.closest('.bn-l'), on = !el.classList.contains('on'); bnGuarda();
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); el.textContent = on ? '★' : '☆'; BN[l.getAttribute('data-bn')].poe(l.getAttribute('data-id'), { fav: on });
  };
  ACT['bn-tira'] = function (el) {
    var l = el.closest('.bn-l'), k = l.getAttribute('data-bn'); if (!confirm('Tirar “' + trunc($('textarea', l).value, 60) + '” do banco?')) return;
    clearTimeout(BNP.t); BNP.d = null; BN[k].tira(l.getAttribute('data-id')).then(renderView, fail); if (k === 'ctas') renderView();
  };
  var BNP = { d: null, t: 0 };
  function bnGuarda() { clearTimeout(BNP.t); var p = BNP.d; BNP.d = null; return p ? BN[p.k].poe(p.id, { texto: p.x }) : Promise.resolve(); }
  document.addEventListener('input', function (e) {
    var l = e.target.closest && e.target.closest('.bn-l'); if (!l || e.target.tagName !== 'TEXTAREA') return;
    autoGrow(e.target); if (l.classList.contains('bn-novo')) return;
    var k = l.getAttribute('data-bn'), id = l.getAttribute('data-id'), x = e.target.value.trim(); if (BNP.d && (BNP.d.id !== id || BNP.d.k !== k)) bnGuarda();
    clearTimeout(BNP.t); BNP.d = x ? { k: k, id: id, x: x } : null; if (x) BNP.t = setTimeout(bnGuarda, 900);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest && e.target.closest('.bn-l')) { if (e.target.tagName === 'TEXTAREA') { e.preventDefault(); e.target.blur(); } } });
  document.addEventListener('focusout', function (e) {
    var l = e.target.closest && e.target.closest('.bn-l'); if (!l || e.target.tagName !== 'TEXTAREA') return;
    var k = l.getAttribute('data-bn'), x = e.target.value.trim();
    if (!l.classList.contains('bn-novo')) {
      if (x) { bnGuarda(); return; }
      BNP.d = null; var it = BN[k].itens().filter(function (y) { return String(y.id) === l.getAttribute('data-id'); })[0]; e.target.value = it ? it.texto : ''; autoGrow(e.target); return;
    }
    if (!UI.bnNovo) return; UI.bnNovo = '';
    if (!x) { setTimeout(function () { l.remove(); }, 0); return; }
    if (bnTem(k, x)) { toast('Já está no banco.'); setTimeout(renderView, 0); return; }
    BN[k].cria(x, UI[BN[k].f].tipo || BN[k].tipos()[0]).then(function () { renderView(); }, fail);
  });
  window.addEventListener('hashchange', function () { UI.bnNovo = ''; bnGuarda(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') bnGuarda(); });

  /* ---------- gancho e chamada para ação no Conteúdo: escolhe do banco ou escreve ---------- */
  var CX = { gancho: 'ganchos', cta: 'ctas' };
  function cbxCampo(k, rot, ph) {
    return '<div class="field full cbx" data-cbx="' + k + '"><label class="field-label" for="f-' + k + '">' + rot + '</label><div class="cbx-c"><textarea id="f-' + k + '" rows="1" data-bind="' + k + '" placeholder="' + ph + '">' + esc(UI.draft[k] || '') + '</textarea>' +
      '<button type="button" data-act="cbx" aria-label="Abrir o banco">' + icon('down') + '</button></div></div>';
  }
  function cbxFecha() { $all('.cbx-pop').forEach(function (p) { p.remove(); }); }
  function cbxAbre(c, tudo) {
    var k = c.getAttribute('data-cbx'), b = CX[k], v = $('textarea', c).value.trim(), q = slugify(v), no = bnTem(b, v), pop = $('.cbx-pop', c), l = bnOrdem(b);
    if (k === 'cta') { var ob = arr(UI.draft.objetivos); l.sort(function (x, y) { return (ob.indexOf(y.tipo) >= 0 ? 1 : 0) - (ob.indexOf(x.tipo) >= 0 ? 1 : 0); }); }
    if (q && !tudo && !no) l = l.filter(function (x) { return slugify(x.texto).indexOf(q) >= 0; });
    if (!l.length && !v) { cbxFecha(); return; }
    if (!pop) { cbxFecha(); pop = document.createElement('div'); pop.className = 'cbx-pop'; c.appendChild(pop); }
    pop.innerHTML = (l.length ? '<div class="cbx-l">' + l.map(function (x) { return '<button type="button" class="cbx-op' + (x.texto.trim() === v ? ' on' : '') + '" data-act="cbx-usa" data-id="' + x.id + '"><span>' + esc(x.texto) + '</span>' + (x.tipo ? chip(x.tipo, opcCor(BN[b].lista, x.tipo)) : '') + '</button>'; }).join('') + '</div>' : '') +
      (v && !no ? '<button type="button" class="dd-criar" data-act="cbx-add">' + icon('plus') + 'Adicionar no banco</button>' : '');
    if (!pop.innerHTML) cbxFecha();
  }
  ACT.cbx = function (el) { var c = el.closest('.cbx'); if ($('.cbx-pop', c)) cbxFecha(); else cbxAbre(c, true); };
  ACT['cbx-usa'] = function (el) {
    var c = el.closest('.cbx'), k = c.getAttribute('data-cbx'), id = el.getAttribute('data-id'), x = BN[CX[k]].itens().filter(function (y) { return String(y.id) === id; })[0], t = $('textarea', c); if (!x) return;
    t.value = x.texto; if (k === 'gancho') UI.draft._ganchoId = x.id;
    t.dispatchEvent(new Event('input', { bubbles: true })); cbxFecha();
  };
  ACT['cbx-add'] = function (el) {
    var c = el.closest('.cbx'), k = c.getAttribute('data-cbx'), b = CX[k], v = $('textarea', c).value.trim().slice(0, 290); if (!v) return;
    var tp = BN[b].tipos(), g = k === 'cta' ? arr(UI.draft.objetivos)[0] || tp[0] : tp[0];
    cbxFecha(); BN[b].cria(v, g).then(function () { toast('Está no banco.'); }, fail);
  };
  document.addEventListener('focusin', function (e) { var c = e.target.closest && e.target.closest('.cbx'); if (c && e.target.tagName === 'TEXTAREA') cbxAbre(c); else if (!c) cbxFecha(); });
  document.addEventListener('input', function (e) { var c = e.target.closest && e.target.closest('.cbx'); if (c) { autoGrow(e.target); cbxAbre(c); } });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.cbx-pop, .cbx-c > button, .ed-cab')) e.preventDefault(); });
  document.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('.cbx'))) cbxFecha(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('.cbx-pop')) { e.stopPropagation(); cbxFecha(); } }, true);

  /* ---------- textos do Conteúdo em bloco de notas ---------- */
  function caixaConta(k, x) {
    if (k === 'legenda') { var n = edParaTexto(x).length; return n ? n + ' / 2200' : ''; }
    if (k !== 'roteiro') return '';
    var w = words(edParaTexto(x)) + words(UI.draft.gancho) + words(UI.draft.cta), s = Math.round(w / 2.6);
    return w ? (s >= 60 ? Math.floor(s / 60) + 'min ' + (s % 60) + 's' : s + 's') : '';
  }
  function caixa(k, tit, extra) {
    var v = UI.draft[k] || '';
    return '<div class="ed-caixa field full" data-campo="' + k + '"><div class="ed-cab"><span class="ed-tt">' + tit + '</span><span class="tiny muted ed-conta">' + caixaConta(k, v) + '</span><span class="grow"></span>' + (extra || '') +
      '<span class="nb-dv">' + nbBt('data-act="ed-desf"', 'desfaz', 'Desfazer e refazer') + '</span>' + nbBt('data-act="nb-envia"', 'envia', 'Compartilhar') + '</div>' +
      '<div class="nb-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + tit + '">' + edHTML(v) + '</div>' +
      '<div class="nb-barra" role="toolbar" aria-label="Formato"><div class="nb-bts">' + edBotoes() + '</div></div></div>';
  }
  function caixasMount(root) {
    $all('.ed-caixa .nb-ed', root).forEach(edFoto); $all('.cbx textarea', root).forEach(autoGrow);
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch (e) { /* sem suporte */ }
  }
  function caixaPoe(c, x) {
    var k = c.getAttribute('data-campo'); if (!UI.draft || UI.draft[k] === x) return;
    UI.draft[k] = x; markDirty(); ideiaAgenda(k);
    var n = $('.ed-conta', c); if (n) { n.textContent = caixaConta(k, x); n.classList.toggle('over', k === 'legenda' && edParaTexto(x).length > 2200); }
    if (k === 'hashtags') { var b = $('.dd-hash', c); if (b) b.innerHTML = ddDentro('ct.hashtags', hashNoTexto(x), true); }
  }
  function hashNoTexto(x) { return semRepetir(String(x || '').match(/#[\wÀ-ÿ]+/g) || []); }
  function hashMenu() { return ddBtn('ct.hashtags', hashNoTexto(UI.draft.hashtags), true, 'data-alvo="hash" data-id="0" data-k="h" aria-label="Hashtags salvas"').replace('class="dd"', 'class="dd dd-hash"'); }
  DD_ALVO.hash = { item: function () { return { h: hashNoTexto(UI.draft && UI.draft.hashtags) }; }, mudou: function (it, k, v, antes) {
    var ed = $('.ed-caixa[data-campo="hashtags"] .nb-ed'), x = String(UI.draft.hashtags || ''); if (!ed) return; v = arr(v); antes = arr(antes);
    antes.forEach(function (h) { if (v.indexOf(h) < 0) x = x.replace(new RegExp('(^|\\s)' + h + '(?![\\wÀ-ÿ])', 'g'), '$1').replace(/ {2,}/g, ' ').trim(); });
    v.forEach(function (h) { if (antes.indexOf(h) < 0) x = (x.replace(/\s+$/, '') + ' ' + h).trim(); });
    ED_AT = ed; edHist(ed); ed.innerHTML = edHTML(x); edFoto(ed); edPasso(x); caixaPoe(ed.closest('.ed-caixa'), x);
  } };

  /* ================================================================== */
  /* Script: Modelos em quadro (e as notas antigas)                  */
  /* ================================================================== */
  S.modelos = [];
  UI.mdf = { busca: '', seg: '', tipo: '', canal: '' };
  var MD_CAMPOS = { titulo: 'title', conteudo: 'content' }, MD_IDS = {}, MD_N = 0;
  function crmApi(m, path, body) { // a parte do CRM tem endereço próprio
    var u = RCG.crm.config.rest + path; if (m === 'GET') u += (u.indexOf('?') < 0 ? '?' : '&') + '_r=' + Date.now();
    var h = { 'X-WP-Nonce': CFG.nonce, 'Content-Type': 'application/json' }; if (m === 'DELETE') h['X-HTTP-Method-Override'] = 'DELETE';
    return fetch(u, { method: m === 'GET' ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok) throw new Error((d && d.message) || 'Erro ' + r.status); return d; });
    });
  }
  function mdDe(x) { return { titulo: x.title, conteudo: x.content, segment: x.segment, category: x.category, channel: x.channel, extras: x.extras || {}, updated_at: x.updated_at || '' }; }
  function mdItem(x) { if (!MD_IDS[x.id]) MD_IDS[x.id] = ++MD_N; return Object.assign({ id: MD_IDS[x.id], key: x.id }, mdDe(x)); }
  function mdCarrega() { return crmApi('GET', 'scripts').then(function (l) { var p = NB.pend && NB.pend.ent === 'modelos' ? NB.pend : null; S.modelos = arr(l).map(mdItem); if (p) Object.assign(byId(S.modelos, p.id) || {}, p.d); }); }
  function mdApaga(it) { return crmApi('DELETE', 'script/' + it.key).then(function () { S.modelos = S.modelos.filter(function (x) { return x !== it; }); }); }
  /** Grava um pedaço de um item, more ele no app ou no CRM. */
  function entPut(ent, id, d) {
    // A resposta pode ser mais velha do que o que está sendo digitado: título e texto só valem se foram enviados agora.
    var sem = function (s) { if (ent === 'paginas' || ent === 'referencias' || ent === 'modelos') ['titulo', nbCampo(ent)].forEach(function (k) { if (!(k in d)) delete s[k]; }); return s; };
    if (ent !== 'modelos') return api('PUT', ent + '/' + id, d).then(sem);
    var it = byId(S.modelos, id), o = {}; if (!it) return Promise.resolve({});
    Object.keys(d).forEach(function (k) { o[MD_CAMPOS[k] || k] = d[k]; }); if (o.segment) o.vertical = o.segment;
    return crmApi('POST', 'script/' + it.key, o).then(mdDe).then(sem);
  }
  var MD_FILTRO = { segment: ['seg', 'Segmento', 'Segmento'], category: ['tipo', 'Tipo de mensagem', 'Tipo'], channel: ['canal', 'Canal principal', 'Canal de interação'] };
  function mdTela(q) {
    var cols = tabCols('modelos.nota', CP_MODELO);
    Object.keys(MD_FILTRO).forEach(function (k) { if (!cols.some(function (c) { return c.k === k; })) UI.mdf[MD_FILTRO[k][0]] = ''; });
    var f = UI.mdf, b = slugify(f.busca), href = function (it) { return '#/script?s=modelos&n=' + it.key; };
    var notas = S.modelos.filter(function (m) { return (!f.seg || m.segment === f.seg) && (!f.tipo || m.category === f.tipo) && (!f.canal || m.channel === f.canal) && (!b || slugify([m.titulo, m.conteudo, m.segment].join(' ')).indexOf(b) >= 0); })
      .map(function (m) { return { ent: 'modelos', it: m, href: href(m) }; });
    var x = q.n ? S.modelos.filter(function (m) { return m.key === q.n; })[0] : null, nova = 'data-act="md-nova"';
    // Uma coluna para cada tipo de mensagem, na ordem do menu (sem o campo Tipo, os cartões ficam juntos).
    var tipos = [], ord = opcoes('crm.tipo').map(function (c) { return c.t; }), lugar = function (t) { var i = ord.indexOf(t); return i < 0 ? 999 : i; };
    if (cols.some(function (c) { return c.k === 'category'; })) notas.forEach(function (n) { var t = n.it.category || ''; if (tipos.indexOf(t) < 0) tipos.push(t); });
    tipos.sort(function (a, b) { return lugar(a) - lugar(b) || a.localeCompare(b, 'pt-BR'); });
    var cor = function (t) { return opcCor('crm.tipo', t) || 'gray'; };
    // Os filtros acompanham os campos: mudou o nome, muda aqui; tirou o campo, sai o filtro.
    var filtro = function (c) { var d = MD_FILTRO[c.k]; return d ? ddFiltro(c.l, c.t === d[1] ? d[2] : c.t, 'mdf', d[0], 'Todos') : ''; };
    return { mount: nbMount, body: '<div class="vista-bar md-bar"><input class="search" type="search" placeholder="Buscar" aria-label="Buscar" data-filter="mdf.busca" value="' + esc(f.busca) + '">' +
      cols.map(filtro).join('') + '</div>' +
      nbTela({ id: 'modelos', fechar: '#/script?s=modelos', filtros: true, filtrado: !!(b || f.seg || f.tipo || f.canal),
        colunas: tipos.map(function (t) { var l = notas.filter(function (n) { return (n.it.category || '') === t; }); return { t: t || 'Sem tipo', v: t, cor: cor(t), n: l.length, notas: l, nova: nova + ' data-em="' + esc(t) + '"' }; }),
        soltas: tipos.length ? null : { notas: notas, nova: nova },
        aberta: x ? { ent: 'modelos', it: x, dentro: tipos.length && x.category ? { t: x.category, cor: cor(x.category) } : null, rotulo: 'Nome da mensagem', menu: 'data-act="md-del" data-id="' + x.id + '"', icone: 'trash',
          props: camposTela('modelos.nota', CP_MODELO, x, function (k) { return 'data-ent="modelos" data-id="' + x.id + '" data-k="' + k + '"'; }) } : null }) };
  }
  ACT['md-nova'] = function (el) {
    el.disabled = true; nbGuarda(); var f = UI.mdf, em = el.getAttribute('data-em');
    crmApi('POST', 'scripts', { title: '', content: '', segment: f.seg || 'Geral', vertical: f.seg || 'Geral', category: em || f.tipo || 'Primeiro contato', channel: f.canal || 'WhatsApp' }).then(function (s) {
      var it = mdItem(s); S.modelos.unshift(it); f.busca = ''; NB.foco = true; go('#/script?s=modelos&n=' + it.key); setTimeout(function () { NB.nova = { ent: 'modelos', id: it.id }; }, 0);
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['md-del'] = function (el) {
    var it = byId(S.modelos, el.getAttribute('data-id')); if (!it || !confirm('Excluir “' + nbNome('modelos', it) + '”?')) return;
    if (NB.pend && NB.pend.ent === 'modelos' && NB.pend.id === it.id) { clearTimeout(NB.timer); NB.pend = null; }
    mdApaga(it).then(function () { NB.nova = 0; if (UI.route.q.n) go('#/script?s=modelos'); else renderView(); }, fail);
  };
  function scriptDesenha() {
    var h = $('#crm-nb'); if (!h) return;
    if (!UI.crmNb || $('#crm-host').hidden) { h.innerHTML = ''; return; }
    var q = UI.route.q.s === UI.crmNb ? UI.route.q : {}, p = q.c && pgByChave(q.c);
    var out = UI.crmNb === 'modelos' ? mdTela(q) : pgCaderno(p && pgRaiz(p).chave === 'script' ? p : pgByChave('script-ativa'), q.eu);
    var nbA = nbOnde(); h.innerHTML = out.body; if (out.mount) out.mount(h); nbVolta(nbA);
  }
  // O CRM avisa qual parte está aberta ('' = uma parte do próprio CRM); o endereço acompanha.
  window.RCG_SCRIPT = { temNotas: function () { return pgFilhas('script-ativa').length > 0; }, onde: function (s) {
    var r = UI.route || {}, nota = s === 'ativa' || s === 'modelos'; if (UI.crmIndo || (r.name !== 'crm' && r.name !== 'script')) return;
    if (UI.crmNb && UI.crmNb !== s) nbGuarda();
    UI.crmNb = nota ? s : ''; if (s) UI.scriptS = s;
    if ((r.name === 'script') !== !!s) { UI.crmModo = s ? 'script' : 'base'; go(s ? '#/script?s=' + s : '#/crm'); }
    else if (s && r.q.s !== s) { history.replaceState(null, '', location.pathname + location.search + '#/script?s=' + s); UI.route = parseHash(); UI.lastHash = location.hash; }
    if (s === 'modelos') mdCarrega().then(function () { if (UI.crmNb === s) scriptDesenha(); }, fail); else scriptDesenha();
  } };
