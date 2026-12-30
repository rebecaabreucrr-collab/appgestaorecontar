  /* ================================================================== */
  /* Extrato: subir, classificar e guardar. Documento: ver e baixar.      */
  /* Vale para o Gestão e para a área de cada cliente (a contabilidade só */
  /* vê e baixa o documento).                                             */
  /* ================================================================== */

  /* ---------- texto do banco ---------- */
  function exChave(d) { return slugify(d).replace(/[\d.\/-]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function exLimpo(d) {
    var s = String(d || '').replace(/^\s*(pix\s+(enviado|recebido)|(ted|doc)\s+(enviad[oa]|recebid[oa])|pag(to|amento)?\s+boleto|deb(ito)?\s+aut(om[aá]tico)?|d[eé]bito|compra\s+(no\s+)?(cart[aã]o|d[eé]bito|cr[eé]dito)|pagto|pagamento)\b[\s·:.-]*/i, '')
      .replace(/\b(parc(ela)?s?|prest(a[cç][aã]o)?)(?![a-zà-ú])\.?\s*(n[º°o.]?\s*)?\d{1,2}\s*(\/|de)\s*\d{1,2}(?!\d)/i, ' ').replace(/\b\d{1,2}\s*[aªoº]?\s*(parc(ela)?|prest(a[cç][aã]o)?)(?![a-zà-ú])\s*(\/|de)\s*\d{1,2}(?!\d)/i, ' ').replace(/\b(parc(ela)?s?|prest(a[cç][aã]o)?)(?![a-zà-ú])\.?/i, ' ').replace(/\s*\(?\b\d{1,2}\s*(\/|de)\s*\d{1,2}\)?\s*$/i, '').replace(/\s+\d{3,}$/, '').replace(/\s+/g, ' ').replace(/^[\s·:.-]+|[\s·:.-]+$/g, '');
    if (s.length < 3) return String(d || '').trim();
    if (s === s.toUpperCase()) s = s.toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // Parcela no texto do banco. Com a palavra ("PARC 02/06", "PARCELA 2 DE 6", "2a parcela de 6") é certeza.
  // Só com números ("LOJA 08/10") pode ser data: se bater com o dia da compra, não é parcela; senão entra para conferir.
  var EX_PARC = [/\b(?:parc(?:ela)?s?|prest(?:acao)?)\b[^\d]{0,25}(\d{1,2})\s*(?:\/|\bde\b)\s*(\d{1,2})(?![\d\/])/, /\b(\d{1,2})\s*(?:a|ª|o|º)?\s*(?:parc(?:ela)?|prest(?:acao)?)\s*(?:\/|de)\s*(\d{1,2})(?![\d\/])/, /(?:^|[\s(*-])p?(\d{1,2})\s*(?:\/|\bde\b)\s*(\d{1,2})\)?\s*$/];
  function exParcela(d, data) {
    var s = slugify(d);
    for (var i = 0; i < 3; i++) {
      var m = s.match(EX_PARC[i]), n = m ? +m[1] : 0, de = m ? +m[2] : 0;
      if (n < 1 || de < 2 || n > de) continue;
      if (i < 2) return { n: n, de: de };
      if (de <= 12 && data) {
        var df = (parseISO(data) - new Date(+data.slice(0, 4), de - 1, n)) / 864e5; if (df < -60) df += 365;
        if (df >= -3 && df <= 40) return null;
      }
      return { n: n, de: de, duv: true };
    }
    return null;
  }
  function exLerParc(t) { var m = String(t || '').match(/^(\d+)\/(\d+)$/); return m ? { n: +m[1], de: +m[2] } : null; }
  function exMes(s, k) { var a = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + k; return iso(new Date(a, m, Math.min(+s.slice(8, 10), new Date(a, m + 1, 0).getDate()))); }

  /* ---------- categoria em um menu só, separada por grupo ---------- */
  // Valor do menu: "grupo|categoria". O grupo define tipo e natureza.
  var EX_GR = { receita: ['Receitas', 'Receita', 'green'], fixa: ['Despesas fixas', 'Despesa fixa, todo mês', 'orange'], variavel: ['Despesas variáveis', 'Despesa variável', 'yellow'], investimento: ['Investimentos', 'Investimento', 'blue'], aporte: ['Aportes dos sócios', 'Dinheiro do sócio que entrou', 'purple'], retirada: ['Retiradas dos sócios', 'Dinheiro que o sócio tirou', 'purple'] };
  function exLado(sig) { return sig > 0 ? ['receita', 'aporte'] : ['fixa', 'variavel', 'investimento', 'retirada']; }
  function exListaDe(g) { return 'fi.cat.' + (g === 'aporte' || g === 'retirada' ? 'socio' : g); }
  function exOpcoes(g) {
    var fora = g === 'aporte' ? 'Distribuição de lucros' : g === 'retirada' ? 'Aporte de capital' : '';
    return opcoes(exListaDe(g)).filter(function (o) { return !fora || o.t !== fora; });
  }
  function exGrupo(l) { return l.tipo === 'despesa' ? natureza(l) || 'variavel' : l.tipo; }
  function exCampos(v) { var g = v.split('|')[0], d = g === 'fixa' || g === 'variavel'; return { tipo: d ? 'despesa' : g, natureza: d ? g : '', categoria: v.slice(g.length + 1) }; }
  [1, -1].forEach(function (sig) {
    var id = 'ex.cat.' + (sig > 0 ? 'entra' : 'sai');
    OPC_NOME[id] = function (t) { return t.slice(t.indexOf('|') + 1); };
    OPC_ADAPT[id] = {
      get: function () {
        var out = [], tem = {};
        exLado(sig).forEach(function (g) {
          exOpcoes(g).map(function (o) { return { t: g + '|' + o.t, c: o.c, g: EX_GR[g][0] }; }).concat(arr(UI.ext && UI.ext.novas).filter(function (v) { return v.split('|')[0] === g; }).map(function (v) { return { t: v, c: EX_GR[g][2], g: EX_GR[g][0] }; }))
            .forEach(function (o) { if (!tem[o.t]) { tem[o.t] = 1; out.push(o); } });
        });
        return out;
      },
      // Cor, ordem e × mudam a lista de verdade do grupo; as outras telas acompanham.
      set: function (list) {
        return exLado(sig).reduce(function (p, g) {
          var novo = list.filter(function (o) { return o.t.split('|')[0] === g; }).map(function (o) { return { t: o.t.slice(g.length + 1), c: o.c }; });
          var antes = exOpcoes(g).map(function (o) { return { t: o.t, c: o.c }; });
          if (JSON.stringify(novo) === JSON.stringify(antes)) return p;
          var todas = opcoes(exListaDe(g)), escondidas = todas.filter(function (o) { return !antes.some(function (a) { return a.t === o.t; }); });
          return p.then(function () { if (UI.ext) UI.ext.novas = UI.ext.novas.filter(function (v) { return v.split('|')[0] !== g; }); return opcSalvar(exListaDe(g), novo.concat(escondidas)); });
        }, Promise.resolve());
      },
      criar: function (nome, pop, usar) {
        pop.querySelector('.dd-busca').hidden = true; var limpar = pop.querySelector('.dd-limpar'); if (limpar) limpar.hidden = true;
        var box = pop.querySelector('.dd-lista');
        box.innerHTML = '<p class="small ex-onde"><b>' + esc(nome) + '</b><br>Onde isso entra no relatório?</p>' + exLado(sig).map(function (g) { return '<div class="dd-op"><button type="button" class="ex-gr dd-esc-gr" data-gr="' + g + '">' + chip(EX_GR[g][1], EX_GR[g][2], true) + '</button></div>'; }).join('');
        box.addEventListener('click', function (e) {
          var b = e.target.closest('[data-gr]'); if (!b) return;
          e.stopPropagation(); // o menu não trata este toque
          var g = b.getAttribute('data-gr'), l = opcoes(exListaDe(g)).slice();
          box.style.pointerEvents = 'none';
          if (!l.some(function (o) { return o.t === nome; })) l.push({ t: nome, c: EX_GR[g][2] });
          opcSalvar(exListaDe(g), l).then(function () { usar(g + '|' + nome); });
        });
      }
    };
  });
  DD_ALVO.extrato = {
    item: function (i) { return UI.ext && UI.ext.items[+i]; },
    mudou: function (x, k, v) {
      x._s = v ? 1 : 0; UI.ext.mexeu = true;
      var n = v ? exSugere(x) : 0;
      renderView();
      if (n) toast(n === 1 ? 'Sugeri o mesmo para outro lançamento igual. Confira.' : 'Sugeri o mesmo para outros ' + n + ' lançamentos iguais. Confira.');
    }
  };

  /* ---------- o que o app já sabe ---------- */
  /** Classificações anteriores por texto do banco: a mais recente vale; se as últimas divergem, fica para conferir. */
  function exMemoria() {
    var m = {};
    lancs().filter(function (l) { return l.categoria; }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : b.id - a.id; }).forEach(function (l) {
      var k = sinal(l) + exChave(l.banco || l.descricao), v = exGrupo(l) + '|' + l.categoria;
      if (!m[k]) m[k] = { cat: v, nome: l.banco && l.descricao !== l.banco ? l.descricao : '', cliente: l.cliente, n: 1, certo: true };
      else if (m[k].n++ < 5 && m[k].cat !== v) m[k].certo = false;
    });
    return m;
  }
  function exRegra(t) {
    var s = slugify(t.descricao), lado = exLado(t.valor);
    for (var i = 0; i < FIN_REGRAS.length; i++) {
      if (!FIN_REGRAS[i][0].test(s) || (FIN_REGRAS[i][1] === 'receita') !== t.valor > 0) continue;
      var c = FIN_REGRAS[i][2], g = lado.filter(function (x) { return exOpcoes(x).some(function (o) { return o.t === c; }); })[0];
      if (g) return g + '|' + c;
      if (FIN_REGRAS[i][3]) return FIN_REGRAS[i][3] + '|' + c; // categoria nova: entra na lista ao guardar
    }
    return '';
  }
  function exPerto(a, b) { a = Math.abs(num(a)); b = Math.abs(num(b)); return Math.abs(a - b) <= Math.max(0.05, b * 0.05); }
  function exMesma(l, x) { return sinal(l) === x._sig && exChave(l.banco || l.descricao) === exChave(x.banco); }
  /** Parcela que já estava lançada como "a pagar" e agora chegou no extrato. */
  function exBaixa(x, usadas) {
    var c = lancs().filter(function (l) {
      if (!isPend(l) || !l.parcela || usadas[l.id] || !exMesma(l, x)) return false;
      var p = exLerParc(l.parcela); if (!p) return false;
      return x._p ? p.n === x._p.n && p.de === x._p.de && exPerto(l.valor, x.valor) : Math.abs(num(l.valor) - x.valor) < 0.01 && Math.abs(parseISO(l.data) - parseISO(x.data)) <= 20 * 864e5;
    });
    return c.sort(function (a, b) { return Math.abs(a.valor - x.valor) - Math.abs(b.valor - x.valor) || Math.abs(parseISO(a.data) - parseISO(x.data)) - Math.abs(parseISO(b.data) - parseISO(x.data)); })[0] || null;
  }
  function exTemNova(x) { return UI.ext.items.some(function (o) { return o !== x && o._ok && !o._dup && o._p && o._p.de === x._p.de && o._p.n > x._p.n && o._sig === x._sig && exPerto(o.valor, x.valor) && exChave(o.banco) === exChave(x.banco); }); }
  /** Parcelas dos próximos meses que ainda não existem no app. */
  function exFaltam(x) {
    if (!x._p || !x._ok || x._dup || x._upd || x._p.n >= x._p.de || exTemNova(x)) return [];
    var tem = {}, out = [];
    lancs().forEach(function (l) { var p = l.parcela && exLerParc(l.parcela); if (p && p.de === x._p.de && exMesma(l, x) && exPerto(l.valor, x.valor)) tem[p.n] = 1; });
    for (var k = 1; k <= x._p.de - x._p.n; k++) if (!tem[x._p.n + k]) out.push({ data: exMes(x.data, k), n: x._p.n + k });
    return out;
  }
  function exSugere(x) {
    var n = 0;
    UI.ext.items.forEach(function (o) {
      if (o === x || o._dup || o._upd || !o._ok || o._sig !== x._sig || o._s === 1 || exChave(o.banco) !== exChave(x.banco)) return;
      if (x._cat && o._cat !== x._cat) { o._cat = x._cat; o._s = 2; n++; }
      if (x._nome && !o._nome) o._nome = x._nome;
    });
    return n;
  }

  /* ---------- ler o arquivo ---------- */
  function exCodigo(l) { return (CLI ? 'C' + CLI.id : 'G') + '-' + l.id; }
  function exLerArquivo(file) {
    return file.arrayBuffer().then(function (b) {
      if (/\.xlsx$/i.test(file.name)) return xlsxLer(b);
      var t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('windows-1252').decode(b); }
      return /<OFX>|<STMTTRN>/i.test(t) ? parseOFX(t) : parseCSV(t);
    });
  }
  function exCarregar(rows, files, guard) {
    var refs = {}, iguais = {}, mesmos = {}, porCod = {}, mem = exMemoria(), usadas = {}, novas = [];
    var ik = function (data, v, d) { return data + '|' + num(v).toFixed(2) + '|' + exChave(d); };
    lancs().forEach(function (l) {
      porCod[exCodigo(l)] = l; if (isPend(l)) return;
      if (l.ref) refs[l.ref] = (refs[l.ref] || 0) + 1;
      var mm = dataCaixa(l) + '|' + (sinal(l) * Math.abs(num(l.valor))).toFixed(2); mesmos[mm] = (mesmos[mm] || 0) + 1;
      iguais[ik(dataCaixa(l), sinal(l) * Math.abs(num(l.valor)), l.banco || l.descricao)] = (iguais[ik(dataCaixa(l), sinal(l) * Math.abs(num(l.valor)), l.banco || l.descricao)] || 0) + 1;
    });
    var items = rows.filter(function (t) { return t.data && t.valor; }).map(function (t) {
      var ref = refKey(t), i = ik(t.data, t.valor, t.descricao), l = t.cod && porCod[t.cod];
      var x = { data: t.data, valor: Math.abs(t.valor), _sig: t.valor > 0 ? 1 : -1, banco: trunc(t.descricao, 200), ref: ref, forma: formaFrom(t.descricao), _nome: t.nome && t.nome !== t.descricao ? trunc(t.nome, 200) : '', _cat: t.cat || '', _s: t.cat ? 1 : 0, _ok: true, _cliente: t.cliente || '' };
      if (t.cat && !opcoes('ex.cat.' + (x._sig > 0 ? 'entra' : 'sai')).some(function (o) { return o.t === t.cat; }) && novas.indexOf(t.cat) < 0) novas.push(t.cat);
      if (l) { // linha da planilha baixada daqui: só o que a pessoa mudou
        var c = t.cat ? exCampos(t.cat) : { tipo: x._sig === sinal(l) ? l.tipo : x._sig > 0 ? 'receita' : 'despesa', natureza: l.natureza, categoria: '' }, m = {}, nome = exNomeDe(l);
        if (t.nome && t.nome !== nome) m.descricao = trunc(t.nome, 200);
        if (c.tipo !== l.tipo || c.categoria !== (l.categoria || '') || (c.tipo === 'despesa' && c.natureza !== natureza(l))) { m.tipo = c.tipo; m.natureza = c.natureza; m.categoria = c.categoria; }
        if (Math.abs(x.valor - Math.abs(num(l.valor))) > 0.004) m.valor = x.valor;
        if (t.data !== dataCaixa(l)) { m.pago_em = t.data; if (l.data === dataCaixa(l)) m.data = t.data; }
        x._nome = t.nome || nome; x.banco = l.banco || l.descricao;
        if (Object.keys(m).length) x._upd = { id: l.id, m: m }; else x._dup = true;
        return x;
      }
      if (refs[ref]) { refs[ref]--; if (iguais[i]) iguais[i]--; x._dup = true; } else if (iguais[i]) { iguais[i]--; x._dup = true; }
      var mk = t.data + '|' + num(t.valor).toFixed(2); x._duv = !!t.duv;
      if (x._dup) mesmos[mk]--; else if (rows.lido && mesmos[mk] > 0) { mesmos[mk]--; x._tal = true; x._ok = false; } // mesma data e valor, escrito de outro jeito
      var s = mem[x._sig + exChave(t.descricao)];
      if (!x._dup && !t.cod) x._p = exParcela(t.descricao, t.data);
      var p = !x._dup && exBaixa(x, usadas);
      if (p) { usadas[p.id] = 1; x._baixa = p.id; x._p = exLerParc(p.parcela); if (!x._cat) { x._cat = p.categoria ? exGrupo(p) + '|' + p.categoria : ''; x._s = p.categoria ? 1 : 0; } x._nome = x._nome || p.descricao; x._cliente = p.cliente; }
      if (!x._cat && s) { x._cat = s.cat; x._s = s.certo && !(x._p && x._p.duv) ? 1 : 2; }
      if (s) { x._nome = x._nome || s.nome; x._cliente = x._cliente || s.cliente; }
      if (!x._cat && (x._cat = exRegra(t))) { x._s = 2; if (novas.indexOf(x._cat) < 0 && !exOpcoes(x._cat.split('|')[0]).some(function (o) { return o.t === exCampos(x._cat).categoria; })) novas.push(x._cat); }
      return x;
    });
    items.forEach(function (x, i) { x._i = i; });
    items.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a._i - b._i; });
    UI.ext = { items: items, novas: novas, arquivo: files.length > 1 ? files.length + ' arquivos' : files[0].name, files: guard && !/\.xlsx$/i.test(files[0].name) ? files : [], lidos: rows.lido ? files : null, so: '', mexeu: false };
  }

  /* ---------- telas ---------- */
  function exPassos(n) {
    return '<ol class="passos">' + ['Subir o extrato', 'Dizer o que é cada um', 'Ver e baixar'].map(function (t, i) {
      return '<li' + (i === n ? ' class="on" aria-current="step"' : i < n ? ' class="fez"' : '') + '><b>' + (i < n ? icon('check') : i + 1) + '</b><span>' + t + '</span></li>';
    }).join('') + '</ol>';
  }
  VIEWS.extrato = function () {
    if (LEITURA) return { title: 'Subir extrato', wide: true, body: finAbas('lancamentos') + '<div class="empty card"><p>Somente o cliente sobe o extrato.</p></div>' };
    return UI.ext ? exClassificar() : { title: 'Subir extrato', wide: true, back: '#/lancamentos', body: finAbas('lancamentos') + exPassos(0) +
      '<section class="card ex-sobe"><label class="drop"><input type="file" accept=".ofx,.csv,.txt,.xlsx,.pdf,application/pdf,image/*" multiple data-fin-ext class="so-leitor">' + icon('upload') + '<b>Escolher o extrato</b><span class="small muted">PDF, foto ou print da tela, OFX, CSV ou a planilha do aplicativo</span><span class="ex-lendo" id="ex-lendo" role="status" hidden></span></label>' +
      '<div class="ex-sobe-b"><button class="btn" data-act="ex-modelo">' + icon('download') + 'Baixar planilha modelo</button><label class="ex-guarda"><input type="checkbox" id="imp-guard" checked> Guardar o arquivo do banco como anexo</label></div></section>' +
      '<section class="card"><div class="card-head"><h2>Onde pegar o arquivo</h2></div><p class="small">No aplicativo ou site do banco, abra <b>Extrato</b>, escolha o mês e toque em <b>Exportar</b> ou <b>Compartilhar</b>. O <b>OFX</b> é o mais exato. Se não tiver, use o <b>PDF</b> ou tire um print da tela do extrato. Pode escolher vários prints de uma vez, na ordem.</p><p class="small muted">O que já foi importado antes é reconhecido e não entra de novo.</p></section>' };
  };
  function exNome(x, i) {
    var n = x._nome || x.banco;
    return (x._dup ? '<b>' + esc(n) + '</b>' : '<button type="button" class="ex-nm" data-act="ex-nome" data-i="' + i + '" title="Clique para editar">' + esc(n) + '</button>') + (slugify(n) !== slugify(x.banco) ? '<small class="ex-bk">' + esc(x.banco) + '</small>' : '');
  }
  function exParcHTML(x, i) {
    if (x._upd) return '<small class="ex-pf">Vai atualizar o que já está no aplicativo</small>';
    if (x._dup || !x._ok || !x._p) return '';
    var f = exFaltam(x), t = 'Parcela ' + x._p.n + ' de ' + x._p.de + (x._p.duv ? '?' : '');
    return (x._baixa ? '<b class="ex-pa">' + t + '</b>' : '<button type="button" class="ex-pa" data-act="ex-parc" data-i="' + i + '">' + t + '</button>') +
      '<small class="ex-pf">' + (x._baixa ? 'Dá baixa na parcela que já estava lançada. ' : '') + (f.length ? (f.length === 1 ? 'Lança a de ' + fmtDate(f[0].data) : 'Lança mais ' + f.length + ', de ' + fmtDate(f[0].data) + ' a ' + fmtDate(f[f.length - 1].data)) : x._p.n === x._p.de ? 'É a última' : x._baixa ? '' : exTemNova(x) ? 'A próxima já está neste extrato' : 'As próximas já estão lançadas') + '</small>';
  }
  function exClassificar() {
    var E = UI.ext, it = E.items, vai = it.filter(function (x) { return x._ok && !x._dup; }), ent = 0, sai = 0, fut = 0, pa = 0;
    vai.forEach(function (x) { if (!x._upd) { if (x._sig > 0) ent += x.valor; else sai += x.valor; } if (x._p && !exTemNova(x)) { pa++; fut += exFaltam(x).length; } });
    var falta = vai.filter(function (x) { return !x._cat; }).length, dup = it.filter(function (x) { return x._dup; }).length;
    var linhas = it.map(function (x, i) {
      if (E.so && (x._dup || !x._ok || (E.so === 'falta' ? x._cat : E.so === 'parc' ? !x._p : x._s !== 2))) return '';
      var off = x._dup || !x._ok, lista = 'ex.cat.' + (x._sig > 0 ? 'entra' : 'sai');
      var st = x._dup ? ['Já estava', 'gray'] : x._tal && !x._ok ? ['Talvez já esteja', 'orange'] : x._ok && x._duv ? ['Confira o valor', 'orange'] : !x._ok ? ['Não entra', 'gray'] : !x._cat ? ['Falta', 'red'] : x._s === 2 ? ['Confira', 'orange'] : x._upd ? ['Mudou', 'blue'] : ['Certo', 'green'];
      return '<div class="ex-l' + (off ? ' off' : '') + '" data-i="' + i + '"><label class="ex-c"><input type="checkbox" data-ex-ok="' + i + '" aria-label="Guardar ' + esc(x._nome || x.banco) + '"' + (x._ok && !x._dup ? ' checked' : '') + (x._dup ? ' disabled' : '') + '></label>' +
        '<div class="ex-d"><div class="ex-n">' + exNome(x, i) + '</div>' + (x._dup || !E.lidos ? '<small>' + fmtDate(x.data) + '</small>' : '<button type="button" class="ex-dt" data-act="ex-corrige" data-i="' + i + '" title="Corrigir data e valor">' + fmtDate(x.data) + '</button>') + exParcHTML(x, i) + '</div>' +
        '<div class="ex-v ' + (x._sig > 0 ? 'in' : 'out') + '">' + (x._dup || !E.lidos ? (x._sig > 0 ? '+ ' : '− ') + esc(brl(x.valor)) : '<button type="button" class="ex-vl" data-act="ex-corrige" data-i="' + i + '" title="Corrigir data e valor">' + (x._sig > 0 ? '+ ' : '− ') + esc(brl(x.valor)) + '</button>') + '</div>' +
        '<div class="ex-m"><span class="ex-rot">Categoria</span>' + (x._dup ? '<span class="dd dd-travado">—</span>' : ddBtn(lista, x._cat, false, 'data-alvo="extrato" data-id="' + i + '" data-k="_cat"').replace('<span class="dd-vazio">—</span>', '<span class="dd-vazio">O que foi isso?</span>')) + '</div>' +
        '<div class="ex-s">' + (st[0] === 'Confira' ? '<button type="button" class="ex-cf" data-act="ex-confere" data-i="' + i + '" title="Está certo">' + chip('Confira', 'orange') + '</button>' : chip(st[0], st[1])) + '</div></div>';
    }).join('');
    return { title: 'Classificar', wide: true, back: '#/lancamentos',
      actions: '<button class="btn" data-act="ex-troca"><span class="hide-mobile">Trocar arquivo</span><span class="so-mobile">Trocar</span></button><button class="btn btn-primary" data-act="ex-guardar"' + (vai.length ? '' : ' disabled') + '>Guardar ' + vai.length + '</button>',
      body: finAbas('lancamentos') + exPassos(1) + '<div class="fin-sum ex-sum">' + caixinha('Entrou', ent, 'in') + caixinha('Saiu', sai, 'out') + caixinha('Falta dizer o que é', String(falta)) + caixinha('Já estava no aplicativo', String(dup)) + (fut ? caixinha('Parcelas nos próximos meses', String(fut)) : '') + '</div>' +
        '<p class="small muted ex-dica">' + esc(E.arquivo) + '. Clique no lançamento para mudar o nome. Ao classificar um, os outros iguais recebem a mesma sugestão: se estiver certa, toque em Confira. Desmarque o que não for da empresa.</p>' + (E.lidos ? '<p class="ex-av"><b>Lido de PDF ou imagem.</b> Compare com o original antes de guardar. Para corrigir, clique na data ou no valor. <button type="button" class="btn btn-sm" data-act="ex-ver">Ver original</button></p>' : '') +
        (pa ? '<p class="ex-av"><b>' + (pa === 1 ? '1 compra parcelada' : pa + ' compras parceladas') + ' neste extrato.</b> ' + (fut ? (fut === 1 ? 'A próxima parcela será lançada no outro mês.' : 'As próximas ' + fut + ' parcelas serão lançadas nos outros meses.') : 'As próximas parcelas já estão lançadas.') + '</p>' : '') +
        '<div class="chips ex-so">' + [['', 'Todos'], ['falta', 'Só o que falta'], ['confira', 'Só para conferir'], ['parc', 'Só parcelados']].map(function (s) { return '<button class="toggle" data-act="ex-so" data-v="' + s[0] + '" aria-pressed="' + (E.so === s[0]) + '">' + s[1] + '</button>'; }).join('') + '</div>' +
        '<div class="ex-lista"><div class="ex-l ex-cab"><span></span><span>Lançamento</span><span class="num">Valor</span><span>Categoria</span><span>Situação</span></div>' + (linhas || '<p class="ex-vazio">Nada aqui. Tudo certo.</p>') + '</div>' };
  }
  ACT['fin-import'] = function () { if (UI.route.name === 'extrato') renderView(); else go('#/extrato'); };
  ACT['ex-troca'] = function () { if (UI.ext.mexeu && !confirm('Trocar o arquivo? O que você classificou aqui e ainda não guardou se perde.')) return; UI.ext = null; renderView(true); };
  ACT['ex-so'] = function (el) { UI.ext.so = el.getAttribute('data-v'); renderView(); };
  ACT['ex-confere'] = function (el) { var x = UI.ext.items[+el.getAttribute('data-i')]; x._s = 1; if (x._p) delete x._p.duv; UI.ext.mexeu = true; renderView(); };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.hasAttribute) return;
    if (el.hasAttribute('data-ex-ok') && UI.ext) { UI.ext.items[+el.getAttribute('data-ex-ok')]._ok = el.checked; UI.ext.mexeu = true; renderView(); }
    if (el.hasAttribute('data-fin-ext') && el.files && el.files[0]) {
      var fs = [].slice.call(el.files), guard = $('#imp-guard') && $('#imp-guard').checked;
      if (LT.lendo) return; LT.lendo = true; el.disabled = true;
      exLerVarios(fs).then(function (rows) {
        LT.lendo = false; if (UI.route.name !== 'extrato') return; // saiu da página enquanto lia
        el.disabled = false; el.value = '';
        if (!rows.length) { toast(rows.lido ? 'Não encontrei lançamentos. Use uma imagem nítida, com data e valor aparecendo, ou o PDF do banco.' : 'Não encontrei lançamentos nesse arquivo. Use PDF, foto, OFX, CSV ou a planilha do aplicativo.', true); return; }
        exCarregar(rows, fs, guard); el.blur(); renderView(true);
      }).catch(function (e) { LT.lendo = false; el.disabled = false; el.value = ''; if (e && /cancelou/.test(e.message || '')) return; toast((e && e.msg) || 'Não consegui ler esse arquivo. Use PDF, foto, OFX, CSV ou a planilha do aplicativo.', true); });
    }
  });
  window.addEventListener('beforeunload', function (e) { if (UI.ext && UI.ext.mexeu) { e.preventDefault(); e.returnValue = ''; } });

  // Nome editado no próprio lançamento: Enter ou clicar fora guarda, Esc desiste.
  var exEd = null, exAperta = false;
  ACT['ex-nome'] = function (el) {
    var i = +el.getAttribute('data-i'), x = UI.ext.items[i], c = el.parentNode, nomes = {};
    UI.ext.items.forEach(function (o) { if (o._nome) nomes[o._nome] = 1; });
    c.innerHTML = '<input class="ex-in" type="text" maxlength="200" aria-label="Nome do lançamento" list="ex-nomes" autocomplete="off" value="' + esc(x._nome || x.banco) + '"><datalist id="ex-nomes">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><small class="ex-bk">' + esc(x.banco) + '</small>' +
      (x._p || x._upd ? '' : '<button type="button" class="ex-pa" data-act="ex-parc" data-i="' + i + '">Informar parcelas</button>');
    exEd = { i: i, c: c, x: x }; var inp = $('input', c); inp.focus(); inp.select();
  };
  function exPronto(desiste) {
    if (!exEd) return; var n = exEd, inp = $('input', n.c); exEd = null; if (!inp) return;
    if (!desiste) { var v = inp.value.trim(); n.x._nome = v === n.x.banco ? '' : v; if (n.x._upd && v) n.x._upd.m.descricao = v; UI.ext.mexeu = true; }
    n.c.innerHTML = exNome(n.x, n.i);
  }
  document.addEventListener('pointerdown', function () { exAperta = true; }, true);
  document.addEventListener('pointerup', function () { exAperta = false; setTimeout(function () { if (exEd && document.activeElement !== $('input', exEd.c)) exPronto(); }, 60); }, true);
  document.addEventListener('click', function (e) { if (exEd && !exEd.c.contains(e.target)) exPronto(); }, true);
  document.addEventListener('focusout', function (e) { if (exEd && e.target.className === 'ex-in' && !exAperta && !exEd.c.contains(e.relatedTarget)) exPronto(); });
  document.addEventListener('keydown', function (e) { if (e.target.className === 'ex-in' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); exPronto(e.key === 'Escape'); } });

  // Parcelas: corrigir o que veio do banco ou informar quando ele não escreve.
  ACT['ex-parc'] = function (el) {
    var i = +el.getAttribute('data-i'); exPronto();
    var x = UI.ext.items[i], p = x._p || { n: 1, de: 3 }; UI.exParc = x;
    var campo = function (id, rot, v, min) { return '<div class="field"><label for="' + id + '">' + rot + '</label><input id="' + id + '" type="number" inputmode="numeric" min="' + min + '" max="99" value="' + v + '" data-ex-parc></div>'; };
    openSheet('Parcelas', '<p class="small"><b>' + esc(x._nome || x.banco) + '</b><br>' + fmtDate(x.data) + ', ' + esc(brl(x.valor)) + '</p><div class="form-grid">' + campo('ex-n', 'Esta é a parcela', p.n, 1) + campo('ex-de', 'De um total de', p.de, 2) + '</div><p id="ex-pt"></p>',
      (x._p ? '<button class="btn" data-act="ex-parc-nao" style="margin-right:auto">Não é parcelado</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-parc-ok">Confirmar</button>');
    exParcTexto();
  };
  function exParcLer() { var n = +$('#ex-n').value, d = +$('#ex-de').value; return n >= 1 && d >= 2 && n <= d && d <= 99 && n % 1 === 0 && d % 1 === 0 ? { n: n, de: d } : null; }
  function exParcTexto() {
    var x = UI.exParc, p = exParcLer(), k = p ? p.de - p.n : 0;
    $('#ex-pt').textContent = !p ? 'Confira os números das parcelas.' : !k ? 'É a última parcela: não há mais nada para lançar.' : 'Vai lançar ' + (k === 1 ? 'mais 1 parcela de ' + brl(x.valor) + ', em ' + fmtDate(exMes(x.data, 1)) : 'mais ' + k + ' parcelas de ' + brl(x.valor) + ', de ' + fmtDate(exMes(x.data, 1)) + ' a ' + fmtDate(exMes(x.data, k))) + ', como ' + (x._sig > 0 ? 'a receber.' : 'a pagar.');
    $('[data-act="ex-parc-ok"]').disabled = !p;
  }
  document.addEventListener('input', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-ex-parc')) exParcTexto(); });
  ACT['ex-parc-ok'] = function () { UI.exParc._p = exParcLer(); UI.ext.mexeu = true; closeSheet(); renderView(); };
  ACT['ex-parc-nao'] = function () { UI.exParc._p = null; UI.ext.mexeu = true; closeSheet(); renderView(); };

  /* ---------- guardar ---------- */
  ACT['ex-guardar'] = function (el) {
    var E = UI.ext, vai = E.items.filter(function (x) { return x._ok && !x._dup; }), n = vai.length, sem = vai.filter(function (x) { return !x._cat; }).length, nf = 0, meses = [];
    if (!n) return;
    el.disabled = true; el.textContent = 'Guardando…'; // enquanto grava, não repete
    var monta = function (x) {
      var o = Object.assign({ data: x.data, valor: x.valor, status: 'pago', pago_em: x.data, forma: x.forma, banco: x.banco, ref: x.ref, descricao: x._nome || x.banco, cliente: x._cliente || nomeDoExtrato(x.banco), parcela: x._p ? x._p.n + '/' + x._p.de : '' }, x._cat ? exCampos(x._cat) : { tipo: x._sig > 0 ? 'receita' : 'despesa', natureza: x._sig > 0 ? '' : 'variavel', categoria: '' });
      if (x._p) o.descricao = x._nome || exLimpo(x.banco);
      return o;
    };
    // Cada compra vai junto com as próximas parcelas dela: se a internet cair no meio, repetir não duplica.
    var lotes = [[]], novos = vai.filter(function (x) { return !x._upd && !x._baixa; });
    var futuras = function (x, base, grupo) { return exFaltam(x).map(function (f) { return Object.assign({}, base, { data: f.data, status: 'pendente', pago_em: '', ref: '', forma: '', anexos: [], observacoes: '', parcela: f.n + '/' + x._p.de, grupo: grupo }); }); };
    var todosMontados = vai.filter(function (x) { return !x._upd; }).map(function (x, k) {
      var base = monta(x), p = x._baixa && byId(lancs(), x._baixa), g = (p && p.grupo) || (x._p ? 'p' + Date.now().toString(36) + k : ''), f = futuras(x, base, g);
      base.grupo = g; nf += f.length; meses.push(x.data.slice(0, 7));
      return { x: x, linhas: (x._baixa ? [] : [base]).concat(f), baixa: x._baixa ? base : null };
    });
    todosMontados.forEach(function (m) { if (!m.linhas.length) return; var u = lotes[lotes.length - 1]; if (u.length && u.reduce(function (a, q) { return a + q.linhas.length; }, 0) + m.linhas.length > 300) lotes.push(u = []); u.push(m); });
    var cats = {}; vai.forEach(function (x) { if (x._cat && E.novas.indexOf(x._cat) >= 0) cats[x._cat] = 1; });
    var p = E.files.length ? Promise.all(E.files.map(function (f) { return uploadOne(f).catch(function () { return null; }); })) : Promise.resolve([]);
    p.then(function (a) {
      a = a.filter(Boolean); if (a.length && novos.length) { var q = todosMontados.filter(function (m) { return !m.baixa; })[0].linhas[0]; q.anexos = a; q.observacoes = 'Importado do extrato ' + E.arquivo; E.files = []; }
      return Object.keys(cats).reduce(function (pr, v) { return pr.then(function () { var c = exCampos(v).categoria, id = exListaDe(v.split('|')[0]), l = opcoes(id).slice(); if (l.some(function (o) { return o.t === c; })) return null; l.push({ t: c, c: EX_GR[v.split('|')[0]][2] }); return opcSalvar(id, l); }); }, Promise.resolve());
    }).then(function () {
      return lotes.reduce(function (pr, lote) {
        return pr.then(function () {
          if (!lote.length) return null;
          return api('POST', 'lancamentos/bulk', { items: lote.reduce(function (a, m) { return a.concat(m.linhas); }, []) }).then(function (rows) { S.lancamentos = arr(rows).concat(S.lancamentos); lote.forEach(function (m) { if (!m.baixa) m.x._dup = true; }); });
        });
      }, Promise.resolve());
    }).then(function () {
      var muda = function (id, m, x) { return api('PUT', 'lancamentos/' + id, m).then(function (s) { var l = byId(lancs(), id); if (l) Object.assign(l, s); x._dup = true; }); };
      return vai.reduce(function (pr, x) {
        return pr.then(function () {
          if (x._upd) { var m = x._upd.m; if (x._cat) Object.assign(m, exCampos(x._cat)); return muda(x._upd.id, m, x); }
          if (!x._baixa || x._dup) return null;
          var b = todosMontados.filter(function (q) { return q.x === x; })[0].baixa; delete b.data; delete b.grupo; // o vencimento continua o mesmo
          return muda(x._baixa, b, x);
        });
      }, Promise.resolve());
    }).then(function () { return guardarNomes(todosMontados.map(function (m) { return m.baixa || m.linhas[0]; }).filter(Boolean)); }).then(function () {
      UI.ext = null; meses.sort();
      toast((n === 1 ? '1 lançamento guardado' : n + ' lançamentos guardados') + (nf ? ' e ' + nf + (nf === 1 ? ' parcela lançada' : ' parcelas lançadas') + ' nos próximos meses' : '') + '.' + (sem ? ' ' + sem + ' para classificar.' : ''));
      if (meses.length) { var um = meses[meses.length - 1]; UI.lan = lanLimpo(); UI.lan.ano = um.slice(0, 4); UI.lan.per = um.slice(5); }
      if (meses.length) UI.exp = { de: meses[0], ate: meses[meses.length - 1], passo: true };
      UI.docAbrir = true; go('#/lancamentos');
    }).catch(function (e) { fail(e); renderView(); });
  };

  /* ================================================================== */
  /* Documento: abre por cima da página, como vai sair                    */
  /* ================================================================== */
  UI.doc = { resumo: 1, graf: 1, cat: 1, lanc: 1, aberto: 1, dre: 0, fotos: 1, ordem: 'data' };
  listaFixa('ex.ordem', [['data', 'Por data'], ['cat', 'Por categoria']]);
  function exNomeDe(l) { return l.banco && l.descricao === l.banco ? exLimpo(l.banco) : l.descricao || l.categoria || FIN_TIPO_NOME[l.tipo] || ''; }
  function rangeName(r) { return r.de === r.ate ? r.de : r.de + '_a_' + r.ate; }
  function expRow(act, ico, t, d) { return '<div class="row" data-act="' + act + '"><span class="module-ico">' + icon(ico) + '</span><div class="grow"><div class="title">' + esc(t) + '</div><div class="tiny muted">' + esc(d) + '</div></div>' + icon('next') + '</div>'; }
  ACT['fin-export'] = function () {
    var ms = perMeses({ lancamentos: UI.lan, aportes: UI.apo, investimentos: UI.inv }[UI.route.name] || UI.fin) || perMeses(UI.fin);
    UI.exp = { de: ms[0], ate: ms[ms.length - 1] }; docJanela();
  };
  function docDados() {
    if (!UI.exp) { var k = ym(new Date()), ks = lancs().filter(function (l) { return !isPend(l) && l.data && l.data.slice(0, 7) <= k; }).map(function (l) { return l.data.slice(0, 7); }).sort(); UI.exp = { de: ks.pop() || k }; UI.exp.ate = UI.exp.de; }
    var de = UI.exp.de, ate = UI.exp.ate; if (de > ate) { var x = de; de = ate; ate = x; }
    var ini = de + '-01', fim = lastDayISO(ate), f = finCfg(), r = { de: de, ate: ate, ent: 0, sai: 0, sem: 0, cat: {} };
    var ord = function (d) { return function (a, b) { return d(a) < d(b) ? -1 : d(a) > d(b) ? 1 : a.id - b.id; }; };
    r.rotulo = de === ate ? ymLabel(de, true) : ymLabel(de, true) + ' a ' + ymLabel(ate, true); r.rotulo = r.rotulo.charAt(0).toUpperCase() + r.rotulo.slice(1);
    r.L = lancs().filter(function (l) { var d = dataCaixa(l); return !isPend(l) && d && d >= ini && d <= fim; }).sort(ord(dataCaixa));
    r.A = lancs().filter(function (l) { return isPend(l) && l.data && l.data >= ini && (l.data <= fim || l.parcela); }).sort(ord(function (l) { return l.data; }));
    r.L.forEach(function (l) { var v = Math.abs(num(l.valor)), k = exGrupo(l) + '|' + (l.categoria || 'A classificar'); if (sinal(l) > 0) r.ent += v; else r.sai += v; if (!l.categoria) r.sem++; r.cat[k] = (r.cat[k] || 0) + v; });
    r.t = finTotals(ymRange(de, ate));
    r.saldo = (f.saldo_data || num(f.saldo_inicial)) && (!f.saldo_data || f.saldo_data <= ini) ? saldoAte(iso(addDays(parseISO(ini), -1))) : null;
    r.nome = CLI ? CLI.nome : CFG.marca || 'Financeiro';
    return r;
  }
  function docGrupos(r) {
    return Object.keys(EX_GR).map(function (g) {
      var c = Object.keys(r.cat).filter(function (k) { return k.split('|')[0] === g; }).sort(function (a, b) { return r.cat[b] - r.cat[a]; });
      return { g: g, c: c, t: c.reduce(function (a, k) { return a + r.cat[k]; }, 0) };
    }).filter(function (x) { return x.c.length; });
  }
  function docFolha(r) {
    var D = UI.doc, t = r.t, m = function (v) { return esc(brl(v).replace('-', '−')); }, fotos = [], res = t.lucro < 0 ? 'Prejuízo' : 'Lucro';
    var h = '<header><div><h1>' + esc(r.nome) + '</h1><p>Relatório financeiro. ' + esc(r.rotulo) + '</p></div><p class="ger">Gerado em ' + fmtDate(todayISO()) + '</p></header>';
    if (D.resumo) h += '<h2>Resumo</h2><div class="kp"><div><span>Receitas</span><b class="e">' + m(t.receita) + '</b></div><div><span>Despesas</span><b class="s">' + m(t.despesa) + '</b></div><div><span>' + res + '</span><b>' + m(t.lucro) + '</b></div><div><span>Investimentos</span><b>' + m(t.investimento) + '</b></div>' + (t.aporte || t.retirada ? '<div><span>Aportes</span><b>' + m(t.aporte) + '</b></div><div><span>Retiradas</span><b>' + m(t.retirada) + '</b></div>' : '') + '</div>' +
      (r.saldo !== null ? '<table class="cx"><tbody><tr><td>Saldo no início</td><td class="n">' + m(r.saldo) + '</td></tr><tr><td>Tudo que entrou</td><td class="n">' + m(r.ent) + '</td></tr><tr><td>Tudo que saiu</td><td class="n">' + m(-r.sai) + '</td></tr><tr class="tt"><td>Saldo no fim</td><td class="n">' + m(r.saldo + r.ent - r.sai) + '</td></tr></tbody></table>' : '') +
      (r.sem ? '<p class="av">' + (r.sem === 1 ? '1 lançamento ainda está' : r.sem + ' lançamentos ainda estão') + ' sem categoria.</p>' : '');
    if (D.graf) h += docGraficos(r);
    if (D.dre) h += '<h2>DRE simplificada</h2>' + dreTable(t).replace('class="table-wrap dre"', 'class="dre-f"');
    if (D.cat && r.L.length) h += '<h2>Por categoria</h2><table><tbody>' + docGrupos(r).map(function (x) {
      return '<tr class="tt"><td>' + EX_GR[x.g][0] + '</td><td class="n">' + m(x.t) + '</td><td class="n p"></td></tr>' + x.c.map(function (k) { return '<tr><td class="in1">' + esc(k.slice(x.g.length + 1)) + '</td><td class="n">' + m(r.cat[k]) + '</td><td class="n p">' + Math.round(100 * r.cat[k] / x.t) + '%</td></tr>'; }).join('');
    }).join('') + '</tbody></table>';
    r.L.concat(r.A).forEach(function (l) { arr(l.anexos).forEach(function (a) { if (/^image\//.test(a.tipo || '')) fotos.push([a, l]); }); });
    if (D.lanc) {
      var pc = D.ordem === 'cat', lin = function (l) { var v = Math.abs(num(l.valor)), n = exNomeDe(l), p = exLerParc(l.parcela), sub = [p ? 'Parcela ' + p.n + ' de ' + p.de : '', l.banco && slugify(l.banco) !== slugify(n) ? l.banco : l.cliente && slugify(l.cliente) !== slugify(n) ? l.cliente : ''].filter(Boolean).join('. '); return '<tr><td>' + fmtDate(dataCaixa(l)) + '</td><td><b>' + esc(n) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</td>' + (pc ? '' : '<td>' + esc(l.categoria || 'A classificar') + '</td>') + '<td class="n e">' + (sinal(l) > 0 ? m(v) : '') + '</td><td class="n s">' + (sinal(l) < 0 ? m(v) : '') + '</td></tr>'; };
      h += '<h2>Lançamentos (' + r.L.length + ')</h2>' + (!r.L.length ? '<p class="nt">Nenhum lançamento pago ou recebido neste período.</p>' : '<table class="lc"><thead><tr><th>Data</th><th>Nome</th>' + (pc ? '' : '<th>Categoria</th>') + '<th class="n">Entrou</th><th class="n">Saiu</th></tr></thead><tbody>' +
        (pc ? docGrupos(r).map(function (x) { return x.c.map(function (k) { var e = x.g === 'receita' || x.g === 'aporte'; return '<tr class="tt"><td colspan="2">' + esc(k.slice(x.g.length + 1)) + '</td><td class="n">' + (e ? m(r.cat[k]) : '') + '</td><td class="n">' + (e ? '' : m(r.cat[k])) + '</td></tr>' + r.L.filter(function (l) { return exGrupo(l) + '|' + (l.categoria || 'A classificar') === k; }).map(lin).join(''); }).join(''); }).join('') : r.L.map(lin).join('')) +
        '</tbody><tfoot><tr class="tt"><td colspan="' + (pc ? 2 : 3) + '">Total</td><td class="n">' + m(r.ent) + '</td><td class="n">' + m(r.sai) + '</td></tr></tfoot></table>');
    }
    if (D.aberto && r.A.length) {
      var re = r.A.some(function (l) { return sinal(l) > 0; }), pg = r.A.some(function (l) { return sinal(l) < 0; });
      h += '<h2>A pagar e a receber (' + r.A.length + ')</h2><p class="nt">O que está em aberto no período e as parcelas dos próximos meses. Não entram no ' + res.toLowerCase() + ' nem no saldo.</p><table class="lc fu"><thead><tr><th>Vence</th><th>Nome</th><th>Categoria</th>' + (re ? '<th class="n">A receber</th>' : '') + (pg ? '<th class="n">A pagar</th>' : '') + '</tr></thead><tbody>' + r.A.map(function (l) {
        var p = exLerParc(l.parcela), v = m(Math.abs(num(l.valor)));
        return '<tr><td>' + fmtDate(l.data) + '</td><td><b>' + esc(exNomeDe(l)) + '</b>' + (p ? '<small>Parcela ' + p.n + ' de ' + p.de + '</small>' : '') + '</td><td>' + esc(l.categoria || 'A classificar') + '</td>' + (re ? '<td class="n e">' + (sinal(l) > 0 ? v : '') + '</td>' : '') + (pg ? '<td class="n s">' + (sinal(l) < 0 ? v : '') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table>';
    }
    if (D.fotos && fotos.length) h += '<h2>Comprovantes (' + fotos.length + ')</h2><div class="fotos">' + fotos.map(function (x) { return '<figure><img src="' + esc(anexoUrl(x[0])) + '" alt=""><figcaption>' + fmtDate(x[1].data) + ', ' + esc(exNomeDe(x[1])) + ', ' + m(Math.abs(num(x[1].valor))) + '</figcaption></figure>'; }).join('') + '</div>';
    return h;
  }
  /** Gráficos do documento, desenhados no tamanho da folha. Com um mês só, mostra os 6 últimos para dar comparação. */
  function docGraficos(r) {
    var ms = ymRange(r.de, r.ate), curto = ms.length < 3; if (curto) ms = ymRange(ymAdd(r.ate, -5), r.ate);
    if (ms.length > 24) ms = ms.slice(-24);
    var tm = ms.map(function (k) { return finTotals([k]); }), t = r.t, hoje = todayISO(), agora = ym(new Date());
    var svg = function (w, h, fn) { var el = { clientWidth: w, clientHeight: h, innerHTML: '' }; fn(el); return '<div class="viz">' + el.innerHTML + '</div>'; };
    var fig = function (tit, sub, dentro, cls) { return '<section class="gf' + (cls ? ' ' + cls : '') + '"><h3>' + esc(tit) + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + dentro + '</section>'; };
    var leg = function (a) { return '<div class="gf-leg">' + a.map(function (x) { return '<span><i class="sw ' + x[0] + '"></i>' + x[1] + '</span>'; }).join('') + '</div>'; };
    var out = '';
    if (tm.some(function (x) { return x.receita || x.despesa; })) out += fig('Receitas e despesas', curto ? 'Últimos 6 meses' : 'Mês a mês', leg([['s1', 'Receitas'], ['s2', 'Despesas']]) + svg(700, 210, function (el) {
      drawGrouped(el, ms, [{ cls: 's1', label: 'Receitas', values: tm.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tm.map(function (x) { return x.despesa; }) }]);
    }), 'larga');
    if (t.receita || t.despesa) out += fig('Composição do período', '', rosca([['s1', 'Receitas', t.receita], ['s2', 'Despesas', t.despesa]], 'Resultado', t.lucro));
    if (t.despesa) out += fig('Maiores despesas', 'Por categoria', hbars(t.porCat, t.despesa, 's2', 6, ''));
    var sm = ms.filter(function (k) { return k <= agora; });
    if (sm.length > 1) out += fig('Saldo em caixa', 'No fim de cada mês', svg(700, 180, function (el) { drawLine(el, sm, sm.map(function (k) { return saldoAte(k === agora ? hoje : lastDayISO(k)); }), 'Saldo'); }), 'larga');
    return out ? '<h2>Gráficos</h2><div class="gfs">' + out.replace(/ data-tip="[^"]*"/g, '') + '</div>' : '';
  }
  var DOC_PARTES = [['resumo', 'Resumo'], ['graf', 'Gráficos'], ['cat', 'Por categoria'], ['lanc', 'Lançamentos'], ['aberto', 'A pagar e a receber'], ['dre', 'DRE'], ['fotos', 'Comprovantes']];
  function docCorpo() {
    var r = docDados(), D = UI.doc;
    return (UI.exp.passo ? exPassos(2) : '') + '<div class="doc-op"><div class="chips">' + DOC_PARTES.map(function (x) { return '<button class="toggle" data-act="doc-parte" data-v="' + x[0] + '" aria-pressed="' + !!D[x[0]] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="fin-filtros">' + ddFiltro('ff.mes', 'De', 'exp', 'de') + ddFiltro('ff.mes', 'Até', 'exp', 'ate') + ddFiltro('ex.ordem', 'Lançamentos', 'doc', 'ordem') + '</div></div>' +
      '<div class="folha-fundo"><article class="folha">' + docFolha(r) + '</article></div>';
  }
  function docTemAnexo() { var r = docDados(); return r.L.concat(r.A).some(function (l) { return arr(l.anexos).length; }); }
  /** Abre por cima da página em que a pessoa está; o fundo fica embaçado. */
  function docJanela() {
    docDados();
    var ov = openSheet('Exportar', docCorpo(), '<button class="btn btn-ghost" data-act="fin-exp-ofx">Arquivo OFX</button><button class="btn btn-ghost" data-act="fin-exp-anexos"' + (docTemAnexo() ? '' : ' hidden') + '>Baixar comprovantes</button><span class="grow"></span>' +
      '<button class="btn" data-act="fin-exp-xlsx">' + icon('download') + 'Planilha</button><button class="btn btn-primary" data-act="fin-exp-pdf">' + icon('download') + 'PDF</button>', function () { if (UI.exp) UI.exp.passo = false; });
    ov.className += ' overlay-janela'; $('.sheet', ov).className += ' janela';
    $('.sheet-head h2', ov).insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-icon hide-mobile" data-act="doc-cheia" aria-label="Aumentar ou diminuir a janela" title="Aumentar ou diminuir a janela">' + icon('cheia') + '</button>');
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }
  /** Mudou uma opção ou um filtro: redesenha só o que está dentro da janela. */
  function docPinta() {
    var j = $('.janela .sheet-body'); if (!j) return;
    var y = j.scrollTop; j.innerHTML = docCorpo(); j.scrollTop = y;
    $('.janela [data-act="fin-exp-anexos"]').hidden = !docTemAnexo();
  }
  ACT['doc-cheia'] = function () { $('.janela').classList.toggle('cheia'); };
  ACT['doc-parte'] = function (el) { var k = el.getAttribute('data-v'); UI.doc[k] = !UI.doc[k]; docPinta(); };
  ACT['fin-exp-pdf'] = function () {
    var r = docDados(), nome = 'Financeiro ' + r.nome + ' ' + rangeName(r);
    if (!navigator.standalone) { // o nome da página vira o nome do arquivo
      var t = document.title; document.title = nome; document.documentElement.classList.add('so-folha');
      var volta = function () { document.title = t; document.documentElement.classList.remove('so-folha'); window.removeEventListener('afterprint', volta); };
      window.addEventListener('afterprint', volta); window.print(); return;
    }
    // iPhone com o app na tela de início: a impressão só funciona em uma página à parte.
    var css = $all('link[rel="stylesheet"]').map(function (l) { return '<link rel="stylesheet" href="' + esc(l.href) + '">'; }).join('');
    var w = window.open('', '_blank'); if (!w) { toast('Permita abrir janelas para gerar o PDF.', true); return; }
    w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(nome) + '</title>' + css + '</head><body style="background:#fff"><p class="so-tela" style="padding:12px"><button class="btn btn-primary" onclick="window.print()">Salvar PDF</button></p><article class="folha">' + docFolha(r) + '</article></body></html>'); w.document.close();
  };
  ACT['fin-exp-ofx'] = function () {
    var r = docDados(), d8 = function (s) { return s.replace(/-/g, ''); };
    var tr = r.L.map(function (l) {
      var v = (sinal(l) * Math.abs(num(l.valor))).toFixed(2);
      return '<STMTTRN>\n<TRNTYPE>' + (v >= 0 ? 'CREDIT' : 'DEBIT') + '\n<DTPOSTED>' + d8(dataCaixa(l)) + '\n<TRNAMT>' + v + '\n<FITID>' + (l.ref && l.ref.indexOf('ofx:') === 0 ? l.ref.slice(4) : 'rcg' + l.id) + '\n<NAME>' + esc(trunc(l.descricao, 32)) + '\n<MEMO>' + esc(trunc([l.categoria, l.cliente].filter(Boolean).join(' - '), 250)) + '\n</STMTTRN>';
    });
    download('extrato_' + rangeName(r) + '.ofx', 'OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nSECURITY:NONE\nENCODING:UTF-8\nCHARSET:NONE\nCOMPRESSION:NONE\nOLDFILEUID:NONE\nNEWFILEUID:NONE\n\n<OFX>\n<BANKMSGSRSV1>\n<STMTTRNRS>\n<STMTRS>\n<CURDEF>BRL\n<BANKTRANLIST>\n<DTSTART>' + d8(r.de + '-01') + '\n<DTEND>' + d8(lastDayISO(r.ate)) + '\n' + tr.join('\n') + '\n</BANKTRANLIST>\n</STMTRS>\n</STMTTRNRS>\n</BANKMSGSRSV1>\n</OFX>\n', 'application/x-ofx');
    toast('OFX baixado.');
  };
  ACT['fin-exp-anexos'] = function () {
    var r = docDados(), files = [];
    r.L.concat(r.A).forEach(function (l) { files = files.concat(arr(l.anexos)); });
    if (!files.length) { toast('Nenhum comprovante anexado nesse período.', true); return; }
    toast('Baixando ' + files.length + ' arquivo' + (files.length > 1 ? 's' : '') + '…');
    files.forEach(function (a, i) { setTimeout(function () { var el = document.createElement('a'); el.href = anexoUrl(a, true); el.download = a.nome || ''; document.body.appendChild(el); el.click(); el.remove(); }, i * 700); });
  };

  /* ---------- planilha .xlsx feita e lida no próprio aparelho ---------- */
  var XL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', XL_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', XL_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', XL_P = 'http://schemas.openxmlformats.org/package/2006/';
  function crc32(b) {
    if (!crc32.t) { crc32.t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32.t[n] = c >>> 0; } }
    var r = -1; for (var i = 0; i < b.length; i++) r = crc32.t[(r ^ b[i]) & 255] ^ (r >>> 8);
    return (r ^ -1) >>> 0;
  }
  function zipar(fs) {
    var out = [], cd = [], o = 0, te = new TextEncoder();
    var cab = function (local, b, n, pos) {
      var a = new Uint8Array(local ? 30 : 46), d = new DataView(a.buffer), p = local ? 4 : 6;
      d.setUint32(0, local ? 0x04034b50 : 0x02014b50, true); if (!local) d.setUint16(4, 20, true);
      d.setUint16(p, 20, true); d.setUint16(p + 2, 0x800, true); d.setUint16(p + 8, 0x21, true); d.setUint32(p + 10, crc32(b), true); d.setUint32(p + 14, b.length, true); d.setUint32(p + 18, b.length, true); d.setUint16(p + 22, n.length, true);
      if (!local) d.setUint32(42, pos, true);
      return a;
    };
    fs.forEach(function (f) { var n = te.encode(f[0]), b = te.encode(f[1]); out.push(cab(true, b, n), n, b); cd.push(cab(false, b, n, o), n); o += 30 + n.length + b.length; });
    var t = cd.reduce(function (a, x) { return a + x.length; }, 0), e = new Uint8Array(22), d = new DataView(e.buffer);
    d.setUint32(0, 0x06054b50, true); d.setUint16(8, fs.length, true); d.setUint16(10, fs.length, true); d.setUint32(12, t, true); d.setUint32(16, o, true);
    return new Blob(out.concat(cd, [e]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function xlTxt(s) { return esc(String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')); }
  function xlDia(s) { return Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5) + 25569; }
  // Célula: texto, número ou {v, f: fórmula, s: estilo}. Estilos: 1 título, 2 cabeçalho, 3 dinheiro, 4 data, 5 total, 6 total em dinheiro, 7 texto afastado.
  function xlAba(linhas, larg, op) {
    op = op || {};
    return XL + '<worksheet xmlns="' + XL_NS + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">' + (op.trava ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + larg.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + linhas.map(function (r, i) {
      return '<row r="' + (i + 1) + '">' + r.map(function (c, j) {
        if (c === '' || c == null) return ''; if (typeof c !== 'object') c = { v: c };
        var a = '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '"' + (c.s ? ' s="' + c.s + '"' : '');
        if (c.f) return a + '><f>' + esc(c.f) + '</f><v>' + c.v + '</v></c>';
        return typeof c.v === 'number' ? a + '><v>' + c.v + '</v></c>' : a + ' t="inlineStr"><is><t xml:space="preserve">' + xlTxt(c.v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('') + '</sheetData>' + (op.filtro ? '<autoFilter ref="' + op.filtro + '"/>' : '') + '<pageSetup paperSize="9" orientation="' + (op.deitada ? 'landscape' : 'portrait') + '" fitToHeight="0"/></worksheet>';
  }
  function xlLivro(abas) {
    var ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', fonte = function (x) { return '<font>' + x + '<name val="Calibri"/></font>'; }, cheio = function (c) { return '<fill><patternFill patternType="solid"><fgColor rgb="' + c + '"/></patternFill></fill>'; };
    var st = XL + '<styleSheet xmlns="' + XL_NS + '"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;[Red]\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="4">' + fonte('<sz val="11"/>') + fonte('<b/><sz val="16"/><color rgb="FF04316A"/>') + fonte('<b/><sz val="11"/><color rgb="FFFFFFFF"/>') + fonte('<b/><sz val="11"/>') + '</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + cheio('FF04316A') + cheio('FFF3EDF1') +
      '</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="165" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" fontId="3" fillId="3" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" fontId="3" fillId="3" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf xfId="0" applyAlignment="1"><alignment horizontal="left" indent="2"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    return zipar([
      ['[Content_Types].xml', XL + '<Types xmlns="' + XL_P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + ct + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + 'styles+xml"/>' + abas.map(function (a, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + ct + 'worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', XL + '<Relationships xmlns="' + XL_P + 'relationships"><Relationship Id="r1" Type="' + XL_R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', XL + '<workbook xmlns="' + XL_NS + '" xmlns:r="' + XL_R + '"><sheets>' + abas.map(function (a, i) { return '<sheet name="' + a[0] + '" sheetId="' + (i + 1) + '" r:id="r' + (i + 1) + '"/>'; }).join('') + '</sheets><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', XL + '<Relationships xmlns="' + XL_P + 'relationships">' + abas.map(function (a, i) { return '<Relationship Id="r' + (i + 1) + '" Type="' + XL_R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="s" Type="' + XL_R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', st]
    ].concat(abas.map(function (a, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', a[1]]; })));
  }
  var EX_CAB = ['Data', 'Nome', 'Categoria', 'Grupo', 'Entrou', 'Saiu', 'Cliente ou fornecedor', 'Forma', 'Como está no banco', 'Observações', 'Código (não mude)'], EX_LARG = [12, 32, 30, 24, 15, 15, 28, 18, 46, 30, 18];
  function xlCab(l) { return l.map(function (t) { return { v: t, s: 2 }; }); }
  ACT['fin-exp-xlsx'] = function () {
    var r = docDados(), t = r.t, n = Math.max(2, r.L.length + 1), P = 'Lançamentos!', cent = function (v) { return Math.round(v * 100) / 100; };
    var D = function (v, f, tot) { return { v: cent(v), f: f, s: tot ? 6 : 3 }; }, faixa = function (c) { return P + '$' + c + '$2:$' + c + '$' + n; };
    var sg = function (g) { return 'SUMIFS(' + faixa(g === 'receita' || g === 'aporte' ? 'E' : 'F') + ',' + faixa('D') + ',"' + EX_GR[g][0] + '")'; };
    var l = [[{ v: r.nome, s: 1 }], ['Relatório financeiro. ' + r.rotulo], [], xlCab(['Resumo', 'Valor']), ['Receitas', D(t.receita, sg('receita'))], ['Despesas fixas', D(t.fixa, sg('fixa'))], ['Despesas variáveis', D(t.variavel, sg('variavel'))], [{ v: t.lucro < 0 ? 'Prejuízo' : 'Lucro', s: 5 }, D(t.lucro, 'B5-B6-B7', 1)], ['Investimentos', D(t.investimento, sg('investimento'))], ['Aportes dos sócios', D(t.aporte, sg('aporte'))], ['Retiradas dos sócios', D(t.retirada, sg('retirada'))]];
    if (r.saldo !== null) l.push([], xlCab(['Conferência com o banco', 'Valor']), ['Saldo no início', { v: cent(r.saldo), s: 3 }], ['Tudo que entrou', D(r.ent, 'SUM(' + faixa('E') + ')')], ['Tudo que saiu', D(r.sai, 'SUM(' + faixa('F') + ')')], [{ v: 'Saldo no fim', s: 5 }, D(r.saldo + r.ent - r.sai, 'B14+B15-B16', 1)]);
    l.push([], xlCab(['Categoria', 'Valor', 'Grupo']));
    docGrupos(r).forEach(function (x) { x.c.forEach(function (k) { var i = l.length + 1; l.push([k.slice(x.g.length + 1), D(r.cat[k], 'SUMIFS(' + faixa(x.g === 'receita' || x.g === 'aporte' ? 'E' : 'F') + ',' + faixa('C') + ',A' + i + ',' + faixa('D') + ',C' + i + ')'), EX_GR[x.g][0]]); }); });
    var L = [xlCab(EX_CAB)].concat(r.L.map(function (x) { var v = cent(Math.abs(num(x.valor))), e = sinal(x) > 0; return [{ v: xlDia(dataCaixa(x)), s: 4 }, exNomeDe(x), x.categoria || 'A classificar', EX_GR[exGrupo(x)][0], e ? { v: v, s: 3 } : '', e ? '' : { v: v, s: 3 }, { v: x.cliente || '', s: 7 }, x.forma, x.banco, x.observacoes, exCodigo(x)]; }));
    var abas = [['Resumo', xlAba(l, [36, 18, 28])], ['Lançamentos', xlAba(L, EX_LARG, { trava: true, filtro: 'A1:K' + n, deitada: true })]];
    if (r.A.length) abas.push(['A pagar e a receber', xlAba([xlCab(['Vence', 'Nome', 'Categoria', 'Parcela', 'A receber', 'A pagar', 'Cliente ou fornecedor'])].concat(r.A.map(function (x) { var p = exLerParc(x.parcela), v = cent(Math.abs(num(x.valor))), e = sinal(x) > 0; return [{ v: xlDia(x.data), s: 4 }, exNomeDe(x), x.categoria || 'A classificar', p ? p.n + ' de ' + p.de : '', e ? { v: v, s: 3 } : '', e ? '' : { v: v, s: 3 }, { v: x.cliente || '', s: 7 }]; })), [12, 32, 30, 12, 15, 15, 28], { trava: true, deitada: true })]);
    download('financeiro_' + rangeName(r) + '.xlsx', xlLivro(abas)); toast('Planilha baixada.');
  };
  ACT['ex-modelo'] = function () {
    var h = todayISO(), rec = exOpcoes('receita')[0], fix = exOpcoes('fixa').filter(function (o) { return /aluguel/i.test(o.t); })[0] || exOpcoes('fixa')[0], ex = 'Exemplo: apague esta linha', c = EX_CAB.slice(0, 10);
    download('planilha_modelo.xlsx', xlLivro([['Lançamentos', xlAba([xlCab(c), [{ v: xlDia(h), s: 4 }, 'Aluguel da sala', fix ? fix.t : '', EX_GR.fixa[0], '', { v: 2200, s: 3 }, '', 'Pix', '', ex], [{ v: xlDia(h), s: 4 }, 'Vendas no cartão', rec ? rec.t : '', EX_GR.receita[0], { v: 1480.5, s: 3 }, '', '', '', '', ex]], EX_LARG.slice(0, 10), { trava: true })]]));
    toast('Planilha modelo baixada.');
  };
  function xlsxLer(buf) {
    var d = new DataView(buf), u = new Uint8Array(buf), e = u.length - 22, td = new TextDecoder(), F = {}, js = [];
    while (e > 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    var p = d.getUint32(e + 16, true);
    var um = function (p) {
      var met = d.getUint16(p + 10, true), tam = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), o = d.getUint32(p + 42, true), nome = td.decode(u.subarray(p + 46, p + 46 + nl)), s = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), b = u.subarray(s, s + tam);
      if (/sharedStrings|worksheets\/sheet/.test(nome)) js.push((met ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : Promise.resolve(td.decode(b))).then(function (t) { F[nome] = new DOMParser().parseFromString(t, 'text/xml'); }));
      return p + 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    };
    for (var i = 0, n = d.getUint16(e + 10, true); i < n; i++) p = um(p);
    return Promise.all(js).then(function () {
      var tag = function (x, t) { return [].slice.call(x.getElementsByTagNameNS('*', t)); }, txt = function (x) { return tag(x, 't').map(function (y) { return y.textContent; }).join(''); };
      var ss = F['xl/sharedStrings.xml'] ? tag(F['xl/sharedStrings.xml'], 'si').map(txt) : [], out = [];
      Object.keys(F).filter(function (k) { return /worksheets/.test(k); }).sort().some(function (k) {
        var H = null;
        tag(F[k], 'row').forEach(function (r) {
          var c = {}; tag(r, 'c').forEach(function (x) { var v = tag(x, 'v')[0], t = x.getAttribute('t'); c[x.getAttribute('r').replace(/\d/g, '')] = t === 's' ? ss[+v.textContent] : t === 'inlineStr' ? txt(x) : v ? (t === 'str' ? v.textContent : +v.textContent) : ''; });
          if (!H) { var h = {}; Object.keys(c).forEach(function (q) { h[slugify(String(c[q])).replace(/\s*\(.*$/, '').trim()] = q; }); if (h.data && h.entrou && h.saiu) H = h; return; }
          var g = function (nm) { var v = H[nm] ? c[H[nm]] : ''; return v == null ? '' : v; }, nz = function (v) { return Math.abs(typeof v === 'number' ? v : parseValor(v)); };
          var da = g('data'), v = Math.round((nz(g('entrou')) - nz(g('saiu'))) * 100) / 100, cat = String(g('categoria')).trim(), gr = slugify(String(g('grupo'))), nome = String(g('nome')).trim();
          da = typeof da === 'number' && da > 20000 ? new Date((da - 25569) * 864e5).toISOString().slice(0, 10) : csvDate(da); if (!da || !v) return;
          if (/^(a classificar|sem categoria)$/i.test(cat)) cat = '';
          var lado = exLado(v), ok = lado.filter(function (x) { return slugify(EX_GR[x][0]) === gr; })[0] || lado.filter(function (x) { return exOpcoes(x).some(function (o) { return o.t === cat; }); })[0] || (v > 0 ? 'receita' : 'variavel');
          out.push({ data: da, valor: v, nome: nome, cat: cat ? ok + '|' + cat.slice(0, 60) : '', cliente: String(g('cliente ou fornecedor')).trim().slice(0, 60), descricao: String(g('como esta no banco') || nome || cat), fitid: '', cod: String(g('codigo')).trim() });
        });
        return H;
      });
      return out;
    });
  }
