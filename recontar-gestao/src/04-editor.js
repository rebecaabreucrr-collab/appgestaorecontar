
  /* ================================================================== */
  /* Editor de conteúdo                                                  */
  /* ================================================================== */
  VIEWS.conteudo = function (r) {
    var key = 'c:' + r.id + ':' + JSON.stringify(r.q);
    if (UI.draftKey !== key) {
      UI.draftKey = key;
      UI.dirty = false;
      if (r.id === 'novo') {
        UI.draft = newConteudo({
          etapa: ETAPAS.indexOf(r.q.etapa) >= 0 ? r.q.etapa : 'Ideia',
          data_planejada: r.q.data || '',
          titulo: r.q.titulo || ''
        });
        if (r.q.roteiro === '1') UI.draft.etapa = 'Roteiro';
        if (r.q.gancho) {
          var g = byId(S.ganchos, r.q.gancho);
          if (g) { UI.draft.gancho = g.texto; UI.draft._ganchoId = g.id; UI.draft.etapa = 'Roteiro'; }
        }
        if (r.q.ref) {
          var ref = byId(S.referencias, r.q.ref);
          if (ref) {
            UI.draft.titulo = trunc(linesOf(ref.ideia_adaptada)[0] || ref.titulo, 200);
            UI.draft.referencia_url = ref.link;
            UI.draft.gancho = '';
            UI.draft.observacoes = 'Baseado na referência “' + ref.titulo + '” (' + ref.criador + ').\nEstrutura: ' + ref.estrutura + '\nPor que funcionou: ' + ref.por_que;
            if (FORMATOS.indexOf(ref.formato) >= 0) UI.draft.formatos = [ref.formato];
            UI.draft._refId = ref.id;
            setTimeout(function () { if (UI.draft && !UI.draft.id) { UI.dirty = true; scheduleAutosave(); } }, 0); // já vira ideia no fluxo
          }
        }
        if (r.q.pauta) {
          var pa = byId(S.pautas, r.q.pauta);
          if (pa) {
            var lk = linesOf(pa.links).filter(function (l) { return /^https?:\/\//.test(l); });
            UI.draft.titulo = r.q.titulo || pa.titulo;
            UI.draft.observacoes = 'Do estudo: ' + pa.titulo + '\n\n' + (pa.notas || '') + (lk.length ? '\n\nFontes:\n' + lk.join('\n') : '');
            if (lk.length) UI.draft.referencia_url = lk[0];
            setTimeout(function () { if (UI.draft && !UI.draft.id) { UI.dirty = true; scheduleAutosave(); } }, 0); // já vira ideia no fluxo
          }
        }
      } else {
        var found = byId(S.conteudos, r.id);
        if (!found) {
          // Pode ter sido criado em outro aparelho e ainda não sincronizado: busca no servidor.
          UI.draftKey = null;
          if (UI._fetching !== r.id) {
            UI._fetching = r.id;
            api('GET', 'conteudos/' + r.id).then(function (c) {
              if (!byId(S.conteudos, c.id)) S.conteudos.unshift(c);
              UI._fetching = null;
              if (UI.route && UI.route.id === r.id) renderView();
            }, function () {
              UI._fetching = 'x' + r.id;
              if (UI.route && UI.route.id === r.id) renderView();
            });
          }
          if (UI._fetching === 'x' + r.id) return { title: 'Não encontrado', back: '#/conteudos', body: '<div class="empty"><div class="big"></div><p>Esse conteúdo não existe mais.</p><a class="btn" href="#/conteudos">Voltar</a></div>' };
          return { title: 'Carregando…', back: '#/conteudos', body: '<div class="empty"><p>Carregando…</p></div>' };
        }
        UI.draft = clone(found);
        var bk = readBackup(found.id);
        if (bk && draftDiffers(bk, found)) {
          UI.draft = Object.assign(clone(found), pickText(bk));
          UI.dirty = true;
          setTimeout(function () { toast('Recuperei o texto que ainda não tinha sido salvo.'); scheduleAutosave(); }, 50);
        }
      }
    }
    if (UI.stash && UI.stash.key === key) { UI.draft = UI.stash.draft; UI.dirty = true; UI.stash = null; }
    var d = UI.draft;
    var isNew = !d.id;
    var et = d.etapa || 'Ideia';
    var idx = ETAPAS.indexOf(et);
    if (UI.secKey !== key) {
      UI.secKey = key;
    }
    var temResult = et === 'Postado' || hasMetrics(d) || d.link_publicado;

    var nx = et === 'Roteiro' && ETAPAS[idx + 1] ? [ETAPAS[idx + 1], 'Ir para ' + etapaNome(ETAPAS[idx + 1])] : null;
    var top = '<div class="ed-top"><button class="btn btn-sm" data-act="back-flow">' + icon('back') + 'Voltar ao fluxo de produção</button>' +
      '<div class="ed-stage">' + etapaChip(et, true) + (idx > 0 ? '<button class="linkbtn" data-act="prev-etapa">voltar etapa</button>' : '') + '</div>' +
      (nx ? '<button class="btn btn-primary btn-sm ed-next" data-act="next-etapa">' + esc(nx[1]) + icon('next') + '</button>' : et === 'Postado' ? '<span class="tiny muted">' + esc(etapaNome('Postado')) + (d.postado_em ? ' em ' + fmtDate(d.postado_em) : '') + '</span>' : '') + '</div>';
    // Como um documento, um embaixo do outro, em qualquer etapa (antes: abas Planejamento / Roteiro / Resultados).
    var inner = '<section class="card" id="sec-plan"><h2 style="margin-bottom:12px">Planejamento</h2>' + editorPlan(d) + '</section>' +
      '<section class="card section" id="sec-roteiro"><h2 style="margin-bottom:4px">Roteiro</h2>' +
      (idx === 0 ? '<p class="tiny muted" style="margin:0 0 12px">Ao começar a escrever o gancho, o roteiro ou o CTA, o post vai sozinho para a etapa <b>' + esc(etapaNome('Roteiro')) + '</b> no fluxo de produção.</p>' : '<div style="height:8px"></div>') +
      editorRoteiro(d) + '</section>' +
      '<section class="card section" id="sec-legenda"><h2 style="margin-bottom:12px">Legenda e hashtags</h2>' + editorLegenda(d) + '</section>' +
      (temResult ? '<section class="card section" id="sec-result"><h2 style="margin-bottom:12px">Resultados</h2>' + resultReminder(d) + editorResult(d) + '</section>' : '');

    var body = '<div class="editor"><div>' + top +
      '<textarea class="title-input" rows="1" data-bind="titulo" placeholder="Título do conteúdo" aria-label="Título">' + esc(d.titulo) + '</textarea>' +
      inner +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : (isNew ? 'Novo conteúdo' : 'Salvo')) + '</span>' +
      '<button class="btn" data-act="back-flow">Fechar</button><button class="btn btn-primary" data-act="save-content">Salvar</button></div>' +
      '</div>' + editorAside(d, isNew) + '</div>';

    // Links antigos (?tab=roteiro, ?tab=result) levam direto à parte certa do documento.
    var ir = r.q.tab === 'result' ? 'sec-result' : (r.q.tab === 'roteiro' || r.q.tab === 'legenda' || r.q.sec === 'roteiro' || r.q.roteiro === '1') ? 'sec-' + (r.q.tab === 'legenda' ? 'legenda' : 'roteiro') : '';
    return { title: isNew ? 'Novo conteúdo' : 'Conteúdo', back: '#/conteudos?v=quadro', body: body,
      // Depois do desenho (o app volta a rolagem ao lugar antigo ao redesenhar), por isso o setTimeout.
      mount: function (root) {
        var alvo = ir && UI._edIr !== r.raw ? ir : (UI.scrollTo ? 'sec-' + UI.scrollTo : '');
        UI._edIr = r.raw; UI.scrollTo = null;
        var el = alvo && $('#' + alvo, root);
        if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 30);
      },
      actions: '<button class="btn" data-act="ed-mais" aria-label="Mais opções">' + icon('dots') + '<span class="hide-mobile">Opções</span></button>' };
  };

  /** Ideia: ao começar a escrever o roteiro, o post vai sozinho para a etapa Roteiro. */
  function ideiaParaRoteiro() {
    var d = UI.draft;
    if (!d || (d.etapa || 'Ideia') !== 'Ideia' || !(String(d.gancho || '').trim() || String(d.roteiro || '').trim() || String(d.cta || '').trim())) return false;
    d.etapa = 'Roteiro';
    var st = $('.ed-stage');
    if (st) st.innerHTML = etapaChip('Roteiro', true) + '<button class="linkbtn" data-act="prev-etapa">voltar etapa</button>';
    toast('Movido para ' + etapaNome('Roteiro') + ' no fluxo de produção ');
    scheduleAutosave();
    return true;
  }
  var ideiaTimer = null, ideiaPend = false;
  function flushIdeia() { if (ideiaPend) { ideiaPend = false; clearTimeout(ideiaTimer); ideiaParaRoteiro(); } }
  document.addEventListener('input', function (e) {
    var b = e.target && e.target.getAttribute && e.target.getAttribute('data-bind');
    if (!b || ['gancho', 'roteiro', 'cta'].indexOf(b) < 0 || !UI.draftKey || UI.draftKey.indexOf('c:') !== 0) return;
    clearTimeout(ideiaTimer);
    ideiaPend = true;
    ideiaTimer = setTimeout(function () { ideiaPend = false; ideiaParaRoteiro(); }, 600);
  });

  var NEXT = { 'Ideia': ['Roteiro', 'Criar roteiro'], 'Roteiro': ['Gravação', 'Ir para Gravação'], 'Gravação': ['Edição', 'Ir para Edição'], 'Edição': ['Pronto', 'Pronto para postar'], 'Pronto': ['Postado', 'Marcar como postado'] };
  function resultReminder(d) {
    if (hasMetrics(d)) return '';
    var base = d.postado_em || d.data_planejada;
    if (!base) return '';
    var when = addDays(parseISO(base), 7), dd = daysBetween(new Date(new Date().toDateString()), when);
    return '<div class="alert ' + (dd <= 0 ? 'warn' : 'info') + '" style="margin-bottom:14px"><span class="ico"></span><div class="grow small">' +
      (dd <= 0 ? 'Já passaram 7 dias: hora de registrar os resultados deste post.' : 'Lembrete para registrar os resultados em <b>' + fmtDate(iso(when)) + '</b>' + (S.google && S.google.configured ? ' (também na sua agenda de marketing).' : '.')) + '</div></div>';
  }
  /** Salva o que estiver em aberto e volta ao quadro. */
  ACT['back-flow'] = function () {
    var dest = (UI.route && UI.route.q.back) || '#/conteudos?v=quadro';
    if (!UI.dirty) { go(dest); return; }
    autoSave().then(function () { go(dest); });
  };
  function changeEtapa(v, msg) {
    if (asBusy) { asBusy.then(function () { changeEtapa(v, msg); }); return; }
    clearTimeout(asTimer);
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Dê um título primeiro.', true); var ti = $('.title-input'); if (ti) ti.focus(); return; }
    var eraPostado = d.etapa === 'Postado';
    d.etapa = v;
    d.agora_local = agoraLocal();
    if (v !== 'Postado') d.postado_em = '';
    var wasNew = !d.id;
    saveItem('conteudos', d).then(function (saved) {
      UI.dirty = false; UI.draft = clone(saved);
      if (v === 'Postado') {
        var w = addDays(parseISO(saved.postado_em || todayISO()), 7);
        toast('Postado Lembrete criado para ' + fmtDate(iso(w)) + ': registrar os resultados.');
      } else toast(msg || ('Agora em ' + etapaNome(v) + '.' + (eraPostado ? ' O evento e o lembrete saíram da agenda.' : '')));
      if (eraPostado || v === 'Postado') gInvalidate();
      if (wasNew) { UI.draftKey = 'c:' + saved.id + ':{}'; UI.secKey = UI.draftKey; UI.skipHash = true; location.replace('#/conteudo/' + saved.id); UI.lastHash = location.hash; UI.route = parseHash(); }
      renderView(); window.scrollTo(0, 0);
    }, fail);
  }
  ACT['next-etapa'] = function () { var n = ETAPAS[ETAPAS.indexOf(UI.draft.etapa || 'Ideia') + 1]; n = n && [n]; if (n) changeEtapa(n[0], n[0] === 'Roteiro' ? 'Movido para Roteiro. Agora é só escrever ' : null); };
  ACT['prev-etapa'] = function () { var i = ETAPAS.indexOf(UI.draft.etapa || 'Ideia'); if (i > 0 && confirm('Voltar para ' + etapaNome(ETAPAS[i - 1]) + '?')) changeEtapa(ETAPAS[i - 1]); };

  function stepper(et) {
    var i = ETAPAS.indexOf(et);
    return '<div class="stepper" role="group" aria-label="Etapa">' + ETAPAS.map(function (e, k) {
      return '<button class="step' + (k < i ? ' done' : '') + (k === i ? ' cur' : '') + '" data-act="set-etapa" data-val="' + esc(e) + '" aria-pressed="' + (k === i) + '"><i></i><span>' + esc(e) + '</span></button>';
    }).join('') + '</div>';
  }
  function edSection(id, n, title, sum, inner) {
    var open = !!UI.sec[id];
    return '<section class="card ed-sec" id="sec-' + id + '"><button class="ed-head" data-act="sec" data-sec="' + id + '" aria-expanded="' + open + '">' +
      '<span class="ed-n">' + n + '</span><span class="ed-t">' + esc(title) + '</span><span class="ed-s">' + esc(open ? '' : sum) + '</span><span class="ed-c">' + icon(open ? 'up' : 'down') + '</span></button>' +
      (open ? '<div class="ed-body">' + inner + '</div>' : '') + '</section>';
  }
  function editorAside(d, isNew) {
    var tips = tipFor(d);
    return '<aside>' +
      (tips ? '<div class="card"><h3 style="margin-bottom:8px">Dica</h3><div class="small">' + tips + '</div></div>' : '') + '</aside>';
  }

  ACT['ig-tipo'] = function (el) { UI.draft.ig_tipo = el.getAttribute('data-val'); markDirty(); renderView(); };
  ACT.sec = function (el) { var id = el.getAttribute('data-sec'); UI.sec[id] = !UI.sec[id]; renderView(); };
  ACT['set-etapa'] = function (el) {
    var v = el.getAttribute('data-val');
    if (UI.draft.etapa === v) return;
    UI.draft.etapa = v;
    var map = { 'Roteiro': 'roteiro', 'Gravação': 'roteiro', 'Edição': 'legenda', 'Pronto': 'legenda', 'Postado': 'result' };
    if (map[v]) { UI.sec[map[v]] = true; UI.scrollTo = map[v]; }
    markDirty(); renderView();
  };
  /** "Criar roteiro": move a ideia para Roteiro (já salva) e abre a seção de roteiro na mesma página. */
  ACT['to-roteiro'] = function () { ACT['next-etapa'](); };
  ACT['to-roteiro-old'] = function () {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Dê um título à ideia primeiro.', true); var ti = $('.title-input'); if (ti) ti.focus(); return; }
    d.etapa = 'Roteiro';
    UI.sec.roteiro = true; UI.sec.plan = false; UI.scrollTo = 'roteiro';
    if (d.id) {
      api('PUT', 'conteudos/' + d.id, { etapa: 'Roteiro' }).then(function (saved) {
        var c = byId(S.conteudos, d.id); if (c) c.etapa = saved.etapa;
        toast('Movido para Roteiro. Agora é só escrever ');
      }, fail);
    } else { markDirty(); }
    renderView();
  };

  /** Link "adicionar evento" do Google Agenda (abre já preenchido, sem login no app). */
  function googleCalLink(d) {
    var day = String(d.data_planejada).replace(/-/g, '');
    var dates;
    if (/^\d{2}:\d{2}$/.test(d.horario || '')) {
      var p = d.horario.split(':');
      var end = new Date(2000, 0, 1, +p[0], +p[1] + 30);
      dates = day + 'T' + p[0] + p[1] + '00/' + day + 'T' + pad(end.getHours()) + pad(end.getMinutes()) + '00';
    } else {
      var nx = addDays(parseISO(d.data_planejada), 1);
      dates = day + '/' + iso(nx).replace(/-/g, '');
    }
    var details = ['Etapa: ' + (d.etapa || 'Ideia'), arr(d.plataformas).length ? 'Plataformas: ' + d.plataformas.map(function (x) { return PLAT_NOME[x] || x; }).join(', ') : '',
      d.gancho ? '\nGancho: ' + d.gancho : '', d.id ? '\nAbrir no app: ' + CFG.appUrl + '#/conteudo/' + d.id : ''].filter(Boolean).join('\n');
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(d.titulo || 'Conteúdo') +
      '&dates=' + dates + '&details=' + encodeURIComponent(details) + (CFG.timezone ? '&ctz=' + encodeURIComponent(CFG.timezone) : '');
  }

  ACT['perfil-novo'] = function () {
    var v = String(window.prompt('Digite o @ do perfil do Instagram:', '@') || '').trim().replace(/\s+/g, '');
    if (!v || v === '@') return;
    if (v.charAt(0) !== '@') v = '@' + v;
    UI.draft.perfis = arr(UI.draft.perfis).concat(PERFIS.indexOf(v) >= 0 || arr(UI.draft.perfis).indexOf(v) >= 0 ? [] : [v]);
    if (PERFIS.indexOf(v) < 0) {
      api('POST', 'settings', { listas_patch: { perfis: PERFIS.concat([v]) }, listas_base: { perfis: PERFIS.slice() } }).then(function (s) { S.settings = s; applyCustom(); renderView(); }, fail);
      PERFIS.push(v); PERFIL_COR[v] = ['blue', 'green', 'brown', 'purple', 'orange', 'red', 'yellow'][(PERFIS.length - 1) % 7];
    }
    markDirty(); renderView();
  };
  function editorPlan(d) {
    var dd = function (label, lista, k, multi) { return '<div class="field"><span class="field-label">' + label + '</span>' + ddBtn(lista, d[k], multi, 'data-draft="' + k + '"') + '</div>'; };
    return '<div class="form-grid">' +
      dd('Plataformas', 'ct.plataformas', 'plataformas', true) + dd('Perfil do Instagram', 'ct.perfis', 'perfis', true) +
      dd('Formato', 'ct.formatos', 'formatos', true) + dd('Linha editorial', 'ct.linha_editorial', 'linha_editorial') +
      (arr(d.plataformas).indexOf('INSTAGRAM') >= 0 ? '<div class="field full"><span class="field-label">No Instagram</span><div class="chips">' +
        [['normal', 'Postado normal'], ['teste', 'Reels de teste']].map(function (o) { return '<button type="button" class="toggle" aria-pressed="' + ((d.ig_tipo || 'normal') === o[0]) + '" data-act="ig-tipo" data-val="' + o[0] + '">' + o[1] + '</button>'; }).join('') +
        '</div><div class="help">Reels de teste aparece primeiro para quem não te segue; depois você decide se compartilha com os seguidores.</div></div>' : '') +
      dd('Objetivo', 'ct.objetivos', 'objetivos', true) +
      inputField('Referência / inspiração (link)', 'referencia_url', 'url', { full: true, placeholder: 'https://www.instagram.com/p/…' }) +
      inputField('Observações', 'observacoes', 'textarea', { full: true, placeholder: 'Ideias soltas, fontes, como gravar…' }) +
      '</div>';
  }

  function editorRoteiro(d) {
    var w = words(d.roteiro) + words(d.gancho) + words(d.cta);
    var secs = Math.round(w / 2.6);
    var ctaSug = [];
    arr(d.objetivos).forEach(function (o) { arr(CTAS[o]).forEach(function (t) { if (ctaSug.indexOf(t) < 0) ctaSug.push(t); }); });
    if (!ctaSug.length) ctaSug = CTAS['Educativo'].concat(CTAS['Captação de Lead'].slice(0, 1));
    return '<div class="form-grid">' +
      '<div class="field full"><label for="f-gancho">Gancho (primeiros 3 segundos)</label><textarea id="f-gancho" data-bind="gancho" rows="2" placeholder="A frase que faz a pessoa parar de rolar o feed">' + esc(d.gancho) + '</textarea>' +
      '<div class="btn-row"><button class="btn btn-sm" data-act="pick-hook">' + icon('zap') + 'Escolher do banco de ganchos</button>' +
      (d.gancho ? '<button class="btn btn-sm btn-ghost" data-act="save-hook">Salvar este gancho no banco</button>' : '') + '</div></div>' +
      inputField('Roteiro', 'roteiro', 'textarea', { full: true, tall: true, placeholder: 'Desenvolvimento: explique de forma simples, com exemplo e números reais.' }) +
      '<div class="field full"><div class="pill-note">≈ ' + w + ' palavras · ' + (secs >= 60 ? Math.floor(secs / 60) + 'min ' + (secs % 60) + 's' : secs + 's') + ' de vídeo falado. Reels que retêm costumam ter de 20 a 60 segundos.</div></div>' +
      inputField('Chamada para ação (CTA)', 'cta', 'textarea', { full: true, rows: 2 }) +
      '<div class="field full"><span class="field-label">Sugestões de CTA ' + (arr(d.objetivos).length ? '(pelo objetivo escolhido)' : '') + '</span><div class="chips">' +
      ctaSug.map(function (t) { return '<button class="toggle" data-act="set-cta" data-text="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div></div>' +
      '<div class="field full"><div class="btn-row"><button class="btn btn-primary" data-act="copy-script">' + icon('copy') + 'Copiar roteiro</button>' +
      '<span class="tiny muted">Copia gancho + roteiro + CTA, pronto para colar no teleprompter que você usa.</span></div></div>' +
      '</div>';
  }

  function editorLegenda(d) {
    var tags = (String(d.hashtags || '').match(/#[\wÀ-ÿ]+/g) || []);
    return '<div class="form-grid">' +
      inputField('Legenda', 'legenda', 'textarea', { full: true, tall: true, max: 2200, placeholder: 'Primeira linha = gancho. Depois explique o valor em 2 ou 3 frases e feche com o CTA.' }) +
      inputField('Hashtags e palavras-chave', 'hashtags', 'textarea', { full: true, rows: 2, placeholder: '#mei #contabilidade …', help: tags.length + ' hashtags · hoje o Instagram favorece 3 a 5 hashtags bem específicas + palavras-chave escritas na legenda.' }) +
      '<div class="field full"><span class="field-label">Adicionar rápido</span><div class="chips">' +
      hashtagList().map(function (h) { var on = tags.indexOf(h) >= 0; return '<button class="toggle" aria-pressed="' + on + '" data-act="hashtag" data-val="' + h + '">' + h + '</button>'; }).join('') + '</div></div>' +
      '<div class="field full"><div class="btn-row"><button class="btn btn-primary" data-act="copy-caption">' + icon('copy') + 'Copiar legenda</button><span class="tiny muted">Copia a legenda com as hashtags, pronta para colar na publicação.</span>' +
      '<button class="btn" data-act="caption-from-script">Montar legenda a partir do roteiro</button></div></div>' +
      '</div>';
  }

  /** Checklist escrito: itens padrão (Configurações) + itens só deste post + anotações livres. */
  function editorChecklist(d) {
    var ck = d.checklist && !Array.isArray(d.checklist) ? d.checklist : {};
    var extras = arr(ck._itens);
    var groups = {};
    CHECKLIST.forEach(function (c) { (groups[c.fase] = groups[c.fase] || []).push(c); });
    var total = CHECKLIST.length + extras.length;
    var done = CHECKLIST.filter(function (c) { return ck[c.id]; }).length + extras.filter(function (x) { return x.ok; }).length;
    return '<div class="progress" style="margin:0 0 6px"><span style="width:' + pct(done, total) + '%"></span></div><p class="small muted">' + done + ' de ' + total + ' itens</p>' +
      Object.keys(groups).map(function (g) {
        return '<h3 style="margin:14px 0 4px">' + esc(g) + '</h3>' + groups[g].map(function (c) {
          return '<label class="check"><input type="checkbox" data-check="' + c.id + '"' + (ck[c.id] ? ' checked' : '') + '><span>' + esc(c.t) + '</span></label>';
        }).join('');
      }).join('') +
      '<h3 style="margin:16px 0 4px">Só deste post</h3>' + extras.map(function (x, i) {
        return '<div class="check"><input type="checkbox" data-check-extra="' + i + '"' + (x.ok ? ' checked' : '') + '><span class="grow">' + esc(x.t) + '</span><button class="linkbtn" data-act="ck-del" data-i="' + i + '">remover</button></div>';
      }).join('') +
      '<div class="btn-row" style="margin:8px 0 14px"><input type="text" id="ck-new" placeholder="Escreva o que não pode esquecer neste post" style="flex:1;min-width:200px"><button class="btn btn-sm" data-act="ck-add">' + icon('plus') + 'Adicionar</button></div>' +
      inputField('O que é importante neste post', 'checklist._notas', 'textarea', { rows: 4, placeholder: 'Ex.: citar a Lei Complementar 214/2025; mostrar a tela do Portal do Simples; gravar com luz natural…' });
  }
  function ckObj() { var d = UI.draft; if (!d.checklist || Array.isArray(d.checklist)) d.checklist = Object.assign({}, d.checklist || {}); return d.checklist; }
  ACT['ck-add'] = function () {
    var inp = $('#ck-new'); var t = inp ? inp.value.trim() : '';
    if (!t) { if (inp) inp.focus(); return; }
    var ck = ckObj(); ck._itens = arr(ck._itens).concat([{ t: t, ok: false }]);
    markDirty(); renderView(); var again = $('#ck-new'); if (again) again.focus();
  };
  ACT['ck-del'] = function (el) { var ck = ckObj(); ck._itens = arr(ck._itens).filter(function (x, i) { return i !== +el.getAttribute('data-i'); }); markDirty(); renderView(); };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute('data-check-extra') || !UI.draft) return;
    var ck = ckObj(); var i = +el.getAttribute('data-check-extra');
    if (ck._itens && ck._itens[i]) { ck._itens[i].ok = el.checked; markDirty(); setTimeout(renderView, 0); }
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'ck-new') { e.preventDefault(); ACT['ck-add'](); } });

  function editorResult(d) {
    var plats = arr(d.plataformas).length ? arr(d.plataformas) : ['INSTAGRAM'];
    var html = '<div class="form-grid">' + inputField('Link do post publicado', 'link_publicado', 'url', { full: true, placeholder: 'https://…' }) + '</div>';
    html += '<p class="small muted" style="margin-top:14px">Registre os números 7 dias depois de postar (Instagram: “Ver insights”; TikTok: “Análise”). Salvamentos e compartilhamentos mostram o que realmente tem valor para o seu público.</p>';
    plats.forEach(function (p) {
      var t = metricTotals(d, p);
      html += '<h3 style="margin:16px 0 8px">' + chip(PLAT_NOME[p] || p, PLAT_COR[p], true) + '</h3><div class="metric-grid">' +
        METRICAS.map(function (m) { return inputField(m[1], 'metricas.' + p + '.' + m[0], 'number'); }).join('') + '</div>' +
        '<div class="kpi-line"><span>Engajamento: <b>' + fmtPct(t.engajamento) + '</b></span><span>Salvamentos/visualizações: <b>' + fmtPct(pct(t.salvamentos, t.visualizacoes)) + '</b></span><span>Compartilhamentos/visualizações: <b>' + fmtPct(pct(t.compartilhamentos, t.visualizacoes)) + '</b></span></div>';
    });
    html += '<p class="tiny muted" style="margin-top:10px">Os percentuais atualizam ao salvar.</p>';
    return html;
  }

  function tipFor(d) {
    var o = arr(d.objetivos);
    if (!d.gancho && (d.etapa === 'Roteiro' || d.etapa === 'Gravação')) return 'Ainda sem gancho. Os 3 primeiros segundos decidem se a pessoa fica: abra com uma <b>dor</b>, um <b>alerta</b> ou uma <b>pergunta</b>.';
    if (o.indexOf('Captação de Lead') >= 0) return 'Para captar leads, ofereça algo concreto (planilha, checklist) e peça uma <b>palavra nos comentários</b>. Responda cada comentário no direct.';
    if (o.indexOf('Venda') >= 0) return 'Venda sem parecer venda: mostre um <b>caso real</b> (sem identificar o cliente), o problema e como você resolveu. CTA para o direct ou WhatsApp.';
    if (o.indexOf('Autoridade') >= 0) return 'Autoridade vem de <b>fonte + opinião</b>: cite a fonte oficial na tela e diga o que você recomenda.';
    if (o.indexOf('Salvamento') >= 0) return 'Conteúdo salvável é <b>lista, passo a passo ou prazo</b>. Termine com “salva para não esquecer”.';
    if (d.etapa === 'Postado' && !hasMetrics(d)) return 'Post publicado! Volte em 7 dias e registre as métricas na aba <b>Resultados</b>.';
    if (arr(d.plataformas).length === 1 && d.plataformas[0] === 'INSTAGRAM' && arr(d.formatos).indexOf('Reels falado') >= 0) return 'Reels falado também funciona no <b>TikTok</b> e no <b>YouTube Shorts</b>. Marque as plataformas e reaproveite.';
    return '';
  }

  ACT.check = function (el) {
    if (!UI.draft) return;
    UI.draft.checklist = UI.draft.checklist && !Array.isArray(UI.draft.checklist) ? UI.draft.checklist : {};
    UI.draft.checklist[el.getAttribute('data-check')] = el.checked;
    markDirty();
    setTimeout(renderView, 0);
  };
  // O checkbox precisa do comportamento padrão; tratamos no evento change.
  document.addEventListener('change', function (e) {
    if (e.target.matches && e.target.matches('input[type="checkbox"][data-check]')) ACT.check(e.target);
  });

  ACT['set-cta'] = function (el) { UI.draft.cta = el.getAttribute('data-text'); markDirty(); renderView(); };
  ACT.hashtag = function (el) {
    var h = el.getAttribute('data-val');
    var cur = String(UI.draft.hashtags || '');
    var re = new RegExp('(^|\\s)' + h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)');
    UI.draft.hashtags = re.test(cur) ? cur.replace(re, ' ').replace(/\s+/g, ' ').trim() : (cur.trim() + ' ' + h).trim();
    markDirty(); renderView();
  };
  ACT['copy-caption'] = function () {
    var d = UI.draft;
    var t = [d.legenda, d.hashtags].filter(function (x) { return String(x || '').trim(); }).join('\n\n');
    if (!t) { toast('Escreva a legenda primeiro.', true); return; }
    copyText(t);
  };
  ACT['copy-card'] = function (el) {
    var c = byId(S.conteudos, el.getAttribute('data-id'));
    if (!c) return;
    var prev = UI.draft; UI.draft = c;
    ACT[el.getAttribute('data-what') === 'legenda' ? 'copy-caption' : 'copy-script']();
    UI.draft = prev;
  };
  ACT['copy-script'] = function () {
    var d = UI.draft;
    var t = [d.gancho, d.roteiro, d.cta].filter(function (x) { return String(x || '').trim(); }).join('\n\n');
    if (!t) { toast('Escreva o roteiro primeiro.', true); return; }
    copyText(t);
  };
  ACT['caption-from-script'] = function () {
    var d = UI.draft;
    if (d.legenda && !confirm('Substituir a legenda atual?')) return;
    var corpo = linesOf(d.roteiro).slice(0, 3).join('\n\n');
    d.legenda = [d.gancho || d.titulo, corpo, d.cta].filter(Boolean).join('\n\n');
    markDirty(); renderView();
  };
  ACT['save-hook'] = function () {
    var t = (UI.draft.gancho || '').trim();
    if (!t) return;
    if (S.ganchos.some(function (g) { return g.texto.trim() === t; })) { toast('Esse gancho já está no banco.'); return; }
    saveItem('ganchos', { texto: t, tipo: 'Curiosidade', origem: 'Meus conteúdos', favorito: false, usos: 1 }).then(function () { toast('Gancho salvo no banco.'); }, fail);
  };
  ACT['pick-hook'] = function () {
    var list = S.ganchos.slice().sort(function (a, b) { return (b.favorito - a.favorito) || (b.usos - a.usos); });
    var body = '<input type="search" placeholder="Buscar gancho…" id="hook-search" style="margin-bottom:10px">' +
      '<div class="list" id="hook-list">' + list.map(function (g) {
        return '<div class="hook" data-text="' + esc(slugify(g.texto)) + '"><div class="txt">' + esc(g.texto) + '<div class="src">' + chip(g.tipo, TIPO_COR[g.tipo]) + ' ' + esc(g.origem || '') + '</div></div>' +
          '<button class="btn btn-sm btn-primary" data-act="use-hook" data-id="' + g.id + '">Usar</button></div>';
      }).join('') + '</div>';
    var ov = openSheet('Banco de ganchos', body);
    $('#hook-search', ov).addEventListener('input', function (e) {
      var q = slugify(e.target.value);
      $all('#hook-list .hook', ov).forEach(function (h) { h.hidden = q && h.getAttribute('data-text').indexOf(q) < 0; });
    });
  };
  ACT['use-hook'] = function (el) {
    var g = byId(S.ganchos, el.getAttribute('data-id'));
    if (!g || !UI.draft) return;
    UI.draft.gancho = g.texto;
    UI.draft._ganchoId = g.id;
    markDirty();
    closeSheet();
    ideiaParaRoteiro();
    renderView();
    toast('Gancho aplicado. Troque o que estiver entre [colchetes].');
  };

  ACT['save-content'] = function (el) {
    var d = UI.draft;
    if (!d) return;
    clearTimeout(asTimer);
    flushIdeia();
    if (asBusy) { asBusy.then(function () { ACT['save-content'](el); }); return; } // espera o salvamento automático
    if (!String(d.titulo || '').trim()) { toast('Dê um título ao conteúdo.', true); var t = $('.title-input'); if (t) t.focus(); return; }
    el.disabled = true;
    var isNew = !d.id;
    var ganchoId = d._ganchoId, refId = d._refId;
    saveItem('conteudos', d).then(function (saved) {
      UI.dirty = false;
      clearBackup(saved.id); clearBackup('novo');
      UI.draft = clone(saved);
      var jobs = [];
      if (ganchoId) {
        var g = byId(S.ganchos, ganchoId);
        if (g) jobs.push(saveItem('ganchos', Object.assign({}, g, { usos: (g.usos || 0) + 1 })));
      }
      if (refId) {
        var ref = byId(S.referencias, refId);
        if (ref) jobs.push(saveItem('referencias', Object.assign({}, ref, { conteudo_id: saved.id, status: ref.status === 'Testado' ? 'Testado' : 'Adaptado' })));
      }
      return Promise.all(jobs).then(function () {
        toast('Conteúdo salvo!');
        if (isNew) {
          UI.draftKey = 'c:' + saved.id + ':{}';
          UI.secKey = UI.draftKey;
          UI.skipHash = true;
          location.replace('#/conteudo/' + saved.id);
          UI.lastHash = '#/conteudo/' + saved.id;
          UI.route = parseHash();
        }
        renderView();
      });
    }).catch(fail).then(function () { el.disabled = false; });
  };

  ACT.dup = function () {
    var d = clone(UI.draft);
    d.id = 0; d.titulo = d.titulo + ' (cópia)'; d.etapa = 'Ideia'; d.metricas = {}; d.checklist = {}; d.link_publicado = '';
    saveItem('conteudos', d).then(function (saved) { toast('Duplicado.'); UI.dirty = false; go('#/conteudo/' + saved.id); }, fail);
  };
  ACT['del-content'] = function () {
    if (!confirm('Excluir este conteúdo? Essa ação não pode ser desfeita.')) return;
    deleteItem('conteudos', UI.draft.id).then(function () { UI.dirty = false; toast('Conteúdo excluído.'); go('#/fluxo'); }, fail);
  };

  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key === 's') {
      var b = $('[data-act="save-content"], [data-act="save-ref"], [data-act="save-pauta"]');
      if (b) { e.preventDefault(); b.click(); }
    }
    if (e.key === 'Escape' && $('.overlay')) closeSheet();
  });


  /* ================================================================== */
  /* Salvamento automático: o que você escreve nunca se perde             */
  /* (planejamento, gancho, roteiro, CTA, legenda, hashtags, resultados)  */
  /* ================================================================== */
  var TEXT_FIELDS = ['titulo', 'gancho', 'roteiro', 'cta', 'legenda', 'hashtags', 'observacoes', 'referencia_url', 'link_publicado', 'data_planejada', 'horario', 'plataformas', 'perfis', 'formatos', 'linha_editorial', 'objetivos', 'ig_tipo', 'metricas', 'etapa'];
  var asTimer = null, asBusy = null, asAgain = false, asVer = 0;
  function bkKey(id) { return 'rcg-bk-' + (id || 'novo'); }
  function pickText(d) { var o = {}; TEXT_FIELDS.forEach(function (k) { if (d[k] !== undefined) o[k] = d[k]; }); return o; }
  function draftDiffers(a, b) { return TEXT_FIELDS.some(function (k) { return a[k] !== undefined && JSON.stringify(a[k] || '') !== JSON.stringify(b[k] || ''); }); }
  function readBackup(id) { try { var j = localStorage.getItem(bkKey(id)); return j ? JSON.parse(j) : null; } catch (e) { return null; } }
  function writeBackup(d) { try { localStorage.setItem(bkKey(d.id), JSON.stringify(pickText(d))); } catch (e) { /* modo privado */ } }
  function clearBackup(id) { try { localStorage.removeItem(bkKey(id)); } catch (e) { /* ok */ } }
  function hasText(d) { return ['titulo', 'gancho', 'roteiro', 'cta', 'legenda', 'hashtags', 'observacoes'].some(function (k) { return String(d[k] || '').trim(); }); }
  function setSaveStatus(t) { var st = $('.savebar .status'); if (st) st.textContent = t; }

  function scheduleAutosave() {
    var d = UI.draft;
    if (!d) return;
    asVer++;
    writeBackup(d); // cópia imediata no aparelho
    setSaveStatus('Salvando…');
    clearTimeout(asTimer);
    asTimer = setTimeout(autoSave, 1200);
  }
  function autoSave() {
    clearTimeout(asTimer);
    flushIdeia();
    var d = UI.draft, key = UI.draftKey;
    if (!d || !key || key.indexOf('c:') !== 0 || !UI.dirty) return asBusy || Promise.resolve();
    if (!d.id && !hasText(d)) return Promise.resolve();
    if (asBusy) { asAgain = true; return asBusy; }
    var ver = asVer;
    var payload = Object.assign({}, d, { titulo: String(d.titulo || '').trim() || 'Sem título' });
    var wasNew = !d.id;
    asBusy = saveItem('conteudos', payload).then(function (saved) {
      if (wasNew) {
        d.id = saved.id; clearBackup('novo');
        if (UI.draft === d) {
          UI.draftKey = 'c:' + saved.id + ':{}'; UI.secKey = UI.draftKey;
          UI.skipHash = true; location.replace('#/conteudo/' + saved.id); UI.lastHash = location.hash; UI.route = parseHash();
        }
      }
      ['gcal_id', 'postado_em', 'lembrete_gcal', 'updated_at'].forEach(function (k) { d[k] = saved[k]; });
      if (ver === asVer) { if (UI.draft === d) UI.dirty = false; clearBackup(saved.id); }
      if (UI.draft === d) setSaveStatus(UI.dirty ? 'Salvando…' : 'Salvo automaticamente');
    }, function () {
      if (UI.draft === d) setSaveStatus('Sem internet: o texto ficou guardado neste aparelho');
    }).then(function () {
      asBusy = null;
      if (asAgain) { asAgain = false; return autoSave(); }
    });
    return asBusy;
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden' && UI.dirty) autoSave(); });
  window.addEventListener('online', function () { if (UI.dirty) autoSave(); });

  /* Opções do conteúdo (antes ficavam no quadro "Ações"). */
  ACT['ed-mais'] = function () {
    var d = UI.draft, isNew = !d.id;
    var it = function (act, ico, t, href) { return href ? '<a href="' + esc(href) + '" target="_blank" rel="noopener">' + icon(ico) + '<span>' + t + '</span></a>' : '<a href="#" data-act="' + act + '">' + icon(ico) + '<span>' + t + '</span></a>'; };
    openSheet('Opções', '<div class="menu-grid">' + it('ed-colar', 'copy', 'Colar texto') + it('copy-script', 'copy', 'Copiar roteiro') + it('copy-caption', 'copy', 'Copiar legenda') +
      (isNew ? '' : it('dup', 'copy', 'Duplicar')) +
      (d.data_planejada ? it('', 'google', 'Google Agenda', googleCalLink(d)) : '') + (d.referencia_url ? it('', 'ext', 'Referência', d.referencia_url) : '') + (d.link_publicado ? it('', 'ext', 'Ver post', d.link_publicado) : '') +
      (isNew ? '' : it('del-content', 'trash', 'Excluir')) + '</div>');
  };
  // Colar um texto pronto (gancho, roteiro, CTA, legenda, hashtags): separa sozinho pelos títulos.
  ACT['ed-colar'] = function () { closeSheet(); ACT['claude-paste'](); };
