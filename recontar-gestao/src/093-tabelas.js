  /* ------------------------------------------------------------------ */
  /* Cabeçalho editável das tabelas: renomear, acrescentar, tirar e     */
  /* mudar a ordem das colunas. Fica salvo nas configurações.            */
  /* ------------------------------------------------------------------ */
  var TAB_DEFS = {};
  // def: colunas padrão [{k, t}]; fora: true = só aparece se a pessoa trouxer em "+ Coluna".
  // Devolve as colunas na ordem e com os nomes que a equipe escolheu.
  // Colunas novas ({extra: true}) guardam o texto de cada linha no campo "extras" do item.
  function tabCols(id, def) {
    TAB_DEFS[id] = def;
    var c = S.settings.custom && S.settings.custom.tabelas && S.settings.custom.tabelas[id], byK = {};
    if (!Array.isArray(c) || !c.length) return def.filter(function (d) { return !d.fora; }).map(function (d) { return Object.assign({}, d); });
    def.forEach(function (d) { byK[d.k] = d; });
    return c.filter(function (x) { return x && (x.extra || byK[x.k]); }).map(function (x) {
      return x.extra ? { k: x.k, t: x.t, extra: true } : Object.assign({}, byK[x.k], { t: x.t || byK[x.k].t });
    });
  }
  // Cabeçalho: toque abre a coluna (nome, tirar); segure e arraste para mudar a ordem.
  function tabHead(id, cols) {
    return cols.map(function (c, i) {
      return '<th data-sort-item data-k="' + esc(c.k) + '"><button class="ctl-col" data-act="tc-col" data-tab="' + id + '" data-i="' + i + '" title="Toque para mudar ou tirar; segure e arraste para mudar a ordem">' + esc(c.t) + '</button></th>';
    }).join('') + '<th><button class="ctl-col ctl-col-add" data-act="tc-col" data-tab="' + id + '" data-i="-1">+ Coluna</button></th>';
  }
  // Célula de coluna nova: menu suspenso próprio (cria opções e cores na hora); guarda em "extras".
  function tabExtra(entity, item, c) {
    var ex = item.extras && !Array.isArray(item.extras) ? item.extras : {};
    return '<td>' + ddBtn('x.' + entity + '.' + c.k, ex[c.k] || '', false, 'data-ent="' + entity + '" data-id="' + item.id + '" data-x="' + esc(c.k) + '"') + '</td>';
  }

  function tabSalvar(id, cols, msg) {
    var limpa = function (l) { return l.map(function (c) { return c.extra ? { k: c.k, t: c.t, extra: true } : { k: c.k, t: c.t }; }); };
    return salvarCustom('tabelas', id, limpa(cols), limpa(tabCols(id, TAB_DEFS[id]))).then(function () { closeSheet(); toast(msg); renderView(); }, fail);
  }
  /* ------------------------------------------------------------------ */
  /* No celular, cada linha da tabela vira um cartão: título, valor à     */
  /* direita e o resto em etiquetas. O que está vazio não aparece.        */
  /* ------------------------------------------------------------------ */
  var MQ_CEL = window.matchMedia('(max-width: 760px)');
  function ehCel() { return MQ_CEL.matches; }
  var mqMuda = function () { if (S.loaded && UI.route && !UI.dirty && !$('.overlay')) renderView(); };
  if (MQ_CEL.addEventListener) MQ_CEL.addEventListener('change', mqMuda); else if (MQ_CEL.addListener) MQ_CEL.addListener(mqMuda);
  // t: título, v: à direita, sem: não aparece no cartão (continua ao abrir a linha).
  var CARTAO = {
    lancamentos: { t: 'descricao', v: 'valor', sem: ['tipo', 'natureza', 'forma'] }, aportes: { t: 'descricao', v: 'valor', sem: ['forma'] }, investimentos: { t: 'descricao', v: 'valor', sem: ['forma'] },
    compromissos: { t: 'servico', v: 'prazo', sem: ['mes', 'tipo'] }, clientes: { t: 'nome', v: '', sem: [] }, documentos: { t: 'nome', v: '', sem: [] }
  };
  function cartoes(root) {
    if (!ehCel()) return;
    $all('table[data-cartao]', root).forEach(function (tb) {
      var id = tb.getAttribute('data-cartao'), def = CARTAO[id] || {}, ths = $all('thead th', tb);
      var ks = ths.map(function (h) { return h.getAttribute('data-k') || ''; }), rot = ths.map(function (h) { return h.textContent.trim(); });
      var temT = ks.indexOf(def.t) >= 0;
      var box = document.createElement('div'); box.className = 'tcards'; box.setAttribute('data-tab', id);
      $all('tbody tr', tb).forEach(function (tr) {
        var c = document.createElement('div'), alto = document.createElement('div'), meta = document.createElement('div');
        c.className = 'tcard'; alto.className = 'tcard-alto'; meta.className = 'tcard-meta';
        [].forEach.call(tr.attributes, function (a) { if (a.name !== 'class') c.setAttribute(a.name, a.value); });
        [].forEach.call(tr.children, function (td, i) {
          var k = ks[i], vazio = !td.textContent.trim() || /^—$/.test(td.textContent.trim());
          var ehT = temT ? k === def.t : i === 0, ehV = k && k === def.v;
          if (!ehT && (vazio || (def.sem || []).indexOf(k) >= 0)) return;
          var d = document.createElement('div');
          d.className = (ehT ? 'tcard-t' : ehV ? 'tcard-v' : 'tcard-i') + (td.className ? ' ' + td.className : '');
          if (k) d.setAttribute('data-k', k);
          if (/^x/.test(k)) d.innerHTML = '<span class="tcard-r">' + esc(rot[i]) + '</span>';
          while (td.firstChild) d.appendChild(td.firstChild);
          (ehT || ehV ? alto : meta).appendChild(d);
        });
        c.appendChild(alto); if (meta.children.length) c.appendChild(meta);
        box.appendChild(c);
      });
      var w = tb.closest('.table-wrap') || tb, add = $('[data-act="tc-col"]', tb);
      if (add) { var b = document.createElement('button'); b.className = 'linkbtn-add tcards-col'; b.setAttribute('data-act', 'tc-lista'); b.setAttribute('data-tab', id); b.textContent = 'Colunas'; w.after(b); }
      w.replaceWith(box);
    });
  }
  /** Celular: as colunas da tabela em uma lista (tocar muda o nome ou tira; segurar e arrastar muda a ordem). */
  ACT['tc-lista'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]);
    openSheet('Colunas', '<div class="list tc-lista" data-sort="tab:' + id + '" data-sort-axis="y">' + cols.map(function (c, i) {
      return '<div class="row" data-sort-item data-act="tc-col" data-tab="' + id + '" data-i="' + i + '"><div class="grow"><div class="title">' + esc(c.t) + '</div></div>' + icon('next') + '</div>';
    }).join('') + '</div><p class="tiny muted" style="margin-top:10px">Toque para mudar o nome ou tirar. Segure e arraste para mudar a ordem.</p>', '<button class="btn btn-primary" data-act="tc-col" data-tab="' + id + '" data-i="-1">' + icon('plus') + 'Coluna</button>');
  };
  ACT['tc-col'] = function (el) {
    var id = el.getAttribute('data-tab'), i = +el.getAttribute('data-i'), cols = tabCols(id, TAB_DEFS[id]);
    if (i < 0) {
      var vis = cols.map(function (c) { return c.k; });
      var fora = TAB_DEFS[id].filter(function (d) { return vis.indexOf(d.k) < 0; });
      openSheet('Nova coluna', '<div class="form-grid"><label class="field full"><span class="field-label">Nome da coluna nova</span><input id="tc-t" type="text" placeholder="Ex.: Observação"></label>' +
        (fora.length ? '<div class="field full"><span class="field-label">Ou volte com uma coluna que foi tirada</span><div class="chips">' + fora.map(function (d) {
          return '<button class="toggle" data-act="tc-volta" data-tab="' + id + '" data-k="' + esc(d.k) + '">' + esc(d.t) + '</button>';
        }).join('') + '</div></div>' : '') + '</div>',
        '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="tc-nova" data-tab="' + id + '">Criar coluna</button>');
      return;
    }
    var c = cols[i];
    openSheet('Coluna', '<div class="form-grid"><label class="field full"><span class="field-label">Nome da coluna</span><input id="tc-t" type="text" value="' + esc(c.t) + '"></label>' +
      '<p class="tiny muted">Para mudar a ordem, segure o nome da coluna na tabela e arraste.</p></div>',
      '<button class="btn btn-danger" data-act="tc-tira" data-tab="' + id + '" data-i="' + i + '" style="margin-right:auto">Tirar coluna</button>' +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="tc-nome" data-tab="' + id + '" data-i="' + i + '">Salvar</button>');
  };
  ACT['tc-nome'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), t = $('#tc-t').value.trim();
    if (!t) { toast('Dê um nome à coluna.', true); return; }
    cols[+el.getAttribute('data-i')].t = t;
    tabSalvar(id, cols, 'Coluna salva.');
  };
  ACT['tc-tira'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), i = +el.getAttribute('data-i');
    if (cols.length < 2) { toast('A tabela precisa de pelo menos uma coluna.', true); return; }
    if (!confirm('Tirar a coluna "' + cols[i].t + '"? Nada é apagado: dá para voltar com ela em "+ Coluna".')) return;
    cols.splice(i, 1);
    tabSalvar(id, cols, 'Coluna retirada.');
  };
  ACT['tc-volta'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), k = el.getAttribute('data-k');
    var d = TAB_DEFS[id].filter(function (x) { return x.k === k; })[0];
    if (d) { cols.push({ k: d.k, t: d.t }); tabSalvar(id, cols, 'Coluna de volta.'); }
  };
  ACT['tc-nova'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), t = $('#tc-t').value.trim();
    if (!t) { toast('Dê um nome à coluna.', true); return; }
    cols.push({ k: 'x' + Date.now().toString(36), t: t, extra: true });
    tabSalvar(id, cols, 'Coluna criada.');
  };

  /* ------------------------------------------------------------------ */
  /* Menu suspenso com cores: escolher, criar opção nova, trocar a cor,  */
  /* tirar e (segurando) mudar a ordem. Tudo no mesmo lugar.             */
  /* Opções salvas em custom.opcoes[lista] = [{t, c}].                   */
  /* ------------------------------------------------------------------ */
  // NOMEAR[lista] = [entidade, campo]: a opção pode mudar de nome e o que já usa acompanha. OPC_NORM ajusta o que foi escrito.
  var OPC_PADRAO = {}, OPC_ADAPT = {}, OPC_NOME = {}, OPC_NORM = {}, OPC_MAX = {}, NOMEAR = {};
  function opcNome(id, t) { return OPC_NOME[id] ? OPC_NOME[id](t) : t; }
  function opcoes(id) {
    if (OPC_ADAPT[id]) return OPC_ADAPT[id].get();
    var c = S.settings.custom && S.settings.custom.opcoes && S.settings.custom.opcoes[id];
    return Array.isArray(c) && c.length ? c : (typeof OPC_PADRAO[id] === 'function' ? OPC_PADRAO[id]() : OPC_PADRAO[id] || []);
  }
  function opcCor(id, t) { var o = opcoes(id).filter(function (x) { return x.t === t; })[0]; return o ? o.c : 'gray'; }
  function opcSalvar(id, list) {
    if (OPC_ADAPT[id]) return OPC_ADAPT[id].set(list);
    var limpa = function (l) { return l.map(function (o) { return { t: o.t, c: o.c }; }); };
    return salvarCustom('opcoes', id, limpa(list), limpa(opcoes(id))).catch(fail);
  }
  // alvo: data-ent/data-id/data-k (salva na hora), data-x (coluna nova, em extras) ou data-draft (janela aberta, salva no Salvar).
  function ddDentro(lista, valor, multi) {
    var vals = multi ? arr(valor) : (valor ? [valor] : []);
    var tirar = multi && OPC_ADAPT[lista] && OPC_ADAPT[lista].tirar;
    return vals.length ? vals.map(function (v) { var c = chip(opcNome(lista, v), opcCor(lista, v), true); return tirar ? c.replace(/<\/span>$/, '<span class="dd-sai" data-act="dd-sai" data-v="' + esc(v) + '" title="Tirar">×</span></span>') : c; }).join('') : '<span class="dd-vazio">—</span>';
  }
  function ddBtn(lista, valor, multi, alvo) {
    return '<button type="button" class="dd" data-act="dd" data-lista="' + esc(lista) + '"' + (multi ? ' data-multi="1"' : '') + ' ' + alvo + '>' + ddDentro(lista, valor, multi) + '</button>';
  }
  var ddPop = null, ddPend = false;
  function ddFechar(rerender) { if (ddPop) { ddRenomear(); ddPop.el.remove(); ddPop = null; if (rerender) { ddPend = false; renderView(); } } }
  // Outros alvos: data-alvo="filtro" (filtro da tela, em UI[grupo][chave]) e DD_ALVO[nome] (ex.: linhas do extrato).
  var DD_ALVO = {}, DD_JUNTO = {}, DD_RASCUNHO = {}, FILTRO_MUDOU = {};
  function ddRe(b) { return b.hasAttribute('data-ent') || /^(filtro|ctl)$/.test(b.getAttribute('data-alvo')); }
  function filtroDentro(b) {
    var v = ddValor(b), rot = b.getAttribute('data-rot'), vazio = b.getAttribute('data-vazio');
    return '<span class="dd-rot">' + esc(rot) + '</span><b>' + esc(v ? opcNome(b.getAttribute('data-lista'), v) : vazio) + '</b>';
  }
  /** Filtro em menu suspenso. vazio: texto de "sem filtro"; sem ele, sempre há uma opção escolhida. */
  function ddFiltro(lista, rot, grupo, chave, vazio) {
    var v = UI[grupo][chave];
    return '<button type="button" class="dd dd-filtro' + (vazio && v ? ' dd-usado' : '') + '" data-act="dd" data-alvo="filtro" data-lista="' + esc(lista) + '" data-g="' + grupo + '" data-k="' + chave + '" data-rot="' + esc(rot) + '"' + (vazio ? ' data-vazio="' + esc(vazio) + '"' : ' data-cheio="1"') +
      ' aria-haspopup="listbox"><span class="dd-rot">' + esc(rot) + '</span><b>' + esc(v ? opcNome(lista, v) : vazio) + '</b></button>';
  }
  function ddItem(b) {
    var alvo = b.getAttribute('data-alvo');
    if (alvo === 'filtro') return UI[b.getAttribute('data-g')];
    if (alvo) return DD_ALVO[alvo].item(b.getAttribute('data-id'));
    var ent = b.getAttribute('data-ent');
    return ent ? byId(S[ent], b.getAttribute('data-id')) : UI.draft;
  }
  function ddValor(b) {
    var it = ddItem(b), x = b.getAttribute('data-x'), k = b.getAttribute('data-k') || b.getAttribute('data-draft');
    if (!it) return null;
    return x ? ((it.extras && !Array.isArray(it.extras) ? it.extras : {})[x] || '') : it[k];
  }
  function ddAplicar(b, v) {
    var it = ddItem(b), ent = b.getAttribute('data-ent'), x = b.getAttribute('data-x'), k = b.getAttribute('data-k') || b.getAttribute('data-draft');
    if (!it) return;
    var multi = b.hasAttribute('data-multi'), alvo = b.getAttribute('data-alvo'), antes = ddValor(b), mudou = JSON.stringify(antes || '') !== JSON.stringify(v || '');
    if (x) { var ex = Object.assign({}, it.extras && !Array.isArray(it.extras) ? it.extras : {}); if (v) ex[x] = v; else delete ex[x]; it.extras = ex; }
    else it[k] = v;
    b.innerHTML = alvo === 'filtro' ? filtroDentro(b) : ddDentro(b.getAttribute('data-lista'), v, multi);
    if (alvo) {
      if (alvo === 'filtro') { var fm = FILTRO_MUDOU[b.getAttribute('data-g')]; if (mudou && fm) fm(k, v); }
      else if (mudou) DD_ALVO[alvo].mudou(it, k, v, antes);
      return;
    }
    if (!ent) { if (k === 'referencia_url') refIr(); markDirty(); if (mudou && DD_RASCUNHO[UI.draftKey]) DD_RASCUNHO[UI.draftKey](k, v, antes); return; }
    var body = {}; body[x ? 'extras' : k] = x ? it.extras : v;
    // Campos que acompanham a mudança (ex.: marcar como pago grava a data do pagamento).
    if (mudou && !x && DD_JUNTO[ent]) { var junto = DD_JUNTO[ent](it, k, v, antes); Object.assign(it, junto); Object.assign(body, junto); }
    entPut(ent, it.id, body).then(function (s) { Object.assign(it, s); if (ent === 'compromissos') gInvalidate(); }, fail);
  }
  // Mudar o nome de uma categoria ou forma de pagamento: fica junto da cor, e os lançamentos que já usam acompanham.
  function ddTemNome(lista, t) {
    var x = /^x\.(conteudos|referencias|compromissos|modelos)\.(.+)$/.exec(lista); if (x && !NOMEAR[lista]) NOMEAR[lista] = [x[1], 'extras', x[2]];
    return !!NOMEAR[lista] && !(lista === 'ct.plataformas' && PLAT_NOME[t]) || /^fi\.(cat\.|forma$)/.test(lista);
  }
  var FILTROS_NOME = [['gc.tipo', 'gf', 'tipo'], ['ct.objetivos', 'ctaf', 'tipo'], ['crm.seg', 'mdf', 'seg'], ['crm.tipo', 'mdf', 'tipo'], ['crm.canal', 'mdf', 'canal']];
  function ddRenomear() {
    var p = ddPop, inp = p && p.el.querySelector('[data-nome]'); if (!inp || p.mudando) return;
    var lista = p.lista, ops = opcoes(lista).slice(), i = +inp.getAttribute('data-nome'), de = ops[i] && ops[i].t, para = inp.value.replace(/\s+/g, ' ').trim(); if (para && OPC_NORM[lista]) para = OPC_NORM[lista](para);
    if (!de || !para || para === de) return;
    if (ops.some(function (o, j) { return j !== i && o.t.toLowerCase() === para.toLowerCase(); })) { inp.value = de; toast('Já existe uma opção com esse nome.', true); return; }
    p.mudando = true;
    var k = lista === 'fi.forma' ? 'forma' : 'categoria', usa = NOMEAR[lista] ? [] : lancs().filter(function (l) { return l[k] === de && (k === 'forma' || listaCat(l) === lista); });
    ops[i] = { t: para, c: ops[i].c };
    opcSalvar(lista, ops).then(function () {
      if (NOMEAR[lista]) {
        if (!(OPC_ADAPT[lista] || {}).uso && !opcoes(lista).some(function (o) { return o.t === para; })) return;
        FILTROS_NOME.forEach(function (f) { if (f[0] === lista && UI[f[1]] && UI[f[1]][f[2]] === de) UI[f[1]][f[2]] = para; });
        return nomearUsos(lista, de, para).then(function (n) { toast('Nome mudado' + (n ? ' em ' + n + (n === 1 ? ' item' : ' itens') : '') + '.'); });
      }
      if (!opcoes(lista).some(function (o) { return o.t === para; })) return; // não gravou: o aviso já apareceu
      if (UI.draftKey === '~lanc' && UI.draft && UI.draft[k] === de) UI.draft[k] = para;
      if (k === 'categoria' && UI.lan.cat === de) UI.lan.cat = para;
      if (k === 'forma' && UI.lan.forma === de) UI.lan.forma = para;
      return (usa.length ? api('POST', 'lancamentos/nome', { campo: k, de: de, para: para, ids: usa.map(function (l) { return l.id; }) }) : Promise.resolve()).then(function () {
        usa.forEach(function (l) { l[k] = para; });
        toast('Nome mudado' + (usa.length ? ' em ' + usa.length + (usa.length === 1 ? ' lançamento' : ' lançamentos') : '') + '.');
      });
    }).catch(fail).then(function () {
      p.mudando = false;
      if (ddPop === p) { p.corDe = -1; ddDesenhar(); if (document.contains(p.btn)) p.btn.innerHTML = p.btn.getAttribute('data-alvo') === 'filtro' ? filtroDentro(p.btn) : ddDentro(lista, ddValor(p.btn), p.multi); }
      else if (UI.draftKey === '~lanc') $all('.sheet-body .dd[data-lista="' + lista + '"]').forEach(function (b) { b.innerHTML = ddDentro(lista, ddValor(b), false); });
      if (!$('.overlay') && !ddPop) renderView();
    });
  }
  function ddDesenhar() {
    var p = ddPop, lista = p.lista, sel = p.multi ? arr(ddValor(p.btn)) : [ddValor(p.btn)];
    var q = p.el.querySelector('.dd-busca').value.trim().toLowerCase();
    var todas = opcoes(lista); // as padrão vêm de uma função: pegar uma vez só para os números baterem
    var ops = todas.filter(function (o) { return !q || opcNome(lista, o.t).toLowerCase().indexOf(q) >= 0; });
    var existe = todas.some(function (o) { return opcNome(lista, o.t).toLowerCase() === q; });
    var grupo = '', uso = !!(OPC_ADAPT[lista] && OPC_ADAPT[lista].uso);
    p.el.querySelector('.dd-lista').innerHTML = ops.map(function (o) {
      var i = todas.indexOf(o), on = sel.indexOf(o.t) >= 0, tit = o.g && o.g !== grupo ? '<div class="dd-grupo">' + esc(o.g) + '</div>' : '';
      grupo = o.g;
      return tit + '<div class="dd-op' + (on ? ' on' : '') + '" data-sort-item><button type="button" class="dd-esc" data-i="' + i + '">' + (on ? icon('check') : '<i></i>') + chip(opcNome(lista, o.t), o.c, true) + '</button>' +
        '<button type="button" class="dd-cor' + (uso ? ' dd-lapis' : '') + '" data-i="' + i + '" title="' + (uso ? 'Editar' : ddTemNome(lista, o.t) ? 'Mudar nome e cor' : 'Mudar cor') + '" aria-label="' + (uso ? 'Editar ' : ddTemNome(lista, o.t) ? 'Nome e cor de ' : 'Cor de ') + esc(opcNome(lista, o.t)) + '"' + (uso ? '>' + icon('pen') : ' style="background:' + corVar(o.c) + '">') + '</button>' +
        '<button type="button" class="dd-tira" data-i="' + i + '" aria-label="Tirar ' + esc(opcNome(lista, o.t)) + '">' + icon('x') + '</button></div>' +
        (p.corDe === i ? '<div class="dd-cores">' + CORES.map(function (c) { return '<button type="button" data-cor="' + c + '" data-i="' + i + '" style="background:var(--c-' + c + '-fg)" aria-label="' + (COR_NOME[c] || c) + '"></button>'; }).join('') +
          '<input type="text" maxlength="7" placeholder="#hex" data-cor-hex="' + i + '" value="' + (isHex(o.c) ? o.c : '') + '" aria-label="Outra cor (código)">' + (ddTemNome(lista, o.t) ? '<input type="text" class="dd-nome" maxlength="' + (OPC_MAX[lista] || 60) + '" data-nome="' + i + '" value="' + esc(o.t) + '" aria-label="Novo nome" title="Mudar o nome">' : '') + '</div>' : '');
    }).join('') + (q && !existe && !p.el.classList.contains('dd-fixa') ? '<button type="button" class="dd-criar">' + icon('plus') + 'Criar “' + esc(p.el.querySelector('.dd-busca').value.trim()) + '”</button>' : '') +
      (!ops.length && !q ? '<p class="tiny muted" style="padding:6px 10px">Nenhuma opção ainda. Escreva acima para criar.</p>' : '');
  }
  ACT.dd = function (btn) {
    if (ddPop && ddPop.btn === btn) { ddFechar(); return; }
    ddFechar();
    var el = document.createElement('div');
    el.className = 'dd-pop';
    var fixa = LEITURA || (OPC_ADAPT[btn.getAttribute('data-lista')] && OPC_ADAPT[btn.getAttribute('data-lista')].fixa);
    el.className = 'dd-pop' + (fixa ? ' dd-fixa' + (opcoes(btn.getAttribute('data-lista')).length <= 8 ? ' dd-curta' : '') : (OPC_ADAPT[btn.getAttribute('data-lista')] || {}).uso ? ' dd-uso' : '') + (fixa && btn.hasAttribute('data-multi') ? ' dd-marca' : '');
    el.innerHTML = '<input class="dd-busca" type="text" placeholder="' + (fixa ? 'Procurar' : 'Procurar ou criar opção') + '" aria-label="Procurar"><div class="dd-lista"' + (fixa ? '' : ' data-sort="opc"') + '></div>' +
      (btn.hasAttribute('data-multi') || btn.hasAttribute('data-cheio') ? '' : '<button type="button" class="dd-limpar">' + esc(btn.getAttribute('data-vazio') || 'Deixar em branco') + '</button>') +
      (btn.hasAttribute('data-ed') && !LEITURA ? '<button type="button" class="dd-ed">' + icon('pen') + 'Editar atividade</button>' : '');
    document.body.appendChild(el);
    ddPop = { el: el, btn: btn, lista: btn.getAttribute('data-lista'), multi: btn.hasAttribute('data-multi'), corDe: -1 };
    ddDesenhar();
    var r = (btn.hidden ? btn.parentNode : btn).getBoundingClientRect();
    el.style.top = Math.max(8, Math.min(window.innerHeight - el.offsetHeight - 8, r.bottom + 4)) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    var busca = el.querySelector('.dd-busca');
    if (window.matchMedia('(pointer: fine)').matches) busca.focus();
    busca.addEventListener('input', ddDesenhar);
    busca.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var c = el.querySelector('.dd-criar'), o = el.querySelectorAll('.dd-esc'); if (c) c.click(); else if (o.length === 1 && busca.value.trim() && !o[0].closest('.dd-op').classList.contains('on')) o[0].click(); } });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var lista = ddPop.lista, ops = opcoes(lista).slice(), i = +t.getAttribute('data-i');
      if (t.classList.contains('dd-esc')) {
        var v = ops[i].t;
        if (ddPop.multi) { var a = arr(ddValor(btn)).slice(), j = a.indexOf(v); if (j >= 0) a.splice(j, 1); else a.push(v); ddAplicar(btn, a); ddDesenhar(); }
        else { ddAplicar(btn, v); ddFechar(ddRe(btn)); }
      } else if (t.classList.contains('dd-ed')) { var pe = btn.getAttribute('data-ed').split('|'); t.setAttribute('data-setor', pe[0]); t.setAttribute('data-i', pe[1]); ddFechar(); ACT['ctl-col'](t);
      } else if (t.classList.contains('dd-limpar')) { ddAplicar(btn, ''); ddFechar(ddRe(btn)); }
      else if (t.classList.contains('dd-criar')) {
        var nome = busca.value.trim().slice(0, OPC_MAX[lista] || 60), usadas = ops.map(function (o) { return o.c; });
        var ad = OPC_ADAPT[lista]; if (OPC_NORM[lista]) nome = OPC_NORM[lista](nome); if (nome.length < 2 && OPC_NORM[lista]) return;
        if (ops.some(function (o) { return o.t.toLowerCase() === nome.toLowerCase(); })) { busca.value = ''; ddDesenhar(); toast('Já existe uma opção com esse nome.', true); return; }
        if (ad && ad.criar) { ad.criar(nome, el, function (v) { if (ddPop && ddPop.btn === btn) { ddAplicar(btn, v); ddFechar(ddRe(btn)); } }); return; } // a lista pergunta mais alguma coisa antes de criar
        var cor = CORES.filter(function (c) { return usadas.indexOf(c) < 0; })[0] || CORES[ops.length % CORES.length];
        ops.push({ t: nome, c: cor }); busca.value = '';
        opcSalvar(lista, ops).then(function () {
          if (!ddPop || ddPop.btn !== btn) return;
          if (ddPop.multi) ddAplicar(btn, arr(ddValor(btn)).concat([nome])); else { ddAplicar(btn, nome); ddFechar(ddRe(btn)); return; }
          ddDesenhar();
        });
        if (!ddPop.multi) return;
      } else if (t.classList.contains('dd-cor')) { ddPop.corDe = ddPop.corDe === i ? -1 : i; ddDesenhar(); }
      else if (t.hasAttribute('data-cor')) { ops[i] = { t: ops[i].t, g: ops[i].g, c: t.getAttribute('data-cor') }; ddPop.corDe = -1; opcSalvar(lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); }); }
      else if (t.classList.contains('dd-tira')) {
        if (!confirm('Tirar a opção “' + opcNome(lista, ops[i].t) + '” da lista? O que já está marcado com ela continua igual.')) return;
        ops.splice(i, 1); opcSalvar(lista, ops).then(ddDesenhar);
      }
    });
    el.addEventListener('keydown', function (e) { if (e.target.hasAttribute('data-nome') && e.key === 'Enter') { e.preventDefault(); ddRenomear(); } });
    el.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-nome')) { ddRenomear(); return; }
      var h = e.target.getAttribute('data-cor-hex'); if (h === null) return;
      var v = e.target.value.trim(); if (v[0] !== '#') v = '#' + v;
      if (!isHex(v)) { toast('Use um código como #D33B76.', true); return; }
      var ops = opcoes(ddPop.lista).slice(); ops[+h] = { t: ops[+h].t, c: v.toUpperCase() }; ddPop.corDe = -1;
      opcSalvar(ddPop.lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); });
    });
  };
  // × da etiqueta (listas de marcar): tira sem abrir o menu.
  ACT['dd-sai'] = function (el) {
    var btn = el.closest('.dd'), v = el.getAttribute('data-v');
    ddFechar(); ddAplicar(btn, arr(ddValor(btn)).filter(function (x) { return x !== v; }));
  };
  SORT.opc = function (de, para) {
    var ops = opcoes(ddPop.lista).slice(), x = ops.splice(de, 1)[0]; ops.splice(para, 0, x);
    opcSalvar(ddPop.lista, ops).then(ddDesenhar);
  };
  document.addEventListener('pointerdown', function (e) { if (ddPop && !ddPop.el.contains(e.target) && !ddPop.btn.contains(e.target)) { ddPend = ddRe(ddPop.btn); ddFechar(); } });
  // Redesenhar a tela só depois do clique: antes disso o botão tocado sumiria e o clique se perderia.
  document.addEventListener('click', function () { setTimeout(function () { if (ddPend && !ddPop && !busy()) { ddPend = false; renderView(); } }, 0); });
  // Esc fecha só o menu, não a janela que está atrás dele.
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ddPop) { e.stopPropagation(); ddFechar(); } }, true);
  window.addEventListener('hashchange', function () { ddFechar(); });

  /* Etiquetas dos conteúdos (listas e cores das configurações): criar, mudar o nome, a cor e a ordem é no próprio menu. */
  function etiquetaAdapt(g, global, cores) {
    return {
      get: function () { return global().map(function (t) { return { t: t, c: cores()[t] || 'gray' }; }); },
      set: function (list) {
        var nomes = function (l) { var o = {}; o[g] = l.map(function (x) { return x.t; }); return o; };
        var pinta = function (l) { var m = {}; l.forEach(function (o) { m[o.t] = o.c; }); return m; };
        var antes = this.get();
        return salvarCustom('cores', g, pinta(list), pinta(antes), { listas_patch: nomes(list), listas_base: nomes(antes) }).then(applyCustom).catch(fail);
      }
    };
  }
  OPC_ADAPT['ct.plataformas'] = etiquetaAdapt('plataformas', function () { return PLATAFORMAS; }, function () { return PLAT_COR; });
  OPC_ADAPT['ct.formatos'] = etiquetaAdapt('formatos', function () { return FORMATOS; }, function () { return FORMATO_COR; });
  OPC_ADAPT['ct.linha_editorial'] = etiquetaAdapt('linhas', function () { return LINHAS; }, function () { return LINHA_COR; });
  OPC_ADAPT['ct.objetivos'] = etiquetaAdapt('objetivos', function () { return OBJETIVOS; }, function () { return OBJ_COR; });
  OPC_ADAPT['ct.perfis'] = etiquetaAdapt('perfis', function () { return PERFIS; }, function () { return PERFIL_COR; });
  OPC_NOME['ct.plataformas'] = function (t) { return PLAT_NOME[t] || t; };
  // Etapas têm automações (roteiro, data, lembrete): aqui só se escolhe; nome, cor e ordem ficam em Configurações > Etapas.
  OPC_ADAPT['ct.etapa'] = { fixa: true, get: function () { return ETAPAS.map(function (e) { return { t: e, c: ETAPA_COR[e] || 'gray' }; }); }, set: function () { return Promise.resolve(); } };
  OPC_NOME['ct.etapa'] = function (t) { return ETAPA_NOME[t] || t; };
