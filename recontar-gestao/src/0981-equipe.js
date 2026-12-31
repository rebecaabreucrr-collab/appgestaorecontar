  /* ================================================================== */
  /* Equipe: responsáveis com login e senha. A gerente escolhe o que    */
  /* cada um pode ver.                                                   */
  /* ================================================================== */
  VIEWS.equipe = function () {
    if (!UI.equipe && !UI._eqLoad) {
      UI._eqLoad = true;
      api('GET', 'equipe').then(function (l) { UI.equipe = l; UI._eqLoad = false; if (UI.route.name === 'equipe') renderView(); }, function (e) { UI._eqLoad = false; fail(e); });
    }
    var linha = function (p, attr, chips, seta) {
      return '<div class="row"' + attr + '><span class="module-ico">' + icon('users') + '</span><div class="grow"><div class="title">' + esc(p.nome) + (p.gerente ? ' <span class="tiny muted">(você)</span>' : '') + '</div>' +
        '<div class="tiny muted">Login: <b>' + esc(p.usuario) + '</b>' + (p.email ? ' · ' + esc(p.email) : '') + '</div><div class="chips" style="margin-top:6px">' + chips + '</div></div>' + seta + '</div>';
    };
    var outros = (UI.equipe || []).filter(function (p) { return !p.gerente; });
    var lista = !UI.equipe ? '<p class="muted">Carregando…</p>' : '<div class="list card" style="padding:4px 12px">' + UI.equipe.map(function (p) {
      return p.gerente ? linha(p, ' style="cursor:default"', chip('Gerente, vê tudo', 'blue', true), '') : linha(p, ' data-act="eq-abrir" data-id="' + p.id + '"',
        p.acesso.length ? p.acesso.map(function (k) { return chip(opcNome('eq.acesso', k), opcCor('eq.acesso', k)); }).join('') : chip('Sem acesso a nada ainda', 'gray'), icon('next'));
    }).join('') + '</div>' + (outros.length ? '' : '<p class="small muted" style="margin-top:12px">Só você por enquanto. Toque em <b>Novo responsável</b> para dar acesso a alguém da equipe.</p>');
    return {
      title: 'Equipe',
      actions: '<button class="btn btn-primary" data-act="eq-abrir">' + icon('plus') + '<span class="hide-mobile">Novo responsável</span></button>',
      body: lista
    };
  };
  ACT['eq-abrir'] = function (el) {
    var id = +el.getAttribute('data-id'), p = id ? (UI.equipe || []).filter(function (x) { return x.id === id; })[0] : { nome: '', usuario: '', email: '', acesso: [], clientes: [] };
    if (!p) return;
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draftKey = '~eq';
    UI.draft = { acesso: arr(p.acesso).slice(), clientes: p.clientes === 'todos' ? ['todos'] : arr(p.clientes).map(String) };
    openSheet(id ? p.nome : 'Novo responsável', '<div class="form-grid">' +
      '<label class="field"><span class="field-label">Nome</span><input id="eq-nome" type="text" value="' + esc(p.nome) + '"></label>' +
      '<label class="field"><span class="field-label">E-mail</span><input id="eq-email" type="text" inputmode="email" autocomplete="off" value="' + esc(p.email) + '"></label>' +
      '<label class="field"><span class="field-label">Usuário (login)</span><input id="eq-usuario" type="text" autocomplete="off" value="' + esc(p.usuario) + '"' + (id ? ' disabled' : '') + '></label>' +
      '<label class="field"><span class="field-label">' + (id ? 'Nova senha (deixe em branco para manter)' : 'Senha') + '</span><input id="eq-senha" type="password" autocomplete="new-password" placeholder="Pelo menos 8 caracteres"></label>' +
      '<div class="field full"><span class="field-label">O que pode ver</span>' + ddBtn('eq.acesso', UI.draft.acesso, true, 'data-draft="acesso" id="eq-acesso" aria-haspopup="listbox"') + '<span class="tiny muted">Configurações, Equipe e o cadastro de clientes ficam só com você.</span></div>' +
      '<div class="field full" id="eq-clis"' + (eqUsaCli() ? '' : ' hidden') + '><span class="field-label">Quais clientes pode abrir</span>' + ddBtn('eq.clientes', UI.draft.clientes, true, 'data-draft="clientes" id="eq-clientes" aria-haspopup="listbox"') + '</div></div>',
      (id ? '<button class="btn btn-danger" data-act="eq-excluir" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="eq-salvar" data-id="' + (id || '') + '">Salvar</button>', function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  /* O que pode ver e quais clientes: menus suspensos de marcar, separados por grupo. */
  var EQ_GRUPOS = [['Geral', /^(?!crm|agendamentos|setor:|compromissos|cli:)/, 'blue'], ['Comercial', /^(crm|agendamentos)$/, 'purple'], ['Setores', /^(setor:|compromissos$)/, 'green'], ['Clientes', /^cli:/, 'pink']];
  OPC_ADAPT['eq.acesso'] = { fixa: true, tirar: true, get: function () {
    var M = CFG.modulosAcesso || {}, out = [];
    EQ_GRUPOS.forEach(function (g) { Object.keys(M).forEach(function (k) { if (g[1].test(k)) out.push({ t: k, c: g[2], g: g[0] }); }); });
    return out;
  }, set: function () { return Promise.resolve(); } };
  OPC_NOME['eq.acesso'] = function (k) { return ((CFG.modulosAcesso || {})[k] || k).replace(/ \(.*\)$/, ''); };
  OPC_ADAPT['eq.clientes'] = { fixa: true, tirar: true, get: function () { return [{ t: 'todos', c: 'blue' }].concat(S.clientes.map(function (c) { return { t: String(c.id), c: 'green' }; })); }, set: function () { return Promise.resolve(); } };
  OPC_NOME['eq.clientes'] = function (k) { var c = byId(S.clientes, k); return k === 'todos' ? 'Todos, inclusive os próximos' : c ? c.nome : 'Cliente ' + k; };
  function eqUsaCli() { return UI.draft.acesso.some(function (k) { return k.indexOf('cli:') === 0; }); }
  DD_RASCUNHO['~eq'] = function (k, v, antes) {
    if (k === 'acesso') { $('#eq-clis').hidden = !eqUsaCli(); return; }
    // "Todos" e a escolha um a um não ficam marcados juntos.
    if (v.indexOf('todos') >= 0 && v.length > 1) {
      UI.draft.clientes = arr(antes).indexOf('todos') >= 0 ? v.filter(function (x) { return x !== 'todos'; }) : ['todos'];
      $('#eq-clientes').innerHTML = ddDentro('eq.clientes', UI.draft.clientes, true);
    }
  };
  ACT['eq-salvar'] = function (el) {
    var id = el.getAttribute('data-id');
    var d = { nome: $('#eq-nome').value.trim(), email: $('#eq-email').value.trim(), senha: $('#eq-senha').value, acesso: UI.draft.acesso, clientes: UI.draft.clientes.indexOf('todos') >= 0 ? 'todos' : UI.draft.clientes.map(Number) };
    if (eqUsaCli() && d.clientes !== 'todos' && !d.clientes.length) { toast('Escolha quais clientes esta pessoa pode abrir.', true); return; }
    if (!id) d.usuario = $('#eq-usuario').value.trim();
    if (!d.nome) { toast('Escreva o nome.', true); return; }
    el.disabled = true;
    api('POST', id ? 'equipe/' + id : 'equipe', d).then(function (l) {
      UI.equipe = l; if (d.nome && arr(CFG.equipe).indexOf(d.nome) < 0) CFG.equipe = arr(CFG.equipe).concat([d.nome]);
      closeSheet(); toast(id ? 'Responsável atualizado.' : 'Responsável cadastrado. Já pode entrar com o usuário e a senha.'); renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['eq-excluir'] = function (el) {
    if (!confirm('Excluir este responsável? Ele perde o acesso ao app. O que ele criou fica com você.')) return;
    api('DELETE', 'equipe/' + el.getAttribute('data-id')).then(function (l) { UI.equipe = l; closeSheet(); toast('Responsável excluído.'); renderView(); }, fail);
  };
