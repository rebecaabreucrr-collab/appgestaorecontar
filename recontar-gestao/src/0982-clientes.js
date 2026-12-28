  /* ================================================================== */
  /* Área dos clientes                                                    */
  /* CLI: o app aberto para um cliente (por ele mesmo ou em visualização). */
  /* LEITURA: a contabilidade olhando. O servidor também recusa gravar.    */
  /* ================================================================== */
  OPC_PADRAO['doc.categoria'] = [{ t: 'Guias e impostos', c: 'orange' }, { t: 'Notas fiscais', c: 'green' }, { t: 'Extratos', c: 'blue' }, { t: 'Folha de pagamento', c: 'pink' }, { t: 'Contratos e certidões', c: 'purple' }, { t: 'Declarações', c: 'yellow' }, { t: 'Outros', c: 'gray' }];
  UI.docs = { busca: '', ano: 'todos', cat: '', lado: '' };
  listaFixa('doc.ano', function () { var o = {}; arr(S.documentos).forEach(function (d) { o[docAno(d)] = 1; }); return [['todos', 'Todos']].concat(Object.keys(o).filter(Boolean).sort().reverse().map(function (y) { return [y, y]; })); });
  listaFixa('doc.catf', function () { var t = {}, out = []; opcoes('doc.categoria').map(function (o) { return o.t; }).concat(arr(S.documentos).map(function (d) { return d.categoria; })).forEach(function (x) { if (x && !t[x]) { t[x] = 1; out.push([x, x]); } }); return out; });
  listaFixa('doc.lado', function () { return [['cliente', CLI && !LEITURA ? 'Você' : 'Cliente'], ['recontar', 'Contabilidade']]; });
  listaFixa('doc.mes', function () { var k = ymAdd(ym(new Date()), 1), out = []; for (var i = 0; i < 36; i++) { out.push([k, ymLabel(k, true)]); k = ymAdd(k, -1); } return out; });
  listaFixa('cli.troca', function () { return CLI ? arr(CLI.todos).map(function (x) { return [x[0], x[1]]; }) : []; });
  if (CLI) UI.cli = { id: String(CLI.id) };
  FILTRO_MUDOU.cli = function (k, v) { var x = arr(CLI.todos).filter(function (c) { return c[0] === v; })[0]; if (x) location.href = x[2] + (location.hash || ''); };

  /** Faixa no alto de todas as telas quando a contabilidade está olhando. */
  function faixaCliente() {
    return !LEITURA ? '' : '<div class="cli-faixa"><div class="cli-quem">' + ddFiltro('cli.troca', 'Cliente', 'cli', 'id') + '<span class="tiny">Somente visualização: o financeiro só o cliente altera.</span></div><a class="btn btn-sm" href="' + esc(CLI.voltar) + '">' + icon('back') + 'Voltar ao Gestão</a></div>';
  }
  /** Tira da tela o que grava. Quem garante é o servidor; aqui é para não aparecer botão que não funciona. */
  function soLeitura(raiz) {
    if (!LEITURA || !raiz) return;
    $all('[data-act="fin-new"],[data-act="fin-import"],[data-act="fin-cfg"],[data-act="fin-save"],[data-act="fin-del"],[data-act="fin-dup"],[data-act="fin-anexo-del"],[data-act="pc-abrir"].btn,[data-act="pc-usar"],[data-act="pc-mais"],[data-act="pc-tira"],[data-act="pc-emais"],[data-act="pc-etira"],[data-act="pc-del"],[data-act="pc-salvar"],.ctl-col-add,label.btn > input[data-fin-file]', raiz).forEach(function (b) { (b.closest('label.btn') || b).remove(); });
    $all('[data-act="tc-col"]', raiz).forEach(function (b) { var s = document.createElement('span'); s.textContent = b.textContent; s.className = 'th-fixo'; b.replaceWith(s); });
    $all('[data-sort]', raiz).forEach(function (b) { b.removeAttribute('data-sort'); });
    $all('.dd[data-ent],.dd[data-draft]:not([data-livre])', raiz).forEach(function (b) { var s = document.createElement('span'); s.className = 'dd dd-travado'; s.innerHTML = b.innerHTML; b.replaceWith(s); }); // texto, para o toque abrir a linha
    $all('[data-pct]', raiz).forEach(function (i) { i.disabled = true; });
    if (UI.draftKey === '~lanc' || UI.draftKey === '~preco') $all('.sheet-body input,.sheet-body textarea', raiz).forEach(function (i) { i.disabled = true; });
  }

  /* ------------------------------------------------------------------ */
  /* Documentos: os dois lados colocam e baixam; cada um só altera o seu  */
  /* ------------------------------------------------------------------ */
  function docAno(d) { return (d.competencia || d.created_at || '').slice(0, 4); }
  function docMeu(d) { return d.origem === CLI.lado; }
  function docNovo(d) { return !d.visto && !docMeu(d); }
  function docUrl(d, baixar) { var u = CFG.api + 'documentos/' + d.id + '/arquivo'; return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_wpnonce=' + encodeURIComponent(CFG.nonce) + (baixar ? '&baixar=1' : ''); }
  function docTam(n) { n = num(n); return n >= 1048576 ? (n / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; }
  function docDe(d) { return chip(d.origem === 'recontar' ? 'Contabilidade' : LEITURA ? 'Cliente' : 'Você', d.origem === 'recontar' ? 'blue' : 'green'); }
  var DOC_TAB = [{ k: 'nome', t: 'Documento' }, { k: 'categoria', t: 'Categoria' }, { k: 'competencia', t: 'Mês de referência' }, { k: 'origem', t: 'Enviado por' }, { k: 'data', t: 'Enviado em' }, { k: 'baixar', t: 'Arquivo' }];
  var DOC_CEL = {
    nome: function (d) { return '<td class="lt-desc">' + esc(d.nome) + (docNovo(d) ? ' ' + chip('Novo', 'pink') : '') + '</td>'; },
    categoria: function (d) { return '<td>' + (docMeu(d) && !LEITURA ? ddBtn('doc.categoria', d.categoria, false, 'data-ent="documentos" data-id="' + d.id + '" data-k="categoria"') : d.categoria ? chip(d.categoria, opcCor('doc.categoria', d.categoria), true) : '—') + '</td>'; },
    competencia: function (d) { return '<td>' + (d.competencia ? esc(ymLabel(d.competencia)) : '—') + '</td>'; },
    origem: function (d) { return '<td>' + docDe(d) + '</td>'; },
    data: function (d) { return '<td>' + fmtDate((d.created_at || '').slice(0, 10)) + '</td>'; },
    baixar: function (d) { return '<td><button class="btn btn-sm" data-act="doc-baixar" data-id="' + d.id + '">' + icon('download') + 'Baixar</button></td>'; }
  };
  VIEWS.documentos = function () {
    var F = UI.docs, q = slugify(F.busca), todos = arr(S.documentos);
    var list = todos.filter(function (d) {
      return (F.ano === 'todos' || docAno(d) === F.ano) && (!F.cat || d.categoria === F.cat) && (!F.lado || d.origem === F.lado) && (!q || slugify([d.nome, d.categoria, d.observacoes, d.autor].join(' ')).indexOf(q) >= 0);
    });
    var cols = tabCols('documentos', DOC_TAB);
    var body = finFiltros('<input class="search" type="search" placeholder="Buscar documento…" data-filter="docs.busca" value="' + esc(F.busca) + '">', ddFiltro('doc.ano', 'Ano', 'docs', 'ano') + ddFiltro('doc.catf', 'Categoria', 'docs', 'cat', 'Todas') + ddFiltro('doc.lado', 'Enviado por', 'docs', 'lado', 'Todos')) +
      (list.length ? '<div class="table-wrap cp-table fin-table doc-table"><table><thead><tr data-sort="tab:documentos" data-sort-axis="x">' + tabHead('documentos', cols) + '</tr></thead><tbody>' + list.map(function (d) {
        return '<tr data-act="doc-abrir" data-id="' + d.id + '">' + cols.map(function (c) { return c.extra ? tabExtra('documentos', d, c) : DOC_CEL[c.k](d); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>' :
        '<div class="empty card"><p>' + (todos.length ? 'Nenhum documento com esses filtros.' : LEITURA ? 'Nenhum documento ainda. Coloque aqui guias, certidões e o que o cliente precisar baixar.' : 'Nenhum documento ainda. Envie notas, extratos e contratos; o que a contabilidade colocar também aparece aqui.') + '</p></div>');
    return { title: 'Documentos', body: body, wide: true, actions: '<button class="btn btn-primary" data-act="doc-novo">' + icon('upload') + '<span class="hide-mobile">Colocar documento</span></button>' };
  };
  function docCampos(d) {
    var dd = function (rot, lista, k) { return '<div class="field"><span class="field-label">' + rot + '</span>' + ddBtn(lista, d[k], false, 'data-draft="' + k + '" data-livre="1"') + '</div>'; };
    return dd('Categoria', 'doc.categoria', 'categoria') + dd('Mês de referência', 'doc.mes', 'competencia') +
      '<div class="field full"><label for="doc-obs">Observações</label><textarea id="doc-obs" rows="2" data-bind="observacoes">' + esc(d.observacoes || '') + '</textarea></div>';
  }
  function docSheet(titulo, d, html, foot) {
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = d; UI.draftKey = '~doc';
    openSheet(titulo, html, foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  }
  ACT['doc-novo'] = function () {
    var d = { categoria: '', competencia: ym(new Date()), observacoes: '', _files: [] };
    docSheet('Colocar documento', d, '<div class="form-grid"><div class="field full"><label class="drop"><input type="file" multiple data-doc-file hidden>' + icon('upload') + '<b id="doc-esc">Escolher arquivos</b><span class="tiny muted">PDF, foto, Excel, Word, XML, OFX ou ZIP, até 64 MB cada</span></label></div>' + docCampos(d) + '</div>',
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="doc-enviar">Enviar</button>');
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.hasAttribute || !el.hasAttribute('data-doc-file') || UI.draftKey !== '~doc') return;
    UI.draft._files = Array.prototype.slice.call(el.files || []);
    $('#doc-esc').textContent = UI.draft._files.length ? UI.draft._files.map(function (f) { return f.name; }).join(', ') : 'Escolher arquivos';
  });
  function docUpload(f, d, denovo) {
    var fd = new FormData(); fd.append('file', f, f.name);
    ['categoria', 'competencia', 'observacoes'].forEach(function (k) { fd.append(k, d[k] || ''); });
    return fetch(CFG.api + 'documentos', { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce } }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if ((r.status === 401 || r.status === 403) && !denovo) return refreshNonce().then(function () { return docUpload(f, d, true); });
        if (!r.ok) throw new Error(j.message || 'Não foi possível enviar ' + f.name + '. O arquivo pode ser grande demais para a hospedagem.');
        return j;
      });
    });
  }
  ACT['doc-enviar'] = function (el) {
    var d = UI.draft, fs = arr(d._files), n = 0;
    if (!fs.length) { toast('Escolha o arquivo.', true); return; }
    el.disabled = true; el.textContent = 'Enviando…';
    fs.reduce(function (p, f) { return p.then(function () { return docUpload(f, d).then(function (x) { n++; S.documentos.unshift(x); }); }); }, Promise.resolve()).then(function () {
      closeSheet(); toast(n > 1 ? n + ' documentos enviados.' : 'Documento enviado.'); renderView();
    }, function (e) { d._files = fs.slice(n); el.disabled = false; el.textContent = 'Enviar'; fail(e); });
  };
  ACT['doc-baixar'] = function (el) {
    var d = byId(S.documentos, el.getAttribute('data-id')); if (!d) return;
    var a = document.createElement('a'); a.href = docUrl(d, true); a.download = (d.arquivo || {}).nome || ''; document.body.appendChild(a); a.click(); a.remove();
    if (docNovo(d)) { d.visto = true; setTimeout(function () { if (!busy()) render(false); }, 300); }
  };
  ACT['doc-abrir'] = function (el) {
    var d = byId(S.documentos, el.getAttribute('data-id')); if (!d) return;
    var meu = docMeu(d), a = d.arquivo || {}, ver = /^image\/|pdf$/.test(a.tipo || '');
    var info = '<div class="chips" style="margin-bottom:14px">' + docDe(d) + (d.autor ? chip(d.autor, 'gray') : '') + chip(fmtDate((d.created_at || '').slice(0, 10)), 'gray') + chip(docTam(a.tam), 'gray') + '</div>' +
      '<div class="btn-row" style="margin-bottom:16px"><button class="btn btn-primary" data-act="doc-baixar" data-id="' + d.id + '">' + icon('download') + 'Baixar</button>' + (ver ? '<a class="btn" target="_blank" rel="noopener" href="' + esc(docUrl(d)) + '">Ver</a>' : '') + '</div>';
    if (!meu) {
      openSheet(d.nome, info + '<dl class="doc-info"><dt>Categoria</dt><dd>' + esc(d.categoria || '—') + '</dd><dt>Mês de referência</dt><dd>' + (d.competencia ? esc(ymLabel(d.competencia, true)) : '—') + '</dd><dt>Observações</dt><dd>' + esc(d.observacoes || '—') + '</dd></dl>');
      return;
    }
    docSheet('Documento', clone(d), info + '<div class="form-grid"><div class="field full"><label for="doc-nome">Nome</label><input id="doc-nome" type="text" data-bind="nome" value="' + esc(d.nome) + '"></div>' + docCampos(d) + '</div>',
      '<button class="btn btn-danger" data-act="doc-del" data-id="' + d.id + '" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="doc-salvar">Salvar</button>');
  };
  ACT['doc-salvar'] = function () {
    var d = UI.draft;
    api('PUT', 'documentos/' + d.id, { nome: d.nome, categoria: d.categoria, competencia: d.competencia, observacoes: d.observacoes }).then(function (s) { Object.assign(byId(S.documentos, d.id), s); closeSheet(); toast('Documento salvo.'); renderView(); }, fail);
  };
  ACT['doc-del'] = function (el) {
    if (!confirm('Excluir este documento? O arquivo é apagado para os dois lados.')) return;
    deleteItem('documentos', el.getAttribute('data-id')).then(function () { closeSheet(); toast('Documento excluído.'); renderView(); }, fail);
  };

  /* ------------------------------------------------------------------ */
  /* Gestão > Clientes: cadastro, convite e entrada para visualizar       */
  /* ------------------------------------------------------------------ */
  var CLI_TAB = [{ k: 'nome', t: 'Empresa' }, { k: 'pessoa', t: 'Responsável' }, { k: 'email', t: 'E-mail' }, { k: 'status', t: 'Acesso' }, { k: 'acesso', t: 'Último acesso' }, { k: 'novos', t: 'Documentos novos' }, { k: 'abrir', t: 'Área' }];
  var CLI_COR = { Ativo: 'green', Convidado: 'orange', Bloqueado: 'red' };
  UI.clis = { busca: '', status: '' };
  listaFixa('cli.status', [['Ativo', 'Ativo'], ['Convidado', 'Convidado'], ['Bloqueado', 'Bloqueado']]);
  var CLI_CEL = {
    nome: function (c) { return '<td class="lt-desc">' + esc(c.nome) + '</td>'; },
    pessoa: function (c) { return '<td>' + esc(c.pessoa || '—') + '</td>'; },
    email: function (c) { return '<td>' + esc(c.email || '—') + '</td>'; },
    status: function (c) { return '<td>' + chip(c.status, CLI_COR[c.status], true) + '</td>'; },
    acesso: function (c) { return '<td>' + (c.acesso ? fmtDate(c.acesso.slice(0, 10)) + ' ' + esc(c.acesso.slice(11, 16)) : '—') + '</td>'; },
    novos: function (c) { return '<td>' + (c.novos ? chip(String(c.novos), 'pink') : '—') + '</td>'; },
    abrir: function (c) { return '<td><a class="btn btn-sm" href="' + esc(c.url) + '" data-act="cli-ver">Ver área</a></td>'; }
  };
  VIEWS.clientes = function () {
    var g = CFG.gerente, F = UI.clis, q = slugify(F.busca), todos = arr(S.clientes);
    var list = todos.filter(function (c) { return (!F.status || c.status === F.status) && (!q || slugify([c.nome, c.pessoa, c.email].join(' ')).indexOf(q) >= 0); });
    var def = CLI_TAB.filter(function (c) { return g || c.k !== 'email'; }), cols = g ? tabCols('clientes', def) : def;
    var body = (todos.length ? finFiltros('<input class="search" type="search" placeholder="Buscar cliente…" data-filter="clis.busca" value="' + esc(F.busca) + '">', ddFiltro('cli.status', 'Acesso', 'clis', 'status', 'Todos')) : '') +
      (list.length ? '<div class="table-wrap cp-table fin-table"><table><thead><tr' + (g ? ' data-sort="tab:clientes" data-sort-axis="x">' + tabHead('clientes', cols) : '>' + cols.map(function (c) { return '<th>' + esc(c.t) + '</th>'; }).join('')) + '</tr></thead><tbody>' + list.map(function (c) {
        return '<tr' + (g ? ' data-act="cli-abrir" data-id="' + c.id + '"' : '') + '>' + cols.map(function (k) { return k.extra ? tabExtra('clientes', c, k) : CLI_CEL[k.k](c); }).join('') + (g ? '<td></td>' : '') + '</tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty card"><p>' + (todos.length ? 'Nenhum cliente com esses filtros.' : g ? 'Nenhum cliente ainda. Toque em <b>Novo cliente</b>, informe o e-mail dele e envie o link de acesso.' : 'Nenhum cliente foi liberado para você. Fale com a gerente.') + '</p></div>');
    return { title: 'Clientes', body: body, wide: true, actions: g ? '<button class="btn" data-act="cli-config" aria-label="Configurar">' + icon('gear') + '<span class="hide-mobile">Configurar</span></button><button class="btn btn-primary" data-act="cli-abrir">' + icon('plus') + '<span class="hide-mobile">Novo cliente</span></button>' : '' };
  };
  ACT['cli-ver'] = function (el) { location.href = el.getAttribute('href'); };
  ACT['cli-abrir'] = function (el) {
    var id = +el.getAttribute('data-id'), c = id ? byId(S.clientes, id) : { nome: '', pessoa: '', email: '' }; if (!c) return;
    var blo = c.status === 'Bloqueado';
    openSheet(id ? c.nome : 'Novo cliente', (id ? '<div class="btn-row" style="margin-bottom:16px"><a class="btn btn-primary" href="' + esc(c.url) + '" data-act="cli-ver">Ver área</a>' + (blo ? '' : '<button class="btn" data-act="cli-convite" data-id="' + id + '">' + icon('share') + 'Gerar link de acesso</button>') +
      '<button class="btn' + (blo ? '' : ' btn-danger') + '" data-act="cli-bloquear" data-id="' + id + '" data-v="' + (blo ? 1 : 0) + '">' + (blo ? 'Desbloquear' : 'Bloquear acesso') + '</button></div>' : '') +
      '<div class="form-grid"><div class="field full"><label for="cli-nome">Nome da empresa</label><input id="cli-nome" type="text" value="' + esc(c.nome) + '"></div>' +
      '<div class="field"><label for="cli-pessoa">Responsável</label><input id="cli-pessoa" type="text" value="' + esc(c.pessoa) + '"></div>' +
      '<div class="field"><label for="cli-email">E-mail para entrar</label><input id="cli-email" type="text" inputmode="email" autocomplete="off" value="' + esc(c.email || '') + '"><div class="help">Se ele for entrar com o Google, coloque o Gmail dele.</div></div></div>' +
      (id ? '' : '<p class="tiny muted" style="margin-top:12px">Ao salvar aparece um link. O cliente abre e cria a própria senha; você não fica sabendo qual é.</p>'),
      (id ? '<button class="btn btn-ghost" data-act="cli-excluir" data-id="' + id + '" style="margin-right:auto">Excluir cadastro</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="cli-salvar" data-id="' + (id || '') + '">Salvar</button>');
  };
  function cliGuardar(c) { var i = arr(S.clientes).map(function (x) { return x.id; }).indexOf(c.id); if (i >= 0) S.clientes[i] = c; else S.clientes.push(c); }
  function cliLink(c, link) {
    var txt = 'Olá' + (c.pessoa ? ', ' + c.pessoa : '') + '! Este é o seu acesso à área do cliente da ' + (CFG.marca || 'contabilidade') + '. Abra o link e crie a sua senha (vale 7 dias): ' + link;
    openSheet('Link de acesso', '<p>Envie este link para <b>' + esc(c.pessoa || c.nome) + '</b>. Ele vale 7 dias e serve uma vez.</p><div class="kbd cli-link">' + esc(link) + '</div>' +
      '<div class="btn-row" style="margin-top:14px"><button class="btn btn-primary" data-act="copy" data-text="' + esc(link) + '">' + icon('copy') + 'Copiar link</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(txt) + '">Enviar pelo WhatsApp</a></div>' +
      '<p class="tiny muted" style="margin-top:14px">Quem tiver o link consegue criar a senha: envie só para o cliente. Se ele esquecer a senha, gere outro link.</p>');
  }
  ACT['cli-salvar'] = function (el) {
    var id = el.getAttribute('data-id'), d = { nome: $('#cli-nome').value.trim(), pessoa: $('#cli-pessoa').value.trim(), email: $('#cli-email').value.trim() };
    if (!d.nome) { toast('Escreva o nome da empresa.', true); return; }
    el.disabled = true;
    api('POST', id ? 'clientes/' + id : 'clientes', d).then(function (r) {
      var c = id ? r : r.cliente; cliGuardar(c); closeSheet(); renderView();
      if (id) toast('Cliente salvo.'); else cliLink(c, r.convite);
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['cli-convite'] = function (el) {
    var c = byId(S.clientes, el.getAttribute('data-id'));
    api('POST', 'clientes/' + c.id + '/convite').then(function (r) { cliLink(c, r.convite); }, fail);
  };
  ACT['cli-bloquear'] = function (el) {
    var on = el.getAttribute('data-v') === '1';
    if (!on && !confirm('Bloquear o acesso deste cliente? Ele sai na hora de todos os aparelhos. Os dados continuam guardados.')) return;
    api('POST', 'clientes/' + el.getAttribute('data-id'), { ativo: on }).then(function (c) { cliGuardar(c); closeSheet(); toast(on ? 'Acesso liberado.' : 'Acesso bloqueado.'); renderView(); }, fail);
  };
  ACT['cli-excluir'] = function (el) {
    if (!confirm('Excluir este cadastro? Só funciona se o cliente ainda não tiver lançamentos nem documentos.')) return;
    deleteItem('clientes', el.getAttribute('data-id')).then(function () { closeSheet(); toast('Cadastro excluído.'); renderView(); }, fail);
  };
  ACT['cli-config'] = function () {
    api('GET', 'clientes-config').then(function (k) {
      openSheet('Configurar área dos clientes', '<h3 style="margin:0 0 6px">Endereço para os clientes</h3><div class="btn-row"><span class="kbd cli-link">' + esc(k.endereco) + '</span><button class="btn btn-sm" data-act="copy" data-text="' + esc(k.endereco) + '">' + icon('copy') + 'Copiar</button></div>' +
        '<h3 style="margin:22px 0 6px">Entrar com o Google</h3><label class="order-on"><input type="checkbox" id="cc-google"' + (k.google ? ' checked' : '') + '><span>Mostrar o botão “Entrar com o Google” para clientes e equipe</span></label>' +
        '<details class="alt-method" style="margin-top:8px"' + (k.google ? '' : ' open') + '><summary>Como preparar (uma vez, grátis)</summary><ol class="small" style="padding-left:18px"><li>Abra <b>console.cloud.google.com</b>, no mesmo projeto do Google Agenda se você já criou um.</li><li>Em <b>APIs e serviços &gt; Credenciais</b>, abra o ID do cliente OAuth do tipo Aplicativo da Web (ou crie um).</li><li>Em <b>URIs de redirecionamento autorizados</b>, acrescente este endereço, sem tirar o que já estiver lá:<br><span class="kbd cli-link">' + esc(k.google_uri) + '</span> <button class="btn btn-sm" data-act="copy" data-text="' + esc(k.google_uri) + '">Copiar</button></li><li>Em <b>Público-alvo</b>, escolha Externo e toque em <b>Publicar aplicativo</b>. Sem isso, só entram os e-mails de teste.</li><li>' + (k.tem_chave ? 'O ID e a chave já estão salvos aqui. Só preencha abaixo se tiver criado outros.' : 'Copie o ID do cliente e a chave secreta para os campos abaixo.') + '</li></ol>' +
        '<div class="form-grid"><div class="field"><label for="cc-id">ID do cliente</label><input id="cc-id" type="text" autocomplete="off" value="' + esc(k.google_id) + '"></div><div class="field"><label for="cc-ch">Chave secreta</label><input id="cc-ch" type="password" autocomplete="new-password" placeholder="' + (k.tem_chave ? 'Já salva' : '') + '"></div></div></details>' +
        '<h3 style="margin:22px 0 6px">Termo de uso e privacidade</h3><p class="tiny muted" style="margin:0 0 8px">O cliente aceita no primeiro acesso. Leia e ajuste ao seu contrato; se você mudar o texto, todos aceitam de novo.</p><textarea id="cc-termo" rows="10">' + esc(k.termo) + '</textarea>',
        '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="cli-config-salvar">Salvar</button>');
    }, fail);
  };
  ACT['cli-config-salvar'] = function () {
    api('POST', 'clientes-config', { termo: $('#cc-termo').value, google_id: $('#cc-id').value.trim(), google_chave: $('#cc-ch').value.trim(), google: $('#cc-google').checked }).then(function () { closeSheet(); toast('Configuração salva.'); }, fail);
  };
