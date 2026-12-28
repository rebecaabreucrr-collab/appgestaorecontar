  /* ------------------------------------------------------------------ */
  /* Cabeçalho editável das tabelas: renomear, acrescentar, tirar e     */
  /* mudar a ordem das colunas. Fica salvo nas configurações.            */
  /* ------------------------------------------------------------------ */
  var TAB_DEFS = {};
  // def: colunas padrão [{k, t}]. Devolve as colunas na ordem e com os nomes que a equipe escolheu.
  // Colunas novas ({extra: true}) guardam o texto de cada linha no campo "extras" do item.
  function tabCols(id, def) {
    TAB_DEFS[id] = def;
    var c = S.settings.custom && S.settings.custom.tabelas && S.settings.custom.tabelas[id], byK = {};
    if (!Array.isArray(c) || !c.length) return def.map(function (d) { return Object.assign({}, d); });
    def.forEach(function (d) { byK[d.k] = d; });
    return c.filter(function (x) { return x && (x.extra || byK[x.k]); }).map(function (x) {
      return x.extra ? { k: x.k, t: x.t, extra: true } : Object.assign({}, byK[x.k], { t: x.t || byK[x.k].t });
    });
  }
  // Cabeçalho: toque abre a coluna (nome, tirar); segure e arraste para mudar a ordem.
  function tabHead(id, cols) {
    return cols.map(function (c, i) {
      return '<th data-sort-item><button class="ctl-col" data-act="tc-col" data-tab="' + id + '" data-i="' + i + '" title="Toque para mudar ou tirar; segure e arraste para mudar a ordem">' + esc(c.t) + '</button></th>';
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
  var OPC_PADRAO = {}, OPC_ADAPT = {}, OPC_NOME = {};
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
    return vals.length ? vals.map(function (v) { return chip(opcNome(lista, v), opcCor(lista, v), true); }).join('') : '<span class="dd-vazio">—</span>';
  }
  function ddBtn(lista, valor, multi, alvo) {
    return '<button type="button" class="dd" data-act="dd" data-lista="' + esc(lista) + '"' + (multi ? ' data-multi="1"' : '') + ' ' + alvo + '>' + ddDentro(lista, valor, multi) + '</button>';
  }
  var ddPop = null, ddPend = false;
  function ddFechar(rerender) { if (ddPop) { ddPop.el.remove(); ddPop = null; if (rerender) { ddPend = false; renderView(); } } }
  function ddItem(b) {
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
    var multi = b.hasAttribute('data-multi');
    if (x) { var ex = Object.assign({}, it.extras && !Array.isArray(it.extras) ? it.extras : {}); if (v) ex[x] = v; else delete ex[x]; it.extras = ex; }
    else it[k] = v;
    b.innerHTML = ddDentro(b.getAttribute('data-lista'), v, multi);
    if (!ent) { markDirty(); return; }
    var body = {}; body[x ? 'extras' : k] = x ? it.extras : v;
    api('PUT', ent + '/' + it.id, body).then(function (s) { Object.assign(it, s); if (ent === 'compromissos') gInvalidate(); }, fail);
  }
  function ddDesenhar() {
    var p = ddPop, lista = p.lista, sel = p.multi ? arr(ddValor(p.btn)) : [ddValor(p.btn)];
    var q = p.el.querySelector('.dd-busca').value.trim().toLowerCase();
    var todas = opcoes(lista); // as padrão vêm de uma função: pegar uma vez só para os números baterem
    var ops = todas.filter(function (o) { return !q || opcNome(lista, o.t).toLowerCase().indexOf(q) >= 0; });
    var existe = todas.some(function (o) { return o.t.toLowerCase() === q; });
    p.el.querySelector('.dd-lista').innerHTML = ops.map(function (o) {
      var i = todas.indexOf(o), on = sel.indexOf(o.t) >= 0;
      return '<div class="dd-op' + (on ? ' on' : '') + '" data-sort-item><button type="button" class="dd-esc" data-i="' + i + '">' + (on ? icon('check') : '<i></i>') + chip(opcNome(lista, o.t), o.c, true) + '</button>' +
        '<button type="button" class="dd-cor" data-i="' + i + '" aria-label="Cor de ' + esc(o.t) + '" style="background:' + corVar(o.c) + '"></button>' +
        '<button type="button" class="dd-tira" data-i="' + i + '" aria-label="Tirar ' + esc(o.t) + '">' + icon('x') + '</button></div>' +
        (p.corDe === i ? '<div class="dd-cores">' + CORES.map(function (c) { return '<button type="button" data-cor="' + c + '" data-i="' + i + '" style="background:var(--c-' + c + '-fg)" aria-label="' + (COR_NOME[c] || c) + '"></button>'; }).join('') +
          '<input type="text" maxlength="7" placeholder="#hex" data-cor-hex="' + i + '" value="' + (isHex(o.c) ? o.c : '') + '" aria-label="Outra cor (código)"></div>' : '');
    }).join('') + (q && !existe && !p.el.classList.contains('dd-fixa') ? '<button type="button" class="dd-criar">' + icon('plus') + 'Criar “' + esc(p.el.querySelector('.dd-busca').value.trim()) + '”</button>' : '') +
      (!ops.length && !q ? '<p class="tiny muted" style="padding:6px 10px">Nenhuma opção ainda. Escreva acima para criar.</p>' : '');
  }
  ACT.dd = function (btn) {
    if (ddPop && ddPop.btn === btn) { ddFechar(); return; }
    ddFechar();
    var el = document.createElement('div');
    el.className = 'dd-pop';
    var fixa = OPC_ADAPT[btn.getAttribute('data-lista')] && OPC_ADAPT[btn.getAttribute('data-lista')].fixa;
    el.className = 'dd-pop' + (fixa ? ' dd-fixa' : '');
    el.innerHTML = '<input class="dd-busca" type="text" placeholder="' + (fixa ? 'Procurar' : 'Procurar ou criar opção') + '" aria-label="Procurar"><div class="dd-lista"' + (fixa ? '' : ' data-sort="opc"') + '></div>' +
      (btn.hasAttribute('data-multi') ? '' : '<button type="button" class="dd-limpar">Deixar em branco</button>');
    document.body.appendChild(el);
    ddPop = { el: el, btn: btn, lista: btn.getAttribute('data-lista'), multi: btn.hasAttribute('data-multi'), corDe: -1 };
    ddDesenhar();
    var r = btn.getBoundingClientRect();
    el.style.top = Math.max(8, Math.min(window.innerHeight - el.offsetHeight - 8, r.bottom + 4)) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    var busca = el.querySelector('.dd-busca');
    if (window.matchMedia('(pointer: fine)').matches) busca.focus();
    busca.addEventListener('input', ddDesenhar);
    busca.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var c = el.querySelector('.dd-criar'); if (c) c.click(); } });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var lista = ddPop.lista, ops = opcoes(lista).slice(), i = +t.getAttribute('data-i');
      if (t.classList.contains('dd-esc')) {
        var v = ops[i].t;
        if (ddPop.multi) { var a = arr(ddValor(btn)).slice(), j = a.indexOf(v); if (j >= 0) a.splice(j, 1); else a.push(v); ddAplicar(btn, a); ddDesenhar(); }
        else { ddAplicar(btn, v); ddFechar(!!btn.getAttribute('data-ent')); }
      } else if (t.classList.contains('dd-limpar')) { ddAplicar(btn, ''); ddFechar(!!btn.getAttribute('data-ent')); }
      else if (t.classList.contains('dd-criar')) {
        var nome = busca.value.trim().slice(0, 60), usadas = ops.map(function (o) { return o.c; });
        var cor = CORES.filter(function (c) { return usadas.indexOf(c) < 0; })[0] || CORES[ops.length % CORES.length];
        ops.push({ t: nome, c: cor }); busca.value = '';
        opcSalvar(lista, ops).then(function () {
          if (!ddPop || ddPop.btn !== btn) return;
          if (ddPop.multi) ddAplicar(btn, arr(ddValor(btn)).concat([nome])); else { ddAplicar(btn, nome); ddFechar(!!btn.getAttribute('data-ent')); return; }
          ddDesenhar();
        });
        if (!ddPop.multi) return;
      } else if (t.classList.contains('dd-cor')) { ddPop.corDe = ddPop.corDe === i ? -1 : i; ddDesenhar(); }
      else if (t.hasAttribute('data-cor')) { ops[i] = { t: ops[i].t, c: t.getAttribute('data-cor') }; ddPop.corDe = -1; opcSalvar(lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); }); }
      else if (t.classList.contains('dd-tira')) {
        if (!confirm('Tirar a opção “' + ops[i].t + '” da lista? O que já está marcado com ela continua igual.')) return;
        ops.splice(i, 1); opcSalvar(lista, ops).then(ddDesenhar);
      }
    });
    el.addEventListener('change', function (e) {
      var h = e.target.getAttribute('data-cor-hex'); if (h === null) return;
      var v = e.target.value.trim(); if (v[0] !== '#') v = '#' + v;
      if (!isHex(v)) { toast('Use um código como #D33B76.', true); return; }
      var ops = opcoes(ddPop.lista).slice(); ops[+h] = { t: ops[+h].t, c: v.toUpperCase() }; ddPop.corDe = -1;
      opcSalvar(ddPop.lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); });
    });
  };
  SORT.opc = function (de, para) {
    var ops = opcoes(ddPop.lista).slice(), x = ops.splice(de, 1)[0]; ops.splice(para, 0, x);
    opcSalvar(ddPop.lista, ops).then(ddDesenhar);
  };
  document.addEventListener('pointerdown', function (e) { if (ddPop && !ddPop.el.contains(e.target) && !ddPop.btn.contains(e.target)) { ddPend = !!ddPop.btn.getAttribute('data-ent'); ddFechar(); } });
  // Redesenhar a tela só depois do clique: antes disso o botão tocado sumiria e o clique se perderia.
  document.addEventListener('click', function () { setTimeout(function () { if (ddPend && !ddPop && !busy()) { ddPend = false; renderView(); } }, 0); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ddPop) ddFechar(); });
  window.addEventListener('hashchange', function () { ddFechar(); });

  /* Etiquetas dos conteúdos: o menu suspenso usa as mesmas listas e cores da Biblioteca > Etiquetas. */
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
