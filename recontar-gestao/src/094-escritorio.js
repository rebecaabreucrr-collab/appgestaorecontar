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
  UI.ctlF = { ano: '', mes: '', busca: '' };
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
            '<div class="m">' + (cpSetores(c) || setorChip('escritorio')) + '</div>' +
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
  var PG_FIXAS = { biblioteca: ['marketing', 'Biblioteca'], escritorio: ['escritorio', 'Escritório'], script: ['crm', 'Script'], 'script-ativa': ['crm', 'Prospecção ativa', 'script'] }; // raízes que não precisam de página gravada
  // "sobre-fiscal": aba Sobre o setor (o texto fica na própria página do setor). "biblioteca": raiz das abas criadas na Biblioteca.
  function pgByChave(k) {
    var p = S.paginas.filter(function (x) { return x.chave === k; })[0] || null, m = !p && /^sobre-(.+)$/.exec(k || '');
    if (m) { var rz = pgByChave(m[1]); return rz ? { chave: k, pai: m[1], setor: rz.setor, titulo: 'Sobre o setor', tipo: 'pasta', _de: rz } : null; }
    return p || (PG_FIXAS[k] ? { chave: k, pai: PG_FIXAS[k][2] || '', setor: PG_FIXAS[k][0], titulo: PG_FIXAS[k][1], tipo: 'pasta' } : null);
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
  /* Controle de atividades de cada setor                                 */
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
  /* Obrigação: nome, vencimento e as situações em etiquetas (× tira, bolinha muda a cor, arrastar muda a ordem, escrever cria). */
  ACT['ctl-col'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), c = i >= 0 ? ctlCols(setor)[i] : { t: '', o: ['ENVIADO', 'FALTA ENVIAR', 'NÃO FEITO', '________'] };
    if (!c) return;
    UI.cc = { cor: -1, o: arr(c.o).map(function (t) { return { t: t, c: (c.cor && c.cor[t]) || CTL_COR[t] || 'gray' }; }) };
    openSheet(i >= 0 ? 'Obrigação' : 'Nova obrigação', '<div class="form-grid">' +
      '<label class="field full"><span class="field-label">Nome</span><input id="cc-t" type="text" value="' + esc(c.t) + '"></label>' +
      '<label class="field"><span class="field-label">Vence no dia</span><input id="cc-dia" type="number" inputmode="numeric" min="1" max="31" value="' + (c.dia || '') + '"></label>' +
      '<label class="field"><span class="field-label">De que mês</span><select id="cc-prox"><option value="">Do próprio mês</option><option value="1"' + (c.prox ? ' selected' : '') + '>Do mês seguinte</option></select></label>' +
      '<label class="field full"><span class="field-label">Tipo</span><select id="cc-tipo"><option value="op">Marcar</option><option value="tx"' + (c.o ? '' : ' selected') + '>Escrever</option></select></label>' +
      '<div class="field full" id="cc-sit"' + (c.o ? '' : ' hidden') + '><span class="field-label">Situações</span><div id="cc-o">' + ccDentro() + '</div></div></div>',
      (i >= 0 ? '<button class="btn btn-danger" data-act="ctl-col-del" data-setor="' + setor + '" data-i="' + i + '" style="margin-right:auto">Excluir</button>' : '') +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ctl-col-save" data-setor="' + setor + '" data-i="' + i + '">Salvar</button>');
    $('#cc-tipo').addEventListener('change', function () { $('#cc-sit').hidden = this.value !== 'op'; });
  };
  function ccDentro() {
    var C = UI.cc;
    return '<div class="cc-l" data-sort="cc" data-sort-axis="grade">' + C.o.map(function (o, i) {
      return '<span class="cc-e" data-sort-item style="background:var(--c-' + (isHex(o.c) ? 'gray' : o.c) + '-bg);color:' + corVar(o.c) + '"><button type="button" class="cc-b" data-act="cc-cor" data-i="' + i + '" aria-label="Cor de ' + esc(ctlNome(o.t)) + '"><i></i></button>' + esc(ctlNome(o.t)) + '<button type="button" class="cc-x" data-act="cc-tira" data-i="' + i + '" aria-label="Tirar ' + esc(ctlNome(o.t)) + '">×</button></span>';
    }).join('') + '<input id="cc-n" type="text" maxlength="60" placeholder="Nova situação" aria-label="Nova situação" enterkeyhint="done"></div>' +
      (C.o[C.cor] ? '<div class="nb-cores">' + CORES.map(function (c) { return '<button type="button" data-act="cc-pinta" data-c="' + c + '" style="background:var(--c-' + c + '-fg)" aria-label="' + COR_NOME[c] + '" title="' + COR_NOME[c] + '" aria-pressed="' + (c === C.o[C.cor].c) + '"></button>'; }).join('') + '</div>' : '');
  }
  function ccPoe() { var b = $('#cc-o'); if (b) b.innerHTML = ccDentro(); }
  /** Junta a situação que está sendo escrita. Devolve falso se não havia nada. */
  function ccNova() {
    var n = $('#cc-n'), t = n ? n.value.replace(/\s+/g, ' ').trim() : ''; if (!t) return false;
    if (/^n[ãa]o se aplica$/i.test(t)) t = '________';
    n.value = '';
    if (UI.cc.o.some(function (o) { return ctlNome(o.t).toLowerCase() === ctlNome(t).toLowerCase(); })) return true;
    var usadas = UI.cc.o.map(function (o) { return o.c; });
    UI.cc.o.push({ t: t, c: CTL_COR[t.toUpperCase()] || CORES.filter(function (c) { return usadas.indexOf(c) < 0; })[0] || 'gray' });
    return true;
  }
  ACT['cc-cor'] = function (el) { var i = +el.getAttribute('data-i'); UI.cc.cor = UI.cc.cor === i ? -1 : i; ccPoe(); };
  ACT['cc-pinta'] = function (el) { UI.cc.o[UI.cc.cor].c = el.getAttribute('data-c'); UI.cc.cor = -1; ccPoe(); };
  ACT['cc-tira'] = function (el) { UI.cc.o.splice(+el.getAttribute('data-i'), 1); UI.cc.cor = -1; ccPoe(); };
  SORT.cc = function (de, para) { moverPara(UI.cc.o, de, para); UI.cc.cor = -1; ccPoe(); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'cc-n') { e.preventDefault(); if (ccNova()) { ccPoe(); $('#cc-n').focus(); } } });
  function ctlColsSalvar(setor, cols, msg) {
    return salvarCustom('ctl_cols', setor, cols, ctlCols(setor)).then(function () { closeSheet(); toast(msg); renderView(); }, fail);
  }
  ACT['ctl-col-save'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), cols = clone(ctlCols(setor));
    var t = $('#cc-t').value.trim(), op = $('#cc-tipo').value === 'op';
    if (op) ccNova();
    var o = UI.cc.o.map(function (x) { return x.t; });
    if (!t) { toast('Dê um nome à obrigação.', true); return; }
    if (op && !o.length) { toast('Coloque pelo menos uma situação.', true); return; }
    var c = i >= 0 ? cols[i] : { k: 'c' + Date.now().toString(36) };
    c.t = t; if (op) { c.o = o; c.cor = {}; UI.cc.o.forEach(function (x) { c.cor[x.t] = x.c; }); } else { delete c.o; delete c.cor; }
    var dia = Math.min(31, Math.floor(+$('#cc-dia').value || 0)); if (dia > 0) c.dia = dia; else delete c.dia; if (dia > 0 && $('#cc-prox').value) c.prox = 1; else delete c.prox;
    if (i < 0) cols.push(c);
    ctlColsSalvar(setor, cols, 'Obrigação salva.');
  };
  ACT['ctl-col-del'] = function (el) {
    var setor = el.getAttribute('data-setor'), i = +el.getAttribute('data-i'), cols = clone(ctlCols(setor));
    if (cols.length < 2) { toast('Precisa ficar pelo menos uma obrigação.', true); return; }
    if (!confirm('Excluir a obrigação "' + cols[i].t + '"? O que já foi marcado nela fica guardado, só não aparece.')) return;
    cols.splice(i, 1);
    ctlColsSalvar(setor, cols, 'Obrigação excluída.');
  };
  var CTL_COR = { 'ENVIADO': 'green', 'RECEBIDO': 'green', 'SIM': 'green', 'EMITIDO': 'blue', 'FEITO': 'blue', 'FALTA ENVIAR': 'orange', 'SEM MOVIMENTO': 'yellow', 'SÓ ANO QUE VEM': 'yellow', 'NÃO FEITO': 'red', 'NÃO RECEBI': 'red', 'NÃO ENVIO': 'red', 'AINDA NÃO FIZ': 'red', '________': 'purple', 'SUSPENSO': 'orange', 'SÓ DE NUTRIÇÃO': 'brown' };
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
  /** Quadro ou Lista: o app lembra o último usado. */
  function getVista(k) { try { return localStorage.getItem('rcg-vista-' + k) === 'lista' ? 'lista' : 'quadro'; } catch (e) { return 'quadro'; } }
  function vistaSeg(k) {
    var v = getVista(k);
    return '<div class="seg vista" role="tablist">' + [['quadro', 'Quadro', 'kanban'], ['lista', 'Lista', 'list']].map(function (o) {
      return '<button role="tab" aria-selected="' + (v === o[0]) + '" data-act="vista" data-g="' + k + '" data-v="' + o[0] + '">' + icon(o[2]) + o[1] + '</button>';
    }).join('') + '</div>';
  }
  ACT.vista = function (el) { try { localStorage.setItem('rcg-vista-' + el.getAttribute('data-g'), el.getAttribute('data-v')); } catch (e) { /* privado */ } renderView(); };
  FILTRO_MUDOU.ctlF = function (k) { if (k === 'busca') return; go('#/processos/ctl-' + UI.route.id.slice(4) + '?a=' + UI.ctlF.ano + '&m=' + (+UI.ctlF.mes)); };

  function ctlView(r, setor) {
    var cols = ctlCols(setor);
    if (!cols) return { title: 'Controle de atividades', back: '#/processos', body: '<div class="empty card">Setor sem controle de atividades.</div>' };
    var hoje = new Date(), ano = +r.q.a || hoje.getFullYear(), mes = +r.q.m || hoje.getMonth() + 1;
    UI.ctlF.ano = String(ano); UI.ctlF.mes = pad(mes);
    var linhas = ctlLinhas(setor, ano, mes), da = ' data-setor="' + setor + '" data-a="' + ano + '" data-m="' + mes + '"';
    var itens = tfItens(String(ano), pad(mes)).filter(function (i) { return i.tipo === 'ctl' && i.setores[0] === setor; }), n = tfConta(itens);
    var corpo;
    if (!linhas.length) {
      var ant = mes === 1 ? ctlLinhas(setor, ano - 1, 12) : ctlLinhas(setor, ano, mes - 1), nunca = !ctlEmpresas(setor).length;
      var de = nunca ? Object.keys(CTL_COLS).filter(function (k) { return k !== setor && podeVer('processos/' + k) && ctlUltimas(k).length; })[0] : '';
      corpo = '<div class="empty card ctl-vazio"><p style="margin:0 0 12px">Nenhuma empresa em ' + CP_MESES[mes - 1] + ' de ' + ano + '.</p>' +
        (ant.length ? '<button class="btn btn-primary" data-act="ctl-copiar"' + da + '>Copiar as ' + ant.length + ' empresas de ' + CP_MESES[(mes + 10) % 12] + '</button> ' :
          de ? '<button class="btn btn-primary" data-act="ctl-copiar" data-de="' + de + '"' + da + '>Usar as ' + ctlUltimas(de).length + ' empresas do ' + esc(pgByChave(de).titulo) + '</button> ' : '') +
        '<button class="btn" data-act="ctl-add"' + da + '>+ Empresa</button></div>';
    } else {
      var q = slugify(UI.ctlF.busca), vis = linhas.filter(function (l) { return !q || slugify(l.empresa).indexOf(q) >= 0; });
      corpo = ctlGrade(vis, cols, setor, da);
    }
    return {
      title: 'Controle de atividades', wide: true, back: '#/processos/' + setor,
      mount: linhas.length ? gdMount : null,
      body: '<div class="vista-bar"><div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'ctlF', 'ano') + ddFiltro('tf.mes', 'Período', 'ctlF', 'mes') + '</div>' +
        (linhas.length ? '<input class="search" type="search" placeholder="Buscar empresa…" data-filter="ctlF.busca" value="' + esc(UI.ctlF.busca) + '">' +
          '<div class="ctl-pct"><span class="small muted">' + n.feito + ' de ' + n.total + '</span>' + tfBarra(n) + '</div>' : '') + '</div>' + corpo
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
    var id = el.getAttribute('data-ctl');
    if (!id) return;
    var l = byId(S.controles, id);
    if (!l) return;
    ctlSalvar(l, el.getAttribute('data-k'), el.value.trim());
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
    openSheet('Empresa', '<div class="form-grid">' + inputField('Nome', 'empresa', 'text', { full: true }) + '</div><div class="gd-emp" data-id="' + l.id + '">' + gdEmpresa(l) + '</div>',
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
