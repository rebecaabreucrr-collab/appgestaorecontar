  /* ================================================================== */
  /* Equipe: responsáveis com login e senha. A gerente escolhe o que    */
  /* cada um pode ver.                                                   */
  /* ================================================================== */
  VIEWS.equipe = function () {
    if (!UI.equipe && !UI._eqLoad) {
      UI._eqLoad = true;
      api('GET', 'equipe').then(function (l) { UI.equipe = l; UI._eqLoad = false; if (UI.route.name === 'equipe') renderView(); }, function (e) { UI._eqLoad = false; fail(e); });
    }
    var M = CFG.modulosAcesso || {};
    var lista = !UI.equipe ? '<p class="muted">Carregando…</p>' : !UI.equipe.length ? '<div class="empty card"><p>Ninguém cadastrado ainda. Toque em <b>Novo responsável</b>.</p></div>' :
      '<div class="list card" style="padding:4px 12px">' + UI.equipe.map(function (p) {
        return '<div class="row" data-act="eq-abrir" data-id="' + p.id + '"><span class="module-ico">' + icon('users') + '</span><div class="grow"><div class="title">' + esc(p.nome) + '</div>' +
          '<div class="tiny muted">Usuário: ' + esc(p.usuario) + (p.email ? ' · ' + esc(p.email) : '') + '</div><div class="chips" style="margin-top:6px">' +
          (p.acesso.length ? p.acesso.map(function (k) { return chip(M[k] || k, 'blue'); }).join('') : chip('Sem acesso a nada ainda', 'gray')) + '</div></div>' + icon('next') + '</div>';
      }).join('') + '</div>';
    return {
      title: 'Equipe',
      actions: '<button class="btn btn-primary" data-act="eq-abrir">' + icon('plus') + '<span class="hide-mobile">Novo responsável</span></button>',
      body: '<p class="small muted">Cada responsável entra no app com o próprio usuário e senha e só vê o que você liberar. Você, como gerente, vê tudo. Os nomes aparecem em <b>Responsável</b> nos compromissos.</p>' + lista
    };
  };
  ACT['eq-abrir'] = function (el) {
    var id = +el.getAttribute('data-id'), p = id ? (UI.equipe || []).filter(function (x) { return x.id === id; })[0] : { nome: '', usuario: '', email: '', acesso: [], clientes: [] };
    if (!p) return;
    var todos = p.clientes === 'todos', usaCli = p.acesso.some(function (k) { return k.indexOf('cli:') === 0; });
    var M = CFG.modulosAcesso || {};
    openSheet(id ? p.nome : 'Novo responsável', '<div class="form-grid">' +
      '<label class="field"><span class="field-label">Nome</span><input id="eq-nome" type="text" value="' + esc(p.nome) + '"></label>' +
      '<label class="field"><span class="field-label">E-mail</span><input id="eq-email" type="text" inputmode="email" autocomplete="off" value="' + esc(p.email) + '"></label>' +
      '<label class="field"><span class="field-label">Usuário (login)</span><input id="eq-usuario" type="text" autocomplete="off" value="' + esc(p.usuario) + '"' + (id ? ' disabled' : '') + '></label>' +
      '<label class="field"><span class="field-label">' + (id ? 'Nova senha (deixe em branco para manter)' : 'Senha') + '</span><input id="eq-senha" type="password" autocomplete="new-password" placeholder="Pelo menos 8 caracteres"></label>' +
      '<div class="field full"><span class="field-label">O que pode ver</span><div class="eq-acesso">' + Object.keys(M).map(function (k) {
        return '<label class="order-on"><input type="checkbox" data-eq-acesso value="' + esc(k) + '"' + (p.acesso.indexOf(k) >= 0 ? ' checked' : '') + '><span>' + esc(M[k]) + '</span></label>';
      }).join('') + '</div><span class="tiny muted">Configurações, Equipe e o cadastro de clientes ficam só com você.</span></div>' +
      '<div class="field full" id="eq-clis"' + (usaCli ? '' : ' hidden') + '><span class="field-label">Quais clientes pode abrir</span><div class="eq-acesso"><label class="order-on"><input type="checkbox" id="eq-todos"' + (todos ? ' checked' : '') + '><span>Todos, inclusive os próximos</span></label>' + S.clientes.map(function (c) {
        return '<label class="order-on eq-um"' + (todos ? ' hidden' : '') + '><input type="checkbox" data-eq-cli value="' + c.id + '"' + (!todos && arr(p.clientes).indexOf(c.id) >= 0 ? ' checked' : '') + '><span>' + esc(c.nome) + '</span></label>';
      }).join('') + '</div></div></div>',
      (id ? '<button class="btn btn-danger" data-act="eq-excluir" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="eq-salvar" data-id="' + (id || '') + '">Salvar</button>');
  };
  document.addEventListener('change', function (e) {
    if (!e.target.matches || !e.target.matches('[data-eq-acesso],#eq-todos')) return;
    $('#eq-clis').hidden = !$all('[data-eq-acesso]:checked').some(function (c) { return c.value.indexOf('cli:') === 0; });
    $all('.eq-um').forEach(function (l) { l.hidden = $('#eq-todos').checked; });
  });
  ACT['eq-salvar'] = function (el) {
    var id = el.getAttribute('data-id');
    var d = { nome: $('#eq-nome').value.trim(), email: $('#eq-email').value.trim(), senha: $('#eq-senha').value, acesso: $all('[data-eq-acesso]:checked').map(function (c) { return c.value; }), clientes: $('#eq-todos').checked ? 'todos' : $all('[data-eq-cli]:checked').map(function (c) { return +c.value; }) };
    if (d.acesso.some(function (k) { return k.indexOf('cli:') === 0; }) && d.clientes !== 'todos' && !d.clientes.length) { toast('Escolha quais clientes esta pessoa pode abrir.', true); return; }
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
