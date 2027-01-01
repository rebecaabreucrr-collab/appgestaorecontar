  /* ================================================================== */
  /* Inicialização                                                       */
  /* ================================================================== */
  var DATA_KEYS = ['conteudos', 'referencias', 'ganchos', 'pautas', 'datas', 'fontes', 'lancamentos', 'arquivos', 'compromissos', 'controles', 'paginas', 'documentos', 'clientes', 'precos'];
  var lastSync = 0, syncing = false, dataSig = '';
  function applyData(data) {
    DATA_KEYS.forEach(function (k) { S[k] = arr(data[k]); });
    S.dna = arr(data.dna); S.oficial = arr(data.oficial);
    S.settings = data.settings || {};
    S.google = data.google || { configured: false };
    if (data.agora) { var sv = new Date(data.agora.replace(' ', 'T')); S.fusoDif = Math.round((sv - Date.now()) / 60000); }
    applyCustom();
    dataSig = JSON.stringify([DATA_KEYS.map(function (k) { return data[k]; }), data.dna, data.settings]);
    // Nota ou pasta do Script fora do lugar (versões antigas) volta para a Prospecção ativa.
    arr(S.paginas).forEach(function (p) { if (p.setor === 'crm' && p.chave !== 'script' && p.chave !== 'script-ativa' && (!p.pai || p.pai === 'script')) p.pai = 'script-ativa'; });
    lastSync = Date.now();
  }
  function loadAll() {
    return api('GET', 'bootstrap').then(function (data) {
      applyData(data);
      S.loaded = true;
      var home = uiCfg().home;
      if (!location.hash && home && home !== 'inicio' && PAGES[home]) location.replace('#/' + home);
      render(true);
      loadAgenda(true);
    });
  }

  /**
   * Sincronização automática: ao voltar para o app (iPhone acorda a tela sem recarregar),
   * ao focar a janela e a cada minuto. Se o plugin foi atualizado, recarrega o app.
   */
  function busy() {
    var a = document.activeElement;
    return UI.dirty || NB.pend || (a && a.isContentEditable) || $('.overlay') || $('.prompter') || (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
  }
  function sync(force) {
    if (!S.loaded || syncing || !navigator.onLine) return;
    if (!force && Date.now() - lastSync < 20000) return;
    syncing = true;
    var desde = Date.now();
    api('GET', 'bootstrap').then(function (data) {
      if (data.version && CFG.version && data.version !== CFG.version && !UI.dirty) {
        location.reload();
        return;
      }
      var sig = JSON.stringify([DATA_KEYS.map(function (k) { return data[k]; }), data.dna, data.settings]);
      lastSync = Date.now();
      if (sig === dataSig) return;
      if (busy() || NB.em > desde) { lastSync = 0; return; } // tenta de novo depois, sem atrapalhar quem está digitando
      applyData(data);
      if (UI.draftKey && UI.draftKey.charAt(0) !== '~') UI.draftKey = null; // recarrega o item aberto
      render(false);
    }).catch(function () { /* sem rede: mantém o que está na tela */ }).then(function () { syncing = false; });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { sync(); loadAgenda(); } });
  window.addEventListener('focus', function () { sync(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) sync(true); });
  setInterval(function () { if (document.visibilityState === 'visible') sync(); }, 60000);

  function boot() {
    applyTheme(getTheme());
    loadAll().catch(function (e) {
      $('#app').innerHTML = '<div class="boot"><div class="boot-logo"></div><p>' + esc(e.message || 'Não foi possível carregar.') + '</p><button class="btn btn-primary" onclick="location.reload()">Tentar de novo</button></div>';
    });
    if ('serviceWorker' in navigator && CFG.swUrl && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      navigator.serviceWorker.register(CFG.swUrl, { scope: CFG.scope }).catch(function () { /* opcional */ });
    }
    window.addEventListener('offline', function () { toast('Você está sem internet. Mostrando os últimos dados salvos.', true); });
    window.addEventListener('online', function () { toast('Conexão restabelecida.'); sync(true); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
