  /* ================================================================== */
  /* Financeiro > Precificação                                            */
  /* Serviço: (tempo x custo da hora + outros gastos) / (1 - percentuais).  */
  /* As despesas fixas entram pela hora. Em Produto, entram por percentual. */
  /* Vale para o Gestão e para a área de cada cliente (a contabilidade só   */
  /* vê e exporta).                                                         */
  /* ================================================================== */
  OPC_PADRAO['pc.tipo'] = [{ t: 'Serviço', c: 'purple' }, { t: 'Produto', c: 'blue' }];
  OPC_PADRAO['pc.cobranca'] = [{ t: 'Por serviço', c: 'blue' }, { t: 'Por mês', c: 'green' }, { t: 'Por hora', c: 'orange' }, { t: 'Por sessão', c: 'pink' }];
  var PC_SIT = { 'Na meta': 'green', 'Abaixo da meta': 'orange', 'Prejuízo': 'red', 'Sem preço': 'gray', 'Falta o tempo': 'gray', 'Sem custo': 'gray' };
  UI.pc = { busca: '', tipo: '', sit: '' };
  listaFixa('pc.sit', Object.keys(PC_SIT).map(function (k) { return [k, k, PC_SIT[k]]; }));
  listaFixa('pc.tipof', function () { var t = {}, out = []; opcoes('pc.tipo').map(function (o) { return o.t; }).concat(S.precos.map(function (x) { return x.tipo; })).forEach(function (x) { if (x && !t[x]) { t[x] = 1; out.push([x, x]); } }); return out; });
  var PC_PCT = [['imp', 'Impostos', 'Impostos'], ['tax', 'Taxa de cartão e aplicativos', 'Cartão e aplicativos'], ['com', 'Comissão', 'Comissão'], ['fix', 'Despesas fixas (produtos)', 'Despesas fixas'], ['luc', 'Lucro desejado', 'Lucro']];
  function pcProduto(x) { return /^produto/i.test(x.tipo || ''); }
  function pcObj(o) { return o && !Array.isArray(o) ? o : {}; }
  function pcDec(n, casas) { return num(n).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas == null ? 2 : casas }); }
  /** Número digitado, sempre positivo. "0.125" é decimal; "1.250" é mil duzentos e cinquenta. */
  function pcLer(s) { s = String(s || '').trim(); return Math.abs(/^0?\.\d+$/.test(s) ? parseFloat(s) : parseValor(s)); }
  /** Tempo em horas: aceita "1,5", "1:30", "1h30", "2 h" e "45 min". */
  function pcHoras(s) {
    s = String(s || '').trim().toLowerCase();
    var m = s.match(/^(\d+)\s*(?::|h(?:oras?)?)\s*(\d{1,2})?\s*(?:m(?:in)?(?:utos?)?)?$/);
    if (m) return +m[1] + (+m[2] || 0) / 60;
    m = s.match(/^(\d+)\s*m(?:in)?(?:utos?)?$/);
    return m ? +m[1] / 60 : pcLer(s);
  }
  function pcTempo(h) {
    var min = Math.round(num(h) * 60), hh = Math.floor(min / 60), mm = min % 60;
    return hh && mm ? hh + ' h ' + mm + ' min' : hh || !mm ? hh + ' h' : mm + ' min';
  }
  function cent(n) { return Math.round(n * 100 + 1e-6) / 100; }
  function pcBrl(v) { return brl(v).replace('-', '−'); }

  /** Dos últimos 12 meses fechados: % das receitas em impostos e despesas fixas, e quanto a empresa gasta por mês. Sem mês fechado, usa o atual. */
  function pcMedia() {
    var hoje = todayISO(), mes = hoje.slice(0, 7);
    var soma = function (de, ate) {
      var rec = 0, imp = 0, fixas = 0, pes = 0, meses = {};
      lancs().forEach(function (l) {
        var k = (l.data || '').slice(0, 7), v = Math.abs(num(l.valor)); if (!k || k < de || k > ate || l.data > hoje || (l.tipo !== 'receita' && l.tipo !== 'despesa')) return;
        meses[k] = 1;
        if (l.tipo === 'receita') rec += v; else if (isImposto(l)) imp += v;
        else if (natureza(l) === 'fixa') { if (/pr[oó][\s-]?labore|sal[aá]rio|folha de pag|encargo/i.test(l.categoria || '')) pes += v; else fixas += v; }
      });
      var n = Object.keys(meses).length, p = function (x) { return rec ? Math.min(100, cent(100 * x / rec)) : null; };
      return n ? { imp: p(imp), fix: p(fixas + pes), fixas: cent(fixas / n), pes: cent(pes / n) } : null;
    };
    return soma(ymAdd(mes, -12), ymAdd(mes, -1)) || soma(mes, mes);
  }
  /** Números da empresa: os salvos; o que nunca foi preenchido vem dos lançamentos. Horas: 6 por dia em 20 dias. */
  function pcEmpresa() {
    var m = pcMedia() || {}, s = pcObj(finCfg().precif);
    return Object.assign({ imp: m.imp || num(finCfg().aliquota), tax: 0, com: 0, fix: m.fix || 0, luc: 15, fixas: m.fixas || 0, pes: m.pes || 0, horas: 120 }, s);
  }
  /** Quanto custa uma hora de trabalho e por quanto ela precisa ser cobrada. */
  function pcHora(emp) {
    var custo = num(emp.horas) ? (num(emp.fixas) + num(emp.pes)) / num(emp.horas) : 0, d = 1 - (emp.imp + emp.tax + emp.com + emp.luc) / 100;
    return { custo: custo, cobrar: d > 0.0001 ? cent(custo / d) : 0 };
  }
  function pcConta(x, emp) {
    emp = emp || pcEmpresa();
    var p = Object.assign({}, emp), meu = pcObj(x.percentuais), prod = pcProduto(x);
    PC_PCT.forEach(function (k) { if (meu[k[0]] != null && meu[k[0]] !== '') p[k[0]] = num(meu[k[0]]); });
    if (!prod) p.fix = 0; // já está no custo da hora
    var horas = prod ? 0 : arr(x.etapas).reduce(function (a, e) { return a + num(e.h); }, 0), tempo = horas * pcHora(emp).custo;
    var outros = arr(x.custos).reduce(function (a, c) { return a + num(c.q) * num(c.v); }, 0) / (num(x.rende) || 1), custo = tempo + outros;
    var saem = p.imp + p.tax + p.com + p.fix, d = 1 - (saem + p.luc) / 100, d0 = 1 - saem / 100, tem = num(x.preco) > 0;
    var r = { p: p, prod: prod, horas: horas, tempo: tempo, outros: outros, div: d, custo: custo, soma: saem + p.luc, erro: d <= 0.0001, tem: tem };
    r.sug = r.erro ? 0 : cent(custo / d); r.min = d0 > 0.0001 ? cent(custo / d0) : 0;
    r.preco = tem ? num(x.preco) : r.sug;
    r.lucro = r.preco - custo - r.preco * saem / 100; r.margem = r.preco ? 100 * r.lucro / r.preco : 0;
    r.falta = !prod && !horas; // sem o tempo, as despesas fixas ficariam de fora da conta
    r.pronto = !r.falta && custo > 0;
    // Compara em centavos: cobrar exatamente o preço sugerido é "Na meta".
    r.sit = r.falta ? 'Falta o tempo' : !custo ? 'Sem custo' : !tem ? 'Sem preço' : (d0 <= 0.0001 || cent(r.preco) < r.min) ? 'Prejuízo' : (r.erro || cent(r.preco) < r.sug) ? 'Abaixo da meta' : 'Na meta';
    return r;
  }

  function pcCampos(p, item) {
    var m = item ? null : pcMedia(), temProd = item ? pcProduto(item) : S.precos.some(pcProduto);
    if (m && m.imp == null) m = null;
    var dica = { imp: m ? 'Média dos lançamentos: ' + pcDec(m.imp, 1) + '%' : 'Veja na guia do mês', tax: 'Confira na maquininha', com: 'Deixe 0 se não paga', fix: m ? 'Média dos lançamentos: ' + pcDec(m.fix, 1) + '%' : 'Aluguel, salários, internet…', luc: 'O que sobra para a empresa' };
    var meu = item ? pcObj(item.percentuais) : {};
    return '<div class="pct">' + PC_PCT.filter(function (k) { return k[0] !== 'fix' || temProd; }).map(function (k) {
      var id = (item ? 'pci-' : 'pc-') + k[0], v = item ? (meu[k[0]] == null || meu[k[0]] === '' ? '' : pcDec(meu[k[0]])) : pcDec(p[k[0]]);
      return '<div><label for="' + id + '">' + k[1] + '</label><span class="pct-num"><input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" ' + (item ? 'data-pci' : 'data-pct') + '="' + k[0] + '" value="' + v + '"' + (item ? ' placeholder="' + pcDec(p[k[0]]) + '"' : '') + '><i>%</i></span>' + (item ? '' : '<small>' + dica[k[0]] + '</small>') + '</div>';
    }).join('') + '</div>';
  }
  function pcCartaoHora(emp) {
    var m = pcMedia(), h = pcHora(emp);
    var c = function (k, rot, dica, reais) { return '<div><label for="pc-' + k + '">' + rot + '</label><span class="pct-num' + (reais ? ' pct-rs' : '') + '"><input id="pc-' + k + '" type="text" inputmode="decimal" autocomplete="off" data-pct="' + k + '" value="' + pcDec(emp[k], reais ? 2 : 0) + '"><i>' + (reais ? 'R$' : 'h') + '</i></span><small>' + dica + '</small></div>'; };
    return '<section class="card pct-card"><div class="card-head"><h2>Sua hora de trabalho</h2></div><div class="pct pct-3">' +
      c('fixas', 'Despesas fixas do mês', m ? 'Média dos lançamentos: ' + brl(m.fixas) : 'Aluguel, internet, sistemas…', true) +
      c('pes', 'Pró-labore e salários', m ? 'Média dos lançamentos: ' + brl(m.pes) : 'O que você e a equipe ganham por mês', true) +
      c('horas', 'Horas de atendimento', 'No mês, somando a equipe. 6 h por dia em 20 dias = 120', false) + '</div>' +
      (h.custo ? '<div class="pc-hora"><div><span>Sua hora custa</span><b>' + brl(h.custo) + '</b></div><div><span>Cobre pelo menos, por hora</span><b class="in">' + (h.cobrar ? brl(h.cobrar) : '—') + '</b></div></div>' :
        '<p class="small pct-frase">Preencha os gastos do mês e as horas para saber quanto custa a sua hora.</p>') + '</section>';
  }

  var PC_TAB = [{ k: 'nome', t: 'Serviço' }, { k: 'tipo', t: 'Tipo', fora: true }, { k: 'cobranca', t: 'Cobrança' }, { k: 'tempo', t: 'Tempo' }, { k: 'custo', t: 'Custo' }, { k: 'sugerido', t: 'Preço sugerido' }, { k: 'preco', t: 'Preço cobrado' }, { k: 'lucro', t: 'Lucro' }, { k: 'margem', t: 'Margem' }, { k: 'situacao', t: 'Situação' }];
  var PC_NUM = ['custo', 'sugerido', 'preco', 'lucro', 'margem'];
  var PC_TXT = {
    nome: function (x) { return x.nome; }, tipo: function (x) { return x.tipo; }, cobranca: function (x) { return x.cobranca; }, tempo: function (x, r) { return r.horas ? pcTempo(r.horas) : '—'; },
    custo: function (x, r) { return r.custo ? pcBrl(r.custo) : '—'; }, sugerido: function (x, r) { return r.erro || !r.pronto ? '—' : pcBrl(r.sug); },
    preco: function (x, r) { return r.tem ? pcBrl(r.preco) : '—'; }, lucro: function (x, r) { return r.tem && r.pronto ? pcBrl(r.lucro) : '—'; },
    margem: function (x, r) { return r.tem && r.pronto ? pcDec(r.margem, 1).replace('-', '−') + '%' : '—'; }, situacao: function (x, r) { return r.sit; }
  };
  function pcCel(k, x, r) {
    var t = esc(PC_TXT[k](x, r) || '');
    if (k === 'nome') return '<td class="lt-desc">' + t + '</td>';
    if (k === 'tipo' || k === 'cobranca') return '<td>' + ddBtn('pc.' + k, x[k], false, 'data-ent="precos" data-id="' + x.id + '" data-k="' + k + '"') + '</td>';
    if (k === 'tempo') return '<td>' + t + '</td>';
    if (k === 'situacao') return '<td>' + chip(r.sit, PC_SIT[r.sit], true) + '</td>';
    if (k === 'preco' && !LEITURA) return '<td class="pc-n"><input type="text" class="cel-preco" inputmode="decimal" autocomplete="off" data-act="pc-digitar" data-preco="' + x.id + '" aria-label="Preço cobrado de ' + esc(x.nome) + '" placeholder="0,00" value="' + (r.tem ? pcDec(r.preco, 2) : '') + '"></td>';
    return '<td class="pc-n' + (k === 'sugerido' ? ' pc-forte' : '') + ((k === 'lucro' || k === 'margem') && r.tem && r.pronto && r.lucro < 0 ? ' pc-neg' : '') + '">' + t + '</td>';
  }
  function pcLista() {
    var F = UI.pc, q = slugify(F.busca), emp = pcEmpresa();
    return S.precos.map(function (x) { return { x: x, r: pcConta(x, emp) }; }).filter(function (o) { return (!F.tipo || o.x.tipo === F.tipo) && (!F.sit || o.r.sit === F.sit) && (!q || slugify([o.x.nome, o.x.tipo, o.x.cobranca].join(' ')).indexOf(q) >= 0); })
      .sort(function (a, b) { return a.x.nome.localeCompare(b.x.nome, 'pt-BR'); });
  }
  ACT['pc-digitar'] = function () { /* só para o toque no campo não abrir a linha */ };

  VIEWS.precificacao = function () {
    var emp = pcEmpresa(), list = pcLista(), n = {}, temProd = S.precos.some(pcProduto), soma = emp.imp + emp.tax + emp.com + emp.luc, somaProd = soma + (temProd ? emp.fix : 0), cols = tabCols('precos', PC_TAB);
    S.precos.forEach(function (x) { var s = pcConta(x, emp).sit; n[s] = (n[s] || 0) + 1; });
    var i = 0, head = tabHead('precos', cols).replace(/<th data-sort-item>/g, function (th) { return PC_NUM.indexOf((cols[i++] || {}).k) >= 0 ? '<th data-sort-item class="pc-n">' : th; });
    var body = finAbas('precificacao') +
      '<div class="home-grid pc-topo">' + pcCartaoHora(emp) + '<section class="card pct-card"><div class="card-head"><h2>O que sai de cada cobrança</h2>' + (pcMedia() ? '<button class="btn btn-sm" data-act="pc-usar">Usar os meus lançamentos</button>' : '') + '</div>' + pcCampos(emp) +
      '<p class="small pct-frase">' + (somaProd >= 100 ? '<b class="pc-neg">Os percentuais somam ' + pcDec(somaProd) + '%. Precisam ficar abaixo de 100% para existir um preço.</b>' : 'De cada <b>R$ 100,00</b> cobrados por um serviço, <b>' + brl(100 - soma) + '</b> pagam o seu tempo e os gastos.') + '</p></section></div>' +
      (S.precos.length ? finFiltros('<input class="search" type="search" placeholder="Buscar serviço…" data-filter="pc.busca" value="' + esc(UI.pc.busca) + '">', (temProd || UI.pc.tipo ? ddFiltro('pc.tipof', 'Tipo', 'pc', 'tipo', 'Todos') : '') + ddFiltro('pc.sit', 'Situação', 'pc', 'sit', 'Todas')) +
        '<div class="fin-sum">' + caixinha('Na meta', String(n['Na meta'] || 0), n['Na meta'] ? 'in' : '') + caixinha('Abaixo da meta', String(n['Abaixo da meta'] || 0)) + caixinha('Dando prejuízo', String(n['Prejuízo'] || 0), n['Prejuízo'] ? 'out' : '') + caixinha('Falta completar', String((n['Sem preço'] || 0) + (n['Falta o tempo'] || 0) + (n['Sem custo'] || 0))) + '</div>' : '') +
      (list.length ? '<div class="table-wrap cp-table fin-table pc-table"><table><thead><tr data-sort="tab:precos" data-sort-axis="x">' + head + '</tr></thead><tbody>' + list.map(function (o) {
        return '<tr data-act="pc-abrir" data-id="' + o.x.id + '">' + cols.map(function (c) { return c.extra ? tabExtra('precos', o.x, c) : pcCel(c.k, o.x, o.r); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty card"><p>' + (S.precos.length ? 'Nenhum item com esses filtros.' : LEITURA ? 'O cliente ainda não cadastrou serviços.' : 'Cadastre um serviço com o tempo que ele leva. O preço sugerido aparece na hora.') + '</p>' + (S.precos.length ? '' : '<div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="pc-abrir">' + icon('plus') + 'Novo serviço</button></div>') + '</div>');
    return { title: 'Precificação', body: body, wide: true, actions: (S.precos.length ? '<button class="btn" data-act="pc-export">' + icon('download') + '<span class="hide-mobile">Exportar</span></button>' : '') + '<button class="btn btn-primary" data-act="pc-abrir">' + icon('plus') + '<span class="hide-mobile">Novo serviço</span></button>' };
  };

  /** Redesenha sem tirar a pessoa do campo em que ela já está (Tab de um preço para o outro). */
  function pcRedesenhar() {
    var a = document.activeElement, id = a && a.id, pr = a && a.getAttribute && a.getAttribute('data-preco');
    if (a && (pr || /^pc-/.test(id || '')) && a.value !== a.defaultValue) return; // está digitando: a gravação desse campo redesenha
    renderView();
    var n = pr ? $('[data-preco="' + pr + '"]') : id && /^pc-/.test(id) ? $('#' + id) : null;
    if (n) { n.focus(); n.select(); }
  }
  function pcSalvarPct(d) {
    S.settings.fin = Object.assign({}, S.settings.fin, { precif: Object.assign({}, pcObj(finCfg().precif), d) }); // já vale na tela, para duas mudanças seguidas não se desfazerem
    return api('POST', 'settings', { fin: { precif: d } }).then(function (st) { S.settings = st; pcRedesenhar(); }, function (e) { fail(e); renderView(); });
  }
  ACT['pc-usar'] = function () {
    var m = pcMedia(); if (!m) return;
    var d = { fixas: m.fixas, pes: m.pes };
    if (m.imp != null) { d.imp = m.imp; d.fix = m.fix; }
    pcSalvarPct(d).then(function () { toast('Gastos do mês e impostos preenchidos com a média dos lançamentos.'); });
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.hasAttribute) return;
    if (el.hasAttribute('data-pct') || el.hasAttribute('data-preco')) el.defaultValue = el.value; // já vai ser gravado
    if (el.hasAttribute('data-pct')) {
      // Na primeira mudança guarda todos, para os outros não variarem sozinhos depois.
      var d = pcEmpresa(), k = el.getAttribute('data-pct'), v = pcLer(el.value);
      d[k] = PC_PCT.some(function (x) { return x[0] === k; }) ? Math.min(100, v) : v; pcSalvarPct(d);
    } else if (el.hasAttribute('data-preco')) {
      var x = byId(S.precos, el.getAttribute('data-preco')); if (!x) return;
      api('PUT', 'precos/' + x.id, { preco: pcLer(el.value) || null }).then(function (s) { Object.assign(x, s); pcRedesenhar(); }, function (er) { fail(er); renderView(); });
    }
  });

  /* ---------- Janela do item ---------- */
  function pcCustos() {
    return !UI.draft.custos.length ? '' : '<div class="custo custo-cab"><span>Item</span><span>Quantidade</span><span>Valor de cada</span><span>Total</span><span></span></div>' + UI.draft.custos.map(function (c, i) {
      var at = function (k, rot) { return '<input type="text" aria-label="' + rot + '" autocomplete="off" data-custo="' + i + '" data-c="' + k + '"'; };
      return '<div class="custo">' + at('n', 'Item') + ' placeholder="Ex.: Embalagem" value="' + esc(c.n) + '">' + at('q', 'Quantidade') + ' inputmode="decimal" value="' + num(c.q).toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '">' + at('v', 'Valor de cada') + ' inputmode="decimal" placeholder="0,00" value="' + (num(c.v) ? num(c.v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : '') + '">' +
        '<output data-total="' + i + '">' + brl(num(c.q) * num(c.v)) + '</output><button type="button" class="dd-tira" data-act="pc-tira" data-i="' + i + '" aria-label="Tirar ' + esc(c.n || 'item') + '">' + icon('x') + '</button></div>';
    }).join('');
  }
  function pcEtapas() {
    var pc = pcHora(pcEmpresa()).custo;
    return '<div class="custo etapa custo-cab"><span>Etapa</span><span>Tempo</span><span>Custo</span><span></span></div>' + UI.draft.etapas.map(function (e, i) {
      return '<div class="custo etapa"><input type="text" aria-label="Etapa" autocomplete="off" data-etapa="' + i + '" data-c="n" placeholder="Ex.: Reunião inicial" value="' + esc(e.n) + '"><input type="text" aria-label="Tempo" autocomplete="off" data-etapa="' + i + '" data-c="h" placeholder="1h30" value="' + (num(e.h) ? pcTempo(e.h) : '') + '">' +
        '<output data-etotal="' + i + '">' + brl(num(e.h) * pc) + '</output><button type="button" class="dd-tira" data-act="pc-etira" data-i="' + i + '" aria-label="Tirar ' + esc(e.n || 'etapa') + '">' + icon('x') + '</button></div>';
    }).join('');
  }
  function pcResultado() {
    var r = pcConta(UI.draft), v = r.preco;
    if (r.falta) return '<span class="muted">Informe quanto tempo o serviço leva e o preço sugerido aparece aqui.</span>';
    if (!r.custo && !r.prod) return '<span class="muted">Falta saber quanto custa a sua hora: preencha “Sua hora de trabalho” na tela da Precificação.</span>';
    if (!r.custo) return '<span class="muted">Preencha o que você gasta e o preço sugerido aparece aqui.</span>';
    if (r.erro && !r.tem) return '<b class="pc-neg">Os percentuais somam ' + pcDec(r.soma) + '%. Diminua algum para o preço ser calculado.</b>';
    var un = UI.draft.cobranca ? ' ' + UI.draft.cobranca.toLowerCase() : '';
    var ln = (r.prod ? [['Custo', r.custo]] : [['Seu tempo (' + pcTempo(r.horas) + ')', r.tempo]].concat(r.outros ? [['Outros gastos', r.outros]] : [])).concat(PC_PCT.slice(0, 4).map(function (k) { return [k[2], v * r.p[k[0]] / 100]; }).filter(function (x) { return x[1]; })).concat([[r.lucro < 0 ? 'Prejuízo' : 'Lucro', r.lucro]]);
    return '<div class="pc-res"><div><span class="small muted">Preço sugerido</span><b>' + (r.erro ? '—' : brl(r.sug)) + '</b><span class="tiny muted">' + (r.prod ? '' : esc(un.trim()) + (un ? ', ' : '')) + 'com ' + pcDec(r.p.luc) + '% de lucro</span></div><div><span class="small muted">Menor preço sem prejuízo</span><b>' + (r.min ? brl(r.min) : '—') + '</b><span class="tiny muted">' + (r.min && v >= r.min ? 'desconto máximo de ' + pcDec(100 * (1 - r.min / v), 1) + '%' : 'o preço cobrado está abaixo disso') + '</span></div></div>' +
      '<p class="small" style="margin:0 0 9px"><b>Para onde vão ' + brl(v) + '</b> ' + (r.tem ? chip(r.sit, PC_SIT[r.sit], true) : '<span class="muted">(preço sugerido)</span>') + '</p><div class="pc-vai">' + ln.map(function (x, i) {
        var u = i === ln.length - 1, pc = v ? 100 * x[1] / v : 0;
        return '<div class="' + (u ? 'pc-fim' + (x[1] < 0 ? ' pc-ruim' : '') : '') + '"><span>' + x[0] + '</span><i style="width:' + Math.min(100, Math.abs(pc)).toFixed(1) + '%"></i><span>' + pcBrl(x[1]) + '</span><span>' + pcDec(pc, 1).replace('-', '−') + '%</span></div>';
      }).join('') + '</div>' + (r.horas && !r.erro ? '<p class="small pc-ganho">Cobrando ' + brl(v) + ', a sua hora sai por <b>' + pcBrl((v - r.outros / r.div) / r.horas) + '</b>. A meta é ' + brl(r.tempo / r.horas / r.div) + '.</p>' : '');
  }
  function pcForm() {
    var d = UI.draft, prod = pcProduto(d);
    var extras = tabCols('precos', PC_TAB).filter(function (c) { return c.extra; }).map(function (c) { return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.precos.' + c.k, pcObj(d.extras)[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>'; }).join('');
    return '<div class="field full"><label for="pc-nome">' + (prod ? 'Produto' : 'Serviço') + '</label><input id="pc-nome" type="text" data-bind="nome" placeholder="Ex.: ' + (prod ? 'Kit de materiais' : 'Consultoria inicial') + '" value="' + esc(d.nome) + '"></div>' +
      '<div class="field"><span class="field-label">Como você cobra</span>' + ddBtn('pc.cobranca', d.cobranca, false, 'data-draft="cobranca"') + '</div><div class="field"><span class="field-label">Tipo</span>' + ddBtn('pc.tipo', d.tipo, false, 'data-draft="tipo" data-cheio="1"') + '</div>' +
      (prod ? '' : '<div class="field full"><span class="field-label">Quanto tempo leva' + (/m[eê]s|mensal/i.test(d.cobranca || '') ? ' por mês' : '') + '</span><div class="custos" id="pc-etapas">' + pcEtapas() + '</div><button type="button" class="btn btn-sm pc-mais" data-act="pc-emais">' + icon('plus') + 'Adicionar etapa</button><div class="help">Conte também preparo, deslocamento e ajustes. Escreva 1,5 ou 1h30 ou 45 min.</div></div>') +
      '<div class="field full"><span class="field-label">' + (prod ? 'O que você gasta para fazer' : 'Outros gastos deste serviço') + '</span><div class="custos" id="pc-custos">' + pcCustos() + '</div><button type="button" class="btn btn-sm pc-mais" data-act="pc-mais">' + icon('plus') + 'Adicionar gasto</button><div class="help">' + (prod ? 'Não coloque aluguel nem salário mensal: eles já entram nas despesas fixas.' : 'Só o que existe por causa dele: material, transporte, terceirizado. Aluguel e salários já estão na sua hora.') + '</div></div>' +
      (prod || num(d.rende) > 1 ? '<div class="field"><label for="pc-rende">Esses gastos rendem quantas unidades?</label><input id="pc-rende" type="text" inputmode="decimal" autocomplete="off" value="' + pcDec(d.rende || 1) + '"></div>' : '') +
      '<details class="field full pct-det"' + (Object.keys(d.percentuais).length ? ' open' : '') + '><summary>Percentuais só deste ' + (prod ? 'produto' : 'serviço') + '</summary><p class="tiny muted">Deixe vazio para usar os da empresa.</p>' + pcCampos(pcEmpresa(), d) + '</details>' + extras +
      '<div class="field full"><label for="pc-preco">Preço que você cobra</label><input id="pc-preco" type="text" inputmode="decimal" autocomplete="off" placeholder="Deixe vazio para ver o sugerido" value="' + (num(d.preco) ? pcDec(d.preco, 2) : '') + '"></div><div class="full pc-caixa" id="pc-res">' + pcResultado() + '</div>';
  }
  DD_RASCUNHO['~preco'] = function (k) {
    var d = UI.draft; if (k !== 'tipo' && k !== 'cobranca') return;
    if (k === 'tipo' && pcProduto(d) && !d.custos.length) d.custos.push({ n: '', q: 1, v: 0 });
    setTimeout(function () { if (UI.draft === d && $('#pc-form')) $('#pc-form').innerHTML = pcForm(); }, 0); // depois de o menu fechar
  };
  ACT['pc-abrir'] = function (el) {
    var id = +el.getAttribute('data-id') || 0, x = id ? byId(S.precos, id) : null; if (id && !x) return;
    var prev = UI.draft, prevKey = UI.draftKey, d = x ? clone(x) : { nome: '', tipo: 'Serviço', cobranca: 'Por serviço', etapas: [], rende: 1, custos: [], preco: null, percentuais: {}, extras: {} };
    d.custos = arr(d.custos); d.etapas = arr(d.etapas); if (!d.etapas.length) d.etapas.push({ n: '', h: 0 });
    if (pcProduto(d) && !d.custos.length) d.custos.push({ n: '', q: 1, v: 0 });
    d.percentuais = Object.assign({}, pcObj(d.percentuais));
    UI.draft = d; UI.draftKey = '~preco';
    var ov = openSheet(LEITURA ? 'Serviço' : id ? 'Editar ' + (pcProduto(d) ? 'produto' : 'serviço') : 'Novo serviço', '<div class="form-grid" id="pc-form">' + pcForm() + '</div>',
      LEITURA ? '' : (id ? '<button class="btn btn-danger" data-act="pc-del" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="pc-salvar">Salvar</button>', function () { UI.draft = prev; UI.draftKey = prevKey; });
    $('.sheet', ov).classList.add('sheet-larga');
  };
  document.addEventListener('input', function (e) {
    var el = e.target, d = UI.draft; if (UI.draftKey !== '~preco' || !el.closest || !el.closest('.sheet')) return;
    if (el.hasAttribute('data-etapa')) {
      var ei = +el.getAttribute('data-etapa'), et = d.etapas[ei];
      if (el.getAttribute('data-c') === 'n') et.n = el.value; else { et.h = pcHoras(el.value); $('[data-etotal="' + ei + '"]').textContent = brl(et.h * pcHora(pcEmpresa()).custo); }
    } else if (el.hasAttribute('data-custo')) {
      var i = +el.getAttribute('data-custo'), k = el.getAttribute('data-c'), c = d.custos[i];
      c[k] = k === 'n' ? el.value : pcLer(el.value); $('[data-total="' + i + '"]').textContent = brl(num(c.q) * num(c.v));
    } else if (el.hasAttribute('data-pci')) { var p = el.getAttribute('data-pci'); if (el.value.trim()) d.percentuais[p] = Math.min(100, pcLer(el.value)); else delete d.percentuais[p]; }
    else if (el.id === 'pc-rende') d.rende = pcLer(el.value) || 1;
    else if (el.id === 'pc-preco') d.preco = pcLer(el.value) || null;
    else return;
    $('#pc-res').innerHTML = pcResultado();
  });
  ACT['pc-emais'] = function () { UI.draft.etapas.push({ n: '', h: 0 }); $('#pc-etapas').innerHTML = pcEtapas(); $all('#pc-etapas [data-c=n]').pop().focus(); };
  ACT['pc-etira'] = function (el) { UI.draft.etapas.splice(+el.getAttribute('data-i'), 1); $('#pc-etapas').innerHTML = pcEtapas(); $('#pc-res').innerHTML = pcResultado(); };
  ACT['pc-mais'] = function () { UI.draft.custos.push({ n: '', q: 1, v: 0 }); $('#pc-custos').innerHTML = pcCustos(); $all('#pc-custos [data-c=n]').pop().focus(); };
  ACT['pc-tira'] = function (el) { UI.draft.custos.splice(+el.getAttribute('data-i'), 1); $('#pc-custos').innerHTML = pcCustos(); $('#pc-res').innerHTML = pcResultado(); };
  ACT['pc-salvar'] = function (el) {
    var d = UI.draft, id = d.id; d.nome = d.nome.trim();
    if (!d.nome) { toast('Escreva o nome do serviço.', true); $('#pc-nome').focus(); return; }
    el.disabled = true;
    api(id ? 'PUT' : 'POST', id ? 'precos/' + id : 'precos', { nome: d.nome, tipo: d.tipo, cobranca: d.cobranca, etapas: d.etapas.filter(function (e) { return String(e.n || '').trim() || num(e.h); }), rende: num(d.rende) || 1, custos: d.custos.filter(function (c) { return String(c.n || '').trim() || num(c.v); }), preco: num(d.preco) || null, percentuais: d.percentuais, extras: d.extras }).then(function (s) {
      if (id) Object.assign(byId(S.precos, id), s); else S.precos.push(s);
      closeSheet(); toast('Preço salvo.'); renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['pc-del'] = function (el) {
    if (!confirm('Excluir da precificação?')) return;
    deleteItem('precos', el.getAttribute('data-id')).then(function () { closeSheet(); toast('Excluído da precificação.'); renderView(); }, fail);
  };

  /* ---------- Exportar: o que está na tela, com as mesmas colunas e filtros ---------- */
  ACT['pc-export'] = function () {
    openSheet('Exportar', '<div class="list">' + expRow('pc-exp-pdf', 'printer', 'Tabela de preços (PDF)', 'Abre a tela de impressão — escolha “Salvar como PDF”.') + expRow('pc-exp-csv', 'list', 'Planilha (Excel / Google Planilhas)', 'O que está na tela, com tempo, custo, preço, lucro e situação.') + '</div>');
  };
  function pcLinhas() {
    var cols = tabCols('precos', PC_TAB);
    return { cols: cols, linhas: pcLista().map(function (o) { return cols.map(function (c) { return c.extra ? pcObj(o.x.extras)[c.k] || '' : PC_TXT[c.k](o.x, o.r) || ''; }); }) };
  }
  ACT['pc-exp-csv'] = function () {
    var q = function (v) { v = String(v).replace(/^R\$\s*/, '').replace(/^−R\$\s*/, '-').replace(/^−/, '-').replace(/^—$/, ''); if (/^[=+@]/.test(v)) v = "'" + v; return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var t = pcLinhas();
    download('precificacao_' + todayISO() + '.csv', '\uFEFF' + [t.cols.map(function (c) { return c.t; })].concat(t.linhas).map(function (l) { return l.map(q).join(';'); }).join('\r\n'), 'text/csv;charset=utf-8');
    toast('Planilha baixada.');
  };
  ACT['pc-exp-pdf'] = function () {
    var t = pcLinhas(), emp = pcEmpresa(), cls = function (i) { return PC_NUM.indexOf(t.cols[i].k) >= 0 ? ' class="n"' : ''; };
    var w = window.open('', '_blank'); if (!w) { toast('Permita pop-ups para gerar o PDF.', true); return; }
    w.document.open(); w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Precificação</title><style>body{font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#13213D;margin:24px}h1{font-size:20px;margin:0;color:' + esc(S.settings.cor || '#04316A') + '}.m{color:#5C6378}table{width:100%;border-collapse:collapse;margin-top:16px}td,th{padding:6px;border-bottom:1px solid #E7DFE4;text-align:left}th{font-size:11px;text-transform:uppercase;color:#5C6378}tr{break-inside:avoid}.n{text-align:right;white-space:nowrap}.bar{padding:0 0 12px;display:flex;gap:8px}.bar button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#04316A;color:#fff}@media print{.bar{display:none}body{margin:0}}</style></head><body><div class="bar"><button onclick="window.print()">Imprimir / Salvar PDF</button><button onclick="window.close()" style="background:#fff;color:#13213D">Fechar</button></div>' +
      '<h1>' + esc(CLI ? CLI.nome : CFG.marca || 'Recontar') + ' — Precificação</h1><div class="m">Gerado em ' + fmtDate(todayISO()) + '</div>' + (pcHora(emp).custo ? '<p>Custo da hora: <b>' + brl(pcHora(emp).custo) + '</b> &nbsp;·&nbsp; Hora a cobrar: <b>' + brl(pcHora(emp).cobrar) + '</b></p>' : '') + '<p>' + PC_PCT.filter(function (k) { return k[0] !== 'fix' || S.precos.some(pcProduto); }).map(function (k) { return k[1] + ': <b>' + pcDec(emp[k[0]]) + '%</b>'; }).join(' &nbsp;·&nbsp; ') + '</p>' +
      '<table><thead><tr>' + t.cols.map(function (c, i) { return '<th' + cls(i) + '>' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.linhas.map(function (l) { return '<tr>' + l.map(function (v, i) { return '<td' + cls(i) + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></body></html>'); w.document.close();
  };
