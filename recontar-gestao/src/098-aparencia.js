  /* ================================================================== */
  /* Segurar e arrastar para mudar a ordem (como os ícones do iPhone).    */
  /* Lista: <div data-sort="chave"> com filhos [data-sort-item].         */
  /* Ao soltar chama SORT[chave](de, para, lista). Mouse: arrasta logo;   */
  /* toque: segura um instante e arrasta.                                */
  /* ================================================================== */
  function sortHandler(box) {
    var k = box.getAttribute('data-sort');
    return SORT[k] || (k.indexOf('tab:') === 0 && SORT['tab:*']) || (k.indexOf('ctl:') === 0 && SORT['ctl:*']) || (k.indexOf('tag:') === 0 && SORT['tag:*']);
  }
  (function () {
    var st = null, ignoraClique = false;
    function itens(box) { return [].filter.call(box.children, function (c) { return c.hasAttribute('data-sort-item'); }); }
    function comecar() {
      st.ativo = true;
      st.box.classList.add('sort-ativo'); st.el.classList.add('sort-pegou'); document.body.classList.add('sorting');
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* sem vibração */ }
    }
    function fim(cancelado) {
      if (!st) return;
      clearTimeout(st.t);
      if (st.ativo) {
        st.box.classList.remove('sort-ativo'); st.el.classList.remove('sort-pegou'); document.body.classList.remove('sorting');
        var para = itens(st.box).indexOf(st.el);
        ignoraClique = true; setTimeout(function () { ignoraClique = false; }, 350);
        var fn = sortHandler(st.box);
        if (!cancelado && para !== st.de && fn) fn(st.de, para, st.box);
        else if (para !== st.de) renderView();
      }
      st = null;
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('[data-sort-item]');
      if (!el || e.button > 0 || e.target.closest('input, select, textarea, a[href]')) return;
      var box = el.parentElement;
      if (!box || !box.hasAttribute('data-sort')) return;
      st = { el: el, box: box, de: itens(box).indexOf(el), x: e.clientX, y: e.clientY, toque: e.pointerType !== 'mouse', ativo: false, eixo: box.getAttribute('data-sort-axis') || 'y' };
      if (st.toque) st.t = setTimeout(comecar, 350);
    });
    document.addEventListener('pointermove', function (e) {
      if (!st) return;
      var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.ativo) {
        if (st.toque) { if (Math.abs(dx) > 8 || Math.abs(dy) > 8) fim(true); return; } // rolou a tela
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        comecar();
      }
      if (st.eixo === 'grade') { // campos lado a lado: troca com o que está embaixo do dedo
        var g = itens(st.box), a = g.indexOf(st.el);
        g.some(function (o, i) { var q = o.getBoundingClientRect(); if (o === st.el || e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return false; st.box.insertBefore(st.el, a > i ? o : o.nextSibling); return true; });
        return;
      }
      var x = st.eixo === 'x';
      var lista = itens(st.box), p = x ? e.clientX : e.clientY;
      for (var i = 0; i < lista.length; i++) {
        var o = lista[i]; if (o === st.el) continue;
        var r = o.getBoundingClientRect(), meio = x ? r.left + r.width / 2 : r.top + r.height / 2;
        var antes = lista.indexOf(st.el) > i;
        if (antes && p < meio) { st.box.insertBefore(st.el, o); break; }
        if (!antes && p > meio && (x ? p < r.right : p < r.bottom)) { st.box.insertBefore(st.el, o.nextSibling); break; }
      }
    });
    document.addEventListener('touchmove', function (e) { if (st && st.ativo) e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', function () { fim(false); });
    document.addEventListener('pointercancel', function () { fim(true); });
    document.addEventListener('click', function (e) { if (ignoraClique) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('contextmenu', function (e) { if (st) e.preventDefault(); });
  })();
  function moverPara(list, de, para) { var x = list.splice(de, 1)[0]; list.splice(para, 0, x); return list; }
  SORT['ui-blk'] = function (de, para) { moverPara(UI.draft.ui.blocos, de, para); uiChanged(); };
  SORT['c-fin'] = function (de, para) { moverPara(UI.draft.c.fin_blocos, de, para); markDirty(); renderView(); };
  // Só as etapas do meio se arrastam (Ideia é sempre a primeira e Postado a última), por isso o +1.
  SORT['etapas'] = function (de, para) { moverPara(UI.draft.c.etapa_ordem, de + 1, para + 1); markDirty(); renderView(); };
  SORT['tab:*'] = function (de, para, box) {
    var id = box.getAttribute('data-sort').slice(4);
    tabSalvar(id, moverPara(tabCols(id, TAB_DEFS[id]), de, para), 'Ordem salva.');
  };
  SORT['ctl:*'] = function (de, para, box) {
    var setor = box.getAttribute('data-sort').slice(4);
    var cols = ctlCols(setor), ord = [].filter.call(box.children, function (c) { return c.hasAttribute('data-sort-item'); }).map(function (c) { return +c.getAttribute('data-i'); }), novo = clone(cols);
    ord.slice().sort(function (a, b) { return a - b; }).forEach(function (s, j) { novo[s] = cols[ord[j]]; });
    ctlColsSalvar(setor, novo, 'Ordem salva.');
  };

  /* ================================================================== */
  /* Seletor de cor (como o do Canva): quadro de tom, faixa de cores,    */
  /* código da cor e conta-gotas.                                        */
  /* ================================================================== */
  function hexOk(h) { return /^#[0-9a-f]{6}$/i.test(h || ''); }
  function hex2hsv(h) {
    var r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, hh = 0;
    if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (hh * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
  }
  function hsv2hex(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return '#' + [f(5), f(3), f(1)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  // Onde cada cor mora e o que muda na tela enquanto escolhe.
  var COR_CAMPO = {
    's.cor': function () { liveUpdate('cor'); },
    's.cor2': function () { liveUpdate('cor'); },
    'ui.fundo': function () { applyFundo(UI.draft.ui.fundo); }
  };
  function corCampo(path, label) {
    var v = getPath(UI.draft, path) || '#FFFFFF';
    return '<div class="field cor-campo"><span class="field-label">' + esc(label) + '</span><button type="button" class="cor-btn" data-act="cor-abrir" data-path="' + path + '">' +
      '<i style="background:' + esc(v) + '"></i><span>' + esc(v.toUpperCase()) + '</span></button></div>';
  }
  var corPop = null;
  function corFechar() { if (corPop) { corPop.el.remove(); corPop = null; } }
  function corDefinir(hex, deOnde) {
    if (!corPop || !hexOk(hex)) return;
    hex = hex.toUpperCase();
    setPath(UI.draft, corPop.path, hex); markDirty(); COR_CAMPO[corPop.path]();
    var b = corPop.btn; b.querySelector('i').style.background = hex; b.querySelector('span').textContent = hex;
    if (deOnde !== 'hsv') { corPop.hsv = hex2hsv(hex); }
    var p = corPop.el, c = corPop.hsv;
    p.querySelector('.cp-sv').style.background = 'linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),' + hsv2hex(c.h, 1, 1);
    var sv = p.querySelector('.cp-sv i'); sv.style.left = (c.s * 100) + '%'; sv.style.top = ((1 - c.v) * 100) + '%'; sv.style.background = hex;
    var hu = p.querySelector('.cp-hue i'); hu.style.left = (c.h / 360 * 100) + '%'; hu.style.background = hsv2hex(c.h, 1, 1);
    p.querySelector('.cp-cor').style.background = hex;
    if (deOnde !== 'hex') p.querySelector('.cp-hex').value = hex;
  }
  function corArrastar(area, fn) {
    var mover = function (e) { var r = area.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); };
    area.addEventListener('pointerdown', function (e) { area.setPointerCapture(e.pointerId); mover(e); area.onpointermove = mover; });
    area.addEventListener('pointerup', function () { area.onpointermove = null; });
  }
  ACT['cor-abrir'] = function (btn) {
    var path = btn.getAttribute('data-path');
    if (corPop && corPop.path === path) { corFechar(); return; }
    corFechar();
    var el = document.createElement('div');
    el.className = 'cor-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Escolher cor');
    var usadas = [UI.draft.s.cor, UI.draft.s.cor2, UI.draft.ui.fundo, '#FFFFFF', '#000000'].filter(hexOk);
    el.innerHTML = '<div class="cp-sv"><i></i></div><div class="cp-hue"><i></i></div>' +
      '<div class="cp-linha"><span class="cp-cor"></span><input class="cp-hex" type="text" maxlength="7" aria-label="Código da cor" spellcheck="false">' +
      (window.EyeDropper ? '<button type="button" class="btn btn-icon cp-gotas" aria-label="Pegar uma cor da tela" title="Conta-gotas">' + icon('gotas') + '</button>' : '') + '</div>' +
      '<div class="cp-usadas">' + usadas.map(function (c) { return '<button type="button" style="background:' + c + '" data-c="' + c + '" aria-label="Usar ' + c + '"></button>'; }).join('') + '</div>';
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect();
    el.style.top = Math.min(window.innerHeight - el.offsetHeight - 8, r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    corPop = { el: el, btn: btn, path: path, hsv: hex2hsv(getPath(UI.draft, path) || '#FFFFFF') };
    corDefinir(getPath(UI.draft, path) || '#FFFFFF');
    corArrastar(el.querySelector('.cp-sv'), function (x, y) { corPop.hsv.s = x; corPop.hsv.v = 1 - y; corDefinir(hsv2hex(corPop.hsv.h, corPop.hsv.s, corPop.hsv.v), 'hsv'); });
    corArrastar(el.querySelector('.cp-hue'), function (x) { corPop.hsv.h = Math.min(359.9, x * 360); corDefinir(hsv2hex(corPop.hsv.h, corPop.hsv.s, corPop.hsv.v), 'hsv'); });
    el.querySelector('.cp-hex').addEventListener('input', function (e) { var v = e.target.value.trim(); if (v[0] !== '#') v = '#' + v; if (hexOk(v)) corDefinir(v, 'hex'); });
    el.querySelector('.cp-hex').addEventListener('focus', function (e) { e.target.select(); });
    [].forEach.call(el.querySelectorAll('.cp-usadas button'), function (b) { b.addEventListener('click', function () { corDefinir(b.getAttribute('data-c')); }); });
    var g = el.querySelector('.cp-gotas');
    if (g) g.addEventListener('click', function () { new window.EyeDropper().open().then(function (res) { corDefinir(res.sRGBHex); }, function () { /* cancelou */ }); });
  };
  document.addEventListener('pointerdown', function (e) { if (corPop && !corPop.el.contains(e.target) && !corPop.btn.contains(e.target)) corFechar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') corFechar(); });
  window.addEventListener('hashchange', corFechar);

  /* Cor de fundo própria (no tema claro). */
  var FUNDO_ANTIGO = { rosado: '#FBF6F8', branco: '#F6F7F9', cinza: '#ECEEF2', azulado: '#EEF3FA', creme: '#FAF6EE' };
  function applyFundo(hex) {
    hex = FUNDO_ANTIGO[hex] || hex;
    var h = document.documentElement;
    if (hexOk(hex)) { h.style.setProperty('--fundo', hex); h.classList.add('fundo-proprio'); } else { h.style.removeProperty('--fundo'); h.classList.remove('fundo-proprio'); }
  }

  /* ================================================================== */
  /* Tipo de letra (lista como a do Word) e fontes importadas            */
  /* ================================================================== */
  var FONTES = [
    ['sistema', 'Padrão do aparelho', '', '-apple-system, "Segoe UI", Roboto, sans-serif'],
    ['poppins', 'Poppins', 'Poppins:wght@400;500;600;700', '"Poppins", sans-serif'],
    ['playfair', 'Playfair Display', 'Playfair+Display:wght@400;600;700', '"Playfair Display", Georgia, serif'],
    ['literata', 'Literata', 'Literata:opsz,wght@7..72,400;7..72,600;7..72,700', '"Literata", Georgia, serif'],
    ['cormorant', 'Cormorant Garamond', 'Cormorant+Garamond:wght@400;600;700', '"Cormorant Garamond", Georgia, serif'],
    ['montserrat', 'Montserrat', 'Montserrat:wght@400;500;600;700', '"Montserrat", sans-serif'],
    ['bebas', 'Bebas Neue', 'Bebas+Neue', '"Bebas Neue", Impact, sans-serif']
  ];
  function fonteInfo(k) {
    var f = FONTES.filter(function (x) { return x[0] === k; })[0];
    if (f) return { nome: f[1], css: f[3], g: f[2] };
    var imp = k && k.indexOf('f:') === 0 && arr(CFG.fontes).filter(function (x) { return 'f:' + x.id === k; })[0];
    return imp ? { nome: imp.nome, css: '"RCGF-' + imp.id + '", sans-serif', imp: imp } : { nome: 'Padrão do aparelho', css: FONTES[0][3] };
  }
  function fonteCarregar(k) {
    var f = fonteInfo(k);
    if (f.g && !document.getElementById('gf-' + k)) {
      var l = document.createElement('link'); l.id = 'gf-' + k; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap'; document.head.appendChild(l);
    }
    if (f.imp && !document.getElementById('ff-' + f.imp.id)) {
      var s = document.createElement('style'); s.id = 'ff-' + f.imp.id;
      s.textContent = '@font-face{font-family:"RCGF-' + f.imp.id + '";src:url("' + f.imp.url.replace(/"/g, '%22') + '");font-display:swap}';
      document.head.appendChild(s);
    }
    return f;
  }
  function applyFonte(k) {
    var h = document.documentElement;
    if (!k || k === 'sistema' || !fonteInfo(k).css || (k.indexOf('f:') !== 0 && !FONTES.some(function (x) { return x[0] === k; }))) {
      h.style.removeProperty('--app-font'); h.classList.remove('fonte-propria'); return;
    }
    h.style.setProperty('--app-font', fonteCarregar(k).css); h.classList.add('fonte-propria');
  }
  function fonteCampo() {
    var k = UI.draft.ui.letra, f = fonteCarregar(k);
    return '<div class="field"><span class="field-label">Tipo de letra</span><button type="button" class="fonte-btn" data-act="fonte-abrir" style="font-family:' + esc(f.css) + '"><span>' + esc(f.nome) + '</span>' + icon('down') + '</button></div>';
  }
  ACT['fonte-abrir'] = function (btn) {
    var aberto = $('.fonte-lista');
    if (aberto) { aberto.remove(); return; }
    FONTES.forEach(function (f) { fonteCarregar(f[0]); });
    arr(CFG.fontes).forEach(function (f) { fonteCarregar('f:' + f.id); });
    var item = function (k, nome, css, del) {
      return '<div class="fl-item' + (UI.draft.ui.letra === k ? ' on' : '') + '"><button type="button" data-act="fonte-escolher" data-k="' + esc(k) + '" style="font-family:' + esc(css) + '">' + esc(nome) + '</button>' +
        (del ? '<button type="button" class="fl-del" data-act="fonte-tirar" data-id="' + esc(del) + '" aria-label="Excluir ' + esc(nome) + '">' + icon('x') + '</button>' : '') + '</div>';
    };
    var el = document.createElement('div');
    el.className = 'fonte-lista';
    el.innerHTML = '<div class="fl-sec">Fontes padrão</div>' + FONTES.map(function (f) { return item(f[0], f[1], f[3]); }).join('') +
      (arr(CFG.fontes).length ? '<div class="fl-sec">Fontes importadas</div>' + CFG.fontes.map(function (f) { return item('f:' + f.id, f.nome, '"RCGF-' + f.id + '", sans-serif', f.id); }).join('') : '') +
      '<label class="fl-import">' + icon('upload') + 'Importar fonte (.ttf, .otf, .woff)<input type="file" accept=".ttf,.otf,.woff,.woff2" data-fonte-arquivo hidden></label>';
    btn.parentElement.appendChild(el);
  };
  ACT['fonte-escolher'] = function (el) {
    UI.draft.ui.letra = el.getAttribute('data-k'); applyFonte(UI.draft.ui.letra); markDirty(); renderView();
  };
  ACT['fonte-tirar'] = function (el) {
    if (!confirm('Excluir esta fonte do aplicativo?')) return;
    api('DELETE', 'fontes/' + el.getAttribute('data-id')).then(function (list) {
      CFG.fontes = list;
      if (UI.draft.ui.letra === 'f:' + el.getAttribute('data-id')) { UI.draft.ui.letra = 'sistema'; applyFonte('sistema'); markDirty(); }
      renderView();
    }, fail);
  };
  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp.hasAttribute || !inp.hasAttribute('data-fonte-arquivo') || !inp.files[0]) return;
    var fd = new FormData(); fd.append('file', inp.files[0]);
    toast('Enviando a fonte…');
    fetch(CFG.api + 'fontes', { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || 'Não deu para enviar a fonte.'); return j; }); })
      .then(function (list) { CFG.fontes = list; var nova = list[list.length - 1]; UI.draft.ui.letra = 'f:' + nova.id; applyFonte(UI.draft.ui.letra); markDirty(); toast('Fonte importada.'); renderView(); }, fail);
  });
  document.addEventListener('pointerdown', function (e) { var l = $('.fonte-lista'); if (l && !l.parentElement.contains(e.target)) l.remove(); });

  /* Tamanho do texto: números de 8 a 20, como no Word (14 = normal). */
  var TAM_ANTIGO = { p: 13, m: 14, g: 15, gg: 16 };
  function tamTexto(v) { return TAM_ANTIGO[v] || Math.max(8, Math.min(20, +v || 14)); }
  function applyTam(v) { document.documentElement.style.setProperty('--zoom', tamTexto(v) / 14); }
  function tamCampo() {
    var v = tamTexto(UI.draft.ui.fonte), o = '';
    for (var n = 8; n <= 20; n++) o += '<option' + (n === v ? ' selected' : '') + '>' + n + '</option>';
    return '<div class="field tam-campo"><label for="ui-tam">Tamanho do texto</label><select id="ui-tam" data-ui-tam>' + o + '</select></div>';
  }
  document.addEventListener('change', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-ui-tam')) return;
    UI.draft.ui.fonte = e.target.value; applyTam(e.target.value); markDirty();
  });
