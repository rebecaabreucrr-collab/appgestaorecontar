
  /* Prévia ao vivo das cores nas Configurações. */
  function liveUpdate(what) {
    if (what === 'cor' && UI.draft && UI.draft.s) {
      document.documentElement.style.setProperty('--brand', UI.draft.s.cor || '#04316A');
      document.documentElement.style.setProperty('--accent', UI.draft.s.cor2 || '#D33B76');
    }
  }

  /* ================================================================== */
  /* Banco de ganchos                                                     */
  /* ================================================================== */
  VIEWS.ganchos = function () { return bnTela('ganchos'); };
