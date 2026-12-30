  /* ================================================================== */
  /* Ler extrato em PDF ou imagem, no próprio aparelho (nada sai daqui).  */
  /* ================================================================== */
  var LEITOR = (function () { var s = document.currentScript; return s ? s.src.replace(/app\.js.*$/, '') + 'leitor/' : ''; })();
  var LT = { pdf: null, ocr: null, diz: null };
  function ltDiz(t) { var el = $('#ex-lendo'); if (el) { el.hidden = !t; el.textContent = t || ''; } var d = $('.ex-sobe .drop'); if (d) d.classList.toggle('lendo', !!t); }
  function ltTipo(f) { return /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? 'pdf' : /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name) ? 'imagem' : ''; }

  /* ---------- PDF ---------- */
  function ltPdfLib() {
    if (!LT.pdf) {
      LT.pdf = import(LEITOR + 'pdf.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = LEITOR + 'pdf-worker.js'; return m; });
      LT.pdf.catch(function () { LT.pdf = null; });
    }
    return LT.pdf;
  }
  function ltSenha(errou) {
    return new Promise(function (ok) {
      var foi = false;
      openSheet('PDF com senha', '<div class="field"><label for="ex-senha">' + (errou ? 'Senha incorreta. Tente de novo' : 'Senha do PDF') + '</label><input id="ex-senha" type="password" autocomplete="off"><small class="muted">Muitos bancos usam os primeiros números do CPF ou do CNPJ.</small></div>',
        '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-senha-ok">Abrir</button>', function () { if (!foi) ok(null); });
      ACT['ex-senha-ok'] = function () { var v = $('#ex-senha').value; if (!v) return; foi = true; closeSheet(); ok(v); };
      $('#ex-senha').addEventListener('keydown', function (e) { if (e.key === 'Enter') ACT['ex-senha-ok'](); }); $('#ex-senha').focus();
    });
  }
  function ltPdf(file) {
    var lib, doc, ocr = false;
    return Promise.all([ltPdfLib(), file.arrayBuffer()]).then(function (r) {
      lib = r[0];
      var t = lib.getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false });
      t.onPassword = function (usa, motivo) { ltSenha(motivo === 2).then(function (s) { usa(s === null ? new Error('cancelou') : s); }); };
      return t.promise;
    }).then(function (d) {
      doc = d; var W = [], n = d.numPages, topo = 0;
      if (n > 60) throw { msg: 'Esse PDF tem ' + n + ' páginas. Envie no máximo 60 por vez.' };
      var pag = function (k) {
        if (k > n) return W;
        ltDiz('Lendo a página ' + k + ' de ' + n);
        return doc.getPage(k).then(function (p) {
          var vp = p.getViewport({ scale: 1 });
          return p.getTextContent().then(function (tc) {
            var ws = ltItens(tc.items, vp, lib);
            if (ws.reduce(function (a, w) { return a + w.t.length; }, 0) >= 40) return ws;
            ocr = true; // página escaneada: vira imagem
            var e = Math.min(2.6, 3800 / Math.max(vp.width, vp.height)), v2 = p.getViewport({ scale: e }), cv = document.createElement('canvas');
            cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
            return p.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: v2 }).promise.then(function () { return ltOcr(cv, 'página ' + k + ' de ' + n); }).then(function (o) { o.forEach(function (w) { w.x0 /= e; w.x1 /= e; w.y /= e; w.h /= e; }); return o; });
          }).then(function (ws) { ws.forEach(function (w) { w.y += topo; w.pg = k; W.push(w); }); topo += vp.height + 200; p.cleanup(); return pag(k + 1); });
        });
      };
      return pag(1);
    }).then(function (W) { doc.destroy(); return { w: W, ocr: ocr }; }, function (e) { if (doc) doc.destroy(); throw e; });
  }
  function ltItens(items, vp, lib) {
    var out = [], sp = true;
    items.forEach(function (it) {
      if (!it.str) { if (it.hasEOL) sp = true; return; }
      var m = lib.Util.transform(vp.transform, it.transform), h = Math.hypot(m[2], m[3]) || 8, n = it.str.length, re = /\S+/g, a;
      if (Math.abs(m[1]) > Math.abs(m[0])) return; // texto de lado (marca d'água, código)
      if (!it.str.trim()) { sp = true; return; }
      while ((a = re.exec(it.str))) out.push({ t: a[0], x0: m[4] + it.width * a.index / n, x1: m[4] + it.width * (a.index + a[0].length) / n, y: m[5] - h * 0.35, h: h, sp: a.index > 0 || sp });
      sp = /\s$/.test(it.str) || !!it.hasEOL;
    });
    return out;
  }

  /* ---------- imagem ---------- */
  function ltOcrLib() {
    if (!LT.ocr) {
      LT.ocr = (window.Tesseract ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LEITOR + 'imagem.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); })).then(function () {
        return new Promise(function (ok, no) {
          setTimeout(no, 90000); // internet lenta ou aparelho sem suporte: avisa em vez de esperar para sempre
          window.Tesseract.createWorker('por', 1, { workerPath: LEITOR + 'imagem-worker.js', corePath: LEITOR + 'imagem-core.js', langPath: LEITOR.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', errorHandler: no, logger: function (m) { if (m.status === 'recognizing text' && LT.diz) ltDiz('Lendo a ' + LT.diz + ': ' + Math.round(m.progress * 100) + '%'); } }).then(ok, no);
        });
      }).then(function (w) { return w.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' }).then(function () { return w; }); });
      LT.ocr.catch(function () { LT.ocr = null; });
    }
    return LT.ocr;
  }
  function ltFim() { var p = LT.ocr; LT.ocr = null; LT.diz = null; if (p) p.then(function (w) { w.terminate(); }).catch(function () {}); ltDiz(''); }
  /** Tons de cinza, letra escura no fundo claro (o modo escuro do banco é invertido). */
  function ltLimpa(cv) {
    var c = cv.getContext('2d', { willReadFrequently: true }), d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, s = 0, i, v;
    for (i = 0; i < p.length; i += 4) { v = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; p[i] = v; s += v; }
    var inv = s / (p.length / 4) < 110;
    for (i = 0; i < p.length; i += 4) { v = inv ? 255 - p[i] : p[i]; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
    c.putImageData(d, 0, 0); return cv;
  }
  function ltOcr(cv, nome) {
    ltDiz('Lendo a ' + nome);
    return ltOcrLib().then(function (w) { LT.diz = nome; return w.recognize(ltLimpa(cv), {}, { text: false, blocks: true }); }).then(function (r) {
      var out = [], inc = [];
      arr(r.data.blocks).forEach(function (b) { arr(b.paragraphs).forEach(function (p) { arr(p.lines).forEach(function (l) { var bl = l.baseline; if (bl && bl.x1 - bl.x0 > cv.width * 0.12) inc.push((bl.y1 - bl.y0) / (bl.x1 - bl.x0)); arr(l.words).forEach(function (q) {
        var t = q.text.trim(); if (!t || (q.confidence < 35 && !/\d/.test(t))) return;
        out.push({ t: t, x0: q.bbox.x0, x1: q.bbox.x1, y: (q.bbox.y0 + q.bbox.y1) / 2, h: q.bbox.y1 - q.bbox.y0, sp: true });
      }); }); }); });
      inc.sort(function (a, b) { return a - b; }); var k = inc.length > 2 ? inc[inc.length >> 1] : 0; // foto um pouco torta
      if (Math.abs(k) > 0.002 && Math.abs(k) < 0.12) out.forEach(function (w) { w.y -= k * (w.x0 + w.x1) / 2; });
      return out;
    });
  }
  function ltImagem(file, nome) {
    return (window.createImageBitmap ? createImageBitmap(file) : Promise.reject()).catch(function () {
      return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(file); i.onload = function () { ok(i); }; i.onerror = function () { no({ msg: 'Este aparelho não abre essa imagem. Envie em JPG ou PNG.' }); }; i.src = u; });
    }).then(function (b) {
      var e = Math.min(b.width < 1500 ? Math.min(2.5, 1600 / b.width) : 1, Math.sqrt(14e6 / (b.width * b.height)));
      var cv = document.createElement('canvas'); cv.width = Math.round(b.width * e); cv.height = Math.round(b.height * e);
      var c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, cv.width, cv.height);
      return ltOcr(cv, nome);
    }).then(function (W) { return { w: W, ocr: true }; });
  }

  /* ---------- do texto para os lançamentos ---------- */
  var LT_MES = 'janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
  var LT_SEM = '(?:(?:segunda|terca|quarta|quinta|sexta|sabado|domingo|seg|ter|qua|qui|sex|sab|dom)(?:-feira)?[.,]*\\s+(?:[-,]\\s*)?)?';
  var LT_D1 = new RegExp('^' + LT_SEM + '(\\d{1,2})([/.-])(\\d{1,2})(?:\\2(\\d{4}|\\d{2}))?(?![\\d,/])');
  var LT_D2 = new RegExp('^' + LT_SEM + '(\\d{1,2})[ºo°]?\\s*(?:de\\s+|/|-)?\\s*(' + LT_MES + ')\\b\\.?(?:\\s*(?:de\\s+|/|-|,)?\\s*(20\\d{2}))?(?![\\d,])');
  var LT_D3 = /^(hoje|ontem)\b/, LT_D4 = /^(20\d{2})-(\d{2})-(\d{2})\b/;
  // Tira acento sem mudar o tamanho do texto, para as posições continuarem valendo.
  function ltPlano(s) { return s.split('').map(function (c) { var x = c.normalize('NFD').charAt(0); return x.toLowerCase(); }).join(''); }
  /** Data no começo do texto: { d, m, a, n } (n = quantas letras ocupa) ou null. */
  function ltData(s) {
    var p = ltPlano(s), m, r = null, h = parseISO(todayISO());
    if ((m = p.match(LT_D4))) r = { a: +m[1], m: +m[2], d: +m[3] };
    else if ((m = p.match(LT_D1))) { if (m[2] === '.' && !m[4]) return null; r = { d: +m[1], m: +m[3], a: m[4] ? (m[4].length === 2 ? 2000 : 0) + +m[4] : 0 }; }
    else if ((m = p.match(LT_D2))) r = { d: +m[1], m: 'janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m[2].slice(0, 3)) / 3 + 1, a: +(m[3] || 0) };
    else if ((m = p.match(LT_D3))) { if (m[1] === 'ontem') h.setDate(h.getDate() - 1); r = { d: h.getDate(), m: h.getMonth() + 1, a: h.getFullYear() }; }
    if (!r || r.m < 1 || r.m > 12 || r.d < 1 || r.d > 31) return null;
    r.n = m[0].length; return r;
  }
  function ltValores(t, ocr) {
    var re = ocr ? /([-–—−+~])?\s?(R\s?[$S5§8]\s?)?([-–—−+~])?\s?(\d{1,3}(?:[.,]\d{3})+|\d+)\s?([.,])\s?(\d{2})(?!\d|[.,]\d|\s?%)(\s?[-−+](?![\wÀ-ú\d]))?(?:\s?\(?([CD])\b\)?)?/g : /([-–—−+])?\s?(R\$\s?)?([-–—−+])?\s?(\d{1,3}(?:\.\d{3})+|\d+)(,)(\d{2})(?!\d|[.,]\d|\s?%)(\s?[-−+](?![\wÀ-ú\d]))?(?:\s?\(?([CD])\b\)?)?/g, out = [], m;
    while ((m = re.exec(t))) {
      if (m[5] === '.' && !m[2]) continue; // "45.90" sem R$ não é valor em reais
      var ini = m.index + (m[0].length - m[0].replace(/^\s+/, '').length), a = t.charAt(ini - 1);
      if (/[\d.,\/:*]/.test(a) || /[\wÀ-ú]/.test(a)) continue;
      var v = +(m[4].replace(/[.,]/g, '') + '.' + m[6]), s = (m[1] || '') + (m[3] || '') + (m[7] || '');
      if (!v) { out.push({ v: 0, i: ini, f: m.index + m[0].length, s: 0 }); continue; }
      var par = /\(\s*$/.test(t.slice(0, ini + 1)) && t.charAt(m.index + m[0].length) === ')';
      out.push({ v: v, i: ini, f: m.index + m[0].length, s: m[8] ? (m[8] === 'D' ? -1 : 1) : /[-–—−~]/.test(s) || par ? -1 : /\+/.test(s) ? 1 : 0 });
    }
    return out;
  }
  function ltSo(w) { return /^[-–—−+~]$/.test(w.t); } // sinal sozinho: baixinho, mas é da mesma linha
  function ltLinhas(W) {
    var L = [];
    W.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (w) {
      var l = null; for (var i = L.length - 1; i >= 0 && i > L.length - 5; i--) if (Math.abs(L[i].y - w.y) < 0.45 * (ltSo(w) || (L[i].w.length === 1 && ltSo(L[i].w[0])) ? Math.max(L[i].h, w.h) : Math.min(L[i].h, w.h)) + 0.5) { l = L[i]; break; }
      if (l) { l.w.push(w); l.y = (l.y * (l.w.length - 1) + w.y) / l.w.length; l.h = Math.max(l.h, w.h); } else L.push({ w: [w], y: w.y, h: w.h });
    });
    L.sort(function (a, b) { return a.y - b.y; });
    L.forEach(function (l) {
      l.w.sort(function (a, b) { return a.x0 - b.x0; }); l.t = ''; l.p = []; // p = de que letra a que letra vai cada palavra
      l.w.forEach(function (w, i) { var q = l.w[i - 1]; if (q && (w.sp || w.x0 - q.x1 > 0.14 * w.h)) l.t += ' '; l.p.push(l.t.length); l.t += w.t; });
    });
    return L;
  }
  function ltX(l, v) { var a = null, b = null; l.p.forEach(function (p, k) { if (p < v.f && p + l.w[k].t.length > v.i) { if (!a) a = l.w[k]; b = l.w[k]; } }); return a ? { x0: a.x0, x1: b.x1 } : null; }
  var LT_POS = /recebid|deposito|estorno|rendimento|resgate|salario|reembolso|devolucao|cashback|provento/, LT_NEG = /enviad|pagamento|pagto|\bpag\b|compra|debito|saque|tarifa|taxa|\biof\b|juros|imposto|aplicacao|boleto|\bpara\b|mensalidade|\bdas\b|darf|anuidade|recarga/;
  var LT_LIXO = /^(agencia|ag[.: ]|conta\b|cnpj|cpf|pagina|pag\. ?\d|www|http|ouvidoria|sac\b|extrato|periodo|cliente|ver (mais|tudo|detalhes)|filtr|buscar|pesquisar|todos\b|entradas?\b|saidas?\b|movimentac|lancamentos\b|historico\b|gerado|emitido|inicio\b|voltar|compartilhar|exportar|minha conta|saldo\b)/;
  /** Lê as palavras com posição e devolve { rows: [{ data, valor, descricao, duv }], ... } */
  function ltLancamentos(W, ocr, antes) {
    var L = ltLinhas(W), tudo = L.map(function (l) { return l.t; }).join('\n'), m, re = /(\d{2})\/(\d{2})\/(20\d{2})/g, fim = null, seq = [], cols = null, cur = null, sec = 0, futuro = false, menos = false, topo = false;
    while ((m = re.exec(tudo))) { if (+m[2] <= 12) { var iso = m[3] + '-' + m[2] + '-' + m[1]; if (iso <= todayISO() && (!fim || iso > fim)) fim = iso; } }
    if (!fim && (m = ltPlano(tudo).match(new RegExp('\\b(' + LT_MES + ')\\b\\.?\\s*(?:de\\s+|/|-)?\\s*(20\\d{2})\\b')))) fim = m[2] + '-' + pad('janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m[1].slice(0, 3)) / 3 + 1) + '-31';
    var per = ltPlano(tudo).match(/(\d{2})\/(\d{2})\/(20\d{2})\s*(?:a|ate|-|e)\s*(\d{2})\/(\d{2})\/(20\d{2})/); per = per ? { de: per[3] + '-' + per[2] + '-' + per[1], ate: per[6] + '-' + per[5] + '-' + per[4] } : null;
    if (per && per.de <= per.ate) fim = per.ate; else per = null;
    var ref = fim || todayISO();
    var iso = function (d) { var a = d.a || (+ref.slice(0, 4) - (pad(d.m) + '-' + pad(d.d) > ref.slice(5) ? 1 : 0)), s = a + '-' + pad(d.m) + '-' + pad(d.d); return new Date(s + 'T12:00:00').getDate() === d.d ? s : ''; };
    L.forEach(function (l) {
      var t = l.t.trim(), base = l.t.length - l.t.replace(/^\s+/, '').length, dt = null, d, corta = 0, n, vs, px;
      if (ocr) { var q = t.replace(/^(?:[^\wÀ-ú+\-–—−R]{1,3}\s+)+/, ''); base += t.length - q.length; t = q; }
      n = ltPlano(t);
      if (/^(\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?)\s*(a|ate|-)\s*\d{1,2}[\/.]\d{1,2}/.test(n) || /^periodo/.test(n)) { seq.push({ k: 'sep', y: l.y }); return; }
      while ((d = ltData(t.slice(corta).replace(/^\s+/, '')))) { var e = t.slice(corta).length - t.slice(corta).replace(/^\s+/, '').length; if (!dt) dt = iso(d); corta += e + d.n; }
      if (corta && /^\s*(as\s*)?\d{1,2}[:h]\d{2}/.test(ltPlano(t.slice(corta)))) corta += ltPlano(t.slice(corta)).match(/^\s*(as\s*)?\d{1,2}[:h]\d{2}(:\d{2})?/)[0].length;
      vs = ltValores(t.slice(corta), ocr); vs.forEach(function (v) { v.i += corta; v.f += corta; });
      var rest = t.slice(corta); if (vs.length) { rest = ''; var at = corta; vs.forEach(function (v) { rest += t.slice(at, v.i) + ' '; at = v.f; }); rest += t.slice(at); }
      rest = rest.replace(/\bR\$/g, ' ').replace(/^\s*(às\s*)?\d{1,2}:\d{2}(:\d{2})?\b/i, ' ').replace(/^[\s·•|:;,.\-–—_*]+|[\s·•|:;,\-–—_*]+$/g, '').replace(/\s+/g, ' ');
      if (ocr) rest = rest.replace(/^(?:\S{1,2}\s+)(?=[A-ZÀ-Ú][a-zà-ú]{2,})/, function (x) { return /^(a|o|e|da|de|do|n)\s/i.test(x) ? x : ''; });
      n = ltPlano(rest);
      if (/(lancamentos|saidas|entradas|transacoes|agendamentos)\s+futur|^agendad[oa]s$|^proximos lancamentos/.test(n)) { futuro = true; seq.push({ k: 'sep', y: l.y }); return; }
      if (!vs.length) {
        topo = /\b(saldo|limite|disponivel|fatura)\b/.test(n); // o número grande logo abaixo não é lançamento
        var hc = {}, nc = 0; l.w.forEach(function (w) { var s = ltPlano(w.t), k = /^(creditos?|entradas?)\b/.test(s) ? 'c' : /^(debitos?|saidas?)\b/.test(s) ? 'd' : /^saldos?\b/.test(s) ? 's' : /^valor(es)?\b/.test(s) ? 'v' : /^(data|historico|descricao|lancamentos?|documento|movimentac(ao|oes))\b/.test(s) ? 'o' : ''; if (k) { nc++; if (k !== 'o') hc[k] = w; } });
        if (nc >= 2 && nc >= l.w.length / 3) { cols = hc; futuro = false; seq.push({ k: 'sep', y: l.y }); return; }
        if (dt) { cur = dt; sec = 0; futuro = false; seq.push({ k: 'data', y: l.y, d: dt }); if (rest.length < 3 || !/[a-zà-ú]{2}/i.test(rest)) return; }
        if (/^(entradas|creditos)$/.test(n)) sec = 1; else if (/^(saidas|debitos)$/.test(n)) sec = -1;
        if (/[a-zà-ú]{2}/i.test(rest) && !LT_LIXO.test(n) && l.y > 0) seq.push({ k: 'txt', y: l.y, h: l.h, t: rest }); else if (LT_LIXO.test(n)) seq.push({ k: 'lixo', y: l.y });
        return;
      }
      if (!dt && (m = t.match(/\b\d{2}\/\d{2}\/20\d{2}\b/)) && (d = ltData(m[0]))) { dt = iso(d); rest = rest.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); }
      if (dt) { cur = dt; sec = 0; }
      var tot = n.match(/\btotal (?:de |das? |dos? )?(entrada|credito|saida|debito)/);
      if (tot) { sec = /^[ec]/.test(tot[1]) ? 1 : -1; futuro = false; seq.push({ k: 'data', y: l.y, d: cur, tot: true }); return; }
      if ((/\bsaldo\b/.test(n) && !/saldo devedor/.test(n)) || /^s a l d o/.test(n)) { var u = vs[vs.length - 1]; seq.push({ k: 'saldo', y: l.y, s: u.v * (u.s || 1) }); return; }
      if (/^(sub ?total|total|limite|disponivel|valor total|resumo|pagamento minimo)\b/.test(n) || /^((entradas?|saidas?|creditos?|debitos?|e)[\s:]*)+$/.test(n)) { seq.push({ k: 'sep', y: l.y }); return; }
      if (futuro) return;
      if (topo && !dt && !/[a-zà-ú]{2}/i.test(rest)) { topo = false; seq.push({ k: 'sep', y: l.y }); return; }
      topo = false;
      var val = null, sal = null;
      if (cols && (cols.c || cols.d || cols.s)) vs.forEach(function (v) {
        px = ltX(l, { i: v.i + base, f: v.f + base }); if (!px) return; var mk = '', md = 1e9;
        Object.keys(cols).forEach(function (k) { var c = cols[k], z = Math.min(Math.abs(c.x1 - px.x1), Math.abs(c.x0 - px.x0), Math.abs((c.x0 + c.x1 - px.x0 - px.x1) / 2)); if (z < md) { md = z; mk = k; } });
        v.col = mk;
      });
      vs.forEach(function (v, i) { if (v.col === 's' || (!v.col && i && i === vs.length - 1)) sal = v; else if (!val && v.v) { val = v; if (!v.s && v.col === 'c') v.s = 1; if (v.col === 'd') v.s = -1; } });
      if (!val && sal && cols && (cols.v || cols.c || cols.d) && vs.length === 1) { seq.push({ k: 'saldo', y: l.y, s: sal.v * (sal.s || 1), t: rest }); return; }
      if (!val) { if (sal && sal.v) { val = sal; sal = null; } else return; }
      if (val.s < 0) menos = true;
      seq.push({ k: 'tx', y: l.y, h: l.h, d: cur, dl: !!dt, v: val.v, s: val.s, sec: sec, t: /[a-zà-ú]{2}/i.test(rest) ? rest.replace(/\s+\d{4,}$/, '') : '', a: [], b: [], sal: sal ? sal.v * (sal.s || 1) : null });
    });
    var tx = seq.filter(function (s) { return s.k === 'tx'; }), datas = seq.filter(function (s) { return s.k === 'data' && !s.tot; });
    // Data embaixo do lançamento (comprovantes em lista)
    if (tx.length && !tx[0].d && datas.length >= tx.length) { var ult = null; seq.forEach(function (s) { if (s.k === 'tx') ult = s; else if (s.k === 'data' && ult) { ult.d = s.d; ult = null; } }); }
    // Cada linha de texto solta vai para o lançamento mais perto, sem passar por cima de uma data.
    var emb = tx.filter(function (x) { return x.dl && x.t; }).length > tx.length / 2;
    seq.forEach(function (s, i) {
      if (s.k !== 'txt') return; var c = null, b = null, j;
      for (j = i - 1; j >= 0 && (seq[j].k === 'txt' || seq[j].k === 'tx' || seq[j].k === 'lixo'); j--) if (seq[j].k === 'tx') { c = seq[j]; break; }
      for (j = i + 1; j < seq.length && (seq[j].k === 'txt' || seq[j].k === 'tx' || seq[j].k === 'lixo'); j++) if (seq[j].k === 'tx') { b = seq[j]; break; }
      var dc = c ? s.y - c.y : 1e9, db = b ? b.y - s.y : 1e9, lim = 5 * s.h;
      if (b && b.dl && b.t) db = 1e9;
      if (emb && c) db = 1e9;
      if (b && !b.t && !b.b.length && c && c.t && !emb) dc += s.h; // valor sem nome puxa o texto de cima
      if (Math.min(dc, db) > lim) return;
      if (dc <= db) { if (c.b.length < 3) c.b.push(s.t); } else b.a.push(s.t);
    });
    // Sinal pela diferença do saldo
    var sl = seq.filter(function (s) { return s.k === 'saldo' || s.k === 'tx'; });
    var bate = function (a, b) { return Math.abs(a - b) < 0.006; };
    sl.forEach(function (x, i) {
      if (x.k !== 'tx' || x.s) return; var p = sl[i - 1], q = sl[i + 1], sa = function (o) { return o ? o.k === 'saldo' ? o.s : o.sal : null; };
      if (sa(x) != null && sa(p) != null) { if (bate(sa(p) + x.v, sa(x))) x.s = 1; else if (bate(sa(p) - x.v, sa(x))) x.s = -1; }
      if (!x.s && sa(x) != null && sa(q) != null) { if (bate(sa(q) + x.v, sa(x))) x.s = 1; else if (bate(sa(q) - x.v, sa(x))) x.s = -1; }
    });
    var pri = tx.filter(function (x) { return x.d; })[0], ultima = null;
    var rows = tx.map(function (x) {
      var desc = x.a.concat(x.t ? [x.t] : [], x.b).join(' ').replace(/\s*[-–]?\s*ag[eê]ncia:?\s*\d.*$/i, '').replace(/\s+/g, ' ').trim(), p = ltPlano(desc), s = x.s || x.sec, duv = false, data = x.d, sd = !x.d;
      if (!s) { s = LT_POS.test(p) ? 1 : LT_NEG.test(p) ? -1 : /credito/.test(p) ? 1 : 0; }
      if (!s) { s = menos ? 1 : -1; duv = !menos || ocr; }
      if (!data) { data = ultima || antes || (pri && pri.d) || todayISO(); duv = true; }
      ultima = data;
      return { data: data, valor: s * x.v, descricao: desc || (s > 0 ? 'Entrada' : 'Saída'), fitid: '', duv: duv || !desc, sd: sd };
    });
    // Data fora do período ou fora da ordem do extrato: provável erro de leitura.
    if (per) rows.forEach(function (r) { if (r.data >= per.de && r.data <= per.ate) return; r.duv = true; if (ocr && per.de.slice(0, 7) === per.ate.slice(0, 7)) r.data = per.de.slice(0, 8) + r.data.slice(8); });
    var sobe = 0; rows.forEach(function (r, i) { if (i) sobe += r.data > rows[i - 1].data ? 1 : r.data < rows[i - 1].data ? -1 : 0; });
    rows.forEach(function (r, i) { if (i && sobe && (r.data < rows[i - 1].data) === sobe > 0 && r.data !== rows[i - 1].data) r.duv = true; });
    return rows.filter(function (r) { return r.data <= todayISO() || !r.duv; });
  }
  /** Fotos em sequência costumam repetir o fim da anterior no começo da seguinte. */
  function ltJunta(a, b) { return ltEmenda(a, b) || ltEmenda(b, a) || a.concat(b); } // vale também se vierem fora de ordem
  function ltEmenda(a, b) {
    var ig = function (x, y) { return x.valor === y.valor && (x.data === y.data || ((x.sd || y.sd) && exChave(x.descricao) === exChave(y.descricao))); }; // sd = o print cortou a data
    for (var n = Math.min(a.length, b.length); n > 0; n--) {
      var ok = true; for (var i = 0; i < n && ok; i++) ok = ig(a[a.length - n + i], b[i]);
      if (ok && (n > 1 || exChave(a[a.length - 1].descricao) === exChave(b[0].descricao))) return a.slice(0, a.length - n).concat(a.slice(a.length - n).map(function (x, i) { return x.sd ? b[i] : x; }), b.slice(n));
    }
    return null;
  }
  function exLerVarios(files) {
    var lidos = files.filter(ltTipo), rows = [];
    if (!lidos.length && files.length === 1) return exLerArquivo(files[0]);
    if (lidos.length !== files.length) return Promise.reject({ msg: 'Envie vários arquivos só se forem fotos ou PDF. OFX, CSV e planilha: um por vez.' });
    if (files.length > 20) return Promise.reject({ msg: 'Envie no máximo 20 arquivos por vez.' });
    return files.reduce(function (pr, f, i) {
      return pr.then(function () { return ltTipo(f) === 'pdf' ? ltPdf(f) : ltImagem(f, files.length > 1 ? 'imagem ' + (i + 1) + ' de ' + files.length : 'imagem'); }).then(function (r) {
        rows = ltJunta(rows, ltLancamentos(r.w, r.ocr, rows.length ? rows[rows.length - 1].data : null));
      });
    }, Promise.resolve()).then(function () { ltFim(); rows.lido = true; return rows; }, function (e) { ltFim(); throw e; });
  }

  /* ---------- conferir com o original e corrigir ---------- */
  ACT['ex-ver'] = function () {
    var fs = UI.ext.lidos;
    if (fs.length === 1 && ltTipo(fs[0]) === 'pdf') { var w = window.open(URL.createObjectURL(fs[0]), '_blank'); if (!w) toast('Permita abrir janelas para ver o PDF.', true); return; }
    var us = fs.map(function (f) { return URL.createObjectURL(f); });
    openSheet('Extrato enviado', '<div class="ex-fotos">' + fs.map(function (f, i) { return ltTipo(f) === 'pdf' ? '<a class="btn" target="_blank" rel="noopener" href="' + us[i] + '">' + esc(f.name) + '</a>' : '<img src="' + us[i] + '" alt="' + esc(f.name) + '">'; }).join('') + '</div>', '', function () { us.forEach(function (u) { URL.revokeObjectURL(u); }); });
  };
  ACT['ex-corrige'] = function (el) {
    exPronto(); var x = UI.exCor = UI.ext.items[+el.getAttribute('data-i')];
    openSheet('Corrigir', '<p class="small"><b>' + esc(x._nome || x.banco) + '</b></p><div class="form-grid"><div class="field"><label for="ex-cd">Data</label><input id="ex-cd" type="date" value="' + x.data + '"></div><div class="field"><label for="ex-cv">Valor</label><input id="ex-cv" type="text" inputmode="decimal" value="' + esc(brl(x.valor).replace(/[^\d.,]/g, '')) + '"></div><div class="field full"><span class="rot">Este dinheiro</span><div class="chips"><button type="button" class="toggle" data-act="ex-lado" data-v="1" aria-pressed="' + (x._sig > 0) + '">Entrou</button><button type="button" class="toggle" data-act="ex-lado" data-v="-1" aria-pressed="' + (x._sig < 0) + '">Saiu</button></div></div></div>',
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-corrige-ok">Confirmar</button>');
  };
  ACT['ex-lado'] = function (el) { $all('[data-act="ex-lado"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); }); };
  ACT['ex-corrige-ok'] = function () {
    var x = UI.exCor, d = $('#ex-cd').value, v = Math.abs(parseValor($('#ex-cv').value)), s = +$('[data-act="ex-lado"][aria-pressed="true"]').getAttribute('data-v'), us = {};
    if (!d || !v) { toast('Informe a data e o valor.', true); return; }
    if (s !== x._sig) { x._cat = ''; x._s = 0; }
    x.data = d; x.valor = v; x._sig = s; x._duv = false; x._tal = false; x._ok = true; x.ref = refKey({ data: d, valor: s * v, descricao: x.banco });
    UI.ext.items.forEach(function (o) { if (o !== x && o._baixa) us[o._baixa] = 1; });
    x._baixa = null; var p = exBaixa(x, us); if (p) x._baixa = p.id;
    UI.ext.items.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a._i - b._i; });
    UI.ext.mexeu = true; closeSheet(); renderView();
  };
