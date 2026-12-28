  /* ================================================================== */
  /* Setores: Compromissos do mês + pastas de cada setor                  */
  /* (copiados do Notion "Rebeca Contabilidade HQ")                       */
  /* ================================================================== */
  var CP_STATUS = ['Não iniciada', 'Pendente', 'Em andamento', 'Concluído'];
  var CP_STATUS_COR = { 'Não iniciada': 'gray', 'Pendente': 'red', 'Em andamento': 'yellow', 'Concluído': 'green' };
  var CP_SETORES = ['Comercial/Vendas', 'Fiscal', 'Contábil', 'Administrativo', 'Marketing', 'Societário', 'DP', 'IRPF', 'Financeiro', 'DASN - SIMEI', 'Gestão do escritório'];
  var CP_SETOR_COR = { 'Comercial/Vendas': 'brown', 'Fiscal': 'gray', 'Contábil': 'orange', 'Administrativo': 'purple', 'Marketing': 'pink', 'Societário': 'green', 'DP': 'yellow', 'IRPF': 'red', 'Financeiro': 'blue', 'DASN - SIMEI': 'gray', 'Gestão do escritório': 'brown' };
  var CP_CLASS = ['Importante e urgente', 'Importante mas não urgente'];
  var CP_CLASS_COR = { 'Importante e urgente': 'red', 'Importante mas não urgente': 'yellow' };
  var CP_MESES = MESES.map(function (m) { return m.charAt(0).toUpperCase() + m.slice(1); });
  var CP_MES_COR = { 'Janeiro': 'blue', 'Fevereiro': 'yellow', 'Março': 'green', 'Abril': 'orange', 'Maio': 'green', 'Junho': 'red', 'Julho': 'gray', 'Agosto': 'pink', 'Setembro': 'brown', 'Outubro': 'purple', 'Novembro': 'gray', 'Dezembro': 'red' };
  var CP_TIPOS = ['Operação', 'Melhoria / Projeto'];
  var CP_TIPO_COR = { 'Operação': 'blue', 'Melhoria / Projeto': 'purple' };
  // Opções padrão dos menus suspensos (a equipe muda, cria e pinta no próprio menu).
  var opcDe = function (list, cores) { return function () { return list.map(function (t) { return { t: t, c: cores[t] || 'gray' }; }); }; };
  OPC_PADRAO['cp.status'] = opcDe(CP_STATUS, CP_STATUS_COR);
  OPC_PADRAO['cp.setores'] = opcDe(CP_SETORES, CP_SETOR_COR);
  OPC_PADRAO['cp.classificacao'] = opcDe(CP_CLASS, CP_CLASS_COR);
  OPC_PADRAO['cp.tipo'] = opcDe(CP_TIPOS, CP_TIPO_COR);
  OPC_PADRAO['cp.mes'] = opcDe(CP_MESES, CP_MES_COR);
  OPC_PADRAO['cp.responsavel'] = function () { var n = arr(CFG.equipe).length ? CFG.equipe : ['Rebeca']; return n.map(function (t) { return { t: t, c: 'blue' }; }); };
  function cpStatusList() { return opcoes('cp.status').map(function (o) { return o.t; }); }
  function cpDd(c, k, multi) { return ddBtn('cp.' + k, c[k], multi, 'data-ent="compromissos" data-id="' + c.id + '" data-k="' + k + '"'); }
  UI.cp = { busca: '', setor: '', mes: '' };

  function cpStatus(c) { var l = cpStatusList(); return l.indexOf(c.status) >= 0 ? c.status : (l.indexOf('Pendente') >= 0 ? 'Pendente' : l[0]); }
  function cpFiltrados() {
    var f = UI.cp, b = f.busca.trim().toLowerCase();
    return S.compromissos.filter(function (c) {
      return (!b || String(c.servico).toLowerCase().indexOf(b) >= 0) && (!f.setor || arr(c.setores).indexOf(f.setor) >= 0) && (!f.mes || c.mes === f.mes);
    }).sort(function (a, b2) {
      var l = cpStatusList();
      return l.indexOf(cpStatus(a)) - l.indexOf(cpStatus(b2)) || String(a.prazo || '9999').localeCompare(String(b2.prazo || '9999')) || a.id - b2.id;
    });
  }
  function cpSetores(c) { return arr(c.setores).map(function (s) { return chip(s, opcCor('cp.setores', s)); }).join(''); }
  function cpToolbar() {
    var opt = function (list, cur, vazio) { return '<option value="">' + vazio + '</option>' + list.map(function (o) { return '<option' + (o === cur ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join(''); };
    return '<div class="toolbar cp-tools" style="margin-top:12px"><input class="search" type="search" placeholder="Buscar compromisso" aria-label="Buscar compromisso" data-filter="cp.busca" value="' + esc(UI.cp.busca) + '">' +
      '<select data-filter="cp.setor" aria-label="Setor">' + opt(opcoes('cp.setores').map(function (o) { return o.t; }), UI.cp.setor, 'Todos os setores') + '</select>' +
      '<select data-filter="cp.mes" aria-label="Mês">' + opt(CP_MESES, UI.cp.mes, 'Todos os meses') + '</select></div>';
  }

  var CP_TAB = [{ k: 'servico', t: 'Serviço' }, { k: 'responsavel', t: 'Responsável' }, { k: 'setores', t: 'Setor' }, { k: 'prazo', t: 'Prazo' }, { k: 'status', t: 'Status' },
    { k: 'classificacao', t: 'Classificação' }, { k: 'mes', t: 'Mês' }, { k: 'tipo', t: 'Tipo de atividade' }];
  var CP_CEL = {
    servico: function (c) { return '<td class="cp-serv">' + esc(c.servico || 'Sem título') + '</td>'; },
    responsavel: function (c) { return '<td>' + cpDd(c, 'responsavel') + '</td>'; },
    setores: function (c) { return '<td>' + cpDd(c, 'setores', true) + '</td>'; },
    prazo: function (c) { return '<td style="white-space:nowrap">' + (c.prazo ? fmtDate(c.prazo) : '') + '</td>'; },
    status: function (c) { return '<td>' + ddBtn('cp.status', cpStatus(c), false, 'data-ent="compromissos" data-id="' + c.id + '" data-k="status"') + '</td>'; },
    classificacao: function (c) { return '<td>' + cpDd(c, 'classificacao') + '</td>'; },
    mes: function (c) { return '<td>' + cpDd(c, 'mes') + '</td>'; },
    tipo: function (c) { return '<td>' + cpDd(c, 'tipo') + '</td>'; }
  };
  function cpTabela(list) {
    if (!list.length) return '<div class="empty card">Nenhum compromisso aqui.</div>';
    var cols = tabCols('compromissos', CP_TAB);
    return '<div class="table-wrap cp-table"><table><thead><tr data-sort="tab:compromissos" data-sort-axis="x">' + tabHead('compromissos', cols) + '</tr></thead><tbody>' +
      list.map(function (c) {
        return '<tr data-act="cp-edit" data-id="' + c.id + '">' + cols.map(function (col) { return col.extra ? tabExtra('compromissos', c, col) : CP_CEL[col.k](c); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>';
  }

  function cpQuadro(list) {
    var cols = cpStatusList().map(function (st) {
      var itens = list.filter(function (c) { return cpStatus(c) === st; });
      return '<section class="col" data-etapa="' + esc(st) + '" aria-label="' + esc(st) + '"><div class="col-head">' + chip(st, opcCor('cp.status', st), true) + '<span class="count">' + itens.length + '</span>' +
        '<button class="btn btn-ghost btn-icon btn-sm" data-act="cp-new" data-st="' + esc(st) + '" aria-label="Novo em ' + esc(st) + '" style="margin-left:auto">' + icon('plus') + '</button></div><div class="col-body">' +
        itens.map(function (c) {
          return '<article class="kcard" tabindex="0" data-id="' + c.id + '"><div class="t">' + esc(c.servico || 'Sem título') + '</div>' +
            '<div class="m">' + (c.classificacao ? chip(c.classificacao, opcCor('cp.classificacao', c.classificacao)) : '') + cpSetores(c) + '</div>' +
            (c.prazo ? '<div class="foot"><span class="d">Prazo ' + fmtDateShort(c.prazo) + '</span></div>' : '') + '</article>';
        }).join('') + (itens.length ? '' : '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>') + '</div></section>';
    }).join('');
    var fine = window.matchMedia('(pointer: fine)').matches;
    return '<div class="cp-board-head"><p class="tiny muted">' + (fine ? 'Arraste os cartões entre as colunas. Use as setas ou role para o lado.' : 'Deslize para o lado para ver as colunas. Segure um cartão por meio segundo para mudar o status.') + '</p>' +
      '<div class="btn-row"><button class="btn btn-ghost btn-icon" data-act="cp-rolar" data-n="-1" aria-label="Rolar para a esquerda">' + icon('back') + '</button><button class="btn btn-ghost btn-icon" data-act="cp-rolar" data-n="1" aria-label="Rolar para a direita">' + icon('next') + '</button></div></div>' +
      '<div class="board cp-board">' + cols + '</div>';
  }
  ACT['cp-rolar'] = function (el) {
    var b = $('.cp-board'), col = $('.cp-board .col');
    if (b && col) b.scrollBy({ left: (+el.getAttribute('data-n')) * (col.offsetWidth + 12), behavior: 'smooth' });
  };
  function cpMover(id, st) {
    var c = byId(S.compromissos, id);
    if (!c || cpStatus(c) === st) return;
    var prev = c.status;
    c.status = st;
    renderView();
    api('PUT', 'compromissos/' + c.id, { status: st }).then(function (saved) { Object.assign(c, saved); gInvalidate(); toast('Movido para ' + st + '.'); }).catch(function (e) { c.status = prev; renderView(); fail(e); });
  }
  function cpMountQuadro(root) {
    var fine = window.matchMedia('(pointer: fine)').matches;
    touchDrag(root, cpMover);
    $all('.kcard', root).forEach(function (card) {
      var abrir = function () { ACT['cp-edit'](card); };
      card.addEventListener('click', function () { if (Date.now() >= touchDragUntil) abrir(); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter') abrir(); });
      if (!fine) return;
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', card.getAttribute('data-id')); card.classList.add('dragging'); });
      card.addEventListener('dragend', function () { card.classList.remove('dragging'); });
    });
    if (!fine) return;
    $all('.col', root).forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('drop'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('drop'); cpMover(e.dataTransfer.getData('text/plain'), col.getAttribute('data-etapa')); });
    });
  }

  function getCPV() { try { return localStorage.getItem('rcg-cpv') || 'tabela'; } catch (e) { return 'tabela'; } }
  // Fica no Início, igual à página inicial do Notion.
  function cpPainel() {
    var v = getCPV();
    if (v !== 'quadro') v = 'tabela';
    var list = cpFiltrados();
    var seg = '<div class="seg view-switch" role="tablist">' + [['tabela', 'Tabela', 'list'], ['quadro', 'Quadro', 'kanban']].map(function (o) {
      return '<button role="tab" aria-selected="' + (v === o[0]) + '" data-act="cpv" data-v="' + o[0] + '">' + icon(o[2]) + o[1] + '</button>';
    }).join('') + '</div>';
    var abertos = S.compromissos.filter(function (c) { return cpStatus(c) !== 'Concluído'; }).length;
    return {
      quadro: v === 'quadro',
      html: seg + cpToolbar() + '<p class="tiny muted" style="margin:0 0 10px">' + abertos + ' em aberto de ' + S.compromissos.length + '.</p>' +
        (v === 'quadro' ? cpQuadro(list) : cpTabela(list))
    };
  }
  ACT.cpv = function (el) {
    var v = el.getAttribute('data-v');
    try { localStorage.setItem('rcg-cpv', v); } catch (e) { /* privado */ }
    renderView();
  };

  /* Editar compromisso (janela) */
  function cpForm() {
    var d = UI.draft;
    // Mesmos menus suspensos da tabela (salvam ao tocar em Salvar) e um campo para cada coluna criada.
    var dd = function (label, k, multi) { return '<div class="field"><span class="field-label">' + label + '</span>' + ddBtn('cp.' + k, d[k], multi, 'data-draft="' + k + '"') + '</div>'; };
    var extras = tabCols('compromissos', CP_TAB).filter(function (c) { return c.extra; }).map(function (c) {
      return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.compromissos.' + c.k, (d.extras || {})[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>';
    }).join('');
    return '<div class="form-grid">' + inputField('Serviço', 'servico', 'text', { full: true, placeholder: 'O que precisa ser feito' }) +
      dd('Status', 'status') + dd('Responsável', 'responsavel') + dd('Setor', 'setores', true) + dd('Classificação', 'classificacao') + dd('Tipo de atividade', 'tipo') + dd('Mês', 'mes') +
      '<div class="field"><label for="cp-prazo">Prazo</label><input id="cp-prazo" type="date" data-bind="prazo" value="' + esc(d.prazo || '') + '"><span class="tiny muted">Com prazo, entra sozinho no seu Google Agenda.</span></div>' +
      extras + inputField('Como fazer / observações', 'observacoes', 'textarea', { full: true, rows: 6, placeholder: 'Passo a passo, cuidados, o que precisa ser dito sobre este compromisso…' }) + '</div>';
  }
  function cpAbrir(item) {
    UI.draft = item; UI.draftKey = '~cp';
    var foot = (item.id ? '<button class="btn btn-danger" data-act="cp-del" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="cp-save">Salvar</button>';
    openSheet(item.id ? 'Compromisso' : 'Novo compromisso', cpForm(), foot, function () { UI.draft = null; UI.draftKey = null; });
  }
  ACT['cp-edit'] = function (el) { var c = byId(S.compromissos, el.getAttribute('data-id')); if (c) cpAbrir(clone(c)); };
  ACT['cp-new'] = function (el) {
    var st = el && el.getAttribute('data-st'), dia = el && el.getAttribute('data-d');
    var mes = dia ? CP_MESES[+dia.slice(5, 7) - 1] : CP_MESES[new Date().getMonth()];
    cpAbrir({ servico: '', setores: UI.cp.setor ? [UI.cp.setor] : [], status: st || 'Não iniciada', classificacao: '', mes: mes, tipo: '', prazo: dia || '', responsavel: 'Rebeca' });
  };
  ACT['cp-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.servico || '').trim()) { toast('Escreva o serviço.', true); return; }
    if (!d.status) d.status = 'Pendente';
    if (d.prazo && !d.mes) d.mes = CP_MESES[+d.prazo.slice(5, 7) - 1];
    el.disabled = true;
    saveItem('compromissos', d).then(function () { gInvalidate(); closeSheet(); toast('Compromisso salvo.'); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['cp-del'] = function () {
    var d = UI.draft;
    if (!d || !d.id || !confirm('Excluir este compromisso?')) return;
    deleteItem('compromissos', d.id).then(function () { gInvalidate(); closeSheet(); toast('Compromisso excluído.'); renderView(); }, fail);
  };

  /* ------------------------------------------------------------------ */
  /* Setores: pastas                                                      */
  /* ------------------------------------------------------------------ */
  var PI_SETORES = ['fiscal', 'dp', 'contabil', 'societario'];
    function pgByChave(k) { return S.paginas.filter(function (p) { return p.chave === k; })[0] || null; }
  function pgFilhas(k) { return S.paginas.filter(function (p) { return p.pai === k; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0) || a.id - b.id; }); }
  function pgRaiz(p) { var x = p, n = 0; while (x && x.pai && n++ < 20) x = pgByChave(x.pai) || null; return x || p; }

  /* Texto simples das páginas: ## títulos, - listas, - [ ] tarefas, 1. passos, > destaque, | tabela |, **negrito**, links. */
  function mdInline(s) {
    var out = esc(s);
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (m, t, u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + t + '</a>'; });
    out = out.replace(/(^|[\s(])(https?:\/\/[^\s<]+)/g, function (m, p, u) {
      var fim = (u.match(/[.,;:)]+$/) || [''])[0];
      u = u.slice(0, u.length - fim.length);
      return p + '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>' + fim;
    });
    return out.replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  }
  function mdHTML(text) {
    var lines = String(text || '').split('\n'), html = '', i = 0, m;
    while (i < lines.length) {
      var l = lines[i];
      if (/^\s*$/.test(l)) { i++; continue; }
      if ((m = l.match(/^(#{2,4})\s+(.*)/))) { html += '<h' + (m[1].length + 1) + ' class="md-h">' + mdInline(m[2]) + '</h' + (m[1].length + 1) + '>'; i++; continue; }
      if (/^-{3,}\s*$/.test(l)) { html += '<hr class="md-hr">'; i++; continue; }
      if (/^>/.test(l)) {
        var q = [];
        while (i < lines.length && /^>/.test(lines[i])) q.push(mdInline(lines[i++].replace(/^>\s?/, '')));
        html += '<div class="md-callout">' + q.join('<br>') + '</div>';
        continue;
      }
      if (/^\|.*\|\s*$/.test(l)) {
        var rows = [];
        while (i < lines.length && /^\|.*\|\s*$/.test(lines[i])) rows.push(lines[i++].trim().slice(1, -1).split('|'));
        html += '<div class="table-wrap md-table"><table>' + rows.map(function (r, ri) {
          var tag = ri === 0 ? 'th' : 'td';
          return '<tr>' + r.map(function (c) { return '<' + tag + '>' + mdInline(c.trim()) + '</' + tag + '>'; }).join('') + '</tr>';
        }).join('') + '</table></div>';
        continue;
      }
      if ((m = l.match(/^(\s*)- \[( |x)\]\s?(.*)/i))) {
        html += '<label class="md-check' + (m[1].length ? ' sub' : '') + '"><input type="checkbox" data-act="pg-check" data-line="' + i + '"' + (m[2] !== ' ' ? ' checked' : '') + '><span>' + mdInline(m[3]) + '</span></label>';
        i++; continue;
      }
      if ((m = l.match(/^(\s*)[-*]\s+(.*)/))) { html += '<div class="md-li' + (m[1].length ? ' sub' : '') + '">' + mdInline(m[2]) + '</div>'; i++; continue; }
      if ((m = l.match(/^(\s*)(\d+)\.\s+(.*)/))) { html += '<div class="md-li num' + (m[1].length ? ' sub' : '') + '"><span class="n">' + m[2] + '.</span><span>' + mdInline(m[3]) + '</span></div>'; i++; continue; }
      html += '<p class="md-p">' + mdInline(l) + '</p>';
      i++;
    }
    return html;
  }

  // Cada setor e cada página com subpáginas aparece como uma pasta.
  function pasta(href, titulo, sub, ico) {
    return '<a class="pasta" href="' + href + '"><span class="pasta-ico">' + icon(ico || 'folder') + '</span><span class="pasta-t">' + esc(titulo || 'Sem título') + '</span>' +
      (sub ? '<span class="pasta-s">' + esc(sub) + '</span>' : '') + '</a>';
  }
  function pgPasta(p) {
    var n = pgFilhas(p.chave).length + (!p.pai && CTL_COLS[p.chave] ? 1 : 0);
    return pasta('#/processos/' + encodeURIComponent(p.chave), p.titulo, n ? n + (n === 1 ? ' item' : ' itens') : (p.conteudo ? '' : 'Ainda sem informações'), 'folder');
  }
  // Setor da rota atual, para marcar o item certo no menu.
  function setorDaRota(id) {
    if (!id) return '';
    if (id.indexOf('ctl-') === 0) return id.slice(4);
    var p = pgByChave(decodeURIComponent(id));
    return p ? pgRaiz(p).chave : '';
  }
  // Abas do setor no topo (como na Biblioteca): Controle de atividades, Sites relevantes...
  function setorAbas(raiz) {
    var abas = [];
    if (CTL_COLS[raiz.chave]) abas.push({ k: 'ctl', t: 'Controle de atividades', href: '#/processos/ctl-' + raiz.chave });
    pgFilhas(raiz.chave).forEach(function (f) { abas.push({ k: f.chave, t: f.titulo, href: '#/processos/' + encodeURIComponent(f.chave) }); });
    if (raiz.conteudo) abas.push({ k: 'sobre', t: 'Sobre o setor', href: '#/processos/' + encodeURIComponent(raiz.chave) + '?sobre=1' });
    return abas;
  }
  function setorBarra(raiz, ativa) {
    return '<div class="chips setor-abas">' + setorAbas(raiz).map(function (a) {
      return '<a class="toggle" href="' + a.href + '" aria-pressed="' + (a.k === ativa) + '">' + esc(a.t) + '</a>';
    }).join('') + '<button class="toggle" data-act="pg-new" data-pai="' + esc(raiz.chave) + '" data-setor="' + esc(raiz.setor) + '">' + icon('plus') + 'Nova aba</button></div>';
  }
  // Bloco de informações: clicou, já edita ali mesmo (sem botão Editar no topo).
  function pgEditando(p) { return UI.pgEdit && UI.pgEdit.k === p.chave && UI.pgEdit.raw === UI.route.raw; }
  function pgBloco(p, vazio) {
    if (pgEditando(p)) {
      return '<section class="card pg-editor"><div class="form-grid">' +
        '<label class="field full"><span class="field-label">Título</span><input id="pe-t" type="text" value="' + esc(p.titulo) + '"></label>' +
        '<label class="field full"><span class="field-label">Informações</span><textarea id="pe-c" class="tall" rows="14">' + esc(p.conteudo || '') + '</textarea>' +
        '<span class="tiny muted">## Título · - item · - [ ] tarefa · 1. passo · &gt; destaque · **negrito** · | tabela | · links aparecem sozinhos</span></label></div>' +
        '<div class="btn-row" style="margin-top:12px">' + (p.pai ? '<button class="btn btn-danger" data-act="pe-del" data-k="' + esc(p.chave) + '" style="margin-right:auto">Excluir</button>' : '') +
        '<button class="btn" data-act="pe-cancel">Cancelar</button><button class="btn btn-primary" data-act="pe-save" data-k="' + esc(p.chave) + '">Salvar</button></div></section>';
    }
    return '<section class="card md pg-bloco" data-k="' + esc(p.chave) + '" tabindex="0" role="button" aria-label="Editar ' + esc(p.titulo) + '">' +
      (p.conteudo ? mdHTML(p.conteudo) : '<p class="muted" style="margin:0">' + (vazio || 'Clique aqui para escrever.') + '</p>') + '</section>';
  }
  function pgAbrirEditor(k) {
    UI.pgEdit = { k: k, raw: UI.route.raw }; renderView();
    var t = $('#pe-c'); if (t) { t.focus(); autoGrow(t); }
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pg-bloco');
    if (!b || e.target.closest('a, input, button, label, select, textarea')) return;
    pgAbrirEditor(b.getAttribute('data-k'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('pg-bloco')) pgAbrirEditor(e.target.getAttribute('data-k'));
  });
  ACT['pe-cancel'] = function () { UI.pgEdit = null; renderView(); };
  ACT['pe-save'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')), t = $('#pe-t').value.trim();
    if (!p) return;
    if (!t) { toast('Dê um título.', true); return; }
    el.disabled = true;
    api('PUT', 'paginas/' + p.id, { titulo: t, conteudo: $('#pe-c').value }).then(function (sv) {
      Object.assign(p, sv); UI.pgEdit = null; toast('Salvo.'); renderView();
    }, function (er) { el.disabled = false; fail(er); });
  };
  ACT['pe-del'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k'));
    if (!p) return;
    if (pgFilhas(p.chave).length) { toast('Exclua as pastas de dentro primeiro.', true); return; }
    if (!confirm('Excluir "' + p.titulo + '"?')) return;
    deleteItem('paginas', p.id).then(function () { UI.pgEdit = null; toast('Excluído.'); go('#/processos/' + encodeURIComponent(p.pai)); }, fail);
  };
  VIEWS.processos = function (r) {
    if (r.id && r.id.indexOf('ctl-') === 0) {
      var setor = r.id.slice(4), rz = pgByChave(setor), cv = ctlView(r, setor);
      if (!rz) return cv;
      return { title: rz.titulo, wide: true, mount: cv.mount, body: setorBarra(rz, 'ctl') + cv.body };
    }
    if (!r.id) {
      return { title: 'Setores', body: '<div class="pastas">' + PI_SETORES.map(pgByChave).filter(Boolean).map(pgPasta).join('') + '</div>' };
    }
    var p = pgByChave(decodeURIComponent(r.id));
    if (!p) return { title: 'Página não encontrada', back: '#/processos', body: '<div class="empty card">Essa página não existe mais.</div>' };
    var raiz = pgRaiz(p);
    if (!p.pai) {
      // Abrir o setor já mostra a primeira aba (no Fiscal e no DP, o Controle de atividades).
      var abas = setorAbas(raiz).filter(function (a) { return a.k !== 'sobre'; });
      if (r.q.sobre) return { title: raiz.titulo, body: setorBarra(raiz, 'sobre') + pgBloco(raiz) };
      if (!abas.length) return { title: raiz.titulo, body: setorBarra(raiz, '') + pgBloco(raiz, 'Ainda sem informações. Clique aqui para escrever sobre o setor, ou use "Nova aba".') };
      return VIEWS.processos({ name: r.name, id: abas[0].k === 'ctl' ? 'ctl-' + raiz.chave : abas[0].k, q: {}, raw: r.raw });
    }
    // Aba do setor: bloco de informações + pastas. Pasta: só o bloco (sem subpáginas).
    var topo = p, n = 0;
    while (topo.pai && topo.pai !== raiz.chave && n++ < 20) topo = pgByChave(topo.pai) || raiz;
    var filhas = pgFilhas(p.chave), funda = p.pai !== raiz.chave;
    var trilha = [], x = p; n = 0;
    while (funda && x && x.pai && x.pai !== raiz.chave && n++ < 20) { x = pgByChave(x.pai); if (x) trilha.unshift('<a href="#/processos/' + encodeURIComponent(x.chave) + '">' + esc(x.titulo) + '</a>'); }
    var add = funda ? '' : '<button class="pasta pasta-add" data-act="pg-new" data-pai="' + esc(p.chave) + '" data-setor="' + esc(raiz.setor) + '">' + icon('plus') + '<span class="pasta-t">Nova pasta</span></button>';
    var pastas = filhas.length || add ? '<div class="pastas" style="margin-top:14px">' + filhas.map(pgPasta).join('') + add + '</div>' : '';
    return {
      title: raiz.titulo, back: funda ? '#/processos/' + encodeURIComponent(p.pai) : null,
      body: setorBarra(raiz, topo.chave) + (funda ? '<nav class="tiny muted pg-trilha">' + trilha.join(' / ') + (trilha.length ? ' / ' : '') + '<b>' + esc(p.titulo) + '</b></nav>' : '') + pgBloco(p) + pastas
    };
  };
  ACT['pg-check'] = function (el) {
    var p = pgByChave(decodeURIComponent(UI.route.id || '')), i = +el.getAttribute('data-line');
    if (!p) return;
    var lines = String(p.conteudo).split('\n');
    lines[i] = lines[i].replace(/- \[( |x)\]/i, el.checked ? '- [x]' : '- [ ]');
    p.conteudo = lines.join('\n');
    api('PUT', 'paginas/' + p.id, { conteudo: p.conteudo }).then(function (s) { Object.assign(p, s); }, function (e) { el.checked = !el.checked; fail(e); });
  };
  function pgAbrir(item) {
    UI.draft = item; UI.draftKey = '~pg';
    var foot = '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="pg-save">Salvar</button>';
    openSheet(item.pai && pgByChave(item.pai) && !pgByChave(item.pai).pai ? 'Nova aba' : 'Nova pasta', '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true }) +
      inputField('Conteúdo', 'conteudo', 'textarea', { full: true, tall: true, rows: 16, help: '## Título · - item · - [ ] tarefa · 1. passo · &gt; destaque · **negrito** · | tabela | · links aparecem sozinhos' }) + '</div>', foot, function () { UI.draft = null; UI.draftKey = null; });
  }
  ACT['pg-new'] = function (el) {
    var pai = el.getAttribute('data-pai');
    pgAbrir({ setor: el.getAttribute('data-setor'), chave: 'p' + Date.now().toString(36), pai: pai, titulo: '', conteudo: '', ordem: 1000 + pgFilhas(pai).length });
  };
  ACT['pg-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Dê um título à página.', true); return; }
    el.disabled = true;
    saveItem('paginas', d).then(function (s) {
      closeSheet(); toast('Página salva.');
      if (!d.id) go('#/processos/' + encodeURIComponent(s.chave)); else renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };

  /* ------------------------------------------------------------------ */
  /* Controle de atividades (Fiscal e DP)                                 */
  /* ------------------------------------------------------------------ */
  var CTL_COLS = {
    fiscal: [
      { k: 'comprovantes', t: 'Comprovantes das despesas (NF, Recibo)', o: ['RECEBIDO', 'NÃO RECEBI', '________', 'SUSPENSO'] },
      { k: 'dexion', t: 'Dexion Fiscal', o: ['FEITO', 'AINDA NÃO FIZ', '________', 'SUSPENSO'] },
      { k: 'defis', t: 'DEFIS / DASN', o: ['ENVIADO', 'FEITO', 'SÓ ANO QUE VEM', '________'] },
      { k: 'efd', t: 'EFD - ICMS/IPI', o: ['________', 'NÃO FEITO', 'FEITO', 'SUSPENSO'] },
      { k: 'das', t: 'DAS', o: ['ENVIADO', 'EMITIDO', 'SEM MOVIMENTO', 'NÃO FEITO', '________', 'SUSPENSO'] },
      { k: 'nf', t: 'Nota Fiscal', o: ['ENVIADO', 'EMITIDO', 'AINDA NÃO FIZ', '________', 'SUSPENSO', 'SÓ DE NUTRIÇÃO'] },
      { k: 'obs', t: 'Observação' },
      { k: 'extrato', t: 'Extrato de fatura', o: ['RECEBIDO', 'NÃO RECEBI', '________', 'SUSPENSO'] }
    ],
    dp: [
      { k: 'prolabore', t: 'Pró labore', o: ['SIM', '________', 'SUSPENSO'], fixo: true },
      { k: 'func', t: 'Funcionário', o: ['SIM', '________'], fixo: true },
      { k: 'cc_prol', t: 'Contra Cheque - pró labore', o: ['ENVIADO', 'NÃO ENVIO', '________'] },
      { k: 'inss', t: 'INSS', o: ['EMITIDO', 'ENVIADO', 'SEM MOVIMENTO', 'NÃO FEITO', '________', 'SUSPENSO'] },
      { k: 'irpf', t: 'IRPF', o: ['NÃO FEITO', 'EMITIDO', 'ENVIADO', '________'] },
      { k: 'cc_func', t: 'Contra-Cheque - Funcionário', o: ['________', 'ENVIADO', 'NÃO ENVIO'] },
      { k: 'fgts', t: 'FGTS', o: ['NÃO FEITO', '________', 'EMITIDO', 'ENVIADO'] },
      { k: 'obs', t: 'Observação' }
    ]
  };
  // Colunas do controle: as padrão acima ou as que a equipe alterou (salvas nas configurações).
  function ctlCols(setor) {
    var c = S.settings.custom && S.settings.custom.ctl_cols && S.settings.custom.ctl_cols[setor];
    return Array.isArray(c) && c.length ? c : CTL_COLS[setor];
  }
  ACT['ctl-col'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), c = i >= 0 ? ctlCols(setor)[i] : { t: '', o: [] };
    var tipo = c.o ? 'op' : 'tx';
    openSheet(i >= 0 ? 'Coluna' : 'Nova coluna', '<div class="form-grid">' +
      '<label class="field full"><span class="field-label">Nome da coluna</span><input id="cc-t" type="text" value="' + esc(c.t) + '"></label>' +
      '<label class="field full"><span class="field-label">Tipo</span><select id="cc-tipo"><option value="op"' + (tipo === 'op' ? ' selected' : '') + '>Lista de opções (cores)</option><option value="tx"' + (tipo === 'tx' ? ' selected' : '') + '>Texto livre</option></select></label>' +
      '<label class="field full"><span class="field-label">Opções (uma por linha)</span><textarea id="cc-o" rows="6">' + esc((c.o || []).join('\n')) + '</textarea></label>' +
      (i >= 0 ? '<p class="tiny muted">Para mudar a ordem, segure o nome da coluna na tabela e arraste.</p>' : '') + '</div>',
      (i >= 0 ? '<button class="btn btn-danger" data-act="ctl-col-del" data-setor="' + setor + '" data-i="' + i + '" style="margin-right:auto">Tirar coluna</button>' : '') +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ctl-col-save" data-setor="' + setor + '" data-i="' + i + '">Salvar</button>');
  };
  function ctlColsSalvar(setor, cols, msg) {
    return salvarCustom('ctl_cols', setor, cols, ctlCols(setor)).then(function () { closeSheet(); toast(msg); renderView(); }, fail);
  }
  ACT['ctl-col-save'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), cols = clone(ctlCols(setor));
    var t = $('#cc-t').value.trim(), op = $('#cc-tipo').value === 'op';
    var o = $('#cc-o').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!t) { toast('Dê um nome à coluna.', true); return; }
    if (op && !o.length) { toast('Coloque pelo menos uma opção, ou escolha Texto livre.', true); return; }
    var c = i >= 0 ? cols[i] : { k: 'c' + Date.now().toString(36) };
    c.t = t; if (op) c.o = o; else delete c.o;
    if (i < 0) cols.push(c);
    ctlColsSalvar(setor, cols, 'Coluna salva.');
  };
  ACT['ctl-col-del'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), cols = clone(ctlCols(setor));
    if (cols.length < 2) { toast('A tabela precisa de pelo menos uma coluna.', true); return; }
    if (!confirm('Tirar a coluna "' + cols[i].t + '"? O que já foi marcado nela fica guardado, só não aparece.')) return;
    cols.splice(i, 1);
    ctlColsSalvar(setor, cols, 'Coluna retirada.');
  };
  var CTL_COR = { 'ENVIADO': 'green', 'RECEBIDO': 'green', 'SIM': 'green', 'EMITIDO': 'blue', 'FEITO': 'blue', 'SEM MOVIMENTO': 'yellow', 'SÓ ANO QUE VEM': 'yellow', 'NÃO FEITO': 'red', 'NÃO RECEBI': 'red', 'NÃO ENVIO': 'red', 'AINDA NÃO FIZ': 'red', '________': 'purple', 'SUSPENSO': 'orange', 'SÓ DE NUTRIÇÃO': 'brown' };
  var CTL_PEND = ['NÃO FEITO', 'NÃO RECEBI', 'AINDA NÃO FIZ'];
  // Ao copiar o mês anterior, só passa o que não muda de um mês para o outro.
  var CTL_COPIA = ['________', 'SUSPENSO', 'SÓ ANO QUE VEM', 'SÓ DE NUTRIÇÃO'];

  function ctlLinhas(setor, ano, mes) {
    return S.controles.filter(function (c) { return c.setor === setor && c.ano === ano && c.mes === mes; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0) || a.id - b.id; });
  }
  function ctlView(r, setor) {
    var cols = ctlCols(setor);
    if (!cols) return { title: 'Controle de atividades', back: '#/processos', body: '<div class="empty card">Setor sem controle de atividades.</div>' };
    var hoje = new Date();
    var anos = S.controles.filter(function (c) { return c.setor === setor; }).map(function (c) { return c.ano; });
    anos.push(hoje.getFullYear());
    anos = anos.filter(function (a, i) { return a && anos.indexOf(a) === i; }).sort();
    var ano = +r.q.a || hoje.getFullYear(), mes = +r.q.m || hoje.getMonth() + 1;
    var linhas = ctlLinhas(setor, ano, mes);
    var base = '#/processos/ctl-' + setor + '?a=' + ano + '&m=';
    var meses = '<div class="seg ctl-meses" role="tablist">' + CP_MESES.map(function (n, i) {
      var tem = ctlLinhas(setor, ano, i + 1).length;
      return '<button role="tab" aria-selected="' + (mes === i + 1) + '" data-act="go" data-href="' + base + (i + 1) + '"' + (tem ? '' : ' class="vazio"') + '>' + n + '</button>';
    }).join('') + '</div>';
    var anoSel = '<select data-act-change="ctl-ano" data-setor="' + setor + '" aria-label="Ano" style="width:auto">' + anos.map(function (a) { return '<option' + (a === ano ? ' selected' : '') + '>' + a + '</option>'; }).join('') + '</select>';
    var pend = 0;
    linhas.forEach(function (l) { cols.forEach(function (c) { if (CTL_PEND.indexOf((l.valores || {})[c.k]) >= 0) pend++; }); });
    var tabela;
    if (!linhas.length) {
      var ant = mes === 1 ? ctlLinhas(setor, ano - 1, 12) : ctlLinhas(setor, ano, mes - 1);
      tabela = '<div class="empty card"><p style="margin:0 0 12px">Nenhuma empresa em ' + CP_MESES[mes - 1] + ' de ' + ano + '.</p>' +
        (ant.length ? '<button class="btn btn-primary" data-act="ctl-copiar" data-setor="' + setor + '" data-a="' + ano + '" data-m="' + mes + '">Copiar as ' + ant.length + ' empresas de ' + CP_MESES[(mes + 10) % 12] + '</button> ' : '') +
        '<button class="btn" data-act="ctl-add" data-setor="' + setor + '" data-a="' + ano + '" data-m="' + mes + '">+ Empresa</button></div>';
    } else {
      tabela = '<div class="table-wrap ctl-wrap"><table class="ctl-table"><thead><tr data-sort="ctl:' + setor + '" data-sort-axis="x"><th class="ctl-emp">Nome da empresa</th>' + cols.map(function (c, i) { return '<th data-sort-item><button class="ctl-col" data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '" title="Toque para alterar ou tirar; segure e arraste para mudar a ordem">' + esc(c.t) + '</button></th>'; }).join('') +
        '<th><button class="ctl-col ctl-col-add" data-act="ctl-col" data-setor="' + setor + '" data-i="-1">+ Coluna</button></th></tr></thead><tbody>' +
        linhas.map(function (l) {
          var v = l.valores || {};
          return '<tr><td class="ctl-emp"><button class="ctl-nome" data-act="ctl-emp" data-id="' + l.id + '">' + esc(l.empresa) + '</button></td>' + cols.map(function (c) {
            var val = v[c.k] || '';
            if (!c.o) return '<td class="ctl-obs"><input type="text" data-ctl="' + l.id + '" data-k="' + c.k + '" value="' + esc(val) + '" aria-label="' + esc(c.t + ' de ' + l.empresa) + '" placeholder="—"></td>';
            var opts = c.o.indexOf(val) < 0 && val ? c.o.concat([val]) : c.o;
            return '<td><select class="ctl-sel c-' + (CTL_COR[val] || 'none') + '" data-ctl="' + l.id + '" data-k="' + c.k + '" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"><option value="">—</option>' +
              opts.map(function (o) { return '<option' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select></td>';
          }).join('') + '<td></td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<button class="linkbtn-add" style="margin-top:10px" data-act="ctl-add" data-setor="' + setor + '" data-a="' + ano + '" data-m="' + mes + '">+ Empresa</button>';
    }
    return {
      title: 'Controle de atividades', wide: true, back: '#/processos/' + setor,
      mount: function (root) { var a = $('.ctl-meses [aria-selected="true"]', root), seg = $('.ctl-meses', root); if (a && seg) seg.scrollLeft = a.offsetLeft - seg.clientWidth / 2 + a.offsetWidth / 2; },
      body: '<div class="toolbar">' + anoSel + '<span class="small muted">' + linhas.length + (linhas.length === 1 ? ' empresa' : ' empresas') + (pend ? ' · <b class="ctl-pend">' + pend + (pend === 1 ? ' pendência' : ' pendências') + '</b>' : '') + '</span></div>' +
        meses + '<div style="margin-top:12px">' + tabela + '</div>'
    };
  }
  function ctlSalvar(l, k, val) {
    var v = Object.assign({}, l.valores || {});
    if (val) v[k] = val; else delete v[k];
    var antes = l.valores;
    l.valores = v;
    return api('PUT', 'controles/' + l.id, { valores: v }).then(function (s) { Object.assign(l, s); }, function (e) { l.valores = antes; renderView(); fail(e); });
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute) return;
    if (el.getAttribute('data-act-change') === 'ctl-ano') { go('#/processos/ctl-' + el.getAttribute('data-setor') + '?a=' + el.value + '&m=' + (+(UI.route.q.m) || new Date().getMonth() + 1)); return; }
    var id = el.getAttribute('data-ctl');
    if (!id) return;
    var l = byId(S.controles, id);
    if (!l) return;
    if (el.tagName === 'SELECT') el.className = 'ctl-sel c-' + (CTL_COR[el.value] || 'none');
    ctlSalvar(l, el.getAttribute('data-k'), el.value.trim()).then(function () { if (el.tagName === 'SELECT') renderView(); });
  });
  ACT['ctl-copiar'] = function (el) {
    var setor = el.getAttribute('data-setor'), ano = +el.getAttribute('data-a'), mes = +el.getAttribute('data-m');
    var ant = mes === 1 ? ctlLinhas(setor, ano - 1, 12) : ctlLinhas(setor, ano, mes - 1);
    var cols = ctlCols(setor);
    el.disabled = true;
    // Um por vez, na ordem: a tabela fica igual à do mês anterior.
    ant.reduce(function (p, l) {
      return p.then(function () {
        var v = {};
        cols.forEach(function (c) { var x = (l.valores || {})[c.k]; if (x && (!c.o || c.fixo || CTL_COPIA.indexOf(x) >= 0)) v[c.k] = x; });
        return saveItem('controles', { setor: setor, ano: ano, mes: mes, empresa: l.empresa, valores: v, ordem: l.ordem });
      });
    }, Promise.resolve()).then(function () { toast('Empresas copiadas. Os status do mês começam em branco.'); renderView(); }, function (e) { el.disabled = false; fail(e); renderView(); });
  };
  function ctlEmpresas(setor) {
    var n = S.controles.filter(function (c) { return c.setor === setor; }).map(function (c) { return c.empresa; });
    return n.filter(function (x, i) { return n.indexOf(x) === i; }).sort();
  }
  ACT['ctl-add'] = function (el) {
    var setor = el.getAttribute('data-setor');
    UI.draft = { setor: setor, ano: +el.getAttribute('data-a'), mes: +el.getAttribute('data-m'), empresa: '', valores: {}, ordem: 999 }; UI.draftKey = '~ctl';
    openSheet('Adicionar empresa', '<div class="form-grid"><div class="field full"><label for="ctl-e">Nome da empresa</label><input id="ctl-e" list="ctl-emps" data-bind="empresa" autocomplete="off">' +
      '<datalist id="ctl-emps">' + ctlEmpresas(setor).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist></div></div>',
    '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ctl-add-ok">Adicionar</button>', function () { UI.draft = null; UI.draftKey = null; });
  };
  ACT['ctl-add-ok'] = function (el) {
    var d = UI.draft;
    if (!String(d.empresa || '').trim()) { toast('Escreva o nome da empresa.', true); return; }
    d.ordem = ctlLinhas(d.setor, d.ano, d.mes).length;
    el.disabled = true;
    saveItem('controles', d).then(function () { closeSheet(); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ctl-emp'] = function (el) {
    var l = byId(S.controles, el.getAttribute('data-id'));
    if (!l) return;
    UI.draft = clone(l); UI.draftKey = '~ctl';
    openSheet('Empresa no mês', '<div class="form-grid">' + inputField('Nome da empresa', 'empresa', 'text', { full: true }) + '</div><p class="tiny muted" style="margin-top:10px">Excluir tira a empresa só deste mês.</p>',
      '<button class="btn btn-danger" data-act="ctl-emp-del" style="margin-right:auto">Excluir do mês</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ctl-emp-ok">Salvar</button>', function () { UI.draft = null; UI.draftKey = null; });
  };
  ACT['ctl-emp-ok'] = function (el) {
    var d = UI.draft;
    if (!String(d.empresa || '').trim()) { toast('Escreva o nome da empresa.', true); return; }
    el.disabled = true;
    api('PUT', 'controles/' + d.id, { empresa: d.empresa }).then(function (s) { Object.assign(byId(S.controles, d.id), s); closeSheet(); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ctl-emp-del'] = function () {
    var d = UI.draft;
    if (!d || !confirm('Tirar "' + d.empresa + '" deste mês?')) return;
    deleteItem('controles', d.id).then(function () { closeSheet(); renderView(); }, fail);
  };
