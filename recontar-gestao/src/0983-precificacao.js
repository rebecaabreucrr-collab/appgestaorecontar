  /* ================================================================== */
  /* Financeiro > Precificação                                            */
  /* preço = custo / (1 - soma dos percentuais). Vale para o Gestão e para */
  /* a área de cada cliente (a contabilidade só vê e exporta).             */
  /* ================================================================== */
  OPC_PADRAO['pc.tipo'] = [{ t: 'Produto', c: 'blue' }, { t: 'Serviço', c: 'purple' }];
  var PC_SIT = { 'Na meta': 'green', 'Abaixo da meta': 'orange', 'Prejuízo': 'red', 'Sem preço': 'gray', 'Sem custo': 'gray' };
  UI.pc = { busca: '', tipo: '', sit: '' };
  listaFixa('pc.sit', Object.keys(PC_SIT).map(function (k) { return [k, k, PC_SIT[k]]; }));
  listaFixa('pc.tipof', function () { var t = {}, out = []; opcoes('pc.tipo').map(function (o) { return o.t; }).concat(S.precos.map(function (x) { return x.tipo; })).forEach(function (x) { if (x && !t[x]) { t[x] = 1; out.push([x, x]); } }); return out; });
  var PC_PCT = [['imp', 'Impostos sobre a venda', 'Impostos'], ['tax', 'Taxa de cartão e aplicativos', 'Cartão e aplicativos'], ['com', 'Comissão', 'Comissão'], ['fix', 'Despesas fixas', 'Despesas fixas'], ['luc', 'Lucro desejado', 'Lucro']];
  function pcObj(o) { return o && !Array.isArray(o) ? o : {}; }
  function pcDec(n, casas) { return num(n).toLocaleString('pt-BR', { minimumFractionDigits: casas || 0, maximumFractionDigits: casas == null ? 2 : casas }); }
  /** Número digitado, sempre positivo. "0.125" é decimal; "1.250" é mil duzentos e cinquenta. */
  function pcLer(s) { s = String(s || '').trim(); return Math.abs(/^0?\.\d+$/.test(s) ? parseFloat(s) : parseValor(s)); }
  function cent(n) { return Math.round(n * 100 + 1e-6) / 100; }
  function pcBrl(v) { return brl(v).replace('-', '−'); }

  /** Média dos últimos 12 meses fechados: quanto das receitas foi para impostos e para despesas fixas. Sem mês fechado, usa o mês atual. */
  function pcMedia() {
    var hoje = todayISO(), mes = hoje.slice(0, 7);
    var soma = function (de, ate) {
      var r = { rec: 0, imp: 0, fix: 0 };
      lancs().forEach(function (l) {
        var k = (l.data || '').slice(0, 7), v = Math.abs(num(l.valor)); if (!k || k < de || k > ate || l.data > hoje) return;
        if (l.tipo === 'receita') r.rec += v; else if (isImposto(l)) r.imp += v; else if (natureza(l) === 'fixa') r.fix += v;
      });
      return r.rec > 0 ? { imp: Math.min(100, cent(100 * r.imp / r.rec)), fix: Math.min(100, cent(100 * r.fix / r.rec)), rec: r.rec } : null;
    };
    return soma(ymAdd(mes, -12), ymAdd(mes, -1)) || soma(mes, mes);
  }
  /** Percentuais da empresa: os salvos; o que nunca foi preenchido vem da média dos lançamentos. */
  function pcEmpresa() {
    var m = pcMedia() || {}, s = pcObj(finCfg().precif);
    return Object.assign({ imp: m.imp || num(finCfg().aliquota), tax: 0, com: 0, fix: m.fix || 0, luc: 15 }, s);
  }
  function pcConta(x, emp) {
    var p = Object.assign({}, emp || pcEmpresa()), meu = pcObj(x.percentuais);
    PC_PCT.forEach(function (k) { if (meu[k[0]] != null && meu[k[0]] !== '') p[k[0]] = num(meu[k[0]]); });
    var custo = arr(x.custos).reduce(function (a, c) { return a + num(c.q) * num(c.v); }, 0) / (num(x.rende) || 1);
    var saem = p.imp + p.tax + p.com + p.fix, d = 1 - (saem + p.luc) / 100, d0 = 1 - saem / 100, tem = num(x.preco) > 0;
    var r = { p: p, custo: custo, soma: saem + p.luc, erro: d <= 0.0001, tem: tem };
    r.sug = r.erro ? 0 : cent(custo / d); r.min = d0 > 0.0001 ? cent(custo / d0) : 0;
    r.preco = tem ? num(x.preco) : r.sug;
    r.lucro = r.preco - custo - r.preco * saem / 100; r.margem = r.preco ? 100 * r.lucro / r.preco : 0;
    // Compara em centavos: cobrar exatamente o preço sugerido é "Na meta".
    r.sit = !custo ? 'Sem custo' : !tem ? 'Sem preço' : (d0 <= 0.0001 || cent(r.preco) < r.min) ? 'Prejuízo' : (r.erro || cent(r.preco) < r.sug) ? 'Abaixo da meta' : 'Na meta';
    return r;
  }

  function pcCampos(p, item) {
    var m = item ? null : pcMedia();
    var dica = { imp: m ? 'Média dos lançamentos: ' + pcDec(m.imp, 1) + '%' : 'Veja na guia do mês', tax: 'Confira na maquininha', com: 'Deixe 0 se não paga', fix: m ? 'Média dos lançamentos: ' + pcDec(m.fix, 1) + '%' : 'Aluguel, salários, internet…', luc: 'O que sobra para a empresa' };
    var meu = item ? pcObj(item.percentuais) : {};
    return '<div class="pct">' + PC_PCT.map(function (k) {
      var id = (item ? 'pci-' : 'pc-') + k[0], v = item ? (meu[k[0]] == null || meu[k[0]] === '' ? '' : pcDec(meu[k[0]])) : pcDec(p[k[0]]);
      return '<div><label for="' + id + '">' + k[1] + '</label><span class="pct-num"><input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" ' + (item ? 'data-pci' : 'data-pct') + '="' + k[0] + '" value="' + v + '"' + (item ? ' placeholder="' + pcDec(p[k[0]]) + '"' : '') + '><i>%</i></span>' + (item ? '' : '<small>' + dica[k[0]] + '</small>') + '</div>';
    }).join('') + '</div>';
  }

  var PC_TAB = [{ k: 'nome', t: 'Produto ou serviço' }, { k: 'tipo', t: 'Tipo' }, { k: 'custo', t: 'Custo' }, { k: 'sugerido', t: 'Preço sugerido' }, { k: 'preco', t: 'Preço cobrado' }, { k: 'lucro', t: 'Lucro por venda' }, { k: 'margem', t: 'Margem' }, { k: 'situacao', t: 'Situação' }];
  var PC_NUM = ['custo', 'sugerido', 'preco', 'lucro', 'margem'];
  var PC_TXT = {
    nome: function (x) { return x.nome; }, tipo: function (x) { return x.tipo; },
    custo: function (x, r) { return pcBrl(r.custo); }, sugerido: function (x, r) { return r.erro || !r.custo ? '—' : pcBrl(r.sug); },
    preco: function (x, r) { return r.tem ? pcBrl(r.preco) : '—'; }, lucro: function (x, r) { return r.tem && r.custo ? pcBrl(r.lucro) : '—'; },
    margem: function (x, r) { return r.tem && r.custo ? pcDec(r.margem, 1).replace('-', '−') + '%' : '—'; }, situacao: function (x, r) { return r.sit; }
  };
  function pcCel(k, x, r) {
    var t = esc(PC_TXT[k](x, r) || '');
    if (k === 'nome') return '<td class="lt-desc">' + t + '</td>';
    if (k === 'tipo') return '<td>' + ddBtn('pc.tipo', x.tipo, false, 'data-ent="precos" data-id="' + x.id + '" data-k="tipo"') + '</td>';
    if (k === 'situacao') return '<td>' + chip(r.sit, PC_SIT[r.sit], true) + '</td>';
    if (k === 'preco' && !LEITURA) return '<td class="pc-n"><input type="text" class="cel-preco" inputmode="decimal" autocomplete="off" data-act="pc-digitar" data-preco="' + x.id + '" aria-label="Preço cobrado de ' + esc(x.nome) + '" placeholder="0,00" value="' + (r.tem ? pcDec(r.preco, 2) : '') + '"></td>';
    return '<td class="pc-n' + (k === 'sugerido' ? ' pc-forte' : '') + ((k === 'lucro' || k === 'margem') && r.tem && r.custo && r.lucro < 0 ? ' pc-neg' : '') + '">' + t + '</td>';
  }
  function pcLista() {
    var F = UI.pc, q = slugify(F.busca), emp = pcEmpresa();
    return S.precos.map(function (x) { return { x: x, r: pcConta(x, emp) }; }).filter(function (o) { return (!F.tipo || o.x.tipo === F.tipo) && (!F.sit || o.r.sit === F.sit) && (!q || slugify(o.x.nome + ' ' + o.x.tipo).indexOf(q) >= 0); })
      .sort(function (a, b) { return a.x.nome.localeCompare(b.x.nome, 'pt-BR'); });
  }
  ACT['pc-digitar'] = function () { /* só para o toque no campo não abrir a linha */ };

  VIEWS.precificacao = function () {
    var emp = pcEmpresa(), list = pcLista(), n = {}, soma = PC_PCT.reduce(function (a, k) { return a + num(emp[k[0]]); }, 0), cols = tabCols('precos', PC_TAB);
    S.precos.forEach(function (x) { var s = pcConta(x, emp).sit; n[s] = (n[s] || 0) + 1; });
    var i = 0, head = tabHead('precos', cols).replace(/<th data-sort-item>/g, function (th) { return PC_NUM.indexOf((cols[i++] || {}).k) >= 0 ? '<th data-sort-item class="pc-n">' : th; });
    var body = finAbas('precificacao') +
      '<section class="card pct-card"><div class="card-head"><h2>Percentuais da empresa</h2>' + (pcMedia() ? '<button class="btn btn-sm" data-act="pc-usar">Usar os meus lançamentos</button>' : '') + '</div>' + pcCampos(emp) +
      '<p class="small pct-frase">' + (soma >= 100 ? '<b class="pc-neg">Os percentuais somam ' + pcDec(soma) + '%. Precisam ficar abaixo de 100% para existir um preço.</b>' : 'De cada <b>R$ 100,00</b> vendidos, <b>' + brl(soma) + '</b> já têm destino. Sobram <b>' + brl(100 - soma) + '</b> para pagar o custo do que foi vendido.') + '</p></section>' +
      (S.precos.length ? finFiltros('<input class="search" type="search" placeholder="Buscar produto ou serviço…" data-filter="pc.busca" value="' + esc(UI.pc.busca) + '">', ddFiltro('pc.tipof', 'Tipo', 'pc', 'tipo', 'Todos') + ddFiltro('pc.sit', 'Situação', 'pc', 'sit', 'Todas')) +
        '<div class="fin-sum">' + caixinha('Na meta', String(n['Na meta'] || 0), n['Na meta'] ? 'in' : '') + caixinha('Abaixo da meta', String(n['Abaixo da meta'] || 0)) + caixinha('Dando prejuízo', String(n['Prejuízo'] || 0), n['Prejuízo'] ? 'out' : '') + caixinha('Falta preço ou custo', String((n['Sem preço'] || 0) + (n['Sem custo'] || 0))) + '</div>' : '') +
      (list.length ? '<div class="table-wrap cp-table fin-table pc-table"><table><thead><tr data-sort="tab:precos" data-sort-axis="x">' + head + '</tr></thead><tbody>' + list.map(function (o) {
        return '<tr data-act="pc-abrir" data-id="' + o.x.id + '">' + cols.map(function (c) { return c.extra ? tabExtra('precos', o.x, c) : pcCel(c.k, o.x, o.r); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty card"><p>' + (S.precos.length ? 'Nenhum item com esses filtros.' : LEITURA ? 'O cliente ainda não cadastrou produtos ou serviços.' : 'Cadastre um produto ou serviço com o que você gasta para fazer. O preço sugerido aparece na hora.') + '</p>' + (S.precos.length ? '' : '<div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="pc-abrir">' + icon('plus') + 'Novo item</button></div>') + '</div>');
    return { title: 'Precificação', body: body, wide: true, actions: (S.precos.length ? '<button class="btn" data-act="pc-export">' + icon('download') + '<span class="hide-mobile">Exportar</span></button>' : '') + '<button class="btn btn-primary" data-act="pc-abrir">' + icon('plus') + '<span class="hide-mobile">Novo item</span></button>' };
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
    pcSalvarPct({ imp: m.imp, fix: m.fix }).then(function () { toast('Impostos e despesas fixas preenchidos com a média dos lançamentos.'); });
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.hasAttribute) return;
    if (el.hasAttribute('data-pct') || el.hasAttribute('data-preco')) el.defaultValue = el.value; // já vai ser gravado
    if (el.hasAttribute('data-pct')) {
      // Na primeira mudança guarda os cinco, para os outros não variarem sozinhos depois.
      var d = pcEmpresa(); d[el.getAttribute('data-pct')] = Math.min(100, pcLer(el.value)); pcSalvarPct(d);
    } else if (el.hasAttribute('data-preco')) {
      var x = byId(S.precos, el.getAttribute('data-preco')); if (!x) return;
      api('PUT', 'precos/' + x.id, { preco: pcLer(el.value) || null }).then(function (s) { Object.assign(x, s); pcRedesenhar(); }, function (er) { fail(er); renderView(); });
    }
  });

  /* ---------- Janela do item ---------- */
  function pcCustos() {
    return '<div class="custo custo-cab"><span>Item</span><span>Quantidade</span><span>Valor de cada</span><span>Total</span><span></span></div>' + UI.draft.custos.map(function (c, i) {
      var at = function (k, rot) { return '<input type="text" aria-label="' + rot + '" autocomplete="off" data-custo="' + i + '" data-c="' + k + '"'; };
      return '<div class="custo">' + at('n', 'Item') + ' placeholder="Ex.: Embalagem" value="' + esc(c.n) + '">' + at('q', 'Quantidade') + ' inputmode="decimal" value="' + num(c.q).toLocaleString('pt-BR', { maximumFractionDigits: 4 }) + '">' + at('v', 'Valor de cada') + ' inputmode="decimal" placeholder="0,00" value="' + (num(c.v) ? num(c.v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 4 }) : '') + '">' +
        '<output data-total="' + i + '">' + brl(num(c.q) * num(c.v)) + '</output><button type="button" class="dd-tira" data-act="pc-tira" data-i="' + i + '" aria-label="Tirar ' + esc(c.n || 'item') + '">' + icon('x') + '</button></div>';
    }).join('');
  }
  function pcResultado() {
    var r = pcConta(UI.draft), v = r.preco;
    if (!r.custo) return '<span class="muted">Preencha o que você gasta e o preço sugerido aparece aqui.</span>';
    if (r.erro && !r.tem) return '<b class="pc-neg">Os percentuais somam ' + pcDec(r.soma) + '%. Diminua algum para o preço ser calculado.</b>';
    var ln = [['Custo', r.custo]].concat(PC_PCT.slice(0, 4).map(function (k) { return [k[2], v * r.p[k[0]] / 100]; }).filter(function (x) { return x[1]; })).concat([[r.lucro < 0 ? 'Prejuízo' : 'Lucro', r.lucro]]);
    return '<div class="pc-res"><div><span class="small muted">Preço sugerido</span><b>' + (r.erro ? '—' : brl(r.sug)) + '</b><span class="tiny muted">com ' + pcDec(r.p.luc) + '% de lucro</span></div><div><span class="small muted">Menor preço sem prejuízo</span><b>' + (r.min ? brl(r.min) : '—') + '</b><span class="tiny muted">' + (r.min && v >= r.min ? 'desconto máximo de ' + pcDec(100 * (1 - r.min / v), 1) + '%' : 'o preço cobrado está abaixo disso') + '</span></div></div>' +
      '<p class="small" style="margin:0 0 9px"><b>Para onde vão ' + brl(v) + '</b> ' + (r.tem ? chip(r.sit, PC_SIT[r.sit], true) : '<span class="muted">(preço sugerido)</span>') + '</p><div class="pc-vai">' + ln.map(function (x, i) {
        var u = i === ln.length - 1, pc = v ? 100 * x[1] / v : 0;
        return '<div class="' + (u ? 'pc-fim' + (x[1] < 0 ? ' pc-ruim' : '') : '') + '"><span>' + x[0] + '</span><i style="width:' + Math.min(100, Math.abs(pc)).toFixed(1) + '%"></i><span>' + pcBrl(x[1]) + '</span><span>' + pcDec(pc, 1).replace('-', '−') + '%</span></div>';
      }).join('') + '</div>';
  }
  ACT['pc-abrir'] = function (el) {
    var id = +el.getAttribute('data-id') || 0, x = id ? byId(S.precos, id) : null; if (id && !x) return;
    var prev = UI.draft, prevKey = UI.draftKey, d = x ? clone(x) : { nome: '', tipo: 'Produto', rende: 1, custos: [], preco: null, percentuais: {}, extras: {} };
    d.custos = arr(d.custos); if (!d.custos.length) d.custos.push({ n: '', q: 1, v: 0 });
    d.percentuais = Object.assign({}, pcObj(d.percentuais));
    UI.draft = d; UI.draftKey = '~preco';
    var extras = tabCols('precos', PC_TAB).filter(function (c) { return c.extra; }).map(function (c) { return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.precos.' + c.k, pcObj(d.extras)[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>'; }).join('');
    var ov = openSheet(LEITURA ? 'Item' : id ? 'Editar item' : 'Novo item', '<div class="form-grid"><div class="field full"><label for="pc-nome">Produto ou serviço</label><input id="pc-nome" type="text" data-bind="nome" placeholder="Ex.: ' + (CLI ? 'Bolo de cenoura' : 'Consultoria') + '" value="' + esc(d.nome) + '"></div>' +
      '<div class="field"><span class="field-label">Tipo</span>' + ddBtn('pc.tipo', d.tipo, false, 'data-draft="tipo"') + '</div><div class="field"><label for="pc-rende">Esses custos rendem quantas unidades?</label><input id="pc-rende" type="text" inputmode="decimal" autocomplete="off" value="' + pcDec(d.rende || 1) + '"></div>' +
      '<div class="field full"><span class="field-label">O que você gasta para fazer</span><div class="custos" id="pc-custos">' + pcCustos() + '</div><button type="button" class="btn btn-sm pc-mais" data-act="pc-mais">' + icon('plus') + 'Adicionar custo</button><div class="help">Não coloque aluguel nem salário mensal: eles já entram nas despesas fixas.</div></div>' +
      '<details class="field full pct-det"' + (Object.keys(d.percentuais).length ? ' open' : '') + '><summary>Percentuais só deste item</summary><p class="tiny muted">Deixe vazio para usar os da empresa.</p>' + pcCampos(pcEmpresa(), d) + '</details>' + extras +
      '<div class="field full"><label for="pc-preco">Preço que você cobra</label><input id="pc-preco" type="text" inputmode="decimal" autocomplete="off" placeholder="Deixe vazio para ver o sugerido" value="' + (num(d.preco) ? pcDec(d.preco, 2) : '') + '"></div><div class="full pc-caixa" id="pc-res">' + pcResultado() + '</div></div>',
      LEITURA ? '' : (id ? '<button class="btn btn-danger" data-act="pc-del" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="pc-salvar">Salvar</button>', function () { UI.draft = prev; UI.draftKey = prevKey; });
    $('.sheet', ov).classList.add('sheet-larga');
  };
  document.addEventListener('input', function (e) {
    var el = e.target, d = UI.draft; if (UI.draftKey !== '~preco' || !el.closest || !el.closest('.sheet')) return;
    if (el.hasAttribute('data-custo')) {
      var i = +el.getAttribute('data-custo'), k = el.getAttribute('data-c'), c = d.custos[i];
      c[k] = k === 'n' ? el.value : pcLer(el.value); $('[data-total="' + i + '"]').textContent = brl(num(c.q) * num(c.v));
    } else if (el.hasAttribute('data-pci')) { var p = el.getAttribute('data-pci'); if (el.value.trim()) d.percentuais[p] = Math.min(100, pcLer(el.value)); else delete d.percentuais[p]; }
    else if (el.id === 'pc-rende') d.rende = pcLer(el.value) || 1;
    else if (el.id === 'pc-preco') d.preco = pcLer(el.value) || null;
    else return;
    $('#pc-res').innerHTML = pcResultado();
  });
  ACT['pc-mais'] = function () { UI.draft.custos.push({ n: '', q: 1, v: 0 }); $('#pc-custos').innerHTML = pcCustos(); $all('#pc-custos [data-c=n]').pop().focus(); };
  ACT['pc-tira'] = function (el) { UI.draft.custos.splice(+el.getAttribute('data-i'), 1); $('#pc-custos').innerHTML = pcCustos(); $('#pc-res').innerHTML = pcResultado(); };
  ACT['pc-salvar'] = function (el) {
    var d = UI.draft, id = d.id; d.nome = d.nome.trim();
    if (!d.nome) { toast('Escreva o nome do produto ou serviço.', true); $('#pc-nome').focus(); return; }
    el.disabled = true;
    api(id ? 'PUT' : 'POST', id ? 'precos/' + id : 'precos', { nome: d.nome, tipo: d.tipo, rende: num(d.rende) || 1, custos: d.custos.filter(function (c) { return String(c.n || '').trim() || num(c.v); }), preco: num(d.preco) || null, percentuais: d.percentuais, extras: d.extras }).then(function (s) {
      if (id) Object.assign(byId(S.precos, id), s); else S.precos.push(s);
      closeSheet(); toast('Item salvo.'); renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['pc-del'] = function (el) {
    if (!confirm('Excluir este item da precificação?')) return;
    deleteItem('precos', el.getAttribute('data-id')).then(function () { closeSheet(); toast('Item excluído.'); renderView(); }, fail);
  };

  /* ---------- Exportar: o que está na tela, com as mesmas colunas e filtros ---------- */
  ACT['pc-export'] = function () {
    openSheet('Exportar', '<div class="list">' + expRow('pc-exp-pdf', 'printer', 'Tabela de preços (PDF)', 'Abre a tela de impressão — escolha “Salvar como PDF”.') + expRow('pc-exp-csv', 'list', 'Planilha (Excel / Google Planilhas)', 'Os itens que estão na tela, com custo, preço, lucro e situação.') + '</div>');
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
      '<h1>' + esc(CLI ? CLI.nome : CFG.marca || 'Recontar') + ' — Precificação</h1><div class="m">Gerado em ' + fmtDate(todayISO()) + '</div><p>' + PC_PCT.map(function (k) { return k[1] + ': <b>' + pcDec(emp[k[0]]) + '%</b>'; }).join(' &nbsp;·&nbsp; ') + '</p>' +
      '<table><thead><tr>' + t.cols.map(function (c, i) { return '<th' + cls(i) + '>' + esc(c.t) + '</th>'; }).join('') + '</tr></thead><tbody>' + t.linhas.map(function (l) { return '<tr>' + l.map(function (v, i) { return '<td' + cls(i) + '>' + esc(v) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></body></html>'); w.document.close();
  };
