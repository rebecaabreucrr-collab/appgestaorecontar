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
  UI.cp = { busca: '', setor: '', ano: '', mes: '' };
  UI.ctlF = { ano: '', mes: '' };
  /** Mês da tarefa ('2026-07'): pelo prazo; sem prazo, pelo campo Mês perto de quando ela foi criada. */
  function cpQuando(c) {
    if (c.prazo) return c.prazo.slice(0, 7);
    var cri = String(c.created_at || '').slice(0, 7) || ym(new Date()), a = +cri.slice(0, 4), m = CP_MESES.indexOf(c.mes) + 1, d = m - +cri.slice(5);
    if (!m) return cpStatus(c) === 'Concluído' ? cri : ym(new Date()); // sem data nenhuma e por fazer: é de agora
    return (d < -6 ? a + 1 : d > 6 ? a - 1 : a) + '-' + pad(m);
  }

  function cpStatus(c) { var l = cpStatusList(); return l.indexOf(c.status) >= 0 ? c.status : (l.indexOf('Pendente') >= 0 ? 'Pendente' : l[0]); }
  function cpFiltrados() {
    var f = UI.cp, b = f.busca.trim().toLowerCase();
    return S.compromissos.filter(function (c) {
      return (!b || String(c.servico).toLowerCase().indexOf(b) >= 0) && (!f.setor || arr(c.setores).indexOf(f.setor) >= 0) && (!f.ano || cpQuando(c).slice(0, 4) === f.ano) && (!f.mes || cpQuando(c).slice(5) === f.mes);
    }).sort(function (a, b2) {
      var l = cpStatusList();
      return l.indexOf(cpStatus(a)) - l.indexOf(cpStatus(b2)) || String(a.prazo || '9999').localeCompare(String(b2.prazo || '9999')) || a.id - b2.id;
    });
  }
  function cpSetores(c) { return arr(c.setores).map(function (s) { return chip(s, opcCor('cp.setores', s)); }).join(''); }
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
    if (!list.length) return '<div class="empty card">Nenhuma tarefa aqui.</div>';
    var cols = tabCols('compromissos', CP_TAB);
    return '<div class="table-wrap cp-table"><table data-cartao="compromissos"><thead><tr data-sort="tab:compromissos" data-sort-axis="x">' + tabHead('compromissos', cols) + '</tr></thead><tbody>' +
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
    return '<div class="board cp-board">' + cols + '</div>';
  }
  function cpMover(id, st) {
    var c = byId(S.compromissos, id);
    if (!c || cpStatus(c) === st) return;
    var prev = c.status;
    c.status = st;
    renderView();
    api('PUT', 'compromissos/' + c.id, { status: st }).then(function (saved) { Object.assign(c, saved); gInvalidate(); toast('Movido para ' + st + '.'); }).catch(function (e) { c.status = prev; renderView(); fail(e); });
  }
  /** Arrastar cartões entre colunas (mouse e dedo) e abrir ao tocar. */
  function quadroMount(root, mover, abrirCartao) {
    var fine = window.matchMedia('(pointer: fine)').matches;
    touchDrag(root, mover);
    $all('.kcard', root).forEach(function (card) {
      card.addEventListener('click', function () { if (Date.now() >= touchDragUntil) abrirCartao(card); });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter') abrirCartao(card); });
      if (!fine) return;
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', card.getAttribute('data-id')); card.classList.add('dragging'); });
      card.addEventListener('dragend', function () { card.classList.remove('dragging'); });
    });
    if (!fine) return;
    $all('.col', root).forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('drop'); });
      col.addEventListener('drop', function (e) { e.preventDefault(); col.classList.remove('drop'); mover(e.dataTransfer.getData('text/plain'), col.getAttribute('data-etapa')); });
    });
  }
  /** Setor Escritório: as tarefas, em Lista ou Quadro. */
  function cpView(r) {
    var F = UI.cp;
    if (r.q.a && F._q !== r.raw) { F._q = r.raw; F.ano = r.q.a; F.mes = r.q.m ? pad(+r.q.m) : ''; F.setor = ''; F.busca = ''; }
    var list = cpFiltrados(), quadro = getVista('cp') === 'quadro';
    return { mount: quadro ? function (root) { quadroMount(root, cpMover, ACT['cp-edit']); } : null,
      actions: '<button class="btn btn-primary" data-act="cp-new">' + icon('plus') + '<span class="hide-mobile">Nova tarefa</span></button>',
      body: '<div class="vista-bar">' + vistaSeg('cp') + '<div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'cp', 'ano', 'Todos') + ddFiltro('tf.mes', 'Período', 'cp', 'mes', 'Todos') + ddFiltro('cpf.setor', 'Setor', 'cp', 'setor', 'Todos') + '</div>' +
        '<input class="search" type="search" placeholder="Buscar tarefa…" data-filter="cp.busca" value="' + esc(F.busca) + '"></div>' + (quadro ? cpQuadro(list) : cpTabela(list)) };
  }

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
      extras + inputField('Como fazer / observações', 'observacoes', 'textarea', { full: true, rows: 6, placeholder: 'Passo a passo, cuidados, o que precisa ser lembrado…' }) + '</div>';
  }
  function cpAbrir(item) {
    UI.draft = item; UI.draftKey = '~cp';
    var foot = (item.id ? '<button class="btn btn-danger" data-act="cp-del" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="cp-save">Salvar</button>';
    openSheet(item.id ? 'Tarefa' : 'Nova tarefa', cpForm(), foot, function () { UI.draft = null; UI.draftKey = null; });
  }
  ACT['cp-edit'] = function (el) { var c = byId(S.compromissos, el.getAttribute('data-id')); if (c) cpAbrir(clone(c)); };
  ACT['cp-new'] = function (el) {
    var st = el && el.getAttribute('data-st'), dia = el && el.getAttribute('data-d');
    var mes = CP_MESES[dia ? +dia.slice(5, 7) - 1 : UI.cp.mes && location.hash.indexOf('escritorio') > 0 ? +UI.cp.mes - 1 : new Date().getMonth()];
    cpAbrir({ servico: '', setores: UI.cp.setor ? [UI.cp.setor] : [], status: st || 'Não iniciada', classificacao: '', mes: mes, tipo: '', prazo: dia || '', responsavel: 'Rebeca' });
  };
  ACT['cp-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.servico || '').trim()) { toast('Escreva o serviço.', true); return; }
    if (!d.status) d.status = 'Pendente';
    if (d.prazo && !d.mes) d.mes = CP_MESES[+d.prazo.slice(5, 7) - 1];
    el.disabled = true;
    saveItem('compromissos', d).then(function () { gInvalidate(); closeSheet(); toast('Tarefa salva.'); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['cp-del'] = function () {
    var d = UI.draft;
    if (!d || !d.id || !confirm('Excluir esta tarefa?')) return;
    deleteItem('compromissos', d.id).then(function () { gInvalidate(); closeSheet(); toast('Tarefa excluída.'); renderView(); }, fail);
  };

  /* ------------------------------------------------------------------ */
  /* Setores: pastas                                                      */
  /* ------------------------------------------------------------------ */
  var PI_SETORES = ['fiscal', 'dp', 'contabil', 'societario', 'escritorio'];
  var PG_FIXAS = { biblioteca: ['marketing', 'Biblioteca'], escritorio: ['escritorio', 'Escritório'] }; // raízes que não precisam de página gravada
  // "sobre-fiscal": aba Sobre o setor (o texto fica na própria página do setor). "biblioteca": raiz das abas criadas na Biblioteca.
  function pgByChave(k) {
    var p = S.paginas.filter(function (x) { return x.chave === k; })[0] || null, m = !p && /^sobre-(.+)$/.exec(k || '');
    if (m) { var rz = pgByChave(m[1]); return rz ? { chave: k, pai: m[1], setor: rz.setor, titulo: 'Sobre o setor', tipo: 'pasta', _de: rz } : null; }
    return p || (PG_FIXAS[k] ? { chave: k, pai: '', setor: PG_FIXAS[k][0], titulo: PG_FIXAS[k][1], tipo: 'pasta' } : null);
  }
  function pgFilhas(k) { return S.paginas.filter(function (p) { return p.pai === k; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0) || a.id - b.id; }); }
  function pgRaiz(p) { var x = p, n = 0; while (x && x.pai && n++ < 20) x = pgByChave(x.pai) || null; return x || p; }
  // Setor da rota atual, para marcar o item certo no menu.
  function setorDaRota(id) {
    if (!id) return '';
    if (id === 'escritorio-tarefas') return 'escritorio';
    if (id.indexOf('ctl-') === 0) return id.slice(4);
    var p = pgByChave(decodeURIComponent(id));
    return p ? pgRaiz(p).chave : '';
  }
  /* ------------------------------------------------------------------ */
  /* Controle de atividades de cada setor: Lista e Quadro                 */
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
    ],
    contabil: [
      { k: 'extratos', t: 'Extratos bancários', o: ['RECEBIDO', 'NÃO RECEBI', '________', 'SUSPENSO'] },
      { k: 'lancamentos', t: 'Lançamentos contábeis', o: ['FEITO', 'NÃO FEITO', 'SEM MOVIMENTO', '________', 'SUSPENSO'] },
      { k: 'conciliacao', t: 'Conciliação bancária', o: ['FEITO', 'NÃO FEITO', 'SEM MOVIMENTO', '________', 'SUSPENSO'] },
      { k: 'balancete', t: 'Balancete', o: ['ENVIADO', 'FEITO', 'NÃO FEITO', '________', 'SUSPENSO'] },
      { k: 'balanco', t: 'Balanço e DRE', o: ['ENVIADO', 'FEITO', 'NÃO FEITO', 'SÓ ANO QUE VEM', '________'] },
      { k: 'obs', t: 'Observação' }
    ],
    societario: [
      { k: 'alteracao', t: 'Alteração contratual', o: ['ENVIADO', 'FEITO', 'NÃO FEITO', '________'] },
      { k: 'alvara', t: 'Alvará e licenças', o: ['ENVIADO', 'EMITIDO', 'NÃO FEITO', '________'] },
      { k: 'certidoes', t: 'Certidões negativas', o: ['ENVIADO', 'EMITIDO', 'NÃO FEITO', '________'] },
      { k: 'certificado', t: 'Certificado digital', o: ['FEITO', 'NÃO FEITO', '________'] },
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
  // Ao copiar o mês anterior, só passa o que não muda de um mês para o outro.
  var CTL_COPIA = ['________', 'SUSPENSO', 'SÓ ANO QUE VEM', 'SÓ DE NUTRIÇÃO'];

  function ctlLinhas(setor, ano, mes) {
    return S.controles.filter(function (c) { return c.setor === setor && c.ano === ano && c.mes === mes; }).sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0) || a.id - b.id; });
  }
  /** Empresas do último mês preenchido de um setor. */
  function ctlUltimas(setor) {
    var u = S.controles.filter(function (c) { return c.setor === setor; }).map(function (c) { return c.ano * 100 + c.mes; }).sort().pop();
    return u ? ctlLinhas(setor, Math.floor(u / 100), u % 100) : [];
  }
  /** Lista ou Quadro: o app lembra o último usado. */
  function getVista(k) { try { return localStorage.getItem('rcg-vista-' + k) === 'quadro' ? 'quadro' : 'lista'; } catch (e) { return 'lista'; } }
  function vistaSeg(k) {
    var v = getVista(k);
    return '<div class="seg vista" role="tablist">' + [['lista', 'Lista', 'list'], ['quadro', 'Quadro', 'kanban']].map(function (o) {
      return '<button role="tab" aria-selected="' + (v === o[0]) + '" data-act="vista" data-g="' + k + '" data-v="' + o[0] + '">' + icon(o[2]) + o[1] + '</button>';
    }).join('') + '</div>';
  }
  ACT.vista = function (el) { try { localStorage.setItem('rcg-vista-' + el.getAttribute('data-g'), el.getAttribute('data-v')); } catch (e) { /* privado */ } renderView(); };
  FILTRO_MUDOU.ctlF = function () { go('#/processos/ctl-' + UI.route.id.slice(4) + '?a=' + UI.ctlF.ano + '&m=' + (+UI.ctlF.mes)); };

  function ctlView(r, setor) {
    var cols = ctlCols(setor);
    if (!cols) return { title: 'Controle de atividades', back: '#/processos', body: '<div class="empty card">Setor sem controle de atividades.</div>' };
    var hoje = new Date(), ano = +r.q.a || hoje.getFullYear(), mes = +r.q.m || hoje.getMonth() + 1;
    UI.ctlF.ano = String(ano); UI.ctlF.mes = pad(mes);
    var linhas = ctlLinhas(setor, ano, mes), quadro = getVista('ctl') === 'quadro', da = ' data-setor="' + setor + '" data-a="' + ano + '" data-m="' + mes + '"';
    var n = tfConta(tfItens(String(ano), pad(mes)).filter(function (i) { return i.tipo === 'ctl' && i.setores[0] === setor; }));
    var pe = '<div class="btn-row" style="margin-top:12px"><button class="linkbtn-add" data-act="ctl-add"' + da + '>+ Empresa</button><button class="linkbtn-add" data-act="ctl-colunas" data-setor="' + setor + '">Atividades</button></div>';
    var corpo;
    if (!linhas.length) {
      var ant = mes === 1 ? ctlLinhas(setor, ano - 1, 12) : ctlLinhas(setor, ano, mes - 1), nunca = !ctlEmpresas(setor).length;
      var de = nunca ? Object.keys(CTL_COLS).filter(function (k) { return k !== setor && podeVer('processos/' + k) && ctlUltimas(k).length; })[0] : '';
      corpo = '<div class="empty card ctl-vazio"><p style="margin:0 0 12px">Nenhuma empresa em ' + CP_MESES[mes - 1] + ' de ' + ano + '.</p>' +
        (ant.length ? '<button class="btn btn-primary" data-act="ctl-copiar"' + da + '>Copiar as ' + ant.length + ' empresas de ' + CP_MESES[(mes + 10) % 12] + '</button> ' :
          de ? '<button class="btn btn-primary" data-act="ctl-copiar" data-de="' + de + '"' + da + '>Usar as ' + ctlUltimas(de).length + ' empresas do ' + esc(pgByChave(de).titulo) + '</button> ' : '') +
        '<button class="btn" data-act="ctl-add"' + da + '>+ Empresa</button></div>';
    } else if (quadro) corpo = ctlQuadro(linhas, cols, ano, mes) + pe;
    else if (ehCel()) corpo = ctlCartoes(linhas, cols) + pe;
    else {
      corpo = '<div class="table-wrap ctl-wrap"><table class="ctl-table"><thead><tr data-sort="ctl:' + setor + '" data-sort-axis="x"><th class="ctl-emp">Nome da empresa</th>' + cols.map(function (c, i) { return '<th data-sort-item><button class="ctl-col" data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '" title="Toque para alterar ou tirar; segure e arraste para mudar a ordem">' + esc(c.t) + '</button></th>'; }).join('') +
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
        '<button class="linkbtn-add" style="margin-top:10px" data-act="ctl-add"' + da + '>+ Empresa</button>';
    }
    return {
      title: 'Controle de atividades', wide: true, back: '#/processos/' + setor, mount: quadro && linhas.length ? function (root) { quadroMount(root, ctlMover, ACT['ctl-carta']); } : null,
      body: '<div class="vista-bar">' + vistaSeg('ctl') + '<div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'ctlF', 'ano') + ddFiltro('tf.mes', 'Período', 'ctlF', 'mes') + '</div>' +
        (linhas.length ? '<span class="small muted vista-n">' + nbQtd(linhas.length, 'empresa', 'empresas') + (n.total ? ' · ' + n.feito + ' de ' + n.total + ' feitas' : '') + '</span>' : '') + '</div>' + corpo
    };
  }

  /* ---------- Quadro: cada atividade de cada empresa é um cartão ---------- */
  var CTL_ETAPAS = [['fazer', 'A fazer', 'gray'], ['pronto', 'Prontas para enviar', 'orange'], ['feito', 'Enviadas e concluídas', 'green']];
  function ctlQuadro(linhas, cols, ano, mes) {
    var atraso = ano + '-' + pad(mes) < ym(new Date());
    return '<div class="board ctl-board">' + CTL_ETAPAS.map(function (et) {
      var q = 0, corpo = linhas.map(function (l) {
        var v = l.valores || {}, c = cols.filter(function (x) { return ctlEstado(x, v[x.k]) === et[0]; });
        q += c.length;
        return c.length ? '<h4 class="ctl-g">' + esc(l.empresa) + '</h4>' + c.map(function (x) {
          return '<article class="kcard ctl-k" tabindex="0" data-id="' + l.id + '|' + esc(x.k) + '"><span class="t">' + esc(x.t) + '</span>' + (et[0] === 'fazer' && atraso ? chip('Atrasada', 'red', true) : v[x.k] ? chip(v[x.k], CTL_COR[v[x.k]] || 'gray', true) : '') + '</article>';
        }).join('') : '';
      }).join('');
      return '<section class="col" data-etapa="' + et[0] + '" aria-label="' + et[1] + '"><div class="col-head">' + chip(et[1], et[2], true) + '<span class="count">' + q + '</span></div><div class="col-body">' + (corpo || '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>') + '</div></section>';
    }).join('') + '</div>';
  }
  function ctlCarta(id) {
    var p = String(id).split('|'), l = byId(S.controles, p[0]), c = l && ctlCols(l.setor).filter(function (x) { return x.k === p.slice(1).join('|'); })[0];
    return c ? { l: l, c: c } : null;
  }
  function ctlMover(id, et) {
    var x = ctlCarta(id); if (!x || ctlEstado(x.c, (x.l.valores || {})[x.c.k]) === et) return;
    var ops = x.c.o.filter(function (o) { return ctlEstado(x.c, o) === et; }), v = et === 'fazer' ? '' : ops.filter(function (o) { return /^(ENVIAD|RECEBID|FEIT|EMITID|SIM|CONCLU)/i.test(o); })[0] || ops[0];
    if (v == null) { toast('"' + x.c.t + '" não tem essa etapa.', true); return; }
    ctlSalvar(x.l, x.c.k, v); renderView();
  }
  ACT['ctl-carta'] = function (el) {
    var id = el.getAttribute('data-id'), x = ctlCarta(id); if (!x) return;
    var v = (x.l.valores || {})[x.c.k] || '';
    openSheet(x.c.t, '<p class="muted" style="margin:0 0 12px">' + esc(x.l.empresa) + '</p><div class="ctl-ops">' + [''].concat(x.c.o).map(function (o) {
      return '<button class="ctl-op" data-act="ctl-op" data-id="' + esc(id) + '" data-v="' + esc(o) + '" aria-pressed="' + (o === v) + '">' + chip(/^_+$/.test(o) ? 'Não se aplica' : o || 'A fazer', o ? CTL_COR[o] || 'gray' : 'gray', true) + (o === v ? icon('check') : '') + '</button>';
    }).join('') + '</div>');
  };
  ACT['ctl-op'] = function (el) { var x = ctlCarta(el.getAttribute('data-id')); if (x) ctlSalvar(x.l, x.c.k, el.getAttribute('data-v')); closeSheet(); renderView(); };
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
    var id = el.getAttribute('data-ctl');
    if (!id) return;
    var l = byId(S.controles, id);
    if (!l) return;
    if (el.tagName === 'SELECT') el.className = 'ctl-sel c-' + (CTL_COR[el.value] || 'none');
    ctlSalvar(l, el.getAttribute('data-k'), el.value.trim()).then(function () { if (el.tagName === 'SELECT') renderView(); });
  });
  ACT['ctl-copiar'] = function (el) {
    var setor = el.getAttribute('data-setor'), ano = +el.getAttribute('data-a'), mes = +el.getAttribute('data-m');
    var de = el.getAttribute('data-de'); // setor que está começando: aproveita os nomes das empresas de outro
    var ant = de ? ctlUltimas(de) : mes === 1 ? ctlLinhas(setor, ano - 1, 12) : ctlLinhas(setor, ano, mes - 1);
    var cols = ctlCols(setor);
    el.disabled = true;
    // Um por vez, na ordem: a tabela fica igual à do mês anterior.
    ant.reduce(function (p, l) {
      return p.then(function () {
        var v = {};
        if (!de) cols.forEach(function (c) { var x = (l.valores || {})[c.k]; if (x && (!c.o || c.fixo || CTL_COPIA.indexOf(x) >= 0)) v[c.k] = x; });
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
