  /* ================================================================== */
  /* Notas em quadro: abas dos setores e da Biblioteca.                   */
  /* Lista com busca, pastas e notas; a nota já abre escrevendo           */
  /* e salva sozinha.                                                     */
  /* ================================================================== */

  /* ---------- texto <-> tela: cada linha é um bloco ---------- */
  // Guardado como texto simples: ## título, - item, - [ ] tarefa, 1. passo, > citação, | tabela |, links. Recuo: dois espaços por nível.
  // Formatos dentro da linha: **negrito** ^^itálico^^ ++sublinhado++ ~~riscado~~ ==marca-texto==
  var MD_FMT = [[/\*\*([^*]+)\*\*/g, 'b'], [/\^\^(\S|\S.*?\S)\^\^/g, 'i'], [/\+\+(\S|\S.*?\S)\+\+/g, 'u'], [/~~(\S|\S.*?\S)~~/g, 's'], [/==(\S|\S.*?\S)==/g, 'mark']];
  var MD_MARCA = { B: '**', STRONG: '**', I: '^^', EM: '^^', U: '++', S: '~~', STRIKE: '~~', DEL: '~~', MARK: '==' };
  function mdInline(s) {
    var fora = [], guarda = function (h) { fora.push(h); return '\u0001' + (fora.length - 1) + '\u0001'; };
    var fmt = function (t) { MD_FMT.forEach(function (f) { t = t.replace(f[0], '<' + f[1] + '>$1</' + f[1] + '>'); }); return t; };
    var out = esc(s).replace(/\u0001/g, '');
    // Endereços saem antes, para um "==" no meio do link não virar marca-texto.
    out = out.replace(/(!?)\[([^\]]+)\]\(arquivo:([a-zA-Z0-9._-]+)\)/g, function (m, f, t, id) { return guarda(arqNotaHTML(f, t, id)); });
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (m, t, u) { return guarda('<a href="' + u + '" data-md="1" target="_blank" rel="noopener">') + t + guarda('</a>'); });
    out = out.replace(/(^|[\s(*^+~=])(https?:\/\/[^\s<\u0001]+)/g, function (m, p, u) {
      var fim = (u.match(/([.,;:)]|\*\*|\^\^|\+\+|~~)+$/) || [''])[0];
      u = u.slice(0, u.length - fim.length);
      return p + guarda('<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>') + fim;
    });
    return fmt(out).replace(/\u0001(\d+)\u0001/g, function (m, n) { return fora[+n]; });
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
    if ((m = l.match(/^((?: {2}|\t)+)(\S.*)/))) return { t: 'p', i: m[1], x: m[2] };
    return { t: 'p', x: l };
  }
  function edRecuo(i) { return i ? Math.min(6, Math.ceil(i.replace(/\t/g, '  ').length / 2)) : 0; }
  function edAtrs(b, est) {
    est = (b.i ? '--rec:' + edRecuo(b.i) + ';' : '') + (est || '');
    return ' class="nl nl-' + b.t + (b.t === 'h' && b.n > 2 ? ' nl-h3' : '') + (b.i ? ' sub' : '') + (b.on ? ' on' : '') + '" data-t="' + b.t + '"' + (b.i ? ' data-i="' + b.i.replace(/\t/g, '  ') + '"' : '') + (b.n ? ' data-n="' + b.n + '"' : '') + (est ? ' style="' + est + '"' : '');
  }
  function edBloco(l) {
    var b = edLer(l);
    if (b.t === 'hr') return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '" contenteditable="false"><hr></div>';
    if (b.t === 'tb') return '<div' + edAtrs(b, '--cels:' + b.cel.length) + ' data-raw="' + esc(l) + '">' + b.cel.map(function (c) { return '<span class="cel">' + (mdInline(c) || '<br>') + '</span>'; }).join('') + '</div>';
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
      if (n.hasAttribute('data-arq')) { var nm = (n.tagName === 'IMG' ? n.getAttribute('alt') : n.textContent).trim(); if (nm) out += (n.tagName === 'IMG' ? '!' : '') + '[' + nm + '](arquivo:' + n.getAttribute('data-arq') + ')'; return; }
      if (n.tagName === 'BR') { if (n.nextSibling) out += '\n'; return; }
      var d = edInline(n);
      if (/^(DIV|P)$/.test(n.tagName)) out += (out ? '\n' : '') + d;
      else if (MD_MARCA[n.tagName] && d.trim()) out += d.split('\n').map(function (l) { var k = MD_MARCA[n.tagName]; return l.trim() ? l.replace(/^(\s*)([\s\S]*?)(\s*)$/, function (m, a, t, z) { return a + k + t + k + z; }) : l; }).join('\n');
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
      var pre = t === 'h' ? new Array(Math.max(2, n) + 1).join('#') + ' ' : t === 'li' ? i + '- ' : t === 'ck' ? i + '- [' + (el.classList.contains('on') ? 'x' : ' ') + '] ' : t === 'num' ? i + n + '. ' : t === 'q' ? '> ' : i;
      if (t === 'h' && !l[0].trim()) pre = '';
      return pre + l.join('\n');
    }).join('\n');
  }

  /* ---------- escrever ---------- */
  // Pode haver mais de um texto na mesma tela (Conteúdo): vale o que está sendo escrito; sem cursor, o último.
  var ED_AT = null;
  function edRoot() {
    var a = document.activeElement; a = a && a.closest && a.closest('.nb-ed'); if (a) return (ED_AT = a);
    if (ED_AT && document.contains(ED_AT)) return ED_AT;
    return (ED_AT = $('.nb-ed'));
  }
  function edCaixa() { var r = edRoot(); return r && r.closest('.nb-nota, .ed-caixa'); }
  function edBarra() { var c = edCaixa(); return c && $('.nb-barra', c); }
  function edDaqui(el) { var c = el && el.closest('.nb-nota, .ed-caixa'), r = c && $('.nb-ed', c); if (r) ED_AT = r; }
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
    var on = !!op.on, i = op.i != null ? op.i : (/^(li|ck|num|p)$/.test(t) ? el.getAttribute('data-i') || '' : '');
    var n = t === 'h' ? op.n || 2 : t === 'num' ? op.n || 1 : 0;
    var tmp = document.createElement('div'); tmp.innerHTML = '<div' + edAtrs({ t: t, i: i, n: n, on: on }) + '></div>';
    [].slice.call(el.attributes).forEach(function (a) { el.removeAttribute(a.name); });
    [].forEach.call(tmp.firstChild.attributes, function (a) { el.setAttribute(a.name, a.value); });
    if (!el.firstChild) el.innerHTML = '<br>';
  }
  function edNumeros() { // 1, 2, 3... em cada sequência de passos, por nível de recuo
    var n = [];
    [].forEach.call(edRoot().children, function (el) {
      var v = edRecuo(el.getAttribute('data-i')), t = el.getAttribute('data-t');
      if (t !== 'num') { n.length = t === 'li' || t === 'ck' ? Math.min(n.length, v) : 0; return; }
      n.length = Math.min(n.length, v + 1); n[v] = n[v] ? n[v] + 1 : v ? 1 : +el.getAttribute('data-n') || 1;
      if (+el.getAttribute('data-n') !== n[v]) el.setAttribute('data-n', n[v]);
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
    } else if (ip === 'historyUndo' || ip === 'historyRedo') { e.preventDefault(); edVolta(ip === 'historyUndo' ? -1 : 1);
    } else if (ip === 'deleteContentBackward') {
      el = edAtual(); if (!el || !edNoInicio(el)) {
        if (el && el.getAttribute('data-t') === 'tb') { var c = window.getSelection().anchorNode; c = c && (c.nodeType === 1 ? c : c.parentNode).closest('.cel'); if (c && window.getSelection().isCollapsed && edNoInicio(c)) e.preventDefault(); }
        return;
      }
      var tp = el.getAttribute('data-t'), ant = el.previousElementSibling;
      if (tp === 'tb') { e.preventDefault(); if (!el.textContent.trim()) { var v = ant || el.nextElementSibling; el.remove(); if (v) edCursor(v, true); edMudou(); } }
      else if (tp !== 'p') { e.preventDefault(); edTipo(el, 'p'); edCursor(el); edNumeros(); edMudou(); }
      else if (el.getAttribute('data-i')) { e.preventDefault(); edTipo(el, 'p', { i: el.getAttribute('data-i').replace(/\t/g, '  ').slice(2) }); edCursor(el); edMudou(); }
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
    edMudou(/^(insertText|insertCompositionText|deleteContentBackward)$/.test(e.inputType));
  });
  document.addEventListener('paste', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    e.preventDefault(); var fs = (e.clipboardData || {}).files; if (fs && fs.length) { arqNotaPoe(fs); return; }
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
    var tc = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase();
    if (tc === 'z' || tc === 'y') { e.preventDefault(); edVolta(tc === 'y' || e.shiftKey ? 1 : -1); return; }
    if (tc === 'k') { e.preventDefault(); ED_FAZ.lk(); return; }
    if (e.key !== 'Tab') return;
    var el = edAtual(), t = el && el.getAttribute('data-t');
    if (t === 'tb') { e.preventDefault(); var cs = $all('.nl-tb .cel', r), a = window.getSelection().anchorNode, c = (a.nodeType === 1 ? a : a.parentNode).closest('.cel'), p = cs[cs.indexOf(c) + (e.shiftKey ? -1 : 1)]; if (p) edCursor(p); return; }
    if (!/^(li|ck|num|p)$/.test(t)) return;
    e.preventDefault(); edRecua(e.shiftKey ? -1 : 1);
  });
  // Quadradinho da tarefa: fica à esquerda do texto.
  document.addEventListener('click', function (e) {
    var ck = e.target.closest && e.target.closest('.nb-ed .nl-ck'); if (!ck) return;
    if (e.clientX - ck.getBoundingClientRect().left > 28) return;
    ck.classList.toggle('on'); edMudou();
  });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.nb-barra, .nb-topo, .nb-desf')) if (e.target.tagName !== 'INPUT') e.preventDefault(); }); // não perde a seleção
  function edLinhas() { return edSelecionados().filter(function (x) { return !/^(tb|hr)$/.test(x.getAttribute('data-t')); }); }
  /** Refaz a seleção depois de mexer nos blocos (o navegador perde o cursor quando um bloco muda de lugar). */
  function edGuardaSel() { var s = window.getSelection(); return s.rangeCount ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null; }
  function edPoeSel(g) { if (g) try { window.getSelection().setBaseAndExtent(g[0], g[1], g[2], g[3]); } catch (e) { /* o trecho saiu */ } }
  function edRecua(d) {
    var g = edGuardaSel();
    edLinhas().forEach(function (x) {
      var t = x.getAttribute('data-t'), n = Math.max(0, Math.min(6, edRecuo(x.getAttribute('data-i')) + d)); if (!/^(p|li|ck|num)$/.test(t)) return;
      edTipo(x, t, { i: new Array(n + 1).join('  '), n: +x.getAttribute('data-n') || 1, on: x.classList.contains('on') });
    });
    edPoeSel(g); edNumeros(); edMudou();
  }
  /** Sobe ou desce as linhas escolhidas. Tabela anda inteira; dentro dela, a linha troca com a vizinha. */
  function edMove(d) {
    var l = edSelecionados(); if (!l.length) return;
    var tb = function (x) { return x && x.getAttribute('data-t') === 'tb'; }, viz = d < 0 ? 'previousElementSibling' : 'nextElementSibling', g = edGuardaSel();
    var prim = l[0], ult = l[l.length - 1], v = (d < 0 ? prim : ult)[viz];
    if (tb(prim) && tb(ult) && !tb(v)) { while (tb(prim.previousElementSibling)) prim = prim.previousElementSibling; while (tb(ult.nextElementSibling)) ult = ult.nextElementSibling; v = (d < 0 ? prim : ult)[viz]; }
    if (!v) return;
    if (tb(v) && !tb(d < 0 ? prim : ult)) while (tb(v[viz])) v = v[viz];
    var f = document.createDocumentFragment(), x = prim, prox; while (x) { prox = x === ult ? null : x.nextElementSibling; f.appendChild(x); x = prox; }
    if (d < 0) v.before(f); else v.after(f);
    edPoeSel(g); edNumeros(); edMudou(); edVer();
  }
  function edTextos(no) { var w = document.createTreeWalker(no, NodeFilter.SHOW_TEXT), o = [], n; while ((n = w.nextNode())) o.push(n); return o; }
  /** Marca-texto: liga ou desliga no trecho escolhido, letra por letra. */
  function edMarca() {
    var s = window.getSelection(), r = s.rangeCount && s.getRangeAt(0); if (!r) return;
    var m = document.createElement('mark'), z;
    if (r.collapsed) { // sem trecho: o que escrever agora sai marcado (ou para de marcar)
      var no = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode).closest('.nb-ed mark');
      z = document.createTextNode('\u200b');
      if (no) no.after(z); else { m.appendChild(z); r.insertNode(m); }
      s.collapse(z, 1); edEstado(); return;
    }
    var a = r.startContainer, b = r.endContainer, ai = r.startOffset, bi = r.endOffset;
    if (b.nodeType === 3 && bi < b.length) b.splitText(bi);
    if (a.nodeType === 3 && ai > 0) { var a2 = a.splitText(ai); if (b === a) b = a2; }
    var q = document.createRange(); q.setStart(a.nodeType === 3 && ai > 0 ? a2 : a, a.nodeType === 3 ? 0 : ai);
    if (b.nodeType === 3) q.setEnd(b, b.length); else q.setEnd(b, bi);
    var ts = edTextos(edRoot()).filter(function (t) { return t.length && q.comparePoint(t, 0) === 0 && q.comparePoint(t, t.length) === 0; }); if (!ts.length) return;
    var tira = ts.every(function (t) { return t.parentNode.closest('.nb-ed mark'); });
    ts.forEach(function (t) {
      var pai = t.parentNode.closest('.nb-ed mark');
      if (tira) { // desmancha a marca e remarca só o que ficou de fora
        var resto = edTextos(pai).filter(function (x) { return x !== t; });
        while (pai.firstChild) pai.before(pai.firstChild); pai.remove();
        resto.forEach(function (x) { if (x.length) { var k = document.createElement('mark'); x.before(k); k.appendChild(x); } });
      } else if (!pai) { var n = document.createElement('mark'); t.before(n); n.appendChild(t); }
    });
    $all('mark', edRoot()).forEach(function (k) { var p = k.nextSibling; while (p && p.nodeType === 1 && p.tagName === 'MARK') { while (p.firstChild) k.appendChild(p.firstChild); p.remove(); p = k.nextSibling; } });
    s.setBaseAndExtent(ts[0], 0, ts[ts.length - 1], ts[ts.length - 1].length); edMudou();
  }
  function edCmd(c) { return function () { document.execCommand(c); edMudou(); }; }
  function edBlocoTipo(k) {
    return function () {
      var g = edGuardaSel(), sel = edLinhas(), todos = sel.length && sel.every(function (x) { return x.getAttribute('data-t') === k; });
      sel.forEach(function (x, i) { edTipo(x, todos ? 'p' : k, { n: k === 'num' ? i + 1 : 0 }); });
      edPoeSel(g); if (sel.length === 1 && !sel[0].textContent) edCursor(sel[0]);
      edNumeros(); edMudou();
    };
  }
  var ED_FAZ = {
    b: edCmd('bold'), i: edCmd('italic'), u: edCmd('underline'), s: edCmd('strikeThrough'), m: edMarca,
    lk: function () { // o campo do link abre no lugar da barra
      var s = window.getSelection(), a = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).closest('.nb-ed a');
      if (!edAtual()) return;
      NB.link = { sel: edGuardaSel(), a: a };
      var b = edBarra(); b.classList.add('nb-linkando');
      b.insertAdjacentHTML('beforeend', '<div class="nb-lk">' + icon('link') + '<input type="url" inputmode="url" placeholder="Colar o link" aria-label="Link" value="' + esc(a ? a.getAttribute('href') : '') + '"><button type="button" data-act="ed-link" aria-label="Colocar o link">' + icon('check') + '</button><button type="button" data-act="ed-link" data-v="x" aria-label="Fechar">' + icon('x') + '</button></div>');
      $('.nb-lk input').focus(); $('.nb-lk input').select();
    },
    rm: function () { edRecua(-1); }, rp: function () { edRecua(1); }, up: function () { edMove(-1); }, dn: function () { edMove(1); },
    q: edBlocoTipo('q'), li: edBlocoTipo('li'), num: edBlocoTipo('num'), ck: edBlocoTipo('ck'), h: edBlocoTipo('h'),
    tb: function () {
      var a = edAtual(), d = document.createElement('div'); d.innerHTML = edBloco('| Nome | Detalhe |') + edBloco('|  |  |') + edBloco('|  |  |');
      var prim = d.firstChild; while (d.lastChild) a.after(d.lastChild);
      if (!prim.parentNode.lastElementChild.matches('.nl-p')) prim.parentNode.insertAdjacentHTML('beforeend', edBloco(''));
      edCursor(prim); edMudou();
    }
  };
  ACT['ed-link'] = function (el) {
    edDaqui(el); var L = NB.link, b = edBarra(), inp = $('.nb-lk input'), u = inp ? inp.value.trim() : '', ed = edRoot(); if (!L || !b) return;
    NB.link = null; b.classList.remove('nb-linkando'); $('.nb-lk', b).remove(); ed.focus(); edPoeSel(L.sel);
    if (el && el.getAttribute('data-v') === 'x') return;
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^[a-z]+:\/*/i, '');
    u = u.replace(/\s/g, '%20').replace(/\)/g, '%29');
    if (L.a) { if (u) { L.a.setAttribute('href', u); L.a.setAttribute('data-md', '1'); } else { while (L.a.firstChild) L.a.before(L.a.firstChild); L.a.remove(); } edMudou(); return; }
    if (!u || !/^https?:\/\/[^\s.]+\.\S/.test(u)) { if (u) toast('Esse link não parece certo.', true); return; }
    if (window.getSelection().isCollapsed) document.execCommand('insertText', false, u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));
    if (L.sel && window.getSelection().isCollapsed) { var s = window.getSelection(), n = s.anchorNode, t = u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); s.setBaseAndExtent(n, s.anchorOffset - t.length, n, s.anchorOffset); }
    document.execCommand('createLink', false, u);
    $all('a', ed).forEach(function (a) { if (a.getAttribute('href') === u) { a.setAttribute('data-md', '1'); a.target = '_blank'; a.rel = 'noopener'; } });
    window.getSelection().collapseToEnd(); edMudou();
  };
  document.addEventListener('keydown', function (e) {
    if (!e.target.closest || !e.target.closest('.nb-lk')) return;
    if (e.key === 'Enter') { e.preventDefault(); ACT['ed-link'](null); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ACT['ed-link']($('.nb-lk [data-v="x"]')); }
  }, true);
  ACT['ed-fmt'] = function (el) {
    edDaqui(el); var r = edRoot(); if (!r) return;
    if (document.activeElement !== r) r.focus({ preventScroll: true });
    if (!edAtual()) { r.focus(); edCursor(r.lastElementChild, true); }
    ED_FAZ[el.getAttribute('data-k')](); edEstado();
  };
  var ED_BARRA = [['arq', 'Foto ou arquivo'], ['b', 'Negrito'], ['i', 'Itálico'], ['u', 'Sublinhado'], ['s', 'Riscado'], ['m', 'Marca-texto'], ['lk', 'Link'], 0, ['rm', 'Diminuir recuo'], ['rp', 'Aumentar recuo'], ['up', 'Mover para cima'], ['dn', 'Mover para baixo'], 0,
    ['q', 'Citação'], ['li', 'Lista'], ['num', 'Lista numerada'], ['ck', 'Tarefa'], ['h', 'Título'], ['tb', 'Tabela']];
  Object.assign(ICON, {
    'ed-b': '<path d="M7 4.5h6a3.7 3.7 0 0 1 0 7.4H7zM7 11.9h6.8a3.8 3.8 0 0 1 0 7.6H7z" stroke-width="2.6"/>', 'ed-i': '<path d="M10.5 4.5H17M7 19.5h6.5M14 4.5 10 19.5"/>', 'ed-u': '<path d="M7 4v7a5 5 0 0 0 10 0V4M5.5 20.5h13"/>',
    'ed-s': '<path d="M4 12h16M16.5 7.2C16 5.4 14.300 4.300 12 4.300c-2.700 0-4.500 1.400-4.500 3.500 0 1 .4 1.700 1 2.300M7.300 16.300c.5 2 2.300 3.200 4.900 3.200 2.800 0 4.700-1.400 4.700-3.600 0-.7-.2-1.300-.5-1.800"/>',
    'ed-m': '<path d="m9 11 6 6M4 20.500h6l9.600-9.600a1.800 1.800 0 0 0 0-2.500l-3-3a1.800 1.800 0 0 0-2.500 0L6.500 13v3.200z"/>', 'ed-lk': '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400"/>',
    'ed-rm': '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7.500 9.500 5 12l2.500 2.500"/>', 'ed-rp': '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M5 9.500 7.500 12 5 14.500"/>',
    'ed-up': '<path d="M5 20h14M12 16V4M7 9l5-5 5 5"/>', 'ed-dn': '<path d="M5 4h14M12 8v12M7 15l5 5 5-5"/>',
    'ed-q': '<path d="M5 4.500v15"/><rect x="9.500" y="6.500" width="10.500" height="11" rx="2"/>', 'ed-li': '<path d="M9.500 6H20M9.500 12H20M9.500 18H20"/><path d="M5 6h.01M5 12h.01M5 18h.01" stroke-width="3.400"/>',
    'ed-num': '<path d="M10.500 6H20M10.500 12H20M10.500 18H20M4 4.500 5.500 4v4.500M4 14.500c0-1 2.500-1.300 2.500.2 0 1-2.500 1.700-2.500 3.300h2.700"/>', 'ed-ck': '<circle cx="12" cy="12" r="8.500"/><path d="m8.500 12.200 2.500 2.500 4.700-5"/>',
    'ed-h': '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', 'ed-tb': '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 10h17M12 5v14"/>',
    'ed-arq': '<path d="m20.500 11.500-8.300 8.300a5.200 5.200 0 0 1-7.400-7.400l8.600-8.600a3.500 3.500 0 0 1 5 5l-8.700 8.600a1.700 1.700 0 0 1-2.500-2.400l7.700-7.700"/>',
    link: '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400"/>',
    desfaz: '<path d="M8.500 5 4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>', refaz: '<path d="M15.500 5 20 9.500 15.500 14M20 9.500H10a5.500 5.500 0 0 0 0 11h3"/>', envia: '<path d="M12 15V3M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17"/>'
  });
  /** Acende na barra o que vale onde está o cursor. */
  function edEstado() {
    var b = edBarra(), el = b && edAtual(); if (!b) return;
    var on = {}, t = el && el.getAttribute('data-t'), n = el && window.getSelection().anchorNode; if (n && n.nodeType === 3) n = n.parentNode;
    if (el) { ['bold', 'italic', 'underline', 'strikeThrough'].forEach(function (c, i) { try { on['bius'.charAt(i)] = document.queryCommandState(c); } catch (e) { /* sem suporte */ } }); on.m = !!n.closest('.nb-ed mark'); on.lk = !!n.closest('.nb-ed a'); on[t] = true; if (on.lk) on.u = !!n.closest('.nb-ed u'); }
    $all('button[data-k]', b).forEach(function (x) { x.setAttribute('aria-pressed', !!on[x.getAttribute('data-k')]); });
  }
  document.addEventListener('selectionchange', function () { if (edRoot() && !NB.link) edEstado(); });

  /* ---------- desfazer e refazer ---------- */
  var HIST = { nota: '', l: [], i: 0, t: 0 };
  function edOnde() { // [linha, letra] do cursor
    var el = edAtual(), s = window.getSelection(), r; if (!el) return null;
    r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.focusNode, s.focusOffset); return [[].indexOf.call(edRoot().children, el), r.toString().length];
  }
  function edIr(o) {
    var r = edRoot(), el = o && r.children[Math.min(o[0], r.children.length - 1)], n = o && o[1]; if (!el) return;
    var ts = edTextos(el), i = 0; while (i < ts.length && n > ts[i].length) n -= ts[i++].length;
    if (ts[i]) window.getSelection().collapse(ts[i], n); else edCursor(el);
  }
  // Cada texto tem o próprio desfazer.
  var HISTS = {};
  function edHist(ed) {
    var c = ed.closest('.nb-nota, .ed-caixa'), id = c.classList.contains('ed-caixa') ? 'c:' + (UI.draft && UI.draft.id || 0) + ':' + c.getAttribute('data-campo') : c.getAttribute('data-ent') + c.getAttribute('data-id');
    var x = edTexto(ed), h = HISTS[id]; if (!h || (h.l[h.i] || {}).x !== x) h = HISTS[id] = { nota: id, l: [{ x: x, c: null }], i: 0, t: 0 };
    HIST = h;
  }
  document.addEventListener('focusin', function (e) { var r = e.target.closest && e.target.closest('.nb-ed'); if (r) { ED_AT = r; edHist(r); edDesfaz(); } });
  /** Leva o texto para onde ele mora: a nota (salva sozinha) ou o conteúdo aberto. */
  function edGrava(x) {
    var c = edCaixa(); if (!c) return;
    if (c.classList.contains('ed-caixa')) caixaPoe(c, x); else { var o = nbItem(); if (o) nbPoe(o, o.campo, x); }
  }
  function edPasso(x, digitando) {
    var a = Date.now(); if (HIST.l[HIST.i] && HIST.l[HIST.i].x === x) return;
    if (digitando && HIST.junta && HIST.i === HIST.l.length - 1 && a - HIST.t < 2500) HIST.l[HIST.i] = { x: x, c: edOnde() };
    else { HIST.l = HIST.l.slice(Math.max(0, HIST.i - 150), HIST.i + 1).concat([{ x: x, c: edOnde() }]); HIST.i = HIST.l.length - 1; HIST.t = a; }
    HIST.junta = digitando; edDesfaz();
  }
  function edVolta(d) {
    var p = HIST.l[HIST.i + d], r = edRoot(); if (!p || !r) return;
    var de = HIST.l[HIST.i]; HIST.i += d; HIST.junta = false;
    r.innerHTML = edHTML(p.x); edFoto(r); r.focus({ preventScroll: true }); edIr((d < 0 ? de.c && [Math.min(de.c[0], r.children.length - 1), p.c && p.c[0] === de.c[0] ? p.c[1] : 9999] : 0) || p.c || [r.children.length - 1, 9999]);
    edGrava(p.x); edVer(); edDesfaz();
  }
  function edDesfaz() { var m = $('.nb-desf'); if (m) { m.children[0].disabled = !HIST.i; m.children[1].disabled = HIST.i >= HIST.l.length - 1; } }
  ACT['ed-desf'] = function (el) {
    var m = $('.nb-desf'); if (m) { m.remove(); return; }
    edDaqui(el); edHist(edRoot());
    el.parentNode.insertAdjacentHTML('beforeend', '<div class="nb-desf" role="menu"><button type="button" role="menuitem" data-act="ed-volta" data-v="-1">' + icon('desfaz') + 'Desfazer</button><button type="button" role="menuitem" data-act="ed-volta" data-v="1">' + icon('refaz') + 'Refazer</button></div>'); edDesfaz();
  };
  ACT['ed-volta'] = function (el) { edVolta(+el.getAttribute('data-v')); };
  document.addEventListener('pointerdown', function (e) { var m = $('.nb-desf'); if (m && !(e.target.closest && e.target.closest('.nb-desf, [data-act="ed-desf"]'))) m.remove(); });

  /* ---------- compartilhar e concluir ---------- */
  function edParaTexto(txt) { // o texto como a pessoa lê, sem as marcas
    return String(txt || '').split('\n').map(function (x) {
      var b = edLer(x), rec = new Array(edRecuo(b.i) + 1).join('  '); if (b.t === 'hr') return ''; if (b.t === 'tb') return b.cel.map(nbLimpo).join(' | ');
      b.x = b.x.replace(/!?\[([^\]]+)\]\(arquivo:[^)]+\)/g, '$1');
      return rec + (b.t === 'li' ? '• ' : b.t === 'num' ? b.n + '. ' : b.t === 'ck' ? (b.on ? '✓ ' : '○ ') : '') + b.x.split(/(\[[^\]]+\]\(https?:[^)]+\)|https?:\/\/\S+)/).map(function (y, i) { var m = i % 2 && /^\[(.+)\]\((.+)\)$/.exec(y); return m ? nbLimpo(m[1]) + ' (' + m[2] + ')' : i % 2 ? y : /^\s*(.*?)\s*$/.test(y) ? y.match(/^\s*/)[0] + nbSemFmt(y.trim()) + (y.trim() ? y.match(/\s*$/)[0] : '') : y; }).join('');
    }).join('\n').trim();
  }
  function nbParaMandar(o) {
    var it = byId(S[o.ent], o.id), tit = String(it.titulo || '').trim();
    return { title: tit || nbNome(o.ent, it), text: (tit && o.ent !== 'modelos' ? tit + '\n\n' : '') + edParaTexto(it[o.campo]) };
  }
  ACT['nb-envia'] = function (el) {
    var cx = el.closest('.ed-caixa'), o = !cx && nbItem(), d; if (!cx && !o) return;
    d = cx ? { title: String(UI.draft.titulo || ''), text: edParaTexto(edTexto($('.nb-ed', cx))) } : nbParaMandar(o); if (!d.text) return;
    if (navigator.share && ehCel()) { navigator.share(d).catch(function () { /* desistiu */ }); return; }
    navigator.clipboard.writeText(d.text).then(function () { toast('Copiado.'); }, function () { toast('Não deu para copiar.', true); });
  };
  ACT['nb-ok-nota'] = function () { if (document.activeElement) document.activeElement.blur(); window.getSelection().removeAllRanges(); nbGuarda(); };
  // Escrevendo: aparece o "concluir" e, no celular, a barra logo acima do teclado.
  function nbFoco() { $all('.ed-caixa').forEach(function (c) { c.classList.toggle('escrevendo', !!document.activeElement && c.contains(document.activeElement) && document.activeElement !== c && /INPUT|DIV/.test(document.activeElement.tagName)); }); var n = $('.nb-nota[data-ent]'); if (n) n.classList.toggle('escrevendo', !!document.activeElement && n.contains(document.activeElement) && /INPUT|TEXTAREA|DIV/.test(document.activeElement.tagName)); nbTeclado(); }
  document.addEventListener('focusin', nbFoco); document.addEventListener('focusout', function () { setTimeout(nbFoco, 60); });
  function nbTeclado() {
    var n = $('.nb-aberta .nb-nota'), v = window.visualViewport, cb = $('.ed-caixa.escrevendo .nb-barra'); if (!v || !ehCel()) return;
    var z = parseFloat(getComputedStyle($('#content') || document.body).zoom) || 1, some = window.innerHeight - v.height > 80;
    if (cb) cb.style.bottom = some ? Math.max(8, window.innerHeight - v.offsetTop - v.height + 8) / z + 'px' : '';
    if (!n) return;
    n.style.top = some ? v.offsetTop / z + 'px' : ''; n.style.height = some ? v.height / z + 'px' : ''; n.classList.toggle('com-teclado', some);
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', function () { nbTeclado(); setTimeout(edVer, 50); }); window.visualViewport.addEventListener('scroll', nbTeclado); }
  /** Mantém a linha do cursor à vista, sem ficar atrás da barra. */
  function edVer() {
    var el = document.activeElement === edRoot() && edAtual(), b = edBarra(), rol = $('.nb-aberta .nb-rola'); if (!el || !b) return;
    var q = el.getBoundingClientRect(), y = rol && !ehCel() ? rol.getBoundingClientRect().bottom - 30 : b.getBoundingClientRect().top - 10, dif = q.bottom - y; if (q.height > 200) return;
    var alvo = rol && getComputedStyle(rol).overflowY === 'auto' ? rol : window, topo = alvo === rol ? rol.getBoundingClientRect().top : 70;
    if (dif > 0) alvo.scrollBy(0, dif); else if (q.top < topo) alvo.scrollBy(0, q.top - topo - 10);
  }

  /* ---------- salvar sozinho ---------- */
  var NB = { pend: null, timer: null, em: 0, nova: 0 };
  function nbCampo(ent) { return ent === 'referencias' ? 'por_que' : 'conteudo'; }
  function nbItem() { var e = $('.nb-nota[data-ent]'); return e ? { ent: e.getAttribute('data-ent'), id: +e.getAttribute('data-id'), campo: nbCampo(e.getAttribute('data-ent')) } : null; }
  function nbMarca(ent, it) { return ent === 'paginas' ? it.chave : 'n=' + (ent === 'modelos' ? it.key : it.id); }
  function nbStatus(t) { var s = $('.nb-status'); if (s) s.textContent = t; }
  function nbPoe(o, k, v) {
    var it = byId(S[o.ent], o.id); if (!it || it[k] === v) return;
    if (NB.pend && (NB.pend.ent !== o.ent || NB.pend.id !== o.id)) nbGuarda();
    it[k] = v;
    NB.pend = NB.pend || { ent: o.ent, id: o.id, d: {} }; NB.pend.d[k] = v;
    nbStatus('Salvando…'); clearTimeout(NB.timer); NB.timer = setTimeout(nbGuarda, 800);
    var lin = $('.nb-lista [data-nota="' + o.id + '"]'); if (lin) { if (!$('.nb-nota div.nb-tit')) $('.title', lin).textContent = nbNome(o.ent, it); $('time', lin).textContent = fmtDate(todayISO()); $('.nb-tr', lin).textContent = nbResumo(o.ent, it); $('.nb-ck', lin).textContent = nbFeitas(o.ent, it); }
  }
  function edMudou(digitando) { var r = edRoot(), x; if (!r) return; x = edTexto(r); edPasso(x, digitando === true); edGrava(x); edVer(); }
  function nbGuarda() {
    clearTimeout(NB.timer);
    var p = NB.pend; if (!p) return Promise.resolve(); NB.pend = null;
    return entPut(p.ent, p.id, p.d).then(function (sv) {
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
    var it = byId(S[n.ent], n.id); if (!it || location.hash.indexOf(nbMarca(n.ent, it)) >= 0) { NB.nova = n; return; }
    if (!String(it.titulo || '').trim() && !String(it.conteudo || it.por_que || '').trim() && !it.link && !it.criador && !it.ideia_adaptada && !arr(it.tags).length) (n.ent === 'modelos' ? mdApaga(it) : deleteItem(n.ent, n.id)).then(function () { if ($('.nb')) renderView(); }, function () {});
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') nbGuarda(); });
  window.addEventListener('pagehide', function () {
    var p = NB.pend; if (!p) return;
    if (p.ent === 'modelos') { nbGuarda(); return; }
    try { fetch(CFG.api + p.ent + '/' + p.id, { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce, 'X-HTTP-Method-Override': 'PUT', 'Content-Type': 'application/json' }, body: JSON.stringify(p.d) }); NB.pend = null; } catch (e) { /* fica para a próxima */ }
  });

  /* ---------- a tela ---------- */
  UI.nb = { busca: '' };
  function nbSemFmt(t) { for (var i = 0; i < 4; i++) t = t.replace(/(\*\*|\^\^|\+\+|~~|==)(\S|\S.*?\S)\1/g, '$2'); return t.replace(/\*\*|\^\^/g, ''); }
  function nbLimpo(t) { return nbSemFmt(String(t || '').replace(/^\s*(#{2,4}\s+|>\s?|- \[[ x]\]\s?|[-*]\s+|\d+\.\s+)/i, '').replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1')).replace(/^\||\|\s*$/g, '').replace(/\s*\|\s*/g, ' · ').trim(); }
  function nbLinhas(ent, it) { return String(it[nbCampo(ent)] || '').split('\n').map(nbLimpo).filter(function (l) { return l && !/^-{3,}$/.test(l); }); }
  function nbNome(ent, it) { return String(it.titulo || '').trim() || trunc(nbLinhas(ent, it)[0] || '', 60) || (it.link ? hostOf(it.link) : '') || 'Nova nota'; }
  function nbQtd(n, um, mais) { return n + ' ' + (n === 1 ? um : mais); }
  function nbBt(a, ic, t, cls) { return '<button type="button" class="' + (cls || '') + '" ' + a + ' aria-label="' + t + '" title="' + t + '">' + icon(ic) + '</button>'; }
  function edBotoes() { return ED_BARRA.map(function (b) { return b ? nbBt('data-act="ed-fmt" data-k="' + b[0] + '"', 'ed-' + b[0], b[1]) : '<i></i>'; }).join(''); }
  var NB_CORES = ['blue', 'pink', 'purple', 'green', 'orange', 'yellow', 'red', 'brown'];
  /** Cor da pasta: a que a pessoa escolheu ou, sem escolha, uma diferente para cada vizinha. */
  function nbCorDe(p, i) { return p.cor && corOk(p.cor) ? p.cor : NB_CORES[Math.max(0, i) % NB_CORES.length]; }
  function nbTinta(c) { return isHex(c) ? '--b:' + c + '22;--c:' + c : '--b:var(--c-' + c + '-bg);--c:var(--c-' + c + '-fg)'; }
  function nbTag(x) { return '<span class="nb-tag" style="' + nbTinta(x.cor) + '">' + esc(x.t) + '</span>'; }
  function nbCores(cor) {
    NB.cor = cor;
    return '<div class="field full"><span class="field-label">Cor</span><div class="nb-cores">' + CORES.map(function (c) { return '<button type="button" data-act="nb-cor" data-c="' + c + '" style="background:var(--c-' + c + '-fg)" aria-label="' + COR_NOME[c] + '" title="' + COR_NOME[c] + '" aria-pressed="' + (c === cor) + '"></button>'; }).join('') + '</div></div>';
  }
  ACT['nb-cor'] = function (el) { NB.cor = el.getAttribute('data-c'); $all('button', el.parentNode).forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); };
  /** Em qual quadro uma nota aparece aberta: o que já estava na tela ou a pasta de cima. caminho: da pasta da nota até a aba. */
  function nbQuadro(caminho) { return caminho.indexOf(UI.nb.em) >= 0 ? UI.nb.em : caminho[1] == null ? caminho[0] : caminho[1]; }
  function nbDia(it) { return String(it.updated_at || it.created_at || '').slice(0, 10); }
  function nbResumo(ent, it) { var l = nbLinhas(ent, it); if (!String(it.titulo || '').trim()) l = l.slice(1); return trunc(l.slice(0, 6).join(' '), 150) || (it.link ? hostOf(it.link) : ''); }
  function nbFeitas(ent, it) { var l = String(it[nbCampo(ent)] || '').match(/^\s*- \[[ x]\]/gim); return l ? l.filter(function (x) { return /x\]/i.test(x); }).length + ' de ' + l.length : ''; }
  function nbCartao(n, o, tag) {
    var ab = o.aberta && o.aberta.it.id === n.it.id && o.aberta.ent === n.ent, d = nbDia(n.it);
    return '<a class="nb-it" draggable="false" href="' + esc(n.href) + '" data-ent="' + n.ent + '" data-nota="' + n.it.id + '"' + (ab ? ' aria-current="true"' : '') + '><span class="title">' + esc(nbNome(n.ent, n.nome ? Object.assign({}, n.it, { titulo: n.nome }) : n.it)) + '</span>' +
      '<span class="nb-tr">' + esc(nbResumo(n.ent, n.it)) + '</span><span class="nb-sub">' + (tag ? nbTag(tag) : '') + '<span class="nb-ck">' + nbFeitas(n.ent, n.it) + '</span><time>' + (d ? fmtDate(d) : '') + '</time></span></a>';
  }
  /**
   * Quadro de pastas e notas. Cada pasta é uma coluna; a nota aberta fica num painel por cima.
   * o: id (qual quadro), titulo e voltar {t, href, v} (dentro de uma pasta), menu (atributos do botão ...), fechar,
   * colunas [{t, n, href, v, cor, menu, notas, subs [{t, n, href, v}], extra, nova}], soltas {notas, v, extra, nova} (fora das pastas),
   * todas (para a busca) e tag(nota) → {t, cor}, aberta (nota), novaPasta (atributos do botão).
   */
  function nbTela(o) {
    var q = o.filtros ? '' : slugify(UI.nb.busca), cols = o.colunas || [], S0 = o.soltas;
    var ordem = function (l) { return l.slice().sort(function (a, b) { var x = nbDia(a.it), y = nbDia(b.it); return x < y ? 1 : x > y ? -1 : (a.it.ordem || 0) - (b.it.ordem || 0) || b.it.id - a.it.id; }); };
    var mais = function (at) { return '<button type="button" class="nb-mais" ' + at + ' aria-label="Nova nota" title="Nova nota">' + icon('plus') + '</button>'; };
    var cartoes = function (l, tag) { return ordem(l).map(function (n) { return nbCartao(n, o, tag && o.tag(n)); }).join(''); };
    var coluna = function (c) {
      return '<section class="nb-col" data-pasta="' + esc(c.v) + '" style="' + nbTinta(c.cor) + '"><header>' + (c.href ? '<a class="nb-pasta nb-tag" draggable="false" href="' + esc(c.href) + '">' + esc(c.t) + '</a>' : '<span class="nb-tag">' + esc(c.t) + '</span>') + '<small>' + (c.n || '') + '</small>' +
        (c.menu ? '<button type="button" class="nb-pts" ' + c.menu + ' aria-label="Opções de ' + esc(c.t) + '" title="Opções">' + icon('dots') + '</button>' : '') + '</header>' +
        (c.subs || []).map(function (s) { return '<a class="nb-subp" draggable="false" href="' + esc(s.href) + '" data-pasta="' + esc(s.v) + '">' + icon('folder') + '<span>' + esc(s.t) + '</span><small>' + (s.n || '') + '</small></a>'; }).join('') +
        cartoes(c.notas) + (c.extra || '') + mais(c.nova) + '</section>';
    };
    var corpo;
    if (q) {
      var acha = o.todas.filter(function (n) { return slugify(nbNome(n.ent, n.it) + ' ' + (n.nome || '') + ' ' + (n.it.conteudo || n.it.por_que || '') + ' ' + (n.it.link || '') + ' ' + (n.it.criador || '')).indexOf(q) >= 0; });
      corpo = acha.length ? '<div class="nb-mural">' + cartoes(acha, true) + '</div>' : '<p class="muted nb-vazio">Nada encontrado.</p>';
    } else if (cols.length) {
      // As notas fora das pastas vêm primeiro; sem nenhuma, a coluna fica no fim, para criar ou soltar ali.
      var solta = S0 ? Object.assign({ t: 'Sem pasta', cor: 'gray', n: S0.notas.length }, S0) : null, tem = solta && (S0.notas.length || S0.extra);
      corpo = '<div class="nb-quadro">' + (tem ? [solta].concat(cols) : cols.concat(solta || [])).map(coluna).join('') + '</div>';
    } else corpo = (o.filtrado && !S0.notas.length ? '<p class="muted nb-vazio">Nada encontrado.</p>' : '') + '<div class="nb-mural">' + cartoes(S0.notas) + mais(S0.nova) + '</div>' + (S0.extra || '');
    var lista = '<div class="nb-lista">' + (o.filtros ? '' : '<div class="nb-cab">' + (o.voltar ? '<div class="nb-tl"><a class="nb-volta" href="' + esc(o.voltar.href) + '" data-pasta="' + esc(o.voltar.v) + '">' + icon('back') + esc(o.voltar.t) + '</a><h2>' + esc(o.titulo) + '</h2></div>' : '') +
      '<label class="nb-busca">' + icon('busca') + '<input type="search" placeholder="Buscar" aria-label="Buscar nas notas" data-filter="nb.busca" value="' + esc(UI.nb.busca) + '"></label>' +
      (o.novaPasta ? '<button type="button" class="btn nb-np" ' + o.novaPasta + ' aria-label="Nova pasta" title="Nova pasta">' + icon('pastamais') + '<span>Pasta</span></button>' : '') +
      (o.menu ? '<button type="button" class="btn btn-icon" ' + o.menu + ' aria-label="Opções" title="Opções">' + icon('dots') + '</button>' : '') + '</div>') + corpo + '</div>';
    var n = o.aberta, nota = '';
    if (n) {
      var d = nbDia(n.it);
      nota = '<a class="nb-fundo" href="' + esc(o.fechar) + '" tabindex="-1" aria-hidden="true"></a>' +
        '<section class="nb-nota" role="dialog" aria-label="Nota" data-ent="' + n.ent + '" data-id="' + n.it.id + '"><div class="nb-topo"><a class="nb-red nb-fecha" href="' + esc(o.fechar) + '" aria-label="Fechar" title="Fechar">' + icon('x') + icon('back') + '</a>' + (n.dentro ? nbTag(n.dentro) : '') + '<span class="nb-meio"></span>' +
        '<span class="nb-quando"><time>' + (d ? fmtDate(d) : '') + '</time><span class="nb-status" role="status"></span></span>' +
        '<span class="nb-dv">' + nbBt('data-act="ed-desf"', 'desfaz', 'Desfazer e refazer', 'nb-red') + '</span>' + nbBt('data-act="nb-envia"', 'envia', 'Compartilhar', 'nb-red') + nbBt(n.menu, n.icone || 'dots', n.icone ? 'Excluir' : 'Opções da nota', 'nb-red') + nbBt('data-act="nb-ok-nota"', 'check', 'Concluir', 'nb-red nb-pronto') + '</div>' +
        '<div class="nb-barra" role="toolbar" aria-label="Formato"><div class="nb-bts">' + edBotoes() + '</div></div>' +
        '<div class="nb-rola">' + (n.nome ? '<div class="nb-tit">' + esc(n.nome) + '</div>' : '<input class="nb-tit" data-nb="titulo" placeholder="' + (n.rotulo || 'Título') + '" aria-label="' + (n.rotulo || 'Título') + '" value="' + esc(n.it.titulo || '') + '">') + (n.props || '') +
        '<div class="nb-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto da nota">' + edHTML(n.it[nbCampo(n.ent)]) + '</div></div></section>';
    }
    return '<div class="nb' + (n ? ' nb-aberta' : '') + '" data-tela="' + esc(o.id) + '">' + lista + nota + '</div>';
  }
  /** Redesenhar a tela (ou abrir e fechar uma nota) não pode tirar o quadro do lugar. */
  function nbOnde() {
    var n = $('.nb[data-tela]'), b = n && $('.nb-quadro', n), r = n && $('.nb-nota', n);
    return n && { id: n.getAttribute('data-tela'), x: b ? b.scrollLeft : 0, nota: r && r.getAttribute('data-ent') + r.getAttribute('data-id'), y: r ? $('.nb-rola', r).scrollTop : 0 };
  }
  function nbVolta(a) { // a: o que nbOnde() guardou; diz se continua no mesmo quadro
    var d = nbOnde(), b = $('.nb-quadro'), v = UI.nb.ver, c; UI.nb.ver = null;
    var mesmo = !!(a && d && a.id === d.id);
    if (mesmo && b) b.scrollLeft = a.x;
    if (mesmo && a.nota && a.nota === d.nota) $('.nb-rola').scrollTop = a.y;
    if (b && v != null && (c = $all('.nb-col', b).filter(function (x) { return x.getAttribute('data-pasta') === String(v); })[0])) b.scrollLeft += c.getBoundingClientRect().right - b.getBoundingClientRect().right + 20;
    return mesmo;
  }
  // Esc fecha a nota, menos quando há uma janela ou um menu aberto por cima.
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.nb.esc = !$('.overlay, .dd-pop, .cbx-pop, .nb-lk, .campo-abre, .nb-desf'); }, true);
  document.addEventListener('keydown', function (e) { var f = e.key === 'Escape' && UI.nb.esc && !e.defaultPrevented && $('.nb-aberta .nb-fecha'); if (f) go(f.getAttribute('href')); });
  function nbMount(root) {
    var ed = $('.nb-ed', root); if (!ed) return;
    edFoto(ed);
    ED_AT = ed; edHist(ed);
    nbFoco();
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch (e) { /* sem suporte */ }
    $all('.nb-nota textarea', root).forEach(autoGrow);
    if (NB.foco) { NB.foco = false; var t = $('input.nb-tit', root); if (t) t.focus(); }
  }

  /* ------------------------------------------------------------------ */
  /* Setores (e abas criadas na Biblioteca): páginas                      */
  /* ------------------------------------------------------------------ */
  function pgHref(k, eu) {
    var p = pgByChave(k), rz = p && pgRaiz(p);
    if (rz && rz.chave === 'script') return '#/script?s=ativa' + (k === 'script-ativa' ? '' : '&c=' + encodeURIComponent(k)) + (eu ? '&eu=1' : '');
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
    if (raiz.chave === 'escritorio') abas.push({ k: 'tarefas', t: 'Tarefas', href: '#/processos/escritorio-tarefas' });
    if (CTL_COLS[raiz.chave]) abas.push({ k: 'ctl', t: 'Controle de atividades', href: '#/processos/ctl-' + raiz.chave });
    pgFilhas(raiz.chave).forEach(function (f) { abas.push({ k: f.chave, t: f.titulo, href: pgHref(f.chave) }); });
    if (PI_SETORES.indexOf(raiz.chave) >= 0 && raiz.chave !== 'escritorio') abas.push({ k: 'sobre-' + raiz.chave, t: 'Sobre o setor', href: '#/processos/sobre-' + raiz.chave });
    return abas;
  }
  function setorBarra(raiz, ativa) {
    return '<div class="chips setor-abas">' + setorAbas(raiz).map(function (a) {
      return '<a class="toggle" href="' + a.href + '" aria-pressed="' + (a.k === ativa) + '">' + esc(a.t) + '</a>';
    }).join('') + '<button class="toggle" data-act="pg-pasta" data-pai="' + esc(raiz.chave) + '" aria-label="Nova aba" title="Nova aba">' + icon('plus') + '</button></div>';
  }
  function pgCaminho(k) { var out = [], p = pgByChave(k); while (p && p.pai && out.length < 20) { out.push(p.chave); p = pgByChave(p.pai); } return out; }
  function pgCor(p) { return nbCorDe(p, pgFilhas(p.pai).filter(pgEhPasta).indexOf(p)); }
  /** Quadro de uma página: p é a pasta (as de dentro viram colunas) ou a nota aberta. */
  function pgCaderno(p, eu) {
    var past = pgEhPasta(p), dono = past ? p : pgByChave(p.pai), ab = null, F = p;
    if (!past) ab = { ent: 'paginas', it: p };
    else if (eu && (p._de || p).id) ab = { ent: 'paginas', it: p._de || p, nome: p._de ? p.titulo : '' };
    if (ab) {
      F = pgByChave(nbQuadro(pgCaminho(dono.chave))) || dono;
      ab.menu = 'data-act="pg-menu" data-k="' + esc(ab.nome ? p.chave : ab.it.chave) + '" data-nota="1"';
      if (dono !== F && dono.chave !== F.chave) ab.dentro = { t: dono.titulo, cor: pgCor(dono) };
    }
    UI.nb.em = F.chave;
    var aba = !F.pai || F.pai === pgRaiz(F).chave, pai = pgByChave(F.pai), menu = function (x) { return x._de || !x.id ? '' : 'data-act="pg-menu" data-k="' + esc(x.chave) + '"'; }, nova = function (k) { return 'data-act="pg-nota" data-pai="' + esc(k) + '"'; };
    var subs = function (k) { return pgFilhas(k).filter(pgEhPasta).map(function (f) { return { t: f.titulo, n: pgNotas(f.chave, true).length, href: pgHref(f.chave), v: f.chave, f: f }; }); };
    return {
      back: ab ? pgHref(F.chave) : aba ? null : pgHref(F.pai), mount: nbMount,
      body: nbTela({
        id: F.chave, titulo: F.titulo, voltar: aba ? null : { t: pai.titulo, href: pgHref(F.pai), v: F.pai }, fechar: pgHref(F.chave), aberta: ab, menu: menu(F),
        colunas: subs(F.chave).map(function (c) { return Object.assign(c, { cor: pgCor(c.f), menu: menu(c.f), notas: pgNotas(c.v), subs: subs(c.v), nova: nova(c.v) }); }),
        soltas: { notas: pgNotas(F.chave), v: F.chave, nova: nova(F.chave) }, todas: pgNotas(F.chave, true),
        tag: function (n) { var k = pgEhPasta(n.it) ? n.it : pgByChave(n.it.pai); return k && k.pai && k.chave !== F.chave ? { t: k.titulo, cor: pgCor(k) } : null; },
        novaPasta: 'data-act="pg-pasta" data-pai="' + esc(F.chave) + '"'
      })
    };
  }
  /** Volta para o quadro que estava na tela (ou para a pasta dada, se ele não existir mais). */
  function nbSai(h) { if (location.hash === h) renderView(); else go(h); }
  VIEWS.processos = function (r) {
    if (!r.id) {
      return { title: 'Setores', body: '<div class="pastas">' + PI_SETORES.filter(function (k) { return podeVer('processos/' + k); }).map(pgByChave).filter(Boolean).map(function (p) {
        return '<a class="pasta" href="#/processos/' + p.chave + '"><span class="pasta-ico">' + icon('folder') + '</span><span class="pasta-t">' + esc(p.titulo) + '</span><span class="pasta-s">' + nbQtd(setorAbas(p).length, 'aba', 'abas') + '</span></a>';
      }).join('') + '</div>' };
    }
    if (r.id === 'escritorio-tarefas') { var te = cpView(r); return { title: 'Escritório', wide: true, actions: te.actions, mount: te.mount, body: setorBarra(pgByChave('escritorio'), 'tarefas') + te.body }; }
    if (r.id.indexOf('ctl-') === 0) {
      var setor = r.id.slice(4), rz = pgByChave(setor), cv = ctlView(r, setor);
      return rz ? { title: rz.titulo, wide: true, mount: cv.mount, actions: cv.actions, body: setorBarra(rz, 'ctl') + cv.body } : cv;
    }
    var p = pgByChave(decodeURIComponent(r.id));
    if (!p) return { title: 'Página não encontrada', back: '#/processos', body: '<div class="empty card">Essa página não existe mais.</div>' };
    var raiz = pgRaiz(p);
    // Abrir o setor já mostra a primeira aba (o Controle de atividades ou, no Escritório, as Tarefas).
    if (!p.pai) return VIEWS.processos({ name: r.name, id: r.q.sobre ? 'sobre-' + raiz.chave : setorAbas(raiz)[0].href.replace(/^#\/processos\//, ''), q: r.q, raw: r.raw });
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
    nbPedeNome(aba ? 'Nova aba' : 'Nova pasta', '', function (n) { return pgCriar({ pai: pai, tipo: 'pasta', titulo: n, cor: aba ? '' : NB_CORES[pgFilhas(pai).filter(pgEhPasta).length % NB_CORES.length] }).then(function (s) { if (aba) go(pgHref(s.chave)); else { UI.nb.ver = s.chave; UI.nb.busca = ''; renderView(); } }); });
  };
  function pgDentro(k) { return pgFilhas(k).reduce(function (a, f) { return a.concat(pgDentro(f.chave), [f]); }, []); }
  function pgPastas(raiz, fora) { // pastas para onde dá para mover
    var out = [];
    (function anda(k, cam) {
      if (k === fora) return;
      var p = pgByChave(k); if (p.pai) { cam = cam.concat([p.titulo]); out.push([k, cam.join(' / ')]); }
      pgFilhas(k).filter(pgEhPasta).forEach(function (f) { anda(f.chave, cam); });
      if (!p.pai && PI_SETORES.indexOf(k) >= 0 && k !== 'escritorio') anda('sobre-' + k, cam);
      if (k === 'script') anda('script-ativa', cam);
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
    if (!aba && !ehNota && !eu) mover += nbCores(pgCor(p)); else NB.cor = '';
    nbPedeNome(eu || ehNota ? 'Nota' : aba ? 'Aba' : 'Pasta', ehNota ? nbNome('paginas', p) : p.titulo, function (n) {
      var d = { titulo: n }, s = $('#nb-dest'); if (s && s.value) d.pai = s.value; if (NB.cor) d.cor = NB.cor; if (ehNota && n === nbNome('paginas', p)) delete d.titulo;
      return api('PUT', 'paginas/' + p.id, d).then(function (sv) { Object.assign(p, sv); renderView(); });
    }, mover, '<button class="btn btn-danger" data-act="' + (eu ? 'pg-limpa' : 'pg-del') + '" data-k="' + esc(p.chave) + '" style="margin-right:auto">Excluir</button>');
  };
  ACT['pg-limpa'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p || !confirm('Apagar esta nota? A aba continua.')) return;
    api('PUT', 'paginas/' + p.id, { conteudo: '' }).then(function (sv) { Object.assign(p, sv); closeSheet(); nbSai(pgHref(UI.nb.em)); }, fail);
  };
  ACT['pg-del'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p) return;
    var dentro = pgDentro(p.chave), raiz = pgRaiz(p).chave, pai = p.pai;
    if (!confirm('Excluir "' + nbNome('paginas', p) + '"' + (dentro.length ? ' e tudo o que tem dentro (' + nbQtd(dentro.length, 'item', 'itens') + ')' : '') + '?')) return;
    dentro.concat([p]).reduce(function (a, x) { return a.then(function () { return deleteItem('paginas', x.id); }); }, Promise.resolve()).then(function () {
      closeSheet(); toast('Excluído.'); nbSai(pgByChave(UI.nb.em) ? pgHref(UI.nb.em) : pai === raiz ? (raiz === 'biblioteca' ? '#/biblioteca?f=referencias' : '#/processos/' + raiz) : pgHref(pai));
    }, fail);
  };
