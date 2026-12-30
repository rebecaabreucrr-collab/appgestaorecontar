  /* ================================================================== */
  /* Bloco de notas: abas dos setores e da Biblioteca.                    */
  /* Lista com busca, pastas e notas por ano; a nota já abre escrevendo   */
  /* e salva sozinha.                                                     */
  /* ================================================================== */

  /* ---------- texto <-> tela: cada linha é um bloco ---------- */
  // Guardado como texto simples: ## título, - item, - [ ] tarefa, 1. passo, > destaque, | tabela |, **negrito**, links.
  function mdInline(s) {
    var out = esc(s);
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (m, t, u) { return '<a href="' + u + '" data-md="1" target="_blank" rel="noopener">' + t + '</a>'; });
    out = out.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, function (m, p, u) {
      var fim = (u.match(/[.,;:)]+$/) || [''])[0];
      u = u.slice(0, u.length - fim.length);
      return p + '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>' + fim;
    });
    return out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }
  function edLer(l) {
    var m;
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) return { t: 'h', n: m[1].length, x: m[2] };
    if (/^-{3,}\s*$/.test(l)) return { t: 'hr', x: '' };
    if ((m = l.match(/^>\s?(.*)/))) return { t: 'q', x: m[1] };
    if (/^\|.*\|\s*$/.test(l)) return { t: 'tb', cel: l.trim().slice(1, -1).split('|').map(function (c) { return c.trim(); }) };
    if ((m = l.match(/^(\s*)- \[( |x)\]\s?(.*)/i))) return { t: 'ck', i: m[1], on: m[2] !== ' ', x: m[3] };
    if ((m = l.match(/^(\s*)[-*]\s+(.*)/))) return { t: 'li', i: m[1], x: m[2] };
    if ((m = l.match(/^(\s*)(\d+)\.\s+(.*)/))) return { t: 'num', i: m[1], n: +m[2], x: m[3] };
    return { t: 'p', x: l };
  }
  function edAtrs(b) {
    return ' class="nl nl-' + b.t + (b.t === 'h' && b.n > 2 ? ' nl-h3' : '') + (b.i ? ' sub' : '') + (b.on ? ' on' : '') + '" data-t="' + b.t + '"' + (b.i ? ' data-i="' + b.i.replace(/\t/g, '  ') + '"' : '') + (b.n ? ' data-n="' + b.n + '"' : '');
  }
  function edBloco(l) {
    var b = edLer(l);
    if (b.t === 'hr') return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '" contenteditable="false"><hr></div>';
    if (b.t === 'tb') return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '" style="--cels:' + b.cel.length + '">' + b.cel.map(function (c) { return '<span class="cel">' + (mdInline(c) || '<br>') + '</span>'; }).join('') + '</div>';
    return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '">' + (mdInline(b.x) || '<br>') + '</div>';
  }
  function edHTML(txt) { return String(txt || '').replace(/\r\n?/g, '\n').split('\n').map(edBloco).join(''); }
  function edSig(el) { return [el.getAttribute('data-t'), el.getAttribute('data-i'), el.getAttribute('data-n'), el.classList.contains('on'), el.innerHTML].join('|'); }
  /** Guarda como cada linha estava ao abrir: linha que ninguém mexeu volta exatamente igual. */
  function edFoto(root) { $all('.nl', root).forEach(function (el) { el._foto = edSig(el); }); }
  function edInline(no) {
    var out = '';
    [].forEach.call(no.childNodes, function (n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/\u00a0/g, ' ').replace(/[\u200b\n]/g, ''); return; }
      if (n.nodeType !== 1) return;
      if (n.tagName === 'BR') { if (n.nextSibling) out += '\n'; return; }
      var d = edInline(n);
      if (/^(DIV|P)$/.test(n.tagName)) out += (out ? '\n' : '') + d;
      else if (/^(B|STRONG)$/.test(n.tagName) && d.trim()) out += d.replace(/^(\s*)([\s\S]*?)(\s*)$/, '$1**$2**$3');
      else if (n.tagName === 'A' && n.hasAttribute('data-md') && d) out += '[' + d + '](' + n.getAttribute('href') + ')';
      else out += d;
    });
    return out;
  }
  function edTexto(root) {
    return [].map.call(root.childNodes, function (el) {
      if (el.nodeType === 3) return el.nodeValue.replace(/\u00a0/g, ' ');
      if (el.nodeType !== 1) return '';
      if (el._foto && el._foto === edSig(el) && el.hasAttribute('data-raw')) return el.getAttribute('data-raw');
      var t = el.getAttribute('data-t') || 'p', i = el.getAttribute('data-i') || '', n = +el.getAttribute('data-n') || 1;
      if (t === 'hr') return '---';
      if (t === 'tb') return '| ' + [].map.call(el.querySelectorAll('.cel'), function (c) { return edInline(c).replace(/[|\n]/g, ' ').trim(); }).join(' | ') + ' |';
      var l = edInline(el).split('\n');
      var pre = t === 'h' ? new Array(Math.max(2, n) + 1).join('#') + ' ' : t === 'li' ? i + '- ' : t === 'ck' ? i + '- [' + (el.classList.contains('on') ? 'x' : ' ') + '] ' : t === 'num' ? i + n + '. ' : t === 'q' ? '> ' : '';
      if (t === 'h' && !l[0].trim()) pre = '';
      return pre + l.join('\n');
    }).join('\n');
  }

  /* ---------- escrever ---------- */
  function edRoot() { return $('.nb-ed'); }
  function edAtual() {
    var s = window.getSelection(), n = s && s.anchorNode, r = edRoot();
    if (!n || !r || !r.contains(n)) return null;
    while (n && n.parentNode !== r) n = n.parentNode;
    if (n && n.nodeType === 3) { var d = document.createElement('div'); d.className = 'nl nl-p'; d.setAttribute('data-t', 'p'); r.insertBefore(d, n); d.appendChild(n); edCursor(d, true); return d; }
    return n && n.nodeType === 1 ? n : null;
  }
  function edSelecionados() {
    var s = window.getSelection(), r = edRoot(), a = edAtual();
    if (!a || !s.rangeCount || s.isCollapsed) return a ? [a] : [];
    return [].filter.call(r.children, function (el) { return s.getRangeAt(0).intersectsNode(el); });
  }
  function edCursor(el, fim) {
    var r = document.createRange(), s = window.getSelection();
    if (el.getAttribute('data-t') === 'tb') el = el.querySelector('.cel') || el;
    r.selectNodeContents(el); r.collapse(!fim); s.removeAllRanges(); s.addRange(r);
  }
  function edTipo(el, t, op) {
    op = op || {};
    var on = !!op.on, i = op.i != null ? op.i : (/^(li|ck|num)$/.test(t) ? el.getAttribute('data-i') || '' : '');
    var n = t === 'h' ? op.n || 2 : t === 'num' ? op.n || 1 : 0;
    var tmp = document.createElement('div'); tmp.innerHTML = '<div' + edAtrs({ t: t, i: i, n: n, on: on }) + '></div>';
    [].slice.call(el.attributes).forEach(function (a) { el.removeAttribute(a.name); });
    [].forEach.call(tmp.firstChild.attributes, function (a) { el.setAttribute(a.name, a.value); });
    if (!el.firstChild) el.innerHTML = '<br>';
  }
  function edNumeros() { // 1, 2, 3... em cada sequência de passos que foi mexida
    var r = edRoot(), n = 0;
    [].forEach.call(r.children, function (el) {
      if (el.getAttribute('data-t') !== 'num') { if (el.getAttribute('data-t') !== 'li' || !el.getAttribute('data-i')) n = 0; return; }
      if (el.getAttribute('data-i')) return;
      n = n ? n + 1 : +el.getAttribute('data-n') || 1; if (+el.getAttribute('data-n') !== n) el.setAttribute('data-n', n);
    });
  }
  function edNoInicio(el) {
    var s = window.getSelection(); if (!s.isCollapsed) return false;
    var r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset);
    return !r.toString();
  }
  function edQuebra(el) { // corta o bloco no cursor; devolve o de baixo
    var s = window.getSelection(), r = document.createRange(); r.selectNodeContents(el); r.setStart(s.anchorNode, s.anchorOffset);
    var novo = document.createElement('div'), t = el.getAttribute('data-t');
    novo.appendChild(r.extractContents());
    if (!novo.textContent) novo.innerHTML = '<br>'; if (!el.textContent) el.innerHTML = '<br>';
    edTipo(novo, /^(li|ck|num|q)$/.test(t) ? t : 'p', { i: el.getAttribute('data-i') || '', n: t === 'num' ? (+el.getAttribute('data-n') || 1) + 1 : 0 });
    el.after(novo); return novo;
  }
  document.addEventListener('beforeinput', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    var ip = e.inputType, el;
    if (ip === 'insertParagraph' || ip === 'insertLineBreak') {
      e.preventDefault();
      if (!window.getSelection().isCollapsed) document.execCommand('delete');
      el = edAtual(); if (!el) return;
      var t = el.getAttribute('data-t');
      if (t === 'tb') {
        var lin = document.createElement('div'); lin.innerHTML = '|' + new Array(el.querySelectorAll('.cel').length + 1).join(' |');
        var d = document.createElement('div'); d.innerHTML = edBloco(lin.textContent); el.after(d.firstChild); edCursor(el.nextSibling);
      } else if (/^(li|ck|num|q)$/.test(t) && !el.textContent.trim()) { edTipo(el, 'p'); edCursor(el); }
      else edCursor(edQuebra(el));
      edNumeros(); edMudou();
    } else if (ip === 'deleteContentBackward') {
      el = edAtual(); if (!el || !edNoInicio(el)) {
        if (el && el.getAttribute('data-t') === 'tb') { var c = window.getSelection().anchorNode; c = c && (c.nodeType === 1 ? c : c.parentNode).closest('.cel'); if (c && window.getSelection().isCollapsed && edNoInicio(c)) e.preventDefault(); }
        return;
      }
      var tp = el.getAttribute('data-t'), ant = el.previousElementSibling;
      if (tp === 'tb') { e.preventDefault(); if (!el.textContent.trim()) { var v = ant || el.nextElementSibling; el.remove(); if (v) edCursor(v, true); edMudou(); } }
      else if (tp !== 'p') { e.preventDefault(); edTipo(el, 'p'); edCursor(el); edNumeros(); edMudou(); }
      else if (ant && /^(hr|tb)$/.test(ant.getAttribute('data-t'))) { e.preventDefault(); if (ant.getAttribute('data-t') === 'hr') { ant.remove(); edMudou(); } else if (!el.textContent.trim()) { el.remove(); edCursor(ant); edMudou(); } }
    }
  });
  document.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    if (!r.children.length) { r.innerHTML = r.textContent ? '<div>' + r.innerHTML + '</div>' : '<div><br></div>'; edTipo(r.firstChild, 'p'); edCursor(r.firstChild, true); }
    [].forEach.call(r.children, function (el) { if (!el.getAttribute('data-t')) edTipo(el, 'p'); });
    var el = edAtual(), m;
    // "- ", "[] ", "# ", "1. " e "> " no começo da linha viram lista, tarefa, título, passo e destaque
    if (el && el.getAttribute('data-t') === 'p' && e.inputType === 'insertText' && (m = edInline(el).match(/^(-|\*|\[ ?\]|#{1,3}|\d+\.|>) /))) {
      var s = window.getSelection(), n = s.anchorNode;
      if (n.nodeType === 3 && s.anchorOffset === m[0].length) {
        n.nodeValue = n.nodeValue.slice(m[0].length); var k = m[1];
        edTipo(el, k === '-' || k === '*' ? 'li' : k.charAt(0) === '[' ? 'ck' : k.charAt(0) === '#' ? 'h' : k === '>' ? 'q' : 'num', { n: k.charAt(0) === '#' ? Math.max(2, k.length) : parseInt(k, 10) || 1 });
        if (!el.textContent) el.innerHTML = '<br>'; edCursor(el);
      }
    }
    edMudou();
  });
  document.addEventListener('paste', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    e.preventDefault();
    var txt = String((e.clipboardData || window.clipboardData).getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/\n+$/, ''), l = txt.split('\n');
    if (l.length < 2) { document.execCommand('insertText', false, txt); return; }
    if (!window.getSelection().isCollapsed) document.execCommand('delete');
    var el = edAtual(); if (!el || el.getAttribute('data-t') === 'tb') { document.execCommand('insertText', false, l.join(' ')); return; }
    var baixo = edQuebra(el), d = document.createElement('div'); d.innerHTML = l.map(edBloco).join('');
    var ult = d.lastChild; while (d.firstChild) baixo.before(d.firstChild);
    if (!el.textContent.trim() && el.getAttribute('data-t') === 'p') el.remove();
    if (!baixo.textContent.trim()) baixo.remove();
    edCursor(ult, true); edNumeros(); edMudou();
  });
  document.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('nb-tit')) { e.preventDefault(); var ed = edRoot(); if (ed) { ed.focus(); edCursor(ed.firstElementChild); } } return; }
    if (e.key !== 'Tab') return;
    var el = edAtual(), t = el && el.getAttribute('data-t');
    if (t === 'tb') { e.preventDefault(); var cs = $all('.nl-tb .cel', r), a = window.getSelection().anchorNode, c = (a.nodeType === 1 ? a : a.parentNode).closest('.cel'), p = cs[cs.indexOf(c) + (e.shiftKey ? -1 : 1)]; if (p) edCursor(p); return; }
    if (!/^(li|ck|num)$/.test(t)) return;
    e.preventDefault(); edTipo(el, t, { i: e.shiftKey ? '' : '  ', n: +el.getAttribute('data-n') || 1, on: el.classList.contains('on') }); edMudou();
  });
  // Quadradinho da tarefa: fica à esquerda do texto.
  document.addEventListener('click', function (e) {
    var ck = e.target.closest && e.target.closest('.nb-ed .nl-ck'); if (!ck) return;
    if (e.clientX - ck.getBoundingClientRect().left > 28) return;
    ck.classList.toggle('on'); edMudou();
  });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.nb-barra')) e.preventDefault(); }); // não perde a seleção
  ACT['ed-fmt'] = function (el) {
    var k = el.getAttribute('data-k'), r = edRoot(); if (!r) return;
    if (!edAtual()) { r.focus(); edCursor(r.lastElementChild, true); }
    if (k === 'b') { document.execCommand('bold'); edMudou(); return; }
    var sel = edSelecionados().filter(function (x) { return !/^(tb|hr)$/.test(x.getAttribute('data-t')); }), todos = sel.length && sel.every(function (x) { return x.getAttribute('data-t') === k; });
    if (k === 'tb') {
      var a = edAtual(), d = document.createElement('div'); d.innerHTML = edBloco('| Nome | Detalhe |') + edBloco('|  |  |') + edBloco('|  |  |');
      var prim = d.firstChild; while (d.lastChild) a.after(d.lastChild);
      if (!prim.parentNode.lastElementChild.matches('.nl-p')) prim.parentNode.insertAdjacentHTML('beforeend', edBloco(''));
      edCursor(prim); edMudou(); return;
    }
    sel.forEach(function (x, i) { edTipo(x, todos ? 'p' : k, { n: k === 'num' ? i + 1 : 0 }); });
    edNumeros(); edMudou();
  };

  /* ---------- salvar sozinho ---------- */
  var NB = { pend: null, timer: null, em: 0, nova: 0 };
  function nbItem() { var e = $('.nb-nota[data-ent]'); return e ? { ent: e.getAttribute('data-ent'), id: +e.getAttribute('data-id'), campo: e.getAttribute('data-ent') === 'paginas' ? 'conteudo' : 'por_que' } : null; }
  function nbStatus(t) { var s = $('.nb-status'); if (s) s.textContent = t; }
  function nbPoe(o, k, v) {
    var it = byId(S[o.ent], o.id); if (!it || it[k] === v) return;
    if (NB.pend && (NB.pend.ent !== o.ent || NB.pend.id !== o.id)) nbGuarda();
    it[k] = v;
    NB.pend = NB.pend || { ent: o.ent, id: o.id, d: {} }; NB.pend.d[k] = v;
    nbStatus('Salvando…'); clearTimeout(NB.timer); NB.timer = setTimeout(nbGuarda, 800);
    var lin = $('.nb-lista [data-nota="' + o.id + '"]'); if (lin) { $('.title', lin).textContent = nbNome(o.ent, it); $('.nb-tr', lin).textContent = nbTrecho(o.ent, it); }
  }
  function edMudou() { var o = nbItem(), r = edRoot(); if (o && r) nbPoe(o, o.campo, edTexto(r)); }
  function nbGuarda() {
    clearTimeout(NB.timer);
    var p = NB.pend; if (!p) return Promise.resolve(); NB.pend = null;
    return api('PUT', p.ent + '/' + p.id, p.d).then(function (sv) {
      var it = byId(S[p.ent], p.id); NB.em = Date.now();
      if (it) { it.updated_at = sv.updated_at; if (!NB.pend) nbStatus('Salvo'); }
    }, function (e) {
      if (!byId(S[p.ent], p.id)) return;
      NB.pend = { ent: p.ent, id: p.id, d: Object.assign(p.d, NB.pend && NB.pend.id === p.id ? NB.pend.d : {}) };
      nbStatus('Ainda não salvou. Tentando de novo…'); NB.timer = setTimeout(nbGuarda, 6000);
    });
  }
  document.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-nb'), o = k && nbItem(); if (!o) return;
    nbPoe(o, k, e.target.value); if (e.target.tagName === 'TEXTAREA') autoGrow(e.target);
  });
  // Saiu da nota: guarda na hora. Nota nova que ficou em branco some, como no celular.
  window.addEventListener('hashchange', function () {
    var n = NB.nova; NB.nova = 0; nbGuarda();
    if (!n) return;
    var it = byId(S[n.ent], n.id); if (!it || location.hash.indexOf(n.ent === 'paginas' ? it.chave : 'n=' + it.id) >= 0) { NB.nova = n; return; }
    if (!String(it.titulo || '').trim() && !String(it.conteudo || it.por_que || '').trim() && !it.link) deleteItem(n.ent, n.id).then(function () { if ($('.nb')) renderView(); }, function () {});
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') nbGuarda(); });
  window.addEventListener('pagehide', function () {
    var p = NB.pend; if (!p) return;
    try { fetch(CFG.api + p.ent + '/' + p.id, { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce, 'X-HTTP-Method-Override': 'PUT', 'Content-Type': 'application/json' }, body: JSON.stringify(p.d) }); NB.pend = null; } catch (e) { /* fica para a próxima */ }
  });

  /* ---------- a tela ---------- */
  UI.nb = { busca: '' };
  function nbLimpo(t) { return String(t || '').replace(/^\s*(#{2,4}\s+|>\s?|- \[[ x]\]\s?|[-*]\s+|\d+\.\s+)/i, '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/^\||\|\s*$/g, '').replace(/\s*\|\s*/g, ' · ').trim(); }
  function nbLinhas(ent, it) { return String((ent === 'paginas' ? it.conteudo : it.por_que) || '').split('\n').map(nbLimpo).filter(function (l) { return l && !/^-{3,}$/.test(l); }); }
  function nbNome(ent, it) { return String(it.titulo || '').trim() || trunc(nbLinhas(ent, it)[0] || '', 60) || (it.link ? hostOf(it.link) : '') || 'Nova nota'; }
  function nbTrecho(ent, it) { var l = nbLinhas(ent, it); if (!String(it.titulo || '').trim()) l.shift(); return trunc(l.slice(0, 2).join(' '), 90) || (it.link ? hostOf(it.link) : 'Sem mais texto'); }
  function nbQtd(n, um, mais) { return n + ' ' + (n === 1 ? um : mais); }
  /**
   * o: titulo, voltar {t, href}, menu (atributos do botão ...), pastas [{t, n, href}], notas [{ent, it, href, nome, em}],
   * aberta (nota aberta), extra (html depois das notas), nova e novaPasta (atributos dos botões), mais (botões).
   */
  function nbTela(o) {
    var q = slugify(UI.nb.busca), notas = (q ? o.todas || o.notas : o.notas).filter(function (n) { return !q || slugify(nbNome(n.ent, n.it) + ' ' + (n.nome || '') + ' ' + (n.it.conteudo || n.it.por_que || '') + ' ' + (n.it.link || '') + ' ' + (n.it.criador || '')).indexOf(q) >= 0; });
    var d = function (n) { return String(n.it.updated_at || n.it.created_at || '').slice(0, 10); };
    notas.sort(function (a, b) { return d(a) < d(b) ? 1 : d(a) > d(b) ? -1 : (a.it.ordem || 0) - (b.it.ordem || 0) || b.it.id - a.it.id; });
    var anos = [], por = {};
    notas.forEach(function (n) { var a = d(n).slice(0, 4) || 'Sem data'; if (!por[a]) { por[a] = []; anos.push(a); } por[a].push(n); });
    var lista = '<aside class="nb-lista"><div class="nb-cab">' + (o.voltar ? '<a class="nb-volta" href="' + esc(o.voltar.href) + '">' + icon('back') + esc(o.voltar.t) + '</a>' : '') +
      '<div class="nb-tl"><div class="grow"><h2>' + esc(o.titulo) + '</h2><span class="tiny muted">' + nbQtd(o.notas.length, 'nota', 'notas') + (o.pastas.length ? ' · ' + nbQtd(o.pastas.length, 'pasta', 'pastas') : '') + (o.nArq ? ' · ' + nbQtd(o.nArq, 'arquivo', 'arquivos') : '') + '</span></div>' +
      '<button class="btn btn-primary btn-icon" ' + o.nova + ' aria-label="Nova nota" title="Nova nota">' + icon('plus') + '</button>' +
      (o.menu ? '<button class="btn btn-ghost btn-icon" ' + o.menu + ' aria-label="Opções">' + icon('dots') + '</button>' : '') + '</div></div>' +
      '<label class="nb-busca">' + icon('busca') + '<input type="search" placeholder="Buscar" aria-label="Buscar nas notas" data-filter="nb.busca" value="' + esc(UI.nb.busca) + '"></label>' +
      (o.pastas.length && !q ? '<h3 class="nb-h">Pastas</h3><div class="nb-grupo">' + o.pastas.map(function (p) { return '<a class="nb-pasta" href="' + esc(p.href) + '">' + icon('folder') + '<span class="grow">' + esc(p.t) + '</span><small>' + (p.n || '') + '</small>' + icon('next') + '</a>'; }).join('') + '</div>' : '') +
      anos.map(function (a) {
        return '<h3 class="nb-h">' + a + '</h3><div class="nb-grupo">' + por[a].map(function (n) {
          var ab = o.aberta && o.aberta.it.id === n.it.id && o.aberta.ent === n.ent;
          return '<a class="nb-it" href="' + esc(n.href) + '" data-nota="' + n.it.id + '"' + (ab ? ' aria-current="true"' : '') + '><span class="title">' + esc(n.nome || nbNome(n.ent, n.it)) + '</span><span class="nb-sub"><time>' + fmtDate(d(n)) + '</time><span class="nb-tr">' + esc(nbTrecho(n.ent, n.it)) + '</span></span></a>';
        }).join('') + '</div>';
      }).join('') +
      (!notas.length && (q || !o.pastas.length) && !o.nArq ? '<p class="muted small nb-vazio">' + (q ? 'Nada encontrado.' : 'Nada escrito aqui ainda. Toque em + para começar.') + '</p>' : '') + (q ? '' : o.extra || '') +
      '<div class="nb-acoes"><button class="btn" ' + o.novaPasta + '>' + icon('folder') + 'Pasta</button>' + (o.mais || '') + '</div></aside>';
    var n = o.aberta, nota = '<section class="nb-nota nb-sem"><p class="muted">Escolha uma nota ao lado ou crie uma nova.</p></section>';
    if (n) {
      nota = '<section class="nb-nota card" data-ent="' + n.ent + '" data-id="' + n.it.id + '"><div class="nb-alto"><a class="nb-volta" href="' + esc(o.fechar) + '">' + icon('back') + esc(o.titulo) + '</a><span class="nb-status tiny muted" role="status"></span>' +
        '<button class="btn btn-ghost btn-icon" ' + n.menu + ' aria-label="Opções da nota">' + icon('dots') + '</button></div>' +
        (n.nome ? '<div class="nb-tit">' + esc(n.nome) + '</div>' : '<input class="nb-tit" data-nb="titulo" placeholder="Título" aria-label="Título" value="' + esc(n.it.titulo || '') + '">') + (n.props || '') +
        '<div class="nb-barra" role="toolbar" aria-label="Formato">' + [['h', 'Título'], ['li', 'Lista'], ['ck', 'Tarefa'], ['b', 'Negrito'], ['tb', 'Tabela']].map(function (b) { return '<button type="button" data-act="ed-fmt" data-k="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>' +
        '<div class="nb-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto da nota" data-vazio="Escreva aqui…">' + edHTML(n.ent === 'paginas' ? n.it.conteudo : n.it.por_que) + '</div>' + (n.pe || '') + '</section>';
    }
    return '<div class="nb' + (n && !o.sozinha ? ' nb-aberta' : '') + '">' + lista + nota + '</div>';
  }
  function nbMount(root) {
    var ed = $('.nb-ed', root); if (!ed) return;
    edFoto(ed);
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch (e) { /* sem suporte */ }
    $all('.nb-nota textarea', root).forEach(autoGrow);
    if (NB.foco) { NB.foco = false; var t = $('input.nb-tit', root); if (t) t.focus(); }
  }

  /* ------------------------------------------------------------------ */
  /* Setores (e abas criadas na Biblioteca): páginas                      */
  /* ------------------------------------------------------------------ */
  function pgHref(k, eu) {
    var p = pgByChave(k), rz = p && pgRaiz(p);
    if (rz && rz.chave === 'biblioteca') return '#/biblioteca?f=' + encodeURIComponent(pgTopo(p).chave) + '&c=' + encodeURIComponent(k) + (eu ? '&eu=1' : '');
    return '#/processos/' + encodeURIComponent(k) + (eu ? '?eu=1' : '');
  }
  /** A aba onde a página está. */
  function pgTopo(p) { var x = p, n = 0; while (x.pai && n++ < 20) { var y = pgByChave(x.pai); if (!y || !y.pai) break; x = y; } return x; }
  function pgEhPasta(p) { return p.tipo === 'pasta' || !p.pai || !(pgByChave(p.pai) || {}).pai || (p.tipo !== 'nota' && (pgFilhas(p.chave).length > 0 || !p.conteudo)); }
  function pgNotas(k, fundo) {
    var p = pgByChave(k), out = [], eu = p && (p._de || p);
    if (eu && eu.id && String(eu.conteudo || '').trim()) out.push({ ent: 'paginas', it: eu, href: pgHref(k, true), nome: p._de ? p.titulo : '' });
    pgFilhas(k).forEach(function (f) { if (!pgEhPasta(f)) out.push({ ent: 'paginas', it: f, href: pgHref(f.chave) }); else if (fundo) out = out.concat(pgNotas(f.chave, true)); });
    return out;
  }
  function setorAbas(raiz) {
    var abas = [];
    if (CTL_COLS[raiz.chave]) abas.push({ k: 'ctl', t: 'Controle de atividades', href: '#/processos/ctl-' + raiz.chave });
    pgFilhas(raiz.chave).forEach(function (f) { abas.push({ k: f.chave, t: f.titulo, href: pgHref(f.chave) }); });
    if (PI_SETORES.indexOf(raiz.chave) >= 0) abas.push({ k: 'sobre-' + raiz.chave, t: 'Sobre o setor', href: '#/processos/sobre-' + raiz.chave });
    return abas;
  }
  function setorBarra(raiz, ativa) {
    return '<div class="chips setor-abas">' + setorAbas(raiz).map(function (a) {
      return '<a class="toggle" href="' + a.href + '" aria-pressed="' + (a.k === ativa) + '">' + esc(a.t) + '</a>';
    }).join('') + '<button class="toggle" data-act="pg-pasta" data-pai="' + esc(raiz.chave) + '">' + icon('plus') + 'Nova aba</button></div>';
  }
  /** Bloco de notas de uma página: pasta (lista) ou nota (aberta). */
  function pgCaderno(p, eu) {
    var past = pgEhPasta(p), F = past ? p : pgByChave(p.pai), notas = pgNotas(F.chave), ab = null, auto = false;
    if (!past) ab = { ent: 'paginas', it: p };
    else if (eu && (F._de || F).id) ab = { ent: 'paginas', it: F._de || F, nome: F._de ? F.titulo : '' };
    else if (!ehCel() && notas.length) { ab = notas.slice().sort(function (a, b) { return String(b.it.updated_at).localeCompare(String(a.it.updated_at)) || (a.it.ordem || 0) - (b.it.ordem || 0) || b.it.id - a.it.id; })[0]; auto = true; }
    if (ab) ab.menu = 'data-act="pg-menu" data-k="' + esc(ab.nome ? F.chave : ab.it.chave) + '" data-nota="1"';
    var raiz = pgRaiz(p), aba = F.pai === raiz.chave || !F.pai, pai = pgByChave(F.pai);
    var fecha = pgHref(F.chave);
    return {
      back: !past || eu ? fecha : aba ? null : pgHref(F.pai), mount: nbMount,
      body: nbTela({
        titulo: F.titulo, voltar: aba ? null : { t: pai.titulo, href: pgHref(F.pai) }, fechar: fecha, sozinha: auto, aberta: ab,
        menu: F._de ? '' : 'data-act="pg-menu" data-k="' + esc(F.chave) + '"',
        pastas: pgFilhas(F.chave).filter(pgEhPasta).map(function (f) { return { t: f.titulo, n: pgNotas(f.chave, true).length, href: pgHref(f.chave) }; }),
        notas: notas, todas: pgNotas(F.chave, true),
        nova: 'data-act="pg-nota" data-pai="' + esc(F.chave) + '"', novaPasta: 'data-act="pg-pasta" data-pai="' + esc(F.chave) + '"'
      })
    };
  }
  VIEWS.processos = function (r) {
    if (!r.id) {
      return { title: 'Setores', body: '<div class="pastas">' + PI_SETORES.map(pgByChave).filter(Boolean).map(function (p) {
        return '<a class="pasta" href="#/processos/' + p.chave + '"><span class="pasta-ico">' + icon('folder') + '</span><span class="pasta-t">' + esc(p.titulo) + '</span><span class="pasta-s">' + nbQtd(setorAbas(p).length, 'aba', 'abas') + '</span></a>';
      }).join('') + '</div>' };
    }
    if (r.id.indexOf('ctl-') === 0) {
      var setor = r.id.slice(4), rz = pgByChave(setor), cv = ctlView(r, setor);
      return rz ? { title: rz.titulo, wide: true, mount: cv.mount, body: setorBarra(rz, 'ctl') + cv.body } : cv;
    }
    var p = pgByChave(decodeURIComponent(r.id));
    if (!p) return { title: 'Página não encontrada', back: '#/processos', body: '<div class="empty card">Essa página não existe mais.</div>' };
    var raiz = pgRaiz(p);
    // Abrir o setor já mostra a primeira aba (no Fiscal e no DP, o Controle de atividades).
    if (!p.pai) return VIEWS.processos({ name: r.name, id: r.q.sobre ? 'sobre-' + raiz.chave : setorAbas(raiz)[0].href.replace(/^#\/processos\//, ''), q: {}, raw: r.raw });
    var c = pgCaderno(p, r.q.eu);
    return { title: raiz.titulo, wide: true, back: c.back, mount: c.mount, body: setorBarra(raiz, pgTopo(p).chave) + c.body };
  };
  function pgCriar(d) { return saveItem('paginas', Object.assign({ setor: pgRaiz(pgByChave(d.pai)).setor, chave: 'p' + Date.now().toString(36), titulo: '', conteudo: '', ordem: 1000 + pgFilhas(d.pai).length }, d)); }
  ACT['pg-nota'] = function (el) {
    el.disabled = true; nbGuarda();
    pgCriar({ pai: el.getAttribute('data-pai'), tipo: 'nota' }).then(function (s) { UI.nb.busca = ''; go(pgHref(s.chave)); NB.foco = true; setTimeout(function () { NB.nova = { ent: 'paginas', id: s.id }; }, 0); }, function (e) { el.disabled = false; fail(e); });
  };
  /** Janela com um nome só: nova pasta, nova aba. */
  function nbPedeNome(tit, valor, ok, extra, foot) {
    openSheet(tit, '<div class="form-grid"><label class="field full"><span class="field-label">Nome</span><input id="nb-nome" type="text" maxlength="120" value="' + esc(valor || '') + '"></label>' + (extra || '') + '</div>', (foot || '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="nb-ok">Salvar</button>');
    NB.ok = ok; $('#nb-nome').focus();
  }
  ACT['nb-ok'] = function (el) {
    var n = $('#nb-nome').value.trim(); if (!n) { toast('Escreva o nome.', true); return; }
    el.disabled = true; NB.ok(n).then(function () { closeSheet(); }, function (e) { el.disabled = false; fail(e); });
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'nb-nome') { e.preventDefault(); ACT['nb-ok']($('[data-act="nb-ok"]')); } });
  ACT['pg-pasta'] = function (el) {
    var pai = el.getAttribute('data-pai'), aba = !pgByChave(pai).pai; nbGuarda();
    nbPedeNome(aba ? 'Nova aba' : 'Nova pasta', '', function (n) { return pgCriar({ pai: pai, tipo: 'pasta', titulo: n }).then(function (s) { go(pgHref(s.chave)); }); });
  };
  function pgDentro(k) { return pgFilhas(k).reduce(function (a, f) { return a.concat(pgDentro(f.chave), [f]); }, []); }
  function pgPastas(raiz, fora) { // pastas para onde dá para mover
    var out = [];
    (function anda(k, cam) {
      if (k === fora) return;
      var p = pgByChave(k); if (p.pai) { cam = cam.concat([p.titulo]); out.push([k, cam.join(' / ')]); }
      pgFilhas(k).filter(pgEhPasta).forEach(function (f) { anda(f.chave, cam); });
      if (!p.pai && PI_SETORES.indexOf(k) >= 0) anda('sobre-' + k, cam);
    })(raiz, []);
    return out;
  }
  ACT['pg-menu'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')), nota = el.hasAttribute('data-nota'); if (!p) return; nbGuarda();
    if (p._de) { // o texto da aba "Sobre o setor"
      openSheet('Sobre o setor', '<p class="small">Esta nota é o texto principal da aba.</p>', '<button class="btn btn-danger" data-act="pg-limpa" data-k="' + esc(p._de.chave) + '" style="margin-right:auto">Apagar o texto</button><button class="btn" data-act="close-sheet">Fechar</button>'); return;
    }
    var raiz = pgRaiz(p), aba = p.pai === raiz.chave, ehNota = !pgEhPasta(p), eu = nota && !ehNota;
    var mover = aba || eu ? '' : '<label class="field full"><span class="field-label">Pasta</span><select id="nb-dest">' + pgPastas(raiz.chave, p.chave).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === p.pai ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>';
    nbPedeNome(eu || ehNota ? 'Nota' : aba ? 'Aba' : 'Pasta', ehNota ? nbNome('paginas', p) : p.titulo, function (n) {
      var d = { titulo: n }, s = $('#nb-dest'); if (s) d.pai = s.value; if (ehNota && n === nbNome('paginas', p)) delete d.titulo;
      return api('PUT', 'paginas/' + p.id, d).then(function (sv) { Object.assign(p, sv); renderView(); });
    }, mover, '<button class="btn btn-danger" data-act="' + (eu ? 'pg-limpa' : 'pg-del') + '" data-k="' + esc(p.chave) + '" style="margin-right:auto">Excluir</button>');
  };
  ACT['pg-limpa'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p || !confirm('Apagar esta nota? A aba continua.')) return;
    api('PUT', 'paginas/' + p.id, { conteudo: '' }).then(function (sv) { Object.assign(p, sv); closeSheet(); if (UI.route.q.eu) go(pgHref(!p.pai ? 'sobre-' + p.chave : p.chave)); else renderView(); }, fail);
  };
  ACT['pg-del'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p) return;
    var dentro = pgDentro(p.chave), raiz = pgRaiz(p).chave, pai = p.pai;
    if (!confirm('Excluir "' + nbNome('paginas', p) + '"' + (dentro.length ? ' e tudo o que tem dentro (' + nbQtd(dentro.length, 'item', 'itens') + ')' : '') + '?')) return;
    dentro.concat([p]).reduce(function (a, x) { return a.then(function () { return deleteItem('paginas', x.id); }); }, Promise.resolve()).then(function () {
      closeSheet(); toast('Excluído.'); go(pai === raiz ? (raiz === 'biblioteca' ? '#/biblioteca?f=referencias' : '#/processos/' + raiz) : pgHref(pai));
    }, fail);
  };
