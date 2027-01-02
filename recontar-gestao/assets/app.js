/* Recontar Gestão — módulo Marketing. Sem dependências externas. */
(function () {
  'use strict';

  var CFG = window.RCG || {};
  var CLI = CFG.cliente || null, LEITURA = !!(CLI && CLI.leitura); // área do cliente; LEITURA = a contabilidade olhando
  var S = { documentos: [], precos: [], clientes: [], compromissos: [], controles: [], paginas: [], arquivos: [], lancamentos: [], conteudos: [], referencias: [], ganchos: [], pautas: [], datas: [], dna: [], settings: {}, agenda: [], gcal: null, loaded: false };
  var UI = {
    route: null, draft: null, draftKey: null, dirty: false,
    calMonth: null, calSel: null, showAllPosted: false,
    f: { busca: '', etapa: '', plataforma: '', linha: '', formato: '', data: '', mes: '', dia: '', ig: '', perfil: '', ordem: 'data_desc' },
    kb: { plataforma: '', busca: '', mes: '' },
    gf: { busca: '', tipo: '', fav: false },
    rf: { busca: '', status: '', potencial: '' },
    mf: { periodo: '90', plataforma: '' },
    rot: { tpl: 'mini_aula', tema: '', publico: '', dor: '', servico: '', objetivo: 'Educativo' },
    dnaEdit: false, skipHash: false, lastHash: '', bf: { f: 'tudo' }, cfgOpen: { aparencia: true }, sec: null, secKey: null, scrollTo: null
  };

  /* ================================================================== */
  /* Constantes                                                          */
  /* ================================================================== */
  var ETAPAS = ['Ideia', 'Roteiro', 'Gravação', 'Edição', 'Pronto', 'Postado'];
  var ETAPA_NOME = {};
  // Em produção: da Gravação até antes de Pronto (Gravação e Edição).
  function etapaProducao() { var g = ETAPAS.indexOf('Gravação'); if (g < 0) g = ETAPAS.indexOf('Edição'); return g < 0 ? 1 : g; }
  function emProducao(c) { var i = ETAPAS.indexOf(c.etapa || 'Ideia'), p = ETAPAS.indexOf('Pronto'); return i >= etapaProducao() && i < (p < 0 ? ETAPAS.length - 1 : p); }
  function ehIdeia(c) { var i = ETAPAS.indexOf(c.etapa || 'Ideia'); return i >= 0 && i < etapaProducao(); } // Ideia e Roteiro
  function etapaNome(e) { return ETAPA_NOME[e] || e; }
  function etapaChip(e, dot) { return chip(etapaNome(e), ETAPA_COR[e] || 'gray', dot); }
  var ETAPA_COR = { 'Ideia': 'gray', 'Roteiro': 'yellow', 'Gravação': 'pink', 'Edição': 'blue', 'Pronto': 'green', 'Postado': 'purple' };
  var PLATAFORMAS = ['INSTAGRAM', 'TIK TOK', 'STORIES', 'YOUTUBE'];
  var PLAT_COR = { 'INSTAGRAM': 'pink', 'TIK TOK': 'purple', 'STORIES': 'blue', 'YOUTUBE': 'orange' };
  var PLAT_NOME = { 'INSTAGRAM': 'Instagram', 'TIK TOK': 'TikTok', 'STORIES': 'Stories', 'YOUTUBE': 'YouTube' };
  var FORMATOS = ['Reels falado', 'Reels frase', 'Carrossel', 'Carrossel stories', 'Reels reagindo/dublando', 'Stories', 'Vídeo longo', 'Live'];
  var FORMATO_COR = { 'Reels falado': 'pink', 'Reels frase': 'brown', 'Carrossel': 'yellow', 'Carrossel stories': 'purple', 'Reels reagindo/dublando': 'gray', 'Stories': 'blue', 'Vídeo longo': 'red', 'Live': 'orange' };
  var LINHAS = ['Educacional estratégico', 'Bastidores + Vendas', 'Inspiracional / Humor'];
  var LINHA_COR = { 'Educacional estratégico': 'red', 'Bastidores + Vendas': 'blue', 'Inspiracional / Humor': 'green' };
  var PERFIS = ['@rebecacontadora', '@recontarcontabilidade'];
  var PERFIL_COR = {};
  var OBJETIVOS = ['Educativo', 'Autoridade', 'Venda', 'Captação de Lead', 'Engajamento', 'Salvamento', 'Identificação', 'Post suspiro', 'Meme'];
  var OBJ_COR = { 'Venda': 'gray', 'Educativo': 'brown', 'Post suspiro': 'blue', 'Meme': 'brown', 'Captação de Lead': 'red', 'Engajamento': 'purple', 'Autoridade': 'green', 'Salvamento': 'pink', 'Identificação': 'yellow' };
  var TIPOS_GANCHO = ['Curiosidade', 'Alerta', 'Erro', 'Lista', 'História', 'Comparação', 'Pergunta', 'Resultado', 'Opinião'];
  var TIPO_COR = { 'Curiosidade': 'purple', 'Alerta': 'red', 'Erro': 'orange', 'Lista': 'yellow', 'História': 'blue', 'Comparação': 'gray', 'Pergunta': 'green', 'Resultado': 'pink', 'Opinião': 'brown' };
  var POTENCIAIS = ['Alto', 'Médio', 'Baixo'];
  var POT_COR = { 'Alto': 'green', 'Médio': 'yellow', 'Baixo': 'gray' };
  var STATUS_REF = ['A analisar', 'Analisado', 'Adaptado', 'Testado'];
  var STATUS_COR = { 'A analisar': 'gray', 'Analisado': 'blue', 'Adaptado': 'purple', 'Testado': 'green' };
  var FORMATOS_REF = ['Reels falado', 'Reels frase', 'Carrossel', 'Stories', 'Short', 'Vídeo longo', 'Outro'];
  var PLAT_REF = ['Instagram', 'TikTok', 'YouTube', 'Outra'];
  var METRICAS = [['visualizacoes', 'Visualizações'], ['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['compartilhamentos', 'Compartilhamentos'], ['salvamentos', 'Salvamentos'], ['seguidores', 'Novos seguidores'], ['leads', 'Leads / directs']];
  var METRICAS_REF = [['visualizacoes', 'Visualizações'], ['curtidas', 'Curtidas'], ['comentarios', 'Comentários'], ['compartilhamentos', 'Compartilhamentos'], ['salvamentos', 'Salvamentos']];
  var MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  var MES_CURTO = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var DIAS_CURTO = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

  var CHECKLIST = [
    { id: 'gancho3s', t: 'Gancho forte nos 3 primeiros segundos (fala + texto na tela)', fase: 'Antes de postar' },
    { id: 'fonte', t: 'Informação técnica conferida em fonte oficial (Receita, gov.br, legislação)', fase: 'Antes de postar' },
    { id: 'legenda_video', t: 'Legenda/texto no vídeo (muita gente assiste sem som)', fase: 'Antes de postar' },
    { id: 'capa', t: 'Capa com título legível no perfil', fase: 'Antes de postar' },
    { id: 'cta', t: 'Uma única chamada para ação clara', fase: 'Antes de postar' },
    { id: 'seo', t: 'Palavras-chave na legenda + 3 a 5 hashtags do nicho', fase: 'Antes de postar' },
    { id: 'audio', t: 'Áudio, música e cortes conferidos', fase: 'Antes de postar' },
    { id: 'responder', t: 'Respondi os comentários na primeira hora', fase: 'Depois de postar' },
    { id: 'stories', t: 'Divulguei nos Stories (enquete ou caixinha)', fase: 'Depois de postar' },
    { id: 'reaproveitar', t: 'Reaproveitei em outra plataforma (TikTok, Shorts, carrossel)', fase: 'Depois de postar' },
    { id: 'metricas', t: 'Registrei as métricas depois de 7 dias', fase: 'Depois de postar' }
  ];

  var CTAS = {
    'Venda': ['Me chama no direct que eu analiso o seu caso.', 'Clica no link da bio e fala comigo no WhatsApp.', 'Quer ajuda com isso? Responde esse story / me manda uma mensagem.'],
    'Captação de Lead': ['Comenta “QUERO” que eu te mando o material gratuito.', 'Comenta MEI que eu te envio a planilha gratuita.', 'Comenta a palavra CNPJ que eu te mando o checklist no direct.'],
    'Engajamento': ['Me conta aqui nos comentários: você já sabia disso?', 'Comenta qual tema eu explico no próximo vídeo.', 'Concorda ou discorda? Comenta aqui.'],
    'Salvamento': ['Salva esse post para não esquecer.', 'Salva para consultar quando chegar o prazo.'],
    'Autoridade': ['Me segue para acompanhar tudo sobre a Reforma Tributária.', 'Me segue para entender a sua empresa sem complicação.'],
    'Educativo': ['Me segue para mais conteúdos como esse.', 'Manda esse vídeo para aquela amiga que tem CNPJ.'],
    'Identificação': ['Marca aquela amiga empreendedora que precisa ver isso.', 'Manda para quem vive isso todo mês.'],
    'Post suspiro': ['Manda para uma amiga empreendedora '],
    'Meme': ['Marca quem precisa ver isso ']
  };
  var HASHTAGS = ['#contabilidade', '#contadora', '#mei', '#cnpj', '#simplesnacional', '#impostoderenda', '#irpf', '#reformatributaria', '#empreendedorismo', '#empreendedorismofeminino', '#prestadordeservico', '#gestaofinanceira', '#abrirempresa', '#profissionalliberal', '#brasilia'];

  /* ================================================================== */
  /* Utilidades                                                          */
  /* ================================================================== */
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
  function fmtNum(n) { return Math.round(n).toLocaleString('pt-BR'); }
  function pct(n, d) { return d ? (100 * n / d) : 0; }
  function fmtPct(v) { return (Math.round(v * 10) / 10).toLocaleString('pt-BR') + '%'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) {
    if (!s || !/^\d{4}-\d{2}-\d{2}/.test(s)) return null;
    var p = s.slice(0, 10).split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  function todayISO() { return iso(new Date()); }
  /** Dia e hora deste aparelho (ex.: 2026-11-26 21:28). */
  function agoraLocal() { var d = new Date(); return iso(d) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function addDays(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; }
  function fmtDate(s) { var d = parseISO(s); return d ? pad(d.getDate()) + '/' + pad(d.getMonth() + 1) + '/' + d.getFullYear() : ''; }
  function fmtDateShort(s) { var d = parseISO(s); return d ? pad(d.getDate()) + ' ' + MES_CURTO[d.getMonth()] : 'Sem data'; }
  function weekday(s) { var d = parseISO(s); return d ? DIAS[d.getDay()] : ''; }
  function weekStart(d) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); var wd = (x.getDay() + 6) % 7; return addDays(x, -wd); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  function trunc(s, n) { s = String(s || ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function words(s) { return (String(s || '').trim().match(/\S+/g) || []).length; }
  function slugify(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function byId(list, id) { id = +id; for (var i = 0; i < list.length; i++) { if (list[i].id === id) return list[i]; } return null; }
  /** Cor de etiqueta: nome da paleta (pink, blue…) ou qualquer cor escolhida (#rrggbb). */
  // Listas que se ordenam arrastando: chave -> função(de, para, lista). Preenchida por cada parte do app.
  var SORT = window.RCG_SORT = {};
  function isHex(c) { return /^#[0-9a-f]{6}$/i.test(String(c || '')); }
  function corVar(c) { return isHex(c) ? c : 'var(--c-' + (c || 'gray') + '-fg)'; }
  function chipOpen(cls, color) { return '<span class="chip ' + cls + (isHex(color) ? ' c-hex" style="--chip:' + color + '">' : ' c-' + (color || 'gray') + '">'); }
  function chip(text, color, dot) { return chipOpen(dot ? 'dot' : '', color) + esc(text) + '</span>'; }
  function perfChips(list) { return arr(list).map(function (p) { return chipOpen('chip-ig', PERFIL_COR[p] || 'blue') + esc(p) + '</span>'; }).join(''); }
  function platChips(list) { return arr(list).map(function (p) { return chip(PLAT_NOME[p] || p, PLAT_COR[p] || 'gray', true); }).join(''); }
  function linesOf(t) { return String(t || '').split('\n').map(function (l) { return l.trim(); }).filter(Boolean); }
  function dnaText(id) { var s = S.dna.filter(function (x) { return x.id === id; })[0]; return s ? s.texto : ''; }

  var ICON = {
    home: '<path d="M3 10.5 12 3l9 7.5V20a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H4.5A1.5 1.5 0 0 1 3 20z"/>',
    kanban: '<rect x="3" y="3" width="5" height="18" rx="1.5"/><rect x="10" y="3" width="5" height="12" rx="1.5"/><rect x="17" y="3" width="4" height="8" rx="1.5"/>',
    google: '<path d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.6z"/><path d="M12 22c2.7 0 5-.9 6.8-2.4l-3.3-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.8v2.7A10 10 0 0 0 12 22z"/><path d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.8a10 10 0 0 0 0 8.8z"/><path d="M12 5.9c1.5 0 2.9.5 4 1.5l3-3A10 10 0 0 0 2.8 7.6l3.4 2.7C7 7.7 9.3 5.9 12 5.9z"/>',
    calendar: '<rect x="3" y="4.5" width="18" height="17" rx="2.5"/><path d="M16 2.5v4M8 2.5v4M3 10h18"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    more: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
    zap: '<path d="M13 2 3 14h9l-1 8 10-12h-9z"/>',
    tag: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01"/>',
    bookmark: '<path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
    chart: '<path d="M12 20V10M18 20V4M6 20v-4"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    book: '<path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2zM22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>',
    flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
    gear: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
    phone: '<rect x="5" y="2" width="14" height="20" rx="2.5"/><path d="M12 18h.01"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    spark: '<path d="M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4z"/>',
    up: '<path d="M18 15l-6-6-6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
    trash: '<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
    play: '<path d="M6 4l14 8-14 8z"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    prompter: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4M6 8h12M6 12h8"/>',
    share: '<path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13"/>',
    brief: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
    money: '<path d="M12 1v22M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    cheia: '<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/>',
    busca: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    gotas: '<path d="m2 22 1-1h3l9-9"/><path d="M3 21v-3l9-9"/><path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z"/>',
    pastamais: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 10.5v5M9.5 13h5"/>',
    folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
    dots: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
    camera: '<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.3-4L3 9.5M3 4v5.5h5.5M4 13a8 8 0 0 0 14.3 4l2.7-2.5M21 20v-5.5h-5.5"/>',
    clip: '<path d="M21.4 11.1 12.2 20.3a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/>',
    printer: '<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
    users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'
  };
  function icon(name) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[name] || '') + '</svg>';
  }

  /* ================================================================== */
  /* API                                                                 */
  /* ================================================================== */
  function refreshNonce() {
    return fetch(CFG.nonceUrl, { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.success) { CFG.nonce = j.data.nonce; return true; } return false; })
      .catch(function () { return false; });
  }

  function api(method, path, body, retried) {
    var headers = { 'X-WP-Nonce': CFG.nonce, 'Accept': 'application/json' };
    var opts = { method: method === 'GET' ? 'GET' : 'POST', headers: headers, credentials: 'same-origin' };
    if (method === 'PUT' || method === 'DELETE') headers['X-HTTP-Method-Override'] = method;
    if (body !== undefined) { headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    var qi = path.indexOf('?');
    var url = qi < 0 ? CFG.api + path : CFG.api + path.slice(0, qi) + (CFG.api.indexOf('?') >= 0 ? '&' : '?') + path.slice(qi + 1);
    return fetch(url, opts).catch(function () {
      throw new Error('Sem conexão com a internet. Tente de novo quando estiver online.');
    }).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if ((res.status === 401 || res.status === 403) && !retried) {
          return refreshNonce().then(function (ok) {
            if (ok) return api(method, path, body, true);
            location.reload();
            throw new Error('Sua sessão expirou. Entre novamente.');
          });
        }
        if (!res.ok) throw new Error((data && data.message) || ('Erro ' + res.status));
        return data;
      });
    });
  }

  var ENT = { conteudos: 'conteudos', referencias: 'referencias', ganchos: 'ganchos', pautas: 'pautas', datas: 'datas' };
  function saveItem(entity, item) {
    var payload = clone(item);
    delete payload.created_at; delete payload.updated_at;
    Object.keys(payload).forEach(function (k) { if (k.charAt(0) === '_') delete payload[k]; });
    var p = item.id ? api('PUT', entity + '/' + item.id, payload) : api('POST', entity, payload);
    return p.then(function (saved) {
      var list = S[entity];
      var idx = -1;
      for (var i = 0; i < list.length; i++) { if (list[i].id === saved.id) { idx = i; break; } }
      if (idx >= 0) list[idx] = saved; else list.unshift(saved);
      return saved;
    });
  }
  function deleteItem(entity, id) {
    return api('DELETE', entity + '/' + id).then(function () {
      S[entity] = S[entity].filter(function (x) { return x.id !== +id; });
    });
  }

  /* ================================================================== */
  /* Toast / sheet                                                       */
  /* ================================================================== */
  function toast(msg, isErr) {
    var box = $('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
    box.innerHTML = ''; // uma mensagem por vez
    var t = document.createElement('div');
    t.className = 'toast' + (isErr ? ' err' : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(function () { t.remove(); }, isErr ? 5000 : 2600);
  }
  function fail(e) { toast(e && e.message ? e.message : 'Algo deu errado.', true); }

  var sheetOnClose = null;
  function openSheet(title, body, foot, onClose) {
    closeSheet();
    var ov = document.createElement('div');
    ov.className = 'overlay';
    ov.innerHTML = '<div class="sheet" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="sheet-head"><h2>' + esc(title) + '</h2><button class="btn btn-ghost btn-icon" data-act="close-sheet" aria-label="Fechar">' + icon('x') + '</button></div>' +
      '<div class="sheet-body">' + body + '</div>' + (foot ? '<div class="sheet-foot">' + foot + '</div>' : '') + '</div>';
    ov.addEventListener('click', function (e) { if (e.target === ov) closeSheet(); });
    document.body.appendChild(ov);
    soLeitura(ov);
    document.body.style.overflow = 'hidden';
    sheetOnClose = onClose || null;
    var first = $('.sheet-body input, .sheet-body textarea, .sheet-body select', ov);
    if (first && window.matchMedia('(pointer: fine)').matches) first.focus();
    return ov;
  }
  function closeSheet() {
    var ov = $('.overlay');
    if (ov) ov.remove();
    document.body.style.overflow = '';
    if (sheetOnClose) { var f = sheetOnClose; sheetOnClose = null; f(); }
  }

  // Grava só a lista, coluna ou cor alterada (o servidor junta com o que outra pessoa mudou nesse meio tempo).
  // antes: como estava na tela antes da mudança.
  function salvarCustom(grupo, chave, novo, antes, mais) {
    var g = function (v) { var o = {}, x = {}; x[chave] = v; o[grupo] = x; return o; };
    return api('POST', 'settings', Object.assign({ custom_patch: g(novo), custom_base: g(antes) }, mais || {})).then(function (st) { S.settings = st; return st; });
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(function () { toast('Copiado!'); }, function () { fallbackCopy(text); });
    }
    fallbackCopy(text);
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copiado!'); } catch (e) { toast('Não foi possível copiar.', true); }
    ta.remove();
  }
  function download(name, content, type) {
    var blob = new Blob([content], { type: type || 'text/plain;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ================================================================== */
  /* Regras de negócio                                                   */
  /* ================================================================== */
  function hasMetrics(c) {
    var m = c.metricas || {};
    return Object.keys(m).some(function (p) {
      var o = m[p] || {};
      return Object.keys(o).some(function (k) { return num(o[k]) > 0; });
    });
  }
  function metricTotals(c, plat) {
    var m = c.metricas || {};
    var t = {};
    METRICAS.forEach(function (k) { t[k[0]] = 0; });
    Object.keys(m).forEach(function (p) {
      if (plat && p !== plat) return;
      var o = m[p] || {};
      METRICAS.forEach(function (k) { t[k[0]] += num(o[k[0]]); });
    });
    t.interacoes = t.curtidas + t.comentarios + t.compartilhamentos + t.salvamentos;
    t.engajamento = t.visualizacoes ? 100 * t.interacoes / t.visualizacoes : 0;
    return t;
  }

  /** Próxima ocorrência de uma data de oportunidade (mes 0 = todo mês). */
  function nextOccurrence(d, from) {
    from = from || new Date(new Date().toDateString());
    var dia = +d.dia || 1, mes = +d.mes || 0, ano = +d.ano || 0;
    var cand;
    if (ano) {
      cand = new Date(ano, Math.max(0, mes - 1), dia);
      return cand >= from ? cand : null;
    }
    if (!mes) {
      cand = new Date(from.getFullYear(), from.getMonth(), dia);
      if (cand < from) cand = new Date(from.getFullYear(), from.getMonth() + 1, dia);
      return cand;
    }
    cand = new Date(from.getFullYear(), mes - 1, dia);
    if (cand < from) cand = new Date(from.getFullYear() + 1, mes - 1, dia);
    return cand;
  }
  function datasNoMes(year, month) {
    var out = [];
    S.datas.forEach(function (d) {
      var dia = +d.dia, mes = +d.mes, ano = +d.ano;
      if (ano && ano !== year) return;
      if (mes && mes - 1 !== month) return;
      var last = new Date(year, month + 1, 0).getDate();
      out.push({ data: iso(new Date(year, month, Math.min(dia, last))), item: d });
    });
    return out;
  }

  function sortByDate(list, dir) {
    return list.slice().sort(function (a, b) {
      var da = a.data_planejada || '', db = b.data_planejada || '';
      if (da === db) return (b.id - a.id);
      if (!da) return 1;
      if (!db) return -1;
      return dir === 'asc' ? (da < db ? -1 : 1) : (da < db ? 1 : -1);
    });
  }

  function newConteudo(over) {
    return Object.assign({
      id: 0, titulo: '', etapa: 'Ideia', data_planejada: '', horario: '', plataformas: [], formatos: [],
      linha_editorial: '', objetivos: [], referencia_url: '', gancho: '', roteiro: '', cta: '', legenda: '', hashtags: '',
      observacoes: '', link_publicado: '', metricas: {}, checklist: {}, ordem: 0
    }, over || {});
  }

  /* ================================================================== */
  /* Formulários (ligação de campos ao rascunho)                         */
  /* ================================================================== */
  function getPath(obj, path) {
    return path.split('.').reduce(function (o, k) { return o == null ? undefined : o[k]; }, obj);
  }
  function setPath(obj, path, val) {
    var keys = path.split('.');
    var o = obj;
    for (var i = 0; i < keys.length - 1; i++) {
      var cur = o[keys[i]], nextNum = /^\d+$/.test(keys[i + 1]);
      if (cur == null || typeof cur !== 'object' || (Array.isArray(cur) && !nextNum)) o[keys[i]] = Array.isArray(cur) && !nextNum ? Object.assign({}, cur) : (cur && typeof cur === 'object' ? cur : {});
      o = o[keys[i]];
    }
    o[keys[keys.length - 1]] = val;
  }
  function inputField(label, path, type, opts) {
    opts = opts || {};
    var v = getPath(UI.draft, path);
    v = v == null ? '' : v;
    var id = 'f-' + path.replace(/\W/g, '-');
    var attrs = 'id="' + id + '" data-bind="' + esc(path) + '"' + (type === 'number' ? ' data-type="number" inputmode="numeric" min="0"' : '') +
      (opts.placeholder ? ' placeholder="' + esc(opts.placeholder) + '"' : '') + (opts.max ? ' data-max="' + opts.max + '"' : '');
    var control;
    if (type === 'textarea') {
      control = '<textarea ' + attrs + (opts.tall ? ' class="tall"' : '') + (opts.rows ? ' rows="' + opts.rows + '"' : '') + '>' + esc(v) + '</textarea>';
    } else if (type === 'select') {
      control = '<select ' + attrs + '>' + (opts.empty !== false ? '<option value="">' + esc(opts.empty || '—') + '</option>' : '') +
        opts.options.map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>';
    } else {
      control = '<input type="' + type + '" ' + attrs + ' value="' + esc(v) + '">';
    }
    var counter = opts.max ? '<div class="counter" data-counter="' + esc(path) + '">' + String(v).length + ' / ' + opts.max + '</div>' : '';
    counter += fieldLinks(type, v);
    return '<div class="field' + (opts.full ? ' full' : '') + '">' + (label ? '<label for="' + id + '">' + esc(label) + '</label>' : '') + control + counter +
      (opts.help ? '<div class="help">' + opts.help + '</div>' : '') + '</div>';
  }
  function toggles(label, path, options, single, colorMap, labelMap) {
    var cur = getPath(UI.draft, path);
    var html = options.map(function (o) {
      var on = single ? cur === o : arr(cur).indexOf(o) >= 0;
      return '<button type="button" class="toggle" aria-pressed="' + on + '" data-act="toggle" data-bind="' + esc(path) + '" data-val="' + esc(o) + '"' + (single ? ' data-single="1"' : '') + '>' + esc(labelMap && labelMap[o] ? labelMap[o] : o) + '</button>';
    }).join('');
    return '<div class="field full"><span class="field-label">' + esc(label) + '</span><div class="chips">' + html + '</div></div>';
  }

  function markDirty() {
    if (UI.draftKey && UI.draftKey.charAt(0) === '~') return;
    UI.dirty = true;
    if (UI.draftKey && UI.draftKey.indexOf('c:') === 0) { scheduleAutosave(); return; }
    var st = $('.savebar .status');
    if (st) st.textContent = 'Alterações não salvas';
  }

  document.addEventListener('input', function (e) {
    var el = e.target;
    var path = el.getAttribute && el.getAttribute('data-bind');
    if (!path || !UI.draft) return;
    var v = el.value;
    if (el.getAttribute('data-type') === 'number') v = v === '' ? '' : num(v);
    setPath(UI.draft, path, v);
    markDirty();
    var c = $('[data-counter="' + path + '"]');
    if (c) {
      var max = +el.getAttribute('data-max');
      c.textContent = String(el.value).length + ' / ' + max;
      c.classList.toggle('over', String(el.value).length > max);
    }
    if (el.classList.contains('title-input')) autoGrow(el);
    if (el.hasAttribute('data-live')) liveUpdate(el.getAttribute('data-live'));
  });
  /* Filtros: data-filter="grupo.chave" guarda em UI[grupo][chave] e redesenha mantendo o foco. */
  var filterTimer = null;
  function onFilter(el) {
    var p = el.getAttribute('data-filter').split('.');
    UI[p[0]][p[1]] = el.type === 'checkbox' ? el.checked : el.value;
    var sel = '[data-filter="' + el.getAttribute('data-filter') + '"]';
    var start = el.selectionStart, end = el.selectionEnd, focused = document.activeElement === el;
    renderView();
    var again = $(sel);
    if (again && focused) {
      again.focus();
      try { again.setSelectionRange(start, end); } catch (err) { /* select */ }
    }
  }
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-filter')) return;
    clearTimeout(filterTimer);
    if (el.tagName === 'SELECT' || el.type === 'checkbox') { onFilter(el); return; }
    filterTimer = setTimeout(function () { onFilter(el); }, 180);
  });

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-bind') && el.hasAttribute('data-rerender')) renderView();
  });

  function autoGrow(el) { el.style.height = 'auto'; el.style.height = el.scrollHeight + 'px'; }

  /* ================================================================== */
  /* Navegação                                                           */
  /* ================================================================== */
  // Início = menu principal de todos os módulos. Cada módulo tem poucas páginas.
  var MODULOS = [
    { k: 'marketing', t: 'Marketing', i: 'zap', pages: [
      { k: 'marketing', t: 'Visão geral', i: 'chart' },
      { k: 'conteudos', t: 'Conteúdos', i: 'kanban' },
      { k: 'biblioteca', t: 'Biblioteca', i: 'bookmark' }
    ] },
    { k: 'financeiro', t: 'Financeiro', i: 'money', pages: [
      { k: 'financeiro', t: 'Painel financeiro', i: 'chart' },
      { k: 'lancamentos', t: 'Lançamentos', i: 'list' },
      { k: 'aportes', t: 'Aportes e retiradas', i: 'users' },
      { k: 'investimentos', t: 'Investimentos', i: 'brief' }
    ] },
    { k: 'comercial', t: 'Comercial', i: 'brief', pages: [
      { k: 'crm', t: 'CRM', i: 'users' },
      { k: 'agendamentos', t: 'Reuniões', i: 'calendar' },
      { k: 'script', t: 'Script', i: 'file' }
    ] },
    { k: 'escritorio', t: 'Setores', i: 'folder', pages: [
      { k: 'tarefas', t: 'Central de tarefas', i: 'check' },
      { k: 'processos/fiscal', t: 'Fiscal e Tributário', i: 'folder' },
      { k: 'processos/dp', t: 'Departamento Pessoal', i: 'folder' },
      { k: 'processos/contabil', t: 'Contábil', i: 'folder' },
      { k: 'processos/societario', t: 'Societário', i: 'folder' },
      { k: 'processos/escritorio', t: 'Escritório', i: 'folder' }
    ] }
  ];
  // No alto do menu, sem título de grupo.
  var MENU_TOPO = CLI ? [] : [['inicio', 'home'], ['agenda', 'calendar'], ['clientes', 'brief'], ['equipe', 'users']];
  function topoNome(k) { return NOMES[k] || PAGES[k][0]; }
  // Área do cliente: só Financeiro e Documentos.
  if (CLI) MODULOS = [MODULOS[1], { k: 'documentos', t: 'Documentos', i: 'folder', pages: [{ k: 'documentos', t: 'Documentos', i: 'folder' }] }];
  var SOON = [];
  var ROUTE_PARENT = { extrato: 'lancamentos', conteudo: 'conteudos' };
  // Endereços antigos continuam funcionando.
  var ALIASES = {
    painel: '#/inicio', fluxo: '#/conteudos?v=quadro', calendario: '#/conteudos?v=calendario', roteiros: '#/conteudo/novo?roteiro=1',
    ganchos: '#/biblioteca?f=ganchos', referencias: '#/biblioteca?f=referencias', estudos: '#/biblioteca?f=referencias',
    metricas: '#/marketing', dna: '#/config?s=dna', compromissos: '#/processos/escritorio', datas: '#/agenda', precificacao: '#/financeiro', documento: '#/lancamentos', referencia: '#/biblioteca?f=referencias', estudo: '#/biblioteca?f=referencias'
  };
  if (CLI) ALIASES = { inicio: CLI.fin ? '#/financeiro' : '#/documentos', precificacao: '#/financeiro', documento: '#/lancamentos' };

  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var q = {};
    var qi = h.indexOf('?');
    if (qi >= 0) {
      h.slice(qi + 1).split('&').forEach(function (kv) {
        var p = kv.split('=');
        if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent((p[1] || '').replace(/\+/g, ' '));
      });
      h = h.slice(0, qi);
    }
    var parts = h.split('/').filter(Boolean);
    return { name: parts[0] || 'inicio', id: parts[1] || null, q: q, raw: location.hash };
  }
  function navAtivo(r) { var s = r.name === 'processos' && setorDaRota(r.id); return s ? 'processos/' + s : ROUTE_PARENT[r.name] || r.name; }
  function go(hash) { location.hash = hash; }

  window.addEventListener('hashchange', function () {
    if (UI.skipHash) { UI.skipHash = false; return; }
    if (UI.dirty && UI.draftKey && UI.draftKey.indexOf('c:') === 0) autoSave(); // conteúdo: salva sozinho, nunca perde o texto
    else if (UI.dirty && !confirm('Você tem alterações não salvas. Deseja sair sem salvar?')) {
      UI.skipHash = true;
      location.hash = UI.lastHash;
      return;
    }
    UI.dirty = false;
    UI.draftKey = null;
    UI.draft = null;
    closeSheet();
    render(true);
  });
  window.addEventListener('beforeunload', function (e) {
    if (UI.dirty && UI.draftKey && UI.draftKey.indexOf('c:') === 0) { autoSave(); return; } // cópia fica guardada no aparelho
    if (UI.dirty) { e.preventDefault(); e.returnValue = ''; }
  });

  // O que cada pessoa da equipe pode ver (a gerente vê tudo).
  var PAGE_MOD = { agenda: 'agenda', marketing: 'marketing', conteudos: 'marketing', conteudo: 'marketing', biblioteca: 'marketing', referencia: 'marketing', estudo: 'marketing',
    financeiro: 'financeiro', lancamentos: 'financeiro', aportes: 'financeiro', investimentos: 'financeiro', extrato: 'financeiro', documento: 'financeiro', crm: 'crm', script: 'crm', agendamentos: 'agendamentos', comercial: 'crm', compromissos: 'compromissos',
    'processos/fiscal': 'setor:fiscal', 'processos/dp': 'setor:dp', 'processos/contabil': 'setor:contabil', 'processos/societario': 'setor:societario', 'processos/escritorio': 'compromissos' };
  function podeVer(k) {
    if (CLI) return k === 'documentos' ? CLI.docs : k === 'instalar' ? !LEITURA : !!CLI.fin && PAGE_MOD[k] === 'financeiro';
    if (k === 'documentos') return false;
    if (k === 'clientes') return !!CFG.gerente || arr(CFG.acesso).some(function (m) { return m.indexOf('cli:') === 0; });
    if (CFG.acesso === 'tudo' || k === 'inicio' || k === 'instalar') return true;
    if (k === 'config' || k === 'equipe' || k === 'crm-admin') return !!CFG.gerente;
    if (k === 'processos' || k === 'tarefas') return arr(CFG.acesso).some(function (m) { return m.indexOf('setor:') === 0 || m === 'compromissos'; });
    return arr(CFG.acesso).indexOf(PAGE_MOD[k] || k) >= 0;
  }
  function navItem(k, t, i, active, extra) {
    if (!podeVer(k)) return '';
    return '<a class="nav-item" href="#/' + k + '"' + (active === k ? ' aria-current="page"' : '') + '>' + icon(i) + '<span>' + esc(t) + '</span>' + (extra || '') + '</a>';
  }
  /** Documentos que o outro lado colocou e ninguém baixou ainda. */
  function navNovos(k) {
    var n = k === 'clientes' ? S.clientes.reduce(function (a, c) { return a + num(c.novos); }, 0) : k === 'documentos' ? S.documentos.filter(docNovo).length : 0;
    return n ? '<span class="count count-novo">' + n + '</span>' : '';
  }
  function sidebarHTML(active) {
    var html = '<button class="btn btn-ghost btn-icon menu-guardar" data-act="menu-lado" aria-label="Guardar menu" title="Guardar menu (página inteira)">' + icon('back') + '</button>' +
      '<div class="brand"><div class="brand-mark" role="img" aria-label="Logo"></div><div class="brand-name">' + esc(CFG.marca || 'Recontar') + '<small>' + esc(CLI ? CLI.nome : NOMES.subtitulo) + '</small></div></div>';
    MENU_TOPO.forEach(function (p) { html += navItem(p[0], topoNome(p[0]), p[1], active, navNovos(p[0])); });
    MODULOS.forEach(function (m) {
      var itens = m.pages.map(function (p) { return navItem(p.k, p.t, p.i, active, p.k === 'conteudos' ? '<span class="count">' + S.conteudos.length + '</span>' : navNovos(p.k)); }).join('');
      if (itens) html += '<div class="nav-label">' + esc(m.t) + '</div>' + itens;
    });
    if (SOON.length) html += '<div class="nav-label">Outros módulos</div>';
    SOON.forEach(function (n) { html += '<span class="nav-item nav-soon" title="Em breve">' + icon(n.i) + '<span>' + esc(n.t) + '</span><em>em breve</em></span>'; });
    html += '<div class="spacer"></div>';
    html += navItem('config', 'Configurações', 'gear', active);
    if (CLI && !LEITURA) html += navItem('instalar', 'Instalar no celular', 'phone', active);
    html += '<a class="nav-item" href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + '<span>Sair</span></a>';
    return html;
  }
  function tabbarHTML(active) {
    var u = uiCfg();
    var pg = function (k) { return [k, PAGES[k][0], PAGES[k][1]]; };
    var tabs = u.plus === 'nenhum' ? [pg(u.tabs[0]), pg(u.tabs[1]), pg(u.tabs[2]), pg(u.tabs[3]), ['__more']] : [pg(u.tabs[0]), pg(u.tabs[1]), ['__new'], pg(u.tabs[2]), ['__more']];
    tabs = tabs.filter(function (t) { return t[0].indexOf('__') === 0 || podeVer(t[0]); });
    var main = tabs.map(function (t) { return t[0]; });
    return tabs.map(function (t) {
      if (t[0] === '__new') return plusTab();
      if (t[0] === '__more') return '<button class="tab" data-act="more"' + (main.indexOf(active) < 0 ? ' aria-current="page"' : '') + '>' + icon('more') + '<span>Menu</span></button>';
      return '<a class="tab" href="#/' + t[0] + '"' + (active === t[0] ? ' aria-current="page"' : '') + '>' + icon(t[2]) + '<span>' + t[1] + '</span>' + navNovos(t[0]) + '</a>';
    }).join('');
  }
  function openMore() {
    var tile = function (k, t, i) { return podeVer(k) ? '<a href="#/' + k + '" data-act="close-sheet-nav">' + icon(i) + '<span>' + esc(t) + '</span></a>' : ''; };
    var html = (CLI ? '' : '<div class="menu-grid" style="margin-bottom:18px">' + MENU_TOPO.map(function (p) { return tile(p[0], topoNome(p[0]), p[1]); }).join('') + '</div>') + MODULOS.map(function (m) {
      var t = m.pages.map(function (p) { return tile(p.k, p.t, p.i); }).join('');
      return t ? '<h3 style="margin:20px 0 10px">' + esc(m.t) + '</h3><div class="menu-grid">' + t + '</div>' : '';
    }).join('') +
      (!SOON.length ? '' : '<h3 style="margin:20px 0 10px">Outros módulos</h3><div class="menu-grid">' + SOON.map(function (n) {
        return '<span class="soon-tile" aria-disabled="true">' + icon(n.i) + '<span>' + esc(n.t) + '</span><em>em breve</em></span>';
      }).join('') + '</div>') +
      '<h3 style="margin:20px 0 10px">App</h3><div class="menu-grid">' + tile('config', 'Configurações', 'gear') + tile('instalar', 'Instalar', 'phone') +
      '<a href="' + esc(CFG.logoutUrl) + '">' + icon('logout') + '<span>Sair</span></a></div>';
    openSheet('Menu', html);
  }

  var VIEWS = {};
  var currentView = null;

  function render(navigated) {
    if (!S.loaded) return;
    var r = parseHash();
    UI.route = r;
    if (ALIASES[r.name]) {
      var target = ALIASES[r.name];
      if (r.name === 'documento') UI.docAbrir = true; // o documento abre por cima dos lançamentos
      if (r.name === 'referencia' && +r.id) target += '&n=' + r.id;
      UI.skipHash = true;
      location.replace(target + (r.q.tema ? '&titulo=' + encodeURIComponent(r.q.tema) : ''));
      r = parseHash();
      UI.route = r;
    }
    UI.lastHash = location.hash || '#/inicio';
    var view = VIEWS[r.name] || VIEWS.inicio;
    var chave = r.name === 'processos' && r.id ? 'processos/' + setorDaRota(r.id) : r.name;
    if (!podeVer(chave)) view = function () { return { title: 'Sem acesso', body: '<div class="empty card"><p>Esta parte não foi liberada para você. Fale com a gerente.</p></div>' }; };
    var active = navAtivo(r);
    if (!VIEWS[r.name]) active = 'inicio';
    var app = $('#app');
    if (!$('.shell', app)) {
      app.innerHTML = '<div class="shell"><nav class="sidebar" aria-label="Menu principal"></nav><div class="main">' +
        '<header class="topbar"><button class="btn btn-ghost btn-icon menu-abrir" data-act="menu-lado" aria-label="Mostrar menu" title="Mostrar menu">' + icon('menu') + '</button><a class="btn btn-ghost btn-icon back" href="#/inicio" aria-label="Voltar">' + icon('back') + '</a><h1></h1><div class="btn-row actions"></div></header>' +
        '<main class="content" id="content"></main></div><nav class="tabbar" aria-label="Navegação"></nav></div>';
    }
    $('.sidebar').innerHTML = sidebarHTML(active);
    $('.tabbar').innerHTML = tabbarHTML(active);
    currentView = view;
    renderView(navigated);
  }

  function renderView(navigated) {
    var r = UI.route;
    var y = window.scrollY;
    var nbA = nbOnde(), out = currentView(r) || {};
    var ttl = (NOMES_CUSTOM[r.name] && !r.id) ? NOMES_CUSTOM[r.name] : out.title;
    $('.topbar h1').textContent = ttl || '';
    document.title = (ttl ? ttl + ' · ' : '') + (CFG.marca || 'Recontar');
    $('.topbar .actions').innerHTML = out.actions || '';
    var back = $('.topbar .back');
    back.setAttribute('href', out.back || '#/inicio');
    back.hidden = !out.back;
    var c = $('#content');
    c.className = 'content' + (out.wide ? ' wide' : '');
    c.innerHTML = faixaCliente() + (out.body || '');
    soLeitura($('.topbar .actions')); soLeitura(c); cartoes(c);
    if (out.mount) out.mount(c);
    crmHost(out.crm || false);
    $all('.title-input', c).forEach(autoGrow);
    $all('.setor-abas [aria-pressed=true]', c).forEach(function (b) { var n = b.closest('.setor-abas'), x = b.getBoundingClientRect(), y = n.getBoundingClientRect(); n.scrollLeft += x.left - y.left - (y.width - x.width) / 2; });
    window.scrollTo(0, nbVolta(nbA) || !navigated ? y : 0);
    if (UI.docAbrir) { UI.docAbrir = false; docJanela(); } else docPinta();
  }

  window.addEventListener('scroll', function () {
    var tb = $('.topbar');
    if (tb) tb.classList.toggle('scrolled', window.scrollY > 4);
  }, { passive: true });

  /* ================================================================== */
  /* Ações (delegação de cliques)                                         */
  /* ================================================================== */
  var ACT = {};
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });

  ACT['close-sheet'] = function () { closeSheet(); };
  /** Guardar / mostrar o menu lateral (computador). Fica lembrado neste aparelho. */
  function menuLado(fechado) { document.documentElement.classList.toggle('menu-guardado', fechado); try { localStorage.setItem('rcg-menu', fechado ? '0' : '1'); } catch (e) { /* modo privado */ } }
  try { if (localStorage.getItem('rcg-menu') === '0') document.documentElement.classList.add('menu-guardado'); } catch (e) { /* ok */ }
  ACT['menu-lado'] = function () { menuLado(!document.documentElement.classList.contains('menu-guardado')); };
  ACT['close-sheet-nav'] = function (el) { var h = el.getAttribute('href'); closeSheet(); go(h); };
  ACT.more = function () { openMore(); };
  ACT.go = function (el) { go(el.getAttribute('data-href')); };
  ACT.toggle = function (el) {
    if (!UI.draft) return;
    var path = el.getAttribute('data-bind');
    var val = el.getAttribute('data-val');
    if (el.hasAttribute('data-single')) {
      setPath(UI.draft, path, getPath(UI.draft, path) === val ? '' : val);
    } else {
      var a = arr(getPath(UI.draft, path)).slice();
      var i = a.indexOf(val);
      if (i >= 0) a.splice(i, 1); else a.push(val);
      setPath(UI.draft, path, a);
    }
    markDirty();
    renderView();
  };
  ACT.copy = function (el) { copyText(el.getAttribute('data-text') || ''); };

  /* ================================================================== */
  /* Painel                                                              */
  /* ================================================================== */
  function igChip(c) { return c.ig_tipo === 'teste' && arr(c.plataformas).indexOf('INSTAGRAM') >= 0 ? chip('Reels de teste', 'orange') : ''; }
  function contentRow(c) {
    var d = parseISO(c.data_planejada);
    var badge = d ? '<div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div>' : '<div class="date-badge"><b>–</b><span>s/ data</span></div>';
    return '<a class="row" href="#/conteudo/' + c.id + '">' + badge + '<div class="grow"><div class="title">' + esc(c.titulo || 'Sem título') + '</div><div class="meta">' +
      etapaChip(c.etapa || 'Ideia') + platChips(c.plataformas) + perfChips(c.perfis) + igChip(c) + arr(c.formatos).slice(0, 1).map(function (f) { return chip(f, FORMATO_COR[f]); }).join('') +
      '</div></div></a>';
  }

  function barRow(label, value, total, target, color) {
    var p = pct(value, total);
    return '<div class="bar-row"><div class="bar-top"><span>' + esc(label) + '</span><b>' + fmtPct(p) + (target != null ? ' <span class="muted small">/ meta ' + target + '%</span>' : '') + '</b></div>' +
      '<div class="bar-track"><span style="width:' + Math.min(100, p) + '%;background:var(--c-' + (color || 'gray') + '-fg)"></span>' + (target != null ? '<i style="left:' + target + '%"></i>' : '') + '</div></div>';
  }

  VIEWS.painel = function () {
    var hoje = new Date(new Date().toDateString());
    var hojeISO = iso(hoje);
    var ws = weekStart(hoje), we = addDays(ws, 6);
    var wsI = iso(ws), weI = iso(we);
    var C = S.conteudos;
    var semana = C.filter(function (c) { return c.data_planejada >= wsI && c.data_planejada <= weI; });
    var meta = +S.settings.meta_semanal || 3;
    var producao = C.filter(function (c) { return emProducao(c); });
    var ideias = C.filter(ehIdeia);
    var prontos = C.filter(function (c) { return c.etapa === 'Pronto'; });
    var proxI = iso(addDays(hoje, 14));
    var proximos = sortByDate(C.filter(function (c) { return c.etapa !== 'Postado' && c.data_planejada >= hojeISO && c.data_planejada <= proxI; }), 'asc');

    // Alertas inteligentes
    var alerts = [];
    var prox7 = C.filter(function (c) { return c.data_planejada >= hojeISO && c.data_planejada <= iso(addDays(hoje, 7)); });
    if (!prox7.length) alerts.push(['warn', '', 'Nenhum post agendado para os próximos 7 dias.', 'Consistência é o que mais pesa no alcance. Leve 2 conteúdos até Pronto e marque o dia de postar.', '#/fluxo', 'Ver ideias']);
    var parados = C.filter(function (c) { return ['Ideia', 'Postado'].indexOf(c.etapa || 'Ideia') < 0 && c.updated_at && daysBetween(new Date(c.updated_at.replace(' ', 'T')), new Date()) > 14; });
    if (parados.length) alerts.push(['warn', '', parados.length + ' conteúdo(s) parados há mais de 14 dias.', 'Grave em lote: separe 1 manhã para gravar tudo que está em Roteiro.', '#/fluxo', 'Ver fluxo']);
    var postados = C.filter(function (c) { return c.etapa === 'Postado'; });
    var semMetrica = postados.filter(function (c) { return !hasMetrics(c); });
    if (postados.length && semMetrica.length / postados.length > 0.5) alerts.push(['info', '', semMetrica.length + ' de ' + postados.length + ' posts sem métricas registradas.', 'Sem números não dá para saber qual formato vence. Registre visualizações e salvamentos após 7 dias.', '#/metricas', 'Registrar']);
    var recentes = sortByDate(postados, 'desc').slice(0, 20);
    var usados = {};
    recentes.forEach(function (c) { arr(c.objetivos).forEach(function (o) { usados[o] = (usados[o] || 0) + 1; }); });
    var esquecidos = ['Captação de Lead', 'Salvamento', 'Engajamento'].filter(function (o) { return !usados[o]; });
    if (esquecidos.length && recentes.length >= 5) alerts.push(['info', '', 'Nos últimos ' + recentes.length + ' posts você não usou: ' + esquecidos.join(', ') + '.', 'Um post de Captação de Lead por semana (ex.: “comenta MEI que eu te mando a planilha”) transforma seguidores em contatos.', '#/conteudo/novo', 'Novo conteúdo']);
    var platUso = {};
    C.forEach(function (c) { arr(c.plataformas).forEach(function (p) { platUso[p] = (platUso[p] || 0) + 1; }); });
    if (!platUso.YOUTUBE && C.length > 10) alerts.push(['info', '▶', 'Você ainda não publica no YouTube.', 'Seus Reels falados podem virar YouTube Shorts sem esforço extra — e o YouTube é muito buscado para temas como IR e MEI.', null, null]);

    // Equilíbrio editorial
    var base = sortByDate(C.filter(function (c) { return c.linha_editorial; }), 'desc').slice(0, 30);
    var mix = S.settings.mix || {};
    var linhaCount = {};
    base.forEach(function (c) { linhaCount[c.linha_editorial] = (linhaCount[c.linha_editorial] || 0) + 1; });
    var fmtCount = {};
    var baseF = sortByDate(C, 'desc').slice(0, 40);
    baseF.forEach(function (c) { arr(c.formatos).forEach(function (f) { fmtCount[f] = (fmtCount[f] || 0) + 1; }); });
    var fmtTotal = Object.keys(fmtCount).reduce(function (a, k) { return a + fmtCount[k]; }, 0);


    var nome = CFG.userName ? ', ' + CFG.userName : '';
    var hojeG = arr(S.agenda).filter(function (g) { return g.data === hojeISO; });
    var dataLonga = hoje.getDate() + ' de ' + MESES[hoje.getMonth()];
    var body = '<div class="hero"><div><h2>Marketing</h2><p>' + semana.length + ' de ' + meta + ' conteúdos planejados nesta semana · ' + esc(dataLonga) + '</p></div>' +
      '<div class="btn-row"><a class="btn" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a></div></div>';

    var naEt = function (l, e) { return l.filter(function (c) { return (c.etapa || 'Ideia') === e; }).length; }, rot = naEt(ideias, 'Roteiro'), gra = naEt(producao, 'Gravação'), semDia = prontos.filter(function (c) { return !c.data_planejada; }).length;
    var quad = function (cor, t, l, sub, alerta) { return '<a class="mk-n ' + cor + '" href="#/conteudos?v=quadro"><span>' + t + '</span><strong>' + l.length + '</strong><small' + (alerta ? ' class="alerta"' : '') + '>' + sub + '</small></a>'; };
    body += '<div class="grid section mk-tres">' + quad('a', 'Ideias', ideias, rot + ' em roteiro') + quad('c', 'Em produção', producao, gra + ' para gravar') + quad('d', 'Pronto', prontos, semDia ? semDia + ' sem data' : prontos.length ? 'todos com data' : 'nenhum', semDia) + '</div>';

    body += '<div class="grid grid-2 section">';
    body += '<section class="card"><div class="card-head">' + titIr('Próximos 14 dias', '#/conteudos?v=calendario') + '</div>' +
      (proximos.length ? '<div class="list">' + proximos.slice(0, 7).map(contentRow).join('') + '</div>' :
        '<div class="empty"><div class="big"></div><p>Nada agendado ainda.</p><a class="btn btn-primary btn-sm" href="#/fluxo">Escolher uma ideia</a></div>') + '</section>';
    body += '<section class="card"><div class="card-head"><h2>Atenção</h2></div>' +
      (alerts.length ? alerts.map(function (a) {
        return '<' + (a[4] ? 'a href="' + a[4] + '"' : 'div') + ' class="alert ' + a[0] + '"><span class="ico">' + a[1] + '</span><div class="grow"><b>' + esc(a[2]) + '</b><div class="small">' + esc(a[3]) + '</div></div>' + (a[4] ? icon('next') + '</a>' : '</div>');
      }).join('') : '<div class="alert good"><span class="ico"></span><div class="grow"><b>Tudo em dia!</b><div class="small">Calendário com conteúdo, métricas registradas e objetivos variados.</div></div></div>') + '</section>';
    body += '</div>';

    body += '<div class="grid grid-3 section">';
    body += '<section class="card"><div class="card-head"><h2>Equilíbrio editorial</h2><span class="tiny muted">últimos ' + base.length + '</span></div><div class="bars">' +
      LINHAS.map(function (l) { return barRow(l, linhaCount[l] || 0, base.length, mix[l] != null ? mix[l] : null, LINHA_COR[l]); }).join('') +
      '</div><p class="tiny muted" style="margin-top:12px">O traço mostra a meta definida em Configurações.</p></section>';
    body += '<section class="card"><div class="card-head"><h2>Formatos mais usados</h2><span class="tiny muted">últimos ' + baseF.length + '</span></div><div class="bars">' +
      (fmtTotal ? Object.keys(fmtCount).sort(function (a, b) { return fmtCount[b] - fmtCount[a]; }).slice(0, 5).map(function (f) { return barRow(f, fmtCount[f], fmtTotal, null, FORMATO_COR[f]); }).join('') : '<p class="muted">Sem dados ainda.</p>') +
      '</div></section>';
    body += '</div>';

    return { title: 'Painel', body: body };
  };

  function statCard(label, value, hint, progress) {
    return '<div class="card stat"><div class="label">' + esc(label) + '</div><div class="value">' + value + '</div>' + (hint ? '<div class="hint">' + esc(hint) + '</div>' : '') +
      (progress != null ? '<div class="progress"><span style="width:' + progress + '%"></span></div>' : '') + '</div>';
  }

  ACT['from-data'] = function (el) {
    var d = byId(S.datas, el.getAttribute('data-id'));
    if (!d) return;
    var when = nextOccurrence(d);
    go('#/conteudo/novo?titulo=' + encodeURIComponent(d.ideia || d.titulo));
  };

  /* ================================================================== */
  /* Fluxo de produção (kanban)                                          */
  /* ================================================================== */
  function matchBusca(c, q) {
    if (!q) return true;
    q = slugify(q);
    return slugify([c.titulo, c.gancho, c.roteiro, c.legenda, c.observacoes].join(' ')).indexOf(q) >= 0;
  }

  VIEWS.fluxo = function () {
    var list = filteredConteudos(true);
    var cols = ETAPAS.map(function (et) {
      var items = list.filter(function (c) { return (c.etapa || 'Ideia') === et; });
      items = et === 'Postado' ? sortByDate(items, 'desc') : sortByDate(items, 'asc');
      var total = items.length;
      var limited = et === 'Postado' && !UI.showAllPosted ? items.slice(0, 8) : items;
      return '<section class="col" data-etapa="' + esc(et) + '"><div class="col-head">' + etapaChip(et, true) + '<span class="count">' + total + '</span>' +
        '<a class="btn btn-ghost btn-icon btn-sm" href="#/conteudo/novo?etapa=' + encodeURIComponent(et) + '" aria-label="Novo em ' + esc(et) + '" style="margin-left:auto">' + icon('plus') + '</a></div>' +
        '<div class="col-body">' + limited.map(function (c) {
          return '<article class="kcard" data-id="' + c.id + '" tabindex="0">' +
            '<div class="t">' + esc(c.titulo || 'Sem título') + '</div>' +
            '<div class="m">' + platChips(c.plataformas) + perfChips(c.perfis) + igChip(c) + arr(c.formatos).slice(0, 1).map(function (f) { return chip(f, FORMATO_COR[f]); }).join('') + '</div>' +
            (et === 'Pronto' ? '<div class="kdate" data-kag="' + c.id + '"><span class="kdate-t">Postar em</span><div class="kdate-in"><input type="date" data-kdate="' + c.id + '" value="' + esc(c.data_planejada || '') + '" aria-label="Dia da postagem">' +
              '<input type="time" data-ktime="' + c.id + '" value="' + esc(/^\d{2}:\d{2}$/.test(c.horario || '') ? c.horario : '') + '" aria-label="Horário da postagem"></div>' +
              '<span class="tiny muted">' + (c.data_planejada && /^\d{2}:\d{2}$/.test(c.horario || '') ? 'Vai para ' + esc(etapaNome('Postado')) + ' sozinho em ' + fmtDateShort(c.data_planejada) + ' às ' + esc(c.horario) : 'Escolha o dia e o horário: no horário ele vai para ' + esc(etapaNome('Postado')) + ' sozinho.') + '</span></div>' : '') +
            (et === 'Postado' && c.data_planejada ? '<div class="foot"><span class="d">Postado ' + fmtDateShort(c.data_planejada) + '</span></div>' : '') + '</article>';
        }).join('') +
        (total > limited.length ? '<button class="btn btn-sm btn-ghost board-more" data-act="all-posted">Ver todos (' + total + ')</button>' : '') +
        (!total ? '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>' : '') +
        '</div></section>';
    }).join('');

    var toolbar = contentToolbar(true);
    return {
      title: 'Fluxo de produção', wide: true,
      actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a>',
      body: toolbar + '<div class="board">' + cols + '</div>',
      mount: mountBoard
    };
  };

  function mountBoard(root) {
    var fine = window.matchMedia('(pointer: fine)').matches;
    touchDrag(root);
    $all('.kcard', root).forEach(function (card) {
      card.addEventListener('click', function (e) {
        if (e.target.closest('[data-act], .kdate') || Date.now() < touchDragUntil) return;
        go('#/conteudo/' + card.getAttribute('data-id'));
      });
      card.addEventListener('keydown', function (e) { if (e.key === 'Enter') go('#/conteudo/' + card.getAttribute('data-id')); });
      if (!fine) return;
      card.setAttribute('draggable', 'true');
      card.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('text/plain', card.getAttribute('data-id'));
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });
      card.addEventListener('dragend', function () { card.classList.remove('dragging'); });
    });
    if (!fine) return;
    $all('.col', root).forEach(function (col) {
      col.addEventListener('dragover', function (e) { e.preventDefault(); col.classList.add('drop'); });
      col.addEventListener('dragleave', function (e) { if (!col.contains(e.relatedTarget)) col.classList.remove('drop'); });
      col.addEventListener('drop', function (e) {
        e.preventDefault();
        col.classList.remove('drop');
        moveTo(e.dataTransfer.getData('text/plain'), col.getAttribute('data-etapa'));
      });
    });
  }

  /** Data da postagem direto no cartão (etapa Pronto). Vai para a agenda de marketing. */
  document.addEventListener('change', function (e) {
    var el = e.target;
    var id = el.getAttribute && (el.getAttribute('data-kdate') || el.getAttribute('data-ktime'));
    if (!id) return;
    var c = byId(S.conteudos, id), box = el.closest('.kdate');
    if (!c || !box) return;
    var dia = ($('[data-kdate]', box) || {}).value || '', hora = ($('[data-ktime]', box) || {}).value || '';
    api('PUT', 'conteudos/' + c.id, { data_planejada: dia, horario: hora }).then(function (saved) {
      Object.assign(c, saved);
      if (!dia) toast('Data removida.');
      else if (!hora) toast('Dia marcado. Agora escolha o horário da postagem.');
      else toast('Postagem marcada para ' + fmtDate(dia) + ' às ' + hora + (S.google && S.google.configured ? '. Já está no Google Agenda.' : '.') + ' No horário ele vai para ' + etapaNome('Postado') + ' sozinho.');
      if (dia && hora && (dia + ' ' + hora) <= (todayISO() + ' ' + pad(new Date().getHours()) + ':' + pad(new Date().getMinutes()))) syncSoon();
      renderView();
    }, fail);
  });
  /** Horário já passou: pede ao servidor para mover para Postado agora. */
  function syncSoon() { setTimeout(function () { sync(true); }, 300); }
  /**
   * Arrastar no celular: segure o cartão (meio segundo) e arraste até outra coluna.
   * Perto das bordas o quadro rola sozinho. Toque rápido abre o post; deslizar rola o quadro.
   */
  var touchDragUntil = 0;
  function touchDrag(root, soltar) {
    soltar = soltar || moveTo;
    var board = $('.board', root);
    if (!board || !('ontouchstart' in window)) return;
    var timer = null, drag = null, sx = 0, sy = 0, lx = 0, ly = 0, raf = null;
    function colAt(x) { // vale a coluna que está embaixo do dedo na horizontal, mesmo soltando abaixo do último cartão
      return $all('.col', board).filter(function (c) { var r = c.getBoundingClientRect(); return x >= r.left - 6 && x <= r.right + 6; })[0] || null;
    }
    function start(card) {
      var r = card.getBoundingClientRect();
      var ghost = card.cloneNode(true);
      ghost.className = 'kcard kghost';
      ghost.style.width = r.width + 'px';
      document.body.appendChild(ghost);
      drag = { card: card, ghost: ghost, dx: sx - r.left, dy: sy - r.top, col: null };
      card.classList.add('dragging');
      board.style.scrollSnapType = 'none';
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) { /* ok */ } }
      move(sx, sy); loop();
    }
    function move(x, y) {
      lx = x; ly = y;
      drag.ghost.style.transform = 'translate(' + (x - drag.dx) + 'px,' + (y - drag.dy) + 'px) rotate(2deg)';
      var c = colAt(x);
      if (c !== drag.col) { if (drag.col) drag.col.classList.remove('drop'); drag.col = c; if (c) c.classList.add('drop'); }
    }
    function loop() {
      if (!drag) return;
      var edge = 48, sp = 14;
      if (lx < edge) board.scrollLeft -= sp; else if (lx > window.innerWidth - edge) board.scrollLeft += sp;
      if (ly < 90) window.scrollBy(0, -10); else if (ly > window.innerHeight - 110) window.scrollBy(0, 10);
      move(lx, ly);
      raf = requestAnimationFrame(loop);
    }
    function end(cancel) {
      clearTimeout(timer); timer = null;
      if (!drag) return;
      cancelAnimationFrame(raf);
      var d = drag; drag = null;
      d.ghost.remove(); d.card.classList.remove('dragging');
      if (d.col) d.col.classList.remove('drop');
      board.style.scrollSnapType = '';
      touchDragUntil = Date.now() + 500; // não abre o post ao soltar
      if (!cancel && d.col) soltar(d.card.getAttribute('data-id'), d.col.getAttribute('data-etapa'));
    }
    board.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      var card = e.target.closest('.kcard');
      if (!card || e.target.closest('[data-act], .kdate, input, button, a')) return;
      sx = lx = e.touches[0].clientX; sy = ly = e.touches[0].clientY;
      clearTimeout(timer);
      timer = setTimeout(function () { timer = null; start(card); }, 450);
    }, { passive: true });
    board.addEventListener('touchmove', function (e) {
      var t = e.touches[0];
      if (!drag) {
        if (timer && (Math.abs(t.clientX - sx) > 10 || Math.abs(t.clientY - sy) > 10)) { clearTimeout(timer); timer = null; }
        return;
      }
      e.preventDefault();
      move(t.clientX, t.clientY);
    }, { passive: false });
    board.addEventListener('touchend', function () { end(false); });
    board.addEventListener('touchcancel', function () { end(true); });
    board.addEventListener('contextmenu', function (e) { if (drag || e.target.closest('.kcard')) e.preventDefault(); });
  }

  function moveTo(id, etapa) {
    var c = byId(S.conteudos, id);
    if (!c || c.etapa === etapa) return;
    var prev = c.etapa;
    c.etapa = etapa;
    renderView();
    api('PUT', 'conteudos/' + c.id, { etapa: etapa, agora_local: agoraLocal() }).then(function (saved) {
      Object.assign(c, saved);
      if (prev === 'Postado' || etapa === 'Postado') gInvalidate();
      toast('Movido para ' + etapaNome(etapa) + (prev === 'Postado' ? '. O evento e o lembrete saíram da agenda.' : '') + (etapa === 'Postado' ? ' Lembrete criado para ' + fmtDate(iso(addDays(parseISO(saved.postado_em || todayISO()), 7))) + ': registrar os resultados.' : ''));
    }).catch(function (e) { c.etapa = prev; renderView(); fail(e); });
  }

  ACT['all-posted'] = function () { UI.showAllPosted = true; renderView(); };

  /* ================================================================== */
  /* Calendário                                                          */
  /* ================================================================== */
  VIEWS.calendario = function () {
    var now = new Date();
    if (!UI.calMonth) UI.calMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    var y = UI.calMonth.getFullYear(), m = UI.calMonth.getMonth();
    var first = new Date(y, m, 1);
    var start = weekStart(first);
    var todayI = todayISO();
    var byDay = {};
    // mesma regra da agenda: só Pronto (com data) e Postado
    S.conteudos.forEach(function (c) { if (c.data_planejada && (c.etapa === 'Pronto' || c.etapa === 'Postado')) (byDay[c.data_planejada] = byDay[c.data_planejada] || []).push(c); });
    var fiscal = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      var d = new Date(y, mm, 1);
      datasNoMes(d.getFullYear(), d.getMonth()).forEach(function (x) { (fiscal[x.data] = fiscal[x.data] || []).push(x.item); });
    });
    var gcal = {};
    [m - 1, m, m + 1].forEach(function (mm) { gMonth(y, mm).filter(isMarketing).forEach(function (g) { (gcal[g.data] = gcal[g.data] || []).push(g); }); });
    if (!UI.calSel) UI.calSel = todayI;

    var cells = DIAS_CURTO.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = addDays(start, i);
      if (i >= 35 && d.getMonth() !== m) break;
      var k = iso(d);
      var evs = byDay[k] || [];
      var fs = fiscal[k] || [];
      var gs = gcal[k] || [];
      var cls = 'day' + (d.getMonth() !== m ? ' out' : '') + (k === todayI ? ' today' : '') + (k === UI.calSel ? ' sel' : '');
      var inner = '<span class="num">' + d.getDate() + '</span>';
      evs.slice(0, 3).forEach(function (c) {
        var col = PLAT_COR[arr(c.plataformas)[0]] || ETAPA_COR[c.etapa] || 'gray';
        inner += '<span class="ev g" style="--ev:' + corVar(col) + '" title="' + esc(c.titulo) + '">' + (c.horario ? '<b>' + esc(c.horario) + '</b> ' : '') + esc(c.titulo || 'Sem título') + '</span>';
      });
      fs.slice(0, 1).forEach(function (f) { inner += '<span class="ev fiscal c-' + (isFiscal(f) ? 'red' : 'orange') + '" title="' + esc(f.titulo) + '">' + esc(f.titulo) + '</span>'; });
      gs.slice(0, Math.max(0, 3 - evs.length)).forEach(function (g) { inner += gChip(g); });
      var extra = evs.length + gs.length - Math.min(3, evs.length) - Math.max(0, Math.min(gs.length, 3 - evs.length));
      if (extra > 0) inner += '<span class="more">+' + extra + '</span>';
      var dots = evs.slice(0, 4).map(function (c) { var col = PLAT_COR[arr(c.plataformas)[0]] || ETAPA_COR[c.etapa] || 'gray'; return '<i style="color:' + corVar(col) + '"></i>'; }).join('') +
        (fs.length ? '<i style="color:var(--c-orange-fg);opacity:.5"></i>' : '') + (gs.length ? '<i style="color:var(--muted)"></i>' : '');
      inner += '<span class="dots">' + dots + '</span>';
      cells += '<button class="' + cls + '" data-act="cal-day" data-d="' + k + '" aria-label="' + d.getDate() + ' de ' + MESES[d.getMonth()] + ', ' + evs.length + ' conteúdos, ' + gs.length + ' compromissos">' + inner + '</button>';
    }

    var sel = UI.calSel;
    var selEvs = sortByDate(byDay[sel] || [], 'asc');
    var selF = fiscal[sel] || [];
    var selG = gcal[sel] || [];
    var sd = parseISO(sel);
    var dayPanel = '<section class="card day-card"><div class="card-head"><h2>' + esc(dayTitle(sel)) + '</h2>' +
      '<a class="linkbtn-add" href="#/conteudo/novo">+ Conteúdo</a></div>' +
      selF.map(function (f) { return dataCard(f, true); }).join('') +
      (selEvs.length ? '<div class="list">' + selEvs.map(contentRow).join('') + '</div>' : (selF.length ? '' : '<p class="muted">Nenhum conteúdo neste dia.</p>')) +
      (selG.length ? '<div class="field-label" style="margin:14px 0 4px">Agenda de marketing</div><div class="list">' + selG.map(gEventRow).join('') + '</div>' : '') +
      (gEditable().length ? '<button class="linkbtn-add" style="margin-top:10px" data-act="ev-new" data-d="' + sel + '">+ Evento na agenda</button>' : '') + '</section>';

    var semData = S.conteudos.filter(function (c) { return c.etapa === 'Pronto' && !c.data_planejada; }).length;
    var head = '<div class="cal-head"><button class="btn btn-ghost btn-icon" data-act="cal-nav" data-n="-1" aria-label="Mês anterior">' + icon('back') + '</button>' +
      '<h2>' + MESES[m] + ' ' + y + '</h2>' +
      '<button class="btn btn-sm" data-act="cal-today">Hoje</button><button class="btn btn-ghost btn-icon" data-act="cal-nav" data-n="1" aria-label="Próximo mês">' + icon('next') + '</button></div>';
    var legend = '<div class="chips" style="margin-top:10px">' + PLATAFORMAS.map(function (p) { return chip(PLAT_NOME[p], PLAT_COR[p], true); }).join('') + chip('Data estratégica', 'orange', true) +
      chip('Prazo fiscal', 'red', true) +
      (gOn() && S.google.marketing_id ? '<span class="chip" style="background:color-mix(in srgb,' + esc((gCal(S.google.marketing_id) || {}).cor || '#F6BF26') + ' 22%,transparent)">' + esc((gCal(S.google.marketing_id) || {}).nome || 'Agenda de marketing') + '</span>' : ' <a class="small" href="#/agenda">Conectar Google Agenda</a>') +
      (semData ? ' <a class="small" href="#/conteudos?v=quadro" style="margin-left:auto">' + semData + ' pronto(s) sem dia de postar →</a>' : '') + '</div>';
    return { title: 'Calendário editorial', actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo</a>', body: '<div class="agenda-wrap cal-layout"><div>' + head + '<div class="cal">' + cells + '</div>' + legend + '</div><aside>' + dayPanel + '</aside></div>' };
  };
  ACT['cal-nav'] = function (el) { UI.calMonth = new Date(UI.calMonth.getFullYear(), UI.calMonth.getMonth() + (+el.getAttribute('data-n')), 1); renderView(); };
  ACT['cal-today'] = function () { var n = new Date(); UI.calMonth = new Date(n.getFullYear(), n.getMonth(), 1); UI.calSel = todayISO(); renderView(); };
  ACT['cal-day'] = function (el) {
    UI.calSel = el.getAttribute('data-d');
    var d = parseISO(UI.calSel);
    if (d.getMonth() !== UI.calMonth.getMonth()) UI.calMonth = new Date(d.getFullYear(), d.getMonth(), 1);
    renderView();
    var panel = $('#content .section');
    if (panel && window.matchMedia('(max-width: 700px)').matches) panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /* ================================================================== */
  /* Lista de conteúdos                                                   */
  /* ================================================================== */
  function filteredConteudos(board) {
    var f = UI.f, hojeI = todayISO();
    var list = S.conteudos.filter(function (c) {
      if (!board && f.etapa && c.etapa !== f.etapa) return false;
      if (f.perfil === '__sem' && arr(c.perfis).length) return false;
      if (f.perfil && f.perfil !== '__sem' && arr(c.perfis).indexOf(f.perfil) < 0) return false;
      if (f.plataforma && arr(c.plataformas).indexOf(f.plataforma) < 0) return false;
      if (f.linha && c.linha_editorial !== f.linha) return false;
      if (f.formato && arr(c.formatos).indexOf(f.formato) < 0) return false;
      if (f.data === 'sem' && c.data_planejada) return false;
      if (f.data === 'hoje' && c.data_planejada !== hojeI) return false;
      if (f.data === 'dia' && f.dia && c.data_planejada !== f.dia) return false;
      if (f.data === 'mes' && f.mes && String(c.data_planejada || '').slice(0, 7) !== f.mes) return false;
      if (f.ig && (arr(c.plataformas).indexOf('INSTAGRAM') < 0 || (c.ig_tipo || 'normal') !== f.ig)) return false;
      if (f.data === 'com' && !c.data_planejada) return false;
      if (f.data === 'futuras' && !(c.data_planejada >= hojeI)) return false;
      if (f.data === 'passadas' && !(c.data_planejada && c.data_planejada < hojeI)) return false;
      return matchBusca(c, f.busca);
    });
    if (f.ordem === 'titulo') return list.sort(function (a, b) { return (a.titulo || '').localeCompare(b.titulo || '', 'pt-BR'); });
    if (f.ordem === 'manual') {
      var ord = arr(S.settings.custom && S.settings.custom.ordem_conteudos), pos = function (c) { var i = ord.indexOf(c.id); return i < 0 ? 1e9 : i; };
      return sortByDate(list, 'desc').sort(function (a, b) { return pos(a) - pos(b); });
    }
    return sortByDate(list, f.ordem === 'data_asc' ? 'asc' : 'desc');
  }
  /** Filtro por mês: '' = todos, 'sem' = sem data, 'YYYY-MM'. */
  function mesOk(c, mes) {
    if (!mes) return true;
    if (mes === 'sem') return !c.data_planejada;
    return String(c.data_planejada || '').slice(0, 7) === mes;
  }
  function mesSelect(path, cur) {
    var n = new Date(), opts = [];
    for (var i = -3; i <= 6; i++) { var d = new Date(n.getFullYear(), n.getMonth() + i, 1); opts.push(d.getFullYear() + '-' + pad(d.getMonth() + 1)); }
    S.conteudos.forEach(function (c) { var k = String(c.data_planejada || '').slice(0, 7); if (k && opts.indexOf(k) < 0) opts.push(k); });
    opts.sort();
    var label = function (k) { var p = k.split('-'); return MESES[+p[1] - 1].charAt(0).toUpperCase() + MESES[+p[1] - 1].slice(1) + ' ' + p[0]; };
    return '<select data-filter="' + path + '" aria-label="Mês"><option value="">Todos os meses</option>' +
      opts.map(function (k) { return '<option value="' + k + '"' + (cur === k ? ' selected' : '') + '>' + label(k) + '</option>'; }).join('') +
      '<option value="sem"' + (cur === 'sem' ? ' selected' : '') + '>Sem data</option></select>';
  }
  function sel(path, options, cur, all, labels) {
    return '<select data-filter="' + path + '">' + '<option value="">' + esc(all) + '</option>' + options.map(function (o) {
      return '<option value="' + esc(o) + '"' + (cur === o ? ' selected' : '') + '>' + esc(labels && labels[o] ? labels[o] : o) + '</option>';
    }).join('') + '</select>';
  }

  VIEWS.conteudos = function (r) {
    if (r.q.data && UI.f._fromQ !== r.raw) { UI.f.data = r.q.data; UI.f._fromQ = r.raw; }
    var list = filteredConteudos();
    var f = UI.f;
    var toolbar = contentToolbar(false);
    return listBody(list, toolbar);
  };
  /** Filtros iguais no Quadro e na Lista (ficam valendo nas duas). */
  function contentToolbar(board) {
    var f = UI.f;
    var perfOpts = [['', 'Perfis']].concat(PERFIS.map(function (p) { return [p, p]; })).concat([['__sem', 'Sem perfil']]);
    var nAtivos = ['plataforma', 'perfil', 'data', 'ig', 'linha', 'formato'].filter(function (k) { return f[k]; }).length + (!board && f.etapa ? 1 : 0);
    return '<div class="toolbar"><input class="search" type="search" placeholder="Buscar conteúdo…" data-filter="f.busca" value="' + esc(f.busca) + '">' +
      (board ? '' : sel('f.etapa', ETAPAS, f.etapa, 'Todas as etapas', ETAPA_NOME)) + sel('f.plataforma', PLATAFORMAS, f.plataforma, 'Plataformas', PLAT_NOME) +
      '<select data-filter="f.perfil" aria-label="Perfil do Instagram">' + perfOpts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + ((f.perfil || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>' +
      '<select data-filter="f.data" aria-label="Data">' + [['', 'Qualquer data'], ['hoje', 'Hoje'], ['mes', 'Por mês'], ['dia', 'Dia específico'], ['sem', 'Sem data']].map(function (o) { return '<option value="' + o[0] + '"' + (f.data === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      (f.data === 'mes' ? mesSelect('f.mes', f.mes).replace('<option value="">Todos os meses</option>', '<option value="">Escolha o mês</option>').replace(/<option value="sem"[^>]*>Sem data<\/option>/, '') : '') +
      (f.data === 'dia' ? '<input type="date" data-filter="f.dia" value="' + esc(f.dia || todayISO()) + '" aria-label="Dia" style="width:auto">' : '') +
      '<select data-filter="f.ig" aria-label="Instagram">' + [['', 'Instagram: todos'], ['normal', 'Postado normal'], ['teste', 'Reels de teste']].map(function (o) { return '<option value="' + o[0] + '"' + ((f.ig || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      sel('f.linha', LINHAS, f.linha, 'Linhas editoriais') + sel('f.formato', FORMATOS, f.formato, 'Formatos') +
      (board ? '' : '<select data-filter="f.ordem">' + [['data_desc', 'Mais recentes'], ['data_asc', 'Mais antigos'], ['titulo', 'A–Z'], ['manual', 'Minha ordem (arrastar)']].map(function (o) { return '<option value="' + o[0] + '"' + (f.ordem === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>') +
      (nAtivos ? '<button class="btn btn-sm btn-ghost" data-act="f-limpar">Limpar filtros (' + nAtivos + ')</button>' : '') + '</div>';
  }
  ACT['f-perfil'] = function (el) { UI.f.perfil = el.getAttribute('data-v'); renderView(); };
  ACT['f-limpar'] = function () { ['busca', 'etapa', 'plataforma', 'perfil', 'data', 'mes', 'dia', 'ig', 'linha', 'formato'].forEach(function (k) { UI.f[k] = ''; }); renderView(); };
  function listBody(list, toolbar) {
    var dd = function (c, lista, k, multi) { return '<td>' + ddBtn(lista, c[k], multi, 'data-ent="conteudos" data-id="' + c.id + '" data-k="' + k + '"') + '</td>'; };
    var CEL = {
      titulo: function (c) { return '<td><b>' + esc(trunc(c.titulo || 'Sem título', 90)) + '</b></td>'; },
      etapa: function (c) { return '<td>' + ddBtn('ct.etapa', c.etapa || 'Ideia', false, 'data-ent="conteudos" data-id="' + c.id + '" data-k="etapa"') + '</td>'; },
      data: function (c) { return '<td class="num">' + (c.data_planejada ? fmtDate(c.data_planejada) + '<div class="tiny muted">' + weekday(c.data_planejada) + '</div>' : '<span class="muted">—</span>') + '</td>'; },
      plataformas: function (c) { return dd(c, 'ct.plataformas', 'plataformas', true); },
      formato: function (c) { return dd(c, 'ct.formatos', 'formatos', true); },
      linha: function (c) { return dd(c, 'ct.linha_editorial', 'linha_editorial'); },
      objetivos: function (c) { return dd(c, 'ct.objetivos', 'objetivos', true); }
    };
    var cols = tabCols('conteudos', [{ k: 'titulo', t: 'Título' }, { k: 'etapa', t: 'Etapa' }, { k: 'data', t: 'Data' }, { k: 'plataformas', t: 'Plataformas' }, { k: 'formato', t: 'Formato' }, { k: 'linha', t: 'Linha' }, { k: 'objetivos', t: 'Objetivos' }]);
    // Em "Minha ordem", as linhas se arrastam; tocar numa linha abre o conteúdo aqui mesmo.
    var manual = UI.f.ordem === 'manual';
    var table = '<div class="table-wrap hide-mobile"><table><thead><tr data-sort="tab:conteudos" data-sort-axis="x">' + tabHead('conteudos', cols) + '</tr></thead><tbody' + (manual ? ' data-sort="ct-ordem"' : '') + '>' +
      list.map(function (c) {
        return '<tr data-act="ct-abrir" data-id="' + c.id + '"' + (manual ? ' data-sort-item' : '') + '>' + cols.map(function (col) { return col.extra ? tabExtra('conteudos', c, col) : CEL[col.k](c); }).join('') + '<td></td></tr>';
      }).join('') + '</tbody></table></div>';
    var mobile = '<div class="card hide-desktop" style="padding:4px 12px"><div class="list"' + (manual ? ' data-sort="ct-ordem"' : '') + '>' + list.map(function (c) {
      return contentRow(c).replace('<a class="row" href="#/conteudo/' + c.id + '"', '<a class="row" href="#/conteudo/' + c.id + '" data-act="ct-abrir" data-id="' + c.id + '"' + (manual ? ' data-sort-item' : ''));
    }).join('') + '</div></div>';
    var empty = '<div class="empty"><div class="big"></div><p>Nenhum conteúdo encontrado com esses filtros.</p></div>';
    return {
      title: 'Conteúdos',
      actions: '<button class="btn hide-mobile" data-act="export-csv">' + icon('download') + 'Exportar CSV</button><a class="btn btn-primary" href="#/conteudo/novo">' + icon('plus') + '<span class="hide-mobile">Novo</span></a>',
      body: toolbar + '<p class="small muted">' + list.length + ' de ' + S.conteudos.length + ' conteúdos</p>' + (list.length ? table + mobile : empty)
    };
  }
  document.addEventListener('click', function (e) {
    var i = e.target && e.target.matches && e.target.matches('[data-kdate], [data-ktime]') ? e.target : null;
    if (i && i.showPicker) { try { i.showPicker(); } catch (err) { /* iPhone abre sozinho */ } }
  });

  /* Conteúdo aberto numa janela na própria página (como os compromissos). O editor completo continua em "Abrir completo". */
  function ctForm() {
    var d = UI.draft;
    var dd = function (label, lista, k, multi) { return '<div class="field"><span class="field-label">' + label + '</span>' + ddBtn(lista, d[k], multi, 'data-draft="' + k + '"') + '</div>'; };
    var extras = tabCols('conteudos', TAB_DEFS.conteudos || []).filter(function (c) { return c.extra; }).map(function (c) {
      return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.conteudos.' + c.k, (d.extras || {})[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>';
    }).join('');
    return '<div class="btn-row" style="margin-bottom:12px"><button class="btn btn-sm" data-act="ct-dup">' + icon('copy') + 'Duplicar</button></div>' +
      '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true }) +
      dd('Etapa', 'ct.etapa', 'etapa') + inputField('Data', 'data_planejada', 'date') + inputField('Horário', 'horario', 'time') +
      dd('Plataformas', 'ct.plataformas', 'plataformas', true) + dd('Perfis', 'ct.perfis', 'perfis', true) + dd('Formato', 'ct.formatos', 'formatos', true) +
      dd('Linha editorial', 'ct.linha_editorial', 'linha_editorial') + dd('Objetivos', 'ct.objetivos', 'objetivos', true) + extras +
      cbxCampo('gancho', 'Gancho', 'Escolher ou escrever') + caixa('observacoes', 'Observações') + '</div>';
  }
  ACT['ct-abrir'] = function (el) {
    var c = byId(S.conteudos, el.getAttribute('data-id'));
    if (!c) return;
    UI.draft = clone(c); UI.draftKey = '~ct';
    openSheet(c.titulo || 'Conteúdo', ctForm(),
      '<button class="btn btn-danger" data-act="ct-del" style="margin-right:auto">Excluir</button><a class="btn" href="#/conteudo/' + c.id + '" data-act="close-sheet-nav">' + icon('ext') + 'Abrir completo</a>' +
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ct-save">Salvar</button>', function () { UI.draft = null; UI.draftKey = null; });
    caixasMount($('.overlay'));
  };
  ACT['ct-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Escreva o título.', true); return; }
    el.disabled = true;
    saveItem('conteudos', d).then(function () { gInvalidate(); closeSheet(); toast('Conteúdo salvo.'); renderView(); }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ct-dup'] = function () {
    var d = clone(UI.draft);
    d.id = 0; d.titulo = (d.titulo || 'Conteúdo') + ' (cópia)'; d.etapa = 'Ideia'; d.metricas = {}; d.checklist = {}; d.link_publicado = ''; delete d.gcal_id;
    saveItem('conteudos', d).then(function () { closeSheet(); toast('Duplicado.'); renderView(); }, fail);
  };
  ACT['ct-del'] = function () {
    var d = UI.draft;
    if (!d || !confirm('Excluir este conteúdo?')) return;
    deleteItem('conteudos', d.id).then(function () { gInvalidate(); closeSheet(); toast('Conteúdo excluído.'); renderView(); }, fail);
  };
  SORT['ct-ordem'] = function (de, para, box) {
    var vis = [].map.call(box.querySelectorAll('[data-sort-item]'), function (r) { return +r.getAttribute('data-id'); });
    var resto = arr(S.settings.custom && S.settings.custom.ordem_conteudos).filter(function (id) { return vis.indexOf(id) < 0; });
    var ordem = vis.concat(resto).slice(0, 200); // shortcut: as configurações guardam até 200 itens por lista; acima disso os mais antigos voltam a ir pela data
    api('POST', 'settings', { custom_patch: { ordem_conteudos: ordem } }).then(function (st) { S.settings = st; toast('Ordem salva.'); renderView(); }, fail);
  };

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

    var top = '<div class="ed-top"><div class="ed-stage">' + edEtapa(et) + '</div>' + (et === 'Postado' && d.postado_em ? '<span class="tiny muted">' + fmtDate(d.postado_em) + '</span>' : '') + '</div>';
    // Como um documento, um embaixo do outro, em qualquer etapa (antes: abas Planejamento / Roteiro / Resultados).
    var inner = '<section class="card" id="sec-plan"><h2 style="margin-bottom:12px">Planejamento</h2>' + editorPlan(d) + '</section>' +
      '<section class="card section" id="sec-roteiro"><h2 style="margin-bottom:12px">Roteiro</h2>' +
      editorRoteiro(d) + '</section>' +
      '<section class="card section" id="sec-legenda"><h2 style="margin-bottom:12px">Legenda e hashtags</h2>' + editorLegenda(d) + '</section>' +
      (temResult ? '<section class="card section" id="sec-result"><h2 style="margin-bottom:12px">Resultados</h2>' + resultReminder(d) + editorResult(d) + '</section>' : '');

    var body = '<div class="editor"><div>' + top +
      '<textarea class="title-input" rows="1" data-bind="titulo" placeholder="Título do conteúdo" aria-label="Título">' + esc(d.titulo) + '</textarea>' +
      inner +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : (isNew ? 'Novo conteúdo' : 'Salvo')) + '</span>' +
      '<button class="btn" data-act="back-flow">Fechar</button><button class="btn btn-primary" data-act="save-content">Salvar</button></div>' +
      '</div></div>';

    // Links antigos (?tab=roteiro, ?tab=result) levam direto à parte certa do documento.
    var ir = r.q.tab === 'result' ? 'sec-result' : (r.q.tab === 'roteiro' || r.q.tab === 'legenda' || r.q.sec === 'roteiro' || r.q.roteiro === '1') ? 'sec-' + (r.q.tab === 'legenda' ? 'legenda' : 'roteiro') : '';
    return { title: isNew ? 'Novo conteúdo' : 'Conteúdo', back: '#/conteudos?v=quadro', body: body,
      // Depois do desenho (o app volta a rolagem ao lugar antigo ao redesenhar), por isso o setTimeout.
      mount: function (root) {
        caixasMount(root);
        var alvo = ir && UI._edIr !== r.raw ? ir : (UI.scrollTo ? 'sec-' + UI.scrollTo : '');
        UI._edIr = r.raw; UI.scrollTo = null;
        var el = alvo && $('#' + alvo, root);
        if (el) setTimeout(function () { el.scrollIntoView({ block: 'start' }); }, 30);
      },
      actions: '<a class="btn btn-icon" href="#/conteudo/novo" aria-label="Novo conteúdo" title="Novo conteúdo">' + icon('plus') + '</a>' + (isNew ? '' : '<button class="btn btn-icon" data-act="del-content" aria-label="Excluir" title="Excluir">' + icon('trash') + '</button>') };
  };

  /** Ideia: ao começar a escrever o roteiro, o post vai sozinho para a etapa Roteiro. */
  function ideiaParaRoteiro() {
    var d = UI.draft;
    if (!d || (d.etapa || 'Ideia') !== 'Ideia' || !(String(d.gancho || '').trim() || String(d.roteiro || '').trim() || String(d.cta || '').trim())) return false;
    d.etapa = 'Roteiro';
    var st = $('.ed-stage');
    if (st) st.innerHTML = edEtapa('Roteiro');
    toast('Movido para ' + etapaNome('Roteiro') + ' no fluxo de produção ');
    scheduleAutosave();
    return true;
  }
  var ideiaTimer = null, ideiaPend = false;
  function flushIdeia() { if (ideiaPend) { ideiaPend = false; clearTimeout(ideiaTimer); ideiaParaRoteiro(); } }
  document.addEventListener('input', function (e) {
    var b = e.target && e.target.getAttribute && e.target.getAttribute('data-bind');
    if (b) ideiaAgenda(b);
  });
  function ideiaAgenda(k) {
    if (['gancho', 'roteiro', 'cta'].indexOf(k) < 0 || !UI.draftKey || UI.draftKey.indexOf('c:') !== 0) return;
    clearTimeout(ideiaTimer);
    ideiaPend = true;
    ideiaTimer = setTimeout(function () { ideiaPend = false; ideiaParaRoteiro(); }, 600);
  }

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
  /** A etapa é um menu: tocar escolhe qualquer uma. */
  function edEtapa(et) { return ddBtn('ct.etapa', et, false, 'data-alvo="etapa" data-id="0" data-k="etapa" data-cheio="1" aria-label="Etapa"'); }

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
  function refIr() { var a = $('.ref-ir'), u = UI.draft && UI.draft.referencia_url; if (a) { a.hidden = !u; a.setAttribute('href', u || '#'); } }
  function editorPlan(d) {
    return camposTela('conteudos.plano', CP_PLANO, d, function (k) { return 'data-draft="' + k + '"'; }) + '<div class="plan-obs">' + caixa('observacoes', 'Observações') + '</div>';
  }

  function editorRoteiro(d) {
    return '<div class="form-grid">' + cbxCampo('gancho', 'Gancho', 'Escolher ou escrever') + caixa('roteiro', 'Roteiro') + cbxCampo('cta', 'Chamada para ação', 'Escolher ou escrever') + '</div>';
  }

  function editorLegenda(d) {
    return '<div class="form-grid">' + caixa('legenda', 'Legenda') + caixa('hashtags', 'Hashtags', hashMenu()) + '</div>';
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
  var TEXT_FIELDS = ['titulo', 'gancho', 'roteiro', 'cta', 'legenda', 'hashtags', 'observacoes', 'referencia_url', 'link_publicado', 'data_planejada', 'horario', 'plataformas', 'perfis', 'formatos', 'linha_editorial', 'objetivos', 'ig_tipo', 'metricas', 'etapa', 'extras'];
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

  /* ================================================================== */
  /* Métricas                                                            */
  /* ================================================================== */
  VIEWS.metricas = function () {
    var f = UI.mf;
    var hoje = new Date(new Date().toDateString());
    var desde = f.periodo === 'todos' ? '' : iso(addDays(hoje, -(+f.periodo)));
    var postados = S.conteudos.filter(function (c) { return (c.etapa === 'Postado' || hasMetrics(c)) && (!desde || (c.data_planejada && c.data_planejada >= desde)); });
    var comM = postados.filter(function (c) { return hasMetrics(c) && (!f.plataforma || (c.metricas && c.metricas[f.plataforma])); });
    var rows = comM.map(function (c) { return { c: c, t: metricTotals(c, f.plataforma) }; });
    var tot = { visualizacoes: 0, salvamentos: 0, compartilhamentos: 0, leads: 0, seguidores: 0, interacoes: 0 };
    rows.forEach(function (r) { Object.keys(tot).forEach(function (k) { tot[k] += r.t[k]; }); });
    var n = rows.length;

    function groupTable(title, keyFn, keys, colors) {
      var g = {};
      rows.forEach(function (r) {
        arr(keyFn(r.c)).forEach(function (k) {
          var x = g[k] = g[k] || { n: 0, v: 0, s: 0, sh: 0, i: 0 };
          x.n++; x.v += r.t.visualizacoes; x.s += r.t.salvamentos; x.sh += r.t.compartilhamentos; x.i += r.t.interacoes;
        });
      });
      var ks = Object.keys(g).sort(function (a, b) { return (g[b].v / g[b].n) - (g[a].v / g[a].n); });
      if (!ks.length) return '';
      return '<section class="card"><h2 style="margin-bottom:10px">' + esc(title) + '</h2><div class="table-wrap" style="box-shadow:none"><table><thead><tr><th></th><th class="num">Posts</th><th class="num">Média views</th><th class="num">Média salv.</th><th class="num">Engaj.</th></tr></thead><tbody>' +
        ks.map(function (k) { var x = g[k]; return '<tr style="cursor:default"><td>' + chip(keys && keys[k] ? keys[k] : k, colors ? colors[k] : 'gray') + '</td><td class="num">' + x.n + '</td><td class="num">' + fmtNum(x.v / x.n) + '</td><td class="num">' + fmtNum(x.s / x.n) + '</td><td class="num">' + fmtPct(pct(x.i, x.v)) + '</td></tr>'; }).join('') +
        '</tbody></table></div></section>';
    }
    function top(title, key) {
      var t = rows.slice().sort(function (a, b) { return b.t[key] - a.t[key]; }).slice(0, 5).filter(function (r) { return r.t[key] > 0; });
      return '<section class="card"><h2 style="margin-bottom:8px">' + esc(title) + '</h2>' + (t.length ? '<div class="list">' + t.map(function (r, i) {
        return '<a class="row" href="#/conteudo/' + r.c.id + '?tab=result"><b style="width:22px;color:var(--brand)">' + (i + 1) + '</b><div class="grow"><div class="title">' + esc(r.c.titulo) + '</div><div class="meta">' + arr(r.c.formatos).map(function (x) { return chip(x, FORMATO_COR[x]); }).join('') + '</div></div><b>' + fmtNum(r.t[key]) + '</b></a>';
      }).join('') + '</div>' : '<p class="muted small">Sem dados.</p>') + '</section>';
    }

    var toolbar = '<div class="toolbar"><select data-filter="mf.periodo">' + [['30', 'Últimos 30 dias'], ['90', 'Últimos 90 dias'], ['365', 'Últimos 12 meses'], ['todos', 'Todo o período']].map(function (o) { return '<option value="' + o[0] + '"' + (f.periodo === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>' +
      sel('mf.plataforma', PLATAFORMAS, f.plataforma, 'Todas as plataformas', PLAT_NOME) + '</div>';

    var pend = sortByDate(postados.filter(function (c) { return !hasMetrics(c); }), 'desc');
    var pendCard = '<section class="card section"><div class="card-head"><h2>Registrar métricas</h2><span class="tiny muted">' + pend.length + ' posts sem números</span></div>' +
      (pend.length ? '<div class="list">' + pend.slice(0, 8).map(function (c) {
        return '<a class="row" href="#/conteudo/' + c.id + '?tab=result"><div class="grow"><div class="title">' + esc(c.titulo) + '</div><div class="meta">' + platChips(c.plataformas) + '<span class="tiny muted">' + (c.data_planejada ? fmtDate(c.data_planejada) : 'sem data') + '</span></div></div><span class="btn btn-sm">Registrar</span></a>';
      }).join('') + '</div>' : '<p class="muted small">Tudo registrado </p>') + '</section>';

    if (!n) {
      return { title: 'Métricas', body: toolbar + '<div class="empty card"><div class="big"></div><h2>Ainda não há métricas registradas</h2><p style="max-width:520px;margin:8px auto 0">Abra um conteúdo postado → seção <b>Resultados</b> e anote visualizações, curtidas, comentários, compartilhamentos e salvamentos (7 dias depois de postar). Com 8 a 10 posts registrados você já enxerga quais formatos e temas vencem.</p></div>' + pendCard };
    }
    var body = toolbar + '<div class="grid grid-4">' +
      statCard('Posts com métricas', n, 'de ' + postados.length + ' postados no período') +
      statCard('Média de visualizações', fmtNum(tot.visualizacoes / n), 'por post') +
      statCard('Engajamento médio', fmtPct(pct(tot.interacoes, tot.visualizacoes)), 'interações ÷ visualizações') +
      statCard('Leads gerados', fmtNum(tot.leads), fmtNum(tot.seguidores) + ' novos seguidores') + '</div>' +
      '<div class="grid grid-2 section">' + top('Mais salvos', 'salvamentos') + top('Mais compartilhados', 'compartilhamentos') + '</div>' +
      '<div class="grid grid-3 section">' + groupTable('Por formato', function (c) { return c.formatos; }, null, FORMATO_COR) +
      groupTable('Por linha editorial', function (c) { return c.linha_editorial ? [c.linha_editorial] : []; }, null, LINHA_COR) +
      groupTable('Por objetivo', function (c) { return c.objetivos; }, null, OBJ_COR) + '</div>' + pendCard;
    return { title: 'Métricas', body: body };
  };

  /* ================================================================== */
  /* DNA de marca                                                        */
  /* ================================================================== */
  VIEWS.dna = function () {
    if (UI.dnaEdit) {
      if (UI.draftKey !== 'dna') { UI.draftKey = 'dna'; UI.draft = { sections: clone(S.dna) }; UI.dirty = false; }
      var secs = UI.draft.sections;
      var body = '<p class="small muted">Uma informação por linha. Essas informações alimentam o gerador de roteiros (serviços, público e tom de voz).</p><div class="grid grid-2">' +
        secs.map(function (s, i) {
          return '<section class="card"><div class="form-grid" style="grid-template-columns:1fr">' + inputField('Título', 'sections.' + i + '.titulo', 'text') + inputField('Conteúdo', 'sections.' + i + '.texto', 'textarea', { rows: 6 }) +
            '<div><button class="btn btn-sm btn-danger" data-act="dna-del" data-i="' + i + '">' + icon('trash') + 'Remover seção</button></div></div></section>';
        }).join('') + '</div>' +
        '<div class="savebar"><button class="btn" data-act="dna-add" style="margin-right:auto">' + icon('plus') + 'Nova seção</button><button class="btn" data-act="dna-cancel">Cancelar</button><button class="btn btn-primary" data-act="dna-save">Salvar</button></div>';
      return { title: 'Editar DNA de marca', body: body };
    }
    var body2 = '<div class="grid grid-3">' + S.dna.map(function (s, i) {
      var items = linesOf(s.texto);
      return '<section class="card dna-section" role="button" tabindex="0" data-act="dna-edit" data-i="' + i + '"><h2 style="margin-bottom:8px">' + esc(s.titulo) + '</h2><ul>' + items.map(function (l) {
        var p = l.indexOf(':');
        return '<li>' + (p > 0 && p < 30 ? '<b>' + esc(l.slice(0, p)) + ':</b>' + esc(l.slice(p + 1)) : esc(l)) + '</li>';
      }).join('') + '</ul></section>';
    }).join('') + '</div>';
    if (!S.dna.length) body2 = '<div class="empty"><p>DNA de marca vazio.</p></div>';
    return { title: 'DNA de marca', actions: '<button class="btn btn-primary btn-icon" data-act="dna-nova" aria-label="Nova seção" title="Nova seção">' + icon('plus') + '</button>', body: body2 };
  };
  ACT['dna-edit'] = function (el) {
    var i = el.getAttribute('data-i'); UI.dnaEdit = true; renderView();
    var c = $('[data-bind="sections.' + i + '.texto"]'); if (c) { c.scrollIntoView({ block: 'center' }); c.focus({ preventScroll: true }); }
  };
  ACT['dna-nova'] = function () { UI.dnaEdit = true; renderView(); ACT['dna-add'](); window.scrollTo(0, document.documentElement.scrollHeight); };
  ACT['dna-cancel'] = function () { if (UI.dirty && !confirm('Descartar alterações?')) return; UI.dnaEdit = false; UI.dirty = false; UI.draftKey = null; renderView(); };
  ACT['dna-add'] = function () { UI.draft.sections.push({ id: 's' + Date.now(), titulo: 'Nova seção', texto: '' }); markDirty(); renderView(); };
  ACT['dna-del'] = function (el) { if (!confirm('Remover esta seção?')) return; UI.draft.sections.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };
  ACT['dna-save'] = function () {
    api('POST', 'dna', { sections: UI.draft.sections }).then(function (dna) {
      S.dna = dna; UI.dnaEdit = false; UI.dirty = false; UI.draftKey = null; toast('DNA de marca salvo.'); renderView();
    }, fail);
  };

  /* ================================================================== */
  /* Estudos e pautas                                                    */
  /* ================================================================== */
  VIEWS.estudos = function () {
    var list = S.pautas.slice().sort(function (a, b) { return (b.updated_at || '').localeCompare(a.updated_at || ''); });
    var body = '<div class="alert info" style="margin-bottom:14px"><span class="ico"></span><div class="grow small">Guarde aqui o que você estuda (notícias, legislação, links). Quando virar ideia, toque em <b>Transformar em conteúdo</b>.</div></div>' +
      (list.length ? '<div class="grid grid-2">' + list.map(function (p) {
        var vazio = !String(p.notas || '').trim();
        return '<div class="card estudo-card"><a href="#/estudo/' + p.id + '" style="text-decoration:none;color:inherit;display:block"><div class="chips" style="margin-bottom:8px">' + chip(p.categoria || 'Geral', 'blue') + (vazio ? chip('vazio', 'yellow') : '') + '</div>' +
          '<h3>' + esc(p.titulo) + '</h3></a><p class="small muted" style="margin-top:6px;white-space:pre-line">' + linkify(trunc(p.notas, 220)) + '</p>' +
          '<a class="btn btn-sm" href="#/conteudo/novo?pauta=' + p.id + '" style="margin-top:10px">' + icon('plus') + 'Transformar em conteúdo</a></div>';
      }).join('') + '</div>' : '<div class="empty"><p>Nenhum estudo ainda.</p></div>');
    return { title: 'Estudos e pautas', actions: '<a class="btn btn-primary" href="#/estudo/novo">' + icon('plus') + '<span class="hide-mobile">Novo estudo</span></a>', body: body };
  };
  VIEWS.estudo = function (r) {
    var key = 'p:' + r.id;
    if (UI.draftKey !== key) {
      UI.draftKey = key; UI.dirty = false;
      if (r.id === 'novo') UI.draft = { id: 0, titulo: '', categoria: '', notas: '', links: '' };
      else { var f = byId(S.pautas, r.id); if (!f) return { title: 'Não encontrado', back: '#/estudos', body: '<div class="empty"><p>Esse estudo não existe mais.</p></div>' }; UI.draft = clone(f); }
    }
    var d = UI.draft;
    var cats = S.pautas.map(function (p) { return p.categoria; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var links = linesOf(d.links).filter(function (l) { return /^https?:\/\//.test(l); });
    var body = '<div class="editor"><div><textarea class="title-input" rows="1" data-bind="titulo" placeholder="Tema do estudo">' + esc(d.titulo) + '</textarea>' +
      (d.id ? '<div class="btn-row" style="margin:4px 0 6px"><button class="btn btn-primary" data-act="pauta-conteudo">' + icon('plus') + 'Transformar em conteúdo</button></div>' : '') +
      '<section class="card" style="margin-top:8px"><div class="form-grid">' +
      '<div class="field full"><label for="f-categoria">Categoria</label><input id="f-categoria" type="text" list="cats" data-bind="categoria" value="' + esc(d.categoria) + '" placeholder="Reforma tributária, MEI, IRPF…"><datalist id="cats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div>' +
      inputField('Anotações', 'notas', 'textarea', { full: true, tall: true }) + inputField('Links (um por linha)', 'links', 'textarea', { full: true, rows: 4 }) + '</div></section>' +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : (d.id ? 'Salvo' : 'Novo estudo')) + '</span><a class="btn" href="#/estudos">Fechar</a><button class="btn btn-primary" data-act="save-pauta">Salvar</button></div></div>' +
      '<aside><div class="card"><h3 style="margin-bottom:8px">Fontes</h3>' + (links.length ? '<div class="list">' + links.map(function (l) { var host = l.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]; return '<a class="src-link" href="' + esc(l) + '" target="_blank" rel="noopener">' + esc(host) + '</a>'; }).join('') + '</div>' : '<p class="small muted">Nenhum link.</p>') + '</div>' +
      (d.id ? '<button class="btn btn-danger" data-act="del-pauta">' + icon('trash') + 'Excluir</button>' : '') + '</aside></div>';
    return { title: d.id ? 'Estudo' : 'Novo estudo', back: '#/estudos', body: body };
  };
  ACT['save-pauta'] = function (el) {
    if (!String(UI.draft.titulo || '').trim()) { toast('Dê um título ao estudo.', true); return; }
    el.disabled = true;
    var isNew = !UI.draft.id;
    saveItem('pautas', UI.draft).then(function (saved) {
      UI.dirty = false; UI.draft = clone(saved); toast('Estudo salvo!');
      if (isNew) { UI.draftKey = 'p:' + saved.id; UI.skipHash = true; location.replace('#/estudo/' + saved.id); UI.route = parseHash(); UI.lastHash = location.hash; }
      renderView();
    }, fail).then(function () { el.disabled = false; });
  };
  /** Salva o estudo (se mudou) e abre a ideia já preenchida com o que foi estudado. */
  ACT['pauta-conteudo'] = function () {
    var d = UI.draft;
    var abrir = function (id) { UI.dirty = false; go('#/conteudo/novo?pauta=' + id); };
    if (UI.dirty) saveItem('pautas', d).then(function (s) { abrir(s.id); }, fail); else abrir(d.id);
  };
  ACT['del-pauta'] = function () {
    if (!confirm('Excluir este estudo?')) return;
    deleteItem('pautas', UI.draft.id).then(function () { UI.dirty = false; go('#/estudos'); }, fail);
  };

  /* ================================================================== */
  /* Configurações, backup e importação                                   */
  /* ================================================================== */
  function getTheme() { try { return localStorage.getItem('rcg-theme') || 'auto'; } catch (e) { return 'auto'; } }
  function applyTheme(t) {
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  ACT.theme = function (el) { var t = el.getAttribute('data-t'); try { localStorage.setItem('rcg-theme', t); } catch (e) { /* privado */ } applyTheme(t); renderView(); };
  ACT.backup = function () {
    api('GET', 'backup').then(function (data) { download('recontar-backup-' + todayISO() + '.json', JSON.stringify(data, null, 1), 'application/json'); }, fail);
  };

  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.getAttribute('data-file') || !el.files || !el.files[0]) return;
    var kind = el.getAttribute('data-file');
    var reader = new FileReader();
    reader.onload = function () {
      var text = String(reader.result || '').replace(/^﻿/, '');
      if (kind === 'restore') {
        var data;
        try { data = JSON.parse(text); } catch (err) { toast('Arquivo inválido.', true); return; }
        if (!confirm('Restaurar o backup vai SUBSTITUIR todos os dados atuais do app. Continuar?')) return;
        api('POST', 'restore', data).then(function () { toast('Backup restaurado.'); return loadAll(); }, fail);
      } else {
        importNotionCSV(text);
      }
      el.value = '';
    };
    reader.readAsText(el.files[0], 'utf-8');
  });

  function parseCSV(text) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return c.trim(); }); });
  }
  var MES_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  function parseAnyDate(s) {
    s = String(s || '').trim();
    if (!s) return '';
    var m = s.match(/(\d{4})-(\d{2})-(\d{2})/);
    if (m) return m[1] + '-' + m[2] + '-' + m[3];
    m = s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (m) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
    var low = slugify(s);
    m = low.match(/([a-z]+)\s+(\d{1,2}),\s*(\d{4})/);
    if (m && MES_EN.indexOf(m[1]) >= 0) return m[3] + '-' + pad(MES_EN.indexOf(m[1]) + 1) + '-' + pad(+m[2]);
    m = low.match(/(\d{1,2})\s+de\s+([a-z]+)\s+de\s+(\d{4})/);
    var mesesN = MESES.map(slugify);
    if (m && mesesN.indexOf(m[2]) >= 0) return m[3] + '-' + pad(mesesN.indexOf(m[2]) + 1) + '-' + pad(+m[1]);
    return '';
  }
  function importNotionCSV(text) {
    var rows = parseCSV(text);
    if (rows.length < 2) { toast('CSV vazio.', true); return; }
    var head = rows[0].map(function (h) { return slugify(h.trim()); });
    function col(names) { for (var i = 0; i < names.length; i++) { var k = head.indexOf(slugify(names[i])); if (k >= 0) return k; } return -1; }
    var ix = {
      titulo: col(['Título do conteúdo', 'Titulo do conteudo', 'Name', 'Nome', 'Título']), etapa: col(['Etapa de produção']), data: col(['Data planejada']),
      plat: col(['Plataforma']), fmt: col(['Formato de conteúdo']), linha: col(['Linha editorial']), obj: col(['Objetivo']),
      ref: col(['Referência / Inspiração', 'Referencia / Inspiracao']), obs: col(['Observações', 'Observacoes'])
    };
    if (ix.titulo < 0) { toast('Não encontrei a coluna de título. É o CSV do “Planejamento de conteúdo”?', true); return; }
    function split(v) { return String(v || '').split(',').map(function (x) { return x.trim(); }).filter(Boolean); }
    var exist = {};
    S.conteudos.forEach(function (c) { exist[slugify(c.titulo) + '|' + (c.data_planejada || '')] = 1; });
    var items = [];
    rows.slice(1).forEach(function (r) {
      var titulo = (r[ix.titulo] || '').trim();
      if (!titulo) return;
      var data = ix.data >= 0 ? parseAnyDate(r[ix.data]) : '';
      if (exist[slugify(titulo) + '|' + data]) return;
      if (ix.etapa >= 0 && (r[ix.etapa] || '').trim() === 'Postado') return; // só o que ainda vai ser postado
      exist[slugify(titulo) + '|' + data] = 1;
      var obs = ix.obs >= 0 ? (r[ix.obs] || '').trim() : '';
      var c = newConteudo({
        titulo: titulo, data_planejada: data,
        etapa: ix.etapa >= 0 && ETAPAS.indexOf((r[ix.etapa] || '').trim()) >= 0 ? r[ix.etapa].trim() : 'Ideia',
        plataformas: ix.plat >= 0 ? split(r[ix.plat]).map(function (p) { return p.toUpperCase(); }) : [],
        formatos: ix.fmt >= 0 ? split(r[ix.fmt]) : [], linha_editorial: ix.linha >= 0 ? (r[ix.linha] || '').trim() : '',
        objetivos: ix.obj >= 0 ? split(r[ix.obj]) : [], referencia_url: ix.ref >= 0 ? (r[ix.ref] || '').trim() : ''
      });
      if (/^\[legenda\]/i.test(obs)) c.legenda = obs.replace(/^\[legenda\]\s*/i, ''); else c.observacoes = obs;
      items.push(c);
    });
    if (!items.length) { toast('Nada novo para importar — tudo já está no app.'); return; }
    if (!confirm('Importar ' + items.length + ' conteúdo(s) novo(s) do Notion?')) return;
    api('POST', 'conteudos/bulk', { items: items }).then(function (saved) {
      S.conteudos = saved.concat(S.conteudos); toast(saved.length + ' conteúdo(s) importados!'); render();
    }, fail);
  }

  ACT['export-csv'] = function () {
    var cols = [['titulo', 'Título do conteúdo'], ['etapa', 'Etapa de produção'], ['data_planejada', 'Data planejada'], ['horario', 'Horário'], ['plataformas', 'Plataforma'], ['perfis', 'Perfil do Instagram'], ['ig_tipo', 'Instagram (normal/teste)'], ['formatos', 'Formato de conteúdo'], ['linha_editorial', 'Linha editorial'], ['objetivos', 'Objetivo'], ['referencia_url', 'Referência / Inspiração'], ['gancho', 'Gancho'], ['roteiro', 'Roteiro'], ['cta', 'CTA'], ['legenda', 'Legenda'], ['hashtags', 'Hashtags'], ['observacoes', 'Observações'], ['link_publicado', 'Link publicado']];
    var q = function (v) { v = Array.isArray(v) ? v.join(', ') : String(v == null ? '' : v); return '"' + v.replace(/"/g, '""') + '"'; };
    var lines = [cols.map(function (c) { return q(c[1]); }).join(',')].concat(sortByDate(S.conteudos, 'desc').map(function (c) { return cols.map(function (k) { return q(c[k[0]]); }).join(','); }));
    download('conteudos-' + todayISO() + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
  };

  /* ================================================================== */
  /* Instalar no celular                                                  */
  /* ================================================================== */
  VIEWS.instalar = function () {
    var standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    var body = (standalone ? '<div class="alert good" style="margin-bottom:14px"><span class="ico"></span><div class="grow"><b>Você já está usando o app instalado.</b><div class="small">Ele abre em tela cheia, sem a barra do navegador.</div></div></div>' : '') +
      '<div class="grid grid-2"><section class="card"><h2 style="margin-bottom:14px">iPhone (grátis, sem App Store)</h2><ol class="steps-ios">' +
      '<li>Abra este endereço no <b>Safari</b> (não funciona pelo Instagram, WhatsApp ou Chrome):<br><span class="kbd" style="word-break:break-all">' + esc(CFG.appUrl) + '</span> <button class="btn btn-sm btn-ghost" data-act="copy" data-text="' + esc(CFG.appUrl) + '">' + icon('copy') + 'Copiar</button></li>' +
      '<li>Toque no botão <b>Compartilhar</b> ' + '<span style="display:inline-block;width:18px;vertical-align:-3px">' + icon('share') + '</span> na barra de baixo (no iOS 26, toque em ••• e depois em Compartilhar).</li>' +
      '<li>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</li>' +
      '<li>Deixe ativado “Abrir como app da Web” e toque em <b>Adicionar</b>.</li>' +
      '<li>Abra o ícone <b>' + esc(CFG.marca) + '</b> na tela inicial e faça login uma vez. Pronto!</li></ol>' +
      '<p class="small muted">O app instalado guarda o login separado do Safari, por isso pede a senha na primeira vez. As atualizações do plugin chegam sozinhas — não precisa reinstalar.</p></section>' +
      '<section class="card"><h2 style="margin-bottom:14px">Computador</h2><ul class="small" style="padding-left:18px;margin:0">' +
      '<li style="margin-bottom:8px"><b>Chrome ou Edge:</b> clique no ícone de instalar (monitor com seta) no fim da barra de endereço → <b>Instalar</b>.</li>' +
      '<li style="margin-bottom:8px"><b>Safari no Mac:</b> menu <b>Arquivo → Adicionar ao Dock</b>.</li>' +
      '<li>Ou simplesmente salve nos favoritos: o app funciona normalmente no navegador.</li></ul>' +
      '<h2 style="margin:22px 0 10px">Dicas</h2><ul class="small" style="padding-left:18px;margin:0"><li style="margin-bottom:6px">Sem internet, o app mostra a última versão dos dados (só leitura).</li><li style="margin-bottom:6px">No conteúdo, <b>Copiar roteiro</b> e <b>Copiar legenda</b> copiam o texto com um toque para colar no teleprompter ou no Instagram.</li><li>Seu site precisa de <b>HTTPS</b> (cadeado) para instalar.</li></ul>' +
      (ios && !standalone ? '<div class="alert info" style="margin-top:14px"><span class="ico"></span><div class="grow small">Você está no iPhone agora: siga os passos ao lado pelo Safari.</div></div>' : '') + '</section></div>';
    return { title: 'Instalar no celular', body: body };
  };


  /* ================================================================== */
  /* Personalização (listas e cores vindas das Configurações)             */
  /* ================================================================== */
  var DEF = {
    plataformas: PLATAFORMAS.slice(), perfis: PERFIS.slice(), formatos: FORMATOS.slice(), linhas: LINHAS.slice(), objetivos: OBJETIVOS.slice(),
    checklist: CHECKLIST.slice(), hashtags: HASHTAGS.slice()
  };
  var PALETTE = ['pink', 'purple', 'blue', 'orange', 'green', 'yellow', 'red', 'brown', 'gray'];

  function colorFor(map, list) { list.forEach(function (x, i) { if (!map[x]) map[x] = PALETTE[i % PALETTE.length]; }); }
  function pick(list, def) { return arr(list).length ? arr(list).slice() : def.slice(); }
  function applyCustom() {
    var st = S.settings || {};
    var L = st.listas || {};
    PLATAFORMAS = pick(L.plataformas, DEF.plataformas); colorFor(PLAT_COR, PLATAFORMAS);
    FORMATOS = pick(L.formatos, DEF.formatos); colorFor(FORMATO_COR, FORMATOS);
    PERFIS = pick(L.perfis, DEF.perfis); PERFIS.forEach(function (x, i) { if (!PERFIL_COR[x]) PERFIL_COR[x] = ['blue', 'green', 'brown', 'purple', 'orange', 'red', 'yellow'][i % 7]; });
    LINHAS = pick(L.linhas, DEF.linhas); colorFor(LINHA_COR, LINHAS);
    OBJETIVOS = pick(L.objetivos, DEF.objetivos); colorFor(OBJ_COR, OBJETIVOS);
    CHECKLIST = pick(st.checklist, DEF.checklist);
    var root = document.documentElement.style;
    root.setProperty('--brand', st.cor || '#04316A');
    root.setProperty('--accent', st.cor2 || '#D33B76');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta && st.cor) meta.setAttribute('content', st.cor);
    if (st.marca) CFG.marca = st.marca;
    applyMore();
    applyUI();
  }
  function hashtagList() { return pick(S.settings && S.settings.hashtags, DEF.hashtags); }

  /* ================================================================== */
  /* Início: menu principal de todos os módulos                          */
  /* ================================================================== */
  VIEWS.inicio = function () {
    var hoje = new Date(new Date().toDateString());
    var hI = iso(hoje);
    var ws = iso(weekStart(hoje)), we = iso(addDays(weekStart(hoje), 6));
    var C = S.conteudos;
    var semana = C.filter(function (c) { return c.data_planejada >= ws && c.data_planejada <= we; }).length;
    var meta = +S.settings.meta_semanal || 3;
    var prod = C.filter(function (c) { return emProducao(c); }).length;
    var ideias = C.filter(function (c) { return c.etapa === 'Ideia'; }).length;
    var hojeC = C.filter(function (c) { return c.data_planejada === hI; });
    var hojeG = arr(S.agenda).filter(function (g) { return g.data === hI; });
    var hojeD = S.datas.filter(function (d) { var w = nextOccurrence(d, hoje); return w && iso(w) === hI; });
    var nome = CFG.userName ? ', ' + CFG.userName : '';

    var agenda = hojeG.map(function (g) {
      return '<div class="row" style="cursor:default"><div class="date-badge" style="width:58px"><b style="font-size:14px">' + (g.inicio || 'Dia') + '</b><span>' + (g.fim ? 'até ' + g.fim : 'todo') + '</span></div><div class="grow"><div class="title">' + esc(g.titulo) + '</div><div class="tiny muted">Google Agenda' + (g.local ? ' · ' + esc(g.local) : '') + '</div></div></div>';
    }).join('') + hojeC.map(contentRow).join('') + hojeD.map(function (d) {
      return '<div class="row" data-act="from-data" data-id="' + d.id + '"><div class="date-badge"><b>' + icon('flag') + '</b><span>data</span></div><div class="grow"><div class="title">' + esc(d.titulo) + '</div><div class="tiny muted">' + esc(trunc(d.ideia, 90)) + '</div></div></div>';
    }).join('');

    var mk = '<a class="card module" href="#/marketing"><div class="module-top"><span class="module-ico">' + icon('zap') + '</span><div><h2>Marketing</h2><div class="small muted">Conteúdo, roteiros e resultados</div></div>' + icon('next') + '</div>' +
      '<div class="module-stats"><div><b>' + semana + '<small>/' + meta + '</small></b><span>nesta semana</span></div><div><b>' + prod + '</b><span>em produção</span></div><div><b>' + ideias + '</b><span>ideias</span></div></div></a>';
    var soon = SOON.map(function (n) {
      return '<div class="card module soon"><div class="module-top"><span class="module-ico">' + icon(n.i) + '</span><div><h2>' + esc(n.t) + '</h2><div class="small muted">Em breve</div></div></div></div>';
    }).join('');

    var body = '<div class="hero"><div><h2>Olá' + esc(nome) + '!</h2><p>' + esc(DIAS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p></div>' +
      '<div class="btn-row"><a class="btn" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a><a class="btn" href="#/conteudos?v=calendario">' + icon('calendar') + 'Agenda</a></div></div>' +
      '<div class="grid grid-2 section" style="align-items:start"><section class="card"><div class="card-head"><h2>Hoje</h2>' + (S.agendaOn ? '' : '<a class="btn btn-sm btn-ghost" href="#/agenda">Conectar Google Agenda</a>') + '</div>' +
      (agenda ? '<div class="list">' + agenda + '</div>' : '<div class="empty" style="padding:18px"><p>Nada marcado para hoje </p></div>') + '</section>' +
      '<section><div class="section-head"><h2>Módulos</h2></div><div class="modules">' + mk + soon + '</div></section></div>';
    return { title: 'Início', body: body };
  };

  /* ================================================================== */
  /* Marketing: visão geral (painel + resultados juntos)                  */
  /* ================================================================== */
  var V_PAINEL = VIEWS.painel, V_MET = VIEWS.metricas;
  VIEWS.marketing = function (r) {
    var a = V_PAINEL(r), m = V_MET(r);
    return {
      title: 'Marketing · Visão geral',
      actions: '<a class="btn btn-primary hide-mobile" href="#/conteudo/novo">' + icon('plus') + 'Novo conteúdo</a>',
      body: resultadosAlert() + a.body + '<div class="section"><div class="section-head"><h2>Resultados</h2></div>' + m.body + '</div>'
    };
  };
  /** Posts com 7 dias ou mais de postados e sem números registrados. */
  function pendResultados() {
    var hoje = todayISO();
    return S.conteudos.filter(function (c) {
      var base = c.postado_em || c.data_planejada;
      return c.etapa === 'Postado' && base && !hasMetrics(c) && iso(addDays(parseISO(base), 7)) <= hoje;
    }).sort(function (a, b) { return (b.postado_em || b.data_planejada) < (a.postado_em || a.data_planejada) ? -1 : 1; });
  }
  function resultadosAlert() {
    var l = pendResultados();
    if (!l.length) return '';
    return '<div class="alert warn" style="margin-bottom:14px"><span class="ico"></span><div class="grow"><b>Registrar resultados</b> (7 dias depois de postar):<div class="small">' +
      l.slice(0, 5).map(function (c) { return '<a href="#/conteudo/' + c.id + '?tab=result">' + esc(trunc(c.titulo, 60)) + '</a>'; }).join(' · ') + (l.length > 5 ? ' e mais ' + (l.length - 5) : '') + '</div></div></div>';
  }

  /* ================================================================== */
  /* Conteúdos: quadro + calendário + lista em uma página                 */
  /* ================================================================== */
  var V_QUADRO = VIEWS.fluxo, V_CAL = VIEWS.calendario, V_LISTA = VIEWS.conteudos;
  function getCV() { try { return localStorage.getItem('rcg-cv') || 'quadro'; } catch (e) { return 'quadro'; } }
  VIEWS.conteudos = function (r) {
    var v = r.q.v || getCV();
    if (['quadro', 'calendario', 'lista'].indexOf(v) < 0) v = 'quadro';
    var out = (v === 'calendario' ? V_CAL : v === 'lista' ? V_LISTA : V_QUADRO)(r);
    var seg = '<div class="seg view-switch" role="tablist">' + [['quadro', 'Quadro', 'kanban'], ['calendario', 'Calendário', 'calendar'], ['lista', 'Lista', 'list']].map(function (o) {
      return '<button role="tab" aria-selected="' + (v === o[0]) + '" data-act="cv" data-v="' + o[0] + '">' + icon(o[2]) + o[1] + '</button>';
    }).join('') + '</div>';
    return {
      title: 'Conteúdos', wide: v === 'quadro', mount: out.mount,
      actions: '<a class="btn btn-primary" href="#/conteudo/novo' + (v === 'calendario' && UI.calSel ? '?data=' + UI.calSel : '') + '">' + icon('plus') + '<span class="hide-mobile">Novo conteúdo</span></a>',
      body: seg + out.body
    };
  };
  ACT.cv = function (el) {
    var v = el.getAttribute('data-v');
    try { localStorage.setItem('rcg-cv', v); } catch (e) { /* privado */ }
    UI.skipHash = true;
    location.replace('#/conteudos?v=' + v);
    UI.route = parseHash(); UI.lastHash = location.hash;
    renderView(true);
  };


  var V_GANCHOS = VIEWS.ganchos; // aba Ganchos da Biblioteca

  /* ================================================================== */
  /* Configurações: tudo personalizável em um só lugar                    */
  /* ================================================================== */
  function cfgSec(id, title, desc, inner) {
    return '<details class="card cfg" data-sec="' + id + '"' + (UI.cfgOpen[id] ? ' open' : '') + '><summary><div><b>' + esc(title) + '</b><div class="small muted">' + esc(desc) + '</div></div></summary><div class="cfg-body">' + inner + '</div></details>';
  }
  function listToText(list) { return arr(list).join('\n'); }

  function cfgPrepara() {
    if (UI.draftKey !== 'cfg') {
      var st = S.settings || {};
      UI.draftKey = 'cfg'; UI.dirty = false;
      UI.draft = {
        s: { calendly: clone(st.calendly || { url: '', tipos: [] }), claude_url: st.claude_url || '', marca: st.marca || '', cor: st.cor || '#04316A', cor2: st.cor2 || '#D33B76', meta_semanal: st.meta_semanal || 3, mix: Object.assign({}, st.mix || {}) },
        ui: clone(normUI(st.ui)),
        c: normCustom(st.custom),
        dna: clone(S.dna),
        ck: {
          antes: CHECKLIST.filter(function (c) { return c.fase !== 'Depois de postar'; }).map(function (c) { return c.t; }).join('\n'),
          depois: CHECKLIST.filter(function (c) { return c.fase === 'Depois de postar'; }).map(function (c) { return c.t; }).join('\n')
        }
      };
    }
  }
  VIEWS.config = function (r) {
    if (r.q.s && UI.cfgOpen._q !== r.raw) { UI.cfgOpen[r.q.s] = true; UI.cfgOpen._q = r.raw; UI.scrollTo = 'cfg-' + r.q.s; }
    cfgPrepara();
    var D = UI.draft;
    var t = getTheme();
    var mixSum = LINHAS.reduce(function (a, l) { return a + num(D.s.mix[l]); }, 0);

    // Cores lado a lado (como no Canva), tema, tipo de letra (como no Word) e tamanho de 8 a 20.
    var aparencia = '<div class="form-grid">' + inputField('Nome da marca', 's.marca', 'text', { full: true }) + '</div>' +
      '<div class="cores-linha">' + corCampo('s.cor', 'Cor principal') + corCampo('s.cor2', 'Cor de destaque') + corCampo('ui.fundo', 'Cor de fundo') + '</div>' +
      '<div class="form-grid" style="margin-top:14px"><div class="field full"><span class="field-label">Tema</span><div class="seg">' + [['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Escuro']].map(function (o) { return '<button aria-selected="' + (t === o[0]) + '" data-act="theme" data-t="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="letra-linha">' + fonteCampo() + tamCampo() + '</div></div>';

    var dna = '<p class="small muted">Uma informação por linha. Serve de referência para você e para a equipe.</p><div class="grid grid-2">' +
      D.dna.map(function (s, i) {
        return '<div class="dna-edit">' + inputField('', 'dna.' + i + '.titulo', 'text') + inputField('', 'dna.' + i + '.texto', 'textarea', { rows: 5 }) +
          '<button class="btn btn-sm btn-ghost btn-danger" data-act="dna-del2" data-i="' + i + '">' + icon('trash') + 'Remover</button></div>';
      }).join('') + '</div><button class="btn btn-sm" data-act="dna-add2" style="margin-top:10px">' + icon('plus') + 'Nova seção</button>';

    var metas = '<div class="form-grid">' + inputField('Meta de conteúdos por semana', 's.meta_semanal', 'number', { full: true }) +
      '<div class="field full"><span class="field-label">Mix ideal de linhas editoriais (%)</span><div class="form-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr))">' +
      LINHAS.map(function (l) { return inputField(l, 's.mix.' + l, 'number'); }).join('') + '</div><div class="help">Soma atual: ' + mixSum + '%. Sugestão: 50% educacional, 30% bastidores + vendas, 20% inspiracional/humor.</div></div></div>';

    var dados = '<h3 style="margin-bottom:6px">Importar do Notion</h3><p class="small muted">No Notion: “Planejamento de conteúdo” → ••• → <b>Exportar</b> → <b>Markdown e CSV</b>. Descompacte e escolha o arquivo <span class="kbd">.csv</span>. Só entra o que ainda não foi postado; o que já existe é ignorado.</p>' +
      '<label class="btn btn-sm">' + icon('upload') + 'Escolher CSV do Notion<input type="file" accept=".csv,text/csv" data-file="csv" hidden></label>' +
      '<h3 style="margin:18px 0 6px">Backup</h3><p class="small muted">Baixe uma cópia completa (recomendado 1x por mês).</p><div class="btn-row">' +
      '<button class="btn btn-sm" data-act="backup">' + icon('download') + 'Baixar backup</button><label class="btn btn-sm">' + icon('upload') + 'Restaurar backup<input type="file" accept=".json,application/json" data-file="restore" hidden></label></div>';

    var atualiza = '<button class="btn btn-sm" data-act="upd-now">' + icon('download') + 'Buscar atualização agora</button>';
    var conta = '<div class="btn-row"><a class="btn btn-sm" href="' + esc(CFG.adminUrl) + '">Painel do WordPress</a>' + atualiza + '</div>' +
      '<p class="small muted" style="margin:10px 0 0">Versão instalada: <b>' + esc(CFG.version) + '</b>. O app se atualiza sozinho.</p>';

    var body = cfgBackBar(r) + '<div class="cfg-list">' +
      cfgSec('aparencia', 'Aparência', 'Cores, tema, tipo de letra e tamanho do texto', aparencia) +
      cfgSec('inicio', 'Tela inicial', 'Marque o que aparece no Início; segure e arraste para mudar a ordem', cfgInicio()) +
      cfgSec('dna', 'DNA de marca', 'Quem você é, público, serviços, tom de voz', dna) +
      cfgSec('metas', 'Metas', 'Conteúdos por semana e mix de linhas editoriais', metas) +
      cfgSec('etapas', 'Etapas do fluxo', 'Ordem, nome e cor de cada etapa; adicionar ou excluir etapas', cfgEtapas()) +
      cfgSec('nomes', 'Nomes do menu e das páginas', 'Renomear módulos, páginas, subtítulo e saudação', cfgNomes()) +
      cfgSec('metricas', 'Métricas dos resultados', 'Campos que você anota depois de postar', cfgMetricas()) +
      cfgSec('finpainel', 'Painel financeiro', 'Quais blocos aparecem e em que ordem', cfgFinBlocos()) +
      cfgSec('comercial', 'Comercial (Calendly)', 'Links de agendamento e próximas reuniões', comercialSection(D)) +
      (RCG.crm && RCG.crm.config.canSystemAdmin ? cfgSec('crm', 'Administração do CRM', 'Usuários e acessos, integrações, automações, auditoria, segurança e atualizações do CRM',
        '<a class="btn btn-primary" href="#/crm-admin">Abrir administração do CRM</a>') : '') +
      cfgSec('dados', 'Importar e backup', 'Trazer do Notion, baixar ou restaurar dados', dados) +
      cfgSec('conta', 'WordPress e atualizações', 'Versão instalada e painel do site', conta) + '</div>' +
      '<div class="savebar"><span class="status">' + (UI.dirty ? 'Alterações não salvas' : 'Tudo salvo') + '</span>' + (r.q.back ? '<button class="btn" data-act="cfg-back">' + icon('back') + 'Voltar</button>' : '') + '<button class="btn btn-primary" data-act="save-cfg">' + (r.q.back ? 'Salvar e voltar' : 'Salvar configurações') + '</button></div>';

    return {
      title: 'Configurações', body: body, mount: function (root) {
        $all('details.cfg', root).forEach(function (el) {
          el.id = 'cfg-' + el.getAttribute('data-sec');
          el.addEventListener('toggle', function () { UI.cfgOpen[el.getAttribute('data-sec')] = el.open; });
        });
        if (UI.scrollTo && UI.scrollTo.indexOf('cfg-') === 0) { var t2 = document.getElementById(UI.scrollTo); UI.scrollTo = null; if (t2) setTimeout(function () { t2.scrollIntoView({ block: 'start' }); }, 30); }
      }
    };
  };

  ACT['upd-now'] = function (el) {
    el.disabled = true; el.textContent = 'Verificando…';
    api('GET', 'update').then(function (u) {
      if (!u.latest) { toast('Não consegui verificar agora. Tente mais tarde.', true); return; }
      if (u.latest === u.version) { toast('Você já está na versão mais nova (' + u.version + ').'); return; }
      el.textContent = 'Instalando ' + u.latest + '…';
      return api('POST', 'update').then(function (r) {
        if (r.updated) { toast('Atualizado para ' + r.version + '! Recarregando…'); setTimeout(function () { location.reload(); }, 1200); }
        else toast(r.error || 'Não foi possível atualizar agora.', true);
      });
    }).catch(fail).then(function () { el.disabled = false; el.innerHTML = icon('download') + 'Buscar atualização agora'; });
  };

  ACT['dna-add2'] = function () { UI.draft.dna.push({ id: 's' + Date.now(), titulo: 'Nova seção', texto: '' }); markDirty(); renderView(); };
  ACT['dna-del2'] = function (el) { if (!confirm('Remover esta seção do DNA?')) return; UI.draft.dna.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };

  ACT['save-cfg'] = function (el) {
    var D = UI.draft;
    var lines = function (t) { return linesOf(t).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 40); };
    var old = CHECKLIST;
    var mk = function (txt, fase) {
      return lines(txt).map(function (t) {
        var prev = old.filter(function (c) { return c.t === t; })[0];
        return { id: prev ? prev.id : slugify(t).replace(/[^a-z0-9]+/g, '-').slice(0, 40), t: t, fase: fase };
      });
    };
    var payload = {
      ui: D.ui, calendly: D.s.calendly, claude_url: D.s.claude_url, marca: D.s.marca, cor: D.s.cor, cor2: D.s.cor2, meta_semanal: D.s.meta_semanal, mix: D.s.mix,
      custom: D.c,
      checklist: mk(D.ck.antes, 'Antes de postar').concat(mk(D.ck.depois, 'Depois de postar'))
    };
    el.disabled = true;
    var etapasAntes = ETAPAS.slice();
    Promise.all([api('POST', 'settings', payload), api('POST', 'dna', { sections: D.dna })]).then(function (res) {
      S.settings = res[0]; S.dna = res[1];
      applyCustom();
      UI.dirty = false; UI.draftKey = null;
      return moverEtapasExcluidas(etapasAntes).then(function () {
        toast('Configurações salvas!');
        var back = UI.route && UI.route.q.back;
        if (back && back.indexOf('#/') === 0) { go(back); return; }
        render();
      });
    }).catch(fail).then(function () { el.disabled = false; });
  };


  /* ================================================================== */
  /* Google Agenda: eventos de todas as agendas (com as cores do Google)  */
  /* ================================================================== */
  S.gm = {};
  var gmLoading = {}, gmAt = {}, gmForce = 0;
  function gOn() { return !!(S.google && S.google.configured); }
  function gCals() { return arr(S.google && S.google.calendars).filter(function (c) { return !c.oculta; }); }
  function gCal(id) { return gCals().filter(function (c) { return c.id === id; })[0]; }
  // Agendas marcadas: as da gerente valem para todos; cada pessoa da equipe muda só no próprio aparelho.
  function gOcultas() {
    if (!CFG.gerente) { try { var l = JSON.parse(localStorage.getItem('rcg-ocultas')); if (Array.isArray(l)) return l; } catch (e) { /* sem escolha própria */ } }
    return arr(S.google && S.google.ocultas);
  }
  function gOcultar(oc) {
    if (!CFG.gerente) { try { localStorage.setItem('rcg-ocultas', JSON.stringify(oc)); } catch (e) { /* modo privado */ } renderView(); return; }
    S.google.ocultas = oc; renderView();
    api('POST', 'google/config', { ocultas: oc }).catch(fail);
  }
  function gHidden(id) { return gOcultas().indexOf(id) >= 0; }
  function syncedIds() { return S.conteudos.map(function (c) { return c.gcal_id; }).filter(Boolean); }
  function isMarketing(e) { return e._app || (S.google && e.cal === S.google.marketing_id && syncedIds().indexOf(e.id) < 0); }
  /**
   * Lembretes "Registrar resultados" vêm do próprio app (7 dias depois de postado),
   * então aparecem no calendário e na agenda mesmo antes de o Google responder.
   * O evento igual que está no Google não aparece duplicado.
   */
  function appReminders(y, m) {
    var key = y + '-' + pad(m + 1), out = [];
    var mk = S.google && S.google.marketing_id, cor = (mk && gCal(mk) && gCal(mk).cor) || '#F6BF26';
    S.conteudos.forEach(function (c) {
      var base = c.etapa === 'Postado' && (c.postado_em || c.data_planejada);
      if (!base) return;
      var dia = iso(addDays(parseISO(base), 7));
      if (dia.slice(0, 7) !== key) return;
      var ok = hasMetrics(c);
      out.push({ id: 'app-lemb-' + c.id, _app: true, _link: '#/conteudo/' + c.id + '?tab=result', cal: mk || 'app', cor: cor, data: dia, inicio: '09:00', fim: '09:30',
        titulo: (ok ? 'Resultados registrados: ' : 'Registrar resultados: ') + (c.titulo || 'post') });
    });
    return out;
  }
  function withApp(y, m, list) {
    var d0 = new Date(y, m, 1), lemb = {};
    S.conteudos.forEach(function (c) { if (c.lembrete_gcal) lemb[c.lembrete_gcal] = 1; });
    return list.filter(function (e) { return !lemb[e.id]; }).concat(appReminders(d0.getFullYear(), d0.getMonth()));
  }

  /** Eventos do mês (carrega sob demanda e redesenha quando chegam). */
  function gMonth(y, m) {
    if (!gOn() || !podeVer('agenda')) return withApp(y, m, []);
    var d0 = new Date(y, m, 1);
    var key = d0.getFullYear() + '-' + pad(d0.getMonth() + 1);
    var fresh = gmAt[key] && Date.now() - gmAt[key] < 2 * 60000;
    if ((!S.gm[key] || !fresh) && !gmLoading[key]) {
      gmLoading[key] = true;
      var de = iso(d0), ate = iso(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
      api('GET', 'google/events?de=' + de + '&ate=' + ate + (Date.now() - gmForce < 8000 ? '&refresh=1' : '')).then(function (r) {
        var before = JSON.stringify(S.gm[key] || null);
        var evs = arr(r.events), cnt = {};
        evs.forEach(function (e) { cnt[e.id] = (cnt[e.id] || 0) + 1; });
        evs.forEach(function (e) { if (cnt[e.id] > 1 && !e.dia_todo) e.rec = true; }); // ponte antiga: mesmo id em vários dias = série
        S.gm[key] = evs; gmAt[key] = Date.now(); gmLoading[key] = false;
        if (arr(r.atualizados).length) {
          r.atualizados.forEach(function (c) { if (!c) return; var x = byId(S.conteudos, c.id); if (x) Object.assign(x, c); else S.conteudos.unshift(c); });
          if (!busy()) renderView();
        }
        if (r.error && UI.route && UI.route.name === 'agenda') toast(r.error, true);
        if (before !== JSON.stringify(S.gm[key]) && !busy() && UI.route && ['agenda', 'conteudos', 'inicio'].indexOf(UI.route.name) >= 0) renderView();
      }, function () { gmLoading[key] = false; });
    }
    return withApp(y, m, S.gm[key] || []);
  }
  function gDay(isoDay) {
    var d = parseISO(isoDay);
    return gMonth(d.getFullYear(), d.getMonth()).filter(function (e) { return e.data === isoDay && !gHidden(e.cal); });
  }
  function loadAgenda(force) {
    if (CLI) return Promise.resolve();
    if (force) { gmAt = {}; }
    var n = new Date();
    gMonth(n.getFullYear(), n.getMonth());
    return Promise.resolve();
  }
  function evStyle(cor) { return 'style="--ev:' + esc(cor || '#9E9E9E') + '"'; }
  /** Evento criado pelo app (post ou lembrete de resultados) abre o post certo. */
  function gEventLink(g) {
    if (!g.id) return '';
    for (var i = 0; i < S.conteudos.length; i++) {
      var c = S.conteudos[i];
      if (c.lembrete_gcal && c.lembrete_gcal === g.id) return '#/conteudo/' + c.id + '?tab=result';
      if (c.gcal_id && c.gcal_id === g.id) return '#/conteudo/' + c.id;
    }
    return '';
  }
  /** Linha do evento na lista do dia (horário, título e agenda), clicável. */
  UI.evReg = {};
  function gEventRow(g) {
    var cal = gCal(g.cal), k = (g.id || '') + '|' + g.data;
    UI.evReg[k] = g;
    var hora = g.inicio ? g.inicio + (g.fim ? '–' + g.fim : '') : 'Dia todo';
    var sub = g._app ? 'Lembrete do app' : (cal ? cal.nome : 'Google Agenda');
    return '<button type="button" class="row gev" data-act="ev-open" data-ev="' + esc(k) + '" style="--ev:' + esc(g.cor || '#9E9E9E') + '"><span class="gev-h">' + esc(hora) + '</span>' +
      '<span class="grow"><span class="title">' + esc(g.titulo || '(sem título)') + '</span><span class="tiny muted">' + esc(sub) + (g.local ? ' · ' + esc(g.local) : '') + '</span></span></button>';
  }
  function gChip(e) { return '<span class="ev g" ' + evStyle(e.cor) + ' title="' + esc(e.titulo) + '">' + (e.inicio ? '<b>' + e.inicio + '</b> ' : '') + esc(e.titulo) + '</span>'; }
  function gEditable() { return !CFG.gerente ? [] : gCals().filter(function (c) { return c.minha !== false; }); }
  function dayTitle(isoDay) { var d = parseISO(isoDay); return isoDay === todayISO() ? 'Hoje' : DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()]; }
  function gRefresh() { gmAt = {}; S.gm = {}; renderView(); }
  /** Avisos que explicam quando algo some da agenda. */
  function agendaAvisos() {
    var out = '', mk = S.google && S.google.marketing_id;
    if (mk && gHidden(mk)) {
      out += '<div class="alert warn" style="margin-bottom:12px"><div class="grow small">A agenda <b>' + esc((gCal(mk) || {}).nome || 'de marketing') + '</b> está desmarcada, por isso os posts (Postar / Postado) e os lembretes de resultados não aparecem aqui.</div><button class="btn btn-sm" data-act="mk-mostrar">Mostrar</button></div>';
    }
    out += fusoAviso();
    return out;
  }
  function fusoAviso() {
    if (!S.fusoDif || Math.abs(S.fusoDif) < 30) return '';
    var h = Math.round(Math.abs(S.fusoDif) / 60 * 10) / 10;
    return '<div class="alert warn" style="margin-bottom:12px"><div class="grow small">O relógio do WordPress está <b>' + String(h).replace('.', ',') + ' h ' + (S.fusoDif > 0 ? 'adiantado' : 'atrasado') + '</b> em relação a este aparelho. Isso muda a hora em que os posts agendados viram Postado. Para corrigir: no painel do WordPress, <b>Configurações → Geral → Fuso horário</b>, escolha <b>São Paulo</b> e salve.</div>' +
      (CFG.adminUrl ? '<a class="btn btn-sm" href="' + esc(CFG.adminUrl.replace(/\/?$/, '/') + 'options-general.php') + '" target="_blank" rel="noopener">Abrir</a>' : '') + '</div>';
  }
  ACT['mk-mostrar'] = function () {
    var mk = S.google.marketing_id;
    gOcultar(gOcultas().filter(function (x) { return x !== mk; }));
  };
  /** A agenda mudou por causa de um post: busca de novo na próxima vez que aparecer. */
  function gInvalidate() { gmAt = {}; gmForce = Date.now(); }

  ACT['ev-open'] = function (el) {
    var e = UI.evReg[el.getAttribute('data-ev')];
    if (!e) return;
    var link = e._link || gEventLink(e);
    if (link) { go(link); return; }
    var d = parseISO(e.data);
    if (e.rec) {
      openSheet(e.titulo || 'Evento', '<p class="small">' + esc(dayTitle(e.data)) + (e.inicio ? ', ' + esc(e.inicio) + (e.fim ? '–' + esc(e.fim) : '') : ', dia todo') + ' · ' + esc((gCal(e.cal) || {}).nome || '') + '</p>' +
        '<div class="alert info"><div class="grow small">Este evento se repete. Para não mudar a série inteira sem querer, altere ou exclua no Google Agenda.</div></div>',
        '<a class="btn" href="https://calendar.google.com/calendar/r/day/' + d.getFullYear() + '/' + (d.getMonth() + 1) + '/' + d.getDate() + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir no Google Agenda</a><button class="btn btn-primary" data-act="close-sheet">Ok</button>');
      return;
    }
    if (!CFG.gerente) {
      openSheet(e.titulo || 'Evento', '<p class="small">' + esc(dayTitle(e.data)) + (e.inicio ? ', ' + esc(e.inicio) + (e.fim ? '–' + esc(e.fim) : '') : ', dia todo') + ' · ' + esc((gCal(e.cal) || {}).nome || '') + '</p>' + (e.local ? '<p class="small muted">' + esc(e.local) + '</p>' : ''),
        '<button class="btn btn-primary" data-act="close-sheet">Ok</button>');
      return;
    }
    openEvento({ id: e.id, cal: e.cal, titulo: e.titulo, data: e.data, dia_todo: !!e.dia_todo || !e.inicio, hora: e.inicio || '09:00', fim: e.fim || '' });
  };
  ACT['ev-new'] = function (el) {
    var cals = gEditable();
    if (!gOn() || !cals.length) { go('#/agenda'); toast('Conecte o Google Agenda para criar eventos.', true); return; }
    var dia = (el && el.getAttribute('data-d')) || UI.agSel || UI.calSel || todayISO();
    var pref = cals.filter(function (c) { return c.id === UI.evCal; })[0] || cals.filter(function (c) { return /@gmail|@/.test(c.id) && c.id.indexOf('group.') < 0; })[0] || cals[0];
    openEvento({ id: '', cal: pref.id, titulo: '', data: dia, dia_todo: false, hora: '09:00', fim: '10:00' });
  };
  function eventoForm() {
    var d = UI.draft;
    return '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true, placeholder: 'Ex.: Reunião com cliente' }) +
      '<div class="field full"><label for="ev-cal">Agenda</label><select id="ev-cal" data-bind="cal">' + gEditable().map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === d.cal ? ' selected' : '') + '>' + esc(c.nome) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="ev-data">Dia</label><input id="ev-data" type="date" data-bind="data" value="' + esc(d.data) + '"></div>' +
      '<div class="field"><span class="field-label">Horário</span><label class="check" style="border:0;padding:8px 0"><input type="checkbox" data-ev-dia' + (d.dia_todo ? ' checked' : '') + '><span>Dia todo</span></label></div>' +
      (d.dia_todo ? '' : '<div class="field"><label for="ev-h">Início</label><input id="ev-h" type="time" data-bind="hora" value="' + esc(d.hora) + '"></div><div class="field"><label for="ev-f">Fim</label><input id="ev-f" type="time" data-bind="fim" value="' + esc(d.fim) + '"></div>') + '</div>' +
      '<p class="tiny muted" style="margin-top:10px">Salvo direto no Google Agenda.</p>';
  }
  function openEvento(ev) {
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = ev; UI.draftKey = '~ev';
    var foot = (ev.id ? '<button class="btn btn-danger" data-act="ev-del" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ev-save">Salvar</button>';
    openSheet(ev.id ? 'Editar evento' : 'Novo evento', eventoForm(), foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  }
  document.addEventListener('change', function (e) {
    if (e.target && e.target.hasAttribute && e.target.hasAttribute('data-ev-dia') && UI.draftKey === '~ev') {
      UI.draft.dia_todo = e.target.checked;
      var b = $('.sheet-body'); if (b) b.innerHTML = eventoForm();
    }
  });
  ACT['ev-save'] = function (el) {
    var d = UI.draft;
    if (!String(d.titulo || '').trim()) { toast('Dê um título ao evento.', true); return; }
    if (!d.data) { toast('Escolha o dia.', true); return; }
    if (!d.dia_todo && d.fim && d.fim <= d.hora) { toast('O fim precisa ser depois do início.', true); return; }
    UI.evCal = d.cal;
    el.disabled = true;
    api('POST', 'google/evento', { id: d.id, cal: d.cal, titulo: d.titulo, data: d.data, dia_todo: d.dia_todo, hora: d.dia_todo ? '' : d.hora, fim: d.dia_todo ? '' : d.fim }).then(function () {
      closeSheet(); toast(d.id ? 'Evento alterado no Google Agenda.' : 'Evento criado no Google Agenda.');
      UI.agSel = d.data; gRefresh();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ev-del'] = function () {
    var d = UI.draft;
    if (!confirm('Excluir “' + d.titulo + '” do Google Agenda?')) return;
    api('POST', 'google/evento', { id: d.id, cal: d.cal, excluir: 1 }).then(function () { closeSheet(); toast('Evento excluído.'); gRefresh(); }, fail);
  };

  VIEWS.agenda = function () {
    if (!gOn() && !CFG.gerente) return { title: 'Agenda', body: '<div class="empty card"><p>O Google Agenda ainda não foi conectado. Fale com a gerente.</p></div>' };
    if (!gOn()) {
      return { title: 'Agenda', body: '<div class="card" style="max-width:760px"><div style="text-align:center"><div class="big" style="font-size:34px"></div><h2>Conectar Google Agenda</h2>' +
        '<p class="small muted" style="margin:6px auto 0;max-width:500px">Faça uma vez só, no computador. Depois disso, todas as suas agendas aparecem aqui com as cores do Google, e os conteúdos com data vão sozinhos para a agenda de marketing.</p></div>' +
        googleSection() + '</div>' };
    }
    var now = new Date();
    if (!UI.agMonth) UI.agMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    if (!UI.agSel) UI.agSel = todayISO();
    var y = UI.agMonth.getFullYear(), m = UI.agMonth.getMonth();
    var byDay = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      gMonth(y, mm).forEach(function (e) { if (!gHidden(e.cal)) (byDay[e.data] = byDay[e.data] || []).push(e); });
    });
    var prazos = {};
    [m - 1, m, m + 1].forEach(function (mm) {
      var d = new Date(y, mm, 1);
      datasNoMes(d.getFullYear(), d.getMonth()).forEach(function (x) { if (isFiscal(x.item)) (prazos[x.data] = prazos[x.data] || []).push(x.item); });
    });
    var todayI = todayISO();
    var start = weekStart(new Date(y, m, 1));
    var cells = DIAS_CURTO.map(function (d) { return '<div class="dow">' + d + '</div>'; }).join('');
    for (var i = 0; i < 42; i++) {
      var d = addDays(start, i);
      if (i >= 35 && d.getMonth() !== m) break;
      var k = iso(d), evs = byDay[k] || [], pz = prazos[k] || [];
      var inner = '<span class="num">' + d.getDate() + '</span>';
      var max = 3 - Math.min(1, pz.length);
      pz.slice(0, 1).forEach(function (p) { inner += '<span class="ev fiscal c-red" title="' + esc(p.titulo) + '">' + esc(p.titulo) + '</span>'; });
      evs.slice(0, max).forEach(function (e) { inner += gChip(e); });
      var extra = evs.length - max + Math.max(0, pz.length - 1);
      if (extra > 0) inner += '<span class="more">+' + extra + '</span>';
      inner += '<span class="dots">' + evs.slice(0, 4).map(function (e) { return '<i style="color:' + esc(e.cor) + '"></i>'; }).join('') + (pz.length ? '<i style="color:var(--c-red-fg)"></i>' : '') + '</span>';
      cells += '<button class="day' + (d.getMonth() !== m ? ' out' : '') + (k === todayI ? ' today' : '') + (k === UI.agSel ? ' sel' : '') + '" data-act="ag-day" data-d="' + k + '">' + inner + '</button>';
    }
    var selEv = byDay[UI.agSel] || [], selPz = prazos[UI.agSel] || [];
    var dayCard = '<section class="card day-card"><div class="card-head"><h2>' + esc(dayTitle(UI.agSel)) + '</h2></div>' +
      selPz.map(function (p) { return dataCard(p); }).join('') +
      (selEv.length ? '<div class="list">' + selEv.map(gEventRow).join('') + '</div>' : (selPz.length ? '' : '<p class="muted small">Nenhum compromisso neste dia.</p>')) + '</section>';
    var mine = gCals().filter(function (c) { return c.minha !== false; }), others = gCals().filter(function (c) { return c.minha === false; });
    var tog = function (c) { return '<label class="cal-tog" ' + evStyle(c.cor) + '><input type="checkbox" data-gcal="' + esc(c.id) + '"' + (gHidden(c.id) ? '' : ' checked') + '><i></i><span>' + esc(c.nome) + '</span></label>'; };
    var legend = '<section class="card section"><div class="cal-legend"><div><span class="field-label">Minhas agendas</span>' + mine.map(tog).join('') + '</div>' +
      (others.length ? '<div><span class="field-label">Outras agendas</span>' + others.map(tog).join('') + '</div>' : '') +
      '<div><label class="cal-tog" style="--ev:var(--c-red-fg)"><input type="checkbox" checked disabled><i></i><span>Prazos fiscais</span></label></div></div>' +
      (CFG.gerente ? '<details class="alt-method"><summary>Conexão com o Google</summary>' + googleSection() + '</details>' : '') + '</section>';
    var head = '<div class="cal-head"><button class="btn btn-ghost btn-icon" data-act="ag-nav" data-n="-1" aria-label="Mês anterior">' + icon('back') + '</button><h2>' + MESES[m] + ' ' + y + '</h2>' +
      '<button class="btn btn-sm" data-act="ag-today">Hoje</button><button class="btn btn-ghost btn-icon" data-act="ag-nav" data-n="1" aria-label="Próximo mês">' + icon('next') + '</button></div>';
    return {
      title: 'Agenda',
      actions: '<button class="btn btn-sm btn-ghost" data-act="ag-refresh">Atualizar</button>' + (gEditable().length ? '<button class="btn btn-sm btn-add" data-act="ev-new">+ Evento</button>' : ''),
      body: agendaAvisos() + '<div class="agenda-wrap cal-layout"><div>' + head + '<div class="cal">' + cells + '</div></div><aside>' + dayCard + legend + '</aside></div>'
    };
  };
  ACT['ag-nav'] = function (el) { UI.agMonth = new Date(UI.agMonth.getFullYear(), UI.agMonth.getMonth() + (+el.getAttribute('data-n')), 1); renderView(); };
  ACT['ag-today'] = function () { var n = new Date(); UI.agMonth = new Date(n.getFullYear(), n.getMonth(), 1); UI.agSel = todayISO(); renderView(); };
  ACT['ag-day'] = function (el) {
    UI.agSel = el.getAttribute('data-d');
    var d = parseISO(UI.agSel);
    if (d.getMonth() !== UI.agMonth.getMonth()) UI.agMonth = new Date(d.getFullYear(), d.getMonth(), 1);
    renderView();
    var p = $('#content .section'); if (p && window.matchMedia('(max-width: 700px)').matches) p.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  ACT['ag-refresh'] = function () {
    gmAt = {}; gmForce = Date.now();
    api('POST', 'oficial').then(function (l) { S.oficial = arr(l); if (!busy()) renderView(); }, function () { /* os avisos guardados continuam */ });
    if (!CFG.gerente) { S.gm = {}; renderView(); toast('Agenda atualizada.'); return; }
    api('POST', 'google/config', { refresh: 1 }).then(function (g) { S.google = g; S.gm = {}; renderView(); toast('Agenda atualizada.'); }, fail);
  };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || !el.hasAttribute('data-gcal')) return;
    var id = el.getAttribute('data-gcal');
    var oc = gOcultas().filter(function (x) { return x !== id; });
    if (!el.checked) oc.push(id);
    gOcultar(oc);
  });

  /* ================================================================== */
  /* Comercial: Calendly                                                 */
  /* ================================================================== */
  function waLink(url, nome) {
    return 'https://wa.me/?text=' + encodeURIComponent('Olá! Para agendar ' + (nome ? '(' + nome + ') ' : '') + 'é só escolher o melhor horário aqui: ' + url);
  }
  VIEWS.comercial = function () {
    var cal = S.settings.calendly || {};
    if (!S.calendly && !UI._calLoading) {
      UI._calLoading = true;
      api('GET', 'calendly').then(function (r) { S.calendly = r; UI._calLoading = false; if (UI.route && UI.route.name === 'agendamentos') renderView(); }, function () { UI._calLoading = false; S.calendly = { token: false, eventos: [] }; if (UI.route && UI.route.name === 'agendamentos') renderView(); });
    }
    var linkCard = '<section class="card"><div class="card-head"><h2>Seu link de agendamento</h2></div>' +
      (cal.url ? '<p style="word-break:break-all"><a href="' + esc(cal.url) + '" target="_blank" rel="noopener">' + esc(cal.url) + '</a></p>' +
        '<div class="btn-row"><button class="btn btn-primary btn-sm" data-act="copy" data-text="' + esc(cal.url) + '">' + icon('copy') + 'Copiar link</button>' +
        '<a class="btn btn-sm" href="' + esc(waLink(cal.url)) + '" target="_blank" rel="noopener">Enviar no WhatsApp</a>' +
        '<a class="btn btn-sm" href="https://calendly.com/app/scheduled_events/user/me" target="_blank" rel="noopener">' + icon('ext') + 'Abrir Calendly</a></div>' :
        '<p class="muted">Cadastre o seu link do Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a>.</p>') + '</section>';
    var ev = S.calendly;
    var prox = '<section class="card"><div class="card-head"><h2>Próximas reuniões</h2>' + (ev && ev.token ? '<button class="btn btn-sm btn-ghost" data-act="cal-refresh">Atualizar</button>' : '') + '</div>' +
      (!ev ? '<p class="muted small">Carregando…</p>' :
        !ev.token ? '<p class="small muted">Para ver aqui quem marcou e quando, conecte o Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a>. As reuniões marcadas também aparecem na sua <a href="#/agenda">Agenda</a>, porque o Calendly grava no Google.</p>' :
        ev.error ? '<p class="small" style="color:var(--danger)">' + esc(ev.error) + '</p>' :
        !arr(ev.eventos).length ? '<p class="muted small">Nenhuma reunião marcada.</p>' :
        '<div class="list">' + ev.eventos.map(function (e) {
          var d = parseISO(e.data);
          return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(e.inicio + '–' + e.fim + ' · ' + e.nome) + '</div>' +
            '<div class="tiny muted">' + esc(arr(e.quem).map(function (q) { return q.nome + (q.email ? ' (' + q.email + ')' : ''); }).join(', ') || '—') + '</div></div>' +
            (e.link ? '<a class="btn btn-sm" href="' + esc(e.link) + '" target="_blank" rel="noopener">Entrar</a>' : '') + '</div>';
        }).join('') + '</div>') + '</section>';
    return { title: 'Reuniões', body: '<div class="grid grid-2 reunioes" style="align-items:start">' + linkCard + prox + '</div>' };
  };
  // Comercial tem duas páginas: CRM (embutido) e Reuniões (Calendly). O endereço antigo leva para a certa.
  VIEWS.agendamentos = VIEWS.comercial;
  VIEWS.comercial = function (r) { location.replace(r.q.aba === 'agenda' ? '#/agendamentos' : '#/crm'); return { title: '' }; };
  // Script: item próprio no menu; as partes são desenhadas pelo módulo do CRM.
  var SCRIPT_IR = { ativa: 'ativa', modelos: 'modelos', objecoes: 'objecoes' };
  VIEWS.script = function () {
    if (!RCG.crm) return { title: 'Script', body: '<div class="empty card"><p>O Script não está disponível para o seu usuário.</p></div>' };
    return { title: 'Script', wide: true, crm: 'script', body: '' };
  };
  VIEWS.crm = function () {
    if (!RCG.crm) return { title: 'CRM', body: '<div class="empty card"><p>O CRM não está disponível para o seu usuário.</p></div>' };
    return { title: 'CRM', wide: true, crm: 'base', body: '' };
  };
  // Administração do CRM: aberta pelas Configurações do app.
  VIEWS['crm-admin'] = function () {
    if (!RCG.crm || !RCG.crm.config.canSystemAdmin) return { title: 'Administração do CRM', back: '#/config', body: '<div class="empty card"><p>Só administradores podem abrir esta parte.</p></div>' };
    return { title: 'Administração do CRM', back: '#/config?s=crm', wide: true, crm: 'administracao', body: '' };
  };
  // O CRM é desenhado dentro da página (sem iframe), numa área que fica guardada:
  // sair e voltar não recarrega nem volta ao início.
  function crmHost(on) {
    var h = $('#crm-host');
    if (!on && !h) return;
    if (!h) {
      h = document.createElement('div');
      h.id = 'crm-host'; h.className = 'content wide crm-host';
      h.innerHTML = '<div id="rcrm-root" class="rcrm-app-page"></div><div id="crm-nb"></div>';
      $('#content').after(h);
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = RCG.crm.css; document.head.appendChild(css);
      window.RCRM = RCG.crm.config;
      // Na ordem: os outros arquivos do CRM dependem do primeiro.
      UI.crmPronto = RCG.crm.js.reduce(function (p, src) {
        return p.then(function () { return new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = no; document.body.appendChild(sc); }); });
      }, Promise.resolve()).catch(function () { $('#rcrm-root').innerHTML = '<div class="empty card"><p>Não consegui carregar o CRM. Recarregue a página.</p></div>'; });
    }
    h.hidden = !on;
    $('#content').classList.toggle('crm-on', !!on);
    if (!on) { scriptDesenha(); return; }
    // Base (abas do CRM) ou Administração (sem as abas): troca só quando muda.
    h.classList.toggle('crm-admin', on !== 'base');
    var parte = on === 'script' ? (SCRIPT_IR[UI.route.q.s] ? UI.route.q.s : 'modelos') : '';
    if (UI.crmModo === on && (!parte || parte === UI.scriptS)) { scriptDesenha(); return; }
    var ir = parte ? SCRIPT_IR[parte] : on === 'administracao' ? on : UI.crmModo ? 'relacionamento' : '', vez = UI.crmIndo = (UI.crmVez = (UI.crmVez || 0) + 1);
    UI.crmModo = on; if (parte) UI.scriptS = parte;
    if (!ir) { UI.crmIndo = 0; return; }
    UI.crmPronto.then(function () { if (UI.crmIndo !== vez) return; UI.crmIndo = 0; if (window.RCRMNavigateTo) window.RCRMNavigateTo(ir); });
  }
  ACT['cal-refresh'] = function () { api('GET', 'calendly?refresh=1').then(function (r) { S.calendly = r; renderView(); }, fail); };

  /* ================================================================== */
  /* Biblioteca: Referências | abas da equipe | Ganchos | CTAs             */
  /* ================================================================== */
  var GOSTEI = ['Edição', 'Conteúdo', 'Gancho', 'Roteiro', 'Só a legislação', 'Conteúdo legal — adaptar', 'Formato', 'Legenda', 'Áudio / música', 'Capa'];
  function gosteiList() { return arr(S.settings.listas && S.settings.listas.gostei).length ? S.settings.listas.gostei : GOSTEI; }
  function hostOf(u) { return String(u || '').replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0]; }

  /** Abas da Biblioteca: Referências e as que a equipe criar são quadros de notas; Ganchos e CTAs são bancos de textos. */
  function bibBarra(ativa) {
    var abas = [['referencias', 'Referências']].concat(pgFilhas('biblioteca').map(function (p) { return [p.chave, p.titulo]; }), [['ganchos', 'Ganchos'], ['ctas', 'CTAs']]);
    return '<div class="chips setor-abas">' + abas.map(function (t) { return '<a class="toggle" href="#/biblioteca?f=' + esc(t[0]) + '" aria-pressed="' + (ativa === t[0]) + '">' + esc(t[1]) + '</a>'; }).join('') +
      '<button class="toggle" data-act="pg-pasta" data-pai="biblioteca" aria-label="Nova aba" title="Nova aba">' + icon('plus') + '</button></div>';
  }
  VIEWS.biblioteca = function (r) {
    var f = r.q.f || 'referencias', pg = pgByChave(r.q.c || f), out;
    if (['referencias', 'ganchos', 'ctas'].indexOf(f) < 0 && !(pg && pgRaiz(pg).chave === 'biblioteca')) f = 'referencias';
    if (f === 'ganchos') out = V_GANCHOS(r);
    else if (f === 'ctas') out = bnTela('ctas');
    else out = f === 'referencias' ? viewRefs(r) : pgCaderno(pg, r.q.eu);
    return { title: 'Biblioteca', wide: f === 'referencias' || !!out.mount, actions: out.actions, back: out.back, mount: out.mount, body: bibBarra(f) + out.body };
  };

  /* Referências: pastas, notas (com o link do vídeo) e arquivos. */
  function refHref(pasta, id) { return '#/biblioteca?f=referencias' + (pasta ? '&p=' + pasta : '') + (id ? '&n=' + id : ''); }
  function refNotas(pasta, fundo) {
    var out = refsNa(pasta).map(function (x) { return { ent: 'referencias', it: x, href: refHref(+x.pasta, x.id) }; });
    if (fundo) arqFilhos(pasta).forEach(function (a) { if (a.tipo === 'pasta') out = out.concat(refNotas(a.id, true)); });
    return out;
  }
  function refArquivos(pasta) { return arqFilhos(pasta).reduce(function (n, a) { return n + (a.tipo === 'pasta' ? refArquivos(a.id) : 1); }, 0); }
  function refAberta(x) {
    return { ent: 'referencias', it: x, menu: 'data-act="ref-del" data-id="' + x.id + '"', icone: 'trash',
      props: camposTela('referencias.nota', CP_NOTA, x, function (k) { return 'data-ent="referencias" data-id="' + x.id + '" data-k="' + k + '"'; }) };
  }
  function refPastas(id) { return arqFilhos(id).filter(function (a) { return a.tipo === 'pasta'; }).sort(function (a, b) { return String(a.titulo).localeCompare(String(b.titulo), 'pt-BR'); }); }
  function refCor(a) { return nbCorDe(a, refPastas(a.pasta).indexOf(a)); }
  function viewRefs(r) {
    var x = r.q.n ? byId(S.referencias, r.q.n) : null, cur = +r.q.p || 0, dono = x ? +x.pasta || 0 : 0, ab = null;
    if (x) {
      cur = +nbQuadro(arqCaminho(dono).map(function (p) { return 'r' + p.id; }).reverse().concat('r0')).slice(1); ab = refAberta(x);
      if (dono !== cur && arqPasta(dono)) ab.dentro = { t: arqPasta(dono).titulo, cor: refCor(arqPasta(dono)) };
    }
    var P = arqPasta(cur); if (!P) cur = 0;
    UI.arq.pasta = cur; UI.nb.em = 'r' + cur;
    var pai = P && +P.pasta ? arqPasta(P.pasta) : null, nova = function (id) { return 'data-act="ref-nova" data-em="' + id + '"'; }, menu = function (id) { return 'data-act="arq-menu" data-id="' + id + '"'; };
    var subs = function (id) { return refPastas(id).map(function (a) { return { t: a.titulo, n: refNotas(a.id, true).length + refArquivos(a.id), href: refHref(a.id), v: a.id, f: a }; }); };
    return { actions: '', mount: nbMount, back: x ? refHref(cur) : P ? refHref(pai ? pai.id : 0) : null, body: nbTela({
      id: 'r' + cur, titulo: P ? P.titulo : '', voltar: P ? { t: pai ? pai.titulo : 'Referências', href: refHref(pai ? pai.id : 0), v: pai ? pai.id : 0 } : null, fechar: refHref(cur),
      menu: P ? menu(P.id) : '', aberta: ab,
      colunas: subs(cur).map(function (c) { return Object.assign(c, { cor: refCor(c.f), menu: menu(c.v), notas: refNotas(c.v), subs: subs(c.v), extra: arqLista(c.v), nova: nova(c.v) }); }),
      soltas: { notas: refNotas(cur), v: cur, extra: arqLista(cur), nova: nova(cur) }, todas: refNotas(cur, true),
      tag: function (n) { var a = +n.it.pasta !== cur && arqPasta(n.it.pasta); return a ? { t: a.titulo, cor: refCor(a) } : null; },
      novaPasta: 'data-act="arq-pasta"'
    }) };
  }
  ACT['ref-nova'] = function (el) {
    el.disabled = true; nbGuarda();
    saveItem('referencias', { titulo: '', criador: '', link: '', tags: [], por_que: '', ideia_adaptada: '', status: 'Analisado', plataformas: [], metricas: {}, data_analise: todayISO(), pasta: el.hasAttribute('data-em') ? +el.getAttribute('data-em') : UI.arq.pasta }).then(function (s) {
      UI.nb.busca = ''; NB.foco = true; go(refHref(+s.pasta, s.id)); setTimeout(function () { NB.nova = { ent: 'referencias', id: s.id }; }, 0);
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['ref-del'] = function (el) {
    var x = byId(S.referencias, el.getAttribute('data-id')); if (!x || !confirm('Excluir "' + nbNome('referencias', x) + '"?')) return;
    deleteItem('referencias', x.id).then(function () { closeSheet(); toast('Excluído.'); nbSai(refHref(UI.arq.pasta)); }, fail);
  };

  function viewFontes() {
    var groups = {};
    S.fontes.forEach(function (x) { (groups[x.categoria || 'Outras'] = groups[x.categoria || 'Outras'] || []).push(x); });
    var body = '<p class="small muted">Sites onde você confere as informações antes de postar.</p>' + (S.fontes.length ? Object.keys(groups).sort().map(function (g) {
      return '<section class="card section"><h3 style="margin-bottom:6px">' + esc(g) + '</h3><ul class="fontes">' + groups[g].map(function (x) {
        return '<li><a href="' + esc(x.url) + '" target="_blank" rel="noopener">' + esc(x.titulo || hostOf(x.url)) + '</a> <button class="linkbtn" data-act="edit-fonte" data-id="' + x.id + '">editar</button></li>';
      }).join('') + '</ul></section>';
    }).join('') : '<div class="empty card"><p>Nenhuma fonte ainda.</p></div>');
    return { body: body, actions: '<button class="btn btn-primary" data-act="edit-fonte">' + icon('plus') + '<span class="hide-mobile">Nova fonte</span></button>' };
  }
  ACT['edit-fonte'] = function (el) {
    var id = el.getAttribute('data-id');
    var f = id ? clone(byId(S.fontes, id)) : { titulo: '', url: '', categoria: '' };
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = f; UI.draftKey = '~fonte';
    var cats = S.fontes.map(function (x) { return x.categoria; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; });
    var body = '<div class="form-grid" style="grid-template-columns:1fr">' + inputField('Link', 'url', 'url', { placeholder: 'https://…' }) + inputField('Nome', 'titulo', 'text', { placeholder: 'Ex.: Receita Federal — notícias' }) +
      '<div class="field"><label for="f-cat">Categoria</label><input id="f-cat" type="text" list="fcats" data-bind="categoria" value="' + esc(f.categoria) + '" placeholder="Oficial, Notícias…"><datalist id="fcats">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist></div></div>';
    var foot = (id ? '<button class="btn btn-danger" data-act="del-fonte" data-id="' + id + '" style="margin-right:auto">Excluir</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="save-fonte">Salvar</button>';
    openSheet(id ? 'Editar fonte' : 'Nova fonte', body, foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  ACT['save-fonte'] = function () {
    var f = UI.draft;
    if (!/^https?:\/\//.test(String(f.url || ''))) { toast('Cole um link que comece com https://', true); return; }
    if (!f.titulo) f.titulo = hostOf(f.url);
    saveItem('fontes', f).then(function () { closeSheet(); toast('Fonte salva.'); renderView(); }, fail);
  };
  ACT['del-fonte'] = function (el) {
    if (!confirm('Excluir esta fonte?')) return;
    deleteItem('fontes', el.getAttribute('data-id')).then(function () { closeSheet(); renderView(); }, fail);
  };

  /* ================================================================== */
  /* Configurações: Google Agenda (ponte) e Comercial (Calendly)          */
  /* ================================================================== */
  function gasSteps() {
    if (!S.gScript) {
      api('GET', 'google?script=1').then(function (r) { S.gScript = r.script; if (UI.route && ['config', 'agenda'].indexOf(UI.route.name) >= 0) renderView(); }, fail);
    }
    return '<ol class="steps-ios small" style="margin-top:12px">' +
      '<li>Toque em <b>Copiar código</b> abaixo. Depois entre em <a href="https://script.google.com/home/projects/create" target="_blank" rel="noopener"><b>script.google.com</b></a> logada na conta Google da sua agenda (abre um projeto novo).</li>' +
      '<li>Apague o que estiver escrito e cole o código. Clique no disquete (Salvar).<br><button class="btn btn-sm" style="margin-top:6px" data-act="copy-gas" ' + (S.gScript ? '' : 'disabled') + '>' + icon('copy') + 'Copiar código</button></li>' +
      '<li><b>Implantar → Nova implantação</b> → engrenagem → <b>App da Web</b>. “Executar como”: <b>Eu</b>; “Quem pode acessar”: <b>Qualquer pessoa</b> → <b>Implantar</b>.</li>' +
      '<li>Autorize: sua conta → <b>Avançado</b> → <b>Acessar projeto</b> → <b>Permitir</b>.</li>' +
      '<li>Copie o <b>URL do app da Web</b> e cole aqui.</li></ol>' +
      '<div class="field"><input type="url" id="gas-url" placeholder="https://script.google.com/macros/s/…/exec"></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn btn-sm" data-act="gas-connect">Conectar pelo Apps Script</button></div>';
  }
  function googleSection() {
    var g = S.google || {};
    if (g.configured) {
      var cals = gCals();
      return '<div class="alert good"><span class="ico"></span><div class="grow small"><b>Conectado</b>' + (g.email ? ' · ' + esc(g.email) : '') +
        '<div class="tiny">' + (g.modo === 'google' ? 'Pelo login do Google' : 'Pela ponte do Apps Script') + '</div></div>' +
        '<div class="btn-row">' + (g.client ? '<a class="btn btn-sm" href="' + esc(g.start_url) + '">Trocar de conta</a>' : '') + '<button class="btn btn-sm" data-act="gas-disconnect">Desconectar</button></div></div>' +
        '<div class="field" style="margin-top:14px"><label for="mk-cal">Agenda de marketing e conteúdo</label><select id="mk-cal">' +
        '<option value="">— não gravar conteúdos no Google —</option>' + cals.map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === g.marketing_id ? ' selected' : '') + '>' + esc(c.nome) + '</option>'; }).join('') + '</select>' +
        '<div class="help">Conteúdos com data entram sozinhos nesta agenda (e saem se você tirar a data ou excluir). O calendário de Conteúdos mostra só esta agenda.</div></div>' +
        '<h3 style="margin:16px 0 6px">Suas agendas</h3><div class="cal-legend">' + cals.map(function (c) { return '<span class="cal-tog" ' + evStyle(c.cor) + '><i></i><span>' + esc(c.nome) + (c.id === g.marketing_id ? ' <b>(marketing)</b>' : '') + '</span></span>'; }).join('') + '</div>' +
        '<button class="btn btn-sm" data-act="ag-refresh" style="margin-top:10px">Atualizar lista de agendas</button>';
    }
    var https = /^https:/.test(g.redirect_uri || '');
    var setup = '<p class="small"><b>Configuração única</b> (uns 10 minutos, no computador). Depois disso, conectar ou trocar de e-mail é só tocar em “Conectar com Google”.</p>' +
      (https ? '' : '<div class="alert warn"><span class="ico"></span><div class="grow small">O Google só aceita sites com <b>https://</b>. Ative o certificado SSL na sua hospedagem antes.</div></div>') +
      '<ol class="steps-ios small" style="margin-top:10px">' +
      '<li>Abra <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener"><b>console.cloud.google.com</b></a> e crie um projeto chamado <b>Recontar Gestão</b>.</li>' +
      '<li>Ative a agenda: <a href="https://console.cloud.google.com/apis/library/calendar-json.googleapis.com" target="_blank" rel="noopener"><b>Google Calendar API</b></a> → <b>Ativar</b>.</li>' +
      '<li>Em <a href="https://console.cloud.google.com/auth/overview" target="_blank" rel="noopener"><b>Google Auth Platform</b></a> → <b>Começar</b>: nome do app <b>Recontar Gestão</b>, seu e-mail, público <b>Externo</b> → Criar. Depois, em <b>Público</b>, toque em <b>Publicar app</b> (assim a conexão não expira em 7 dias).</li>' +
      '<li>Em <b>Clientes</b> → <b>Criar cliente</b> → tipo <b>Aplicativo da Web</b>. Em “URIs de redirecionamento autorizados”, cole:<br><span class="kbd" style="word-break:break-all">' + esc(g.redirect_uri || '') + '</span> <button class="btn btn-sm btn-ghost" data-act="copy" data-text="' + esc(g.redirect_uri || '') + '">' + icon('copy') + 'Copiar</button><br>→ <b>Criar</b>.</li>' +
      '<li>Copie o <b>ID do cliente</b> e a <b>Chave secreta do cliente</b> e cole aqui.</li></ol>' +
      '<div class="form-grid"><div class="field"><label for="gc-id">ID do cliente</label><input type="text" id="gc-id" value="' + esc(g.client_id || '') + '" placeholder="…apps.googleusercontent.com"></div>' +
      '<div class="field"><label for="gc-secret">Chave secreta do cliente</label><input type="password" id="gc-secret" placeholder="' + (g.client ? 'Guardada — cole outra para trocar' : 'GOCSPX-…') + '"></div></div>' +
      '<div class="btn-row" style="margin-top:8px"><button class="btn btn-sm btn-primary" data-act="gclient-save">Salvar</button></div>';
    var oauth = g.client && !UI.gEdit ?
      '<div class="connect-google"><a class="btn btn-primary" href="' + esc(g.start_url) + '">' + icon('google') + 'Conectar com Google</a>' +
      '<p class="small muted" style="margin:8px 0 0">Você escolhe o e-mail e autoriza. Se aparecer “O Google não verificou este app”, toque em <b>Avançado</b> → <b>Acessar Recontar Gestão</b>.</p>' +
      '<button class="linkbtn" data-act="gclient-edit" style="margin-top:8px">Ver ou trocar a configuração do Google Cloud</button></div>' : setup;
    if (g.client) {
      return oauth + '<details class="alt-method"><summary>Outra forma: ponte do Apps Script</summary>' + gasSteps() + '</details>';
    }
    return gasSteps() + '<details class="alt-method"><summary>Outra forma: botão “Conectar com Google” (precisa de configuração no Google Cloud)</summary>' + oauth + '</details>';
  }
  ACT['gclient-edit'] = function () { UI.gEdit = true; renderView(); };
  ACT['gclient-save'] = function () {
    var id = (($('#gc-id') || {}).value || '').trim(), secret = (($('#gc-secret') || {}).value || '').trim();
    if (!id || (!secret && !(S.google && S.google.client))) { toast('Cole o ID do cliente e a chave secreta.', true); return; }
    api('POST', 'google/client', { id: id, secret: secret }).then(function (g) { S.google = g; UI.gEdit = false; toast('Configuração salva. Agora toque em “Conectar com Google”.'); renderView(); }, fail);
  };
  ACT['copy-gas'] = function () { copyText(S.gScript || ''); };
  ACT['gas-connect'] = function (el) {
    var url = (($('#gas-url') || {}).value || '').trim();
    if (!url) { toast('Cole o URL do app da Web.', true); return; }
    el.disabled = true; el.textContent = 'Conectando…';
    api('POST', 'google', { url: url }).then(function (g) {
      S.google = g; S.gm = {}; gmAt = {};
      toast('Google Agenda conectado! ' + gCals().length + ' agendas encontradas.');
      loadAll();
    }, function (e) { fail(e); el.disabled = false; el.textContent = 'Conectar'; });
  };
  ACT['gas-disconnect'] = function () {
    if (!confirm('Desconectar o Google Agenda do app?')) return;
    api('POST', 'google', { url: '' }).then(function (g) { S.google = g; S.gm = {}; renderView(); }, fail);
  };
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'mk-cal') return;
    var id = e.target.value;
    toast('Atualizando a agenda de marketing…');
    api('POST', 'google/config', { marketing_id: id }).then(function (g) {
      S.google = g; S.gm = {}; gmAt = {};
      toast(id ? 'Pronto! Os conteúdos com data estão nessa agenda.' : 'Conteúdos não serão gravados no Google.');
      loadAll();
    }, fail);
  });

  function comercialSection(D) {
    var tipos = arr(D.s.calendly && D.s.calendly.tipos);
    return '<div class="form-grid">' + inputField('Link principal do Calendly', 's.calendly.url', 'url', { full: true, placeholder: 'https://calendly.com/…' }) + '</div>' +
      '<h3 style="margin:16px 0 8px">Tipos de reunião</h3>' + tipos.map(function (t, i) {
        return '<div class="dna-edit" style="margin-bottom:10px"><div class="form-grid">' + inputField('Nome', 's.calendly.tipos.' + i + '.nome', 'text') + inputField('Duração (min)', 's.calendly.tipos.' + i + '.duracao', 'number') +
          inputField('Link', 's.calendly.tipos.' + i + '.url', 'url', { full: true }) + inputField('Para que serve', 's.calendly.tipos.' + i + '.desc', 'text', { full: true }) + '</div>' +
          '<button class="btn btn-sm btn-ghost btn-danger" data-act="cal-del" data-i="' + i + '">' + icon('trash') + 'Remover</button></div>';
      }).join('') + '<button class="btn btn-sm" data-act="cal-add">' + icon('plus') + 'Adicionar tipo de reunião</button>' +
      '<h3 style="margin:18px 0 6px">Ver as próximas reuniões no app (opcional)</h3>' +
      '<p class="small muted">No Calendly: <b>Integrações → API e webhooks → Gerar novo token</b>. Copie o token e cole aqui. Ele fica guardado só no seu WordPress.</p>' +
      '<div class="btn-row"><input type="password" id="cal-token" placeholder="' + (S.calendly && S.calendly.token ? 'Conectado — cole outro para trocar' : 'Token pessoal do Calendly') + '" style="flex:1;min-width:200px">' +
      '<button class="btn btn-sm btn-primary" data-act="cal-token">Conectar</button>' + (S.calendly && S.calendly.token ? '<button class="btn btn-sm" data-act="cal-token-off">Desconectar</button>' : '') + '</div>';
  }
  ACT['cal-add'] = function () { UI.draft.s.calendly = UI.draft.s.calendly || { url: '', tipos: [] }; UI.draft.s.calendly.tipos = arr(UI.draft.s.calendly.tipos); UI.draft.s.calendly.tipos.push({ nome: '', duracao: 30, url: '', desc: '' }); markDirty(); renderView(); };
  ACT['cal-del'] = function (el) { UI.draft.s.calendly.tipos.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };
  ACT['cal-token'] = function () {
    var t = (($('#cal-token') || {}).value || '').trim();
    if (!t) { toast('Cole o token do Calendly.', true); return; }
    api('POST', 'calendly/token', { token: t }).then(function (r) { S.calendly = null; toast('Calendly conectado' + (r.nome ? ' (' + r.nome + ')' : '') + '!'); renderView(); }, fail);
  };
  ACT['cal-token-off'] = function () { api('POST', 'calendly/token', { token: '' }).then(function () { S.calendly = null; renderView(); }, fail); };

  /* ================================================================== */
  /* Datas estratégicas: uma página só, com "para que serve" em cada data */
  /* ================================================================== */
  function isFiscal(d) { return d.tipo === 'fiscal' || d.tipo === 'ambos'; }
  function isConteudo(d) { return d.tipo === 'conteudo' || d.tipo === 'ambos' || !d.tipo || !!String(d.ideia || '').trim(); }
  function dataTags(d) {
    return '<div class="chips data-tags">' + (isFiscal(d) ? '<span class="chip c-red">Prazo fiscal</span>' : '') +
      (isConteudo(d) ? '<span class="chip c-yellow">Bom pra criar conteúdo</span>' : '') + '</div>';
  }

  /* Avisos dos sites oficiais (o site consulta sozinho, duas vezes por dia) junto da data que eles podem mudar. */
  var OFI_MUDA = /adia|prorrog|poste?rga|ficam? para|efeitos da decis|antecipa|nov[oa]s? (prazo|data)|prazos? (para|de|da|do)|altera/i;
  var OFI_TEMA = [
    [/reforma|cnpj t|\bcbs\b/i, /cnpj|inconstitucionalidade|reforma tribut/i],
    [/\bmei\b|simei/i, /\bmei\b|simei|microempreendedor/i],
    [/defis|simples/i, /simples nacional|defis/i],
    [/fgts|inss/i, /fgts|dctfweb|esocial/i],
    [/irpf|carn[êe]/i, /irpf|imposto de renda|carn[êe]/i],
    [/13º/i, /13º|d[ée]cimo terceiro/i]
  ];
  function ofiDa(d) {
    if (!isFiscal(d)) return [];
    var temas = OFI_TEMA.filter(function (t) { return t[0].test(d.titulo); });
    return arr(S.oficial).filter(function (n) {
      return n.url !== d.fonte && OFI_MUDA.test(n.titulo) && temas.some(function (t) { return t[1].test(n.titulo); });
    }).slice(0, 2);
  }
  function fonteNome(u) {
    return /cgibs/.test(u) ? 'Comitê Gestor do IBS' : /receita/.test(u) ? 'Receita Federal' : /fazenda/.test(u) ? 'Ministério da Fazenda' : /senado/.test(u) ? 'Senado' : /planalto/.test(u) ? 'Planalto' : String(u).replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
  }
  function dataCard(d, post) {
    var ofi = ofiDa(d), ed = CFG.gerente;
    return '<div class="alert warn data-card"' + (ed ? ' data-act="data-ed" data-id="' + d.id + '" role="button" tabindex="0"' : '') + '><div class="grow"><b>' + esc(d.titulo) + '</b>' + dataTags(d) +
      '<div class="small">' + esc(d.descricao) + (post && d.ideia ? '<br>' + esc(d.ideia) : '') + '</div>' +
      (d.fonte || ofi.length ? '<div class="data-ofi">' + (d.fonte ? '<a href="' + esc(d.fonte) + '" data-act="abre-fora">' + icon('link') + '<span>' + esc(fonteNome(d.fonte)) + '</span></a>' : '') +
        ofi.map(function (n) { return '<a href="' + esc(n.url) + '" data-act="abre-fora" title="' + esc(n.titulo) + '">' + icon('link') + '<span><b>' + esc(n.fonte) + ', ' + fmtDate(n.data) + '</b> ' + esc(n.titulo) + '</span></a>'; }).join('') + '</div>' : '') +
      '</div>' + (post ? '<button class="btn btn-sm" data-act="from-data" data-id="' + d.id + '">Criar post</button>' : '') + '</div>';
  }
  ACT['abre-fora'] = function (el) { var u = el.getAttribute('href') || ''; if (/^https?:/.test(u)) window.open(u, '_blank', 'noopener'); };
  ACT['data-ed'] = function (el) {
    var d = byId(S.datas, el.getAttribute('data-id'));
    if (!d) return;
    var prev = UI.draft, prevKey = UI.draftKey, w = nextOccurrence(d, new Date(new Date().toDateString())) || new Date(+d.ano || new Date().getFullYear(), Math.max(0, +d.mes - 1), +d.dia);
    UI.draft = Object.assign(clone(d), { _data: iso(w), _rep: +d.ano ? 'uma' : (+d.mes ? 'ano' : 'mes') }); UI.draftKey = '~data';
    openSheet('Data', '<div class="form-grid">' + inputField('Título', 'titulo', 'text', { full: true }) +
      '<div class="field"><label for="dt-d">Dia</label><input id="dt-d" type="date" data-bind="_data" value="' + esc(UI.draft._data) + '"></div>' +
      '<div class="field"><label for="dt-r">Repete</label><select id="dt-r" data-bind="_rep">' + [['uma', 'Não repete'], ['mes', 'Todo mês'], ['ano', 'Todo ano']].map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === UI.draft._rep ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="field full"><label for="dt-t">Descrição</label><textarea id="dt-t" rows="4" data-bind="descricao">' + esc(d.descricao) + '</textarea></div>' +
      inputField('Fonte oficial', 'fonte', 'url', { full: true, placeholder: 'https://' }) + '</div>',
      '<button class="btn btn-danger" data-act="data-del" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="data-save">Salvar</button>',
      function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  ACT['data-save'] = function (el) {
    var d = UI.draft, p = String(d._data || '').split('-');
    if (!String(d.titulo || '').trim() || p.length !== 3) { toast('Preencha o título e o dia.', true); return; }
    el.disabled = true;
    var dia = d._data, x = Object.assign({}, d, { dia: +p[2], mes: d._rep === 'mes' ? 0 : +p[1], ano: d._rep === 'uma' ? +p[0] : null });
    saveItem('datas', x).then(function () {
      closeSheet(); UI.agSel = UI.calSel = dia; var m = parseISO(dia); UI.agMonth = UI.calMonth = new Date(m.getFullYear(), m.getMonth(), 1);
      toast('Data salva.'); renderView();
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['data-del'] = function () {
    var d = UI.draft;
    if (!confirm('Excluir “' + d.titulo + '”?')) return;
    deleteItem('datas', d.id).then(function () { closeSheet(); toast('Data excluída.'); renderView(); }, fail);
  };

  ACT.df = function (el) { UI.df = el.getAttribute('data-f'); renderView(); };
  /* ================================================================== */
  /* Financeiro — painel, lançamentos, extrato, comprovantes              */
  /* ================================================================== */
  var FIN_TIPO_NOME = { receita: 'Receita', despesa: 'Despesa', investimento: 'Investimento', aporte: 'Aporte do sócio', retirada: 'Retirada do sócio' };
  var FORMAS = ['Pix', 'Transferência', 'Boleto', 'Cartão de crédito', 'Cartão de débito', 'Dinheiro', 'Débito automático'];
  var FIN_DEF_CATS = {
    receita: ['Honorários mensais', 'Consultoria', 'Serviços avulsos', 'Abertura de empresa', 'Imposto de Renda (IRPF)', 'Outras receitas', 'Rendimentos financeiros'],
    fixa: ['Pró-labore', 'Salários e encargos', 'Aluguel / coworking', 'Internet e telefone', 'Softwares e sistemas', 'Contabilidade e certificado digital', 'Energia e água', 'Plano de saúde', 'Tarifas bancárias', 'Seguros', 'Anuidade do conselho'],
    variavel: ['Impostos (DAS / ISS)', 'Comissões', 'Taxas de cartão e boletos', 'Anúncios e marketing', 'Material de escritório', 'Transporte e deslocamento', 'Alimentação', 'Terceirizados / freelancers', 'Cursos e eventos', 'Outras despesas'],
    investimento: ['Equipamentos e computadores', 'Mobiliário', 'Capacitação e mentorias', 'Site e identidade visual', 'Aplicação financeira'],
    socio: ['Aporte de capital', 'Distribuição de lucros', 'Empréstimo do sócio']
  };
  // Palavras do extrato → categoria (o app também aprende com o que você já classificou).
  var FIN_REGRAS = [
    [/\b(simples nacional|iss|issqn|darf|receita federal|inss|gps|irpj|csll|pis|cofins)\b|(^|(pag|pgto|pagto|boleto|imposto|guia|deb)\w*\.?\s+)das\b/i, 'despesa', 'Impostos (DAS / ISS)'],
    [/pro.?labore/i, 'despesa', 'Pró-labore'],
    [/(tarifa|tar\.|cesta|pacote de servi|manut.*conta|iof)/i, 'despesa', 'Tarifas bancárias'],
    [/(vivo|claro|tim\b|oi fibra|net servi|internet|telefon)/i, 'despesa', 'Internet e telefone'],
    [/(google|microsoft|adobe|canva|notion|dropbox|apple\.com|icloud|zoom|calendly|hostinger|hostgator|locaweb|dominio|registro\.br|wordpress|chatgpt|openai|anthropic|claude)/i, 'despesa', 'Softwares e sistemas'],
    [/(facebk|facebook|meta ads|instagram|google ads|tiktok ads)/i, 'despesa', 'Anúncios e marketing'],
    [/\b(uber|99 ?app|99pop|cabify|posto|combust|estaciona|shell|ipiranga)/i, 'despesa', 'Transporte e deslocamento'],
    [/(ifood|restaurante|lanchonete|padaria|cafe|café)/i, 'despesa', 'Alimentação'],
    [/(aluguel|coworking|condominio|condomínio)/i, 'despesa', 'Aluguel / coworking'],
    [/(neoenergia|cemig|enel|light|copel|celpe|caesb|sabesp|energia|agua|água)/i, 'despesa', 'Energia e água'],
    [/(unimed|amil|bradesco saude|sulamerica|hapvida|plano de saude)/i, 'despesa', 'Plano de saúde'],
    [/(certificado digital|crc|conselho regional)/i, 'despesa', 'Anuidade do conselho'],
    [/\b(emprestimo|financiamento|consorcio)/i, 'despesa', 'Empréstimos e financiamentos', 'fixa'],
    [/\b(notebook|informatica|computador|celular|eletro|equipamento)/i, 'despesa', 'Equipamentos e computadores'],
    [/\b(movel|moveis|mobiliario)\b/i, 'despesa', 'Mobiliário'],
    [/\b(curso|faculdade|treinamento)/i, 'despesa', 'Cursos e eventos'],
    [/(rendimento|rend pago|juros|remunera)/i, 'receita', 'Rendimentos financeiros'],
    [/(honorario|honorário|mensalidade)/i, 'receita', 'Honorários mensais'],
    [/(consultoria|mentoria)/i, 'receita', 'Consultoria']
  ];

  // Filtros de cada aba. ano: '2026' ou 'todos'; per: 'ano', 't1'..'t4' ou '01'..'12'.
  var LANC_MAX = 150;
  var FIN_ANO = String(new Date().getFullYear()), FIN_MES = ('0' + (new Date().getMonth() + 1)).slice(-2);
  UI.fin = { ano: FIN_ANO, per: 'ano' };
  function lanLimpo() { return { ano: FIN_ANO, per: FIN_MES, busca: '', tipo: '', cat: '', status: '', cliente: '', fornecedor: '', forma: '', max: LANC_MAX }; }
  UI.lan = lanLimpo();
  UI.apo = { ano: 'todos', per: 'ano', tipo: '', socio: '' };
  UI.inv = { ano: 'todos', per: 'ano', cat: '', status: '' };

  function finCfg() {
    var f = Object.assign({ capital_social: 0, saldo_inicial: 0, saldo_data: '', meta: 0, aliquota: 6, reserva_meses: 6 }, S.settings.fin || {});
    var c = f.categorias || {};
    f.categorias = {};
    Object.keys(FIN_DEF_CATS).forEach(function (k) { f.categorias[k] = arr(c[k]).length ? c[k] : FIN_DEF_CATS[k]; });
    return f;
  }
  function brl(v, noCents) {
    v = num(v);
    return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: noCents ? 0 : 2, maximumFractionDigits: noCents ? 0 : 2 });
  }
  function brlShort(v) {
    var a = Math.abs(v), s = v < 0 ? '−' : '';
    if (a >= 1e6) return s + 'R$ ' + (a / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi';
    if (a >= 1e4) return s + 'R$ ' + Math.round(a / 1000).toLocaleString('pt-BR') + ' mil';
    if (a >= 1e3) return s + 'R$ ' + (a / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil';
    return s + 'R$ ' + Math.round(a).toLocaleString('pt-BR');
  }
  /** Aceita "1.234,56", "1234.56", "-R$ 50,00", "(50,00)". */
  function parseValor(s) {
    if (typeof s === 'number') return s;
    s = String(s || '').trim();
    if (!s) return 0;
    var neg = /^-|^\(|-$|\bD$/i.test(s.replace(/R\$\s*/i, '').trim()) || /^−/.test(s);
    s = s.replace(/[^\d,.]/g, '');
    if (s.indexOf(',') >= 0 && s.indexOf('.') >= 0) {
      if (s.lastIndexOf(',') > s.lastIndexOf('.')) s = s.replace(/\./g, '').replace(',', '.');
      else s = s.replace(/,/g, '');
    } else if (s.indexOf(',') >= 0) {
      s = s.replace(',', '.');
    } else if ((s.match(/\./g) || []).length > 1 || /\.\d{3}$/.test(s)) {
      s = s.replace(/\./g, '');
    }
    var n = parseFloat(s);
    return isFinite(n) ? (neg ? -n : n) : 0;
  }
  function ym(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1); }
  function ymLabel(k, long) { var p = k.split('-'); return long ? MESES[+p[1] - 1] + ' de ' + p[0] : MES_CURTO[+p[1] - 1] + '/' + p[0].slice(2); }
  function ymAdd(k, n) { var p = k.split('-'); return ym(new Date(+p[0], +p[1] - 1 + n, 1)); }
  function ymRange(a, b) { var out = []; var k = a; while (k <= b && out.length < 240) { out.push(k); k = ymAdd(k, 1); } return out; }

  /** Meses de um filtro ano + período; null = todos os anos. */
  function perMeses(F) {
    if (F.ano === 'todos') return null;
    if (/^t[1-4]$/.test(F.per)) { var a = F.ano + '-' + pad((+F.per.slice(1) - 1) * 3 + 1); return ymRange(a, ymAdd(a, 2)); }
    if (F.per !== 'ano') return [F.ano + '-' + F.per];
    return ymRange(F.ano + '-01', F.ano + '-12');
  }
  function perRotulo(ms) {
    if (!ms) return 'Todos os anos';
    if (ms.length === 12) return 'Ano de ' + ms[0].slice(0, 4);
    if (ms.length === 3) return (Math.floor((+ms[0].slice(5, 7) - 1) / 3) + 1) + 'º trimestre de ' + ms[0].slice(0, 4);
    return ymLabel(ms[0], true);
  }
  function finMonths() { return perMeses(UI.fin); }
  function finPeriodLabel() { return perRotulo(finMonths()); }

  function lancs() { return arr(S.lancamentos); }
  /** Dia em que o dinheiro entrou ou saiu de verdade. */
  function dataCaixa(l) { return l.pago_em || l.data; }
  function isPend(l) { return l.status === 'pendente'; }
  function isLate(l) { return isPend(l) && l.data && l.data < todayISO(); }
  function natureza(l) {
    if (l.tipo !== 'despesa') return '';
    if (l.natureza === 'fixa' || l.natureza === 'variavel') return l.natureza;
    var c = finCfg().categorias;
    return c.fixa.indexOf(l.categoria) >= 0 ? 'fixa' : 'variavel';
  }
  function isImposto(l) { return l.tipo === 'despesa' && /imposto|\bdas\b|\biss\b|darf|tribut/i.test(l.categoria || ''); }
  function sinal(l) { return (l.tipo === 'receita' || l.tipo === 'aporte') ? 1 : -1; }

  /**
   * Soma os meses pedidos: só o que foi pago ou recebido, no dia em que foi.
   * Em aberto (aReceber, aPagar, invAberto) pelo vencimento.
   * Aporte, retirada e investimento ficam separados: não entram em receita, despesa nem lucro.
   */
  function finTotals(months) {
    var set = {}; months.forEach(function (k) { set[k] = 1; });
    var t = { receita: 0, recebido: 0, aReceber: 0, despesa: 0, pago: 0, aPagar: 0, fixa: 0, variavel: 0, imposto: 0, investimento: 0, invAberto: 0, aporte: 0, retirada: 0, nReceitas: 0, clientes: {}, porCat: {}, porCatRec: {}, porCliente: {}, porFornecedor: {} };
    var soma = function (o, k, v) { o[k] = (o[k] || 0) + v; };
    lancs().forEach(function (l) {
      var v = Math.abs(num(l.valor)), pend = isPend(l);
      if (pend && l.data && set[l.data.slice(0, 7)]) { if (l.tipo === 'receita') t.aReceber += v; else if (l.tipo === 'despesa') t.aPagar += v; else if (l.tipo === 'investimento') t.invAberto += v; }
      if (pend) return;
      var d = dataCaixa(l);
      if (!d || !set[d.slice(0, 7)]) return;
      if (l.tipo === 'receita') {
        t.receita += v; t.nReceitas++; t.recebido += v;
        soma(t.porCliente, (l.cliente || '').trim() || 'Sem cliente informado', v);
        if (l.cliente) t.clientes[slugify(l.cliente)] = 1;
        soma(t.porCatRec, l.categoria || 'A classificar', v);
      } else if (l.tipo === 'despesa') {
        t.despesa += v; t.pago += v;
        if (isImposto(l)) t.imposto += v;
        if (natureza(l) === 'fixa') t.fixa += v; else t.variavel += v;
        soma(t.porCat, l.categoria || 'A classificar', v);
        soma(t.porFornecedor, (l.cliente || '').trim() || 'Sem fornecedor informado', v);
      } else if (l.tipo === 'investimento') t.investimento += v;
      else if (l.tipo === 'aporte') t.aporte += v;
      else if (l.tipo === 'retirada') t.retirada += v;
    });
    t.lucro = t.receita - t.despesa;
    t.margem = t.receita ? 100 * t.lucro / t.receita : 0;
    t.nClientes = Object.keys(t.clientes).length;
    t.ticket = t.nClientes ? t.receita / t.nClientes : (t.nReceitas ? t.receita / t.nReceitas : 0);
    var varSemImp = t.variavel;
    t.mc = t.receita - varSemImp; // margem de contribuição
    t.mcPct = t.receita ? t.mc / t.receita : 0;
    t.equilibrio = t.mcPct > 0 ? t.fixa / t.mcPct : 0;
    t.caixaPeriodo = t.recebido + t.aporte - t.pago - t.investimento - t.retirada;
    return t;
  }
  /** Saldo em caixa até uma data (só o que foi pago/recebido). */
  function saldoAte(dateISO) {
    var f = finCfg();
    var s = num(f.saldo_inicial), from = f.saldo_data || '';
    lancs().forEach(function (l) {
      var d = dataCaixa(l);
      if (isPend(l) || !d || d > dateISO || (from && d < from)) return;
      s += sinal(l) * Math.abs(num(l.valor));
    });
    return s;
  }
  /** A conta do saldo, parte por parte. */
  function saldoParts(dateISO) {
    var f = finCfg(), from = f.saldo_data || '';
    var o = { inicial: num(f.saldo_inicial), from: from, receita: 0, despesa: 0, aporte: 0, investimento: 0, retirada: 0, pendRec: 0, pendPag: 0, nPend: 0 };
    lancs().forEach(function (l) {
      var d = isPend(l) ? l.data : dataCaixa(l);
      if (!d || d > dateISO || (from && d < from)) return;
      var v = Math.abs(num(l.valor));
      if (isPend(l)) { o.nPend++; if (sinal(l) > 0) o.pendRec += v; else o.pendPag += v; return; }
      o[l.tipo] = (o[l.tipo] || 0) + v;
    });
    o.total = o.inicial + o.receita + o.aporte - o.despesa - o.investimento - o.retirada;
    return o;
  }
  function lastDayISO(k) { var p = k.split('-'); return iso(new Date(+p[0], +p[1], 0)); }

  /* ------------------------------------------------------------------ */
  /* Gráficos (SVG desenhado na largura real da tela)                     */
  /* ------------------------------------------------------------------ */
  var FIN_CHARTS = {};
  function chartBox(key, title, sub, legend, draw, opts) {
    FIN_CHARTS[key] = draw;
    opts = opts || {};
    return '<section class="card fin-chart"><div class="card-head"><div><h2>' + esc(title) + '</h2>' + (sub ? '<div class="tiny muted">' + sub + '</div>' : '') + '</div></div>' +
      (legend ? '<div class="viz-legend">' + legend + '</div>' : '') +
      '<div class="viz" data-chart="' + key + '" style="height:' + (opts.h || 220) + 'px"></div>' + (opts.foot || '') + '</section>';
  }
  function legendItem(cls, label, shape) { return '<span><i class="sw ' + cls + (shape ? ' ' + shape : '') + '"></i>' + esc(label) + '</span>'; }
  function niceMax(v) {
    if (v <= 0) return 1;
    var e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e;
    var n = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10;
    return n * e;
  }
  function axisTicks(min, max) {
    var step = niceMax((Math.max(Math.abs(max), Math.abs(min)) || 1) / 4);
    var lo = min < 0 ? -Math.ceil(-min / step) * step : 0;
    var top = Math.ceil(max / step) * step || step;
    var t = []; for (var v = lo; v <= top + 1e-9; v += step) t.push(v);
    return t;
  }
  function svgOpen(w, h, label) { return '<svg width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label) + '">'; }
  function gridY(ticks, y, x0, x1) {
    return ticks.map(function (v) {
      var yy = Math.round(y(v)) + .5;
      return '<line class="' + (v === 0 ? 'axis' : 'grid') + '" x1="' + x0 + '" x2="' + x1 + '" y1="' + yy + '" y2="' + yy + '"/>' +
        '<text class="tick" x="' + (x0 - 6) + '" y="' + (yy + 4) + '" text-anchor="end">' + esc(brlShort(v).replace('R$ ', '')) + '</text>';
    }).join('');
  }
  /** Barra com ponta arredondada (4px) do lado oposto à base. */
  function barPath(x, y0, y1, w) {
    var r = Math.min(4, w / 2, Math.abs(y1 - y0));
    if (y1 < y0) return 'M' + x + ',' + y0 + 'V' + (y1 + r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y1 + ' ' + (x + w) + ',' + (y1 + r) + 'V' + y0 + 'Z';
    return 'M' + x + ',' + y0 + 'V' + (y1 - r) + 'Q' + x + ',' + y1 + ' ' + (x + r) + ',' + y1 + 'H' + (x + w - r) + 'Q' + (x + w) + ',' + y1 + ' ' + (x + w) + ',' + (y1 - r) + 'V' + y0 + 'Z';
  }
  function tipAttr(title, rows) {
    return ' data-tip="' + esc(JSON.stringify({ t: title, r: rows })) + '"';
  }

  /** Barras agrupadas por mês: séries = [{k, label, cls, values[]}] */
  function drawGrouped(el, months, series) {
    var W = el.clientWidth, H = el.clientHeight, L = 44, R = 6, T = 8, B = 24;
    var all = []; series.forEach(function (s) { all = all.concat(s.values); });
    var ticks = axisTicks(Math.min.apply(null, all.concat([0])), Math.max.apply(null, all.concat([0])));
    var lo = ticks[0], hi = ticks[ticks.length - 1];
    var y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo); };
    var bw = (W - L - R) / months.length;
    var gap = 2, inner = Math.max(2, Math.min(22, (bw * 0.7 - gap * (series.length - 1)) / series.length));
    var every = Math.ceil(months.length / Math.max(1, Math.floor((W - L) / 46)));
    var out = svgOpen(W, H, 'Gráfico de barras') + gridY(ticks, y, L, W - R);
    months.forEach(function (k, i) {
      var gx = L + i * bw + (bw - (inner * series.length + gap * (series.length - 1))) / 2;
      series.forEach(function (s, j) {
        var v = s.values[i];
        if (v) out += '<path class="' + s.cls + '" d="' + barPath(gx + j * (inner + gap), y(0), y(v), inner) + '"/>';
      });
      if (i % every === 0) out += '<text class="tick" x="' + (L + i * bw + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(ymLabel(k).split('/')[0]) + '</text>';
      out += '<rect class="hit" x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (H - T - B) + '"' +
        tipAttr(ymLabel(k, true), series.map(function (s) { return [s.cls, s.label, brl(s.values[i])]; })) + '/>';
    });
    el.innerHTML = out + '</svg>';
  }
  /** Lucro mês a mês: barras para cima (lucro) e para baixo (prejuízo). */
  function drawLucro(el, months, values) {
    var W = el.clientWidth, H = el.clientHeight, L = 44, R = 6, T = 8, B = 24;
    var ticks = axisTicks(Math.min.apply(null, values.concat([0])), Math.max.apply(null, values.concat([0])));
    var lo = ticks[0], hi = ticks[ticks.length - 1];
    var y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo); };
    var bw = (W - L - R) / months.length, w = Math.max(3, Math.min(26, bw * 0.55));
    var every = Math.ceil(months.length / Math.max(1, Math.floor((W - L) / 46)));
    var out = svgOpen(W, H, 'Lucro por mês') + gridY(ticks, y, L, W - R);
    months.forEach(function (k, i) {
      var v = values[i], x = L + i * bw + (bw - w) / 2;
      if (v) out += '<path class="' + (v >= 0 ? 's1' : 's2') + '" d="' + barPath(x, y(0), y(v), w) + '"/>';
      if (i % every === 0) out += '<text class="tick" x="' + (L + i * bw + bw / 2) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(ymLabel(k).split('/')[0]) + '</text>';
      out += '<rect class="hit" x="' + (L + i * bw) + '" y="' + T + '" width="' + bw + '" height="' + (H - T - B) + '"' + tipAttr(ymLabel(k, true), [[v >= 0 ? 's1' : 's2', v >= 0 ? 'Lucro' : 'Prejuízo', brl(v)]]) + '/>';
    });
    el.innerHTML = out + '</svg>';
  }
  /** Linha com área (saldo em caixa). */
  function drawLine(el, months, values, label) {
    var W = el.clientWidth, H = el.clientHeight, L = 44, R = 10, T = 10, B = 24;
    var ticks = axisTicks(Math.min.apply(null, values.concat([0])), Math.max.apply(null, values.concat([0])));
    var lo = ticks[0], hi = ticks[ticks.length - 1];
    var y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo); };
    var step = months.length > 1 ? (W - L - R) / (months.length - 1) : 0;
    var x = function (i) { return months.length > 1 ? L + i * step : (L + W - R) / 2; };
    var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); });
    var every = Math.ceil(months.length / Math.max(1, Math.floor((W - L) / 46)));
    var out = svgOpen(W, H, label) + gridY(ticks, y, L, W - R);
    out += '<path class="area s3" d="M' + x(0) + ',' + y(Math.max(lo, 0)) + 'L' + pts.join('L') + 'L' + x(values.length - 1) + ',' + y(Math.max(lo, 0)) + 'Z"/>';
    out += '<polyline class="line s3" points="' + pts.join(' ') + '"/>';
    var hw = months.length > 1 ? step : W - L - R;
    months.forEach(function (k, i) {
      if (i % every === 0) out += '<text class="tick" x="' + x(i) + '" y="' + (H - 6) + '" text-anchor="middle">' + esc(ymLabel(k).split('/')[0]) + '</text>';
      out += '<g class="pt"><line class="cross" x1="' + x(i) + '" x2="' + x(i) + '" y1="' + T + '" y2="' + (H - B) + '"/><circle class="dot s3" cx="' + x(i) + '" cy="' + y(values[i]) + '" r="4.5"/>' +
        '<rect class="hit" x="' + (x(i) - hw / 2) + '" y="' + T + '" width="' + hw + '" height="' + (H - T - B) + '"' + tipAttr(ymLabel(k, true), [['s3', label, brl(values[i])]]) + '/></g>';
    });
    var last = values.length - 1;
    out += '<text class="dlabel" x="' + Math.min(x(last), W - R) + '" y="' + Math.max(12, y(values[last]) - 10) + '" text-anchor="end">' + esc(brlShort(values[last])) + '</text>';
    el.innerHTML = out + '</svg>';
  }

  /** Mini-gráfico dos cartões: só a forma do ano, com o valor ao passar o mouse ou tocar. */
  function drawSpark(el, months, values, cls, label) {
    var W = el.clientWidth, H = el.clientHeight, hi = Math.max.apply(null, values.concat([0])), lo = Math.min.apply(null, values.concat([0])), T = 5, B = 3;
    var y = function (v) { return hi === lo ? H - B : T + (H - T - B) * (hi - v) / (hi - lo); };
    var step = months.length > 1 ? (W - 8) / (months.length - 1) : 0, x = function (i) { return 4 + i * step; };
    var pts = values.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); });
    var out = svgOpen(W, H, label + ' por mês') + '<path class="area ' + cls + '" d="M' + x(0) + ',' + y(0) + 'L' + pts.join('L') + 'L' + x(values.length - 1) + ',' + y(0) + 'Z"/><polyline class="line ' + cls + '" points="' + pts.join(' ') + '"/>';
    months.forEach(function (k, i) {
      out += '<g class="pt"><circle class="dot ' + cls + '" cx="' + x(i) + '" cy="' + y(values[i]) + '" r="4"/><rect class="hit" x="' + (x(i) - step / 2) + '" y="0" width="' + (step || W) + '" height="' + H + '"' + tipAttr(ymLabel(k, true), [[cls, label, brl(values[i])]]) + '/></g>';
    });
    el.innerHTML = out + '</svg>';
  }
  function arco(cx, cy, r, a0, a1) {
    var p = function (a) { return (cx + r * Math.sin(a)).toFixed(2) + ',' + (cy - r * Math.cos(a)).toFixed(2); };
    return 'M' + p(a0) + 'A' + r + ',' + r + ' 0 ' + (a1 - a0 > Math.PI ? 1 : 0) + ' 1 ' + p(a1);
  }
  /** Anel da margem: quanto sobra de cada R$ 100 que entram. */
  function anelMargem(m) {
    var p = Math.max(0, Math.min(100, m)), a = 2 * Math.PI * Math.min(.9999, p / 100);
    return '<svg class="fk-anel" viewBox="0 0 64 64" role="img" aria-label="Margem ' + fmtPct(m) + '"><circle cx="32" cy="32" r="27" class="anel-f"/>' + (p > 0 ? '<path class="anel-v" d="' + arco(32, 32, 27, 0, a) + '"/>' : '') + '<text x="32" y="36.5" text-anchor="middle">' + String(Math.round(m)).replace('-', '−') + '%</text></svg>';
  }
  /** Rosca com o resultado no centro. partes = [[classe, nome, valor]] */
  function rosca(partes, titulo, valor) {
    var tot = partes.reduce(function (a, p) { return a + p[2]; }, 0);
    if (!tot) return '<p class="muted small">Nada recebido nem pago no período.</p>';
    var vis = partes.filter(function (p) { return p[2] > 0; }), folga = vis.length > 1 ? .022 : 0, a = 0;
    return '<div class="rosca"><div class="rosca-g"><svg viewBox="0 0 200 200" role="img" aria-label="' + esc(partes.map(function (p) { return p[1] + ' ' + brl(p[2]); }).join(', ')) + '">' + vis.map(function (p) {
      var f = Math.min(1.9999 * Math.PI, 2 * Math.PI * p[2] / tot), d = arco(100, 100, 82, a + folga / 2, Math.max(a + folga / 2 + .01, a + f - folga / 2)); a += f;
      return '<path class="fatia ' + p[0] + '" d="' + d + '"' + tipAttr(p[1], [[p[0], brl(p[2]), fmtPct(pct(p[2], tot))]]) + '/>';
    }).join('') + '</svg><div class="rosca-c"><span>' + esc(titulo) + '</span><b class="' + (valor < 0 ? 'neg' : '') + '">' + esc(brl(valor, true).replace('-', '−')) + '</b></div></div><div class="stack-legend">' + partes.map(function (p) {
      return '<div><i class="sw ' + p[0] + '"></i><span>' + esc(p[1]) + '</span><b>' + esc(brl(p[2], true)) + '</b><small>' + fmtPct(pct(p[2], tot)) + '</small></div>';
    }).join('') + '</div></div>';
  }

  /** Barras horizontais (HTML) com o valor escrito ao lado. */
  function hbars(obj, total, cls, max, emptyMsg) {
    var items = Object.keys(obj).map(function (k) { return [k, obj[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (!items.length) return '<p class="muted small">' + esc(emptyMsg) + '</p>';
    if (items.length > max) {
      var rest = items.slice(max - 1).reduce(function (a, x) { return a + x[1]; }, 0);
      items = items.slice(0, max - 1).concat([['Outros', rest]]);
    }
    var top = items[0][1] || 1;
    return '<div class="hbars">' + items.map(function (x) {
      return '<div class="hbar"' + tipAttr(x[0], [[cls, brl(x[1]), fmtPct(pct(x[1], total)) + ' do total']]) + '><div class="hbar-top"><span>' + esc(x[0]) + '</span><b>' + esc(brl(x[1], true)) + ' <small>' + fmtPct(pct(x[1], total)) + '</small></b></div>' +
        '<div class="hbar-track"><span class="' + cls + '" style="width:' + Math.max(1.5, 100 * x[1] / top) + '%"></span></div></div>';
    }).join('') + '</div>';
  }
  /** Barra única dividida em partes (composição). */
  function stackBar(parts) {
    var tot = parts.reduce(function (a, p) { return a + p[2]; }, 0);
    if (!tot) return '<p class="muted small">Sem despesas no período.</p>';
    return '<div class="stack">' + parts.filter(function (p) { return p[2] > 0; }).map(function (p) {
      return '<span class="' + p[0] + '" style="flex:' + p[2] + '"' + tipAttr(p[1], [[p[0], brl(p[2]), fmtPct(pct(p[2], tot))]]) + '></span>';
    }).join('') + '</div><div class="stack-legend">' + parts.map(function (p) {
      return '<div><i class="sw ' + p[0] + '"></i><span>' + esc(p[1]) + '</span><b>' + esc(brl(p[2], true)) + '</b><small>' + fmtPct(pct(p[2], tot)) + '</small></div>';
    }).join('') + '</div>';
  }

  /* Tooltip único, por delegação */
  var tipEl = null;
  function showTip(target, ev) {
    var d; try { d = JSON.parse(target.getAttribute('data-tip')); } catch (e) { return; }
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'viz-tip'; tipEl.setAttribute('role', 'tooltip'); document.body.appendChild(tipEl); }
    tipEl.innerHTML = '<b>' + esc(d.t) + '</b>' + d.r.map(function (r) { return '<div><i class="sw ' + esc(r[0]) + '"></i><span>' + esc(r[1]) + '</span><em>' + esc(r[2]) + '</em></div>'; }).join('');
    tipEl.style.display = 'block';
    $all('.viz-on').forEach(function (x) { x.classList.remove('viz-on'); });
    var g = target.closest('.pt') || target;
    g.classList.add('viz-on');
    var bx = target.getBoundingClientRect();
    var cx = ev && ev.clientX != null && ev.type !== 'focus' ? ev.clientX : bx.left + bx.width / 2;
    var tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - tw - 8, cx - tw / 2));
    var top = bx.top - th - 8;
    if (top < 8) top = Math.min(window.innerHeight - th - 8, bx.top + 12);
    tipEl.style.left = left + 'px'; tipEl.style.top = top + 'px';
  }
  function hideTip() { if (tipEl) tipEl.style.display = 'none'; $all('.viz-on').forEach(function (x) { x.classList.remove('viz-on'); }); }
  document.addEventListener('pointermove', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (t) showTip(t, e); else if (tipEl && tipEl.style.display === 'block') hideTip();
  }, { passive: true });
  document.addEventListener('pointerdown', function (e) {
    var t = e.target.closest && e.target.closest('[data-tip]');
    if (t) showTip(t, e); else hideTip();
  }, { passive: true });
  window.addEventListener('scroll', hideTip, { passive: true });

  function mountCharts(c) {
    $all('[data-chart]', c).forEach(function (el) { var fn = FIN_CHARTS[el.getAttribute('data-chart')]; if (fn && el.clientWidth) fn(el); });
  }
  var finResize = null;
  window.addEventListener('resize', function () {
    clearTimeout(finResize);
    finResize = setTimeout(function () { var c = $('#content'); if (c && $('[data-chart]', c)) mountCharts(c); }, 150);
  });

  /* ------------------------------------------------------------------ */
  /* Painel financeiro                                                    */
  /* ------------------------------------------------------------------ */
  /** Abas do Financeiro, iguais em todas as telas. */
  function finAbas(on) {
    return '<div class="chips setor-abas fin-abas">' + [['financeiro', 'Painel'], ['lancamentos', 'Lançamentos'], ['aportes', 'Aportes e retiradas'], ['investimentos', 'Investimentos']].map(function (a) {
      return '<a class="toggle" href="#/' + a[0] + '"' + (a[0] === on ? ' aria-pressed="true" aria-current="page"' : '') + '>' + esc(NOMES_CUSTOM[a[0]] || a[1]) + '</a>';
    }).join('') + '</div>';
  }
  function finFiltros(sub, html) {
    return '<div class="fin-bar"><div class="fin-sub">' + sub + '</div><div class="fin-filtros">' + html + '</div></div>';
  }
  function filtroPeriodo(g, todos) {
    return ddFiltro(todos ? 'ff.anot' : 'ff.ano', 'Ano', g, 'ano') + (UI[g].ano === 'todos' ? '' : ddFiltro('ff.per', 'Período', g, 'per'));
  }
  /** Cartão do topo: linha colorida, valor, comparação e mini-gráfico. */
  function finCard(cls, rot, valor, sub, extra, chart) {
    if (chart) FIN_CHARTS['sp-' + cls] = chart;
    return '<div class="card fin-kpi ' + cls + '"><div class="fk-rot">' + esc(rot) + '</div><div class="fk-meio"><div><div class="fk-val">' + esc(valor.replace('-', '−')) + '</div><div class="fk-sub">' + sub + '</div></div>' + (extra || '') + '</div>' +
      (chart ? '<div class="viz spark" data-chart="sp-' + cls + '"></div>' : '') + '</div>';
  }
  function comparacao(cur, prev, rotulo, invert) {
    if (!prev) return 'Sem valores em ' + esc(rotulo);
    var d = 100 * (cur - prev) / Math.abs(prev);
    if (Math.abs(d) < 0.05) return 'Igual a ' + esc(rotulo);
    return '<span class="delta ' + ((invert ? d < 0 : d > 0) ? 'up' : 'down') + '">' + (d > 0 ? '+' : '−') + fmtPct(Math.abs(d)) + '</span> vs ' + esc(rotulo);
  }
  function finMov(attr, rot, v, sub) { return '<button type="button" class="card fin-mov" ' + attr + '><span>' + esc(rot) + '</span><b' + (v < 0 ? ' class="neg"' : '') + '>' + esc(brl(v).replace('-', '−')) + '</b><small>' + esc(sub) + '</small></button>'; }
  /** Do número do Painel para a aba dele, no mesmo período. */
  ACT['fin-mov'] = function (el) {
    var v = el.getAttribute('data-v'), F = v === 'aportes' ? UI.apo : UI.inv;
    F.ano = UI.fin.ano; F.per = UI.fin.per; if (v === 'aportes') { F.tipo = el.getAttribute('data-t'); F.socio = ''; } else { F.cat = F.status = ''; }
    go('#/' + v);
  };
  function linhaValor(rot, v, cls) { return '<div><span>' + esc(rot) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(brl(v).replace('-', '−')) + '</b></div>'; }

  VIEWS.financeiro = function () {
    var f = finCfg();
    var all = lancs();
    if (!all.length) {
      return {
        title: 'Financeiro', actions: finActions(),
        body: finAbas('financeiro') + '<div class="empty card"><h2>Vamos organizar o financeiro</h2><p>Comece de um destes jeitos:</p>' +
          '<div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn btn-primary" data-act="fin-new">' + icon('plus') + 'Lançar receita ou despesa</button>' +
          '<button class="btn" data-act="fin-import">' + icon('upload') + 'Importar extrato do banco</button><button class="btn" data-act="fin-cfg">' + icon('gear') + 'Capital social e metas</button></div>' +
          '<p class="small muted" style="margin-top:16px">Dica: no app do banco, exporte o extrato em <b>PDF</b> ou <b>OFX</b>, ou tire um print, e importe aqui. O app separa receitas e despesas e sugere as categorias.</p></div>'
      };
    }
    var hoje = todayISO(), agora = ym(new Date()), ano = UI.fin.ano;
    var months = finMonths(), span = months.length, rot = finPeriodLabel();
    var t = finTotals(months);
    var antes = months.map(function (k) { return ymAdd(k, -span); }), p = finTotals(antes), rotAntes = perRotulo(antes);
    // O ano inteiro, mês a mês (gráficos)
    var meses = ymRange(ano + '-01', ano + '-12'), tm = meses.map(function (k) { return finTotals([k]); }), ta = finTotals(meses);
    var ate = ano === agora.slice(0, 4) ? meses.filter(function (k) { return k <= agora; }).length : 12; // mini-gráfico não desenha meses que ainda não chegaram
    var serie = function (campo) { return tm.slice(0, ate).map(function (x) { return x[campo]; }); };
    var lastK = months[span - 1], dSaldo = lastK >= agora ? hoje : lastDayISO(lastK), saldo = saldoAte(dSaldo);
    var fimMedia = lastK > agora ? agora : lastK, ult12 = ymRange(ymAdd(fimMedia, -11), fimMedia).map(function (k) { return finTotals([k]).despesa; }).filter(function (v) { return v > 0; });
    var mediaDesp = ult12.reduce(function (a, v) { return a + v; }, 0) / Math.max(1, ult12.length);
    var metaPer = num(f.meta) * span;

    var recDesp = all.filter(function (l) { return l.tipo === 'receita' || l.tipo === 'despesa'; });
    var aRecTot = 0, aPagTot = 0, venc = 0, vencRec = 0, prox7 = [], in7 = iso(addDays(new Date(), 7));
    recDesp.forEach(function (l) {
      if (!isPend(l)) return;
      if (l.tipo === 'receita') aRecTot += Math.abs(num(l.valor)); else aPagTot += Math.abs(num(l.valor));
      if (isLate(l)) { venc++; if (l.tipo === 'receita') vencRec++; }
      if (l.data && l.data >= hoje && l.data <= in7) prox7.push(l);
    });
    var semClass = recDesp.filter(function (l) { return !l.categoria; }).length;

    var alerts = '';
    if (venc) alerts += '<a class="alert warn" href="#/lancamentos?status=vencido"><div class="grow"><b>' + venc + ' conta' + (venc > 1 ? 's' : '') + ' vencida' + (venc > 1 ? 's' : '') + '</b> ainda em aberto.</div>' + icon('next') + '</a>';
    if (semClass) alerts += '<a class="alert info" href="#/lancamentos?cat=__sem"><div class="grow"><b>' + semClass + ' lançamento' + (semClass > 1 ? 's' : '') + ' sem categoria.</b> Classifique para a análise ficar certa.</div>' + icon('next') + '</a>';
    if (t.receita && t.lucro < 0) alerts += '<div class="alert warn"><div class="grow">As despesas passaram as receitas em <b>' + esc(brl(-t.lucro)) + '</b> no período.</div></div>';

    var spark = function (cls, campo, rotulo) { return function (el) { drawSpark(el, meses.slice(0, campo === 'pend' ? 12 : ate), campo === 'pend' ? tm.map(function (x) { return x.aReceber + x.aPagar; }) : serie(campo), cls, rotulo); }; };
    var kpis = '<div class="grid grid-4 fin-kpis">' +
      finCard('k-rec', 'Receitas', brl(t.receita), comparacao(t.receita, p.receita, rotAntes) + (metaPer ? '<br>' + fmtPct(pct(t.receita, metaPer)) + ' da meta de ' + esc(brl(metaPer, true)) : ''), '', spark('s1', 'receita', 'Receitas')) +
      finCard('k-desp', 'Despesas', brl(t.despesa), comparacao(t.despesa, p.despesa, rotAntes, true), '', spark('s2', 'despesa', 'Despesas')) +
      finCard('k-res' + (t.lucro < 0 ? ' neg' : ''), 'Resultado líquido', brl(t.lucro), 'Margem do período', anelMargem(t.margem), null).replace(/<\/div>$/, '<div class="viz spark" data-chart="sp-res"></div></div>') +
      finCard('k-pend', 'Pendências', brl(t.aReceber + t.aPagar), '<span class="fk-par"><span>A receber</span><b>' + esc(brl(t.aReceber)) + '</b></span><span class="fk-par"><span>A pagar</span><b>' + esc(brl(t.aPagar)) + '</b></span>', '', spark('s4', 'pend', 'Em aberto')) +
      '</div>';
    // Entra e sai do caixa sem ser receita nem despesa: vem direto das abas Aportes e retiradas e Investimentos.
    var movs = '<div class="grid grid-4 fin-movs">' + finMov('data-act="fin-saldo" data-d="' + dSaldo + '"', 'Saldo em caixa', saldo, 'Em ' + fmtDate(dSaldo)) +
      finMov('data-act="fin-mov" data-v="aportes" data-t="aporte"', 'Aportes', t.aporte, 'Entrou do sócio') + finMov('data-act="fin-mov" data-v="aportes" data-t="retirada"', 'Retiradas', t.retirada, 'Saiu para o sócio') +
      finMov('data-act="fin-mov" data-v="investimentos"', 'Investimentos', t.investimento, t.invAberto ? brl(t.invAberto) + ' a pagar' : 'Pago no período') + '</div>';
    FIN_CHARTS['sp-res'] = spark('s3', 'lucro', 'Resultado');

    var verbos = ['Recebimentos', 'Pagamentos'];
    var c1 = chartBox('recdesp', 'Receitas e despesas', 'O que foi recebido e pago, mês a mês', legendItem('s1', 'Receitas') + legendItem('s2', 'Despesas'), function (el) {
      drawGrouped(el, meses, [{ cls: 's1', label: 'Receitas', values: tm.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tm.map(function (x) { return x.despesa; }) }]);
    }, { h: 260 }).replace('<div class="viz-legend">', '<div class="fin-tot">' + linhaValor('Receitas ' + ano, ta.receita, 'in') + linhaValor('Despesas ' + ano, ta.despesa, 'out') + linhaValor('Resultado ' + ano, ta.lucro) + '</div><div class="viz-legend">');
    var c2 = chartBox('lucro', 'Lucro mês a mês', 'Receitas menos despesas', legendItem('s1', 'Lucro') + legendItem('s2', 'Prejuízo'), function (el) {
      drawLucro(el, meses, tm.map(function (x) { return x.lucro; }));
    });
    var mesesSaldo = meses.filter(function (k) { return k <= agora; }); if (!mesesSaldo.length) mesesSaldo = [agora];
    var c3 = chartBox('saldo', 'Saldo em caixa', 'No fim de cada mês, com aportes, retiradas e investimentos', '', function (el) {
      drawLine(el, mesesSaldo, mesesSaldo.map(function (k) { return saldoAte(k === agora ? hoje : lastDayISO(k)); }), 'Saldo');
    }).replace('<div class="viz"', '<div class="fin-tot">' + linhaValor('Em ' + fmtDate(dSaldo), saldo) + '<button class="btn btn-sm" data-act="fin-saldo" data-d="' + dSaldo + '">Ver a conta</button></div><div class="viz"');
    var circ = '<section class="card"><div class="card-head"><div><h2>Composição do período</h2><div class="tiny muted">' + 'Receitas e despesas realizadas' + '</div></div></div>' + rosca([['s1', 'Receitas', t.receita], ['s2', 'Despesas', t.despesa]], 'Resultado', t.lucro) + '</section>';
    var lista = function (titulo, obj, total, cls, vazio, extra) { return '<section class="card"><div class="card-head"><h2>' + titulo + '</h2></div>' + hbars(obj, total, cls, 7, vazio) + (extra || '') + '</section>'; };
    var clis = lista(verbos[0] + ' por cliente', t.porCliente, t.receita, 's1', 'Sem receitas no período.', t.receita ? concentracao(t) : '');
    var forn = lista(verbos[1] + ' por fornecedor', t.porFornecedor, t.despesa, 's2', 'Sem despesas no período.');
    var serv = lista(verbos[0] + ' por categoria', t.porCatRec, t.receita, 's1', 'Sem receitas no período.');
    var cats = lista(verbos[1] + ' por categoria', t.porCat, t.despesa, 's2', 'Sem despesas no período.');
    var comp = '<section class="card"><div class="card-head"><h2>Despesas fixas e variáveis</h2></div>' + stackBar([['s3', 'Fixas', t.fixa], ['s4', 'Variáveis', t.variavel]]) + '</section>';

    var nVenc = function (n) { return n ? n + ' vencida' + (n > 1 ? 's' : '') : 'Nenhuma vencida'; };
    var contas = '<section class="card"><div class="card-head"><h2>Contas a receber e a pagar</h2><a class="btn btn-sm btn-ghost" href="#/lancamentos?status=pendente">Ver todas</a></div>' +
      '<div class="ind-grid two">' + indic('A receber', brl(aRecTot), nVenc(vencRec)) + indic('A pagar', brl(aPagTot), nVenc(venc - vencRec)) + '</div>' +
      (prox7.length ? '<div class="field-label" style="margin:14px 0 4px">Próximos 7 dias</div><div class="list">' + prox7.sort(function (a, b) { return a.data < b.data ? -1 : 1; }).slice(0, 6).map(lancRow).join('') + '</div>' : '') + '</section>';
    var dre = '<section class="card"><div class="card-head"><h2>DRE simplificada</h2><span class="tiny muted">' + esc(rot) + '</span></div>' + dreTable(t) + '</section>';
    var res = num(f.reserva_meses) || 6;
    var ind = '<section class="card"><div class="card-head"><h2>Indicadores do período</h2><span class="tiny muted">' + esc(rot) + '</span></div><div class="ind-grid">' +
      indic('Despesas fixas', brl(t.fixa), fmtPct(pct(t.fixa, t.receita)) + ' da receita') +
      indic('Despesas variáveis', brl(t.variavel), fmtPct(pct(t.variavel, t.receita)) + ' da receita') +
      indic('Impostos', brl(t.imposto), 'Carga tributária ' + fmtPct(pct(t.imposto, t.receita))) +
      indic('Imposto estimado', brl(t.receita * num(f.aliquota) / 100), 'Alíquota de ' + fmtPct(num(f.aliquota)) + ' (ajuste em Configurar)') +
      indic('Ponto de equilíbrio', t.equilibrio ? brl(t.equilibrio / span) + '/mês' : '—', 'Faturamento mínimo para não ter prejuízo') +
      indic('Margem de contribuição', fmtPct(t.mcPct * 100), 'O que sobra de cada R$ 100 depois dos custos variáveis') +
      indic('Ticket médio', brl(t.ticket), 'Receita por cliente') +
      indic('Reserva de emergência', mediaDesp ? fmtPct(Math.min(999, pct(saldo, mediaDesp * res))) : '—', 'Meta de ' + res + ' meses de despesas (' + brl(mediaDesp * res, true) + ')') +
      '</div></section>';

    var body = finAbas('financeiro') + finFiltros('Dados de: <b>' + esc(rot) + '</b>', filtroPeriodo('fin')) +
      finBlocks({ alertas: alerts, kpis: kpis, movimentos: movs, recdesp: c1, rosca: circ, lucro: c2, saldo: c3, composicao: comp, categorias: cats, clientes: clis, fornecedores: forn, servicos: serv, contas: contas, dre: dre, indicadores: ind });
    return { title: 'Financeiro', actions: finActions(), body: body, wide: true, mount: mountCharts };
  };
  function finActions() {
    return '<button class="btn" data-act="fin-cfg" aria-label="Configurar">' + icon('gear') + '<span class="hide-mobile">Configurar</span></button>' +
      '<button class="btn" data-act="fin-export">' + icon('download') + '<span class="hide-mobile">Exportar</span></button>' +
      '<button class="btn btn-primary" data-act="fin-new">' + icon('plus') + '<span class="hide-mobile">Lançar</span></button>';
  }
  function indic(label, value, hint) {
    return '<div class="ind"><span>' + esc(label) + '</span><b>' + esc(value) + '</b><small>' + esc(hint) + '</small></div>';
  }
  function concentracao(t) {
    var vals = Object.keys(t.porCliente).map(function (k) { return t.porCliente[k]; }).sort(function (a, b) { return b - a; });
    var top = pct(vals[0], t.receita);
    var msg = top >= 30 ? 'O maior cliente representa <b>' + fmtPct(top) + '</b> da receita. Acima de 30% é risco: se ele sair, o caixa sente.' : 'Receita bem distribuída: o maior cliente é <b>' + fmtPct(top) + '</b> do total.';
    return '<p class="small" style="margin:12px 0 0">' + msg + '</p>';
  }
  function dreTable(t) {
    var impEst = t.imposto;
    var varSemImp = t.variavel - t.imposto;
    var liq = t.receita - impEst;
    var mc = liq - varSemImp;
    var op = mc - t.fixa;
    var cx = op - t.investimento - t.retirada + t.aporte;
    var row = function (label, v, cls, base) {
      return '<tr class="' + (cls || '') + '"><td>' + esc(label) + '</td><td class="num">' + esc(brl(v || 0).replace('-', '−')) + '</td><td class="num muted">' + (t.receita && v ? fmtPct(pct(v, t.receita)).replace('-', '−') : '—') + '</td></tr>';
    };
    return '<div class="table-wrap dre"><table><tbody>' +
      row('Receita bruta (serviços)', t.receita, 'strong') +
      row('(−) Impostos sobre o faturamento', -impEst) +
      row('= Receita líquida', liq, 'sub') +
      row('(−) Despesas variáveis', -varSemImp) +
      row('= Margem de contribuição', mc, 'sub') +
      row('(−) Despesas fixas', -t.fixa) +
      row('= Lucro operacional', op, 'total ' + (op >= 0 ? 'pos' : 'neg')) +
      row('(−) Investimentos', -t.investimento) +
      row('(−) Distribuição de lucros', -t.retirada) +
      row('(+) Aportes do sócio', t.aporte) +
      row('= Resultado no caixa', cx, 'sub') +
      '</tbody></table></div>';
  }

  ACT['fin-saldo'] = function (el) {
    var d = el.getAttribute('data-d') || todayISO();
    var o = saldoParts(d);
    var row = function (t, v, cls) { return '<tr class="' + (cls || '') + '"><td>' + t + '</td><td class="num">' + esc(brl(v).replace('-', '−')) + '</td></tr>'; };
    var body = '<p class="small">É o dinheiro que deveria estar <b>na conta da empresa</b> em ' + fmtDate(d) + '. Ele soma tudo o que <b>já foi recebido ou pago</b> desde o saldo inicial, não só o mês que está na tela.</p>' +
      '<div class="table-wrap dre"><table><tbody>' +
      row('Saldo inicial' + (o.from ? ' em ' + fmtDate(o.from) : ' (não informado)'), o.inicial) +
      row('(+) Receitas recebidas', o.receita) +
      row('(+) Aportes do sócio', o.aporte) +
      row('(−) Despesas pagas', -o.despesa) +
      row('(−) Investimentos', -o.investimento) +
      row('(−) Retiradas / lucros', -o.retirada) +
      row('= Saldo em caixa', o.total, 'total ' + (o.total >= 0 ? 'pos' : 'neg')) + '</tbody></table></div>' +
      (o.nPend ? '<p class="tiny muted" style="margin-top:8px">Não entram no saldo ' + o.nPend + ' lançamento' + (o.nPend > 1 ? 's' : '') + ' em aberto: ' + esc(brl(o.pendRec)) + ' a receber e ' + esc(brl(o.pendPag)) + ' a pagar. Quando receita e despesa do mês dão o mesmo valor, o saldo ainda pode ter dinheiro de meses anteriores, do saldo inicial ou de aportes.</p>' :
        '<p class="tiny muted" style="margin-top:8px">Quando receita e despesa do mês dão o mesmo valor, o saldo ainda pode ter dinheiro de meses anteriores, do saldo inicial ou de aportes.</p>') +
      (LEITURA ? '' : '<h3 style="margin:18px 0 6px">Acertar com o banco</h3><p class="small muted" style="margin:0 0 8px">Abra o app do banco e digite o saldo da conta da empresa hoje. O app ajusta o saldo inicial para bater.</p>' +
      '<div class="btn-row"><input id="saldo-banco" type="text" inputmode="decimal" placeholder="Saldo no banco hoje (R$)" style="flex:1;min-width:160px"><button class="btn btn-primary" data-act="fin-saldo-acertar">Acertar</button></div>');
    openSheet('Como o saldo é calculado', body);
  };
  ACT['fin-saldo-acertar'] = function () {
    var inp = $('#saldo-banco');
    if (!inp || !inp.value.trim()) { toast('Digite o saldo que aparece no banco.', true); return; }
    var banco = parseValor(inp.value), f = finCfg(), hoje = todayISO();
    var atual = saldoAte(hoje);
    var from = f.saldo_data;
    if (!from) { from = lancs().map(function (l) { return l.data; }).filter(Boolean).sort()[0] || hoje; }
    var novo = Math.round((num(f.saldo_inicial) + banco - atual) * 100) / 100;
    api('POST', 'settings', { fin: { saldo_inicial: novo, saldo_data: from } }).then(function (s) {
      S.settings = s; closeSheet(); toast('Pronto: o saldo agora bate com o banco (' + brl(banco) + ').'); renderView();
    }, fail);
  };
  /* ------------------------------------------------------------------ */
  /* Lançamentos                                                          */
  /* ------------------------------------------------------------------ */
  function catColor(l) {
    if (l.tipo === 'receita') return 'green';
    if (l.tipo === 'investimento') return 'blue';
    if (l.tipo === 'aporte' || l.tipo === 'retirada') return 'purple';
    return natureza(l) === 'fixa' ? 'orange' : 'yellow';
  }
  function lancRow(l) {
    var d = parseISO(l.data);
    var v = Math.abs(num(l.valor)) * sinal(l);
    var st = isLate(l) ? chip(l.tipo === 'receita' ? 'Atrasado' : 'Vencido', 'red') : isPend(l) ? chip(l.tipo === 'receita' ? 'A receber' : 'A pagar', 'gray') : '';
    return '<div class="row lanc" data-act="fin-edit" data-id="' + l.id + '">' +
      '<div class="date-badge"><b>' + (d ? d.getDate() : '–') + '</b><span>' + (d ? MES_CURTO[d.getMonth()] : '') + '</span></div>' +
      '<div class="grow"><div class="title">' + esc(l.descricao || l.categoria || FIN_TIPO_NOME[l.tipo] || 'Lançamento') + '</div>' +
      '<div class="meta">' + (l.categoria ? chip(l.categoria, catColor(l)) : chip('A classificar', 'red')) + st +
      (l.cliente ? '<span class="tiny muted">' + esc(l.cliente) + '</span>' : '') + (arr(l.anexos).length ? '<span class="tiny muted clip" title="Comprovante anexado">' + arr(l.anexos).length + '</span>' : '') + '</div></div>' +
      '<div class="amount ' + (v >= 0 ? 'in' : 'out') + '">' + (v >= 0 ? '+ ' : '− ') + esc(brl(Math.abs(v)).replace('R$', 'R$')) + '</div></div>';
  }
  function porData(a, b) { return (b.data || '') < (a.data || '') ? -1 : (b.data || '') > (a.data || '') ? 1 : b.id - a.id; }
  function noPeriodo(F) { var ms = perMeses(F); return function (l) { return !ms || (l.data && ms.indexOf(l.data.slice(0, 7)) >= 0); }; }
  function statusOk(l, st) { return !st || (st === 'vencido' ? isLate(l) : st === 'pendente' ? isPend(l) : !isPend(l)); }
  function filteredLancs() {
    var F = UI.lan, per = noPeriodo(F), q = slugify(F.busca);
    return lancs().filter(function (l) {
      if ((l.tipo !== 'receita' && l.tipo !== 'despesa') || !per(l) || !statusOk(l, F.status)) return false;
      if (F.tipo && (F.tipo === 'fixa' || F.tipo === 'variavel' ? natureza(l) !== F.tipo : l.tipo !== F.tipo)) return false;
      if (F.cat === '__sem') { if (l.categoria) return false; } else if (F.cat && l.categoria !== F.cat) return false;
      if (F.cliente && (l.tipo !== 'receita' || l.cliente !== F.cliente)) return false;
      if (F.fornecedor && (l.tipo !== 'despesa' || l.cliente !== F.fornecedor)) return false;
      if (F.forma && l.forma !== F.forma) return false;
      return !q || slugify([l.descricao, l.categoria, l.cliente, l.observacoes, l.forma, l.banco].join(' ')).indexOf(q) >= 0;
    }).sort(porData);
  }
  /* Clientes e fornecedores: os cadastrados em Configurar + os que já foram usados. */
  function nomesDe(kind) {
    var f = S.settings.fin || {}, seen = {}, out = [];
    var add = function (n) { n = String(n || '').trim(); var k = slugify(n); if (n && !seen[k]) { seen[k] = 1; out.push(n); } };
    arr(kind === 'cliente' ? f.clientes : kind === 'fornecedor' ? f.fornecedores : []).forEach(add);
    var cnt = {};
    lancs().forEach(function (l) { var n = (l.cliente || '').trim(); if (n && nomeTipo(l.tipo) === kind) cnt[n] = (cnt[n] || 0) + 1; });
    Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).forEach(add);
    return out;
  }
  /** Nome de quem pagou/recebeu num Pix ou TED do extrato. */
  function nomeDoExtrato(desc) {
    var s = String(desc || '');
    var k = s.search(/(^|[^a-z])(pix|ted|doc|transf)/i);
    if (k < 0) return '';
    s = s.slice(k).replace(/^[^a-z]*(pix|ted|doc|transf[a-zà-ú.]*)/i, '');
    var prev;
    do { prev = s; s = s.replace(/^[\s\-–:*.,\d\/"']*(recebid[oa]s?|enviad[oa]s?|receb\.?|env\.?|cred\.?|deb\.?|pix|ted|doc|de|da|do|para|pelo|pela|cp|p\/)(?=[\s\-–:.]|$)/i, ''); } while (s !== prev);
    s = s.replace(/^[\s\-–:*.,\d\/]+/, '').split(/\s[-–|]\s|\s(?:cpf|cnpj|ag|agencia|conta|banco)\b|\d/i)[0].replace(/[^A-Za-zÀ-ú .'&]/g, ' ').replace(/\s+/g, ' ').trim();
    if (s.length < 3) return '';
    return s.toLowerCase().replace(/(^|\s)([a-zà-ú])/g, function (x, a, b) { return a + b.toUpperCase(); }).replace(/\s(Da|De|Do|Das|Dos|E)(?=\s)/g, function (x) { return x.toLowerCase(); }).replace(/\bLtda\b/, 'LTDA').slice(0, 60);
  }
  /* Tabelas do financeiro: o que é escolha é menu suspenso e salva na hora; tocar na linha abre o lançamento. */
  var LANC_TAB = [{ k: 'data', t: 'Data' }, { k: 'descricao', t: 'Descrição' }, { k: 'valor', t: 'Valor' }, { k: 'tipo', t: 'Tipo' }, { k: 'categoria', t: 'Categoria' }, { k: 'nome', t: 'Cliente / fornecedor' }, { k: 'status', t: 'Situação' }, { k: 'forma', t: 'Forma' }, { k: 'natureza', t: 'Fixa ou variável' }];
  var APO_TAB = [{ k: 'data', t: 'Data' }, { k: 'descricao', t: 'Descrição' }, { k: 'valor', t: 'Valor' }, { k: 'tipo', t: 'Movimento' }, { k: 'nome', t: 'Sócio' }, { k: 'categoria', t: 'Motivo' }, { k: 'status', t: 'Situação' }, { k: 'forma', t: 'Forma' }];
  var INV_TAB = [{ k: 'data', t: 'Data' }, { k: 'descricao', t: 'Descrição' }, { k: 'valor', t: 'Valor' }, { k: 'categoria', t: 'Categoria' }, { k: 'status', t: 'Situação' }, { k: 'forma', t: 'Forma' }];
  var LANC_CEL = (function () {
    var dd = function (lista, l, k, cheio) { return '<td>' + ddBtn(lista, l[k], false, 'data-ent="lancamentos" data-id="' + l.id + '" data-k="' + k + '"' + (cheio ? ' data-cheio="1"' : '')) + '</td>'; };
    return {
      data: function (l) { return '<td class="lt-data">' + (l.data ? fmtDate(l.data) : '—') + (isLate(l) ? ' ' + chip('Vencido', 'red') : '') + '</td>'; },
      descricao: function (l) { var n = arr(l.anexos).length; return '<td class="lt-desc">' + esc(l.descricao || l.categoria || FIN_TIPO_NOME[l.tipo] || '') + (exLerParc(l.parcela) ? ' <span class="tiny muted">Parcela ' + l.parcela.replace('/', ' de ') + '</span>' : '') + (n ? '<span class="lt-anexo" title="' + n + ' comprovante' + (n > 1 ? 's' : '') + '">' + icon('clip') + n + '</span>' : '') + '</td>'; },
      valor: function (l) { return '<td class="lt-valor ' + (sinal(l) > 0 ? 'in' : 'out') + '">' + (sinal(l) > 0 ? '+ ' : '− ') + esc(brl(Math.abs(num(l.valor)))) + '</td>'; },
      tipo: function (l) { return dd('fi.tipo', l, 'tipo', true); },
      categoria: function (l) { return dd(listaCat(l), l, 'categoria'); },
      nome: function (l) { return dd('fi.' + nomeTipo(l.tipo), l, 'cliente'); },
      status: function (l) { return '<td>' + ddBtn(listaStatus(l), l.status || 'pago', false, 'data-ent="lancamentos" data-id="' + l.id + '" data-k="status" data-cheio="1"') + '</td>'; },
      forma: function (l) { return dd('fi.forma', l, 'forma'); },
      natureza: function (l) { return l.tipo === 'despesa' ? '<td>' + ddBtn('fi.nat', natureza(l), false, 'data-ent="lancamentos" data-id="' + l.id + '" data-k="natureza" data-cheio="1"') + '</td>' : '<td></td>'; }
    };
  })();
  function finTabela(id, def, list, max, vazio) {
    if (!list.length) return '<div class="empty card">' + vazio + '</div>';
    var cols = tabCols(id, def);
    return '<div class="table-wrap cp-table fin-table"><table data-cartao="' + id + '"><thead><tr data-sort="tab:' + id + '" data-sort-axis="x">' + tabHead(id, cols) + '</tr></thead><tbody>' + list.slice(0, max).map(function (l) {
      return '<tr data-act="fin-edit" data-id="' + l.id + '">' + cols.map(function (c) { return c.extra ? tabExtra('lancamentos', l, c) : LANC_CEL[c.k](l); }).join('') + '<td></td></tr>';
    }).join('') + '</tbody></table></div>' + (list.length > max ? '<div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="fin-mais">Mostrar mais (' + (list.length - max) + ')</button></div>' : '');
  }
  ACT['fin-mais'] = function () { UI.lan.max += 300; renderView(); };
  function finAcoes(tipo, texto) {
    return '<button class="btn' + (tipo ? '' : ' lanc-imp') + '" data-act="fin-import" aria-label="Importar extrato">' + icon('upload') + '<span class="hide-mobile">Importar extrato</span></button><button class="btn" data-act="fin-export">' + icon('download') + '<span class="hide-mobile">Exportar</span></button><button class="btn btn-primary" data-act="fin-new"' + (tipo ? ' data-t="' + tipo + '"' : '') + '>' + icon('plus') + '<span class="hide-mobile">' + texto + '</span></button>';
  }
  function somaTipo(list, tipo, st) { return list.reduce(function (a, l) { return a + (l.tipo === tipo && statusOk(l, st) ? Math.abs(num(l.valor)) : 0); }, 0); }
  function caixinha(rot, v, cls, sub) { return '<div><span>' + esc(rot) + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(typeof v === 'number' ? brl(v).replace('-', '−') : v) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>'; }

  VIEWS.lancamentos = function (r) {
    if (r.raw !== UI.lan._q) {
      if (['tipo', 'cat', 'status', 'cliente', 'mes'].some(function (k) { return r.q[k] != null; })) {
        UI.lan = lanLimpo();
        ['tipo', 'cat', 'status', 'cliente'].forEach(function (k) { if (r.q[k] != null) UI.lan[k] = r.q[k]; });
        if (/^\d{4}-\d{2}$/.test(r.q.mes || '')) { UI.lan.ano = r.q.mes.slice(0, 4); UI.lan.per = r.q.mes.slice(5); } else UI.lan.ano = 'todos';
      }
      UI.lan._q = r.raw;
    }
    var F = UI.lan, list = filteredLancs();
    var rec = somaTipo(list, 'receita'), des = somaTipo(list, 'despesa'), ar = somaTipo(list, 'receita', 'pendente'), ap = somaTipo(list, 'despesa', 'pendente');
    var usado = ['tipo', 'cat', 'status', 'cliente', 'fornecedor', 'forma', 'busca'].some(function (k) { return F[k]; });
    var filtros = filtroPeriodo('lan', true) + ddFiltro('ff.tipo', 'Tipo', 'lan', 'tipo', 'Todos') + ddFiltro('ff.cat', 'Categoria', 'lan', 'cat', 'Todas') +
      (!F.tipo || F.tipo === 'receita' ? ddFiltro('ff.cliente', 'Cliente', 'lan', 'cliente', 'Todos') : '') + (F.tipo !== 'receita' ? ddFiltro('ff.fornecedor', 'Fornecedor', 'lan', 'fornecedor', 'Todos') : '') +
      ddFiltro('ff.status', 'Situação', 'lan', 'status', 'Todas') + ddFiltro('ff.forma', 'Forma', 'lan', 'forma', 'Todas') + (usado ? '<button class="btn btn-ghost" data-act="fin-clear">Limpar filtros</button>' : '');
    var body = finAbas('lancamentos') + (list.length ? '<button class="btn imp-cel" data-act="fin-import">' + icon('upload') + 'Importar extrato</button>' : '') + finFiltros('<input class="search" type="search" placeholder="Buscar descrição, nome…" data-filter="lan.busca" value="' + esc(F.busca) + '">', filtros) +
      '<div class="fin-sum">' + caixinha('Receitas', rec, 'in', ar ? brl(ar) + ' a receber' : '') + caixinha('Despesas', des, 'out', ap ? brl(ap) + ' a pagar' : '') + caixinha('Resultado', rec - des) + caixinha('Lançamentos', String(list.length), '', perRotulo(perMeses(F))) + '</div>' +
      finTabela('lancamentos', LANC_TAB, list, F.max, '<p>Nenhum lançamento aqui.</p><div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="fin-new">' + icon('plus') + 'Lançar</button><button class="btn" data-act="fin-import">' + icon('upload') + 'Importar extrato</button></div>');
    return { title: 'Lançamentos', body: body, wide: true, actions: finAcoes('', 'Lançar') };
  };
  ACT['fin-clear'] = function () { var q = UI.lan._q; UI.lan = lanLimpo(); UI.lan._q = q; renderView(); };

  /* Aportes e retiradas: dinheiro entre o sócio e a empresa. Só mexe no saldo em caixa. */
  VIEWS.aportes = function () {
    var F = UI.apo, per = noPeriodo(F), todos = lancs().filter(function (l) { return l.tipo === 'aporte' || l.tipo === 'retirada'; });
    var list = todos.filter(function (l) { return per(l) && (!F.tipo || l.tipo === F.tipo) && (!F.socio || l.cliente === F.socio); }).sort(porData);
    var ap = somaTipo(list, 'aporte'), re = somaTipo(list, 'retirada'), cap = num(finCfg().capital_social);
    var body = finAbas('aportes') + finFiltros('Dados de: <b>' + esc(perRotulo(perMeses(F))) + '</b>', filtroPeriodo('apo', true) + ddFiltro('ff.mov', 'Movimento', 'apo', 'tipo', 'Todos') + ddFiltro('ff.socio', 'Sócio', 'apo', 'socio', 'Todos')) +
      '<div class="fin-sum">' + caixinha('Aportes', ap, '', 'Entrou do sócio') + caixinha('Retiradas', re, '', 'Saiu para o sócio') + caixinha('Aportes menos retiradas', ap - re, '', ap >= re ? 'Você colocou mais do que tirou' : 'Você tirou mais do que colocou') + caixinha('Capital social', cap, '', cap ? 'Do contrato social' : 'Informe em Configurar') + '</div>' +
      finTabela('aportes', APO_TAB, list, list.length, '<p>Nenhum aporte ou retirada aqui.</p><div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="fin-new" data-t="aporte">' + icon('plus') + 'Aporte</button><button class="btn" data-act="fin-new" data-t="retirada">' + icon('plus') + 'Retirada</button></div>');
    return { title: 'Aportes e retiradas', body: body, wide: true, actions: '<button class="btn" data-act="fin-cfg" aria-label="Configurar">' + icon('gear') + '<span class="hide-mobile">Configurar</span></button><button class="btn" data-act="fin-new" data-t="retirada">' + icon('plus') + 'Retirada</button><button class="btn btn-primary" data-act="fin-new" data-t="aporte">' + icon('plus') + 'Aporte</button>' };
  };

  VIEWS.investimentos = function () {
    var F = UI.inv, per = noPeriodo(F), todos = lancs().filter(function (l) { return l.tipo === 'investimento'; });
    var list = todos.filter(function (l) { return per(l) && statusOk(l, F.status) && (!F.cat || l.categoria === F.cat); }).sort(porData);
    var tot = somaTipo(list, 'investimento'), pend = somaTipo(list, 'investimento', 'pendente'), porCat = {};
    list.forEach(function (l) { var v = Math.abs(num(l.valor)), c = l.categoria || 'A classificar'; porCat[c] = (porCat[c] || 0) + v; });
    var body = finAbas('investimentos') + finFiltros('Dados de: <b>' + esc(perRotulo(perMeses(F))) + '</b>', filtroPeriodo('inv', true) + ddFiltro('ff.catinv', 'Categoria', 'inv', 'cat', 'Todas') + ddFiltro('ff.status', 'Situação', 'inv', 'status', 'Todas')) +
      '<div class="fin-sum">' + caixinha('Investido', tot) + caixinha('Pago', tot - pend) + caixinha('A pagar', pend) + caixinha('Investimentos', String(list.length)) + '</div>' +
      (list.length ? '<section class="card" style="margin-bottom:14px"><div class="card-head"><h2>Por categoria</h2></div>' + hbars(porCat, tot, 's3', 7, '') + '</section>' : '') +
      finTabela('investimentos', INV_TAB, list, list.length, '<p>Nenhum investimento aqui.</p><div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="fin-new" data-t="investimento">' + icon('plus') + 'Investimento</button></div>');
    return { title: 'Investimentos', body: body, wide: true, actions: finAcoes('investimento', 'Investimento') };
  };

  /* ------------------------------------------------------------------ */
  /* Editar lançamento (folha)                                            */
  /* ------------------------------------------------------------------ */
  function lancForm() {
    var d = UI.draft;
    var pend = d.status === 'pendente', recebe = sinal(d) > 0, anexos = arr(d.anexos), quem = nomeTipo(d.tipo);
    var dd = function (rot, lista, k, cheio, ajuda, valor) {
      return '<div class="field"><span class="field-label">' + rot + '</span>' + ddBtn(lista, valor === undefined ? d[k] : valor, false, 'data-draft="' + k + '"' + (cheio ? ' data-cheio="1"' : '')) + (ajuda ? '<div class="help">' + ajuda + '</div>' : '') + '</div>';
    };
    var tab = quem === 'socio' ? ['aportes', APO_TAB] : d.tipo === 'investimento' ? ['investimentos', INV_TAB] : ['lancamentos', LANC_TAB];
    var extras = tabCols(tab[0], tab[1]).filter(function (c) { return c.extra; }).map(function (c) {
      return '<div class="field"><span class="field-label">' + esc(c.t) + '</span>' + ddBtn('x.lancamentos.' + c.k, (d.extras || {})[c.k], false, 'data-draft="extras" data-x="' + esc(c.k) + '"') + '</div>';
    }).join('');
    var html = '<div class="form-grid">' + dd('Tipo', 'fi.tipo', 'tipo', true) +
      '<div class="field"><label for="f-valor">Valor (R$)</label><input id="f-valor" class="money-input" type="text" inputmode="decimal" placeholder="0,00" data-fin="valor" value="' + esc(d.valor ? num(d.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '') + '"></div>' +
      '<div class="field full"><label for="f-desc">Descrição</label><input id="f-desc" type="text" data-bind="descricao" placeholder="' + ({ receita: CLI ? 'Ex.: Venda de novembro' : 'Ex.: Honorários de novembro', investimento: 'Ex.: Notebook novo', aporte: 'Ex.: Reforço de caixa', retirada: 'Ex.: Lucro de novembro' }[d.tipo] || 'Ex.: Assinatura do Canva') + '" value="' + esc(d.descricao || '') + '"></div>' +
      '<div class="field"><label for="f-data">' + (pend ? 'Vencimento' : 'Data') + '</label><input id="f-data" type="date" data-bind="data" value="' + esc(d.data || '') + '"></div>' +
      (d.tipo === 'despesa' ? dd('Fixa ou variável', 'fi.nat', 'natureza', true, '', natureza(d)) : '') +
      dd(quem === 'socio' ? 'Motivo' : 'Categoria', listaCat(d), 'categoria') +
      (d.tipo === 'investimento' ? '' : dd(quem === 'cliente' ? 'Cliente' : quem === 'socio' ? 'Sócio' : 'Fornecedor', 'fi.' + quem, 'cliente')) +
      dd('Forma de pagamento', 'fi.forma', 'forma') +
      dd('Situação', listaStatus(d), 'status', true) +
      (pend ? '' : '<div class="field"><label for="f-pago">' + (recebe ? 'Recebido em' : 'Pago em') + '</label><input id="f-pago" type="date" value="' + esc(d.pago_em || d.data || '') + '"></div>') +
      (!d.id ? dd('Repetir', 'fi.rep', '_rep', true, 'Cria os próximos meses como “' + (recebe ? 'a receber' : 'a pagar') + '”.') : '') + extras +
      '<div class="field full"><span class="field-label">Comprovantes, notas e fotos</span><div class="anexos">' + (LEITURA && !anexos.length ? '<span class="tiny muted">Nenhum comprovante.</span>' : '') + anexos.map(function (a, i) {
        var img = /^image\//.test(a.tipo || '');
        return '<div class="anexo">' + (img ? '<img src="' + esc(anexoUrl(a)) + '" alt="" loading="lazy">' : '<span class="file-ico">' + esc(((a.id || '').split('.').pop() || 'arq').toUpperCase()) + '</span>') +
          '<a href="' + esc(anexoUrl(a)) + '" target="_blank" rel="noopener" class="tiny">' + esc(trunc(a.nome || 'arquivo', 26)) + '</a>' +
          '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="fin-anexo-del" data-i="' + i + '" aria-label="Remover">' + icon('x') + '</button></div>';
      }).join('') +
      '<label class="btn btn-sm"><input type="file" accept="image/*" capture="environment" data-fin-file hidden>' + icon('camera') + 'Tirar foto</label>' +
      '<label class="btn btn-sm"><input type="file" accept="image/*,application/pdf,.pdf,.xml,.ofx,.csv,.xls,.xlsx,.doc,.docx" multiple data-fin-file hidden>' + icon('upload') + 'Anexar arquivo</label>' +
      '<span class="tiny muted upl-status"></span></div></div>' +
      '<div class="field full"><label for="f-obs">Observações</label><textarea id="f-obs" rows="2" data-bind="observacoes">' + esc(d.observacoes || '') + '</textarea></div>' +
      '</div>';
    return html;
  }
  function anexoUrl(a, baixar) {
    var u = CFG.api + 'anexo/' + encodeURIComponent(a.id);
    return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_wpnonce=' + encodeURIComponent(CFG.nonce) + (baixar ? '&baixar=1' : '');
  }
  function refreshLancForm() {
    var b = $('.sheet-body');
    if (!b) return;
    var y = b.scrollTop;
    b.innerHTML = lancForm();
    b.scrollTop = y;
  }
  function openLanc(l) {
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = l; UI.draftKey = '~lanc';
    l._igual = !l.pago_em || l.pago_em === l.data; // pago no mesmo dia: a data do pagamento acompanha a do lançamento
    if (!l.status) l.status = 'pago';
    var foot = (l.id ? '<button class="btn btn-danger" data-act="fin-del" data-id="' + l.id + '" style="margin-right:auto">Excluir</button>' + '<button class="btn" data-act="fin-dup">Duplicar</button>' : '<button class="btn" data-act="close-sheet">Cancelar</button>') +
      '<button class="btn btn-primary" data-act="fin-save">Salvar</button>';
    openSheet(LEITURA ? 'Lançamento' : l.id ? 'Editar lançamento' : 'Novo lançamento', lancForm(), foot, function () { UI.draft = prev; UI.draftKey = prevKey; });
  }
  function newLanc(over) {
    var F = UI.route && UI.route.name === 'lancamentos' ? UI.lan : null, k = F && F.ano !== 'todos' && /^\d\d$/.test(F.per) ? F.ano + '-' + F.per : '';
    var data = !k || k === ym(new Date()) ? todayISO() : k + '-01';
    return Object.assign({ id: 0, tipo: 'receita', natureza: '', categoria: '', descricao: '', valor: 0, data: data, status: 'pago', pago_em: '', cliente: '', forma: 'Pix', anexos: [], ref: '', grupo: '', observacoes: '', extras: {}, _rep: '0' }, over || {});
  }
  ACT['fin-new'] = function (el) {
    var t = (el && el.getAttribute('data-t')) || { aportes: 'aporte', investimentos: 'investimento' }[UI.route && UI.route.name] || (UI.route && UI.route.name === 'lancamentos' && UI.lan.tipo && UI.lan.tipo !== 'receita' ? 'despesa' : 'receita');
    openLanc(newLanc({ tipo: t, natureza: t === 'despesa' ? (UI.lan.tipo === 'variavel' ? 'variavel' : 'fixa') : '', categoria: t === 'aporte' ? 'Aporte de capital' : t === 'retirada' ? 'Distribuição de lucros' : '' }));
  };
  ACT['fin-edit'] = function (el) { var l = byId(lancs(), el.getAttribute('data-id')); if (l) openLanc(clone(l)); };
  ACT['fin-dup'] = function () { var d = clone(UI.draft); d.id = 0; d.ref = ''; d.anexos = []; d.grupo = ''; d._rep = '0'; closeSheet(); openLanc(d); toast('Cópia criada — ajuste e salve.'); };
  ACT['fin-anexo-del'] = function (el) {
    var a = arr(UI.draft.anexos);
    var i = +el.getAttribute('data-i');
    if (!confirm('Remover este anexo?')) return;
    var gone = a.splice(i, 1)[0];
    UI.draft.anexos = a;
    if (gone && UI.draft.id) UI.draft._removed = arr(UI.draft._removed).concat([gone.id]);
    else if (gone) api('DELETE', 'anexo/' + encodeURIComponent(gone.id)).catch(function () {});
    refreshLancForm();
  };
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-fin') === 'valor' && UI.draft) UI.draft.valor = Math.abs(parseValor(el.value));
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.hasAttribute && el.hasAttribute('data-fin-file') && UI.draft) {
      var files = Array.prototype.slice.call(el.files || []);
      el.value = '';
      uploadFiles(files);
    }
    if (UI.draftKey === '~lanc' && el.id === 'f-pago') { UI.draft.pago_em = el.value; UI.draft._igual = el.value === UI.draft.data; }
    if (UI.draftKey === '~lanc' && el.id === 'f-data' && UI.draft._igual) { UI.draft.pago_em = el.value; if ($('#f-pago')) $('#f-pago').value = el.value; }
  });

  /** Foto do celular fica leve (máx. 2000px, JPEG) antes de subir. */
  function shrinkImage(file) {
    return new Promise(function (resolve) {
      if (!/^image\/(jpeg|png|webp|heic|heif)/i.test(file.type) || file.size < 600000 || !window.createImageBitmap) { resolve(file); return; }
      createImageBitmap(file).then(function (bmp) {
        var max = 2000, sc = Math.min(1, max / Math.max(bmp.width, bmp.height));
        var cv = document.createElement('canvas');
        cv.width = Math.round(bmp.width * sc); cv.height = Math.round(bmp.height * sc);
        cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
        cv.toBlob(function (b) {
          if (!b || b.size >= file.size) { resolve(file); return; }
          resolve(new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }));
        }, 'image/jpeg', 0.82);
      }, function () { resolve(file); });
    });
  }
  function uploadOne(file, retried, onde) {
    return shrinkImage(file).then(function (f) {
      var fd = new FormData();
      fd.append('file', f, f.name || 'foto.jpg');
      return fetch(CFG.api + (onde || 'anexo'), { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce } }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if ((res.status === 401 || res.status === 403) && !retried) return refreshNonce().then(function () { return uploadOne(file, true, onde); });
          if (!res.ok) throw new Error(j.message || 'Falha ao enviar ' + file.name);
          return j;
        });
      });
    });
  }
  function uploadFiles(files) {
    if (!files.length) return;
    var st = $('.upl-status');
    if (st) st.textContent = 'Enviando ' + files.length + ' arquivo' + (files.length > 1 ? 's' : '') + '…';
    var d = UI.draft;
    files.reduce(function (p, f) {
      return p.then(function () { return uploadOne(f).then(function (a) { if (UI.draft === d) { d.anexos = arr(d.anexos).concat([a]); refreshLancForm(); } }); });
    }, Promise.resolve()).then(function () { toast('Anexo salvo. Lembre de tocar em Salvar.'); }, function (e) { fail(e); var s2 = $('.upl-status'); if (s2) s2.textContent = ''; });
  }

  ACT['fin-save'] = function () {
    var d = UI.draft;
    var vEl = $('#f-valor');
    if (vEl) d.valor = Math.abs(parseValor(vEl.value));
    if (!d.valor) { toast('Informe o valor.', true); if (vEl) vEl.focus(); return; }
    if (!d.data) { toast('Informe a data.', true); return; }
    if (!String(d.descricao || '').trim()) d.descricao = d.categoria || FIN_TIPO_NOME[d.tipo];
    if (d.tipo === 'despesa' && !d.natureza) d.natureza = natureza(d);
    d.status = d.status || 'pago';
    d.pago_em = d.status === 'pago' ? (d._igual ? d.data : d.pago_em || d.data) : '';
    var rep = +d._rep || 0, removed = arr(d._removed);
    var jobs = [];
    if (rep > 1 && !d.id) {
      var g = 'g' + Date.now().toString(36);
      d.grupo = g;
      var base = parseISO(d.data);
      var items = [];
      for (var i = 1; i < rep; i++) {
        var nd = new Date(base.getFullYear(), base.getMonth() + i, 1);
        var last = new Date(nd.getFullYear(), nd.getMonth() + 1, 0).getDate();
        nd.setDate(Math.min(base.getDate(), last));
        var c = clone(d); c.id = 0; c.data = iso(nd); c.status = 'pendente'; c.pago_em = ''; c.anexos = []; c.grupo = g;
        delete c._rep; delete c._removed;
        items.push(c);
      }
      jobs.push(api('POST', 'lancamentos/bulk', { items: items }).then(function (rows) { S.lancamentos = arr(rows).concat(S.lancamentos); }));
    }
    jobs.unshift(saveItem('lancamentos', d));
    Promise.all(jobs).then(function () {
      removed.forEach(function (id) { api('DELETE', 'anexo/' + encodeURIComponent(id)).catch(function () {}); });
      closeSheet(); toast(rep > 1 ? 'Lançado para ' + rep + ' meses.' : 'Lançamento salvo.'); renderView();
    }, fail);
  };
  ACT['fin-del'] = function (el) {
    var l = byId(lancs(), el.getAttribute('data-id'));
    if (!l) return;
    var grupo = l.grupo ? lancs().filter(function (x) { return x.grupo === l.grupo && x.id !== l.id && x.data > l.data && isPend(x); }) : [];
    var msg = 'Excluir este lançamento' + (arr(l.anexos).length ? ' e os comprovantes anexados' : '') + '?';
    if (!confirm(msg)) return;
    var also = grupo.length && confirm('Excluir também as ' + grupo.length + ' repetições futuras em aberto?');
    var ids = [l.id].concat(also ? grupo.map(function (x) { return x.id; }) : []);
    Promise.all(ids.map(function (id) { return deleteItem('lancamentos', id); })).then(function () { closeSheet(); toast('Excluído.'); renderView(); }, fail);
  };

  /* ------------------------------------------------------------------ */
  /* Importar extrato (OFX ou CSV do banco)                               */
  /* ------------------------------------------------------------------ */
  function ofxDate(s) { var m = String(s || '').match(/(\d{4})(\d{2})(\d{2})/); return m ? m[1] + '-' + m[2] + '-' + m[3] : ''; }
  function parseOFX(txt) {
    var out = [];
    var blocks = txt.split(/<STMTTRN>/i).slice(1);
    blocks.forEach(function (b) {
      b = b.split(/<\/STMTTRN>/i)[0];
      var tag = function (n) { var m = b.match(new RegExp('<' + n + '>([^<\\r\\n]*)', 'i')); return m ? m[1].trim() : ''; };
      var v = parseValor(tag('TRNAMT').replace(/^\+/, ''));
      if (/^-/.test(tag('TRNAMT'))) v = -Math.abs(v);
      var desc = [tag('NAME'), tag('MEMO')].filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(' · ');
      out.push({ data: ofxDate(tag('DTPOSTED')), valor: v, descricao: desc, fitid: tag('FITID') });
    });
    return out;
  }
  function splitCSVLine(line, sep) {
    var out = [], cur = '', q = false;
    for (var i = 0; i < line.length; i++) {
      var ch = line[i];
      if (ch === '"') { if (q && line[i + 1] === '"') { cur += '"'; i++; } else q = !q; }
      else if (ch === sep && !q) { out.push(cur); cur = ''; }
      else cur += ch;
    }
    out.push(cur);
    return out.map(function (x) { return x.trim(); });
  }
  function csvDate(s) {
    s = String(s || '').trim();
    var m = s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})/);
    if (m) return (m[3].length === 2 ? '20' + m[3] : m[3]) + '-' + pad(+m[2]) + '-' + pad(+m[1]);
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? m[0] : '';
  }
  function parseCSV(txt) {
    var lines = txt.replace(/^﻿/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!lines.length) return [];
    var sep = [';', ',', '\t'].sort(function (a, b) { return lines[0].split(b).length - lines[0].split(a).length; })[0];
    var hi = -1, head = [];
    for (var i = 0; i < Math.min(15, lines.length); i++) {
      var h = splitCSVLine(lines[i], sep).map(slugify);
      if (h.some(function (x) { return /^data|date/.test(x); }) && h.some(function (x) { return /valor|amount|quantia|montante|credito|debito/.test(x); })) { hi = i; head = h; break; }
    }
    var idx = function (re) { for (var j = 0; j < head.length; j++) { if (re.test(head[j])) return j; } return -1; };
    var iD = hi >= 0 ? idx(/^data|date/) : 0;
    var iDesc = hi >= 0 ? idx(/descri|historico|lancamento|memo|detalhe|estabelecimento|title|nome/) : 1;
    var iV = hi >= 0 ? idx(/^valor|amount|quantia|montante/) : 2;
    var iC = hi >= 0 ? idx(/credito|entrada/) : -1, iDb = hi >= 0 ? idx(/debito|saida/) : -1;
    var iId = hi >= 0 ? idx(/identificador|^id$|documento|fitid/) : -1;
    var out = [];
    lines.slice(hi + 1).forEach(function (l) {
      var c = splitCSVLine(l, sep);
      var data = csvDate(c[iD]);
      if (!data) return;
      var v = iV >= 0 && c[iV] ? parseValor(c[iV]) : (parseValor(c[iC]) || 0) - Math.abs(parseValor(c[iDb]) || 0);
      if (!v) return;
      var desc = iDesc >= 0 ? c[iDesc] : c.filter(function (x, k) { return k !== iD && k !== iV; }).join(' ');
      if (/saldo/i.test(desc) && !/saldo devedor/i.test(desc)) return;
      out.push({ data: data, valor: v, descricao: desc || '', fitid: iId >= 0 ? c[iId] : '' });
    });
    return out;
  }
  function refKey(t) { return t.fitid ? 'ofx:' + t.fitid.slice(0, 80) : 'h:' + t.data + '|' + num(t.valor).toFixed(2) + '|' + slugify(t.descricao).replace(/\s+/g, ' ').slice(0, 60); }
  function formaFrom(desc) {
    if (/pix/i.test(desc)) return 'Pix';
    if (/boleto|pagto cobranca|pag.*titulo/i.test(desc)) return 'Boleto';
    if (/ted|doc|transf/i.test(desc)) return 'Transferência';
    if (/debito auto|déb.*aut/i.test(desc)) return 'Débito automático';
    if (/cart|compra/i.test(desc)) return 'Cartão de débito';
    return '';
  }

  /* ------------------------------------------------------------------ */
  /* Configurar: capital social, saldo inicial, metas, categorias         */
  /* ------------------------------------------------------------------ */
  ACT['fin-cfg'] = function () {
    var f = finCfg();
    var prev = UI.draft, prevKey = UI.draftKey;
    UI.draft = clone(f); UI.draftKey = '~fin';
    var money = function (label, key, help) { return '<div class="field"><label for="fc-' + key + '">' + label + '</label><input id="fc-' + key + '" type="text" inputmode="decimal" data-fin-cfg="' + key + '" value="' + esc(num(f[key]) ? num(f[key]).toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : '') + '" placeholder="0,00">' + (help ? '<div class="help">' + help + '</div>' : '') + '</div>'; };
    var body = '<div class="form-grid">' +
      money('Capital social (R$)', 'capital_social', 'O valor do contrato social.') +
      money('Meta de faturamento mensal (R$)', 'meta', 'Aparece como barra de progresso no painel.') +
      money('Saldo inicial em caixa (R$)', 'saldo_inicial', 'Quanto havia na conta da empresa na data ao lado.') +
      '<div class="field"><label for="fc-sd">Data do saldo inicial</label><input id="fc-sd" type="date" data-bind="saldo_data" value="' + esc(f.saldo_data || '') + '"><div class="help">Lançamentos antes dessa data não entram no saldo.</div></div>' +
      '<div class="field"><label for="fc-al">Alíquota estimada de imposto (%)</label><input id="fc-al" type="text" inputmode="decimal" data-fin-cfg="aliquota" value="' + esc(String(f.aliquota).replace('.', ',')) + '"><div class="help">Ex.: Simples Nacional Anexo III começa em 6%.</div></div>' +
      '<div class="field"><label for="fc-rm">Reserva de emergência (meses)</label><input id="fc-rm" type="number" inputmode="numeric" min="0" max="36" data-bind="reserva_meses" data-type="number" value="' + esc(f.reserva_meses) + '"></div>' +
      '</div><h3 style="margin:22px 0 6px">Clientes e fornecedores</h3><p class="tiny muted" style="margin:0 0 10px">Um nome por linha: bom para colar a lista de uma vez. No dia a dia, crie o nome direto no menu do lançamento. Categorias também se criam, tiram e ordenam no próprio menu.</p><div class="form-grid">' +
      '<div class="field"><label for="fc-cli">Clientes</label><textarea id="fc-cli" rows="7" data-fin-nomes="clientes">' + esc(opcoes('fi.cliente').map(function (o) { return o.t; }).join('\n')) + '</textarea></div>' +
      '<div class="field"><label for="fc-forn">Fornecedores</label><textarea id="fc-forn" rows="7" data-fin-nomes="fornecedores">' + esc(opcoes('fi.fornecedor').map(function (o) { return o.t; }).join('\n')) + '</textarea></div></div>';
    openSheet('Configurar financeiro', body, '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="fin-cfg-save">Salvar</button>', function () { UI.draft = prev; UI.draftKey = prevKey; });
  };
  ACT['fin-cfg-save'] = function () {
    var d = UI.draft;
    $all('[data-fin-cfg]').forEach(function (el) { d[el.getAttribute('data-fin-cfg')] = parseValor(el.value); });
    delete d.categorias;
    $all('[data-fin-nomes]').forEach(function (el) { d[el.getAttribute('data-fin-nomes')] = linesOf(el.value); });
    api('POST', 'settings', { fin: d }).then(function (s) { S.settings = s; closeSheet(); toast('Financeiro configurado.'); renderView(); }, fail);
  };
  /* ------------------------------------------------------------------ */
  /* Cabeçalho editável das tabelas: renomear, acrescentar, tirar e     */
  /* mudar a ordem das colunas. Fica salvo nas configurações.            */
  /* ------------------------------------------------------------------ */
  var TAB_DEFS = {};
  // def: colunas padrão [{k, t}]; fora: true = só aparece se a pessoa trouxer em "+ Coluna".
  // Devolve as colunas na ordem e com os nomes que a equipe escolheu.
  // Colunas novas ({extra: true}) guardam o texto de cada linha no campo "extras" do item.
  function tabCols(id, def) {
    TAB_DEFS[id] = def;
    var c = S.settings.custom && S.settings.custom.tabelas && S.settings.custom.tabelas[id], byK = {};
    if (!Array.isArray(c) || !c.length) return def.filter(function (d) { return !d.fora; }).map(function (d) { return Object.assign({}, d); });
    def.forEach(function (d) { byK[d.k] = d; });
    return c.filter(function (x) { return x && (x.extra || byK[x.k]); }).map(function (x) {
      return x.extra ? { k: x.k, t: x.t, extra: true } : Object.assign({}, byK[x.k], { t: x.t || byK[x.k].t });
    });
  }
  // Cabeçalho: toque abre a coluna (nome, tirar); segure e arraste para mudar a ordem.
  function tabHead(id, cols) {
    return cols.map(function (c, i) {
      return '<th data-sort-item data-k="' + esc(c.k) + '"><button class="ctl-col" data-act="tc-col" data-tab="' + id + '" data-i="' + i + '" title="Toque para mudar ou tirar; segure e arraste para mudar a ordem">' + esc(c.t) + '</button></th>';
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
  /* ------------------------------------------------------------------ */
  /* No celular, cada linha da tabela vira um cartão: título, valor à     */
  /* direita e o resto em etiquetas. O que está vazio não aparece.        */
  /* ------------------------------------------------------------------ */
  var MQ_CEL = window.matchMedia('(max-width: 760px)');
  function ehCel() { return MQ_CEL.matches; }
  var mqMuda = function () { if (S.loaded && UI.route && !UI.dirty && !$('.overlay')) renderView(); };
  if (MQ_CEL.addEventListener) MQ_CEL.addEventListener('change', mqMuda); else if (MQ_CEL.addListener) MQ_CEL.addListener(mqMuda);
  // t: título, v: à direita, sem: não aparece no cartão (continua ao abrir a linha).
  var CARTAO = {
    lancamentos: { t: 'descricao', v: 'valor', sem: ['tipo', 'natureza', 'forma'] }, aportes: { t: 'descricao', v: 'valor', sem: ['forma'] }, investimentos: { t: 'descricao', v: 'valor', sem: ['forma'] },
    compromissos: { t: 'servico', v: 'prazo', sem: ['mes', 'tipo'] }, clientes: { t: 'nome', v: '', sem: [] }, documentos: { t: 'nome', v: '', sem: [] }
  };
  function cartoes(root) {
    if (!ehCel()) return;
    $all('table[data-cartao]', root).forEach(function (tb) {
      var id = tb.getAttribute('data-cartao'), def = CARTAO[id] || {}, ths = $all('thead th', tb);
      var ks = ths.map(function (h) { return h.getAttribute('data-k') || ''; }), rot = ths.map(function (h) { return h.textContent.trim(); });
      var temT = ks.indexOf(def.t) >= 0;
      var box = document.createElement('div'); box.className = 'tcards'; box.setAttribute('data-tab', id);
      $all('tbody tr', tb).forEach(function (tr) {
        var c = document.createElement('div'), alto = document.createElement('div'), meta = document.createElement('div');
        c.className = 'tcard'; alto.className = 'tcard-alto'; meta.className = 'tcard-meta';
        [].forEach.call(tr.attributes, function (a) { if (a.name !== 'class') c.setAttribute(a.name, a.value); });
        [].forEach.call(tr.children, function (td, i) {
          var k = ks[i], vazio = !td.textContent.trim() || /^—$/.test(td.textContent.trim());
          var ehT = temT ? k === def.t : i === 0, ehV = k && k === def.v;
          if (!ehT && (vazio || (def.sem || []).indexOf(k) >= 0)) return;
          var d = document.createElement('div');
          d.className = (ehT ? 'tcard-t' : ehV ? 'tcard-v' : 'tcard-i') + (td.className ? ' ' + td.className : '');
          if (k) d.setAttribute('data-k', k);
          if (/^x/.test(k)) d.innerHTML = '<span class="tcard-r">' + esc(rot[i]) + '</span>';
          while (td.firstChild) d.appendChild(td.firstChild);
          (ehT || ehV ? alto : meta).appendChild(d);
        });
        c.appendChild(alto); if (meta.children.length) c.appendChild(meta);
        box.appendChild(c);
      });
      var w = tb.closest('.table-wrap') || tb, add = $('[data-act="tc-col"]', tb);
      if (add) { var b = document.createElement('button'); b.className = 'linkbtn-add tcards-col'; b.setAttribute('data-act', 'tc-lista'); b.setAttribute('data-tab', id); b.textContent = 'Colunas'; w.after(b); }
      w.replaceWith(box);
    });
  }
  /** Celular: as colunas da tabela em uma lista (tocar muda o nome ou tira; segurar e arrastar muda a ordem). */
  ACT['tc-lista'] = function (el) {
    var id = el.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]);
    openSheet('Colunas', '<div class="list tc-lista" data-sort="tab:' + id + '" data-sort-axis="y">' + cols.map(function (c, i) {
      return '<div class="row" data-sort-item data-act="tc-col" data-tab="' + id + '" data-i="' + i + '"><div class="grow"><div class="title">' + esc(c.t) + '</div></div>' + icon('next') + '</div>';
    }).join('') + '</div><p class="tiny muted" style="margin-top:10px">Toque para mudar o nome ou tirar. Segure e arraste para mudar a ordem.</p>', '<button class="btn btn-primary" data-act="tc-col" data-tab="' + id + '" data-i="-1">' + icon('plus') + 'Coluna</button>');
  };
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
  // NOMEAR[lista] = [entidade, campo]: a opção pode mudar de nome e o que já usa acompanha. OPC_NORM ajusta o que foi escrito.
  var OPC_PADRAO = {}, OPC_ADAPT = {}, OPC_NOME = {}, OPC_NORM = {}, OPC_MAX = {}, NOMEAR = {};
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
    var tirar = multi && OPC_ADAPT[lista] && OPC_ADAPT[lista].tirar;
    return vals.length ? vals.map(function (v) { var c = chip(opcNome(lista, v), opcCor(lista, v), true); return tirar ? c.replace(/<\/span>$/, '<span class="dd-sai" data-act="dd-sai" data-v="' + esc(v) + '" title="Tirar">×</span></span>') : c; }).join('') : '<span class="dd-vazio">—</span>';
  }
  function ddBtn(lista, valor, multi, alvo) {
    return '<button type="button" class="dd" data-act="dd" data-lista="' + esc(lista) + '"' + (multi ? ' data-multi="1"' : '') + ' ' + alvo + '>' + ddDentro(lista, valor, multi) + '</button>';
  }
  var ddPop = null, ddPend = false;
  function ddFechar(rerender) { if (ddPop) { ddRenomear(); ddPop.el.remove(); ddPop = null; if (rerender) { ddPend = false; renderView(); } } }
  // Outros alvos: data-alvo="filtro" (filtro da tela, em UI[grupo][chave]) e DD_ALVO[nome] (ex.: linhas do extrato).
  var DD_ALVO = {}, DD_JUNTO = {}, DD_RASCUNHO = {}, FILTRO_MUDOU = {};
  function ddRe(b) { return b.hasAttribute('data-ent') || /^(filtro|ctl)$/.test(b.getAttribute('data-alvo')); }
  function filtroDentro(b) {
    var v = ddValor(b), rot = b.getAttribute('data-rot'), vazio = b.getAttribute('data-vazio');
    return '<span class="dd-rot">' + esc(rot) + '</span><b>' + esc(v ? opcNome(b.getAttribute('data-lista'), v) : vazio) + '</b>';
  }
  /** Filtro em menu suspenso. vazio: texto de "sem filtro"; sem ele, sempre há uma opção escolhida. */
  function ddFiltro(lista, rot, grupo, chave, vazio) {
    var v = UI[grupo][chave];
    return '<button type="button" class="dd dd-filtro' + (vazio && v ? ' dd-usado' : '') + '" data-act="dd" data-alvo="filtro" data-lista="' + esc(lista) + '" data-g="' + grupo + '" data-k="' + chave + '" data-rot="' + esc(rot) + '"' + (vazio ? ' data-vazio="' + esc(vazio) + '"' : ' data-cheio="1"') +
      ' aria-haspopup="listbox"><span class="dd-rot">' + esc(rot) + '</span><b>' + esc(v ? opcNome(lista, v) : vazio) + '</b></button>';
  }
  function ddItem(b) {
    var alvo = b.getAttribute('data-alvo');
    if (alvo === 'filtro') return UI[b.getAttribute('data-g')];
    if (alvo) return DD_ALVO[alvo].item(b.getAttribute('data-id'));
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
    var multi = b.hasAttribute('data-multi'), alvo = b.getAttribute('data-alvo'), antes = ddValor(b), mudou = JSON.stringify(antes || '') !== JSON.stringify(v || '');
    if (x) { var ex = Object.assign({}, it.extras && !Array.isArray(it.extras) ? it.extras : {}); if (v) ex[x] = v; else delete ex[x]; it.extras = ex; }
    else it[k] = v;
    b.innerHTML = alvo === 'filtro' ? filtroDentro(b) : ddDentro(b.getAttribute('data-lista'), v, multi);
    if (alvo) {
      if (alvo === 'filtro') { var fm = FILTRO_MUDOU[b.getAttribute('data-g')]; if (mudou && fm) fm(k, v); }
      else if (mudou) DD_ALVO[alvo].mudou(it, k, v, antes);
      return;
    }
    if (!ent) { if (k === 'referencia_url') refIr(); markDirty(); if (mudou && DD_RASCUNHO[UI.draftKey]) DD_RASCUNHO[UI.draftKey](k, v, antes); return; }
    var body = {}; body[x ? 'extras' : k] = x ? it.extras : v;
    // Campos que acompanham a mudança (ex.: marcar como pago grava a data do pagamento).
    if (mudou && !x && DD_JUNTO[ent]) { var junto = DD_JUNTO[ent](it, k, v, antes); Object.assign(it, junto); Object.assign(body, junto); }
    entPut(ent, it.id, body).then(function (s) { Object.assign(it, s); if (ent === 'compromissos') gInvalidate(); }, fail);
  }
  // Mudar o nome de uma categoria ou forma de pagamento: fica junto da cor, e os lançamentos que já usam acompanham.
  function ddTemNome(lista, t) {
    var x = /^x\.(conteudos|referencias|compromissos|modelos)\.(.+)$/.exec(lista); if (x && !NOMEAR[lista]) NOMEAR[lista] = [x[1], 'extras', x[2]];
    return !!NOMEAR[lista] && !(lista === 'ct.plataformas' && PLAT_NOME[t]) || /^fi\.(cat\.|forma$)/.test(lista);
  }
  var FILTROS_NOME = [['gc.tipo', 'gf', 'tipo'], ['ct.objetivos', 'ctaf', 'tipo'], ['crm.seg', 'mdf', 'seg'], ['crm.tipo', 'mdf', 'tipo'], ['crm.canal', 'mdf', 'canal']];
  function ddRenomear() {
    var p = ddPop, inp = p && p.el.querySelector('[data-nome]'); if (!inp || p.mudando) return;
    var lista = p.lista, ops = opcoes(lista).slice(), i = +inp.getAttribute('data-nome'), de = ops[i] && ops[i].t, para = inp.value.replace(/\s+/g, ' ').trim(); if (para && OPC_NORM[lista]) para = OPC_NORM[lista](para);
    if (!de || !para || para === de) return;
    if (ops.some(function (o, j) { return j !== i && o.t.toLowerCase() === para.toLowerCase(); })) { inp.value = de; toast('Já existe uma opção com esse nome.', true); return; }
    p.mudando = true;
    var k = lista === 'fi.forma' ? 'forma' : 'categoria', usa = NOMEAR[lista] ? [] : lancs().filter(function (l) { return l[k] === de && (k === 'forma' || listaCat(l) === lista); });
    ops[i] = { t: para, c: ops[i].c };
    opcSalvar(lista, ops).then(function () {
      if (NOMEAR[lista]) {
        if (!(OPC_ADAPT[lista] || {}).uso && !opcoes(lista).some(function (o) { return o.t === para; })) return;
        FILTROS_NOME.forEach(function (f) { if (f[0] === lista && UI[f[1]] && UI[f[1]][f[2]] === de) UI[f[1]][f[2]] = para; });
        return nomearUsos(lista, de, para).then(function (n) { toast('Nome mudado' + (n ? ' em ' + n + (n === 1 ? ' item' : ' itens') : '') + '.'); });
      }
      if (!opcoes(lista).some(function (o) { return o.t === para; })) return; // não gravou: o aviso já apareceu
      if (UI.draftKey === '~lanc' && UI.draft && UI.draft[k] === de) UI.draft[k] = para;
      if (k === 'categoria' && UI.lan.cat === de) UI.lan.cat = para;
      if (k === 'forma' && UI.lan.forma === de) UI.lan.forma = para;
      return (usa.length ? api('POST', 'lancamentos/nome', { campo: k, de: de, para: para, ids: usa.map(function (l) { return l.id; }) }) : Promise.resolve()).then(function () {
        usa.forEach(function (l) { l[k] = para; });
        toast('Nome mudado' + (usa.length ? ' em ' + usa.length + (usa.length === 1 ? ' lançamento' : ' lançamentos') : '') + '.');
      });
    }).catch(fail).then(function () {
      p.mudando = false;
      if (ddPop === p) { p.corDe = -1; ddDesenhar(); if (document.contains(p.btn)) p.btn.innerHTML = p.btn.getAttribute('data-alvo') === 'filtro' ? filtroDentro(p.btn) : ddDentro(lista, ddValor(p.btn), p.multi); }
      else if (UI.draftKey === '~lanc') $all('.sheet-body .dd[data-lista="' + lista + '"]').forEach(function (b) { b.innerHTML = ddDentro(lista, ddValor(b), false); });
      if (!$('.overlay') && !ddPop) renderView();
    });
  }
  function ddDesenhar() {
    var p = ddPop, lista = p.lista, sel = p.multi ? arr(ddValor(p.btn)) : [ddValor(p.btn)];
    var q = p.el.querySelector('.dd-busca').value.trim().toLowerCase();
    var todas = opcoes(lista); // as padrão vêm de uma função: pegar uma vez só para os números baterem
    var ops = todas.filter(function (o) { return !q || opcNome(lista, o.t).toLowerCase().indexOf(q) >= 0; });
    var existe = todas.some(function (o) { return opcNome(lista, o.t).toLowerCase() === q; });
    var grupo = '', uso = !!(OPC_ADAPT[lista] && OPC_ADAPT[lista].uso);
    p.el.querySelector('.dd-lista').innerHTML = ops.map(function (o) {
      var i = todas.indexOf(o), on = sel.indexOf(o.t) >= 0, tit = o.g && o.g !== grupo ? '<div class="dd-grupo">' + esc(o.g) + '</div>' : '';
      grupo = o.g;
      return tit + '<div class="dd-op' + (on ? ' on' : '') + '" data-sort-item><button type="button" class="dd-esc" data-i="' + i + '">' + (on ? icon('check') : '<i></i>') + chip(opcNome(lista, o.t), o.c, true) + '</button>' +
        '<button type="button" class="dd-cor" data-i="' + i + '" title="' + (uso ? 'Editar' : ddTemNome(lista, o.t) ? 'Mudar nome e cor' : 'Mudar cor') + '" aria-label="' + (uso ? 'Editar ' : ddTemNome(lista, o.t) ? 'Nome e cor de ' : 'Cor de ') + esc(opcNome(lista, o.t)) + '" style="background:' + corVar(o.c) + '"></button>' +
        '<button type="button" class="dd-tira" data-i="' + i + '" aria-label="Tirar ' + esc(opcNome(lista, o.t)) + '">' + icon('x') + '</button></div>' +
        (p.corDe === i ? '<div class="dd-cores">' + CORES.map(function (c) { return '<button type="button" data-cor="' + c + '" data-i="' + i + '" style="background:var(--c-' + c + '-fg)" aria-label="' + (COR_NOME[c] || c) + '"></button>'; }).join('') +
          '<input type="text" maxlength="7" placeholder="#hex" data-cor-hex="' + i + '" value="' + (isHex(o.c) ? o.c : '') + '" aria-label="Outra cor (código)">' + (ddTemNome(lista, o.t) ? '<input type="text" class="dd-nome" maxlength="' + (OPC_MAX[lista] || 60) + '" data-nome="' + i + '" value="' + esc(o.t) + '" aria-label="Novo nome" title="Mudar o nome">' : '') + '</div>' : '');
    }).join('') + (q && !existe && !p.el.classList.contains('dd-fixa') ? '<button type="button" class="dd-criar">' + icon('plus') + 'Criar “' + esc(p.el.querySelector('.dd-busca').value.trim()) + '”</button>' : '') +
      (!ops.length && !q ? '<p class="tiny muted" style="padding:6px 10px">Nenhuma opção ainda. Escreva acima para criar.</p>' : '');
  }
  ACT.dd = function (btn) {
    if (ddPop && ddPop.btn === btn) { ddFechar(); return; }
    ddFechar();
    var el = document.createElement('div');
    el.className = 'dd-pop';
    var fixa = LEITURA || (OPC_ADAPT[btn.getAttribute('data-lista')] && OPC_ADAPT[btn.getAttribute('data-lista')].fixa);
    el.className = 'dd-pop' + (fixa ? ' dd-fixa' + (opcoes(btn.getAttribute('data-lista')).length <= 8 ? ' dd-curta' : '') : (OPC_ADAPT[btn.getAttribute('data-lista')] || {}).uso ? ' dd-uso' : '') + (fixa && btn.hasAttribute('data-multi') ? ' dd-marca' : '');
    el.innerHTML = '<input class="dd-busca" type="text" placeholder="' + (fixa ? 'Procurar' : 'Procurar ou criar opção') + '" aria-label="Procurar"><div class="dd-lista"' + (fixa ? '' : ' data-sort="opc"') + '></div>' +
      (btn.hasAttribute('data-multi') || btn.hasAttribute('data-cheio') ? '' : '<button type="button" class="dd-limpar">' + esc(btn.getAttribute('data-vazio') || 'Deixar em branco') + '</button>');
    document.body.appendChild(el);
    ddPop = { el: el, btn: btn, lista: btn.getAttribute('data-lista'), multi: btn.hasAttribute('data-multi'), corDe: -1 };
    ddDesenhar();
    var r = (btn.hidden ? btn.parentNode : btn).getBoundingClientRect();
    el.style.top = Math.max(8, Math.min(window.innerHeight - el.offsetHeight - 8, r.bottom + 4)) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    var busca = el.querySelector('.dd-busca');
    if (window.matchMedia('(pointer: fine)').matches) busca.focus();
    busca.addEventListener('input', ddDesenhar);
    busca.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); var c = el.querySelector('.dd-criar'), o = el.querySelectorAll('.dd-esc'); if (c) c.click(); else if (o.length === 1 && busca.value.trim() && !o[0].closest('.dd-op').classList.contains('on')) o[0].click(); } });
    el.addEventListener('click', function (e) {
      var t = e.target.closest('button'); if (!t) return;
      var lista = ddPop.lista, ops = opcoes(lista).slice(), i = +t.getAttribute('data-i');
      if (t.classList.contains('dd-esc')) {
        var v = ops[i].t;
        if (ddPop.multi) { var a = arr(ddValor(btn)).slice(), j = a.indexOf(v); if (j >= 0) a.splice(j, 1); else a.push(v); ddAplicar(btn, a); ddDesenhar(); }
        else { ddAplicar(btn, v); ddFechar(ddRe(btn)); }
      } else if (t.classList.contains('dd-limpar')) { ddAplicar(btn, ''); ddFechar(ddRe(btn)); }
      else if (t.classList.contains('dd-criar')) {
        var nome = busca.value.trim().slice(0, OPC_MAX[lista] || 60), usadas = ops.map(function (o) { return o.c; });
        var ad = OPC_ADAPT[lista]; if (OPC_NORM[lista]) nome = OPC_NORM[lista](nome); if (nome.length < 2 && OPC_NORM[lista]) return;
        if (ops.some(function (o) { return o.t.toLowerCase() === nome.toLowerCase(); })) { busca.value = ''; ddDesenhar(); toast('Já existe uma opção com esse nome.', true); return; }
        if (ad && ad.criar) { ad.criar(nome, el, function (v) { if (ddPop && ddPop.btn === btn) { ddAplicar(btn, v); ddFechar(ddRe(btn)); } }); return; } // a lista pergunta mais alguma coisa antes de criar
        var cor = CORES.filter(function (c) { return usadas.indexOf(c) < 0; })[0] || CORES[ops.length % CORES.length];
        ops.push({ t: nome, c: cor }); busca.value = '';
        opcSalvar(lista, ops).then(function () {
          if (!ddPop || ddPop.btn !== btn) return;
          if (ddPop.multi) ddAplicar(btn, arr(ddValor(btn)).concat([nome])); else { ddAplicar(btn, nome); ddFechar(ddRe(btn)); return; }
          ddDesenhar();
        });
        if (!ddPop.multi) return;
      } else if (t.classList.contains('dd-cor')) { ddPop.corDe = ddPop.corDe === i ? -1 : i; ddDesenhar(); }
      else if (t.hasAttribute('data-cor')) { ops[i] = { t: ops[i].t, g: ops[i].g, c: t.getAttribute('data-cor') }; ddPop.corDe = -1; opcSalvar(lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); }); }
      else if (t.classList.contains('dd-tira')) {
        if (!confirm('Tirar a opção “' + opcNome(lista, ops[i].t) + '” da lista? O que já está marcado com ela continua igual.')) return;
        ops.splice(i, 1); opcSalvar(lista, ops).then(ddDesenhar);
      }
    });
    el.addEventListener('keydown', function (e) { if (e.target.hasAttribute('data-nome') && e.key === 'Enter') { e.preventDefault(); ddRenomear(); } });
    el.addEventListener('change', function (e) {
      if (e.target.hasAttribute('data-nome')) { ddRenomear(); return; }
      var h = e.target.getAttribute('data-cor-hex'); if (h === null) return;
      var v = e.target.value.trim(); if (v[0] !== '#') v = '#' + v;
      if (!isHex(v)) { toast('Use um código como #D33B76.', true); return; }
      var ops = opcoes(ddPop.lista).slice(); ops[+h] = { t: ops[+h].t, c: v.toUpperCase() }; ddPop.corDe = -1;
      opcSalvar(ddPop.lista, ops).then(function () { ddDesenhar(); ddAplicar(btn, ddValor(btn)); });
    });
  };
  // × da etiqueta (listas de marcar): tira sem abrir o menu.
  ACT['dd-sai'] = function (el) {
    var btn = el.closest('.dd'), v = el.getAttribute('data-v');
    ddFechar(); ddAplicar(btn, arr(ddValor(btn)).filter(function (x) { return x !== v; }));
  };
  SORT.opc = function (de, para) {
    var ops = opcoes(ddPop.lista).slice(), x = ops.splice(de, 1)[0]; ops.splice(para, 0, x);
    opcSalvar(ddPop.lista, ops).then(ddDesenhar);
  };
  document.addEventListener('pointerdown', function (e) { if (ddPop && !ddPop.el.contains(e.target) && !ddPop.btn.contains(e.target)) { ddPend = ddRe(ddPop.btn); ddFechar(); } });
  // Redesenhar a tela só depois do clique: antes disso o botão tocado sumiria e o clique se perderia.
  document.addEventListener('click', function () { setTimeout(function () { if (ddPend && !ddPop && !busy()) { ddPend = false; renderView(); } }, 0); });
  // Esc fecha só o menu, não a janela que está atrás dele.
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ddPop) { e.stopPropagation(); ddFechar(); } }, true);
  window.addEventListener('hashchange', function () { ddFechar(); });

  /* Etiquetas dos conteúdos (listas e cores das configurações): criar, mudar o nome, a cor e a ordem é no próprio menu. */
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
  /* ------------------------------------------------------------------ */
  /* Financeiro: listas dos menus suspensos                               */
  /* Categorias, clientes, fornecedores, sócios e formas se criam, tiram, */
  /* colorem e ordenam no próprio menu. Tipo e situação são fixos porque  */
  /* mudam as contas.                                                     */
  /* ------------------------------------------------------------------ */
  var FIN_CAT_COR = { receita: 'green', fixa: 'orange', variavel: 'yellow', investimento: 'blue', socio: 'purple' };
  Object.keys(FIN_CAT_COR).forEach(function (g) {
    OPC_PADRAO['fi.cat.' + g] = function () { return finCfg().categorias[g].map(function (t) { return { t: t, c: FIN_CAT_COR[g] }; }); };
  });
  function nomesPadrao(kind, cor) { return function () { return nomesDe(kind).map(function (t) { return { t: t, c: cor }; }); }; }
  OPC_PADRAO['fi.cliente'] = nomesPadrao('cliente', 'blue');
  OPC_PADRAO['fi.fornecedor'] = nomesPadrao('fornecedor', 'orange');
  OPC_PADRAO['fi.socio'] = nomesPadrao('socio', 'purple');
  OPC_PADRAO['fi.forma'] = function () { return FORMAS.map(function (t) { return { t: t, c: 'gray' }; }); };

  // Listas fixas: [[valor, nome, cor]]
  function listaFixa(id, itens) {
    var get = typeof itens === 'function' ? itens : function () { return itens; };
    OPC_ADAPT[id] = { fixa: true, get: function () { return get().map(function (x) { return { t: x[0], c: x[2] || 'gray' }; }); }, set: function () { return Promise.resolve(); } };
    OPC_NOME[id] = function (t) { var o = get().filter(function (x) { return x[0] === t; })[0]; return o ? o[1] : t; };
  }
  var FIN_TIPO_COR = { receita: 'green', despesa: 'red', investimento: 'blue', aporte: 'purple', retirada: 'pink' };
  function tiposLista(quais) { return quais.map(function (k) { return [k, FIN_TIPO_NOME[k], FIN_TIPO_COR[k]]; }); }
  listaFixa('fi.tipo', tiposLista(['receita', 'despesa', 'investimento', 'aporte', 'retirada']));
  listaFixa('fi.tipo.entra', tiposLista(['receita', 'aporte']));
  listaFixa('fi.tipo.sai', tiposLista(['despesa', 'investimento', 'retirada']));
  listaFixa('fi.nat', [['fixa', 'Fixa (todo mês)', 'orange'], ['variavel', 'Variável', 'yellow']]);
  listaFixa('fi.status.entra', [['pago', 'Recebido', 'green'], ['pendente', 'A receber', 'orange']]);
  listaFixa('fi.status.sai', [['pago', 'Pago', 'green'], ['pendente', 'A pagar', 'orange']]);
  listaFixa('fi.rep', [['0', 'Não repetir']].concat([2, 3, 6, 12, 24].map(function (n) { return [String(n), 'Todo mês, por ' + n + ' meses', 'blue']; })));

  // Filtros
  function finAnos() {
    var a = new Date().getFullYear(), o = {}; o[a] = o[a - 1] = 1;
    lancs().forEach(function (l) { [l.data, l.pago_em].forEach(function (d) { if (d) o[d.slice(0, 4)] = 1; }); });
    return Object.keys(o).sort().reverse().map(function (y) { return [y, y]; });
  }
  listaFixa('ff.ano', finAnos);
  listaFixa('ff.anot', function () { return [['todos', 'Todos']].concat(finAnos()); });
  listaFixa('ff.per', [['ano', 'Ano todo']].concat([1, 2, 3, 4].map(function (n) { return ['t' + n, n + 'º trimestre']; }), MESES.map(function (m, i) { return [pad(i + 1), m.charAt(0).toUpperCase() + m.slice(1)]; })));
  // "O que eu gostei" também é menu suspenso; a lista fica nas configurações.
  OPC_ADAPT['ref.gostei'] = { tirar: true, get: function () { return gosteiList().map(function (t) { return { t: t, c: 'pink' }; }); }, set: function (list) {
    var antes = gosteiList().slice(), n = list.map(function (o) { return o.t; });
    return api('POST', 'settings', { listas_patch: { gostei: n }, listas_base: { gostei: antes } }).then(function (st) { S.settings = st; }, fail);
  } };
  // Central de tarefas
  listaFixa('tf.mes', function () { return CP_MESES.map(function (m, i) { return [pad(i + 1), m]; }); });
  listaFixa('tf.ano', function () {
    var h = new Date(), o = {}; o[h.getFullYear()] = 1; if (h.getMonth() > 10) o[h.getFullYear() + 1] = 1; // em dezembro já dá para abrir o ano que vem
    S.controles.forEach(function (c) { if (c.ano) o[c.ano] = 1; }); S.compromissos.forEach(function (c) { o[cpQuando(c).slice(0, 4)] = 1; });
    [UI.tar.ano, UI.cp.ano, UI.ctlF.ano].forEach(function (a) { if (a) o[a] = 1; });
    return Object.keys(o).sort().reverse().map(function (a) { return [a, a]; });
  });
  listaFixa('tf.por', function () { return [['atividade', 'Atividade'], ['empresa', 'Empresa']]; });
  listaFixa('tf.setor', function () { return tfSetores().map(function (s) { return [s.k, s.t]; }); });
  listaFixa('cpf.setor', function () { return opcoes('cp.setores').map(function (o) { return [o.t, o.t]; }); });
  listaFixa('ff.tipo', [['receita', 'Receitas'], ['despesa', 'Despesas'], ['fixa', 'Despesas fixas'], ['variavel', 'Despesas variáveis']]);
  listaFixa('ff.mov', [['aporte', 'Aportes'], ['retirada', 'Retiradas']]);
  listaFixa('ff.status', [['pago', 'Pago ou recebido'], ['pendente', 'Em aberto'], ['vencido', 'Vencido']]);
  /** Opções de um filtro: o que está na lista mais o que já foi usado nos lançamentos. */
  function opcoesFiltro(listas, campo, tipos, sem) {
    return function () {
      var out = [], tem = {}, add = function (t) { if (t && !tem[t]) { tem[t] = 1; out.push([t, t]); } };
      listas().forEach(function (id) { opcoes(id).forEach(function (o) { add(o.t); }); });
      lancs().forEach(function (l) { if (tipos.indexOf(l.tipo) >= 0) add(l[campo]); });
      return (sem ? [['__sem', sem]] : []).concat(out);
    };
  }
  listaFixa('ff.cat', opcoesFiltro(function () {
    var t = UI.lan.tipo;
    return t === 'receita' ? ['fi.cat.receita'] : t === 'fixa' || t === 'variavel' ? ['fi.cat.' + t] : t === 'despesa' ? ['fi.cat.fixa', 'fi.cat.variavel'] : ['fi.cat.receita', 'fi.cat.fixa', 'fi.cat.variavel'];
  }, 'categoria', [], 'A classificar'));
  listaFixa('ff.catinv', opcoesFiltro(function () { return ['fi.cat.investimento']; }, 'categoria', ['investimento']));
  listaFixa('ff.cliente', opcoesFiltro(function () { return ['fi.cliente']; }, 'cliente', ['receita']));
  listaFixa('ff.fornecedor', opcoesFiltro(function () { return ['fi.fornecedor']; }, 'cliente', ['despesa', 'investimento']));
  listaFixa('ff.socio', opcoesFiltro(function () { return ['fi.socio']; }, 'cliente', ['aporte', 'retirada']));
  listaFixa('ff.forma', opcoesFiltro(function () { return ['fi.forma']; }, 'forma', ['receita', 'despesa']));
  listaFixa('ff.mes', function () {
    var ks = {}, k = ym(new Date()); lancs().forEach(function (l) { if (l.data) ks[l.data.slice(0, 7)] = 1; }); ks[k] = 1;
    if (UI.exp) { ks[UI.exp.de] = 1; ks[UI.exp.ate] = 1; }
    return Object.keys(ks).sort().reverse().map(function (x) { return [x, ymLabel(x, true)]; });
  });

  /** Quem está do outro lado: cliente só em receita, fornecedor em despesa e investimento, sócio em aporte e retirada. */
  function nomeTipo(tipo) { return tipo === 'receita' ? 'cliente' : tipo === 'aporte' || tipo === 'retirada' ? 'socio' : 'fornecedor'; }
  function catGrupo(l) { return l.tipo === 'despesa' ? natureza(l) || 'variavel' : l.tipo === 'aporte' || l.tipo === 'retirada' ? 'socio' : l.tipo; }
  function listaCat(l) { return 'fi.cat.' + catGrupo(l); }
  function listaStatus(l) { return 'fi.status.' + (sinal(l) > 0 ? 'entra' : 'sai'); }

  /** O que muda junto quando o tipo, a natureza ou a situação de um lançamento mudam. "antes" ainda tem o nome e a categoria antigos. */
  function lancJunto(l, k, v, tipoAntes) {
    var o = {};
    if (k === 'tipo') {
      o.natureza = v === 'despesa' ? 'variavel' : '';
      if (nomeTipo(v) !== nomeTipo(tipoAntes)) o.cliente = '';
    }
    if (k === 'tipo' || k === 'natureza') {
      var g = catGrupo(Object.assign({}, l, o));
      if (l.categoria && !opcoes('fi.cat.' + g).some(function (c) { return c.t === l.categoria; })) o.categoria = '';
      var cat = o.categoria === undefined ? l.categoria : o.categoria;
      if (v === 'aporte' && !cat) o.categoria = 'Aporte de capital';
      if (v === 'retirada' && !cat) o.categoria = 'Distribuição de lucros';
    }
    if (k === 'status') o.pago_em = v === 'pendente' ? '' : todayISO();
    return o;
  }
  // Direto na tabela
  DD_JUNTO.lancamentos = function (l, k, v, antes) {
    var o = lancJunto(l, k, v, k === 'tipo' ? antes : l.tipo);
    if (k === 'status' && v === 'pago') toast('Marcado com a data de hoje. Para mudar, abra o lançamento.');
    if (k === 'tipo' && (v === 'aporte' || v === 'retirada')) toast('Foi para a aba Aportes e retiradas.');
    if (k === 'tipo' && v === 'investimento') toast('Foi para a aba Investimentos.');
    return o;
  };
  // Na janela de lançamento
  DD_RASCUNHO['~lanc'] = function (k, v, antes) {
    var d = UI.draft;
    if (k === 'extras') return;
    Object.assign(d, lancJunto(d, k, v, k === 'tipo' ? antes : d.tipo));
    if (k === 'status') { d._igual = !d.id; if (d._igual) d.pago_em = v === 'pago' ? d.data : ''; }
    if (k === 'tipo' || k === 'natureza' || k === 'status') refreshLancForm();
  };
  FILTRO_MUDOU.lan = function (k, v) {
    var F = UI.lan;
    F.max = LANC_MAX;
    if (k === 'tipo') { F.cat = ''; if (v === 'receita') F.fornecedor = ''; else if (v) F.cliente = ''; }
    if (k === 'cliente' && v) F.fornecedor = '';
    if (k === 'fornecedor' && v) F.cliente = '';
  };
  /** Nomes que vieram do extrato entram na lista do menu, para escolher da próxima vez. */
  function guardarNomes(items) {
    var c = (S.settings.custom || {}).opcoes || {};
    return ['cliente', 'fornecedor', 'socio'].reduce(function (p, k) {
      return p.then(function () {
        var id = 'fi.' + k; if (!arr(c[id]).length) return null; // sem lista gravada, os nomes usados já aparecem sozinhos
        var ops = opcoes(id).slice(), n = ops.length;
        items.forEach(function (l) { if (l.cliente && nomeTipo(l.tipo) === k && !ops.some(function (o) { return o.t.toLowerCase() === l.cliente.toLowerCase(); })) ops.push({ t: l.cliente, c: 'gray' }); });
        return ops.length > n ? opcSalvar(id, ops) : null;
      });
    }, Promise.resolve());
  }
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
  /* ================================================================== */
  /* Notas em quadro: abas dos setores e da Biblioteca.                   */
  /* Lista com busca, pastas e notas; a nota já abre escrevendo           */
  /* e salva sozinha.                                                     */
  /* ================================================================== */

  /* ---------- texto <-> tela: cada linha é um bloco ---------- */
  // Guardado como texto simples: ## título, - item, - [ ] tarefa, 1. passo, > citação, | tabela |, links. Recuo: dois espaços por nível.
  // Formatos dentro da linha: **negrito** ^^itálico^^ ++sublinhado++ ~~riscado~~ ==marca-texto==
  var MD_FMT = [[/\*\*([^*]+)\*\*/g, 'b'], [/\^\^(\S|\S.*?\S)\^\^/g, 'i'], [/\+\+(\S|\S.*?\S)\+\+/g, 'u'], [/~~(\S|\S.*?\S)~~/g, 's'], [/==(\S|\S.*?\S)==/g, 'mark']];
  var MD_MARCA = { B: '**', STRONG: '**', I: '^^', EM: '^^', U: '++', S: '~~', STRIKE: '~~', DEL: '~~', MARK: '==' };
  function mdInline(s) {
    var fora = [], guarda = function (h) { fora.push(h); return '\u0001' + (fora.length - 1) + '\u0001'; };
    var fmt = function (t) { MD_FMT.forEach(function (f) { t = t.replace(f[0], '<' + f[1] + '>$1</' + f[1] + '>'); }); return t; };
    var out = esc(s).replace(/\u0001/g, '');
    // Endereços saem antes, para um "==" no meio do link não virar marca-texto.
    out = out.replace(/(!?)\[([^\]]+)\]\(arquivo:([a-zA-Z0-9._-]+)\)/g, function (m, f, t, id) { return guarda(arqNotaHTML(f, t, id)); });
    out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, function (m, t, u) { return guarda('<a href="' + u + '" data-md="1" target="_blank" rel="noopener">') + t + guarda('</a>'); });
    out = out.replace(/(^|[\s(*^+~=])(https?:\/\/[^\s<\u0001]+)/g, function (m, p, u) {
      var fim = (u.match(/([.,;:)]|\*\*|\^\^|\+\+|~~)+$/) || [''])[0];
      u = u.slice(0, u.length - fim.length);
      return p + guarda('<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>') + fim;
    });
    return fmt(out).replace(/\u0001(\d+)\u0001/g, function (m, n) { return fora[+n]; });
  }
  function edLer(l) {
    var m;
    if ((m = l.match(/^(#{2,4})\s+(.*)/))) return { t: 'h', n: m[1].length, x: m[2] };
    if (/^-{3,}\s*$/.test(l)) return { t: 'hr', x: '' };
    if ((m = l.match(/^>\s?(.*)/))) return { t: 'q', x: m[1] };
    if (/^\|.*\|\s*$/.test(l)) return { t: 'tb', cel: l.trim().slice(1, -1).split('|').map(function (c) { return c.trim(); }) };
    if ((m = l.match(/^(\s*)- \[( |x)\]\s?(.*)/i))) return { t: 'ck', i: m[1], on: m[2] !== ' ', x: m[3] };
    if ((m = l.match(/^(\s*)[-*]\s+(.*)/))) return { t: 'li', i: m[1], x: m[2] };
    if ((m = l.match(/^(\s*)(\d+)\.\s+(.*)/))) return { t: 'num', i: m[1], n: +m[2], x: m[3] };
    if ((m = l.match(/^((?: {2}|\t)+)(\S.*)/))) return { t: 'p', i: m[1], x: m[2] };
    return { t: 'p', x: l };
  }
  function edRecuo(i) { return i ? Math.min(6, Math.ceil(i.replace(/\t/g, '  ').length / 2)) : 0; }
  function edAtrs(b, est) {
    est = (b.i ? '--rec:' + edRecuo(b.i) + ';' : '') + (est || '');
    return ' class="nl nl-' + b.t + (b.t === 'h' && b.n > 2 ? ' nl-h3' : '') + (b.i ? ' sub' : '') + (b.on ? ' on' : '') + '" data-t="' + b.t + '"' + (b.i ? ' data-i="' + b.i.replace(/\t/g, '  ') + '"' : '') + (b.n ? ' data-n="' + b.n + '"' : '') + (est ? ' style="' + est + '"' : '');
  }
  function edBloco(l) {
    var b = edLer(l);
    if (b.t === 'hr') return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '" contenteditable="false"><hr></div>';
    if (b.t === 'tb') return '<div' + edAtrs(b, '--cels:' + b.cel.length) + ' data-raw="' + esc(l) + '">' + b.cel.map(function (c) { return '<span class="cel">' + (mdInline(c) || '<br>') + '</span>'; }).join('') + '</div>';
    return '<div' + edAtrs(b) + ' data-raw="' + esc(l) + '">' + (mdInline(b.x) || '<br>') + '</div>';
  }
  function edHTML(txt) { return String(txt || '').replace(/\r\n?/g, '\n').split('\n').map(edBloco).join(''); }
  function edSig(el) { return [el.getAttribute('data-t'), el.getAttribute('data-i'), el.getAttribute('data-n'), el.classList.contains('on'), el.innerHTML].join('|'); }
  /** Guarda como cada linha estava ao abrir: linha que ninguém mexeu volta exatamente igual. */
  function edFoto(root) { $all('.nl', root).forEach(function (el) { el._foto = edSig(el); }); }
  function edInline(no) {
    var out = '';
    [].forEach.call(no.childNodes, function (n) {
      if (n.nodeType === 3) { out += n.nodeValue.replace(/\u00a0/g, ' ').replace(/[\u200b\n]/g, ''); return; }
      if (n.nodeType !== 1) return;
      if (n.hasAttribute('data-arq')) { var nm = (n.tagName === 'IMG' ? n.getAttribute('alt') : n.textContent).trim(); if (nm) out += (n.tagName === 'IMG' ? '!' : '') + '[' + nm + '](arquivo:' + n.getAttribute('data-arq') + ')'; return; }
      if (n.tagName === 'BR') { if (n.nextSibling) out += '\n'; return; }
      var d = edInline(n);
      if (/^(DIV|P)$/.test(n.tagName)) out += (out ? '\n' : '') + d;
      else if (MD_MARCA[n.tagName] && d.trim()) out += d.split('\n').map(function (l) { var k = MD_MARCA[n.tagName]; return l.trim() ? l.replace(/^(\s*)([\s\S]*?)(\s*)$/, function (m, a, t, z) { return a + k + t + k + z; }) : l; }).join('\n');
      else if (n.tagName === 'A' && n.hasAttribute('data-md') && d) out += '[' + d + '](' + n.getAttribute('href') + ')';
      else out += d;
    });
    return out;
  }
  function edTexto(root) {
    return [].map.call(root.childNodes, function (el) {
      if (el.nodeType === 3) return el.nodeValue.replace(/\u00a0/g, ' ');
      if (el.nodeType !== 1) return '';
      if (el._foto && el._foto === edSig(el) && el.hasAttribute('data-raw')) return el.getAttribute('data-raw');
      var t = el.getAttribute('data-t') || 'p', i = el.getAttribute('data-i') || '', n = +el.getAttribute('data-n') || 1;
      if (t === 'hr') return '---';
      if (t === 'tb') return '| ' + [].map.call(el.querySelectorAll('.cel'), function (c) { return edInline(c).replace(/[|\n]/g, ' ').trim(); }).join(' | ') + ' |';
      var l = edInline(el).split('\n');
      var pre = t === 'h' ? new Array(Math.max(2, n) + 1).join('#') + ' ' : t === 'li' ? i + '- ' : t === 'ck' ? i + '- [' + (el.classList.contains('on') ? 'x' : ' ') + '] ' : t === 'num' ? i + n + '. ' : t === 'q' ? '> ' : i;
      if (t === 'h' && !l[0].trim()) pre = '';
      return pre + l.join('\n');
    }).join('\n');
  }

  /* ---------- escrever ---------- */
  // Pode haver mais de um texto na mesma tela (Conteúdo): vale o que está sendo escrito; sem cursor, o último.
  var ED_AT = null;
  function edRoot() {
    var a = document.activeElement; a = a && a.closest && a.closest('.nb-ed'); if (a) return (ED_AT = a);
    if (ED_AT && document.contains(ED_AT)) return ED_AT;
    return (ED_AT = $('.nb-ed'));
  }
  function edCaixa() { var r = edRoot(); return r && r.closest('.nb-nota, .ed-caixa'); }
  function edBarra() { var c = edCaixa(); return c && $('.nb-barra', c); }
  function edDaqui(el) { var c = el && el.closest('.nb-nota, .ed-caixa'), r = c && $('.nb-ed', c); if (r) ED_AT = r; }
  function edAtual() {
    var s = window.getSelection(), n = s && s.anchorNode, r = edRoot();
    if (!n || !r || !r.contains(n)) return null;
    while (n && n.parentNode !== r) n = n.parentNode;
    if (n && n.nodeType === 3) { var d = document.createElement('div'); d.className = 'nl nl-p'; d.setAttribute('data-t', 'p'); r.insertBefore(d, n); d.appendChild(n); edCursor(d, true); return d; }
    return n && n.nodeType === 1 ? n : null;
  }
  function edSelecionados() {
    var s = window.getSelection(), r = edRoot(), a = edAtual();
    if (!a || !s.rangeCount || s.isCollapsed) return a ? [a] : [];
    return [].filter.call(r.children, function (el) { return s.getRangeAt(0).intersectsNode(el); });
  }
  function edCursor(el, fim) {
    var r = document.createRange(), s = window.getSelection();
    if (el.getAttribute('data-t') === 'tb') el = el.querySelector('.cel') || el;
    r.selectNodeContents(el); r.collapse(!fim); s.removeAllRanges(); s.addRange(r);
  }
  function edTipo(el, t, op) {
    op = op || {};
    var on = !!op.on, i = op.i != null ? op.i : (/^(li|ck|num|p)$/.test(t) ? el.getAttribute('data-i') || '' : '');
    var n = t === 'h' ? op.n || 2 : t === 'num' ? op.n || 1 : 0;
    var tmp = document.createElement('div'); tmp.innerHTML = '<div' + edAtrs({ t: t, i: i, n: n, on: on }) + '></div>';
    [].slice.call(el.attributes).forEach(function (a) { el.removeAttribute(a.name); });
    [].forEach.call(tmp.firstChild.attributes, function (a) { el.setAttribute(a.name, a.value); });
    if (!el.firstChild) el.innerHTML = '<br>';
  }
  function edNumeros() { // 1, 2, 3... em cada sequência de passos, por nível de recuo
    var n = [];
    [].forEach.call(edRoot().children, function (el) {
      var v = edRecuo(el.getAttribute('data-i')), t = el.getAttribute('data-t');
      if (t !== 'num') { n.length = t === 'li' || t === 'ck' ? Math.min(n.length, v) : 0; return; }
      n.length = Math.min(n.length, v + 1); n[v] = n[v] ? n[v] + 1 : v ? 1 : +el.getAttribute('data-n') || 1;
      if (+el.getAttribute('data-n') !== n[v]) el.setAttribute('data-n', n[v]);
    });
  }
  function edNoInicio(el) {
    var s = window.getSelection(); if (!s.isCollapsed) return false;
    var r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.anchorNode, s.anchorOffset);
    return !r.toString();
  }
  function edQuebra(el) { // corta o bloco no cursor; devolve o de baixo
    var s = window.getSelection(), r = document.createRange(); r.selectNodeContents(el); r.setStart(s.anchorNode, s.anchorOffset);
    var novo = document.createElement('div'), t = el.getAttribute('data-t');
    novo.appendChild(r.extractContents());
    if (!novo.textContent) novo.innerHTML = '<br>'; if (!el.textContent) el.innerHTML = '<br>';
    edTipo(novo, /^(li|ck|num|q)$/.test(t) ? t : 'p', { i: el.getAttribute('data-i') || '', n: t === 'num' ? (+el.getAttribute('data-n') || 1) + 1 : 0 });
    el.after(novo); return novo;
  }
  document.addEventListener('beforeinput', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    var ip = e.inputType, el;
    if (ip === 'insertParagraph' || ip === 'insertLineBreak') {
      e.preventDefault();
      if (!window.getSelection().isCollapsed) document.execCommand('delete');
      el = edAtual(); if (!el) return;
      var t = el.getAttribute('data-t');
      if (t === 'tb') {
        var lin = document.createElement('div'); lin.innerHTML = '|' + new Array(el.querySelectorAll('.cel').length + 1).join(' |');
        var d = document.createElement('div'); d.innerHTML = edBloco(lin.textContent); el.after(d.firstChild); edCursor(el.nextSibling);
      } else if (/^(li|ck|num|q)$/.test(t) && !el.textContent.trim()) { edTipo(el, 'p'); edCursor(el); }
      else edCursor(edQuebra(el));
      edNumeros(); edMudou();
    } else if (ip === 'historyUndo' || ip === 'historyRedo') { e.preventDefault(); edVolta(ip === 'historyUndo' ? -1 : 1);
    } else if (ip === 'deleteContentBackward') {
      el = edAtual(); if (!el || !edNoInicio(el)) {
        if (el && el.getAttribute('data-t') === 'tb') { var c = window.getSelection().anchorNode; c = c && (c.nodeType === 1 ? c : c.parentNode).closest('.cel'); if (c && window.getSelection().isCollapsed && edNoInicio(c)) e.preventDefault(); }
        return;
      }
      var tp = el.getAttribute('data-t'), ant = el.previousElementSibling;
      if (tp === 'tb') { e.preventDefault(); if (!el.textContent.trim()) { var v = ant || el.nextElementSibling; el.remove(); if (v) edCursor(v, true); edMudou(); } }
      else if (tp !== 'p') { e.preventDefault(); edTipo(el, 'p'); edCursor(el); edNumeros(); edMudou(); }
      else if (el.getAttribute('data-i')) { e.preventDefault(); edTipo(el, 'p', { i: el.getAttribute('data-i').replace(/\t/g, '  ').slice(2) }); edCursor(el); edMudou(); }
      else if (ant && /^(hr|tb)$/.test(ant.getAttribute('data-t'))) { e.preventDefault(); if (ant.getAttribute('data-t') === 'hr') { ant.remove(); edMudou(); } else if (!el.textContent.trim()) { el.remove(); edCursor(ant); edMudou(); } }
    }
  });
  document.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    if (!r.children.length) { r.innerHTML = r.textContent ? '<div>' + r.innerHTML + '</div>' : '<div><br></div>'; edTipo(r.firstChild, 'p'); edCursor(r.firstChild, true); }
    [].forEach.call(r.children, function (el) { if (!el.getAttribute('data-t')) edTipo(el, 'p'); });
    var el = edAtual(), m;
    // "- ", "[] ", "# ", "1. " e "> " no começo da linha viram lista, tarefa, título, passo e destaque
    if (el && el.getAttribute('data-t') === 'p' && e.inputType === 'insertText' && (m = edInline(el).match(/^(-|\*|\[ ?\]|#{1,3}|\d+\.|>) /))) {
      var s = window.getSelection(), n = s.anchorNode;
      if (n.nodeType === 3 && s.anchorOffset === m[0].length) {
        n.nodeValue = n.nodeValue.slice(m[0].length); var k = m[1];
        edTipo(el, k === '-' || k === '*' ? 'li' : k.charAt(0) === '[' ? 'ck' : k.charAt(0) === '#' ? 'h' : k === '>' ? 'q' : 'num', { n: k.charAt(0) === '#' ? Math.max(2, k.length) : parseInt(k, 10) || 1 });
        if (!el.textContent) el.innerHTML = '<br>'; edCursor(el);
      }
    }
    edMudou(/^(insertText|insertCompositionText|deleteContentBackward)$/.test(e.inputType));
  });
  document.addEventListener('paste', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) return;
    e.preventDefault(); var fs = (e.clipboardData || {}).files; if (fs && fs.length) { arqNotaPoe(fs); return; }
    var txt = String((e.clipboardData || window.clipboardData).getData('text/plain') || '').replace(/\r\n?/g, '\n').replace(/\n+$/, ''), l = txt.split('\n');
    if (l.length < 2) { document.execCommand('insertText', false, txt); return; }
    if (!window.getSelection().isCollapsed) document.execCommand('delete');
    var el = edAtual(); if (!el || el.getAttribute('data-t') === 'tb') { document.execCommand('insertText', false, l.join(' ')); return; }
    var baixo = edQuebra(el), d = document.createElement('div'); d.innerHTML = l.map(edBloco).join('');
    var ult = d.lastChild; while (d.firstChild) baixo.before(d.firstChild);
    if (!el.textContent.trim() && el.getAttribute('data-t') === 'p') el.remove();
    if (!baixo.textContent.trim()) baixo.remove();
    edCursor(ult, true); edNumeros(); edMudou();
  });
  document.addEventListener('keydown', function (e) {
    var r = e.target.closest && e.target.closest('.nb-ed'); if (!r) { if (e.key === 'Enter' && e.target.classList && e.target.classList.contains('nb-tit')) { e.preventDefault(); var ed = edRoot(); if (ed) { ed.focus(); edCursor(ed.firstElementChild); } } return; }
    var tc = (e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase();
    if (tc === 'z' || tc === 'y') { e.preventDefault(); edVolta(tc === 'y' || e.shiftKey ? 1 : -1); return; }
    if (tc === 'k') { e.preventDefault(); ED_FAZ.lk(); return; }
    if (e.key !== 'Tab') return;
    var el = edAtual(), t = el && el.getAttribute('data-t');
    if (t === 'tb') { e.preventDefault(); var cs = $all('.nl-tb .cel', r), a = window.getSelection().anchorNode, c = (a.nodeType === 1 ? a : a.parentNode).closest('.cel'), p = cs[cs.indexOf(c) + (e.shiftKey ? -1 : 1)]; if (p) edCursor(p); return; }
    if (!/^(li|ck|num|p)$/.test(t)) return;
    e.preventDefault(); edRecua(e.shiftKey ? -1 : 1);
  });
  // Quadradinho da tarefa: fica à esquerda do texto.
  document.addEventListener('click', function (e) {
    var ck = e.target.closest && e.target.closest('.nb-ed .nl-ck'); if (!ck) return;
    if (e.clientX - ck.getBoundingClientRect().left > 28) return;
    ck.classList.toggle('on'); edMudou();
  });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.nb-barra, .nb-topo, .nb-desf')) if (e.target.tagName !== 'INPUT') e.preventDefault(); }); // não perde a seleção
  function edLinhas() { return edSelecionados().filter(function (x) { return !/^(tb|hr)$/.test(x.getAttribute('data-t')); }); }
  /** Refaz a seleção depois de mexer nos blocos (o navegador perde o cursor quando um bloco muda de lugar). */
  function edGuardaSel() { var s = window.getSelection(); return s.rangeCount ? [s.anchorNode, s.anchorOffset, s.focusNode, s.focusOffset] : null; }
  function edPoeSel(g) { if (g) try { window.getSelection().setBaseAndExtent(g[0], g[1], g[2], g[3]); } catch (e) { /* o trecho saiu */ } }
  function edRecua(d) {
    var g = edGuardaSel();
    edLinhas().forEach(function (x) {
      var t = x.getAttribute('data-t'), n = Math.max(0, Math.min(6, edRecuo(x.getAttribute('data-i')) + d)); if (!/^(p|li|ck|num)$/.test(t)) return;
      edTipo(x, t, { i: new Array(n + 1).join('  '), n: +x.getAttribute('data-n') || 1, on: x.classList.contains('on') });
    });
    edPoeSel(g); edNumeros(); edMudou();
  }
  /** Sobe ou desce as linhas escolhidas. Tabela anda inteira; dentro dela, a linha troca com a vizinha. */
  function edMove(d) {
    var l = edSelecionados(); if (!l.length) return;
    var tb = function (x) { return x && x.getAttribute('data-t') === 'tb'; }, viz = d < 0 ? 'previousElementSibling' : 'nextElementSibling', g = edGuardaSel();
    var prim = l[0], ult = l[l.length - 1], v = (d < 0 ? prim : ult)[viz];
    if (tb(prim) && tb(ult) && !tb(v)) { while (tb(prim.previousElementSibling)) prim = prim.previousElementSibling; while (tb(ult.nextElementSibling)) ult = ult.nextElementSibling; v = (d < 0 ? prim : ult)[viz]; }
    if (!v) return;
    if (tb(v) && !tb(d < 0 ? prim : ult)) while (tb(v[viz])) v = v[viz];
    var f = document.createDocumentFragment(), x = prim, prox; while (x) { prox = x === ult ? null : x.nextElementSibling; f.appendChild(x); x = prox; }
    if (d < 0) v.before(f); else v.after(f);
    edPoeSel(g); edNumeros(); edMudou(); edVer();
  }
  function edTextos(no) { var w = document.createTreeWalker(no, NodeFilter.SHOW_TEXT), o = [], n; while ((n = w.nextNode())) o.push(n); return o; }
  /** Marca-texto: liga ou desliga no trecho escolhido, letra por letra. */
  function edMarca() {
    var s = window.getSelection(), r = s.rangeCount && s.getRangeAt(0); if (!r) return;
    var m = document.createElement('mark'), z;
    if (r.collapsed) { // sem trecho: o que escrever agora sai marcado (ou para de marcar)
      var no = (r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentNode).closest('.nb-ed mark');
      z = document.createTextNode('\u200b');
      if (no) no.after(z); else { m.appendChild(z); r.insertNode(m); }
      s.collapse(z, 1); edEstado(); return;
    }
    var a = r.startContainer, b = r.endContainer, ai = r.startOffset, bi = r.endOffset;
    if (b.nodeType === 3 && bi < b.length) b.splitText(bi);
    if (a.nodeType === 3 && ai > 0) { var a2 = a.splitText(ai); if (b === a) b = a2; }
    var q = document.createRange(); q.setStart(a.nodeType === 3 && ai > 0 ? a2 : a, a.nodeType === 3 ? 0 : ai);
    if (b.nodeType === 3) q.setEnd(b, b.length); else q.setEnd(b, bi);
    var ts = edTextos(edRoot()).filter(function (t) { return t.length && q.comparePoint(t, 0) === 0 && q.comparePoint(t, t.length) === 0; }); if (!ts.length) return;
    var tira = ts.every(function (t) { return t.parentNode.closest('.nb-ed mark'); });
    ts.forEach(function (t) {
      var pai = t.parentNode.closest('.nb-ed mark');
      if (tira) { // desmancha a marca e remarca só o que ficou de fora
        var resto = edTextos(pai).filter(function (x) { return x !== t; });
        while (pai.firstChild) pai.before(pai.firstChild); pai.remove();
        resto.forEach(function (x) { if (x.length) { var k = document.createElement('mark'); x.before(k); k.appendChild(x); } });
      } else if (!pai) { var n = document.createElement('mark'); t.before(n); n.appendChild(t); }
    });
    $all('mark', edRoot()).forEach(function (k) { var p = k.nextSibling; while (p && p.nodeType === 1 && p.tagName === 'MARK') { while (p.firstChild) k.appendChild(p.firstChild); p.remove(); p = k.nextSibling; } });
    s.setBaseAndExtent(ts[0], 0, ts[ts.length - 1], ts[ts.length - 1].length); edMudou();
  }
  function edCmd(c) { return function () { document.execCommand(c); edMudou(); }; }
  function edBlocoTipo(k) {
    return function () {
      var g = edGuardaSel(), sel = edLinhas(), todos = sel.length && sel.every(function (x) { return x.getAttribute('data-t') === k; });
      sel.forEach(function (x, i) { edTipo(x, todos ? 'p' : k, { n: k === 'num' ? i + 1 : 0 }); });
      edPoeSel(g); if (sel.length === 1 && !sel[0].textContent) edCursor(sel[0]);
      edNumeros(); edMudou();
    };
  }
  var ED_FAZ = {
    b: edCmd('bold'), i: edCmd('italic'), u: edCmd('underline'), s: edCmd('strikeThrough'), m: edMarca,
    lk: function () { // o campo do link abre no lugar da barra
      var s = window.getSelection(), a = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentNode).closest('.nb-ed a');
      if (!edAtual()) return;
      NB.link = { sel: edGuardaSel(), a: a };
      var b = edBarra(); b.classList.add('nb-linkando');
      b.insertAdjacentHTML('beforeend', '<div class="nb-lk">' + icon('link') + '<input type="url" inputmode="url" placeholder="Colar o link" aria-label="Link" value="' + esc(a ? a.getAttribute('href') : '') + '"><button type="button" data-act="ed-link" aria-label="Colocar o link">' + icon('check') + '</button><button type="button" data-act="ed-link" data-v="x" aria-label="Fechar">' + icon('x') + '</button></div>');
      $('.nb-lk input').focus(); $('.nb-lk input').select();
    },
    rm: function () { edRecua(-1); }, rp: function () { edRecua(1); }, up: function () { edMove(-1); }, dn: function () { edMove(1); },
    q: edBlocoTipo('q'), li: edBlocoTipo('li'), num: edBlocoTipo('num'), ck: edBlocoTipo('ck'), h: edBlocoTipo('h'),
    tb: function () {
      var a = edAtual(), d = document.createElement('div'); d.innerHTML = edBloco('| Nome | Detalhe |') + edBloco('|  |  |') + edBloco('|  |  |');
      var prim = d.firstChild; while (d.lastChild) a.after(d.lastChild);
      if (!prim.parentNode.lastElementChild.matches('.nl-p')) prim.parentNode.insertAdjacentHTML('beforeend', edBloco(''));
      edCursor(prim); edMudou();
    }
  };
  ACT['ed-link'] = function (el) {
    edDaqui(el); var L = NB.link, b = edBarra(), inp = $('.nb-lk input'), u = inp ? inp.value.trim() : '', ed = edRoot(); if (!L || !b) return;
    NB.link = null; b.classList.remove('nb-linkando'); $('.nb-lk', b).remove(); ed.focus(); edPoeSel(L.sel);
    if (el && el.getAttribute('data-v') === 'x') return;
    if (u && !/^https?:\/\//i.test(u)) u = 'https://' + u.replace(/^[a-z]+:\/*/i, '');
    u = u.replace(/\s/g, '%20').replace(/\)/g, '%29');
    if (L.a) { if (u) { L.a.setAttribute('href', u); L.a.setAttribute('data-md', '1'); } else { while (L.a.firstChild) L.a.before(L.a.firstChild); L.a.remove(); } edMudou(); return; }
    if (!u || !/^https?:\/\/[^\s.]+\.\S/.test(u)) { if (u) toast('Esse link não parece certo.', true); return; }
    if (window.getSelection().isCollapsed) document.execCommand('insertText', false, u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));
    if (L.sel && window.getSelection().isCollapsed) { var s = window.getSelection(), n = s.anchorNode, t = u.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''); s.setBaseAndExtent(n, s.anchorOffset - t.length, n, s.anchorOffset); }
    document.execCommand('createLink', false, u);
    $all('a', ed).forEach(function (a) { if (a.getAttribute('href') === u) { a.setAttribute('data-md', '1'); a.target = '_blank'; a.rel = 'noopener'; } });
    window.getSelection().collapseToEnd(); edMudou();
  };
  document.addEventListener('keydown', function (e) {
    if (!e.target.closest || !e.target.closest('.nb-lk')) return;
    if (e.key === 'Enter') { e.preventDefault(); ACT['ed-link'](null); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); ACT['ed-link']($('.nb-lk [data-v="x"]')); }
  }, true);
  ACT['ed-fmt'] = function (el) {
    edDaqui(el); var r = edRoot(); if (!r) return;
    if (document.activeElement !== r) r.focus({ preventScroll: true });
    if (!edAtual()) { r.focus(); edCursor(r.lastElementChild, true); }
    ED_FAZ[el.getAttribute('data-k')](); edEstado();
  };
  var ED_BARRA = [['arq', 'Foto ou arquivo'], ['b', 'Negrito'], ['i', 'Itálico'], ['u', 'Sublinhado'], ['s', 'Riscado'], ['m', 'Marca-texto'], ['lk', 'Link'], 0, ['rm', 'Diminuir recuo'], ['rp', 'Aumentar recuo'], ['up', 'Mover para cima'], ['dn', 'Mover para baixo'], 0,
    ['q', 'Citação'], ['li', 'Lista'], ['num', 'Lista numerada'], ['ck', 'Tarefa'], ['h', 'Título'], ['tb', 'Tabela']];
  Object.assign(ICON, {
    'ed-b': '<path d="M7 4.5h6a3.7 3.7 0 0 1 0 7.4H7zM7 11.9h6.8a3.8 3.8 0 0 1 0 7.6H7z" stroke-width="2.6"/>', 'ed-i': '<path d="M10.5 4.5H17M7 19.5h6.5M14 4.5 10 19.5"/>', 'ed-u': '<path d="M7 4v7a5 5 0 0 0 10 0V4M5.5 20.5h13"/>',
    'ed-s': '<path d="M4 12h16M16.5 7.2C16 5.4 14.300 4.300 12 4.300c-2.700 0-4.500 1.400-4.500 3.500 0 1 .4 1.700 1 2.300M7.300 16.300c.5 2 2.300 3.200 4.900 3.200 2.800 0 4.700-1.400 4.700-3.600 0-.7-.2-1.300-.5-1.800"/>',
    'ed-m': '<path d="m9 11 6 6M4 20.500h6l9.600-9.600a1.800 1.800 0 0 0 0-2.500l-3-3a1.800 1.800 0 0 0-2.500 0L6.500 13v3.200z"/>', 'ed-lk': '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400"/>',
    'ed-rm': '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M7.500 9.500 5 12l2.500 2.500"/>', 'ed-rp': '<path d="M4 5h16M11 10h9M11 14h9M4 19h16M5 9.500 7.500 12 5 14.500"/>',
    'ed-up': '<path d="M5 20h14M12 16V4M7 9l5-5 5 5"/>', 'ed-dn': '<path d="M5 4h14M12 8v12M7 15l5 5 5-5"/>',
    'ed-q': '<path d="M5 4.500v15"/><rect x="9.500" y="6.500" width="10.500" height="11" rx="2"/>', 'ed-li': '<path d="M9.500 6H20M9.500 12H20M9.500 18H20"/><path d="M5 6h.01M5 12h.01M5 18h.01" stroke-width="3.400"/>',
    'ed-num': '<path d="M10.500 6H20M10.500 12H20M10.500 18H20M4 4.500 5.500 4v4.500M4 14.500c0-1 2.500-1.300 2.500.2 0 1-2.500 1.700-2.500 3.300h2.700"/>', 'ed-ck': '<circle cx="12" cy="12" r="8.500"/><path d="m8.500 12.200 2.500 2.500 4.700-5"/>',
    'ed-h': '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>', 'ed-tb': '<rect x="3.500" y="5" width="17" height="14" rx="2"/><path d="M3.500 10h17M12 5v14"/>',
    'ed-arq': '<path d="m20.500 11.500-8.300 8.300a5.200 5.200 0 0 1-7.400-7.400l8.600-8.600a3.500 3.500 0 0 1 5 5l-8.700 8.600a1.700 1.700 0 0 1-2.500-2.400l7.700-7.700"/>',
    link: '<path d="M10 14a4.500 4.500 0 0 0 6.400 0l3.200-3.200a4.500 4.500 0 0 0-6.400-6.400L12 5.600M14 10a4.500 4.500 0 0 0-6.400 0l-3.200 3.200a4.500 4.500 0 0 0 6.400 6.400L12 18.400"/>',
    desfaz: '<path d="M8.500 5 4 9.500 8.500 14M4 9.500h10a5.500 5.500 0 0 1 0 11h-3"/>', refaz: '<path d="M15.500 5 20 9.500 15.500 14M20 9.500H10a5.500 5.500 0 0 0 0 11h3"/>', envia: '<path d="M12 15V3M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17"/>'
  });
  /** Acende na barra o que vale onde está o cursor. */
  function edEstado() {
    var b = edBarra(), el = b && edAtual(); if (!b) return;
    var on = {}, t = el && el.getAttribute('data-t'), n = el && window.getSelection().anchorNode; if (n && n.nodeType === 3) n = n.parentNode;
    if (el) { ['bold', 'italic', 'underline', 'strikeThrough'].forEach(function (c, i) { try { on['bius'.charAt(i)] = document.queryCommandState(c); } catch (e) { /* sem suporte */ } }); on.m = !!n.closest('.nb-ed mark'); on.lk = !!n.closest('.nb-ed a'); on[t] = true; if (on.lk) on.u = !!n.closest('.nb-ed u'); }
    $all('button[data-k]', b).forEach(function (x) { x.setAttribute('aria-pressed', !!on[x.getAttribute('data-k')]); });
  }
  document.addEventListener('selectionchange', function () { if (edRoot() && !NB.link) edEstado(); });

  /* ---------- desfazer e refazer ---------- */
  var HIST = { nota: '', l: [], i: 0, t: 0 };
  function edOnde() { // [linha, letra] do cursor
    var el = edAtual(), s = window.getSelection(), r; if (!el) return null;
    r = document.createRange(); r.selectNodeContents(el); r.setEnd(s.focusNode, s.focusOffset); return [[].indexOf.call(edRoot().children, el), r.toString().length];
  }
  function edIr(o) {
    var r = edRoot(), el = o && r.children[Math.min(o[0], r.children.length - 1)], n = o && o[1]; if (!el) return;
    var ts = edTextos(el), i = 0; while (i < ts.length && n > ts[i].length) n -= ts[i++].length;
    if (ts[i]) window.getSelection().collapse(ts[i], n); else edCursor(el);
  }
  // Cada texto tem o próprio desfazer.
  var HISTS = {};
  function edHist(ed) {
    var c = ed.closest('.nb-nota, .ed-caixa'), id = c.classList.contains('ed-caixa') ? 'c:' + (UI.draft && UI.draft.id || 0) + ':' + c.getAttribute('data-campo') : c.getAttribute('data-ent') + c.getAttribute('data-id');
    var x = edTexto(ed), h = HISTS[id]; if (!h || (h.l[h.i] || {}).x !== x) h = HISTS[id] = { nota: id, l: [{ x: x, c: null }], i: 0, t: 0 };
    HIST = h;
  }
  document.addEventListener('focusin', function (e) { var r = e.target.closest && e.target.closest('.nb-ed'); if (r) { ED_AT = r; edHist(r); edDesfaz(); } });
  /** Leva o texto para onde ele mora: a nota (salva sozinha) ou o conteúdo aberto. */
  function edGrava(x) {
    var c = edCaixa(); if (!c) return;
    if (c.classList.contains('ed-caixa')) caixaPoe(c, x); else { var o = nbItem(); if (o) nbPoe(o, o.campo, x); }
  }
  function edPasso(x, digitando) {
    var a = Date.now(); if (HIST.l[HIST.i] && HIST.l[HIST.i].x === x) return;
    if (digitando && HIST.junta && HIST.i === HIST.l.length - 1 && a - HIST.t < 2500) HIST.l[HIST.i] = { x: x, c: edOnde() };
    else { HIST.l = HIST.l.slice(Math.max(0, HIST.i - 150), HIST.i + 1).concat([{ x: x, c: edOnde() }]); HIST.i = HIST.l.length - 1; HIST.t = a; }
    HIST.junta = digitando; edDesfaz();
  }
  function edVolta(d) {
    var p = HIST.l[HIST.i + d], r = edRoot(); if (!p || !r) return;
    var de = HIST.l[HIST.i]; HIST.i += d; HIST.junta = false;
    r.innerHTML = edHTML(p.x); edFoto(r); r.focus({ preventScroll: true }); edIr((d < 0 ? de.c && [Math.min(de.c[0], r.children.length - 1), p.c && p.c[0] === de.c[0] ? p.c[1] : 9999] : 0) || p.c || [r.children.length - 1, 9999]);
    edGrava(p.x); edVer(); edDesfaz();
  }
  function edDesfaz() { var m = $('.nb-desf'); if (m) { m.children[0].disabled = !HIST.i; m.children[1].disabled = HIST.i >= HIST.l.length - 1; } }
  ACT['ed-desf'] = function (el) {
    var m = $('.nb-desf'); if (m) { m.remove(); return; }
    edDaqui(el); edHist(edRoot());
    el.parentNode.insertAdjacentHTML('beforeend', '<div class="nb-desf" role="menu"><button type="button" role="menuitem" data-act="ed-volta" data-v="-1">' + icon('desfaz') + 'Desfazer</button><button type="button" role="menuitem" data-act="ed-volta" data-v="1">' + icon('refaz') + 'Refazer</button></div>'); edDesfaz();
  };
  ACT['ed-volta'] = function (el) { edVolta(+el.getAttribute('data-v')); };
  document.addEventListener('pointerdown', function (e) { var m = $('.nb-desf'); if (m && !(e.target.closest && e.target.closest('.nb-desf, [data-act="ed-desf"]'))) m.remove(); });

  /* ---------- compartilhar e concluir ---------- */
  function edParaTexto(txt) { // o texto como a pessoa lê, sem as marcas
    return String(txt || '').split('\n').map(function (x) {
      var b = edLer(x), rec = new Array(edRecuo(b.i) + 1).join('  '); if (b.t === 'hr') return ''; if (b.t === 'tb') return b.cel.map(nbLimpo).join(' | ');
      b.x = b.x.replace(/!?\[([^\]]+)\]\(arquivo:[^)]+\)/g, '$1');
      return rec + (b.t === 'li' ? '• ' : b.t === 'num' ? b.n + '. ' : b.t === 'ck' ? (b.on ? '✓ ' : '○ ') : '') + b.x.split(/(\[[^\]]+\]\(https?:[^)]+\)|https?:\/\/\S+)/).map(function (y, i) { var m = i % 2 && /^\[(.+)\]\((.+)\)$/.exec(y); return m ? nbLimpo(m[1]) + ' (' + m[2] + ')' : i % 2 ? y : /^\s*(.*?)\s*$/.test(y) ? y.match(/^\s*/)[0] + nbSemFmt(y.trim()) + (y.trim() ? y.match(/\s*$/)[0] : '') : y; }).join('');
    }).join('\n').trim();
  }
  function nbParaMandar(o) {
    var it = byId(S[o.ent], o.id), tit = String(it.titulo || '').trim();
    return { title: tit || nbNome(o.ent, it), text: (tit && o.ent !== 'modelos' ? tit + '\n\n' : '') + edParaTexto(it[o.campo]) };
  }
  ACT['nb-envia'] = function (el) {
    var cx = el.closest('.ed-caixa'), o = !cx && nbItem(), d; if (!cx && !o) return;
    d = cx ? { title: String(UI.draft.titulo || ''), text: edParaTexto(edTexto($('.nb-ed', cx))) } : nbParaMandar(o); if (!d.text) return;
    if (navigator.share && ehCel()) { navigator.share(d).catch(function () { /* desistiu */ }); return; }
    navigator.clipboard.writeText(d.text).then(function () { toast('Copiado.'); }, function () { toast('Não deu para copiar.', true); });
  };
  ACT['nb-ok-nota'] = function () { if (document.activeElement) document.activeElement.blur(); window.getSelection().removeAllRanges(); nbGuarda(); };
  // Escrevendo: aparece o "concluir" e, no celular, a barra logo acima do teclado.
  function nbFoco() { $all('.ed-caixa').forEach(function (c) { c.classList.toggle('escrevendo', !!document.activeElement && c.contains(document.activeElement) && document.activeElement !== c && /INPUT|DIV/.test(document.activeElement.tagName)); }); var n = $('.nb-nota[data-ent]'); if (n) n.classList.toggle('escrevendo', !!document.activeElement && n.contains(document.activeElement) && /INPUT|TEXTAREA|DIV/.test(document.activeElement.tagName)); nbTeclado(); }
  document.addEventListener('focusin', nbFoco); document.addEventListener('focusout', function () { setTimeout(nbFoco, 60); });
  function nbTeclado() {
    var n = $('.nb-aberta .nb-nota'), v = window.visualViewport, cb = $('.ed-caixa.escrevendo .nb-barra'); if (!v || !ehCel()) return;
    var z = parseFloat(getComputedStyle($('#content') || document.body).zoom) || 1, some = window.innerHeight - v.height > 80;
    if (cb) cb.style.bottom = some ? Math.max(8, window.innerHeight - v.offsetTop - v.height + 8) / z + 'px' : '';
    if (!n) return;
    n.style.top = some ? v.offsetTop / z + 'px' : ''; n.style.height = some ? v.height / z + 'px' : ''; n.classList.toggle('com-teclado', some);
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', function () { nbTeclado(); setTimeout(edVer, 50); }); window.visualViewport.addEventListener('scroll', nbTeclado); }
  /** Mantém a linha do cursor à vista, sem ficar atrás da barra. */
  function edVer() {
    var el = document.activeElement === edRoot() && edAtual(), b = edBarra(), rol = $('.nb-aberta .nb-rola'); if (!el || !b) return;
    var q = el.getBoundingClientRect(), y = rol && !ehCel() ? rol.getBoundingClientRect().bottom - 30 : b.getBoundingClientRect().top - 10, dif = q.bottom - y; if (q.height > 200) return;
    var alvo = rol && getComputedStyle(rol).overflowY === 'auto' ? rol : window, topo = alvo === rol ? rol.getBoundingClientRect().top : 70;
    if (dif > 0) alvo.scrollBy(0, dif); else if (q.top < topo) alvo.scrollBy(0, q.top - topo - 10);
  }

  /* ---------- salvar sozinho ---------- */
  var NB = { pend: null, timer: null, em: 0, nova: 0 };
  function nbCampo(ent) { return ent === 'referencias' ? 'por_que' : 'conteudo'; }
  function nbItem() { var e = $('.nb-nota[data-ent]'); return e ? { ent: e.getAttribute('data-ent'), id: +e.getAttribute('data-id'), campo: nbCampo(e.getAttribute('data-ent')) } : null; }
  function nbMarca(ent, it) { return ent === 'paginas' ? it.chave : 'n=' + (ent === 'modelos' ? it.key : it.id); }
  function nbStatus(t) { var s = $('.nb-status'); if (s) s.textContent = t; }
  function nbPoe(o, k, v) {
    var it = byId(S[o.ent], o.id); if (!it || it[k] === v) return;
    if (NB.pend && (NB.pend.ent !== o.ent || NB.pend.id !== o.id)) nbGuarda();
    it[k] = v;
    NB.pend = NB.pend || { ent: o.ent, id: o.id, d: {} }; NB.pend.d[k] = v;
    nbStatus('Salvando…'); clearTimeout(NB.timer); NB.timer = setTimeout(nbGuarda, 800);
    var lin = $('.nb-lista [data-nota="' + o.id + '"]'); if (lin) { if (!$('.nb-nota div.nb-tit')) $('.title', lin).textContent = nbNome(o.ent, it); $('time', lin).textContent = fmtDate(todayISO()); $('.nb-tr', lin).textContent = nbResumo(o.ent, it); $('.nb-ck', lin).textContent = nbFeitas(o.ent, it); }
  }
  function edMudou(digitando) { var r = edRoot(), x; if (!r) return; x = edTexto(r); edPasso(x, digitando === true); edGrava(x); edVer(); }
  function nbGuarda() {
    clearTimeout(NB.timer);
    var p = NB.pend; if (!p) return Promise.resolve(); NB.pend = null;
    return entPut(p.ent, p.id, p.d).then(function (sv) {
      var it = byId(S[p.ent], p.id); NB.em = Date.now();
      if (it) { it.updated_at = sv.updated_at; if (!NB.pend) nbStatus('Salvo'); }
    }, function (e) {
      if (!byId(S[p.ent], p.id)) return;
      NB.pend = { ent: p.ent, id: p.id, d: Object.assign(p.d, NB.pend && NB.pend.id === p.id ? NB.pend.d : {}) };
      nbStatus('Ainda não salvou. Tentando de novo…'); NB.timer = setTimeout(nbGuarda, 6000);
    });
  }
  document.addEventListener('input', function (e) {
    var k = e.target.getAttribute && e.target.getAttribute('data-nb'), o = k && nbItem(); if (!o) return;
    nbPoe(o, k, e.target.value); if (e.target.tagName === 'TEXTAREA') autoGrow(e.target);
  });
  // Saiu da nota: guarda na hora. Nota nova que ficou em branco some, como no celular.
  window.addEventListener('hashchange', function () {
    var n = NB.nova; NB.nova = 0; nbGuarda();
    if (!n) return;
    var it = byId(S[n.ent], n.id); if (!it || location.hash.indexOf(nbMarca(n.ent, it)) >= 0) { NB.nova = n; return; }
    if (!String(it.titulo || '').trim() && !String(it.conteudo || it.por_que || '').trim() && !it.link && !it.criador && !it.ideia_adaptada && !arr(it.tags).length) (n.ent === 'modelos' ? mdApaga(it) : deleteItem(n.ent, n.id)).then(function () { if ($('.nb')) renderView(); }, function () {});
  });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') nbGuarda(); });
  window.addEventListener('pagehide', function () {
    var p = NB.pend; if (!p) return;
    if (p.ent === 'modelos') { nbGuarda(); return; }
    try { fetch(CFG.api + p.ent + '/' + p.id, { method: 'POST', keepalive: true, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce, 'X-HTTP-Method-Override': 'PUT', 'Content-Type': 'application/json' }, body: JSON.stringify(p.d) }); NB.pend = null; } catch (e) { /* fica para a próxima */ }
  });

  /* ---------- a tela ---------- */
  UI.nb = { busca: '' };
  function nbSemFmt(t) { for (var i = 0; i < 4; i++) t = t.replace(/(\*\*|\^\^|\+\+|~~|==)(\S|\S.*?\S)\1/g, '$2'); return t.replace(/\*\*|\^\^/g, ''); }
  function nbLimpo(t) { return nbSemFmt(String(t || '').replace(/^\s*(#{2,4}\s+|>\s?|- \[[ x]\]\s?|[-*]\s+|\d+\.\s+)/i, '').replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1')).replace(/^\||\|\s*$/g, '').replace(/\s*\|\s*/g, ' · ').trim(); }
  function nbLinhas(ent, it) { return String(it[nbCampo(ent)] || '').split('\n').map(nbLimpo).filter(function (l) { return l && !/^-{3,}$/.test(l); }); }
  function nbNome(ent, it) { return String(it.titulo || '').trim() || trunc(nbLinhas(ent, it)[0] || '', 60) || (it.link ? hostOf(it.link) : '') || 'Nova nota'; }
  function nbQtd(n, um, mais) { return n + ' ' + (n === 1 ? um : mais); }
  function nbBt(a, ic, t, cls) { return '<button type="button" class="' + (cls || '') + '" ' + a + ' aria-label="' + t + '" title="' + t + '">' + icon(ic) + '</button>'; }
  function edBotoes() { return ED_BARRA.map(function (b) { return b ? nbBt('data-act="ed-fmt" data-k="' + b[0] + '"', 'ed-' + b[0], b[1]) : '<i></i>'; }).join(''); }
  var NB_CORES = ['blue', 'pink', 'purple', 'green', 'orange', 'yellow', 'red', 'brown'];
  /** Cor da pasta: a que a pessoa escolheu ou, sem escolha, uma diferente para cada vizinha. */
  function nbCorDe(p, i) { return p.cor && corOk(p.cor) ? p.cor : NB_CORES[Math.max(0, i) % NB_CORES.length]; }
  function nbTinta(c) { return isHex(c) ? '--b:' + c + '22;--c:' + c : '--b:var(--c-' + c + '-bg);--c:var(--c-' + c + '-fg)'; }
  function nbTag(x) { return '<span class="nb-tag" style="' + nbTinta(x.cor) + '">' + esc(x.t) + '</span>'; }
  function nbCores(cor) {
    NB.cor = cor;
    return '<div class="field full"><span class="field-label">Cor</span><div class="nb-cores">' + CORES.map(function (c) { return '<button type="button" data-act="nb-cor" data-c="' + c + '" style="background:var(--c-' + c + '-fg)" aria-label="' + COR_NOME[c] + '" title="' + COR_NOME[c] + '" aria-pressed="' + (c === cor) + '"></button>'; }).join('') + '</div></div>';
  }
  ACT['nb-cor'] = function (el) { NB.cor = el.getAttribute('data-c'); $all('button', el.parentNode).forEach(function (b) { b.setAttribute('aria-pressed', b === el); }); };
  /** Em qual quadro uma nota aparece aberta: o que já estava na tela ou a pasta de cima. caminho: da pasta da nota até a aba. */
  function nbQuadro(caminho) { return caminho.indexOf(UI.nb.em) >= 0 ? UI.nb.em : caminho[1] == null ? caminho[0] : caminho[1]; }
  function nbDia(it) { return String(it.updated_at || it.created_at || '').slice(0, 10); }
  function nbResumo(ent, it) { var l = nbLinhas(ent, it); if (!String(it.titulo || '').trim()) l = l.slice(1); return trunc(l.slice(0, 6).join(' '), 150) || (it.link ? hostOf(it.link) : ''); }
  function nbFeitas(ent, it) { var l = String(it[nbCampo(ent)] || '').match(/^\s*- \[[ x]\]/gim); return l ? l.filter(function (x) { return /x\]/i.test(x); }).length + ' de ' + l.length : ''; }
  function nbCartao(n, o, tag) {
    var ab = o.aberta && o.aberta.it.id === n.it.id && o.aberta.ent === n.ent, d = nbDia(n.it);
    return '<a class="nb-it" draggable="false" href="' + esc(n.href) + '" data-ent="' + n.ent + '" data-nota="' + n.it.id + '"' + (ab ? ' aria-current="true"' : '') + '><span class="title">' + esc(nbNome(n.ent, n.nome ? Object.assign({}, n.it, { titulo: n.nome }) : n.it)) + '</span>' +
      '<span class="nb-tr">' + esc(nbResumo(n.ent, n.it)) + '</span><span class="nb-sub">' + (tag ? nbTag(tag) : '') + '<span class="nb-ck">' + nbFeitas(n.ent, n.it) + '</span><time>' + (d ? fmtDate(d) : '') + '</time></span></a>';
  }
  /**
   * Quadro de pastas e notas. Cada pasta é uma coluna; a nota aberta fica num painel por cima.
   * o: id (qual quadro), titulo e voltar {t, href, v} (dentro de uma pasta), menu (atributos do botão ...), fechar,
   * colunas [{t, n, href, v, cor, menu, notas, subs [{t, n, href, v}], extra, nova}], soltas {notas, v, extra, nova} (fora das pastas),
   * todas (para a busca) e tag(nota) → {t, cor}, aberta (nota), novaPasta (atributos do botão).
   */
  function nbTela(o) {
    var q = o.filtros ? '' : slugify(UI.nb.busca), cols = o.colunas || [], S0 = o.soltas;
    var ordem = function (l) { return l.slice().sort(function (a, b) { var x = nbDia(a.it), y = nbDia(b.it); return x < y ? 1 : x > y ? -1 : (a.it.ordem || 0) - (b.it.ordem || 0) || b.it.id - a.it.id; }); };
    var mais = function (at) { return '<button type="button" class="nb-mais" ' + at + ' aria-label="Nova nota" title="Nova nota">' + icon('plus') + '</button>'; };
    var cartoes = function (l, tag) { return ordem(l).map(function (n) { return nbCartao(n, o, tag && o.tag(n)); }).join(''); };
    var coluna = function (c) {
      return '<section class="nb-col" data-pasta="' + esc(c.v) + '" style="' + nbTinta(c.cor) + '"><header>' + (c.href ? '<a class="nb-pasta nb-tag" draggable="false" href="' + esc(c.href) + '">' + esc(c.t) + '</a>' : '<span class="nb-tag">' + esc(c.t) + '</span>') + '<small>' + (c.n || '') + '</small>' +
        (c.menu ? '<button type="button" class="nb-pts" ' + c.menu + ' aria-label="Opções de ' + esc(c.t) + '" title="Opções">' + icon('dots') + '</button>' : '') + '</header>' +
        (c.subs || []).map(function (s) { return '<a class="nb-subp" draggable="false" href="' + esc(s.href) + '" data-pasta="' + esc(s.v) + '">' + icon('folder') + '<span>' + esc(s.t) + '</span><small>' + (s.n || '') + '</small></a>'; }).join('') +
        cartoes(c.notas) + (c.extra || '') + mais(c.nova) + '</section>';
    };
    var corpo;
    if (q) {
      var acha = o.todas.filter(function (n) { return slugify(nbNome(n.ent, n.it) + ' ' + (n.nome || '') + ' ' + (n.it.conteudo || n.it.por_que || '') + ' ' + (n.it.link || '') + ' ' + (n.it.criador || '')).indexOf(q) >= 0; });
      corpo = acha.length ? '<div class="nb-mural">' + cartoes(acha, true) + '</div>' : '<p class="muted nb-vazio">Nada encontrado.</p>';
    } else if (cols.length) {
      // As notas fora das pastas vêm primeiro; sem nenhuma, a coluna fica no fim, para criar ou soltar ali.
      var solta = S0 ? Object.assign({ t: 'Sem pasta', cor: 'gray', n: S0.notas.length }, S0) : null, tem = solta && (S0.notas.length || S0.extra);
      corpo = '<div class="nb-quadro">' + (tem ? [solta].concat(cols) : cols.concat(solta || [])).map(coluna).join('') + '</div>';
    } else corpo = (o.filtrado && !S0.notas.length ? '<p class="muted nb-vazio">Nada encontrado.</p>' : '') + '<div class="nb-mural">' + cartoes(S0.notas) + mais(S0.nova) + '</div>' + (S0.extra || '');
    var lista = '<div class="nb-lista">' + (o.filtros ? '' : '<div class="nb-cab">' + (o.voltar ? '<div class="nb-tl"><a class="nb-volta" href="' + esc(o.voltar.href) + '" data-pasta="' + esc(o.voltar.v) + '">' + icon('back') + esc(o.voltar.t) + '</a><h2>' + esc(o.titulo) + '</h2></div>' : '') +
      '<label class="nb-busca">' + icon('busca') + '<input type="search" placeholder="Buscar" aria-label="Buscar nas notas" data-filter="nb.busca" value="' + esc(UI.nb.busca) + '"></label>' +
      (o.novaPasta ? '<button type="button" class="btn nb-np" ' + o.novaPasta + ' aria-label="Nova pasta" title="Nova pasta">' + icon('pastamais') + '<span>Pasta</span></button>' : '') +
      (o.menu ? '<button type="button" class="btn btn-icon" ' + o.menu + ' aria-label="Opções" title="Opções">' + icon('dots') + '</button>' : '') + '</div>') + corpo + '</div>';
    var n = o.aberta, nota = '';
    if (n) {
      var d = nbDia(n.it);
      nota = '<a class="nb-fundo" href="' + esc(o.fechar) + '" tabindex="-1" aria-hidden="true"></a>' +
        '<section class="nb-nota" role="dialog" aria-label="Nota" data-ent="' + n.ent + '" data-id="' + n.it.id + '"><div class="nb-topo"><a class="nb-red nb-fecha" href="' + esc(o.fechar) + '" aria-label="Fechar" title="Fechar">' + icon('x') + icon('back') + '</a>' + (n.dentro ? nbTag(n.dentro) : '') + '<span class="nb-meio"></span>' +
        '<span class="nb-quando"><time>' + (d ? fmtDate(d) : '') + '</time><span class="nb-status" role="status"></span></span>' +
        '<span class="nb-dv">' + nbBt('data-act="ed-desf"', 'desfaz', 'Desfazer e refazer', 'nb-red') + '</span>' + nbBt('data-act="nb-envia"', 'envia', 'Compartilhar', 'nb-red') + nbBt(n.menu, n.icone || 'dots', n.icone ? 'Excluir' : 'Opções da nota', 'nb-red') + nbBt('data-act="nb-ok-nota"', 'check', 'Concluir', 'nb-red nb-pronto') + '</div>' +
        '<div class="nb-barra" role="toolbar" aria-label="Formato"><div class="nb-bts">' + edBotoes() + '</div></div>' +
        '<div class="nb-rola">' + (n.nome ? '<div class="nb-tit">' + esc(n.nome) + '</div>' : '<input class="nb-tit" data-nb="titulo" placeholder="' + (n.rotulo || 'Título') + '" aria-label="' + (n.rotulo || 'Título') + '" value="' + esc(n.it.titulo || '') + '">') + (n.props || '') +
        '<div class="nb-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Texto da nota">' + edHTML(n.it[nbCampo(n.ent)]) + '</div></div></section>';
    }
    return '<div class="nb' + (n ? ' nb-aberta' : '') + '" data-tela="' + esc(o.id) + '">' + lista + nota + '</div>';
  }
  /** Redesenhar a tela (ou abrir e fechar uma nota) não pode tirar o quadro do lugar. */
  function nbOnde() {
    var n = $('.nb[data-tela]'), b = n && $('.nb-quadro', n), r = n && $('.nb-nota', n);
    return n && { id: n.getAttribute('data-tela'), x: b ? b.scrollLeft : 0, nota: r && r.getAttribute('data-ent') + r.getAttribute('data-id'), y: r ? $('.nb-rola', r).scrollTop : 0 };
  }
  function nbVolta(a) { // a: o que nbOnde() guardou; diz se continua no mesmo quadro
    var d = nbOnde(), b = $('.nb-quadro'), v = UI.nb.ver, c; UI.nb.ver = null;
    var mesmo = !!(a && d && a.id === d.id);
    if (mesmo && b) b.scrollLeft = a.x;
    if (mesmo && a.nota && a.nota === d.nota) $('.nb-rola').scrollTop = a.y;
    if (b && v != null && (c = $all('.nb-col', b).filter(function (x) { return x.getAttribute('data-pasta') === String(v); })[0])) b.scrollLeft += c.getBoundingClientRect().right - b.getBoundingClientRect().right + 20;
    return mesmo;
  }
  // Esc fecha a nota, menos quando há uma janela ou um menu aberto por cima.
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape') UI.nb.esc = !$('.overlay, .dd-pop, .cbx-pop, .nb-lk, .campo-abre, .nb-desf'); }, true);
  document.addEventListener('keydown', function (e) { var f = e.key === 'Escape' && UI.nb.esc && !e.defaultPrevented && $('.nb-aberta .nb-fecha'); if (f) go(f.getAttribute('href')); });
  function nbMount(root) {
    var ed = $('.nb-ed', root); if (!ed) return;
    edFoto(ed);
    ED_AT = ed; edHist(ed);
    nbFoco();
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch (e) { /* sem suporte */ }
    $all('.nb-nota textarea', root).forEach(autoGrow);
    if (NB.foco) { NB.foco = false; var t = $('input.nb-tit', root); if (t) t.focus(); }
  }

  /* ------------------------------------------------------------------ */
  /* Setores (e abas criadas na Biblioteca): páginas                      */
  /* ------------------------------------------------------------------ */
  function pgHref(k, eu) {
    var p = pgByChave(k), rz = p && pgRaiz(p);
    if (rz && rz.chave === 'script') return '#/script?s=ativa' + (k === 'script-ativa' ? '' : '&c=' + encodeURIComponent(k)) + (eu ? '&eu=1' : '');
    if (rz && rz.chave === 'biblioteca') return '#/biblioteca?f=' + encodeURIComponent(pgTopo(p).chave) + '&c=' + encodeURIComponent(k) + (eu ? '&eu=1' : '');
    return '#/processos/' + encodeURIComponent(k) + (eu ? '?eu=1' : '');
  }
  /** A aba onde a página está. */
  function pgTopo(p) { var x = p, n = 0; while (x.pai && n++ < 20) { var y = pgByChave(x.pai); if (!y || !y.pai) break; x = y; } return x; }
  function pgEhPasta(p) { return p.tipo === 'pasta' || !p.pai || !(pgByChave(p.pai) || {}).pai || (p.tipo !== 'nota' && (pgFilhas(p.chave).length > 0 || !p.conteudo)); }
  function pgNotas(k, fundo) {
    var p = pgByChave(k), out = [], eu = p && (p._de || p);
    if (eu && eu.id && String(eu.conteudo || '').trim()) out.push({ ent: 'paginas', it: eu, href: pgHref(k, true), nome: p._de ? p.titulo : '' });
    pgFilhas(k).forEach(function (f) { if (!pgEhPasta(f)) out.push({ ent: 'paginas', it: f, href: pgHref(f.chave) }); else if (fundo) out = out.concat(pgNotas(f.chave, true)); });
    return out;
  }
  function setorAbas(raiz) {
    var abas = [];
    if (raiz.chave === 'escritorio') abas.push({ k: 'tarefas', t: 'Tarefas', href: '#/processos/escritorio-tarefas' });
    if (CTL_COLS[raiz.chave]) abas.push({ k: 'ctl', t: 'Controle de atividades', href: '#/processos/ctl-' + raiz.chave });
    pgFilhas(raiz.chave).forEach(function (f) { abas.push({ k: f.chave, t: f.titulo, href: pgHref(f.chave) }); });
    if (PI_SETORES.indexOf(raiz.chave) >= 0 && raiz.chave !== 'escritorio') abas.push({ k: 'sobre-' + raiz.chave, t: 'Sobre o setor', href: '#/processos/sobre-' + raiz.chave });
    return abas;
  }
  function setorBarra(raiz, ativa) {
    return '<div class="chips setor-abas">' + setorAbas(raiz).map(function (a) {
      return '<a class="toggle" href="' + a.href + '" aria-pressed="' + (a.k === ativa) + '">' + esc(a.t) + '</a>';
    }).join('') + '<button class="toggle" data-act="pg-pasta" data-pai="' + esc(raiz.chave) + '" aria-label="Nova aba" title="Nova aba">' + icon('plus') + '</button></div>';
  }
  function pgCaminho(k) { var out = [], p = pgByChave(k); while (p && p.pai && out.length < 20) { out.push(p.chave); p = pgByChave(p.pai); } return out; }
  function pgCor(p) { return nbCorDe(p, pgFilhas(p.pai).filter(pgEhPasta).indexOf(p)); }
  /** Quadro de uma página: p é a pasta (as de dentro viram colunas) ou a nota aberta. */
  function pgCaderno(p, eu) {
    var past = pgEhPasta(p), dono = past ? p : pgByChave(p.pai), ab = null, F = p;
    if (!past) ab = { ent: 'paginas', it: p };
    else if (eu && (p._de || p).id) ab = { ent: 'paginas', it: p._de || p, nome: p._de ? p.titulo : '' };
    if (ab) {
      F = pgByChave(nbQuadro(pgCaminho(dono.chave))) || dono;
      ab.menu = 'data-act="pg-menu" data-k="' + esc(ab.nome ? p.chave : ab.it.chave) + '" data-nota="1"';
      if (dono !== F && dono.chave !== F.chave) ab.dentro = { t: dono.titulo, cor: pgCor(dono) };
    }
    UI.nb.em = F.chave;
    var aba = !F.pai || F.pai === pgRaiz(F).chave, pai = pgByChave(F.pai), menu = function (x) { return x._de || !x.id ? '' : 'data-act="pg-menu" data-k="' + esc(x.chave) + '"'; }, nova = function (k) { return 'data-act="pg-nota" data-pai="' + esc(k) + '"'; };
    var subs = function (k) { return pgFilhas(k).filter(pgEhPasta).map(function (f) { return { t: f.titulo, n: pgNotas(f.chave, true).length, href: pgHref(f.chave), v: f.chave, f: f }; }); };
    return {
      back: ab ? pgHref(F.chave) : aba ? null : pgHref(F.pai), mount: nbMount,
      body: nbTela({
        id: F.chave, titulo: F.titulo, voltar: aba ? null : { t: pai.titulo, href: pgHref(F.pai), v: F.pai }, fechar: pgHref(F.chave), aberta: ab, menu: menu(F),
        colunas: subs(F.chave).map(function (c) { return Object.assign(c, { cor: pgCor(c.f), menu: menu(c.f), notas: pgNotas(c.v), subs: subs(c.v), nova: nova(c.v) }); }),
        soltas: { notas: pgNotas(F.chave), v: F.chave, nova: nova(F.chave) }, todas: pgNotas(F.chave, true),
        tag: function (n) { var k = pgEhPasta(n.it) ? n.it : pgByChave(n.it.pai); return k && k.pai && k.chave !== F.chave ? { t: k.titulo, cor: pgCor(k) } : null; },
        novaPasta: 'data-act="pg-pasta" data-pai="' + esc(F.chave) + '"'
      })
    };
  }
  /** Volta para o quadro que estava na tela (ou para a pasta dada, se ele não existir mais). */
  function nbSai(h) { if (location.hash === h) renderView(); else go(h); }
  VIEWS.processos = function (r) {
    if (!r.id) {
      return { title: 'Setores', body: '<div class="pastas">' + PI_SETORES.filter(function (k) { return podeVer('processos/' + k); }).map(pgByChave).filter(Boolean).map(function (p) {
        return '<a class="pasta" href="#/processos/' + p.chave + '"><span class="pasta-ico">' + icon('folder') + '</span><span class="pasta-t">' + esc(p.titulo) + '</span><span class="pasta-s">' + nbQtd(setorAbas(p).length, 'aba', 'abas') + '</span></a>';
      }).join('') + '</div>' };
    }
    if (r.id === 'escritorio-tarefas') { var te = cpView(r); return { title: 'Escritório', wide: true, actions: te.actions, mount: te.mount, body: setorBarra(pgByChave('escritorio'), 'tarefas') + te.body }; }
    if (r.id.indexOf('ctl-') === 0) {
      var setor = r.id.slice(4), rz = pgByChave(setor), cv = ctlView(r, setor);
      return rz ? { title: rz.titulo, wide: true, mount: cv.mount, actions: cv.actions, body: setorBarra(rz, 'ctl') + cv.body } : cv;
    }
    var p = pgByChave(decodeURIComponent(r.id));
    if (!p) return { title: 'Página não encontrada', back: '#/processos', body: '<div class="empty card">Essa página não existe mais.</div>' };
    var raiz = pgRaiz(p);
    // Abrir o setor já mostra a primeira aba (o Controle de atividades ou, no Escritório, as Tarefas).
    if (!p.pai) return VIEWS.processos({ name: r.name, id: r.q.sobre ? 'sobre-' + raiz.chave : setorAbas(raiz)[0].href.replace(/^#\/processos\//, ''), q: r.q, raw: r.raw });
    var c = pgCaderno(p, r.q.eu);
    return { title: raiz.titulo, wide: true, back: c.back, mount: c.mount, body: setorBarra(raiz, pgTopo(p).chave) + c.body };
  };
  function pgCriar(d) { return saveItem('paginas', Object.assign({ setor: pgRaiz(pgByChave(d.pai)).setor, chave: 'p' + Date.now().toString(36), titulo: '', conteudo: '', ordem: 1000 + pgFilhas(d.pai).length }, d)); }
  ACT['pg-nota'] = function (el) {
    el.disabled = true; nbGuarda();
    pgCriar({ pai: el.getAttribute('data-pai'), tipo: 'nota' }).then(function (s) { UI.nb.busca = ''; go(pgHref(s.chave)); NB.foco = true; setTimeout(function () { NB.nova = { ent: 'paginas', id: s.id }; }, 0); }, function (e) { el.disabled = false; fail(e); });
  };
  /** Janela com um nome só: nova pasta, nova aba. */
  function nbPedeNome(tit, valor, ok, extra, foot) {
    openSheet(tit, '<div class="form-grid"><label class="field full"><span class="field-label">Nome</span><input id="nb-nome" type="text" maxlength="120" value="' + esc(valor || '') + '"></label>' + (extra || '') + '</div>', (foot || '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="nb-ok">Salvar</button>');
    NB.ok = ok; $('#nb-nome').focus();
  }
  ACT['nb-ok'] = function (el) {
    var n = $('#nb-nome').value.trim(); if (!n) { toast('Escreva o nome.', true); return; }
    el.disabled = true; NB.ok(n).then(function () { closeSheet(); }, function (e) { el.disabled = false; fail(e); });
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'nb-nome') { e.preventDefault(); ACT['nb-ok']($('[data-act="nb-ok"]')); } });
  ACT['pg-pasta'] = function (el) {
    var pai = el.getAttribute('data-pai'), aba = !pgByChave(pai).pai; nbGuarda();
    nbPedeNome(aba ? 'Nova aba' : 'Nova pasta', '', function (n) { return pgCriar({ pai: pai, tipo: 'pasta', titulo: n, cor: aba ? '' : NB_CORES[pgFilhas(pai).filter(pgEhPasta).length % NB_CORES.length] }).then(function (s) { if (aba) go(pgHref(s.chave)); else { UI.nb.ver = s.chave; UI.nb.busca = ''; renderView(); } }); });
  };
  function pgDentro(k) { return pgFilhas(k).reduce(function (a, f) { return a.concat(pgDentro(f.chave), [f]); }, []); }
  function pgPastas(raiz, fora) { // pastas para onde dá para mover
    var out = [];
    (function anda(k, cam) {
      if (k === fora) return;
      var p = pgByChave(k); if (p.pai) { cam = cam.concat([p.titulo]); out.push([k, cam.join(' / ')]); }
      pgFilhas(k).filter(pgEhPasta).forEach(function (f) { anda(f.chave, cam); });
      if (!p.pai && PI_SETORES.indexOf(k) >= 0 && k !== 'escritorio') anda('sobre-' + k, cam);
      if (k === 'script') anda('script-ativa', cam);
    })(raiz, []);
    return out;
  }
  ACT['pg-menu'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')), nota = el.hasAttribute('data-nota'); if (!p) return; nbGuarda();
    if (p._de) { // o texto da aba "Sobre o setor"
      openSheet('Sobre o setor', '<p class="small">Esta nota é o texto principal da aba.</p>', '<button class="btn btn-danger" data-act="pg-limpa" data-k="' + esc(p._de.chave) + '" style="margin-right:auto">Apagar o texto</button><button class="btn" data-act="close-sheet">Fechar</button>'); return;
    }
    var raiz = pgRaiz(p), aba = p.pai === raiz.chave, ehNota = !pgEhPasta(p), eu = nota && !ehNota;
    var mover = aba || eu ? '' : '<label class="field full"><span class="field-label">Pasta</span><select id="nb-dest">' + pgPastas(raiz.chave, p.chave).map(function (x) { return '<option value="' + esc(x[0]) + '"' + (x[0] === p.pai ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>';
    if (!aba && !ehNota && !eu) mover += nbCores(pgCor(p)); else NB.cor = '';
    nbPedeNome(eu || ehNota ? 'Nota' : aba ? 'Aba' : 'Pasta', ehNota ? nbNome('paginas', p) : p.titulo, function (n) {
      var d = { titulo: n }, s = $('#nb-dest'); if (s && s.value) d.pai = s.value; if (NB.cor) d.cor = NB.cor; if (ehNota && n === nbNome('paginas', p)) delete d.titulo;
      return api('PUT', 'paginas/' + p.id, d).then(function (sv) { Object.assign(p, sv); renderView(); });
    }, mover, '<button class="btn btn-danger" data-act="' + (eu ? 'pg-limpa' : 'pg-del') + '" data-k="' + esc(p.chave) + '" style="margin-right:auto">Excluir</button>');
  };
  ACT['pg-limpa'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p || !confirm('Apagar esta nota? A aba continua.')) return;
    api('PUT', 'paginas/' + p.id, { conteudo: '' }).then(function (sv) { Object.assign(p, sv); closeSheet(); nbSai(pgHref(UI.nb.em)); }, fail);
  };
  ACT['pg-del'] = function (el) {
    var p = pgByChave(el.getAttribute('data-k')); if (!p) return;
    var dentro = pgDentro(p.chave), raiz = pgRaiz(p).chave, pai = p.pai;
    if (!confirm('Excluir "' + nbNome('paginas', p) + '"' + (dentro.length ? ' e tudo o que tem dentro (' + nbQtd(dentro.length, 'item', 'itens') + ')' : '') + '?')) return;
    dentro.concat([p]).reduce(function (a, x) { return a.then(function () { return deleteItem('paginas', x.id); }); }, Promise.resolve()).then(function () {
      closeSheet(); toast('Excluído.'); nbSai(pgByChave(UI.nb.em) ? pgHref(UI.nb.em) : pai === raiz ? (raiz === 'biblioteca' ? '#/biblioteca?f=referencias' : '#/processos/' + raiz) : pgHref(pai));
    }, fail);
  };
  /* ================================================================== */
  /* Central de tarefas: visão geral do Controle de atividades de cada    */
  /* setor e das tarefas do Escritório, só do mês e ano escolhidos.       */
  /* ================================================================== */
  var TF_HOJE = new Date();
  UI.tar = { ano: String(TF_HOJE.getFullYear()), mes: pad(TF_HOJE.getMonth() + 1), setor: '', busca: '', ver: 'falta', max: 30, por: porLer('tar', 'empresa') };
  function porLer(k, p) { try { return localStorage.getItem('rcg-por-' + k) || p; } catch (e) { return p; } }
  function porGrava(k, v) { try { localStorage.setItem('rcg-por-' + k, v); } catch (e) { /* ok */ } }

  /**
   * Em que pé está uma atividade do controle:
   * 'na' não se aplica, 'fazer' falta fazer, 'pronto' feito mas falta enviar, 'feito' enviado ou concluído.
   */
  function ctlEstado(col, v) {
    v = String(v || '').trim().toUpperCase();
    if (!col.o || col.fixo || /^_+$|^SUSPENS|^SÓ |^NÃO ENVIO$|^NÃO SE APLICA|^N\/A$/.test(v)) return 'na';
    if (!v || /^(NÃO|NAO|AINDA|FALTA|PENDENTE|A FAZER|AGUARD|EM ANDAMENTO)/.test(v)) return 'fazer';
    if (/^FALTA ENVIAR/.test(v)) return 'pronto';
    if (/^(EMITID|FEIT)/.test(v) && col.o.some(function (o) { return /^ENVIAD/i.test(o); })) return 'pronto';
    return 'feito';
  }
  function tfSetores() { return PI_SETORES.filter(function (s) { return podeVer('processos/' + s); }).map(function (k) { return { k: k, t: pgByChave(k).titulo }; }); }
  /** Dia em que a atividade vence: o dia definido nela, no próprio mês ou no seguinte. */
  function ctlPrazo(c, ano, mes) {
    if (!+c.dia) return '';
    var a = +ano, m = +mes + (c.prox ? 1 : 0); if (m > 12) { m = 1; a++; }
    return a + '-' + pad(m) + '-' + pad(Math.min(+c.dia, new Date(a, m, 0).getDate()));
  }
  function ctlItem(l, c) {
    var v = (l.valores || {})[c.k] || '', e = ctlEstado(c, v), pz = ctlPrazo(c, l.ano, l.mes);
    return { tipo: 'ctl', id: l.id, col: c, setores: [l.setor], emp: l.empresa, t: c.t, v: v, e: e, prazo: pz, atraso: e === 'fazer' && (pz ? pz < todayISO() : l.ano + '-' + pad(l.mes) < ym(new Date())), mes: l.ano + '-' + pad(l.mes) };
  }
  /** Só o que é do mês e ano escolhidos. item: {tipo, setores, emp, t, e (estado), atraso, mes, ...} */
  function tfItens(ano, mes) {
    var chave = ano + '-' + mes, agora = ym(new Date()), hoje = todayISO(), out = [];
    S.controles.forEach(function (l) {
      var cols = CTL_COLS[l.setor] && ctlCols(l.setor);
      if (!cols || l.ano + '-' + pad(l.mes) !== chave || !podeVer('processos/' + l.setor)) return;
      cols.forEach(function (c) {
        var i = ctlItem(l, c); if (i.e !== 'na') out.push(i);
      });
    });
    if (podeVer('compromissos')) S.compromissos.forEach(function (c) {
      if (cpQuando(c) !== chave) return;
      var e = cpStatus(c) === 'Concluído' ? 'feito' : 'fazer';
      out.push({ tipo: 'cp', id: c.id, c: c, setores: ['escritorio'], emp: '', t: c.servico || 'Sem título', e: e, prazo: c.prazo || '', atraso: e === 'fazer' && (c.prazo ? c.prazo < hoje : chave < agora), mes: chave });
    });
    return out;
  }
  /** Cada tarefa conta uma vez: a fazer, atrasada, pronta ou feita. */
  function tfConta(l) {
    var n = { total: l.length, fazer: 0, pronto: 0, feito: 0, atraso: 0 };
    l.forEach(function (i) { n[i.atraso ? 'atraso' : i.e]++; });
    n.pct = n.total ? Math.round(100 * n.feito / n.total) : 0;
    return n;
  }
  function tfBarra(n) {
    var p = function (c, v) { return v ? '<span class="' + c + '" style="flex:' + v + '"></span>' : ''; };
    return '<div class="tf-barra" role="img" aria-label="' + n.feito + ' concluídas, ' + n.pronto + ' prontas para enviar, ' + n.fazer + ' a fazer, ' + n.atraso + ' atrasadas">' + p('ok', n.feito) + p('pr', n.pronto) + p('at', n.atraso) + p('fz', n.fazer) + '</div>';
  }
  /** Resumo do Início, no mesmo jeito do financeiro. */
  function tarefasResumo() {
    var h = new Date(), n = tfConta(tfItens(String(h.getFullYear()), pad(h.getMonth() + 1)));
    var ir = function (v, r, x, sub, cls) { return '<a class="ind' + (cls ? ' ' + cls : '') + '" href="#/tarefas?ver=' + v + '"><span>' + r + '</span><b>' + x + '</b><small>' + sub + '</small></a>'; };
    return blk('Tarefas de ' + MESES[h.getMonth()], '<a class="btn btn-sm btn-ghost" href="#/tarefas">Abrir</a>', n.total ? '<div class="ind-grid">' +
      ir('falta', 'A fazer', n.fazer, 'em todos os setores') + ir('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', n.atraso ? 'ruim' : '') + ir('pronto', 'Prontas', n.pronto, 'falta enviar') + ir('feito', 'Enviadas ou concluídas', n.feito, n.pct + '% do mês') + '</div>' +
      '<div class="progress"><span style="width:' + n.pct + '%"></span></div>' : '<p class="muted small" style="margin:0">Nenhuma tarefa neste mês ainda. <a href="#/tarefas">Abrir a central</a></p>');
  }

  var SETOR_COR = { fiscal: 'blue', dp: 'purple', contabil: 'green', societario: 'orange', escritorio: 'yellow' };
  function setorChip(k) { return chip(pgByChave(k).titulo, SETOR_COR[k] || 'gray'); }
  /* As opções de cada atividade são um menu suspenso como os outros: criar, cor, tirar e ordem no próprio menu. */
  function ctlNome(t) { t = String(t || ''); return /^_+$/.test(t) ? 'Não se aplica' : (t.length > 3 || t === 'SIM') && t === t.toUpperCase() ? t.charAt(0) + t.slice(1).toLowerCase() : t; }
  function ctlOpc(setor, k) {
    var id = 'ctl.' + setor + '.' + k; if (OPC_ADAPT[id]) return id;
    var col = function (l) { return l.filter(function (c) { return c.k === k; })[0] || { o: [] }; };
    OPC_NOME[id] = ctlNome;
    OPC_ADAPT[id] = {
      get: function () { var c = col(ctlCols(setor)); return arr(c.o).map(function (t) { return { t: t, c: (c.cor && c.cor[t]) || CTL_COR[t] || 'gray' }; }); },
      set: function (list) {
        var cols = clone(ctlCols(setor)), c = col(cols); c.o = list.map(function (x) { return x.t; }); c.cor = {}; list.forEach(function (x) { c.cor[x.t] = x.c; });
        return salvarCustom('ctl_cols', setor, cols, ctlCols(setor)).catch(fail);
      }
    };
    return id;
  }
  DD_ALVO.ctl = { item: function (id) { return Object.assign({}, (byId(S.controles, id) || {}).valores, { _id: id }); }, mudou: function (it, k, v) { ctlPoe(it._id, k, v); } };
  function ctlDd(l, c, some) { // some: sem aparecer (o cartão do quadro abre o menu)
    return ddBtn(ctlOpc(l.setor, c.k), (l.valores || {})[c.k] || '', false, 'data-alvo="ctl" data-id="' + l.id + '" data-k="' + esc(c.k) + '" data-vazio="' + (c.fixo ? 'Deixar em branco' : 'A fazer') + '"" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"' + (some ? ' hidden' : ''))
      .replace('<span class="dd-vazio">—</span>', '<span class="dd-vazio">' + (c.fixo ? '—' : 'A fazer') + '</span>');
  }
  function ctlPoe(id, k, v) { var l = byId(S.controles, id); if (!l) return; var p = ctlSalvar(l, k, v); renderView(); gdAtualiza(); return p; }
  /** O que gravar para a atividade ficar "a fazer", "falta enviar" ou "feita", usando as opções dela. */
  function ctlValor(c, e) {
    if (e === 'fazer') return '';
    var l = arr(c.o).filter(function (o) { return ctlEstado(c, o) === e; });
    return l.filter(function (o) { return /^(ENVIAD|RECEBID|FEIT|EMITID|SIM|CONCLU)/i.test(o); })[0] || l.filter(function (o) { return !/^SEM MOV/i.test(o); })[0] || l[0] || (e === 'feito' ? 'FEITO' : null);
  }
  var CK_ANTES = {}, CK_FEZ = {}; // desmarcar devolve o que estava antes, marcar de novo também
  ACT['ctl-ok'] = function (el) {
    var id = el.getAttribute('data-id'), k = el.getAttribute('data-k'), l = byId(S.controles, id), c = l && ctlCols(l.setor).filter(function (x) { return x.k === k; })[0]; if (!c) return;
    var v = (l.valores || {})[k] || '', ch = id + k;
    if (ctlEstado(c, v) === 'feito') { CK_FEZ[ch] = v; ctlPoe(id, k, CK_ANTES[ch] || ''); return; }
    CK_ANTES[ch] = v; ctlPoe(id, k, CK_FEZ[ch] || ctlValor(c, 'feito'));
  };
  /** "Vence 20/01", "Venceu 20/01" ou "Atrasada". */
  function tfPrazo(i) {
    if (i.e === 'feito' || i.e === 'na') return '';
    if (i.atraso) return '<em>' + (i.prazo ? 'Venceu ' + fmtDateShort(i.prazo) : 'Atrasada') + '</em>';
    return i.prazo ? (i.prazo === todayISO() ? '<strong>Vence hoje</strong>' : 'Vence ' + fmtDateShort(i.prazo)) : '';
  }
  /** Uma linha: nome inteiro à esquerda (tocar marca ou desmarca) e a situação em cor cheia à direita (tocar escolhe). */
  function tfLinha(i, nome, sub, semPrazo) {
    var pe = [sub, semPrazo ? '' : tfPrazo(i)].filter(Boolean).join(' · '), n = esc(nome) + (pe ? '<small>' + pe + '</small>' : '');
    if (i.tipo === 'cp') return '<div class="ln e-' + i.e + '"><button type="button" class="ln-t" data-act="cp-edit" data-id="' + i.id + '">' + n + '</button>' + ddBtn('cp.status', cpStatus(i.c), false, 'data-ent="compromissos" data-id="' + i.id + '" data-k="status" data-cheio="1"') + '</div>';
    var l = byId(S.controles, i.id), c = i.col;
    if (!c.o) return '<div class="ln txt"><button type="button" class="ln-t" data-act="ctl-col" data-setor="' + l.setor + '" data-i="' + ctlCols(l.setor).map(function (x) { return x.k; }).indexOf(c.k) + '">' + n + '</button><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(i.v) + '" placeholder="Escrever" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"></div>';
    return '<div class="ln e-' + i.e + '">' + (c.fixo ? '<span class="ln-t">' + n + '</span>' : '<button type="button" class="ln-t" data-act="ctl-ok" data-id="' + i.id + '" data-k="' + esc(c.k) + '" aria-pressed="' + (i.e === 'feito') + '">' + n + '</button>') + ctlDd(l, c) + '</div>';
  }
  /* Grupos que abrem e fecham: por atividade (as empresas dentro) ou por empresa (as atividades dentro). */
  UI.grAb = {};
  function tfGrupos(ctx, gr, todos) {
    if (!UI.grAb[ctx]) { // na primeira vez já abre o primeiro que tem o que fazer
      var p = gr.filter(function (g) { return g.itens.some(function (i) { return i.e === 'fazer' || i.e === 'pronto'; }); })[0] || gr[0]; UI.grAb[ctx] = {}; if (p) UI.grAb[ctx][p.k] = 1;
    }
    return gr.map(function (g) {
      var n = tfConta(g.itens.filter(function (i) { return i.e !== 'na'; })), ab = todos || UI.grAb[ctx][g.k];
      var ct = [[n.atraso, 'at', nbQtd(n.atraso, 'atrasada', 'atrasadas')], [n.fazer, 'fz', n.fazer + ' a fazer'], [n.pronto, 'pr', n.pronto + ' falta enviar'], [n.feito, 'ok', nbQtd(n.feito, 'feita', 'feitas')]].filter(function (x) { return x[0]; })
        .map(function (x) { return '<span class="' + x[1] + '">' + x[2] + '</span>'; }).join('');
      return '<section class="card gr' + (ab ? ' aberto' : '') + '"><div class="gr-h"><button type="button" class="gr-b" data-act="gr-abre" data-ctx="' + esc(ctx) + '" data-k="' + esc(g.k) + '" aria-expanded="' + !!ab + '"><b>' + esc(g.t) + '</b>' + (g.sub ? '<small>' + g.sub + '</small>' : '') + '<span class="gr-n">' + ct + '</span></button>' +
        '<span class="gr-c">' + icon('down') + '</span></div>' + (n.total ? tfBarra(n) : '') +
        (ab ? '<div class="gr-l">' + g.linhas() + '</div>' : '') + '</section>';
    }).join('');
  }
  ACT['gr-abre'] = function (el) { var c = UI.grAb[el.getAttribute('data-ctx')], k = el.getAttribute('data-k'); if (!c) return; c[k] = c[k] ? 0 : 1; renderView(); };

  /* Quadro: cartão com a atividade e, embaixo, a empresa e o setor. Arrastar muda a etapa; tocar abre as opções. */
  var TF_COL = [['fazer', 'A fazer', 'gray'], ['pronto', 'Falta enviar', 'orange'], ['feito', 'Feito', 'green']];
  UI.tfMais = {};
  function tfTemEnvio(i) { return i.tipo === 'ctl' && ctlValor(i.col, 'pronto'); }
  function tfQuadro(itens) {
    var cols = TF_COL.filter(function (c) { return c[0] !== 'pronto' || itens.some(tfTemEnvio); });
    return '<div class="board tf-board">' + cols.map(function (c) {
      var l = itens.filter(function (i) { return i.e === c[0]; }).sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0) || (a.prazo || '9').localeCompare(b.prazo || '9'); }), max = UI.tfMais[c[0]] ? l.length : 60;
      return '<section class="col" data-etapa="' + c[0] + '" aria-label="' + c[1] + '"><div class="col-head">' + chip(c[1], c[2], true) + '<span class="count" style="margin-right:auto">' + l.length + '</span></div><div class="col-body">' + l.slice(0, max).map(function (i) {
        var at = tfPrazo(i);
        return '<article class="kcard" tabindex="0" data-id="' + i.tipo + ':' + i.id + (i.col ? ':' + esc(i.col.k) : '') + '"><div class="t">' + esc(i.t) + '</div><div class="m">' + (i.emp ? chip(i.emp, 'pink', true) : '') + setorChip(i.setores[0]) + '</div>' +
          (at ? '<div class="foot"><span class="d tf-pz">' + at + '</span></div>' : '') + (i.tipo === 'ctl' ? ctlDd(byId(S.controles, i.id), i.col, true) : '') + '</article>';
      }).join('') + (l.length > max ? '<button class="btn btn-sm btn-ghost board-more" data-act="tf-todos" data-k="' + c[0] + '">Ver todos (' + l.length + ')</button>' : '') + (l.length ? '' : '<p class="tiny muted" style="text-align:center;padding:10px 0">Vazio</p>') + '</div></section>';
    }).join('') + '</div>';
  }
  ACT['tf-todos'] = function (el) { UI.tfMais[el.getAttribute('data-k')] = 1; renderView(); };
  function tfQuadroMount(root) {
    quadroMount(root, function (ref, e) {
      var p = ref.split(':'), l, c;
      if (p[0] === 'cp') { if (e === 'pronto') return; c = byId(S.compromissos, p[1]); if (c && (cpStatus(c) === 'Concluído') !== (e === 'feito')) cpMover(p[1], e === 'feito' ? 'Concluído' : CK_ANTES['cp' + p[1]] || cpStatusList().filter(function (s) { return s !== 'Concluído'; })[0]); return; }
      l = byId(S.controles, p[1]); c = l && ctlCols(l.setor).filter(function (x) { return x.k === p[2]; })[0];
      if (!c || ctlEstado(c, (l.valores || {})[c.k]) === e) return;
      var v = ctlValor(c, e); if (v === null) { toast('Esta atividade não tem envio.', true); return; }
      ctlPoe(l.id, c.k, v);
    }, function (card) { var p = card.getAttribute('data-id').split(':'), b = $('.dd', card); if (b) ACT.dd(b); else if (p[0] === 'cp') cpAbrir(clone(byId(S.compromissos, p[1]))); });
  }
  var TF_VER = [['falta', 'A fazer'], ['atraso', 'Atrasadas'], ['pronto', 'Prontas para enviar'], ['feito', 'Enviadas e concluídas']];
  function tfPega(l, v) { return l.filter(function (i) { return v === 'atraso' ? i.atraso : v === 'falta' ? i.e === 'fazer' && !i.atraso : i.e === v; }); }
  function tfGeral(itens) {
    var F = UI.tar, sel = F.setor ? itens.filter(function (i) { return i.setores.indexOf(F.setor) >= 0; }) : itens, n = tfConta(sel);
    var num = function (v, rot, x, sub, cls) { return '<button type="button" class="card tf-num ' + cls + '" data-act="tf-ver" data-v="' + v + '" aria-pressed="' + (F.ver === v) + '"><span>' + rot + '</span><b>' + x + '</b><small>' + sub + '</small></button>'; };
    var topo = '<div class="tf-topo">' + num('falta', 'A fazer', n.fazer, 'falta começar ou terminar', 'fz') + num('atraso', 'Atrasadas', n.atraso, n.atraso ? 'passaram do prazo' : 'nenhuma fora do prazo', 'at') + num('pronto', 'Prontas', n.pronto, 'falta enviar', 'pr') + num('feito', 'Enviadas', n.feito, 'enviadas ou concluídas', 'ok') + '</div>';
    // por setor: tocar abre o controle dele
    var setores = tfSetores().map(function (s) { return { s: s, n: tfConta(itens.filter(function (i) { return i.setores.indexOf(s.k) >= 0; })) }; });
    var h = '<section class="card tf-setores"><div class="card-head"><h2>Por setor</h2></div><div class="tf-leg"><span><i class="ok"></i>Feito</span><span><i class="pr"></i>Falta enviar</span><span><i class="fz"></i>A fazer</span><span><i class="at"></i>Atrasado</span></div>' + setores.map(function (x) {
      var semMes = CTL_COLS[x.s.k] && !ctlLinhas(x.s.k, +F.ano, +F.mes).length, ant = semMes && +F.mes > 1 ? ctlLinhas(x.s.k, +F.ano, +F.mes - 1).length : semMes ? ctlLinhas(x.s.k, +F.ano - 1, 12).length : 0;
      var href = '#/processos/' + (x.s.k === 'escritorio' ? 'escritorio-tarefas' : 'ctl-' + x.s.k) + '?a=' + F.ano + '&m=' + (+F.mes);
      return '<div class="tf-setor"><a class="tf-s" href="' + href + '"><span class="tf-st"><b>' + esc(x.s.t) + '</b><small>' + (x.n.total ? x.n.feito + ' de ' + x.n.total + (x.n.atraso ? ' · <em>' + nbQtd(x.n.atraso, 'atrasada', 'atrasadas') + '</em>' : '') : 'Sem tarefas no mês') + '</small></span>' + tfBarra(x.n) + '</a>' +
        (ant ? '<button class="btn btn-sm" data-act="ctl-copiar" data-setor="' + x.s.k + '" data-a="' + F.ano + '" data-m="' + (+F.mes) + '">Começar o mês</button>' : '') + '</div>';
    }).join('') + '</section>';
    // a lista: por empresa, juntando todos os setores
    if (getVista('tar') === 'quadro') {
      var qb = slugify(F.busca);
      return topo + '<div class="tf-corpo tf-cq">' + h + '<div class="tf-qd">' + tfQuadro(sel.filter(function (i) { return !qb || slugify(i.emp + ' ' + i.t).indexOf(qb) >= 0; })) + '</div></div>';
    }
    var q = slugify(F.busca), l = tfPega(sel, F.ver).filter(function (i) { return !q || slugify(i.emp + ' ' + i.t).indexOf(q) >= 0; }), gr = {}, ordem = [];
    var porAtv = F.por === 'atividade';
    l.forEach(function (i) { var k = !i.emp ? '' : porAtv ? i.setores[0] + '|' + i.t : i.emp; if (!gr[k]) { gr[k] = []; ordem.push(k); } gr[k].push(i); });
    ordem.sort(function (a, b) {
      if (!a || !b) return a ? 1 : -1; // tarefas do escritório primeiro
      var x = tfConta(gr[a]).atraso, y = tfConta(gr[b]).atraso; return y - x || (porAtv ? 0 : a.localeCompare(b, 'pt-BR'));
    });
    var corpo = tfGrupos(['tar', F.por, F.ver, F.ano, F.mes, F.setor].join('|'), ordem.slice(0, F.max).map(function (k) {
      var g = gr[k].sort(function (a, b) { return (b.atraso ? 1 : 0) - (a.atraso ? 1 : 0) || (a.prazo || '9').localeCompare(b.prazo || '9'); }), at = porAtv && k;
      return { k: k, t: !k ? 'Escritório' : at ? g[0].t : k, sub: at ? esc(pgByChave(g[0].setores[0]).titulo) : '', itens: g, linhas: function () {
        return g.map(function (i) { return at ? tfLinha(i, i.emp) : tfLinha(i, i.t, i.emp ? esc(pgByChave(i.setores[0]).titulo) : ''); }).join('');
      } };
    }), !!q);
    var lista = '<div class="tf-lista"><h2 class="tf-tit">' + TF_VER.filter(function (v) { return v[0] === F.ver; })[0][1] + ' <span class="count">' + l.length + '</span></h2>' +
      (corpo || '<div class="card"><p class="muted" style="margin:0">' + (q ? 'Nada encontrado.' : { falta: 'Nada para fazer aqui.', atraso: 'Nenhuma tarefa atrasada.', pronto: 'Nada esperando envio.', feito: 'Nada enviado ainda neste mês.' }[F.ver]) + '</p></div>') +
      (ordem.length > F.max ? '<div class="btn-row" style="justify-content:center"><button class="btn" data-act="tf-mais">Mostrar mais (' + (ordem.length - F.max) + ')</button></div>' : '') + '</div>';
    return topo + '<div class="tf-corpo tf-cl">' + h + lista + '</div>';
  }
  VIEWS.tarefas = function (r) {
    var F = UI.tar;
    if (r.q.ver && F._q !== r.raw) { var h = new Date(); F.ver = r.q.ver; F._q = r.raw; F.setor = ''; F.ano = String(h.getFullYear()); F.mes = pad(h.getMonth() + 1); }
    return { title: 'Central de tarefas', wide: true, mount: getVista('tar') === 'quadro' ? tfQuadroMount : null, body: '<div class="vista-bar">' + vistaSeg('tar') + '<div class="vista-f">' + ddFiltro('tf.ano', 'Ano', 'tar', 'ano') + ddFiltro('tf.mes', 'Período', 'tar', 'mes') + ddFiltro('tf.setor', 'Setor', 'tar', 'setor', 'Todos') + (getVista('tar') === 'lista' ? ddFiltro('tf.por', 'Juntar por', 'tar', 'por') : '') + '</div>' +
      '<input class="search" type="search" placeholder="Buscar empresa ou tarefa…" data-filter="tar.busca" value="' + esc(F.busca) + '"></div>' + tfGeral(tfItens(F.ano, F.mes)) };
  };
  // Trocou o mês: se a lista aberta ficou vazia, mostra a primeira que tem alguma coisa.
  FILTRO_MUDOU.tar = function (k) {
    if (k === 'por') { porGrava('tar', UI.tar.por); return; }
    var F = UI.tar, l = tfItens(F.ano, F.mes).filter(function (i) { return !F.setor || i.setores[0] === F.setor; }); F.max = 30;
    if (k === 'setor' || tfPega(l, F.ver).length) return;
    var v = ['falta', 'atraso', 'pronto', 'feito'].filter(function (x) { return tfPega(l, x).length; })[0]; if (v) F.ver = v;
  };
  ACT['tf-ver'] = function (el) {
    var v = el.getAttribute('data-v'); UI.tar.ver = v; UI.tar.max = 30; renderView();
    if (getVista('tar') === 'quadro') { // o número leva até a coluna
      var b = $('.tf-board'), c = b && $('.col[data-etapa="' + (v === 'pronto' || v === 'feito' ? v : 'fazer') + '"]', b); if (!c) return;
      if (ehCel()) b.scrollIntoView({ behavior: 'smooth', block: 'start' }); b.scrollLeft += c.getBoundingClientRect().left - b.getBoundingClientRect().left - 16;
    } else if (ehCel()) $('.tf-lista').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  ACT['tf-mais'] = function () { UI.tar.max += 100; renderView(); };

  /* ------------------------------------------------------------------ */
  /* Controle do setor: empresas na vertical, obrigações na horizontal.   */
  /* Planilha com a situação escrita; o cursor em cima leva para o lado.  */
  /* Tocar marca e desmarca; segurar (ou botão direito) abre as situações.*/
  /* Tocar no nome da obrigação ou da empresa edita.                      */
  /* ------------------------------------------------------------------ */
  function gdFixo(c, v) { return c.fixo && v && !/^_+$|^SUSPENS/i.test(v); }
  function gdCel(l, c) {
    var i = ctlItem(l, c), nome = i.v ? ctlNome(i.v) : c.fixo ? '' : i.atraso ? 'Atrasada' : 'A fazer', e = gdFixo(c, i.v) ? 'feito' : i.atraso ? 'atraso' : i.e;
    if (!c.o) return '<td class="gd-tx"><input type="text" data-ctl="' + l.id + '" data-k="' + esc(c.k) + '" value="' + esc(i.v) + '" aria-label="' + esc(c.t + ' de ' + l.empresa) + '"></td>';
    var cor = i.v && !/^_+$/.test(i.v) ? opcCor(ctlOpc(l.setor, c.k), i.v) : '', est = !cor ? '' : isHex(cor) ? ' style="background:color-mix(in srgb,' + cor + ' 18%,var(--surface));color:' + corVar(cor) + '"' : ' style="background:var(--c-' + cor + '-bg);color:var(--c-' + cor + '-fg)"';
    return '<td class="gd-t ' + e + '"' + est + '><button type="button" class="gd-c" data-act="' + (i.e === 'na' ? 'gd-menu' : 'ctl-ok') + '" data-id="' + l.id + '" data-k="' + esc(c.k) + '"' + (i.e === 'na' ? '' : ' aria-pressed="' + (i.e === 'feito') + '"') + ' aria-label="' + esc(c.t + ' de ' + l.empresa + ': ' + (nome || 'em branco')) + '">' + esc(nome) + '</button><button type="button" class="gd-m" data-act="gd-menu" tabindex="-1" aria-label="Situações">' + icon('down') + '</button>' + ctlDd(l, c, true) + '</td>';
  }
  function ctlGrade(linhas, cols, setor, da) {
    if (!linhas.length) return '<div class="empty card"><p>Nada encontrado.</p></div>';
    var cel = ehCel(), larg = '<colgroup><col class="gd-c1">' + cols.map(function (c) { return '<col' + (c.o ? '' : ' class="gd-ct"') + '>'; }).join('') + '<col class="gd-c2"></colgroup>';
    var tab = '<table style="--gd-w:' + cols.reduce(function (s, c) { return s + (c.o ? 1 : 1.4); }, 0) + '">' + larg;
    var cab = '<thead><tr data-sort="ctl:' + setor + '" data-sort-axis="x"><th class="gd-n">Empresa</th>' + cols.map(function (c, i) {
      var pz = ctlPrazo(c, linhas[0].ano, linhas[0].mes);
      return '<th data-sort-item data-i="' + i + '"><button type="button" data-act="ctl-col" data-setor="' + setor + '" data-i="' + i + '" title="' + esc(c.t) + '"><span>' + esc(c.t.replace(/\s*\(.*\)\s*$/, '') || c.t) + '</span>' + (pz ? '<small>Vence ' + fmtDateShort(pz) + '</small>' : '') + '</button></th>';
    }).join('') + '<th class="gd-add"><button type="button" data-act="ctl-col" data-setor="' + setor + '" data-i="-1" aria-label="Nova obrigação" title="Nova obrigação">' + icon('plus') + '</button></th></tr></thead>';
    var corpo = '<tbody>' + linhas.map(function (l) {
      return '<tr><th class="gd-n" scope="row"><button type="button" data-act="ctl-emp" data-id="' + l.id + '">' + esc(l.empresa) + '</button></th>' + cols.map(function (c) { return gdCel(l, c); }).join('') + '<td></td></tr>';
    }).join('') + '</tbody><tfoot><tr><th class="gd-n">Prontas</th>' + cols.map(function (c) {
      var n = tfConta(linhas.map(function (l) { return ctlItem(l, c); }).filter(function (i) { return i.e !== 'na'; }));
      return '<td>' + (n.total ? n.feito + ' de ' + n.total : '') + '</td>';
    }).join('') + '<td></td></tr></tfoot>';
    var cursor = '<div class="gd-cur" hidden><span aria-hidden="true">' + icon('back') + '<i></i>' + icon('next') + '</span></div>';
    // No celular a página rola: o cabeçalho é uma tabela à parte, presa no alto, que anda junto para o lado.
    return '<div class="gd-box' + (cel ? ' gd-cel' : '') + '" data-pos="' + setor + '">' + (cel ? '<div class="gd-topo">' + cursor + '<div class="gd-cab">' + tab + cab + '</table></div></div>' : cursor) +
      '<div class="gd">' + tab + (cel ? '' : cab) + corpo + '</table></div></div>' +
      '<button type="button" class="gr-mais" data-act="ctl-add"' + da + ' aria-label="Nova empresa" title="Nova empresa">' + icon('plus') + 'Empresa</button>';
  }
  /** A empresa aberta: todas as obrigações dela, com a situação escrita. */
  function gdEmpresa(l) { return ctlCols(l.setor).map(function (c) { return tfLinha(ctlItem(l, c), c.t); }).join(''); }
  function gdAtualiza() { var b = $('.gd-emp'), l = b && byId(S.controles, b.getAttribute('data-id')); if (l) b.innerHTML = gdEmpresa(l); }
  /** O cursor e o cabeçalho andam com a planilha; marcar redesenha a tela e ela volta para onde estava. */
  function gdMount(root) {
    var x = $('.gd-box', root); if (!x) return;
    var g = $('.gd', x), cab = $('.gd-cab', x), cur = $('.gd-cur', x), dedo = cur.firstChild, b = $('.topbar'), k = x.getAttribute('data-pos'), p = UI.gdPos, pega = null;
    if (b) x.style.setProperty('--gd-topo', b.offsetHeight + 'px');
    var sobra = function () { return g.scrollWidth - g.clientWidth; }, curso = function () { return cur.clientWidth - dedo.offsetWidth; };
    var anda = function () {
      var s = sobra(); if (cab && Math.abs(cab.scrollLeft - g.scrollLeft) > 1) cab.scrollLeft = g.scrollLeft;
      if (s > 1) dedo.style.transform = 'translateX(' + curso() * Math.max(0, Math.min(1, g.scrollLeft / s)) + 'px)';
      x.classList.toggle('gd-ini', g.scrollLeft < 2); x.classList.toggle('gd-fim', g.scrollLeft > s - 2);
    };
    var mede = function () { cur.hidden = sobra() < 2; if (!cur.hidden) dedo.style.width = Math.max(96, cur.clientWidth * g.clientWidth / g.scrollWidth) + 'px'; anda(); };
    mede(); if (p && p.k === k) { g.scrollLeft = p.x; g.scrollTop = p.y; anda(); }
    g.addEventListener('scroll', function () { UI.gdPos = { k: k, x: g.scrollLeft, y: g.scrollTop }; anda(); }, { passive: true });
    if (cab) cab.addEventListener('scroll', function () { if (Math.abs(cab.scrollLeft - g.scrollLeft) > 1) g.scrollLeft = cab.scrollLeft; }, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(mede).observe(g);
    var leva = function (e) { var c = curso(); if (c > 0) g.scrollLeft = sobra() * Math.max(0, Math.min(1, (e.clientX - cur.getBoundingClientRect().left - pega) / c)); };
    cur.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return; e.preventDefault();
      var r = dedo.getBoundingClientRect(); pega = e.clientX >= r.left && e.clientX <= r.right ? e.clientX - r.left : r.width / 2; // tocar fora do cursor leva ele até ali
      cur.setPointerCapture(e.pointerId); cur.classList.add('pego'); leva(e);
    });
    cur.addEventListener('pointermove', function (e) { if (pega !== null) leva(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { cur.addEventListener(n, function () { pega = null; cur.classList.remove('pego'); }); });
  }
  function gdAbre(td) { var b = td && $('.dd', td); if (b) ACT.dd(b); }
  ACT['gd-menu'] = function (el) { gdAbre(el.closest('td')); };
  (function () {
    var t = 0, x, y, segurou = false, toque = false;
    var solta = function () { clearTimeout(t); t = 0; };
    document.addEventListener('pointerdown', function (e) {
      segurou = false; toque = e.pointerType !== 'mouse'; solta();
      var b = toque && e.target.closest && e.target.closest('.gd-c'); if (!b) return;
      x = e.clientX; y = e.clientY;
      t = setTimeout(function () { t = 0; if (!document.contains(b)) b = $('.gd-c[data-id="' + b.getAttribute('data-id') + '"][data-k="' + b.getAttribute('data-k') + '"]'); if (!b) return; segurou = true; if (navigator.vibrate) try { navigator.vibrate(15); } catch (er) { /* sem vibração */ } gdAbre(b.closest('td')); }, 420);
    });
    document.addEventListener('pointermove', function (e) { if (t && Math.abs(e.clientX - x) + Math.abs(e.clientY - y) > 10) solta(); });
    document.addEventListener('pointerup', solta); document.addEventListener('pointercancel', solta);
    document.addEventListener('click', function (e) { if (segurou) { segurou = false; e.preventDefault(); e.stopPropagation(); } }, true); // soltar o dedo não escolhe nada, nem no menu que abriu embaixo dele
    document.addEventListener('contextmenu', function (e) { var td = e.target.closest && e.target.closest('.gd-t'); if (!td) return; e.preventDefault(); if (!toque) gdAbre(td); });
  })();
  /* ================================================================== */
  /* Bancos de textos (ganchos e CTAs), textos do Conteúdo em bloco de    */
  /* notas e a parte Script do CRM.                                       */
  /* ================================================================== */

  /* ---------- opções dos menus suspensos ---------- */
  function semRepetir(l) { var v = {}; return l.filter(function (x) { x = String(x || '').trim(); if (!x || v[x]) return false; return (v[x] = 1); }); }
  function opcCores(l) { return l.map(function (t, i) { return { t: t, c: CORES[i % CORES.length] }; }); }
  function linkCurto(u) { return trunc(String(u || '').replace(/^https?:\/\/(www\.)?/, '').replace(/[?#].*$/, '').replace(/\/$/, ''), 44); }
  function linkNorm(u) { u = String(u || '').trim(); return !u ? '' : /^https?:\/\//i.test(u) ? u : 'https://' + u.replace(/^[a-z]+:\/*/i, ''); }
  // Links: a lista é o que já foi usado nas referências; escrever um novo já escolhe.
  function listaLinks(extra) {
    return { uso: true, get: function () { return semRepetir((extra ? extra() : []).concat(S.referencias.map(function (r) { return r.link; }))).map(function (u) { return { t: u, c: 'gray' }; }); }, set: function () { return Promise.resolve(); },
      criar: function (nome, el, ok) { var u = linkNorm(nome); if (!/^https?:\/\/[^\s.]+\.\S+$/.test(u)) { toast('Esse link não parece certo.', true); return; } ok(u); } };
  }
  OPC_ADAPT['ref.link'] = listaLinks();
  OPC_ADAPT['ct.ref'] = listaLinks(function () { return [UI.draft && UI.draft.referencia_url]; });
  OPC_NOME['ref.link'] = linkCurto;
  OPC_NOME['ct.ref'] = function (u) { var r = S.referencias.filter(function (x) { return x.link === u; })[0]; return r && String(r.titulo || '').trim() ? trunc(r.titulo, 44) : linkCurto(u); };
  OPC_PADRAO['ref.perfil'] = function () { return opcCores(semRepetir(S.referencias.map(function (r) { return r.criador; }))); };
  OPC_PADRAO['ref.adapt'] = function () { return opcCores(semRepetir(['Usar o mesmo gancho', 'Usar o mesmo formato', 'Trazer para a contabilidade', 'Contar com um caso real'].concat(S.referencias.map(function (r) { var t = String(r.ideia_adaptada || '').trim(); return t.length <= 120 && t.indexOf('\n') < 0 ? t : ''; })))); };
  OPC_ADAPT['gc.tipo'] = etiquetaAdapt('tipos_gancho', function () { return TIPOS_GANCHO; }, function () { return TIPO_COR; });
  OPC_ADAPT['ct.hashtags'] = { get: function () { return hashtagList().map(function (t) { return { t: t, c: 'gray' }; }); }, set: function (l) {
    return api('POST', 'settings', { hashtags: l.map(function (o) { return o.t; }) }).then(function (st) { S.settings = st; applyCustom(); }, fail);
  } };
  listaFixa('ct.ig', [['normal', 'Postado normal'], ['teste', 'Reels de teste']]);
  OPC_PADRAO['crm.seg'] = function () { return opcCores(semRepetir(['Geral'].concat(S.modelos.map(function (m) { return m.segment; }).sort(function (a, b) { return String(a).localeCompare(String(b), 'pt-BR'); })))); };
  OPC_PADRAO['crm.tipo'] = function () { return opcCores(semRepetir(['Primeiro contato', 'Follow-up', 'Diagnóstico', 'Pós-reunião', 'Proposta', 'Objeção', 'Reativação', 'Indicação', 'Outro'].concat(S.modelos.map(function (m) { return m.category; })))); };
  OPC_PADRAO['crm.canal'] = function () { return opcCores(semRepetir(['WhatsApp', 'Instagram', 'E-mail', 'Telefone / roteiro', 'Outro'].concat(S.modelos.map(function (m) { return m.channel; })))); };

  // Como o nome novo entra na lista, e até que tamanho.
  OPC_NORM['ct.perfis'] = function (v) { v = v.replace(/\s/g, ''); return v.charAt(0) === '@' ? v : '@' + v; };
  OPC_NORM['ct.hashtags'] = function (v) { return '#' + v.replace(/[^\wÀ-ÿ]/g, ''); };
  OPC_NORM['ref.link'] = OPC_NORM['ct.ref'] = linkNorm;
  Object.assign(OPC_MAX, { 'ref.link': 500, 'ct.ref': 500, 'ref.adapt': 280, 'ref.perfil': 120 });

  // Mudou o nome de uma opção: o que já usa acompanha.
  Object.assign(NOMEAR, {
    'ref.link': ['referencias', 'link'], 'ref.perfil': ['referencias', 'criador'], 'ref.adapt': ['referencias', 'ideia_adaptada'], 'ref.gostei': ['referencias', 'tags'], 'gc.tipo': ['ganchos', 'tipo'],
    'ct.plataformas': ['conteudos', 'plataformas'], 'ct.formatos': ['conteudos', 'formatos'], 'ct.linha_editorial': ['conteudos', 'linha_editorial'], 'ct.objetivos': ['conteudos', 'objetivos'], 'ct.perfis': ['conteudos', 'perfis'], 'ct.ref': ['conteudos', 'referencia_url'], 'ct.hashtags': ['', ''],
    'crm.seg': ['modelos', 'segment'], 'crm.tipo': ['modelos', 'category'], 'crm.canal': ['modelos', 'channel']
  });
  function nomearUsos(lista, de, para) {
    var ent = NOMEAR[lista][0], k = NOMEAR[lista][1], jobs = [];
    if (!ent) return Promise.resolve(0);
    var troca = function (v) { return Array.isArray(v) ? (v.indexOf(de) >= 0 ? v.map(function (x) { return x === de ? para : x; }) : null) : v === de ? para : null; };
    var x = NOMEAR[lista][2]; if (x) troca = function (e) { return e && e[x] === de ? (function (o) { o[x] = para; return o; })(Object.assign({}, e)) : null; };
    S[ent].forEach(function (it) { var v = troca(it[k]); if (v !== null) jobs.push(function () { var d = {}; d[k] = v; return entPut(ent, it.id, d).then(function (s) { it[k] = s[k]; }); }); });
    var d = UI.draft; if (ent === 'conteudos' && d && /^(c:|~)/.test(UI.draftKey || '') && troca(d[k]) !== null) d[k] = troca(d[k]);
    if (lista === 'ct.objetivos') { var b = ctaBanco(); if (b.some(function (x) { return x.g === de; })) ctaSalva(b.map(function (x) { return x.g === de ? { t: x.t, g: para, f: x.f } : x; })); }
    if (lista === 'ct.linha_editorial' && S.settings.mix && S.settings.mix[de] != null) { var mx = Object.assign({}, S.settings.mix); mx[para] = mx[de]; delete mx[de]; jobs.push(function () { return api('POST', 'settings', { mix: mx }).then(function (st) { S.settings = st; }); }); }
    return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return jobs.length; });
  }

  /* ---------- banco de CTAs: textos com objetivo, na ordem da equipe ---------- */
  var CTA_PEND = 0, CTA_FILA = Promise.resolve(), CTA_ULT = null;
  function ctaBanco() {
    if (CTA_ULT) return CTA_ULT;
    var s = S.settings.custom && S.settings.custom.opcoes && S.settings.custom.opcoes['ct.cta'];
    if (Array.isArray(s)) return s;
    var out = [], v = {}; Object.keys(CTAS).forEach(function (o) { arr(CTAS[o]).forEach(function (t) { t = String(t).trim(); if (t && !v[t]) { v[t] = 1; out.push({ t: t, g: o }); } }); });
    return out;
  }
  function ctaSalva(novo) {
    var antes = ctaBanco(), limpa = function (l) { return l.map(function (x) { return { t: x.t, g: x.g || '', f: x.f ? 1 : 0 }; }); };
    CTA_ULT = novo; CTA_PEND++;
    CTA_FILA = CTA_FILA.then(function () { return salvarCustom('opcoes', 'ct.cta', limpa(novo), limpa(antes)); }).catch(fail).then(function () { if (!--CTA_PEND) CTA_ULT = null; });
    return CTA_FILA;
  }

  /* ---------- a tela dos bancos: escrever no lugar, tipo no menu suspenso, tirar no × ---------- */
  UI.ctaf = { tipo: '', fav: false, busca: '' };
  var BN = {
    ganchos: { f: 'gf', lista: 'gc.tipo', nome: 'Novo gancho', ph: 'Escreva o gancho', itens: function () { return S.ganchos.map(function (g) { return { id: g.id, texto: g.texto, tipo: g.tipo, fav: g.favorito, usos: g.usos || 0 }; }); },
      dd: function (x) { return ddBtn('gc.tipo', x.tipo, false, 'data-ent="ganchos" data-id="' + x.id + '" data-k="tipo"'); }, tipos: function () { return TIPOS_GANCHO; },
      poe: function (id, d) { var g = byId(S.ganchos, id); if (!g) return Promise.resolve(); if (d.texto !== undefined) g.texto = d.texto; if (d.fav !== undefined) d = { favorito: d.fav }; Object.assign(g, d); return api('PUT', 'ganchos/' + g.id, d).catch(fail); },
      cria: function (t, tipo) { return saveItem('ganchos', { texto: t, tipo: tipo, origem: 'Meus ganchos', favorito: false, usos: 0 }); },
      tira: function (id) { return deleteItem('ganchos', id); } },
    ctas: { f: 'ctaf', lista: 'ct.objetivos', nome: 'Nova CTA', ph: 'Escreva a chamada para ação', itens: function () { return ctaBanco().map(function (x, i) { return { id: i, texto: x.t, tipo: x.g, fav: !!x.f, usos: 0 }; }); },
      dd: function (x) { return ddBtn('ct.objetivos', x.tipo, false, 'data-alvo="cta" data-id="' + x.id + '" data-k="g"'); }, tipos: function () { return OBJETIVOS; },
      poe: function (id, d) { return ctaSalva(ctaBanco().map(function (x, i) { return i !== +id ? x : { t: d.texto !== undefined ? d.texto : x.t, g: d.tipo !== undefined ? d.tipo : x.g, f: d.fav !== undefined ? d.fav : x.f }; })); },
      cria: function (t, tipo) { return ctaSalva([{ t: t, g: tipo }].concat(ctaBanco())); },
      tira: function (id) { return ctaSalva(ctaBanco().filter(function (x, i) { return i !== +id; })); } }
  };
  DD_ALVO.cta = { item: function (id) { return Object.assign({}, ctaBanco()[+id], { _i: +id }); }, mudou: function (it, k, v) { BN.ctas.poe(it._i, { tipo: v }); } };
  function bnTem(k, t, menos) { t = slugify(String(t).trim()); return BN[k].itens().some(function (x) { return x.id !== menos && slugify(x.texto.trim()) === t; }); }
  function bnOrdem(k) { var t = BN[k].tipos(); return BN[k].itens().sort(function (a, b) { var x = t.indexOf(a.tipo), y = t.indexOf(b.tipo); return (b.fav ? 1 : 0) - (a.fav ? 1 : 0) || (x < 0 ? 99 : x) - (y < 0 ? 99 : y); }); }
  function bnLinha(k, x) {
    return '<div class="bn-l" data-bn="' + k + '" data-id="' + x.id + '"><button type="button" class="star' + (x.fav ? ' on' : '') + '" data-act="bn-fav" aria-label="Favorito" aria-pressed="' + !!x.fav + '">' + (x.fav ? '★' : '☆') + '</button>' +
      '<textarea rows="1" maxlength="290" aria-label="Texto">' + esc(x.texto) + '</textarea>' + BN[k].dd(x) + '<button type="button" class="dd-tira" data-act="bn-tira" aria-label="Tirar">' + icon('x') + '</button></div>';
  }
  function bnTela(k) {
    var B = BN[k], f = UI[B.f], q = slugify(f.busca);
    var l = bnOrdem(k).filter(function (x) { return (!f.tipo || x.tipo === f.tipo) && (!f.fav || x.fav) && (!q || slugify(x.texto).indexOf(q) >= 0); });
    return { actions: '', mount: function (root) { $all('.bn-l textarea', root).forEach(autoGrow); var n = $('.bn-novo textarea', root); if (n) n.focus(); },
      body: '<div class="vista-bar bn-bar"><input class="search" type="search" placeholder="Buscar" aria-label="Buscar" data-filter="' + B.f + '.busca" value="' + esc(f.busca) + '">' + ddFiltro(B.lista, 'Tipo', B.f, 'tipo', 'Todos') +
        '<button type="button" class="btn btn-icon bn-so" data-act="bn-so" data-k="' + k + '" aria-pressed="' + !!f.fav + '" aria-label="Só favoritos" title="Só favoritos">' + (f.fav ? '★' : '☆') + '</button>' +
        '<button type="button" class="btn btn-primary btn-icon" data-act="bn-nova" data-k="' + k + '" aria-label="' + B.nome + '" title="' + B.nome + '">' + icon('plus') + '</button></div>' +
        '<section class="card bn">' + (UI.bnNovo === k ? '<div class="bn-l bn-novo" data-bn="' + k + '"><span class="star">☆</span><textarea rows="1" maxlength="290" placeholder="' + B.ph + '" aria-label="' + B.nome + '"></textarea></div>' : '') +
        (l.map(function (x) { return bnLinha(k, x); }).join('') || (UI.bnNovo === k ? '' : '<div class="empty">Nada por aqui.</div>')) + '</section>' };
  }
  ACT['bn-so'] = function (el) { var f = UI[BN[el.getAttribute('data-k')].f]; f.fav = !f.fav; renderView(); };
  ACT['bn-nova'] = function (el) { UI.bnNovo = el.getAttribute('data-k'); renderView(); };
  ACT['bn-fav'] = function (el) {
    var l = el.closest('.bn-l'), on = !el.classList.contains('on'); bnGuarda();
    el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); el.textContent = on ? '★' : '☆'; BN[l.getAttribute('data-bn')].poe(l.getAttribute('data-id'), { fav: on });
  };
  ACT['bn-tira'] = function (el) {
    var l = el.closest('.bn-l'), k = l.getAttribute('data-bn'); if (!confirm('Tirar “' + trunc($('textarea', l).value, 60) + '” do banco?')) return;
    clearTimeout(BNP.t); BNP.d = null; BN[k].tira(l.getAttribute('data-id')).then(renderView, fail); if (k === 'ctas') renderView();
  };
  var BNP = { d: null, t: 0 };
  function bnGuarda() { clearTimeout(BNP.t); var p = BNP.d; BNP.d = null; return p ? BN[p.k].poe(p.id, { texto: p.x }) : Promise.resolve(); }
  document.addEventListener('input', function (e) {
    var l = e.target.closest && e.target.closest('.bn-l'); if (!l || e.target.tagName !== 'TEXTAREA') return;
    autoGrow(e.target); if (l.classList.contains('bn-novo')) return;
    var k = l.getAttribute('data-bn'), id = l.getAttribute('data-id'), x = e.target.value.trim(); if (BNP.d && (BNP.d.id !== id || BNP.d.k !== k)) bnGuarda();
    clearTimeout(BNP.t); BNP.d = x ? { k: k, id: id, x: x } : null; if (x) BNP.t = setTimeout(bnGuarda, 900);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target.closest && e.target.closest('.bn-l')) { if (e.target.tagName === 'TEXTAREA') { e.preventDefault(); e.target.blur(); } } });
  document.addEventListener('focusout', function (e) {
    var l = e.target.closest && e.target.closest('.bn-l'); if (!l || e.target.tagName !== 'TEXTAREA') return;
    var k = l.getAttribute('data-bn'), x = e.target.value.trim();
    if (!l.classList.contains('bn-novo')) {
      if (x) { bnGuarda(); return; }
      BNP.d = null; var it = BN[k].itens().filter(function (y) { return String(y.id) === l.getAttribute('data-id'); })[0]; e.target.value = it ? it.texto : ''; autoGrow(e.target); return;
    }
    if (!UI.bnNovo) return; UI.bnNovo = '';
    if (!x) { setTimeout(function () { l.remove(); }, 0); return; }
    if (bnTem(k, x)) { toast('Já está no banco.'); setTimeout(renderView, 0); return; }
    BN[k].cria(x, UI[BN[k].f].tipo || BN[k].tipos()[0]).then(function () { renderView(); }, fail);
  });
  window.addEventListener('hashchange', function () { UI.bnNovo = ''; bnGuarda(); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') bnGuarda(); });

  /* ---------- gancho e chamada para ação no Conteúdo: escolhe do banco ou escreve ---------- */
  var CX = { gancho: 'ganchos', cta: 'ctas' };
  function cbxCampo(k, rot, ph) {
    return '<div class="field full cbx" data-cbx="' + k + '"><label class="field-label" for="f-' + k + '">' + rot + '</label><div class="cbx-c"><textarea id="f-' + k + '" rows="1" data-bind="' + k + '" placeholder="' + ph + '">' + esc(UI.draft[k] || '') + '</textarea>' +
      '<button type="button" data-act="cbx" aria-label="Abrir o banco">' + icon('down') + '</button></div></div>';
  }
  function cbxFecha() { $all('.cbx-pop').forEach(function (p) { p.remove(); }); }
  function cbxAbre(c, tudo) {
    var k = c.getAttribute('data-cbx'), b = CX[k], v = $('textarea', c).value.trim(), q = slugify(v), no = bnTem(b, v), pop = $('.cbx-pop', c), l = bnOrdem(b);
    if (k === 'cta') { var ob = arr(UI.draft.objetivos); l.sort(function (x, y) { return (ob.indexOf(y.tipo) >= 0 ? 1 : 0) - (ob.indexOf(x.tipo) >= 0 ? 1 : 0); }); }
    if (q && !tudo && !no) l = l.filter(function (x) { return slugify(x.texto).indexOf(q) >= 0; });
    if (!l.length && !v) { cbxFecha(); return; }
    if (!pop) { cbxFecha(); pop = document.createElement('div'); pop.className = 'cbx-pop'; c.appendChild(pop); }
    pop.innerHTML = (l.length ? '<div class="cbx-l">' + l.map(function (x) { return '<button type="button" class="cbx-op' + (x.texto.trim() === v ? ' on' : '') + '" data-act="cbx-usa" data-id="' + x.id + '"><span>' + esc(x.texto) + '</span>' + (x.tipo ? chip(x.tipo, opcCor(BN[b].lista, x.tipo)) : '') + '</button>'; }).join('') + '</div>' : '') +
      (v && !no ? '<button type="button" class="dd-criar" data-act="cbx-add">' + icon('plus') + 'Adicionar no banco</button>' : '');
    if (!pop.innerHTML) cbxFecha();
  }
  ACT.cbx = function (el) { var c = el.closest('.cbx'); if ($('.cbx-pop', c)) cbxFecha(); else cbxAbre(c, true); };
  ACT['cbx-usa'] = function (el) {
    var c = el.closest('.cbx'), k = c.getAttribute('data-cbx'), id = el.getAttribute('data-id'), x = BN[CX[k]].itens().filter(function (y) { return String(y.id) === id; })[0], t = $('textarea', c); if (!x) return;
    t.value = x.texto; if (k === 'gancho') UI.draft._ganchoId = x.id;
    t.dispatchEvent(new Event('input', { bubbles: true })); cbxFecha();
  };
  ACT['cbx-add'] = function (el) {
    var c = el.closest('.cbx'), k = c.getAttribute('data-cbx'), b = CX[k], v = $('textarea', c).value.trim().slice(0, 290); if (!v) return;
    var tp = BN[b].tipos(), g = k === 'cta' ? arr(UI.draft.objetivos)[0] || tp[0] : tp[0];
    cbxFecha(); BN[b].cria(v, g).then(function () { toast('Está no banco.'); }, fail);
  };
  document.addEventListener('focusin', function (e) { var c = e.target.closest && e.target.closest('.cbx'); if (c && e.target.tagName === 'TEXTAREA') cbxAbre(c); else if (!c) cbxFecha(); });
  document.addEventListener('input', function (e) { var c = e.target.closest && e.target.closest('.cbx'); if (c) { autoGrow(e.target); cbxAbre(c); } });
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('.cbx-pop, .cbx-c > button, .ed-cab')) e.preventDefault(); });
  document.addEventListener('pointerdown', function (e) { if (!(e.target.closest && e.target.closest('.cbx'))) cbxFecha(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('.cbx-pop')) { e.stopPropagation(); cbxFecha(); } }, true);

  /* ---------- textos do Conteúdo em bloco de notas ---------- */
  function caixaConta(k, x) {
    if (k === 'legenda') { var n = edParaTexto(x).length; return n ? n + ' / 2200' : ''; }
    if (k !== 'roteiro') return '';
    var w = words(edParaTexto(x)) + words(UI.draft.gancho) + words(UI.draft.cta), s = Math.round(w / 2.6);
    return w ? (s >= 60 ? Math.floor(s / 60) + 'min ' + (s % 60) + 's' : s + 's') : '';
  }
  function caixa(k, tit, extra) {
    var v = UI.draft[k] || '';
    return '<div class="ed-caixa field full" data-campo="' + k + '"><div class="ed-cab"><span class="ed-tt">' + tit + '</span><span class="tiny muted ed-conta">' + caixaConta(k, v) + '</span><span class="grow"></span>' + (extra || '') +
      '<span class="nb-dv">' + nbBt('data-act="ed-desf"', 'desfaz', 'Desfazer e refazer') + '</span>' + nbBt('data-act="nb-envia"', 'envia', 'Compartilhar') + '</div>' +
      '<div class="nb-ed" contenteditable="true" role="textbox" aria-multiline="true" aria-label="' + tit + '">' + edHTML(v) + '</div>' +
      '<div class="nb-barra" role="toolbar" aria-label="Formato"><div class="nb-bts">' + edBotoes() + '</div></div></div>';
  }
  function caixasMount(root) {
    $all('.ed-caixa .nb-ed', root).forEach(edFoto); $all('.cbx textarea', root).forEach(autoGrow);
    try { document.execCommand('defaultParagraphSeparator', false, 'div'); document.execCommand('styleWithCSS', false, false); } catch (e) { /* sem suporte */ }
  }
  function caixaPoe(c, x) {
    var k = c.getAttribute('data-campo'); if (!UI.draft || UI.draft[k] === x) return;
    UI.draft[k] = x; markDirty(); ideiaAgenda(k);
    var n = $('.ed-conta', c); if (n) { n.textContent = caixaConta(k, x); n.classList.toggle('over', k === 'legenda' && edParaTexto(x).length > 2200); }
    if (k === 'hashtags') { var b = $('.dd-hash', c); if (b) b.innerHTML = ddDentro('ct.hashtags', hashNoTexto(x), true); }
  }
  function hashNoTexto(x) { return semRepetir(String(x || '').match(/#[\wÀ-ÿ]+/g) || []); }
  function hashMenu() { return ddBtn('ct.hashtags', hashNoTexto(UI.draft.hashtags), true, 'data-alvo="hash" data-id="0" data-k="h" aria-label="Hashtags salvas"').replace('class="dd"', 'class="dd dd-hash"'); }
  DD_ALVO.hash = { item: function () { return { h: hashNoTexto(UI.draft && UI.draft.hashtags) }; }, mudou: function (it, k, v, antes) {
    var ed = $('.ed-caixa[data-campo="hashtags"] .nb-ed'), x = String(UI.draft.hashtags || ''); if (!ed) return; v = arr(v); antes = arr(antes);
    antes.forEach(function (h) { if (v.indexOf(h) < 0) x = x.replace(new RegExp('(^|\\s)' + h + '(?![\\wÀ-ÿ])', 'g'), '$1').replace(/ {2,}/g, ' ').trim(); });
    v.forEach(function (h) { if (antes.indexOf(h) < 0) x = (x.replace(/\s+$/, '') + ' ' + h).trim(); });
    ED_AT = ed; edHist(ed); ed.innerHTML = edHTML(x); edFoto(ed); edPasso(x); caixaPoe(ed.closest('.ed-caixa'), x);
  } };

  /* ================================================================== */
  /* Script: Modelos em quadro (e as notas antigas)                  */
  /* ================================================================== */
  S.modelos = [];
  UI.mdf = { busca: '', seg: '', tipo: '', canal: '' };
  var MD_CAMPOS = { titulo: 'title', conteudo: 'content' }, MD_IDS = {}, MD_N = 0;
  function crmApi(m, path, body) { // a parte do CRM tem endereço próprio
    var u = RCG.crm.config.rest + path; if (m === 'GET') u += (u.indexOf('?') < 0 ? '?' : '&') + '_r=' + Date.now();
    var h = { 'X-WP-Nonce': CFG.nonce, 'Content-Type': 'application/json' }; if (m === 'DELETE') h['X-HTTP-Method-Override'] = 'DELETE';
    return fetch(u, { method: m === 'GET' ? 'GET' : 'POST', credentials: 'same-origin', cache: 'no-store', headers: h, body: body ? JSON.stringify(body) : undefined }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (d) { if (!r.ok) throw new Error((d && d.message) || 'Erro ' + r.status); return d; });
    });
  }
  function mdDe(x) { return { titulo: x.title, conteudo: x.content, segment: x.segment, category: x.category, channel: x.channel, extras: x.extras || {}, updated_at: x.updated_at || '' }; }
  function mdItem(x) { if (!MD_IDS[x.id]) MD_IDS[x.id] = ++MD_N; return Object.assign({ id: MD_IDS[x.id], key: x.id }, mdDe(x)); }
  function mdCarrega() { return crmApi('GET', 'scripts').then(function (l) { var p = NB.pend && NB.pend.ent === 'modelos' ? NB.pend : null; S.modelos = arr(l).map(mdItem); if (p) Object.assign(byId(S.modelos, p.id) || {}, p.d); }); }
  function mdApaga(it) { return crmApi('DELETE', 'script/' + it.key).then(function () { S.modelos = S.modelos.filter(function (x) { return x !== it; }); }); }
  /** Grava um pedaço de um item, more ele no app ou no CRM. */
  function entPut(ent, id, d) {
    // A resposta pode ser mais velha do que o que está sendo digitado: título e texto só valem se foram enviados agora.
    var sem = function (s) { if (ent === 'paginas' || ent === 'referencias' || ent === 'modelos') ['titulo', nbCampo(ent)].forEach(function (k) { if (!(k in d)) delete s[k]; }); return s; };
    if (ent !== 'modelos') return api('PUT', ent + '/' + id, d).then(sem);
    var it = byId(S.modelos, id), o = {}; if (!it) return Promise.resolve({});
    Object.keys(d).forEach(function (k) { o[MD_CAMPOS[k] || k] = d[k]; }); if (o.segment) o.vertical = o.segment;
    return crmApi('POST', 'script/' + it.key, o).then(mdDe).then(sem);
  }
  var MD_FILTRO = { segment: ['seg', 'Segmento', 'Segmento'], category: ['tipo', 'Tipo de mensagem', 'Tipo'], channel: ['canal', 'Canal principal', 'Canal de interação'] };
  function mdTela(q) {
    var cols = tabCols('modelos.nota', CP_MODELO);
    Object.keys(MD_FILTRO).forEach(function (k) { if (!cols.some(function (c) { return c.k === k; })) UI.mdf[MD_FILTRO[k][0]] = ''; });
    var f = UI.mdf, b = slugify(f.busca), href = function (it) { return '#/script?s=modelos&n=' + it.key; };
    var notas = S.modelos.filter(function (m) { return (!f.seg || m.segment === f.seg) && (!f.tipo || m.category === f.tipo) && (!f.canal || m.channel === f.canal) && (!b || slugify([m.titulo, m.conteudo, m.segment].join(' ')).indexOf(b) >= 0); })
      .map(function (m) { return { ent: 'modelos', it: m, href: href(m) }; });
    var x = q.n ? S.modelos.filter(function (m) { return m.key === q.n; })[0] : null, nova = 'data-act="md-nova"';
    // Uma coluna para cada tipo de mensagem, na ordem do menu (sem o campo Tipo, os cartões ficam juntos).
    var tipos = [], ord = opcoes('crm.tipo').map(function (c) { return c.t; }), lugar = function (t) { var i = ord.indexOf(t); return i < 0 ? 999 : i; };
    if (cols.some(function (c) { return c.k === 'category'; })) notas.forEach(function (n) { var t = n.it.category || ''; if (tipos.indexOf(t) < 0) tipos.push(t); });
    tipos.sort(function (a, b) { return lugar(a) - lugar(b) || a.localeCompare(b, 'pt-BR'); });
    var cor = function (t) { return opcCor('crm.tipo', t) || 'gray'; };
    // Os filtros acompanham os campos: mudou o nome, muda aqui; tirou o campo, sai o filtro.
    var filtro = function (c) { var d = MD_FILTRO[c.k]; return d ? ddFiltro(c.l, c.t === d[1] ? d[2] : c.t, 'mdf', d[0], 'Todos') : ''; };
    return { mount: nbMount, body: '<div class="vista-bar md-bar"><input class="search" type="search" placeholder="Buscar" aria-label="Buscar" data-filter="mdf.busca" value="' + esc(f.busca) + '">' +
      cols.map(filtro).join('') + '</div>' +
      nbTela({ id: 'modelos', fechar: '#/script?s=modelos', filtros: true, filtrado: !!(b || f.seg || f.tipo || f.canal),
        colunas: tipos.map(function (t) { var l = notas.filter(function (n) { return (n.it.category || '') === t; }); return { t: t || 'Sem tipo', v: t, cor: cor(t), n: l.length, notas: l, nova: nova + ' data-em="' + esc(t) + '"' }; }),
        soltas: tipos.length ? null : { notas: notas, nova: nova },
        aberta: x ? { ent: 'modelos', it: x, dentro: tipos.length && x.category ? { t: x.category, cor: cor(x.category) } : null, rotulo: 'Nome da mensagem', menu: 'data-act="md-del" data-id="' + x.id + '"', icone: 'trash',
          props: camposTela('modelos.nota', CP_MODELO, x, function (k) { return 'data-ent="modelos" data-id="' + x.id + '" data-k="' + k + '"'; }) } : null }) };
  }
  ACT['md-nova'] = function (el) {
    el.disabled = true; nbGuarda(); var f = UI.mdf, em = el.getAttribute('data-em');
    crmApi('POST', 'scripts', { title: '', content: '', segment: f.seg || 'Geral', vertical: f.seg || 'Geral', category: em || f.tipo || 'Primeiro contato', channel: f.canal || 'WhatsApp' }).then(function (s) {
      var it = mdItem(s); S.modelos.unshift(it); f.busca = ''; NB.foco = true; go('#/script?s=modelos&n=' + it.key); setTimeout(function () { NB.nova = { ent: 'modelos', id: it.id }; }, 0);
    }, function (e) { el.disabled = false; fail(e); });
  };
  ACT['md-del'] = function (el) {
    var it = byId(S.modelos, el.getAttribute('data-id')); if (!it || !confirm('Excluir “' + nbNome('modelos', it) + '”?')) return;
    if (NB.pend && NB.pend.ent === 'modelos' && NB.pend.id === it.id) { clearTimeout(NB.timer); NB.pend = null; }
    mdApaga(it).then(function () { NB.nova = 0; if (UI.route.q.n) go('#/script?s=modelos'); else renderView(); }, fail);
  };
  function scriptDesenha() {
    var h = $('#crm-nb'); if (!h) return;
    if (!UI.crmNb || $('#crm-host').hidden) { h.innerHTML = ''; return; }
    var q = UI.route.q.s === UI.crmNb ? UI.route.q : {}, p = q.c && pgByChave(q.c);
    var out = UI.crmNb === 'modelos' ? mdTela(q) : pgCaderno(p && pgRaiz(p).chave === 'script' ? p : pgByChave('script-ativa'), q.eu);
    var nbA = nbOnde(); h.innerHTML = out.body; if (out.mount) out.mount(h); nbVolta(nbA);
  }
  // O CRM avisa qual parte está aberta ('' = uma parte do próprio CRM); o endereço acompanha.
  window.RCG_SCRIPT = { temNotas: function () { return pgFilhas('script-ativa').length > 0; }, onde: function (s) {
    var r = UI.route || {}, nota = s === 'ativa' || s === 'modelos'; if (UI.crmIndo || (r.name !== 'crm' && r.name !== 'script')) return;
    if (UI.crmNb && UI.crmNb !== s) nbGuarda();
    UI.crmNb = nota ? s : ''; if (s) UI.scriptS = s;
    if ((r.name === 'script') !== !!s) { UI.crmModo = s ? 'script' : 'base'; go(s ? '#/script?s=' + s : '#/crm'); }
    else if (s && r.q.s !== s) { history.replaceState(null, '', location.pathname + location.search + '#/script?s=' + s); UI.route = parseHash(); UI.lastHash = location.hash; }
    if (s === 'modelos') mdCarrega().then(function () { if (UI.crmNb === s) scriptDesenha(); }, fail); else scriptDesenha();
  } };
  /* ================================================================== */
  /* Campos em menu suspenso (Planejamento e notas da Biblioteca):        */
  /* tocar no nome edita ou tira; + cria; segurar e arrastar muda a ordem */
  /* ================================================================== */
  var CP_PLANO = [{ k: 'plataformas', t: 'Plataformas', l: 'ct.plataformas', m: 1 }, { k: 'perfis', t: 'Perfil do Instagram', l: 'ct.perfis', m: 1 }, { k: 'formatos', t: 'Formato', l: 'ct.formatos', m: 1 }, { k: 'ig_tipo', t: 'No Instagram', l: 'ct.ig', cheio: 1 },
    { k: 'linha_editorial', t: 'Linha editorial', l: 'ct.linha_editorial' }, { k: 'objetivos', t: 'Objetivo', l: 'ct.objetivos', m: 1 }, { k: 'referencia_url', t: 'Referência', l: 'ct.ref', link: 1 }];
  var CP_NOTA = [{ k: 'link', t: 'Link', l: 'ref.link', link: 1 }, { k: 'criador', t: 'Perfil', l: 'ref.perfil' }, { k: 'tags', t: 'O que gostei', l: 'ref.gostei', m: 1 }, { k: 'ideia_adaptada', t: 'Como adaptar', l: 'ref.adapt' }];
  var CP_MODELO = [{ k: 'segment', t: 'Segmento', l: 'crm.seg' }, { k: 'category', t: 'Tipo de mensagem', l: 'crm.tipo' }, { k: 'channel', t: 'Canal principal', l: 'crm.canal' }];
  /** id: onde ficam salvos ("conteudos.plano"); alvo(k): atributos do menu; it: o item. */
  function camposTela(id, def, it, alvo) {
    var ent = id.split('.')[0], ex = it.extras && !Array.isArray(it.extras) ? it.extras : {};
    return '<div class="form-grid plan-grid campos" data-sort="tab:' + id + '" data-sort-axis="grade">' + tabCols(id, def).map(function (c, i) {
      var u = c.link && it[c.k];
      return '<div class="field" data-sort-item><span class="campo-cab"><button type="button" class="campo-rot" data-act="campo-ed" data-tab="' + id + '" data-i="' + i + '" title="Editar">' + esc(c.t) + '</button>' +
        (c.link ? '<a class="ref-ir" href="' + esc(u || '#') + '" target="_blank" rel="noopener"' + (u ? '' : ' hidden') + '>Abrir</a>' : '') + '</span>' +
        (c.extra ? ddBtn('x.' + ent + '.' + c.k, ex[c.k] || '', false, alvo('extras') + ' data-x="' + esc(c.k) + '"') : ddBtn(c.l, it[c.k] || (c.cheio ? 'normal' : ''), !!c.m, alvo(c.k) + (c.cheio ? ' data-cheio="1"' : ''))) + '</div>';
    }).join('') + '<button type="button" class="campo-mais" data-act="campo-mais" data-tab="' + id + '" aria-label="Novo campo" title="Novo campo">' + icon('plus') + '</button></div>';
  }
  function camposSalva(id, cols, msg) { nbGuarda(); return tabSalvar(id, cols, msg); }
  ACT['campo-ed'] = function (el) {
    var c = el.closest('.campo-cab'); c.classList.add('campo-abre'); c.setAttribute('data-tab', el.getAttribute('data-tab')); c.setAttribute('data-i', el.getAttribute('data-i'));
    c.innerHTML = '<input type="text" maxlength="60" aria-label="Nome do campo" value="' + esc(el.textContent) + '"><button type="button" data-act="campo-tira" aria-label="Excluir campo" title="Excluir campo">' + icon('trash') + '</button>';
    $('input', c).focus(); $('input', c).select();
  };
  ACT['campo-tira'] = function (el) {
    var c = el.closest('.campo-cab'), id = c.getAttribute('data-tab'), cols = tabCols(id, TAB_DEFS[id]), i = +c.getAttribute('data-i');
    if (cols.length < 2) { toast('Precisa ficar pelo menos um campo.', true); return; }
    if (!confirm('Excluir o campo “' + cols[i].t + '”? Ele sai de todos.')) return;
    c.removeAttribute('data-tab'); cols.splice(i, 1); camposSalva(id, cols, 'Campo excluído.');
  };
  ACT['campo-mais'] = function (el) {
    var id = el.getAttribute('data-tab'), tem = tabCols(id, TAB_DEFS[id]).map(function (c) { return c.k; }), d = document.createElement('div');
    d.className = 'field'; d.innerHTML = '<div class="campo-cab campo-abre campo-novo" data-tab="' + id + '"><input type="text" maxlength="60" placeholder="Nome do campo" aria-label="Nome do campo"></div><div class="chips">' +
      TAB_DEFS[id].filter(function (c) { return tem.indexOf(c.k) < 0; }).map(function (c) { return '<button type="button" class="toggle" data-act="campo-volta" data-tab="' + id + '" data-k="' + c.k + '">' + icon('plus') + esc(c.t) + '</button>'; }).join('') + '</div>';
    el.before(d); el.hidden = true; $('input', d).focus();
  };
  ACT['campo-volta'] = function (el) {
    var id = el.getAttribute('data-tab'), d = TAB_DEFS[id].filter(function (c) { return c.k === el.getAttribute('data-k'); })[0]; $('.campo-novo').removeAttribute('data-tab');
    camposSalva(id, tabCols(id, TAB_DEFS[id]).concat([d]), 'Campo de volta.');
  };
  document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-act="campo-tira"], [data-act="campo-volta"]')) e.preventDefault(); });
  document.addEventListener('keydown', function (e) {
    if (!e.target.closest || !e.target.closest('.campo-abre')) return;
    if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } else if (e.key === 'Escape') { e.stopPropagation(); e.target.value = ''; e.target.blur(); }
  }, true);
  document.addEventListener('focusout', function (e) {
    var c = e.target.closest && e.target.closest('.campo-abre'), id = c && c.getAttribute('data-tab'); if (!id || e.target.tagName !== 'INPUT') return;
    c.removeAttribute('data-tab');
    var cols = tabCols(id, TAB_DEFS[id]), i = c.getAttribute('data-i'), t = e.target.value.replace(/\s+/g, ' ').trim();
    if (!t || (i !== null && cols[+i].t === t)) { setTimeout(renderView, 0); return; }
    if (i === null) cols.push({ k: 'x' + Date.now().toString(36), t: t, extra: true }); else cols[+i].t = t;
    camposSalva(id, cols, i === null ? 'Campo criado.' : 'Nome mudado.');
  });

  DD_ALVO.etapa = { item: function () { return { etapa: UI.draft.etapa || 'Ideia' }; }, mudou: function (it, k, v) { changeEtapa(v); if (!String(UI.draft.titulo || '').trim()) $('.ed-stage').innerHTML = edEtapa(UI.draft.etapa || 'Ideia'); } };

  /* ---------- foto ou arquivo dentro do texto ---------- */
  function arqNotaUrl(id) { var u = CFG.api + 'arquivo/' + encodeURIComponent(id); return u + (u.indexOf('?') >= 0 ? '&' : '?') + '_wpnonce=' + encodeURIComponent(CFG.nonce); }
  function arqNotaHTML(foto, nome, id) {
    return foto ? '<img class="nb-foto" data-arq="' + id + '" src="' + esc(arqNotaUrl(id)) + '" alt="' + nome + '">' : '<a class="nb-arq" data-arq="' + id + '" href="' + esc(arqNotaUrl(id)) + '" target="_blank" rel="noopener" contenteditable="false">' + nome + '</a>';
  }
  function arqNotaPoe(files) {
    files = [].slice.call(files || []); var ed = edRoot(), el = edAtual() || (ed && ed.lastElementChild), n = 0; if (!files.length || !ed || !el) return;
    var tb = function (x) { return x && x.getAttribute('data-t') === 'tb'; }; while (tb(el) && tb(el.nextElementSibling)) el = el.nextElementSibling;
    toast('Enviando…');
    files.reduce(function (p, f) {
      return p.then(function () { return uploadOne(f, false, 'arquivo'); }).then(function (a) {
        if (!document.contains(el)) throw new Error('A nota foi fechada antes de o arquivo terminar de subir.');
        var nome = String(a.nome || 'Arquivo').replace(/[\[\]()|*^~=+<>]/g, ' ').replace(/\s+/g, ' ').trim() || 'Arquivo', d = document.createElement('div');
        d.innerHTML = edBloco((/^image\//.test(a.tipo) ? '!' : '') + '[' + nome + '](arquivo:' + a.id + ')'); var novo = d.firstChild; el.after(novo);
        if (!el.textContent.trim() && !$('img', el) && el.getAttribute('data-t') === 'p') el.remove();
        el = novo; n++;
      });
    }, Promise.resolve()).catch(fail).then(function () {
      if (!n || !document.contains(el)) return;
      if (!el.nextElementSibling) el.insertAdjacentHTML('afterend', edBloco(''));
      ED_AT = ed; edNumeros(); edCursor(el.nextElementSibling); edMudou(); toast(n > 1 ? n + ' arquivos no texto.' : 'Arquivo no texto.');
    });
  }
  ED_FAZ.arq = function () {
    var i = document.createElement('input'); i.type = 'file'; i.multiple = true; i.hidden = true; i.className = 'arq-nota-in'; document.body.appendChild(i);
    i.onchange = function () { arqNotaPoe(i.files); i.remove(); }; i.oncancel = function () { i.remove(); }; i.click();
  };
  document.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('.nb-ed [data-arq]'); if (a) { e.preventDefault(); window.open(arqNotaUrl(a.getAttribute('data-arq')), '_blank', 'noopener'); } });
  /* ================================================================== */
  /* Personalizar: aparência, abas, menu e tela inicial                   */
  /* ================================================================== */
  var PAGES = {
    inicio: ['Início', 'home'], agenda: ['Agenda', 'calendar'], marketing: ['Marketing', 'zap'],
    conteudos: ['Conteúdos', 'kanban'], biblioteca: ['Biblioteca', 'bookmark'], financeiro: ['Financeiro', 'money'],
    lancamentos: ['Lançamentos', 'list'], aportes: ['Aportes e retiradas', 'users'], investimentos: ['Investimentos', 'brief'], comercial: ['CRM', 'users'], crm: ['CRM', 'users'], agendamentos: ['Reuniões', 'calendar'], script: ['Script', 'file'], tarefas: ['Central de tarefas', 'check'], processos: ['Setores', 'folder'], clientes: ['Clientes', 'brief'], equipe: ['Equipe', 'users'], documentos: ['Documentos', 'folder'], config: ['Ajustes', 'gear']
  };
  var BLOCOS = {
    atalhos: ['Atalhos', 'Botões rápidos: novo conteúdo, novo lançamento, importar extrato'],
    hoje: ['Hoje', 'Compromissos do Google Agenda e posts do dia'],
    financeiro: ['Resumo financeiro do mês', 'Receitas, despesas, lucro e saldo em caixa'],
    contas: ['Contas a pagar e a receber', 'Vencidas e próximos 7 dias'],
    tarefas: ['Resumo das tarefas do mês', 'O que falta, o que atrasou e o que já foi enviado em todos os setores'],
    prazos: ['Próximos prazos fiscais', 'Datas fiscais dos próximos 15 dias'],
    marketing: ['Marketing da semana', 'Meta de posts, em produção e ideias'],
    posts: ['Próximos posts', 'Conteúdos com data marcada'],
    grafico: ['Gráfico receitas × despesas', 'Últimos 6 meses'],
    reunioes: ['Próximas reuniões', 'Quem marcou pelo seu link'],
    leads: ['Leads novos', 'Quem chegou pelo site, Instagram, Google ou indicação']
  };
  var BLOCOS_ORDEM = ['atalhos', 'financeiro', 'tarefas', 'hoje', 'leads', 'contas', 'prazos', 'marketing', 'posts', 'grafico', 'reunioes'];
  var BLOCOS_OFF = ['atalhos', 'posts', 'grafico', 'reunioes'];
  var MOD_ALL = MODULOS.slice();
  var UI_DEF = { letra: 'sistema', fonte: '14', densidade: 'normal', cantos: 'redondo', fundo: '#FBF6F8', menu: 'claro', home: 'inicio', plus: 'escolher', tabs: ['inicio', 'agenda', 'conteudos', 'financeiro'], modulos: ['marketing', 'financeiro', 'comercial', 'escritorio'], ocultos: [], blocos: BLOCOS_ORDEM.slice(), blocos_off: BLOCOS_OFF.slice() };

  function normUI(u) {
    var o = Object.assign({}, UI_DEF, u || {});
    o.tabs = arr(o.tabs).slice(0, 4);
    for (var i = o.tabs.length; i < 4; i++) o.tabs.push(UI_DEF.tabs[i]);
    o.modulos = arr(o.modulos).filter(function (k) { return MOD_ALL.some(function (m) { return m.k === k; }); });
    MOD_ALL.forEach(function (m) { if (o.modulos.indexOf(m.k) < 0) o.modulos.push(m.k); });
    o.blocos = arr(o.blocos).filter(function (k) { return BLOCOS[k]; });
    // Bloco novo entra no lugar padrão (logo depois do bloco que vem antes dele), não no fim.
    BLOCOS_ORDEM.forEach(function (k, i) { if (o.blocos.indexOf(k) < 0) o.blocos.splice(i ? o.blocos.indexOf(BLOCOS_ORDEM[i - 1]) + 1 : 0, 0, k); });
    o.blocos_off = arr(u && u.blocos_off ? u.blocos_off : UI_DEF.blocos_off);
    // Fixos: abas Início, Agenda, +, Financeiro e Menu; cantos arredondados; menu na cor do tema; todos os módulos.
    o.tabs = ['inicio', 'agenda', 'financeiro', 'conteudos']; o.plus = 'escolher'; o.home = 'inicio';
    if (CLI) { o.tabs = ['financeiro', 'lancamentos', 'documentos', 'investimentos']; o.plus = LEITURA ? 'nenhum' : 'lancamento'; }
    o.cantos = 'redondo'; o.densidade = 'normal'; o.menu = 'claro';
    o.modulos = MOD_ALL.map(function (m) { return m.k; }); o.ocultos = [];
    o.fundo = FUNDO_ANTIGO[o.fundo] || (/^#[0-9a-f]{6}$/i.test(o.fundo || '') ? o.fundo : '#FBF6F8');
    o.fonte = String(tamTexto(o.fonte));
    return o;
  }
  /** Na página de Configurações, mostra a prévia do que está sendo editado. */
  function uiCfg() {
    if (UI.draftKey === 'cfg' && UI.draft && UI.draft.ui) return UI.draft.ui;
    return normUI(S.settings && S.settings.ui);
  }
  function applyUI(u) {
    u = u || uiCfg();
    var h = document.documentElement;
    h.setAttribute('data-cantos', 'redondo'); h.setAttribute('data-menu', 'claro'); h.removeAttribute('data-fundo'); h.removeAttribute('data-fs'); h.removeAttribute('data-dens');
    applyTam(u.fonte); applyFonte(u.letra); applyFundo(u.fundo);
    MODULOS.length = 0;
    u.modulos.forEach(function (k) { var m = MOD_ALL.filter(function (x) { return x.k === k; })[0]; if (m && u.ocultos.indexOf(k) < 0) MODULOS.push(m); });
  }
  function refreshShell() {
    applyUI();
    var r = UI.route || parseHash();
    var active = navAtivo(r);
    if ($('.sidebar')) $('.sidebar').innerHTML = sidebarHTML(active);
    if ($('.tabbar')) $('.tabbar').innerHTML = tabbarHTML(active);
  }
  window.addEventListener('hashchange', function () { if (UI.draftKey !== 'cfg') applyUI(); });

  function plusTab() {
    var p = uiCfg().plus;
    var inner = '<span class="plus">' + icon('plus') + '</span>';
    if (p === 'conteudo') return '<a class="tab tab-plus" href="#/conteudo/novo" aria-label="Novo conteúdo">' + inner + '</a>';
    if (p === 'lancamento') return '<button class="tab tab-plus" data-act="fin-new" aria-label="Novo lançamento">' + inner + '</button>';
    return '<button class="tab tab-plus" data-act="plus-menu" aria-label="Criar">' + inner + '</button>';
  }
  ACT['plus-menu'] = function () {
    var it = function (act, href, ico, t, d) {
      return (href ? '<a class="row" href="' + href + '" data-act="close-sheet-nav">' : '<div class="row" data-act="' + act + '">') + '<span class="module-ico">' + icon(ico) + '</span><div class="grow"><div class="title">' + t + '</div><div class="tiny muted">' + d + '</div></div>' + (href ? '</a>' : '</div>');
    };
    openSheet('Criar', '<div class="list">' + it('', '#/conteudo/novo', 'zap', 'Novo conteúdo', 'Ideia, roteiro ou post') +
      it('plus-lanc', '', 'money', 'Novo lançamento', 'Receita, despesa, investimento…') + it('plus-imp', '', 'upload', 'Importar extrato', 'Arquivo OFX ou CSV do banco') + '</div>');
  };
  ACT['plus-lanc'] = function () { closeSheet(); ACT['fin-new'](); };
  ACT['plus-imp'] = function () { closeSheet(); ACT['fin-import'](); };

  /* ------------------------------------------------------------------ */
  /* Início em blocos                                                     */
  /* ------------------------------------------------------------------ */

  /** Título de cartão que leva para a tela dele: tocar no título abre. */
  function titIr(t, href) { return '<h2><a class="tit-ir" href="' + esc(href) + '">' + esc(t) + icon('next') + '</a></h2>'; }
  function blk(title, link, inner) {
    var m = /^<a class="btn btn-sm btn-ghost" href="([^"]+)">(?!Conectar)/.exec(link || '');
    return '<section class="card"><div class="card-head">' + (m ? titIr(title, m[1].replace(/&amp;/g, '&')) : '<h2>' + esc(title) + '</h2>' + (link || '')) + '</div>' + inner + '</section>';
  }
  var BLOCO_HTML = {
    atalhos: function () {
      var a = function (attr, ico, t) { return '<' + (attr.indexOf('href') === 0 ? 'a ' : 'button ') + attr + ' class="shortcut">' + icon(ico) + '<span>' + t + '</span></' + (attr.indexOf('href') === 0 ? 'a' : 'button') + '>'; };
      return { wide: true, html: '<div class="shortcuts">' + a('href="#/conteudo/novo"', 'zap', 'Novo conteúdo') + a('data-act="fin-new" data-t="receita"', 'plus', 'Nova receita') + a('data-act="fin-new" data-t="despesa"', 'money', 'Nova despesa') +
        a('data-act="fin-import"', 'upload', 'Importar extrato') + a('href="#/agenda"', 'calendar', 'Agenda') + a('href="#/lancamentos"', 'list', 'Lançamentos') + '</div>' };
    },
    hoje: function () {
      var hI = todayISO();
      // atrasados (o de hoje já aparece na lista da agenda)
      var html = pendResultados().filter(function (c) { return iso(addDays(parseISO(c.postado_em || c.data_planejada), 7)) < hI; }).slice(0, 3).map(function (c) {
        return '<a class="row" href="#/conteudo/' + c.id + '?tab=result"><div class="date-badge"><b>7</b><span>dias</span></div><div class="grow"><div class="title">Registrar resultados: ' + esc(c.titulo) + '</div><div class="tiny muted">Postado em ' + fmtDate(c.postado_em || c.data_planejada) + '</div></div></a>';
      }).join('') + gDay(hI).map(gEventRow).join('') +
        // sem Google conectado, mostra os posts do dia (só Pronto e Postado, como na agenda)
        (gOn() ? '' : S.conteudos.filter(function (c) { return c.data_planejada === hI && (c.etapa === 'Pronto' || c.etapa === 'Postado'); }).map(contentRow).join(''));
      return { html: blk('Hoje', '<a class="btn btn-sm btn-ghost" href="#/agenda">' + (gOn() ? 'Ver agenda' : 'Conectar Google Agenda') + '</a>', html ? '<div class="list">' + html + '</div>' : '<div class="empty" style="padding:18px"><p>Nada marcado para hoje </p></div>') };
    },
    tarefas: function () { return { wide: true, html: tarefasResumo() }; },
    prazos: function () {
      var hoje = new Date(new Date().toDateString());
      var prazos = S.datas.map(function (d) { return { d: d, w: nextOccurrence(d, hoje) }; }).filter(function (x) { return isFiscal(x.d) && x.w && daysBetween(hoje, x.w) <= 15; }).sort(function (a, b) { return a.w - b.w; });
      return { html: blk('Próximos prazos fiscais', '<a class="btn btn-sm btn-ghost" href="#/agenda">Agenda</a>', prazos.length ? '<div class="list">' + prazos.map(function (x) {
        var dd = daysBetween(hoje, x.w);
        return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + x.w.getDate() + '</b><span>' + MES_CURTO[x.w.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(x.d.titulo) + '</div><div class="tiny muted">' + (dd === 0 ? 'Hoje' : dd === 1 ? 'Amanhã' : 'Em ' + dd + ' dias') + ' · ' + esc(trunc(x.d.descricao, 90)) + '</div></div></div>';
      }).join('') + '</div>' : '<p class="muted small">Nenhum prazo nos próximos 15 dias.</p>') };
    },
    financeiro: function () {
      var k = ym(new Date()), t = finTotals([k]), f = finCfg();
      if (!lancs().length) return { wide: true, html: blk('Financeiro do mês', '', '<p class="small muted">Nenhum lançamento ainda.</p><div class="btn-row"><button class="btn btn-sm btn-primary" data-act="fin-new">' + icon('plus') + 'Lançar</button><button class="btn btn-sm" data-act="fin-import">' + icon('upload') + 'Importar extrato</button></div>') };
      var meta = num(f.meta);
      return { wide: true, html: blk('Financeiro de ' + MESES[new Date().getMonth()], '<a class="btn btn-sm btn-ghost" href="#/financeiro">Abrir painel</a>', '<div class="ind-grid">' +
        indic('Receitas', brl(t.receita), meta ? fmtPct(pct(t.receita, meta)) + ' da meta' : (t.aReceber ? brl(t.aReceber, true) + ' a receber' : 'no mês')) +
        indic('Despesas', brl(t.despesa), t.aPagar ? brl(t.aPagar, true) + ' a pagar' : 'fixas ' + brl(t.fixa, true)) +
        indic(t.lucro >= 0 ? 'Lucro' : 'Prejuízo', brl(t.lucro), 'margem ' + fmtPct(t.margem)) +
        indic('Saldo em caixa', brl(saldoAte(todayISO())), 'pago e recebido até hoje') +
        (t.aporte ? indic('Aportes', brl(t.aporte), 'entrou do sócio') : '') + (t.retirada ? indic('Retiradas', brl(t.retirada), 'saiu para o sócio') : '') + (t.investimento ? indic('Investimentos', brl(t.investimento), 'pago no mês') : '') + '</div>' +
        (meta ? '<div class="progress"><span style="width:' + Math.min(100, pct(t.receita, meta)) + '%"></span></div>' : '')) };
    },
    contas: function () {
      var hoje = todayISO(), in7 = iso(addDays(new Date(), 7));
      var list = lancs().filter(function (l) { return isPend(l) && l.data && l.data <= in7; }).sort(function (a, b) { return a.data < b.data ? -1 : 1; });
      return { html: blk('Contas a pagar e a receber', '<a class="btn btn-sm btn-ghost" href="#/lancamentos?status=pendente">Ver todas</a>', list.length ? '<div class="list">' + list.slice(0, 6).map(lancRow).join('') + '</div>' + (list.length > 6 ? '<p class="tiny muted">+ ' + (list.length - 6) + ' outras</p>' : '') : '<p class="muted small">Nada vencido nem vencendo nos próximos 7 dias. </p>') };
    },
    marketing: function () {
      var hoje = new Date(new Date().toDateString());
      var ws = iso(weekStart(hoje)), we = iso(addDays(weekStart(hoje), 6)), C = S.conteudos, meta = +S.settings.meta_semanal || 3;
      var semana = C.filter(function (c) { return c.data_planejada >= ws && c.data_planejada <= we; }).length;
      return { html: blk('Marketing da semana', '<a class="btn btn-sm btn-ghost" href="#/conteudos">Conteúdos</a>', '<div class="module-stats" style="margin-top:0"><div><b>' + semana + '<small>/' + meta + '</small></b><span>nesta semana</span></div><div><b>' + C.filter(function (c) { return emProducao(c); }).length + '</b><span>em produção</span></div><div><b>' + C.filter(ehIdeia).length + '</b><span>ideias</span></div></div>' +
        '<div class="progress"><span style="width:' + Math.min(100, pct(semana, meta)) + '%"></span></div>') };
    },
    posts: function () {
      var hI = todayISO();
      var list = S.conteudos.filter(function (c) { return c.data_planejada && c.data_planejada >= hI && c.etapa !== 'Postado'; }).sort(function (a, b) { return a.data_planejada < b.data_planejada ? -1 : 1; }).slice(0, 5);
      return { html: blk('Próximos posts', '<a class="btn btn-sm btn-ghost" href="#/conteudos?v=calendario">Calendário</a>', list.length ? '<div class="list">' + list.map(contentRow).join('') + '</div>' : '<p class="muted small">Nenhum post com data marcada.</p>') };
    },
    grafico: function () {
      var months = ymRange(ymAdd(ym(new Date()), -5), ym(new Date())), tr = months.map(function (k) { return finTotals([k]); });
      return { html: chartBox('home-recdesp', 'Receitas × despesas', 'Últimos 6 meses', legendItem('s1', 'Receitas') + legendItem('s2', 'Despesas'), function (el) {
        drawGrouped(el, months, [{ cls: 's1', label: 'Receitas', values: tr.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tr.map(function (x) { return x.despesa; }) }]);
      }, { h: 200 }) };
    },
    reunioes: function () {
      if (!S.calendly && !UI._calLoading) {
        UI._calLoading = true;
        api('GET', 'calendly').then(function (r) { S.calendly = r; UI._calLoading = false; if (UI.route && UI.route.name === 'inicio') renderView(); }, function () { UI._calLoading = false; S.calendly = { token: false, eventos: [] }; });
      }
      var ev = S.calendly;
      var inner = !ev ? '<p class="muted small">Carregando…</p>' : !ev.token ? '<p class="small muted">Conecte o Calendly em <a href="#/config?s=comercial">Configurações → Comercial</a> para ver aqui quem marcou.</p>' :
        !arr(ev.eventos).length ? '<p class="muted small">Nenhuma reunião marcada.</p>' : '<div class="list">' + ev.eventos.slice(0, 4).map(function (e) {
          var d = parseISO(e.data);
          return '<div class="row" style="cursor:default"><div class="date-badge"><b>' + d.getDate() + '</b><span>' + MES_CURTO[d.getMonth()] + '</span></div><div class="grow"><div class="title">' + esc(e.inicio + ' · ' + e.nome) + '</div><div class="tiny muted">' + esc(arr(e.quem).map(function (q) { return q.nome; }).join(', ')) + '</div></div></div>';
        }).join('') + '</div>';
      return { html: blk('Próximas reuniões', '<a class="btn btn-sm btn-ghost" href="#/agendamentos">Abrir</a>', inner) };
    },
    leads: function () {
      if (!RCG.crm) return { html: '' };
      if (!UI.leadsHome && !UI._leadsLoad) {
        UI._leadsLoad = true;
        fetch(RCG.crm.config.rest + 'leads', { credentials: 'same-origin', headers: { 'X-WP-Nonce': RCG.crm.config.nonce } }).then(function (r) { return r.json(); }).then(function (list) {
          UI.leadsHome = Array.isArray(list) ? list : []; UI._leadsLoad = false;
          if (UI.route && UI.route.name === 'inicio') renderView();
        }, function () { UI._leadsLoad = false; UI.leadsHome = []; });
      }
      var ORIG = { site: 'Site', indicacao: 'Indicação', prospeccao: 'Prospecção ativa', instagram: 'Bio do Instagram', google: 'Google' };
      var l = (UI.leadsHome || []).slice().sort(function (a, b) { return String(b.created_at).localeCompare(String(a.created_at)); }).slice(0, 5);
      return { html: blk('Leads novos', '<a class="btn btn-sm btn-ghost" href="#/crm">Ver todos</a>', !UI.leadsHome ? '<p class="muted small">Carregando…</p>' : l.length ? '<div class="list">' + l.map(function (x) {
        return '<a class="row" href="#/crm"><div class="grow"><div class="title">' + esc(x.trade_name || x.company) + '</div><div class="tiny muted">' + esc([x.contact_name, x.phone, x.email].filter(Boolean).join(' · ')) + '</div></div>' +
          chip(ORIG[x.source] || 'Outro', x.source === 'site' ? 'blue' : x.source === 'instagram' ? 'pink' : x.source === 'google' ? 'green' : 'gray') + '</a>';
      }).join('') + '</div>' : '<p class="muted small">Nenhum lead ainda.</p>') };
    }
  };

  VIEWS.inicio = function () {
    var u = uiCfg();
    var hoje = new Date();
    var nome = CFG.userName ? ', ' + CFG.userName : '';
    var BLOCO_MOD = { hoje: 'agenda', tarefas: 'tarefas', leads: 'crm', financeiro: 'financeiro', contas: 'financeiro', grafico: 'financeiro', prazos: 'agenda', marketing: 'marketing', posts: 'marketing', reunioes: 'agendamentos' };
    var blocks = u.blocos.filter(function (k) { return u.blocos_off.indexOf(k) < 0 && BLOCO_HTML[k] && (!BLOCO_MOD[k] || podeVer(BLOCO_MOD[k])); }).map(function (k) {
      var b = BLOCO_HTML[k]();
      return '<div class="hb' + (b.wide ? ' hb-wide' : '') + '" data-b="' + k + '">' + b.html + '</div>';
    }).join('');
    var body = '<div class="hero"><div><h2>' + esc(NOMES.saudacao) + esc(nome) + '!</h2><p>' + esc(DIAS[hoje.getDay()]) + ', ' + hoje.getDate() + ' de ' + MESES[hoje.getMonth()] + '</p></div>' + '</div>' +
      (blocks ? '<div class="home-grid section">' + blocks + '</div>' : '<div class="empty card section"><p>Todos os blocos estão escondidos. Escolha o que mostrar em <a href="#/config?s=inicio">Configurações</a>.</p></div>');
    return { title: 'Início', body: body, mount: mountCharts };
  };

  /* ------------------------------------------------------------------ */
  /* Seções da página Configurações                                       */
  /* ------------------------------------------------------------------ */
  function segUI(label, key, opts) {
    var u = UI.draft.ui;
    return '<div class="field full"><span class="field-label">' + esc(label) + '</span><div class="seg">' + opts.map(function (o) {
      return '<button type="button" aria-selected="' + (u[key] === o[0]) + '" data-act="ui-set" data-k="' + key + '" data-v="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div></div>';
  }
  // Linha de lista ordenável: marca/desmarca e, segurando, arrasta para mudar a ordem.
  function moveRow(act, i, n, label, desc, on, toggleAct) {
    return '<div class="order-row' + (on ? '' : ' off') + '" data-sort-item><label class="order-on"><input type="checkbox" data-act="' + toggleAct + '" data-i="' + i + '"' + (on ? ' checked' : '') + '><span><b>' + esc(label) + '</b>' + (desc ? '<small>' + esc(desc) + '</small>' : '') + '</span></label>' +
      '<span class="order-grip" aria-hidden="true">' + icon('menu') + '</span></div>';
  }
  function cfgInicio() {
    var u = UI.draft.ui;
    return '<div class="order-list" data-sort="ui-blk">' +
      u.blocos.map(function (k, i) { return moveRow('', i, u.blocos.length, BLOCOS[k][0], BLOCOS[k][1], u.blocos_off.indexOf(k) < 0, 'ui-blk-on'); }).join('') + '</div>';
  }
  function uiChanged() { markDirty(); refreshShell(); renderView(); }
  ACT['ui-set'] = function (el) { UI.draft.ui[el.getAttribute('data-k')] = el.getAttribute('data-v'); uiChanged(); };
  function move(list, i, d) { var j = i + d; if (j < 0 || j >= list.length) return; var x = list[i]; list[i] = list[j]; list[j] = x; }
  function toggleIn(list, k) { var i = list.indexOf(k); if (i >= 0) list.splice(i, 1); else list.push(k); }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.getAttribute || UI.draftKey !== 'cfg' || !UI.draft || !UI.draft.ui) return;
    var a = el.getAttribute('data-act');
    if (a === 'ui-blk-on') { toggleIn(UI.draft.ui.blocos_off, UI.draft.ui.blocos[+el.getAttribute('data-i')]); uiChanged(); }
  });
  /* ================================================================== */
  /* Personalizar tudo: etapas, cores das etiquetas, nomes, listas,       */
  /* métricas, sugestões de CTA e blocos do painel financeiro             */
  /* ================================================================== */
  var DEF_NOMES = {
    subtitulo: 'Gestão da empresa', saudacao: 'Olá',
    inicio: 'Início', agenda: 'Agenda',
    'm:marketing': 'Marketing', marketing: 'Visão geral', conteudos: 'Conteúdos', biblioteca: 'Biblioteca',
    'm:financeiro': 'Financeiro', financeiro: 'Painel financeiro', lancamentos: 'Lançamentos', aportes: 'Aportes e retiradas', investimentos: 'Investimentos',
    'm:comercial': 'Comercial', crm: 'CRM', agendamentos: 'Reuniões', script: 'Script',
    'm:escritorio': 'Setores', tarefas: 'Central de tarefas',
    'processos/fiscal': 'Fiscal e Tributário', 'processos/dp': 'Departamento Pessoal', 'processos/contabil': 'Contábil', 'processos/societario': 'Societário', 'processos/escritorio': 'Escritório'
  };
  var NOMES = Object.assign({}, DEF_NOMES), NOMES_CUSTOM = {};
  var PAGES_DEF = clone(PAGES);
  var DEF_ETAPA_COR = Object.assign({}, ETAPA_COR), DEF_ETAPAS = ETAPAS.slice();
  var ETAPA_FIXA = { 'Ideia': 'primeira', 'Postado': 'última', 'Roteiro': 'fixa', 'Pronto': 'fixa' }; // têm automações: não podem sair
  var COR_HEX = { gray: '#58504F', pink: '#A1245C', purple: '#5B35A6', blue: '#1F5596', green: '#1D6E47', yellow: '#7A5A00', orange: '#9A4A0C', red: '#A3271F', brown: '#74492D' };
  function corOk(c) { return CORES.indexOf(c) >= 0 || isHex(c); }
  function corHex(c) { return isHex(c) ? c : (COR_HEX[c] || '#58504F'); }
  var DEF_FORMAS = FORMAS.slice(), DEF_TIPOS = TIPOS_GANCHO.slice(), DEF_CTAS = clone(CTAS), DEF_METRICAS = METRICAS.slice();
  var CORES = ['gray', 'pink', 'purple', 'blue', 'green', 'yellow', 'orange', 'red', 'brown'];
  var COR_NOME = { gray: 'Cinza', pink: 'Rosa', purple: 'Roxo', blue: 'Azul', green: 'Verde', yellow: 'Amarelo', orange: 'Laranja', red: 'Vermelho', brown: 'Marrom' };
  var COR_MAPS = { perfis: PERFIL_COR, plataformas: PLAT_COR, formatos: FORMATO_COR, linhas: LINHA_COR, objetivos: OBJ_COR, tipos_gancho: TIPO_COR };
  var DEF_COR_MAPS = {}; Object.keys(COR_MAPS).forEach(function (k) { DEF_COR_MAPS[k] = Object.assign({}, COR_MAPS[k]); });
  var FIN_BLOCOS = {
    alertas: ['Avisos', 'Contas vencidas, lançamentos sem categoria, prejuízo', true],
    kpis: ['Números principais', 'Receitas, despesas, resultado líquido e pendências', true],
    movimentos: ['Caixa, aportes, retiradas e investimentos', 'O dinheiro que mexe no caixa sem ser receita nem despesa', true],
    recdesp: ['Receitas e despesas', 'Comparativo mês a mês do ano'],
    rosca: ['Composição do período', 'Receitas, despesas e o resultado no centro'],
    clientes: ['Recebimentos por cliente', 'Quem mais traz receita'],
    fornecedores: ['Pagamentos por fornecedor', 'Para quem a empresa mais paga'],
    servicos: ['Recebimentos por categoria', 'Por tipo de serviço'],
    categorias: ['Pagamentos por categoria', 'Despesas por categoria'],
    saldo: ['Saldo em caixa', 'No fim de cada mês, com a conta do saldo'],
    contas: ['Contas a receber e a pagar', 'Em aberto e próximos 7 dias'],
    dre: ['DRE simplificada', 'Do faturamento ao resultado'],
    composicao: ['Despesas fixas e variáveis', 'Quanto é fixo e quanto varia'],
    lucro: ['Lucro mês a mês', 'Receitas menos despesas'],
    indicadores: ['Indicadores do período', 'Ponto de equilíbrio, ticket médio, reserva…', true]
  };
  var FIN_ORDEM = ['alertas', 'kpis', 'movimentos', 'recdesp', 'rosca', 'clientes', 'fornecedores', 'servicos', 'categorias', 'saldo', 'dre', 'contas', 'composicao', 'lucro', 'indicadores'];

  function customCfg() {
    var c = (UI.draftKey === 'cfg' && UI.draft && UI.draft.c) ? UI.draft.c : ((S.settings && S.settings.custom) || {});
    return c;
  }
  function normCustom(c) {
    c = clone(c || {});
    // o servidor devolve [] quando um grupo está vazio: precisa ser objeto, senão o que for gravado nele some
    var obj = function (x) { return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; };
    c.etapas = obj(c.etapas);
    // ordem das etapas: Ideia sempre primeira, Postado sempre última, Roteiro e Pronto não saem
    var ordem = arr(c.etapa_ordem).filter(function (k, i, a) { return k && a.indexOf(k) === i && k !== 'Ideia' && k !== 'Postado' && (DEF_ETAPAS.indexOf(k) >= 0 || c.etapas[k]); });
    if (!arr(c.etapa_ordem).length) ordem = DEF_ETAPAS.slice(1, -1);
    ['Roteiro', 'Pronto'].forEach(function (k) { if (ordem.indexOf(k) < 0) ordem.push(k); });
    c.etapa_ordem = ['Ideia'].concat(ordem, ['Postado']);
    c.etapa_ordem.forEach(function (e) { c.etapas[e] = Object.assign({ n: e, c: DEF_ETAPA_COR[e] || 'gray' }, c.etapas[e] || {}); });
    c.cores = c.cores || {};
    c.cores = obj(c.cores);
    Object.keys(COR_MAPS).forEach(function (k) { c.cores[k] = obj(c.cores[k]); });
    c.nomes = Object.assign({}, DEF_NOMES, c.nomes || {});
    if (c.nomes.agendamentos === 'Agendamentos') c.nomes.agendamentos = DEF_NOMES.agendamentos; // nome padrão antigo
    c.ctas = obj(c.ctas);
    c.metricas = arr(c.metricas).length ? c.metricas : DEF_METRICAS.map(function (m) { return { k: m[0], n: m[1] }; });
    // Painel novo (1.26): quem tinha a ordem antiga recebe a nova; dois blocos repetidos ficam desligados.
    if (arr(c.fin_blocos).indexOf('rosca') < 0) { c.fin_blocos = []; c.fin_off = arr(c.fin_off).filter(function (k) { return k !== 'composicao' && k !== 'lucro'; }).concat(['composicao', 'lucro']); }
    c.fin_blocos = arr(c.fin_blocos).filter(function (k) { return FIN_BLOCOS[k]; });
    FIN_ORDEM.forEach(function (k, i) { if (c.fin_blocos.indexOf(k) < 0) c.fin_blocos.splice(i ? c.fin_blocos.indexOf(FIN_ORDEM[i - 1]) + 1 : 0, 0, k); }); // bloco novo entra no lugar padrão
    c.fin_off = arr(c.fin_off);
    c.fin_blocos = c.fin_blocos.filter(function (k) { return !finRepete(c, k); }).concat(c.fin_blocos.filter(function (k) { return finRepete(c, k); }));
    return c;
  }
  /** Blocos que repetem outro do painel (o lucro já está em Receitas e despesas; fixas e variáveis, na DRE): só aparecem para quem deixou ligado. */
  function finRepete(c, k) { return (k === 'composicao' || k === 'lucro') && c.fin_off.indexOf(k) >= 0; }
  function applyMore() {
    var st = S.settings || {}, c = normCustom(st.custom), L = st.listas || {};
    ETAPAS.length = 0;
    c.etapa_ordem.forEach(function (e) {
      ETAPAS.push(e);
      ETAPA_NOME[e] = String(c.etapas[e].n || e).trim() || e;
      ETAPA_COR[e] = corOk(c.etapas[e].c) ? c.etapas[e].c : (DEF_ETAPA_COR[e] || 'gray');
    });
    Object.keys(COR_MAPS).forEach(function (k) {
      var m = COR_MAPS[k], cc = c.cores[k] || {};
      Object.assign(m, DEF_COR_MAPS[k]);
      Object.keys(cc).forEach(function (t) { if (corOk(cc[t])) m[t] = cc[t]; });
    });
    TIPOS_GANCHO = arr(L.tipos_gancho).length ? L.tipos_gancho.slice() : DEF_TIPOS.slice();
    TIPOS_GANCHO.forEach(function (x, i) { if (!TIPO_COR[x]) TIPO_COR[x] = CORES[(i + 1) % CORES.length]; });
    FORMAS = arr(L.formas).length ? L.formas.slice() : DEF_FORMAS.slice();
    Object.keys(CTAS).forEach(function (k) { delete CTAS[k]; });
    Object.keys(DEF_CTAS).forEach(function (k) { CTAS[k] = DEF_CTAS[k].slice(); });
    Object.keys(c.ctas).forEach(function (k) { if (arr(c.ctas[k]).length) CTAS[k] = c.ctas[k].slice(); });
    METRICAS = c.metricas.map(function (m) { return [m.k, m.n || m.k]; }).filter(function (m) { return m[0]; });
    DEF_METRICAS.forEach(function (m) { if (!METRICAS.some(function (x) { return x[0] === m[0]; })) METRICAS.push(m.slice()); });
    NOMES = Object.assign({}, DEF_NOMES);
    NOMES_CUSTOM = {};
    Object.keys(c.nomes).forEach(function (k) { var v = String(c.nomes[k] || '').trim(); if (v) { NOMES[k] = v; if (v !== DEF_NOMES[k]) NOMES_CUSTOM[k] = v; } });
    MOD_ALL.forEach(function (m) {
      m.t = NOMES['m:' + m.k] || m.t;
      m.pages.forEach(function (p) { p.t = NOMES[p.k] || p.t; });
    });
    Object.keys(PAGES).forEach(function (k) { PAGES[k][0] = NOMES_CUSTOM[k] || NOMES_CUSTOM['m:' + k] || PAGES_DEF[k][0]; });
  }

  /** Painel financeiro em blocos, na ordem escolhida. */
  function finBlocks(pieces) {
    var c = normCustom(customCfg());
    return '<div class="home-grid fin-grid">' + c.fin_blocos.filter(function (k) { return c.fin_off.indexOf(k) < 0 && pieces[k]; }).map(function (k) {
      var html = String(pieces[k]).replace(/class="card section"/g, 'class="card"').replace(/class="card fin-chart"/, 'class="card fin-chart"');
      return '<div class="hb' + (FIN_BLOCOS[k][2] ? ' hb-wide' : '') + '" data-b="' + k + '">' + html + '</div>';
    }).join('') + '</div>';
  }

  /* ------------------------------------------------------------------ */
  /* Seções de Configurações                                              */
  /* ------------------------------------------------------------------ */
  function corBtn(act, attrs, cor) {
    return '<button type="button" class="cor-dot c-' + esc(cor || 'gray') + '" data-act="' + act + '" ' + attrs + ' title="Trocar cor (' + (COR_NOME[cor] || 'cor') + ')" aria-label="Trocar cor"></button>';
  }
  function nextCor(cor) { return CORES[(CORES.indexOf(cor) + 1) % CORES.length]; }
  function cfgEtapas() {
    var c = UI.draft.c, o = c.etapa_ordem;
    return '<p class="small muted"><b>Ideia</b> é sempre a primeira e <b>Postado</b> a última. <b>Roteiro</b> e <b>Pronto</b> não saem porque têm automações. Os posts de uma etapa excluída vão para a etapa anterior.</p><div class="etapa-ed" data-sort="etapas">' +
      o.map(function (e, i) {
        var fixo = e === 'Ideia' || e === 'Postado';
        return '<div class="etapa-row"' + (fixo ? '' : ' data-sort-item') + '><span class="tiny muted etapa-n">' + (i + 1) + '</span>' +
          '<input type="color" class="cor-pick" value="' + corHex(c.etapas[e].c) + '" data-etapa-cor="' + esc(e) + '" aria-label="Cor da etapa">' +
          '<input type="text" data-bind="c.etapas.' + esc(e) + '.n" value="' + esc(c.etapas[e].n) + '" aria-label="Nome da etapa" maxlength="30">' +
          '<span class="etapa-acoes">' + (fixo ? '' : '<span class="order-grip" aria-hidden="true">' + icon('menu') + '</span>') +
          (ETAPA_FIXA[e] ? '<span class="btn-icon btn-sm" title="Não pode ser excluída"></span>' : '<button type="button" class="btn btn-ghost btn-icon btn-sm" data-act="c-etapa-del" data-e="' + esc(e) + '" aria-label="Excluir">' + icon('trash') + '</button>') + '</span></div>';
      }).join('') + '</div><div class="tag-add" style="margin-top:10px"><input type="text" id="etapa-nova" placeholder="Nova etapa (ex.: Aprovação)" maxlength="30"><button type="button" class="btn btn-sm" data-act="c-etapa-add">' + icon('plus') + 'Adicionar</button></div>';
  }
  ACT['c-etapa-del'] = function (el) {
    var e = el.getAttribute('data-e'), o = UI.draft.c.etapa_ordem;
    var n = S.conteudos.filter(function (c) { return c.etapa === e; }).length;
    if (!confirm('Excluir a etapa “' + UI.draft.c.etapas[e].n + '”?' + (n ? ' ' + n + ' post(s) vão para a etapa anterior.' : ''))) return;
    o.splice(o.indexOf(e), 1); markDirty(); renderView();
  };
  ACT['c-etapa-add'] = function () {
    var nome = String(($('#etapa-nova') || {}).value || '').trim().slice(0, 30);
    if (!nome) { toast('Escreva o nome da etapa.', true); return; }
    var c = UI.draft.c, k = 'e-' + slugify(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24);
    if (c.etapa_ordem.indexOf(k) >= 0 || k === 'e-') k += '-' + Date.now().toString(36).slice(-4);
    c.etapas[k] = { n: nome, c: '#5B35A6' };
    c.etapa_ordem.splice(c.etapa_ordem.length - 1, 0, k); // antes de Postado
    markDirty(); renderView();
  };
  document.addEventListener('input', function (e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-etapa-cor');
    if (k && UI.draft && UI.draft.c) { UI.draft.c.etapas[k].c = e.target.value; markDirty(); }
  });
  /** Etapas excluídas: os posts delas vão para a etapa anterior (na ordem antiga) que continua existindo. */
  function moverEtapasExcluidas(antes) {
    var jobs = [];
    S.conteudos.forEach(function (c) {
      if (ETAPAS.indexOf(c.etapa || 'Ideia') >= 0) return;
      var i = antes.indexOf(c.etapa), dest = 'Ideia';
      for (var j = i - 1; j >= 0; j--) { if (ETAPAS.indexOf(antes[j]) >= 0) { dest = antes[j]; break; } }
      jobs.push(function () { return api('PUT', 'conteudos/' + c.id, { etapa: dest }).then(function (s) { Object.assign(c, s); }); });
    });
    return jobs.reduce(function (p, j) { return p.then(j); }, Promise.resolve()).then(function () { return jobs.length; });
  }

  function cfgNomes() {
    var n = UI.draft.c.nomes;
    var f = function (k, label) { return '<div class="field"><label for="nm-' + k.replace(/\W/g, '') + '">' + esc(label) + '</label><input id="nm-' + k.replace(/\W/g, '') + '" type="text" maxlength="40" data-bind="c.nomes.' + k + '" value="' + esc(n[k]) + '" placeholder="' + esc(DEF_NOMES[k]) + '"></div>'; };
    var so = function (k) { return '<input type="text" maxlength="40" data-bind="c.nomes.' + k + '" value="' + esc(n[k]) + '" placeholder="' + esc(DEF_NOMES[k]) + '" aria-label="' + esc(DEF_NOMES[k]) + '" title="Nome padrão: ' + esc(DEF_NOMES[k]) + '">'; };
    // Uma linha por grupo do menu: o nome do grupo em destaque e as páginas dele, sem repetir o nome de cada uma.
    return '<div class="form-grid">' + f('subtitulo', 'Texto abaixo da marca') + f('saudacao', 'Saudação no Início') + '</div>' +
      '<div class="nomes-g"><div class="nomes-p">' + so('inicio') + so('agenda') + '</div></div>' +
      MOD_ALL.filter(function (m) { return DEF_NOMES['m:' + m.k]; }).map(function (m) {
        return '<div class="nomes-g"><div class="field">' + so('m:' + m.k) + '</div><div class="nomes-p">' + m.pages.filter(function (p) { return DEF_NOMES[p.k]; }).map(function (p) { return so(p.k); }).join('') + '</div></div>';
      }).join('') +
      '<button class="btn btn-sm" data-act="c-nomes-reset" style="margin-top:14px">Voltar aos nomes padrão</button>';
  }
  ACT['c-nomes-reset'] = function () { UI.draft.c.nomes = Object.assign({}, DEF_NOMES); markDirty(); renderView(); };

  function cfgMetricas() {
    var ms = UI.draft.c.metricas;
    var core = DEF_METRICAS.map(function (m) { return m[0]; });
    return '<div class="etapa-ed">' +
      ms.map(function (m, i) {
        return '<div class="etapa-row"><input type="text" data-bind="c.metricas.' + i + '.n" value="' + esc(m.n) + '" maxlength="40" aria-label="Nome da métrica">' +
          (core.indexOf(m.k) < 0 ? '<button type="button" class="btn btn-sm btn-ghost btn-icon" data-act="c-met-del" data-i="' + i + '" aria-label="Remover">' + icon('x') + '</button>' : '') + '</div>';
      }).join('') + '</div><div class="tag-add" style="margin-top:8px"><input type="text" id="met-new" placeholder="Nova métrica (ex.: Alcance)"><button type="button" class="btn btn-sm" data-act="c-met-add">' + icon('plus') + 'Adicionar</button></div>';
  }
  ACT['c-met-add'] = function () {
    var i = $('#met-new'), v = String(i && i.value || '').trim().slice(0, 40);
    if (!v) { toast('Escreva o nome da métrica.', true); return; }
    var k = slugify(v).replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 30) || 'm' + Date.now();
    if (UI.draft.c.metricas.some(function (m) { return m.k === k; })) { toast('Já existe.', true); return; }
    UI.draft.c.metricas.push({ k: k, n: v }); markDirty(); renderView();
  };
  ACT['c-met-del'] = function (el) { if (!confirm('Remover esta métrica? Os números já anotados ficam guardados.')) return; UI.draft.c.metricas.splice(+el.getAttribute('data-i'), 1); markDirty(); renderView(); };

  function cfgFinBlocos() {
    var c = UI.draft.c;
    return '<div class="order-list" data-sort="c-fin">' +
      c.fin_blocos.map(function (k, i) { return finRepete(c, k) ? '' : moveRow('c-fin-move', i, c.fin_blocos.length, FIN_BLOCOS[k][0], FIN_BLOCOS[k][1], c.fin_off.indexOf(k) < 0, 'c-fin-on'); }).join('') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.getAttribute && el.getAttribute('data-act') === 'c-fin-on' && UI.draft && UI.draft.c) {
      toggleIn(UI.draft.c.fin_off, UI.draft.c.fin_blocos[+el.getAttribute('data-i')]); markDirty(); renderView();
    }
  });

  /* ------------------------------------------------------------------ */
  /* Voltar das Configurações para onde estava                           */
  /* ------------------------------------------------------------------ */

  function cfgBackBar(r) {
    var b = r.q.back;
    if (!b || b.indexOf('#/') !== 0) return '';
    return '<div class="cfg-back"><button class="btn btn-sm" data-act="cfg-back">' + icon('back') + 'Voltar para onde eu estava</button><span class="tiny muted">As mudanças salvas já valem lá.</span></div>';
  }
  ACT['cfg-back'] = function () {
    var b = UI.route.q.back;
    if (UI.dirty) {
      if (!confirm('Salvar as alterações antes de voltar?')) { UI.dirty = false; go(b); return; }
      UI._afterSave = b; var sb = $('[data-act=save-cfg]'); if (sb) ACT['save-cfg'](sb); return;
    }
    go(b);
  };
  /* ================================================================== */
  /* Links: tudo que é link abre fora do app                              */
  /* ================================================================== */
  var URL_RE = /\bhttps?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g;
  /** Texto com os links clicáveis (o texto continua escapado). */
  function linkify(s) {
    return esc(s).replace(/https?:\/\/[^\s<]+[^\s<.,;:!?)\]]/g, function (u) { return '<a href="' + u + '" target="_blank" rel="noopener">' + u + '</a>'; });
  }
  /** Embaixo de um campo: botão para abrir o link (ou os links escritos no texto). */
  function fieldLinks(type, v) {
    var s = String(v == null ? '' : v);
    var links = type === 'url' ? (/^https?:\/\//.test(s.trim()) ? [s.trim()] : []) : (s.match(URL_RE) || []);
    links = links.filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6);
    if (!links.length) return '';
    return '<div class="field-links">' + links.map(function (u) {
      return '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + icon('ext') + esc(trunc(u.replace(/^https?:\/\/(www\.)?/, ''), 48)) + '</a>';
    }).join('') + '</div>';
  }
  // Qualquer link para outro site abre fora do app (no iPhone, abre no Safari).
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || e.defaultPrevented || a.hasAttribute('download')) return;
    var href = a.getAttribute('href');
    if (!/^https?:\/\//i.test(href)) return;
    try { if (new URL(href).origin === location.origin && !a.hasAttribute('target')) return; } catch (err) { return; }
    e.preventDefault();
    window.open(href, '_blank', 'noopener');
  });

  /* ================================================================== */
  /* Biblioteca > Arquivos: pastas, fotos e documentos                    */
  /* ================================================================== */
  UI.arq = { pasta: 0 };
  function arqPasta(id) { return id ? byId(S.arquivos, id) : null; }
  function arqFilhos(id) { return S.arquivos.filter(function (a) { return (+a.pasta || 0) === (+id || 0); }); }
  function arqCaminho(id) { var out = [], p = arqPasta(id), n = 0; while (p && n++ < 20) { out.unshift(p); p = arqPasta(p.pasta); } return out; }
  function refsNa(id) { return S.referencias.filter(function (x) { return (+x.pasta || 0) === (+id || 0); }); }
  function arqEhImagem(a) { return /^image\/(jpeg|png|webp|gif)/.test((arr(a.anexos)[0] || {}).tipo || ''); }

  /** Fotos e documentos da pasta, embaixo das notas. */
  function arqLista(cur) {
    var itens = arqFilhos(cur).filter(function (a) { return a.tipo !== 'pasta'; }).sort(function (a, b) { return String(a.titulo).localeCompare(String(b.titulo), 'pt-BR'); });
    return itens.length ? '<div class="arq-grid">' + itens.map(function (a) {
      var f = arr(a.anexos)[0], tam = f && f.tam ? (f.tam > 1048576 ? (f.tam / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.ceil(f.tam / 1024) + ' KB') : '';
      var thumb = arqEhImagem(a) ? '<img src="' + esc(anexoUrl(f)) + '" alt="" loading="lazy">' : '<span class="arq-ico">' + icon('file') + '<b>' + esc(((f && f.id) || '').split('.').pop().toUpperCase().slice(0, 4)) + '</b></span>';
      return '<div class="arq-item" data-ent="arquivos" data-nota="' + a.id + '"><a class="arq-open" draggable="false" ' + (f ? 'href="' + esc(anexoUrl(f)) + '" target="_blank" rel="noopener"' : '') + '><span class="arq-thumb">' + thumb + '</span><span class="arq-nome">' + esc(a.titulo) + '</span><span class="tiny muted">' + tam + '</span></a>' +
        '<button type="button" class="btn btn-ghost btn-icon btn-sm arq-mais" data-act="arq-menu" data-id="' + a.id + '" aria-label="Opções">' + icon('dots') + '</button></div>';
    }).join('') + '</div>' : '';
  }
  ACT['arq-pasta'] = function () {
    nbGuarda();
    nbPedeNome('Nova pasta', '', function (n) { return saveItem('arquivos', { titulo: n, tipo: 'pasta', pasta: UI.arq.pasta, anexos: [], cor: NB_CORES[refPastas(UI.arq.pasta).length % NB_CORES.length] }).then(function (s) { UI.nb.ver = s.id; UI.nb.busca = ''; renderView(); }); });
  };
  /** Pastas para onde dá para mover (não pode ser ela mesma nem uma pasta de dentro dela). */
  function arqDestinos(item) {
    var bloqueadas = {};
    (function marca(id) { bloqueadas[id] = 1; arqFilhos(id).forEach(function (c) { if (c.tipo === 'pasta') marca(c.id); }); })(item.tipo === 'pasta' ? item.id : -1);
    return S.arquivos.filter(function (a) { return a.tipo === 'pasta' && !bloqueadas[a.id]; });
  }
  ACT['arq-menu'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    if (!a) return;
    var nomeCaminho = function (p) { return arqCaminho(p.id).map(function (x) { return x.titulo; }).join(' / '); };
    var body = '<div class="form-grid"><div class="field full"><label for="arq-nome">Nome</label><input id="arq-nome" type="text" value="' + esc(a.titulo) + '"></div>' +
      '<div class="field full"><label for="arq-dest">Pasta</label><select id="arq-dest"><option value="0">Referências (início)</option>' + arqDestinos(a).map(function (p) {
        return '<option value="' + p.id + '"' + (+a.pasta === p.id ? ' selected' : '') + '>' + esc(nomeCaminho(p)) + '</option>';
      }).join('') + '</select></div>' + (a.tipo === 'pasta' ? nbCores(refCor(a)) : '') + '</div>' +
      (a.tipo !== 'pasta' && arr(a.anexos)[0] ? '<div class="btn-row" style="margin-top:12px"><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0])) + '" target="_blank" rel="noopener">' + icon('ext') + 'Abrir</a><a class="btn btn-sm" href="' + esc(anexoUrl(a.anexos[0], true)) + '" download>' + icon('download') + 'Baixar</a></div>' : '');
    openSheet(a.tipo === 'pasta' ? 'Pasta' : 'Arquivo', body, '<button class="btn btn-danger" data-act="arq-del" data-id="' + a.id + '" style="margin-right:auto">Excluir</button><button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="arq-salvar" data-id="' + a.id + '">Salvar</button>');
  };
  ACT['arq-salvar'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    var nome = String(($('#arq-nome') || {}).value || '').trim();
    if (!a || !nome) { toast('Dê um nome.', true); return; }
    saveItem('arquivos', Object.assign({}, a, { titulo: nome.slice(0, 120), pasta: +($('#arq-dest') || {}).value || 0 }, a.tipo === 'pasta' && NB.cor ? { cor: NB.cor } : {})).then(function () { closeSheet(); renderView(); }, fail);
  };
  ACT['arq-del'] = function (el) {
    var a = byId(S.arquivos, el.getAttribute('data-id'));
    if (!a) return;
    var todos = [], links = [];
    (function junta(x) { links = links.concat(refsNa(x.id)); arqFilhos(x.id).forEach(function (c) { if (c.tipo === 'pasta') junta(c); todos.push(c); }); })(a);
    if (a.tipo !== 'pasta') links = [];
    if (!confirm(a.tipo === 'pasta' ? 'Excluir a pasta “' + a.titulo + '”' + (todos.length + links.length ? ' e tudo o que tem dentro (' + (todos.length + links.length) + ' item(ns))' : '') + '?' : 'Excluir “' + a.titulo + '”?')) return;
    todos.push(a); // filhos primeiro, a pasta por último
    links.reduce(function (p, x) { return p.then(function () { return deleteItem('referencias', x.id); }); }, Promise.resolve())
      .then(function () { return todos.reduce(function (p, x) { return p.then(function () { return deleteItem('arquivos', x.id); }); }, Promise.resolve()); })
      .then(function () { closeSheet(); toast('Excluído.'); if (a.tipo === 'pasta' && UI.arq.pasta === a.id) go(refHref(+a.pasta || 0)); else renderView(); }, fail);
  };


  /* Segurar uma nota (ou arquivo) e soltar em cima de uma pasta, na coluna dela ou no nome da pasta de cima, muda de lugar. */
  (function () {
    var st = null, solta = false;
    function alvo(x, y) { var e = document.elementFromPoint(x, y); return e && e.closest('.nb-lista [data-pasta]'); }
    function pega() {
      var r = st.el.getBoundingClientRect(), g = st.g = st.el.cloneNode(true); st.on = true; g.className += ' nb-voa'; g.style.width = r.width + 'px'; document.body.appendChild(g);
      st.el.classList.add('nb-pego'); $('.nb-lista').classList.add('nb-solta'); if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* ok */ } anda(st.x, st.y);
    }
    function anda(x, y) {
      st.g.style.transform = 'translate(' + (x - 40) + 'px,' + (y - 24) + 'px)';
      var a = alvo(x, y); if (a !== st.a) { if (st.a) st.a.classList.remove('nb-cai'); st.a = a; if (a) a.classList.add('nb-cai'); }
      var b = $('.nb-quadro'); if (b) { var bx = b.getBoundingClientRect(); if (x < bx.left + 40) b.scrollLeft -= 14; else if (x > Math.min(bx.right, window.innerWidth) - 40) b.scrollLeft += 14; }
      if (y < 90) window.scrollBy(0, -8); else if (y > window.innerHeight - 90) window.scrollBy(0, 8);
    }
    function fim(vale) {
      if (!st) return; clearTimeout(st.t); var s = st; st = null; if (!s.on) return;
      s.g.remove(); s.el.classList.remove('nb-pego'); var l = $('.nb-lista'); if (l) l.classList.remove('nb-solta'); if (s.a) s.a.classList.remove('nb-cai');
      solta = true; setTimeout(function () { solta = false; }, 350);
      if (!vale || !s.a) return;
      var ent = s.el.getAttribute('data-ent'), it = byId(S[ent], s.el.getAttribute('data-nota')), v = s.a.getAttribute('data-pasta'), k = { paginas: 'pai', modelos: 'category' }[ent] || 'pasta', d = {}; if (!it) return;
      nbGuarda(); d[k] = k === 'pasta' ? +v : v; if (String(it[k] || (k === 'pasta' ? 0 : '')) === String(d[k])) return;
      entPut(ent, it.id, d).then(function (n) { Object.assign(it, n); toast('Movido.'); renderView(); }, fail);
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.nb-lista .nb-it[data-ent], .nb-lista .arq-item'); if (!el || e.button > 0 || e.target.closest('button') || !$('.nb-lista [data-pasta]')) return;
      st = { el: el, x: e.clientX, y: e.clientY, toque: e.pointerType !== 'mouse' }; if (st.toque) st.t = setTimeout(pega, 380);
    });
    document.addEventListener('pointermove', function (e) {
      if (!st) return; if (st.on) { anda(e.clientX, e.clientY); return; }
      var m = Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y); if (st.toque) { if (m > 10) fim(false); } else if (m > 6) pega();
    });
    document.addEventListener('touchmove', function (e) { if (st && st.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', function () { fim(true); }); document.addEventListener('pointercancel', function () { fim(false); });
    document.addEventListener('contextmenu', function (e) { if (st) e.preventDefault(); });
    document.addEventListener('click', function (e) { if (solta) { e.preventDefault(); e.stopPropagation(); } }, true);
  })();
  /* ================================================================== */
  /* Segurar e arrastar para mudar a ordem (como os ícones do iPhone).    */
  /* Lista: <div data-sort="chave"> com filhos [data-sort-item].         */
  /* Ao soltar chama SORT[chave](de, para, lista). Mouse: arrasta logo;   */
  /* toque: segura um instante e arrasta.                                */
  /* ================================================================== */
  function sortHandler(box) {
    var k = box.getAttribute('data-sort');
    return SORT[k] || (k.indexOf('tab:') === 0 && SORT['tab:*']) || (k.indexOf('ctl:') === 0 && SORT['ctl:*']) || (k.indexOf('tag:') === 0 && SORT['tag:*']);
  }
  (function () {
    var st = null, ignoraClique = false;
    function itens(box) { return [].filter.call(box.children, function (c) { return c.hasAttribute('data-sort-item'); }); }
    function comecar() {
      st.ativo = true;
      st.box.classList.add('sort-ativo'); st.el.classList.add('sort-pegou'); document.body.classList.add('sorting');
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* sem vibração */ }
    }
    function fim(cancelado) {
      if (!st) return;
      clearTimeout(st.t);
      if (st.ativo) {
        st.box.classList.remove('sort-ativo'); st.el.classList.remove('sort-pegou'); document.body.classList.remove('sorting');
        var para = itens(st.box).indexOf(st.el);
        ignoraClique = true; setTimeout(function () { ignoraClique = false; }, 350);
        var fn = sortHandler(st.box);
        if (!cancelado && para !== st.de && fn) fn(st.de, para, st.box);
        else if (para !== st.de) renderView();
      }
      st = null;
    }
    document.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('[data-sort-item]');
      if (!el || e.button > 0 || e.target.closest('input, select, textarea, a[href]')) return;
      var box = el.parentElement;
      if (!box || !box.hasAttribute('data-sort')) return;
      st = { el: el, box: box, de: itens(box).indexOf(el), x: e.clientX, y: e.clientY, toque: e.pointerType !== 'mouse', ativo: false, eixo: box.getAttribute('data-sort-axis') || 'y' };
      if (st.toque) st.t = setTimeout(comecar, 350);
    });
    document.addEventListener('pointermove', function (e) {
      if (!st) return;
      var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.ativo) {
        if (st.toque) { if (Math.abs(dx) > 8 || Math.abs(dy) > 8) fim(true); return; } // rolou a tela
        if (Math.abs(dx) + Math.abs(dy) < 6) return;
        comecar();
      }
      if (st.eixo === 'grade') { // campos lado a lado: troca com o que está embaixo do dedo
        var g = itens(st.box), a = g.indexOf(st.el);
        g.some(function (o, i) { var q = o.getBoundingClientRect(); if (o === st.el || e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return false; st.box.insertBefore(st.el, a > i ? o : o.nextSibling); return true; });
        return;
      }
      var x = st.eixo === 'x';
      var lista = itens(st.box), p = x ? e.clientX : e.clientY;
      for (var i = 0; i < lista.length; i++) {
        var o = lista[i]; if (o === st.el) continue;
        var r = o.getBoundingClientRect(), meio = x ? r.left + r.width / 2 : r.top + r.height / 2;
        var antes = lista.indexOf(st.el) > i;
        if (antes && p < meio) { st.box.insertBefore(st.el, o); break; }
        if (!antes && p > meio && (x ? p < r.right : p < r.bottom)) { st.box.insertBefore(st.el, o.nextSibling); break; }
      }
    });
    document.addEventListener('touchmove', function (e) { if (st && st.ativo) e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerup', function () { fim(false); });
    document.addEventListener('pointercancel', function () { fim(true); });
    document.addEventListener('click', function (e) { if (ignoraClique) { e.preventDefault(); e.stopPropagation(); } }, true);
    document.addEventListener('contextmenu', function (e) { if (st) e.preventDefault(); });
  })();
  function moverPara(list, de, para) { var x = list.splice(de, 1)[0]; list.splice(para, 0, x); return list; }
  SORT['ui-blk'] = function (de, para) { moverPara(UI.draft.ui.blocos, de, para); uiChanged(); };
  SORT['c-fin'] = function (de, para) { moverPara(UI.draft.c.fin_blocos, de, para); markDirty(); renderView(); };
  // Só as etapas do meio se arrastam (Ideia é sempre a primeira e Postado a última), por isso o +1.
  SORT['etapas'] = function (de, para) { moverPara(UI.draft.c.etapa_ordem, de + 1, para + 1); markDirty(); renderView(); };
  SORT['tab:*'] = function (de, para, box) {
    var id = box.getAttribute('data-sort').slice(4);
    tabSalvar(id, moverPara(tabCols(id, TAB_DEFS[id]), de, para), 'Ordem salva.');
  };
  SORT['ctl:*'] = function (de, para, box) {
    var setor = box.getAttribute('data-sort').slice(4);
    var cols = ctlCols(setor), ord = [].filter.call(box.children, function (c) { return c.hasAttribute('data-sort-item'); }).map(function (c) { return +c.getAttribute('data-i'); }), novo = clone(cols);
    ord.slice().sort(function (a, b) { return a - b; }).forEach(function (s, j) { novo[s] = cols[ord[j]]; });
    ctlColsSalvar(setor, novo, 'Ordem salva.');
  };

  /* ================================================================== */
  /* Seletor de cor (como o do Canva): quadro de tom, faixa de cores,    */
  /* código da cor e conta-gotas.                                        */
  /* ================================================================== */
  function hexOk(h) { return /^#[0-9a-f]{6}$/i.test(h || ''); }
  function hex2hsv(h) {
    var r = parseInt(h.slice(1, 3), 16) / 255, g = parseInt(h.slice(3, 5), 16) / 255, b = parseInt(h.slice(5, 7), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, hh = 0;
    if (d) hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: (hh * 60 + 360) % 360, s: mx ? d / mx : 0, v: mx };
  }
  function hsv2hex(h, s, v) {
    var f = function (n) { var k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); };
    return '#' + [f(5), f(3), f(1)].map(function (x) { return ('0' + Math.round(x * 255).toString(16)).slice(-2); }).join('').toUpperCase();
  }
  // Onde cada cor mora e o que muda na tela enquanto escolhe.
  var COR_CAMPO = {
    's.cor': function () { liveUpdate('cor'); },
    's.cor2': function () { liveUpdate('cor'); },
    'ui.fundo': function () { applyFundo(UI.draft.ui.fundo); }
  };
  function corCampo(path, label) {
    var v = getPath(UI.draft, path) || '#FFFFFF';
    return '<div class="field cor-campo"><span class="field-label">' + esc(label) + '</span><button type="button" class="cor-btn" data-act="cor-abrir" data-path="' + path + '">' +
      '<i style="background:' + esc(v) + '"></i><span>' + esc(v.toUpperCase()) + '</span></button></div>';
  }
  var corPop = null;
  function corFechar() { if (corPop) { corPop.el.remove(); corPop = null; } }
  function corDefinir(hex, deOnde) {
    if (!corPop || !hexOk(hex)) return;
    hex = hex.toUpperCase();
    setPath(UI.draft, corPop.path, hex); markDirty(); COR_CAMPO[corPop.path]();
    var b = corPop.btn; b.querySelector('i').style.background = hex; b.querySelector('span').textContent = hex;
    if (deOnde !== 'hsv') { corPop.hsv = hex2hsv(hex); }
    var p = corPop.el, c = corPop.hsv;
    p.querySelector('.cp-sv').style.background = 'linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),' + hsv2hex(c.h, 1, 1);
    var sv = p.querySelector('.cp-sv i'); sv.style.left = (c.s * 100) + '%'; sv.style.top = ((1 - c.v) * 100) + '%'; sv.style.background = hex;
    var hu = p.querySelector('.cp-hue i'); hu.style.left = (c.h / 360 * 100) + '%'; hu.style.background = hsv2hex(c.h, 1, 1);
    p.querySelector('.cp-cor').style.background = hex;
    if (deOnde !== 'hex') p.querySelector('.cp-hex').value = hex;
  }
  function corArrastar(area, fn) {
    var mover = function (e) { var r = area.getBoundingClientRect(); fn(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))); };
    area.addEventListener('pointerdown', function (e) { area.setPointerCapture(e.pointerId); mover(e); area.onpointermove = mover; });
    area.addEventListener('pointerup', function () { area.onpointermove = null; });
  }
  ACT['cor-abrir'] = function (btn) {
    var path = btn.getAttribute('data-path');
    if (corPop && corPop.path === path) { corFechar(); return; }
    corFechar();
    var el = document.createElement('div');
    el.className = 'cor-pop'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Escolher cor');
    var usadas = [UI.draft.s.cor, UI.draft.s.cor2, UI.draft.ui.fundo, '#FFFFFF', '#000000'].filter(hexOk);
    el.innerHTML = '<div class="cp-sv"><i></i></div><div class="cp-hue"><i></i></div>' +
      '<div class="cp-linha"><span class="cp-cor"></span><input class="cp-hex" type="text" maxlength="7" aria-label="Código da cor" spellcheck="false">' +
      (window.EyeDropper ? '<button type="button" class="btn btn-icon cp-gotas" aria-label="Pegar uma cor da tela" title="Conta-gotas">' + icon('gotas') + '</button>' : '') + '</div>' +
      '<div class="cp-usadas">' + usadas.map(function (c) { return '<button type="button" style="background:' + c + '" data-c="' + c + '" aria-label="Usar ' + c + '"></button>'; }).join('') + '</div>';
    document.body.appendChild(el);
    var r = btn.getBoundingClientRect();
    el.style.top = Math.min(window.innerHeight - el.offsetHeight - 8, r.bottom + 6) + 'px';
    el.style.left = Math.max(8, Math.min(window.innerWidth - el.offsetWidth - 8, r.left)) + 'px';
    corPop = { el: el, btn: btn, path: path, hsv: hex2hsv(getPath(UI.draft, path) || '#FFFFFF') };
    corDefinir(getPath(UI.draft, path) || '#FFFFFF');
    corArrastar(el.querySelector('.cp-sv'), function (x, y) { corPop.hsv.s = x; corPop.hsv.v = 1 - y; corDefinir(hsv2hex(corPop.hsv.h, corPop.hsv.s, corPop.hsv.v), 'hsv'); });
    corArrastar(el.querySelector('.cp-hue'), function (x) { corPop.hsv.h = Math.min(359.9, x * 360); corDefinir(hsv2hex(corPop.hsv.h, corPop.hsv.s, corPop.hsv.v), 'hsv'); });
    el.querySelector('.cp-hex').addEventListener('input', function (e) { var v = e.target.value.trim(); if (v[0] !== '#') v = '#' + v; if (hexOk(v)) corDefinir(v, 'hex'); });
    el.querySelector('.cp-hex').addEventListener('focus', function (e) { e.target.select(); });
    [].forEach.call(el.querySelectorAll('.cp-usadas button'), function (b) { b.addEventListener('click', function () { corDefinir(b.getAttribute('data-c')); }); });
    var g = el.querySelector('.cp-gotas');
    if (g) g.addEventListener('click', function () { new window.EyeDropper().open().then(function (res) { corDefinir(res.sRGBHex); }, function () { /* cancelou */ }); });
  };
  document.addEventListener('pointerdown', function (e) { if (corPop && !corPop.el.contains(e.target) && !corPop.btn.contains(e.target)) corFechar(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') corFechar(); });
  window.addEventListener('hashchange', corFechar);

  /* Cor de fundo própria (no tema claro). */
  var FUNDO_ANTIGO = { rosado: '#FBF6F8', branco: '#F6F7F9', cinza: '#ECEEF2', azulado: '#EEF3FA', creme: '#FAF6EE' };
  function applyFundo(hex) {
    hex = FUNDO_ANTIGO[hex] || hex;
    var h = document.documentElement;
    if (hexOk(hex)) { h.style.setProperty('--fundo', hex); h.classList.add('fundo-proprio'); } else { h.style.removeProperty('--fundo'); h.classList.remove('fundo-proprio'); }
  }

  /* ================================================================== */
  /* Tipo de letra (lista como a do Word) e fontes importadas            */
  /* ================================================================== */
  var FONTES = [
    ['sistema', 'Padrão do aparelho', '', '-apple-system, "Segoe UI", Roboto, sans-serif'],
    ['poppins', 'Poppins', 'Poppins:wght@400;500;600;700', '"Poppins", sans-serif'],
    ['playfair', 'Playfair Display', 'Playfair+Display:wght@400;600;700', '"Playfair Display", Georgia, serif'],
    ['literata', 'Literata', 'Literata:opsz,wght@7..72,400;7..72,600;7..72,700', '"Literata", Georgia, serif'],
    ['cormorant', 'Cormorant Garamond', 'Cormorant+Garamond:wght@400;600;700', '"Cormorant Garamond", Georgia, serif'],
    ['montserrat', 'Montserrat', 'Montserrat:wght@400;500;600;700', '"Montserrat", sans-serif'],
    ['bebas', 'Bebas Neue', 'Bebas+Neue', '"Bebas Neue", Impact, sans-serif']
  ];
  function fonteInfo(k) {
    var f = FONTES.filter(function (x) { return x[0] === k; })[0];
    if (f) return { nome: f[1], css: f[3], g: f[2] };
    var imp = k && k.indexOf('f:') === 0 && arr(CFG.fontes).filter(function (x) { return 'f:' + x.id === k; })[0];
    return imp ? { nome: imp.nome, css: '"RCGF-' + imp.id + '", sans-serif', imp: imp } : { nome: 'Padrão do aparelho', css: FONTES[0][3] };
  }
  function fonteCarregar(k) {
    var f = fonteInfo(k);
    if (f.g && !document.getElementById('gf-' + k)) {
      var l = document.createElement('link'); l.id = 'gf-' + k; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=' + f.g + '&display=swap'; document.head.appendChild(l);
    }
    if (f.imp && !document.getElementById('ff-' + f.imp.id)) {
      var s = document.createElement('style'); s.id = 'ff-' + f.imp.id;
      s.textContent = '@font-face{font-family:"RCGF-' + f.imp.id + '";src:url("' + f.imp.url.replace(/"/g, '%22') + '");font-display:swap}';
      document.head.appendChild(s);
    }
    return f;
  }
  function applyFonte(k) {
    var h = document.documentElement;
    if (!k || k === 'sistema' || !fonteInfo(k).css || (k.indexOf('f:') !== 0 && !FONTES.some(function (x) { return x[0] === k; }))) {
      h.style.removeProperty('--app-font'); h.classList.remove('fonte-propria'); return;
    }
    h.style.setProperty('--app-font', fonteCarregar(k).css); h.classList.add('fonte-propria');
  }
  function fonteCampo() {
    var k = UI.draft.ui.letra, f = fonteCarregar(k);
    return '<div class="field"><span class="field-label">Tipo de letra</span><button type="button" class="fonte-btn" data-act="fonte-abrir" style="font-family:' + esc(f.css) + '"><span>' + esc(f.nome) + '</span>' + icon('down') + '</button></div>';
  }
  ACT['fonte-abrir'] = function (btn) {
    var aberto = $('.fonte-lista');
    if (aberto) { aberto.remove(); return; }
    FONTES.forEach(function (f) { fonteCarregar(f[0]); });
    arr(CFG.fontes).forEach(function (f) { fonteCarregar('f:' + f.id); });
    var item = function (k, nome, css, del) {
      return '<div class="fl-item' + (UI.draft.ui.letra === k ? ' on' : '') + '"><button type="button" data-act="fonte-escolher" data-k="' + esc(k) + '" style="font-family:' + esc(css) + '">' + esc(nome) + '</button>' +
        (del ? '<button type="button" class="fl-del" data-act="fonte-tirar" data-id="' + esc(del) + '" aria-label="Excluir ' + esc(nome) + '">' + icon('x') + '</button>' : '') + '</div>';
    };
    var el = document.createElement('div');
    el.className = 'fonte-lista';
    el.innerHTML = '<div class="fl-sec">Fontes padrão</div>' + FONTES.map(function (f) { return item(f[0], f[1], f[3]); }).join('') +
      (arr(CFG.fontes).length ? '<div class="fl-sec">Fontes importadas</div>' + CFG.fontes.map(function (f) { return item('f:' + f.id, f.nome, '"RCGF-' + f.id + '", sans-serif', f.id); }).join('') : '') +
      '<label class="fl-import">' + icon('upload') + 'Importar fonte (.ttf, .otf, .woff)<input type="file" accept=".ttf,.otf,.woff,.woff2" data-fonte-arquivo hidden></label>';
    btn.parentElement.appendChild(el);
  };
  ACT['fonte-escolher'] = function (el) {
    UI.draft.ui.letra = el.getAttribute('data-k'); applyFonte(UI.draft.ui.letra); markDirty(); renderView();
  };
  ACT['fonte-tirar'] = function (el) {
    if (!confirm('Excluir esta fonte do aplicativo?')) return;
    api('DELETE', 'fontes/' + el.getAttribute('data-id')).then(function (list) {
      CFG.fontes = list;
      if (UI.draft.ui.letra === 'f:' + el.getAttribute('data-id')) { UI.draft.ui.letra = 'sistema'; applyFonte('sistema'); markDirty(); }
      renderView();
    }, fail);
  };
  document.addEventListener('change', function (e) {
    var inp = e.target;
    if (!inp.hasAttribute || !inp.hasAttribute('data-fonte-arquivo') || !inp.files[0]) return;
    var fd = new FormData(); fd.append('file', inp.files[0]);
    toast('Enviando a fonte…');
    fetch(CFG.api + 'fontes', { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.message || 'Não deu para enviar a fonte.'); return j; }); })
      .then(function (list) { CFG.fontes = list; var nova = list[list.length - 1]; UI.draft.ui.letra = 'f:' + nova.id; applyFonte(UI.draft.ui.letra); markDirty(); toast('Fonte importada.'); renderView(); }, fail);
  });
  document.addEventListener('pointerdown', function (e) { var l = $('.fonte-lista'); if (l && !l.parentElement.contains(e.target)) l.remove(); });

  /* Tamanho do texto: números de 8 a 20, como no Word (14 = normal). */
  var TAM_ANTIGO = { p: 13, m: 14, g: 15, gg: 16 };
  function tamTexto(v) { return TAM_ANTIGO[v] || Math.max(8, Math.min(20, +v || 14)); }
  function applyTam(v) { document.documentElement.style.setProperty('--zoom', tamTexto(v) / 14); }
  function tamCampo() {
    var v = tamTexto(UI.draft.ui.fonte), o = '';
    for (var n = 8; n <= 20; n++) o += '<option' + (n === v ? ' selected' : '') + '>' + n + '</option>';
    return '<div class="field tam-campo"><label for="ui-tam">Tamanho do texto</label><select id="ui-tam" data-ui-tam>' + o + '</select></div>';
  }
  document.addEventListener('change', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-ui-tam')) return;
    UI.draft.ui.fonte = e.target.value; applyTam(e.target.value); markDirty();
  });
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
    $all('[data-act="fin-new"],[data-act="fin-import"],[data-act="fin-cfg"],[data-act="fin-save"],[data-act="fin-del"],[data-act="fin-dup"],[data-act="fin-anexo-del"],.ctl-col-add,label.btn > input[data-fin-file]', raiz).forEach(function (b) { (b.closest('label.btn') || b).remove(); });
    $all('[data-act="tc-col"]', raiz).forEach(function (b) { var s = document.createElement('span'); s.textContent = b.textContent; s.className = 'th-fixo'; b.replaceWith(s); });
    $all('[data-sort]', raiz).forEach(function (b) { b.removeAttribute('data-sort'); });
    $all('.dd[data-ent],.dd[data-draft]:not([data-livre])', raiz).forEach(function (b) { var s = document.createElement('span'); s.className = 'dd dd-travado'; s.innerHTML = b.innerHTML; b.replaceWith(s); }); // texto, para o toque abrir a linha
    $all('[data-pct]', raiz).forEach(function (i) { i.disabled = true; });
    if (UI.draftKey === '~lanc') $all('.sheet-body input,.sheet-body textarea', raiz).forEach(function (i) { i.disabled = true; });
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
      (list.length ? '<div class="table-wrap cp-table fin-table doc-table"><table data-cartao="documentos"><thead><tr data-sort="tab:documentos" data-sort-axis="x">' + tabHead('documentos', cols) + '</tr></thead><tbody>' + list.map(function (d) {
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
      (list.length ? '<div class="table-wrap cp-table fin-table"><table data-cartao="clientes"><thead><tr' + (g ? ' data-sort="tab:clientes" data-sort-axis="x">' + tabHead('clientes', cols) : '>' + cols.map(function (c) { return '<th>' + esc(c.t) + '</th>'; }).join('')) + '</tr></thead><tbody>' + list.map(function (c) {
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
  /* ================================================================== */
  /* Extrato: subir, classificar e guardar. Documento: ver e baixar.      */
  /* Vale para o Gestão e para a área de cada cliente (a contabilidade só */
  /* vê e baixa o documento).                                             */
  /* ================================================================== */

  /* ---------- texto do banco ---------- */
  function exChave(d) { return slugify(d).replace(/[\d.\/-]+/g, ' ').replace(/\s+/g, ' ').trim(); }
  function exLimpo(d) {
    var s = String(d || '').replace(/^\s*(pix\s+(enviado|recebido)|(ted|doc)\s+(enviad[oa]|recebid[oa])|pag(to|amento)?\s+boleto|deb(ito)?\s+aut(om[aá]tico)?|d[eé]bito|compra\s+(no\s+)?(cart[aã]o|d[eé]bito|cr[eé]dito)|pagto|pagamento)\b[\s·:.-]*/i, '')
      .replace(/\b(parc(ela)?s?|prest(a[cç][aã]o)?)(?![a-zà-ú])\.?\s*(n[º°o.]?\s*)?\d{1,2}\s*(\/|de)\s*\d{1,2}(?!\d)/i, ' ').replace(/\b\d{1,2}\s*[aªoº]?\s*(parc(ela)?|prest(a[cç][aã]o)?)(?![a-zà-ú])\s*(\/|de)\s*\d{1,2}(?!\d)/i, ' ').replace(/\b(parc(ela)?s?|prest(a[cç][aã]o)?)(?![a-zà-ú])\.?/i, ' ').replace(/\s*\(?\b\d{1,2}\s*(\/|de)\s*\d{1,2}\)?\s*$/i, '').replace(/\s+\d{3,}$/, '').replace(/\s+/g, ' ').replace(/^[\s·:.-]+|[\s·:.-]+$/g, '');
    if (s.length < 3) return String(d || '').trim();
    if (s === s.toUpperCase()) s = s.toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // Parcela no texto do banco. Com a palavra ("PARC 02/06", "PARCELA 2 DE 6", "2a parcela de 6") é certeza.
  // Só com números ("LOJA 08/10") pode ser data: se bater com o dia da compra, não é parcela; senão entra para conferir.
  var EX_PARC = [/\b(?:parc(?:ela)?s?|prest(?:acao)?)\b[^\d]{0,25}(\d{1,2})\s*(?:\/|\bde\b)\s*(\d{1,2})(?![\d\/])/, /\b(\d{1,2})\s*(?:a|ª|o|º)?\s*(?:parc(?:ela)?|prest(?:acao)?)\s*(?:\/|de)\s*(\d{1,2})(?![\d\/])/, /(?:^|[\s(*-])p?(\d{1,2})\s*(?:\/|\bde\b)\s*(\d{1,2})\)?\s*$/];
  function exParcela(d, data) {
    var s = slugify(d);
    for (var i = 0; i < 3; i++) {
      var m = s.match(EX_PARC[i]), n = m ? +m[1] : 0, de = m ? +m[2] : 0;
      if (n < 1 || de < 2 || n > de) continue;
      if (i < 2) return { n: n, de: de };
      if (de <= 12 && data) {
        var df = (parseISO(data) - new Date(+data.slice(0, 4), de - 1, n)) / 864e5; if (df < -60) df += 365;
        if (df >= -3 && df <= 40) return null;
      }
      return { n: n, de: de, duv: true };
    }
    return null;
  }
  function exLerParc(t) { var m = String(t || '').match(/^(\d+)\/(\d+)$/); return m ? { n: +m[1], de: +m[2] } : null; }
  function exMes(s, k) { var a = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + k; return iso(new Date(a, m, Math.min(+s.slice(8, 10), new Date(a, m + 1, 0).getDate()))); }

  /* ---------- categoria em um menu só, separada por grupo ---------- */
  // Valor do menu: "grupo|categoria". O grupo define tipo e natureza.
  var EX_GR = { receita: ['Receitas', 'Receita', 'green'], fixa: ['Despesas fixas', 'Despesa fixa, todo mês', 'orange'], variavel: ['Despesas variáveis', 'Despesa variável', 'yellow'], investimento: ['Investimentos', 'Investimento', 'blue'], aporte: ['Aportes dos sócios', 'Dinheiro do sócio que entrou', 'purple'], retirada: ['Retiradas dos sócios', 'Dinheiro que o sócio tirou', 'purple'] };
  function exLado(sig) { return sig > 0 ? ['receita', 'aporte'] : ['fixa', 'variavel', 'investimento', 'retirada']; }
  function exListaDe(g) { return 'fi.cat.' + (g === 'aporte' || g === 'retirada' ? 'socio' : g); }
  function exOpcoes(g) {
    var fora = g === 'aporte' ? 'Distribuição de lucros' : g === 'retirada' ? 'Aporte de capital' : '';
    return opcoes(exListaDe(g)).filter(function (o) { return !fora || o.t !== fora; });
  }
  function exGrupo(l) { return l.tipo === 'despesa' ? natureza(l) || 'variavel' : l.tipo; }
  function exCampos(v) { var g = v.split('|')[0], d = g === 'fixa' || g === 'variavel'; return { tipo: d ? 'despesa' : g, natureza: d ? g : '', categoria: v.slice(g.length + 1) }; }
  [1, -1].forEach(function (sig) {
    var id = 'ex.cat.' + (sig > 0 ? 'entra' : 'sai');
    OPC_NOME[id] = function (t) { return t.slice(t.indexOf('|') + 1); };
    OPC_ADAPT[id] = {
      get: function () {
        var out = [], tem = {};
        exLado(sig).forEach(function (g) {
          exOpcoes(g).map(function (o) { return { t: g + '|' + o.t, c: o.c, g: EX_GR[g][0] }; }).concat(arr(UI.ext && UI.ext.novas).filter(function (v) { return v.split('|')[0] === g; }).map(function (v) { return { t: v, c: EX_GR[g][2], g: EX_GR[g][0] }; }))
            .forEach(function (o) { if (!tem[o.t]) { tem[o.t] = 1; out.push(o); } });
        });
        return out;
      },
      // Cor, ordem e × mudam a lista de verdade do grupo; as outras telas acompanham.
      set: function (list) {
        return exLado(sig).reduce(function (p, g) {
          var novo = list.filter(function (o) { return o.t.split('|')[0] === g; }).map(function (o) { return { t: o.t.slice(g.length + 1), c: o.c }; });
          var antes = exOpcoes(g).map(function (o) { return { t: o.t, c: o.c }; });
          if (JSON.stringify(novo) === JSON.stringify(antes)) return p;
          var todas = opcoes(exListaDe(g)), escondidas = todas.filter(function (o) { return !antes.some(function (a) { return a.t === o.t; }); });
          return p.then(function () { if (UI.ext) UI.ext.novas = UI.ext.novas.filter(function (v) { return v.split('|')[0] !== g; }); return opcSalvar(exListaDe(g), novo.concat(escondidas)); });
        }, Promise.resolve());
      },
      criar: function (nome, pop, usar) {
        pop.querySelector('.dd-busca').hidden = true; var limpar = pop.querySelector('.dd-limpar'); if (limpar) limpar.hidden = true;
        var box = pop.querySelector('.dd-lista');
        box.innerHTML = '<p class="small ex-onde"><b>' + esc(nome) + '</b><br>Onde isso entra no relatório?</p>' + exLado(sig).map(function (g) { return '<div class="dd-op"><button type="button" class="ex-gr dd-esc-gr" data-gr="' + g + '">' + chip(EX_GR[g][1], EX_GR[g][2], true) + '</button></div>'; }).join('');
        box.addEventListener('click', function (e) {
          var b = e.target.closest('[data-gr]'); if (!b) return;
          e.stopPropagation(); // o menu não trata este toque
          var g = b.getAttribute('data-gr'), l = opcoes(exListaDe(g)).slice();
          box.style.pointerEvents = 'none';
          if (!l.some(function (o) { return o.t === nome; })) l.push({ t: nome, c: EX_GR[g][2] });
          opcSalvar(exListaDe(g), l).then(function () { usar(g + '|' + nome); });
        });
      }
    };
  });
  DD_ALVO.extrato = {
    item: function (i) { return UI.ext && UI.ext.items[+i]; },
    mudou: function (x, k, v) {
      x._s = v ? 1 : 0; UI.ext.mexeu = true;
      var n = v ? exSugere(x) : 0;
      renderView();
      if (n) toast(n === 1 ? 'Sugeri o mesmo para outro lançamento igual. Confira.' : 'Sugeri o mesmo para outros ' + n + ' lançamentos iguais. Confira.');
    }
  };

  /* ---------- o que o app já sabe ---------- */
  /** Classificações anteriores por texto do banco: a mais recente vale; se as últimas divergem, fica para conferir. */
  function exMemoria() {
    var m = {};
    lancs().filter(function (l) { return l.categoria; }).sort(function (a, b) { return a.data < b.data ? 1 : a.data > b.data ? -1 : b.id - a.id; }).forEach(function (l) {
      var k = sinal(l) + exChave(l.banco || l.descricao), v = exGrupo(l) + '|' + l.categoria;
      if (!m[k]) m[k] = { cat: v, nome: l.banco && l.descricao !== l.banco ? l.descricao : '', cliente: l.cliente, n: 1, certo: true };
      else if (m[k].n++ < 5 && m[k].cat !== v) m[k].certo = false;
    });
    return m;
  }
  function exRegra(t) {
    var s = slugify(t.descricao), lado = exLado(t.valor);
    for (var i = 0; i < FIN_REGRAS.length; i++) {
      if (!FIN_REGRAS[i][0].test(s) || (FIN_REGRAS[i][1] === 'receita') !== t.valor > 0) continue;
      var c = FIN_REGRAS[i][2], g = lado.filter(function (x) { return exOpcoes(x).some(function (o) { return o.t === c; }); })[0];
      if (g) return g + '|' + c;
      if (FIN_REGRAS[i][3]) return FIN_REGRAS[i][3] + '|' + c; // categoria nova: entra na lista ao guardar
    }
    return '';
  }
  function exPerto(a, b) { a = Math.abs(num(a)); b = Math.abs(num(b)); return Math.abs(a - b) <= Math.max(0.05, b * 0.05); }
  function exMesma(l, x) { return sinal(l) === x._sig && exChave(l.banco || l.descricao) === exChave(x.banco); }
  /** Parcela que já estava lançada como "a pagar" e agora chegou no extrato. */
  function exBaixa(x, usadas) {
    var c = lancs().filter(function (l) {
      if (!isPend(l) || !l.parcela || usadas[l.id] || !exMesma(l, x)) return false;
      var p = exLerParc(l.parcela); if (!p) return false;
      return x._p ? p.n === x._p.n && p.de === x._p.de && exPerto(l.valor, x.valor) : Math.abs(num(l.valor) - x.valor) < 0.01 && Math.abs(parseISO(l.data) - parseISO(x.data)) <= 20 * 864e5;
    });
    return c.sort(function (a, b) { return Math.abs(a.valor - x.valor) - Math.abs(b.valor - x.valor) || Math.abs(parseISO(a.data) - parseISO(x.data)) - Math.abs(parseISO(b.data) - parseISO(x.data)); })[0] || null;
  }
  function exTemNova(x) { return UI.ext.items.some(function (o) { return o !== x && o._ok && !o._dup && o._p && o._p.de === x._p.de && o._p.n > x._p.n && o._sig === x._sig && exPerto(o.valor, x.valor) && exChave(o.banco) === exChave(x.banco); }); }
  /** Parcelas dos próximos meses que ainda não existem no app. */
  function exFaltam(x) {
    if (!x._p || !x._ok || x._dup || x._upd || x._p.n >= x._p.de || exTemNova(x)) return [];
    var tem = {}, out = [];
    lancs().forEach(function (l) { var p = l.parcela && exLerParc(l.parcela); if (p && p.de === x._p.de && exMesma(l, x) && exPerto(l.valor, x.valor)) tem[p.n] = 1; });
    for (var k = 1; k <= x._p.de - x._p.n; k++) if (!tem[x._p.n + k]) out.push({ data: exMes(x.data, k), n: x._p.n + k });
    return out;
  }
  function exSugere(x) {
    var n = 0;
    UI.ext.items.forEach(function (o) {
      if (o === x || o._dup || o._upd || !o._ok || o._sig !== x._sig || o._s === 1 || exChave(o.banco) !== exChave(x.banco)) return;
      if (x._cat && o._cat !== x._cat) { o._cat = x._cat; o._s = 2; n++; }
      if (x._nome && !o._nome) o._nome = x._nome;
    });
    return n;
  }

  /* ---------- ler o arquivo ---------- */
  function exCodigo(l) { return (CLI ? 'C' + CLI.id : 'G') + '-' + l.id; }
  function exLerArquivo(file) {
    return file.arrayBuffer().then(function (b) {
      if (/\.xlsx$/i.test(file.name)) return xlsxLer(b);
      var t; try { t = new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { t = new TextDecoder('windows-1252').decode(b); }
      return /<OFX>|<STMTTRN>/i.test(t) ? parseOFX(t) : parseCSV(t);
    });
  }
  function exCarregar(rows, files) {
    var refs = {}, iguais = {}, mesmos = {}, porCod = {}, mem = exMemoria(), usadas = {}, novas = [];
    var ik = function (data, v, d) { return data + '|' + num(v).toFixed(2) + '|' + exChave(d); };
    lancs().forEach(function (l) {
      porCod[exCodigo(l)] = l; if (isPend(l)) return;
      if (l.ref) refs[l.ref] = (refs[l.ref] || 0) + 1;
      var mm = dataCaixa(l) + '|' + (sinal(l) * Math.abs(num(l.valor))).toFixed(2); mesmos[mm] = (mesmos[mm] || 0) + 1;
      iguais[ik(dataCaixa(l), sinal(l) * Math.abs(num(l.valor)), l.banco || l.descricao)] = (iguais[ik(dataCaixa(l), sinal(l) * Math.abs(num(l.valor)), l.banco || l.descricao)] || 0) + 1;
    });
    var items = rows.filter(function (t) { return t.data && t.valor; }).map(function (t) {
      var ref = refKey(t), i = ik(t.data, t.valor, t.descricao), l = t.cod && porCod[t.cod];
      var x = { data: t.data, valor: Math.abs(t.valor), _sig: t.valor > 0 ? 1 : -1, banco: trunc(t.descricao, 200), ref: ref, forma: formaFrom(t.descricao), _nome: t.nome && t.nome !== t.descricao ? trunc(t.nome, 200) : '', _cat: t.cat || '', _s: t.cat ? 1 : 0, _ok: true, _cliente: t.cliente || '' };
      if (t.cat && !opcoes('ex.cat.' + (x._sig > 0 ? 'entra' : 'sai')).some(function (o) { return o.t === t.cat; }) && novas.indexOf(t.cat) < 0) novas.push(t.cat);
      if (l) { // linha da planilha baixada daqui: só o que a pessoa mudou
        var c = t.cat ? exCampos(t.cat) : { tipo: x._sig === sinal(l) ? l.tipo : x._sig > 0 ? 'receita' : 'despesa', natureza: l.natureza, categoria: '' }, m = {}, nome = exNomeDe(l);
        if (t.nome && t.nome !== nome) m.descricao = trunc(t.nome, 200);
        if (c.tipo !== l.tipo || c.categoria !== (l.categoria || '') || (c.tipo === 'despesa' && c.natureza !== natureza(l))) { m.tipo = c.tipo; m.natureza = c.natureza; m.categoria = c.categoria; }
        if (Math.abs(x.valor - Math.abs(num(l.valor))) > 0.004) m.valor = x.valor;
        if (t.data !== dataCaixa(l)) { m.pago_em = t.data; if (l.data === dataCaixa(l)) m.data = t.data; }
        x._nome = t.nome || nome; x.banco = l.banco || l.descricao;
        if (Object.keys(m).length) x._upd = { id: l.id, m: m }; else x._dup = true;
        return x;
      }
      if (refs[ref]) { refs[ref]--; if (iguais[i]) iguais[i]--; x._dup = true; } else if (iguais[i]) { iguais[i]--; x._dup = true; }
      var mk = t.data + '|' + num(t.valor).toFixed(2); x._duv = !!t.duv;
      if (x._dup) mesmos[mk]--; else if (rows.lido && mesmos[mk] > 0) { mesmos[mk]--; x._tal = true; x._ok = false; } // mesma data e valor, escrito de outro jeito
      var s = mem[x._sig + exChave(t.descricao)];
      if (!x._dup && !t.cod) x._p = exParcela(t.descricao, t.data);
      var p = !x._dup && exBaixa(x, usadas);
      if (p) { usadas[p.id] = 1; x._baixa = p.id; x._p = exLerParc(p.parcela); if (!x._cat) { x._cat = p.categoria ? exGrupo(p) + '|' + p.categoria : ''; x._s = p.categoria ? 1 : 0; } x._nome = x._nome || p.descricao; x._cliente = p.cliente; }
      if (!x._cat && s) { x._cat = s.cat; x._s = s.certo && !(x._p && x._p.duv) ? 1 : 2; }
      if (s) { x._nome = x._nome || s.nome; x._cliente = x._cliente || s.cliente; }
      if (!x._cat && (x._cat = exRegra(t))) { x._s = 2; if (novas.indexOf(x._cat) < 0 && !exOpcoes(x._cat.split('|')[0]).some(function (o) { return o.t === exCampos(x._cat).categoria; })) novas.push(x._cat); }
      return x;
    });
    items.forEach(function (x, i) { x._i = i; });
    items.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a._i - b._i; });
    UI.ext = { items: items, novas: novas, lidos: rows.lido ? files : null, so: '', mexeu: false };
  }

  /* ---------- telas ---------- */
  VIEWS.extrato = function () {
    if (LEITURA) return { title: 'Importar extrato', wide: true, body: finAbas('lancamentos') + '<div class="empty card"><p>Somente o cliente sobe o extrato.</p></div>' };
    return UI.ext ? exClassificar() : { title: 'Importar extrato', wide: true, back: '#/lancamentos', body: finAbas('lancamentos') +
      '<section class="card ex-sobe"><label class="drop"><input type="file" accept=".ofx,.csv,.txt,.xlsx,.pdf,application/pdf,image/*" multiple data-fin-ext class="so-leitor">' + icon('upload') + '<b>Escolher o extrato</b><span class="small muted">PDF, foto, OFX, CSV ou planilha</span><span class="ex-lendo" id="ex-lendo" role="status" hidden></span></label></section>' };
  };
  function exNome(x, i) {
    var n = x._nome || x.banco;
    return (x._dup ? '<b>' + esc(n) + '</b>' : '<button type="button" class="ex-nm" data-act="ex-nome" data-i="' + i + '" title="Clique para editar">' + esc(n) + '</button>') + (slugify(n) !== slugify(x.banco) ? '<small class="ex-bk">' + esc(x.banco) + '</small>' : '');
  }
  function exParcHTML(x, i) {
    if (x._upd) return '<small class="ex-pf">Vai atualizar o que já está no aplicativo</small>';
    if (x._dup || !x._ok || !x._p) return '';
    var f = exFaltam(x), t = 'Parcela ' + x._p.n + ' de ' + x._p.de + (x._p.duv ? '?' : '');
    return (x._baixa ? '<b class="ex-pa">' + t + '</b>' : '<button type="button" class="ex-pa" data-act="ex-parc" data-i="' + i + '">' + t + '</button>') +
      '<small class="ex-pf">' + (x._baixa ? 'Dá baixa na parcela que já estava lançada. ' : '') + (f.length ? (f.length === 1 ? 'Lança a de ' + fmtDate(f[0].data) : 'Lança mais ' + f.length + ', de ' + fmtDate(f[0].data) + ' a ' + fmtDate(f[f.length - 1].data)) : x._p.n === x._p.de ? 'É a última' : x._baixa ? '' : exTemNova(x) ? 'A próxima já está neste extrato' : 'As próximas já estão lançadas') + '</small>';
  }
  function exClassificar() {
    var E = UI.ext, it = E.items, vai = it.filter(function (x) { return x._ok && !x._dup; }), ent = 0, sai = 0, fut = 0;
    vai.forEach(function (x) { if (!x._upd) { if (x._sig > 0) ent += x.valor; else sai += x.valor; } if (x._p && !exTemNova(x)) fut += exFaltam(x).length; });
    var falta = vai.filter(function (x) { return !x._cat; }).length, dup = it.filter(function (x) { return x._dup; }).length;
    var linhas = it.map(function (x, i) {
      if (E.so && (x._dup || !x._ok || (E.so === 'falta' ? x._cat : E.so === 'parc' ? !x._p : x._s !== 2))) return '';
      var off = x._dup || !x._ok, lista = 'ex.cat.' + (x._sig > 0 ? 'entra' : 'sai');
      var st = x._dup ? ['Já estava', 'gray'] : x._tal && !x._ok ? ['Talvez já esteja', 'orange'] : x._ok && x._duv ? ['Confira o valor', 'orange'] : !x._ok ? ['Não entra', 'gray'] : !x._cat ? ['Falta', 'red'] : x._s === 2 ? ['Confira', 'orange'] : x._upd ? ['Mudou', 'blue'] : ['Certo', 'green'];
      return '<div class="ex-l' + (off ? ' off' : '') + '" data-i="' + i + '"><label class="ex-c"><input type="checkbox" data-ex-ok="' + i + '" aria-label="Guardar ' + esc(x._nome || x.banco) + '"' + (x._ok && !x._dup ? ' checked' : '') + (x._dup ? ' disabled' : '') + '></label>' +
        '<div class="ex-d"><div class="ex-n">' + exNome(x, i) + '</div>' + (x._dup || !E.lidos ? '<small>' + fmtDate(x.data) + '</small>' : '<button type="button" class="ex-dt" data-act="ex-corrige" data-i="' + i + '" title="Corrigir data e valor">' + fmtDate(x.data) + '</button>') + exParcHTML(x, i) + '</div>' +
        '<div class="ex-v ' + (x._sig > 0 ? 'in' : 'out') + '">' + (x._dup || !E.lidos ? (x._sig > 0 ? '+ ' : '− ') + esc(brl(x.valor)) : '<button type="button" class="ex-vl" data-act="ex-corrige" data-i="' + i + '" title="Corrigir data e valor">' + (x._sig > 0 ? '+ ' : '− ') + esc(brl(x.valor)) + '</button>') + '</div>' +
        '<div class="ex-m"><span class="ex-rot">Categoria</span>' + (x._dup ? '<span class="dd dd-travado">—</span>' : ddBtn(lista, x._cat, false, 'data-alvo="extrato" data-id="' + i + '" data-k="_cat"').replace('<span class="dd-vazio">—</span>', '<span class="dd-vazio">O que foi isso?</span>')) + '</div>' +
        '<div class="ex-s">' + (st[0] === 'Confira' ? '<button type="button" class="ex-cf" data-act="ex-confere" data-i="' + i + '" title="Está certo">' + chip('Confira', 'orange') + '</button>' : chip(st[0], st[1])) + '</div></div>';
    }).join('');
    return { title: 'Classificar', wide: true, back: '#/lancamentos',
      actions: '<button class="btn" data-act="ex-troca"><span class="hide-mobile">Trocar arquivo</span><span class="so-mobile">Trocar</span></button><button class="btn btn-primary" data-act="ex-guardar"' + (vai.length ? '' : ' disabled') + '>Guardar ' + vai.length + '</button>',
      body: finAbas('lancamentos') + '<div class="fin-sum ex-sum">' + caixinha('Entrou', ent, 'in') + caixinha('Saiu', sai, 'out') + caixinha('Falta dizer o que é', String(falta)) + caixinha('Já estava no aplicativo', String(dup)) + (fut ? caixinha('Parcelas nos próximos meses', String(fut)) : '') + '</div>' +
        '<div class="chips ex-so">' + [['', 'Todos'], ['falta', 'Só o que falta'], ['confira', 'Só para conferir'], ['parc', 'Só parcelados']].map(function (s) { return '<button class="toggle" data-act="ex-so" data-v="' + s[0] + '" aria-pressed="' + (E.so === s[0]) + '">' + s[1] + '</button>'; }).join('') + (E.lidos ? '<button type="button" class="btn btn-sm ex-orig" data-act="ex-ver">Ver original</button>' : '') + '</div>' +
        '<div class="ex-lista"><div class="ex-l ex-cab"><span></span><span>Lançamento</span><span class="num">Valor</span><span>Categoria</span><span>Situação</span></div>' + (linhas || '<p class="ex-vazio">Nada aqui. Tudo certo.</p>') + '</div>' };
  }
  ACT['fin-import'] = function () { if (UI.route.name === 'extrato') renderView(); else go('#/extrato'); };
  ACT['ex-troca'] = function () { if (UI.ext.mexeu && !confirm('Trocar o arquivo? O que você classificou aqui e ainda não guardou se perde.')) return; UI.ext = null; renderView(true); };
  ACT['ex-so'] = function (el) { UI.ext.so = el.getAttribute('data-v'); renderView(); };
  ACT['ex-confere'] = function (el) { var x = UI.ext.items[+el.getAttribute('data-i')]; x._s = 1; if (x._p) delete x._p.duv; UI.ext.mexeu = true; renderView(); };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.hasAttribute) return;
    if (el.hasAttribute('data-ex-ok') && UI.ext) { UI.ext.items[+el.getAttribute('data-ex-ok')]._ok = el.checked; UI.ext.mexeu = true; renderView(); }
    if (el.hasAttribute('data-fin-ext') && el.files && el.files[0]) {
      var fs = [].slice.call(el.files);
      if (LT.lendo) return; LT.lendo = true; el.disabled = true;
      exLerVarios(fs).then(function (rows) {
        LT.lendo = false; if (UI.route.name !== 'extrato') return; // saiu da página enquanto lia
        el.disabled = false; el.value = '';
        if (!rows.length) { toast(rows.lido ? 'Não encontrei lançamentos. Use uma imagem nítida, com data e valor aparecendo, ou o PDF do banco.' : 'Não encontrei lançamentos nesse arquivo. Use PDF, foto, OFX, CSV ou a planilha do aplicativo.', true); return; }
        exCarregar(rows, fs); el.blur(); renderView(true);
      }).catch(function (e) { LT.lendo = false; el.disabled = false; el.value = ''; if (e && /cancelou/.test(e.message || '')) return; toast((e && e.msg) || 'Não consegui ler esse arquivo. Use PDF, foto, OFX, CSV ou a planilha do aplicativo.', true); });
    }
  });
  window.addEventListener('beforeunload', function (e) { if (UI.ext && UI.ext.mexeu) { e.preventDefault(); e.returnValue = ''; } });

  // Nome editado no próprio lançamento: Enter ou clicar fora guarda, Esc desiste.
  var exEd = null, exAperta = false;
  ACT['ex-nome'] = function (el) {
    var i = +el.getAttribute('data-i'), x = UI.ext.items[i], c = el.parentNode, nomes = {};
    UI.ext.items.forEach(function (o) { if (o._nome) nomes[o._nome] = 1; });
    c.innerHTML = '<input class="ex-in" type="text" maxlength="200" aria-label="Nome do lançamento" list="ex-nomes" autocomplete="off" value="' + esc(x._nome || x.banco) + '"><datalist id="ex-nomes">' + Object.keys(nomes).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><small class="ex-bk">' + esc(x.banco) + '</small>' +
      (x._p || x._upd ? '' : '<button type="button" class="ex-pa" data-act="ex-parc" data-i="' + i + '">Informar parcelas</button>');
    exEd = { i: i, c: c, x: x }; var inp = $('input', c); inp.focus(); inp.select();
  };
  function exPronto(desiste) {
    if (!exEd) return; var n = exEd, inp = $('input', n.c); exEd = null; if (!inp) return;
    if (!desiste) { var v = inp.value.trim(); n.x._nome = v === n.x.banco ? '' : v; if (n.x._upd && v) n.x._upd.m.descricao = v; UI.ext.mexeu = true; }
    n.c.innerHTML = exNome(n.x, n.i);
  }
  document.addEventListener('pointerdown', function () { exAperta = true; }, true);
  document.addEventListener('pointerup', function () { exAperta = false; setTimeout(function () { if (exEd && document.activeElement !== $('input', exEd.c)) exPronto(); }, 60); }, true);
  document.addEventListener('click', function (e) { if (exEd && !exEd.c.contains(e.target)) exPronto(); }, true);
  document.addEventListener('focusout', function (e) { if (exEd && e.target.className === 'ex-in' && !exAperta && !exEd.c.contains(e.relatedTarget)) exPronto(); });
  document.addEventListener('keydown', function (e) { if (e.target.className === 'ex-in' && (e.key === 'Enter' || e.key === 'Escape')) { e.preventDefault(); exPronto(e.key === 'Escape'); } });

  // Parcelas: corrigir o que veio do banco ou informar quando ele não escreve.
  ACT['ex-parc'] = function (el) {
    var i = +el.getAttribute('data-i'); exPronto();
    var x = UI.ext.items[i], p = x._p || { n: 1, de: 3 }; UI.exParc = x;
    var campo = function (id, rot, v, min) { return '<div class="field"><label for="' + id + '">' + rot + '</label><input id="' + id + '" type="number" inputmode="numeric" min="' + min + '" max="99" value="' + v + '" data-ex-parc></div>'; };
    openSheet('Parcelas', '<p class="small"><b>' + esc(x._nome || x.banco) + '</b><br>' + fmtDate(x.data) + ', ' + esc(brl(x.valor)) + '</p><div class="form-grid">' + campo('ex-n', 'Esta é a parcela', p.n, 1) + campo('ex-de', 'De um total de', p.de, 2) + '</div><p id="ex-pt"></p>',
      (x._p ? '<button class="btn" data-act="ex-parc-nao" style="margin-right:auto">Não é parcelado</button>' : '') + '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-parc-ok">Confirmar</button>');
    exParcTexto();
  };
  function exParcLer() { var n = +$('#ex-n').value, d = +$('#ex-de').value; return n >= 1 && d >= 2 && n <= d && d <= 99 && n % 1 === 0 && d % 1 === 0 ? { n: n, de: d } : null; }
  function exParcTexto() {
    var x = UI.exParc, p = exParcLer(), k = p ? p.de - p.n : 0;
    $('#ex-pt').textContent = !p ? 'Confira os números das parcelas.' : !k ? 'É a última parcela: não há mais nada para lançar.' : 'Vai lançar ' + (k === 1 ? 'mais 1 parcela de ' + brl(x.valor) + ', em ' + fmtDate(exMes(x.data, 1)) : 'mais ' + k + ' parcelas de ' + brl(x.valor) + ', de ' + fmtDate(exMes(x.data, 1)) + ' a ' + fmtDate(exMes(x.data, k))) + ', como ' + (x._sig > 0 ? 'a receber.' : 'a pagar.');
    $('[data-act="ex-parc-ok"]').disabled = !p;
  }
  document.addEventListener('input', function (e) { if (e.target.hasAttribute && e.target.hasAttribute('data-ex-parc')) exParcTexto(); });
  ACT['ex-parc-ok'] = function () { UI.exParc._p = exParcLer(); UI.ext.mexeu = true; closeSheet(); renderView(); };
  ACT['ex-parc-nao'] = function () { UI.exParc._p = null; UI.ext.mexeu = true; closeSheet(); renderView(); };

  /* ---------- guardar ---------- */
  ACT['ex-guardar'] = function (el) {
    var E = UI.ext, vai = E.items.filter(function (x) { return x._ok && !x._dup; }), n = vai.length, sem = vai.filter(function (x) { return !x._cat; }).length, nf = 0, meses = [];
    if (!n) return;
    el.disabled = true; el.textContent = 'Guardando…'; // enquanto grava, não repete
    var monta = function (x) {
      var o = Object.assign({ data: x.data, valor: x.valor, status: 'pago', pago_em: x.data, forma: x.forma, banco: x.banco, ref: x.ref, descricao: x._nome || x.banco, cliente: x._cliente || nomeDoExtrato(x.banco), parcela: x._p ? x._p.n + '/' + x._p.de : '' }, x._cat ? exCampos(x._cat) : { tipo: x._sig > 0 ? 'receita' : 'despesa', natureza: x._sig > 0 ? '' : 'variavel', categoria: '' });
      if (x._p) o.descricao = x._nome || exLimpo(x.banco);
      return o;
    };
    // Cada compra vai junto com as próximas parcelas dela: se a internet cair no meio, repetir não duplica.
    var lotes = [[]], novos = vai.filter(function (x) { return !x._upd && !x._baixa; });
    var futuras = function (x, base, grupo) { return exFaltam(x).map(function (f) { return Object.assign({}, base, { data: f.data, status: 'pendente', pago_em: '', ref: '', forma: '', anexos: [], observacoes: '', parcela: f.n + '/' + x._p.de, grupo: grupo }); }); };
    var todosMontados = vai.filter(function (x) { return !x._upd; }).map(function (x, k) {
      var base = monta(x), p = x._baixa && byId(lancs(), x._baixa), g = (p && p.grupo) || (x._p ? 'p' + Date.now().toString(36) + k : ''), f = futuras(x, base, g);
      base.grupo = g; nf += f.length; meses.push(x.data.slice(0, 7));
      return { x: x, linhas: (x._baixa ? [] : [base]).concat(f), baixa: x._baixa ? base : null };
    });
    todosMontados.forEach(function (m) { if (!m.linhas.length) return; var u = lotes[lotes.length - 1]; if (u.length && u.reduce(function (a, q) { return a + q.linhas.length; }, 0) + m.linhas.length > 300) lotes.push(u = []); u.push(m); });
    var cats = {}; vai.forEach(function (x) { if (x._cat && E.novas.indexOf(x._cat) >= 0) cats[x._cat] = 1; });
    Promise.resolve().then(function () {
      return Object.keys(cats).reduce(function (pr, v) { return pr.then(function () { var c = exCampos(v).categoria, id = exListaDe(v.split('|')[0]), l = opcoes(id).slice(); if (l.some(function (o) { return o.t === c; })) return null; l.push({ t: c, c: EX_GR[v.split('|')[0]][2] }); return opcSalvar(id, l); }); }, Promise.resolve());
    }).then(function () {
      return lotes.reduce(function (pr, lote) {
        return pr.then(function () {
          if (!lote.length) return null;
          return api('POST', 'lancamentos/bulk', { items: lote.reduce(function (a, m) { return a.concat(m.linhas); }, []) }).then(function (rows) { S.lancamentos = arr(rows).concat(S.lancamentos); lote.forEach(function (m) { if (!m.baixa) m.x._dup = true; }); });
        });
      }, Promise.resolve());
    }).then(function () {
      var muda = function (id, m, x) { return api('PUT', 'lancamentos/' + id, m).then(function (s) { var l = byId(lancs(), id); if (l) Object.assign(l, s); x._dup = true; }); };
      return vai.reduce(function (pr, x) {
        return pr.then(function () {
          if (x._upd) { var m = x._upd.m; if (x._cat) Object.assign(m, exCampos(x._cat)); return muda(x._upd.id, m, x); }
          if (!x._baixa || x._dup) return null;
          var b = todosMontados.filter(function (q) { return q.x === x; })[0].baixa; delete b.data; delete b.grupo; // o vencimento continua o mesmo
          return muda(x._baixa, b, x);
        });
      }, Promise.resolve());
    }).then(function () { return guardarNomes(todosMontados.map(function (m) { return m.baixa || m.linhas[0]; }).filter(Boolean)); }).then(function () {
      UI.ext = null; meses.sort();
      toast((n === 1 ? '1 lançamento guardado' : n + ' lançamentos guardados') + (nf ? ' e ' + nf + (nf === 1 ? ' parcela lançada' : ' parcelas lançadas') + ' nos próximos meses' : '') + '.' + (sem ? ' ' + sem + ' para classificar.' : ''));
      if (meses.length) { var um = meses[meses.length - 1]; UI.lan = lanLimpo(); UI.lan.ano = um.slice(0, 4); UI.lan.per = um.slice(5); }
      if (meses.length) UI.exp = { de: meses[0], ate: meses[meses.length - 1] };
      UI.docAbrir = true; go('#/lancamentos');
    }).catch(function (e) { fail(e); renderView(); });
  };

  /* ================================================================== */
  /* Documento: abre por cima da página, como vai sair                    */
  /* ================================================================== */
  UI.doc = { resumo: 1, graf: 1, cat: 1, lanc: 1, aberto: 1, dre: 0, fotos: 1, ordem: 'data' };
  listaFixa('ex.ordem', [['data', 'Por data'], ['cat', 'Por categoria']]);
  function exNomeDe(l) { return l.banco && l.descricao === l.banco ? exLimpo(l.banco) : l.descricao || l.categoria || FIN_TIPO_NOME[l.tipo] || ''; }
  function rangeName(r) { return r.de === r.ate ? r.de : r.de + '_a_' + r.ate; }
  function expRow(act, ico, t, d) { return '<div class="row" data-act="' + act + '"><span class="module-ico">' + icon(ico) + '</span><div class="grow"><div class="title">' + esc(t) + '</div><div class="tiny muted">' + esc(d) + '</div></div>' + icon('next') + '</div>'; }
  ACT['fin-export'] = function () {
    var ms = perMeses({ lancamentos: UI.lan, aportes: UI.apo, investimentos: UI.inv }[UI.route.name] || UI.fin) || perMeses(UI.fin);
    UI.exp = { de: ms[0], ate: ms[ms.length - 1] }; docJanela();
  };
  function docDados() {
    if (!UI.exp) { var k = ym(new Date()), ks = lancs().filter(function (l) { return !isPend(l) && l.data && l.data.slice(0, 7) <= k; }).map(function (l) { return l.data.slice(0, 7); }).sort(); UI.exp = { de: ks.pop() || k }; UI.exp.ate = UI.exp.de; }
    var de = UI.exp.de, ate = UI.exp.ate; if (de > ate) { var x = de; de = ate; ate = x; }
    var ini = de + '-01', fim = lastDayISO(ate), f = finCfg(), r = { de: de, ate: ate, ent: 0, sai: 0, sem: 0, cat: {} };
    var ord = function (d) { return function (a, b) { return d(a) < d(b) ? -1 : d(a) > d(b) ? 1 : a.id - b.id; }; };
    r.rotulo = de === ate ? ymLabel(de, true) : ymLabel(de, true) + ' a ' + ymLabel(ate, true); r.rotulo = r.rotulo.charAt(0).toUpperCase() + r.rotulo.slice(1);
    r.L = lancs().filter(function (l) { var d = dataCaixa(l); return !isPend(l) && d && d >= ini && d <= fim; }).sort(ord(dataCaixa));
    r.A = lancs().filter(function (l) { return isPend(l) && l.data && l.data >= ini && (l.data <= fim || l.parcela); }).sort(ord(function (l) { return l.data; }));
    r.L.forEach(function (l) { var v = Math.abs(num(l.valor)), k = exGrupo(l) + '|' + (l.categoria || 'A classificar'); if (sinal(l) > 0) r.ent += v; else r.sai += v; if (!l.categoria) r.sem++; r.cat[k] = (r.cat[k] || 0) + v; });
    r.t = finTotals(ymRange(de, ate));
    r.saldo = (f.saldo_data || num(f.saldo_inicial)) && (!f.saldo_data || f.saldo_data <= ini) ? saldoAte(iso(addDays(parseISO(ini), -1))) : null;
    r.nome = CLI ? CLI.nome : CFG.marca || 'Financeiro';
    return r;
  }
  function docGrupos(r) {
    return Object.keys(EX_GR).map(function (g) {
      var c = Object.keys(r.cat).filter(function (k) { return k.split('|')[0] === g; }).sort(function (a, b) { return r.cat[b] - r.cat[a]; });
      return { g: g, c: c, t: c.reduce(function (a, k) { return a + r.cat[k]; }, 0) };
    }).filter(function (x) { return x.c.length; });
  }
  function docFolha(r) {
    var D = UI.doc, t = r.t, m = function (v) { return esc(brl(v).replace('-', '−')); }, fotos = [], res = t.lucro < 0 ? 'Prejuízo' : 'Lucro';
    var h = '<header><div><h1>' + esc(r.nome) + '</h1><p>Relatório financeiro. ' + esc(r.rotulo) + '</p></div><p class="ger">Gerado em ' + fmtDate(todayISO()) + '</p></header>';
    if (D.resumo) h += '<h2>Resumo</h2><div class="kp"><div><span>Receitas</span><b class="e">' + m(t.receita) + '</b></div><div><span>Despesas</span><b class="s">' + m(t.despesa) + '</b></div><div><span>' + res + '</span><b>' + m(t.lucro) + '</b></div><div><span>Investimentos</span><b>' + m(t.investimento) + '</b></div>' + (t.aporte || t.retirada ? '<div><span>Aportes</span><b>' + m(t.aporte) + '</b></div><div><span>Retiradas</span><b>' + m(t.retirada) + '</b></div>' : '') + '</div>' +
      (r.saldo !== null ? '<table class="cx"><tbody><tr><td>Saldo no início</td><td class="n">' + m(r.saldo) + '</td></tr><tr><td>Tudo que entrou</td><td class="n">' + m(r.ent) + '</td></tr><tr><td>Tudo que saiu</td><td class="n">' + m(-r.sai) + '</td></tr><tr class="tt"><td>Saldo no fim</td><td class="n">' + m(r.saldo + r.ent - r.sai) + '</td></tr></tbody></table>' : '') +
      (r.sem ? '<p class="av">' + (r.sem === 1 ? '1 lançamento ainda está' : r.sem + ' lançamentos ainda estão') + ' sem categoria.</p>' : '');
    if (D.graf) h += docGraficos(r);
    if (D.dre) h += '<h2>DRE simplificada</h2>' + dreTable(t).replace('class="table-wrap dre"', 'class="dre-f"');
    if (D.cat && r.L.length) h += '<h2>Por categoria</h2><table><tbody>' + docGrupos(r).map(function (x) {
      return '<tr class="tt"><td>' + EX_GR[x.g][0] + '</td><td class="n">' + m(x.t) + '</td><td class="n p"></td></tr>' + x.c.map(function (k) { return '<tr><td class="in1">' + esc(k.slice(x.g.length + 1)) + '</td><td class="n">' + m(r.cat[k]) + '</td><td class="n p">' + Math.round(100 * r.cat[k] / x.t) + '%</td></tr>'; }).join('');
    }).join('') + '</tbody></table>';
    r.L.concat(r.A).forEach(function (l) { arr(l.anexos).forEach(function (a) { if (/^image\//.test(a.tipo || '')) fotos.push([a, l]); }); });
    if (D.lanc) {
      var pc = D.ordem === 'cat', lin = function (l) { var v = Math.abs(num(l.valor)), n = exNomeDe(l), p = exLerParc(l.parcela), sub = [p ? 'Parcela ' + p.n + ' de ' + p.de : '', l.banco && slugify(l.banco) !== slugify(n) ? l.banco : l.cliente && slugify(l.cliente) !== slugify(n) ? l.cliente : ''].filter(Boolean).join('. '); return '<tr><td>' + fmtDate(dataCaixa(l)) + '</td><td><b>' + esc(n) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</td>' + (pc ? '' : '<td>' + esc(l.categoria || 'A classificar') + '</td>') + '<td class="n e">' + (sinal(l) > 0 ? m(v) : '') + '</td><td class="n s">' + (sinal(l) < 0 ? m(v) : '') + '</td></tr>'; };
      h += '<h2>Lançamentos (' + r.L.length + ')</h2>' + (!r.L.length ? '<p class="nt">Nenhum lançamento pago ou recebido neste período.</p>' : '<table class="lc"><thead><tr><th>Data</th><th>Nome</th>' + (pc ? '' : '<th>Categoria</th>') + '<th class="n">Entrou</th><th class="n">Saiu</th></tr></thead><tbody>' +
        (pc ? docGrupos(r).map(function (x) { return x.c.map(function (k) { var e = x.g === 'receita' || x.g === 'aporte'; return '<tr class="tt"><td colspan="2">' + esc(k.slice(x.g.length + 1)) + '</td><td class="n">' + (e ? m(r.cat[k]) : '') + '</td><td class="n">' + (e ? '' : m(r.cat[k])) + '</td></tr>' + r.L.filter(function (l) { return exGrupo(l) + '|' + (l.categoria || 'A classificar') === k; }).map(lin).join(''); }).join(''); }).join('') : r.L.map(lin).join('')) +
        '</tbody><tfoot><tr class="tt"><td colspan="' + (pc ? 2 : 3) + '">Total</td><td class="n">' + m(r.ent) + '</td><td class="n">' + m(r.sai) + '</td></tr></tfoot></table>');
    }
    if (D.aberto && r.A.length) {
      var re = r.A.some(function (l) { return sinal(l) > 0; }), pg = r.A.some(function (l) { return sinal(l) < 0; });
      h += '<h2>A pagar e a receber (' + r.A.length + ')</h2><p class="nt">O que está em aberto no período e as parcelas dos próximos meses. Não entram no ' + res.toLowerCase() + ' nem no saldo.</p><table class="lc fu"><thead><tr><th>Vence</th><th>Nome</th><th>Categoria</th>' + (re ? '<th class="n">A receber</th>' : '') + (pg ? '<th class="n">A pagar</th>' : '') + '</tr></thead><tbody>' + r.A.map(function (l) {
        var p = exLerParc(l.parcela), v = m(Math.abs(num(l.valor)));
        return '<tr><td>' + fmtDate(l.data) + '</td><td><b>' + esc(exNomeDe(l)) + '</b>' + (p ? '<small>Parcela ' + p.n + ' de ' + p.de + '</small>' : '') + '</td><td>' + esc(l.categoria || 'A classificar') + '</td>' + (re ? '<td class="n e">' + (sinal(l) > 0 ? v : '') + '</td>' : '') + (pg ? '<td class="n s">' + (sinal(l) < 0 ? v : '') + '</td>' : '') + '</tr>';
      }).join('') + '</tbody></table>';
    }
    if (D.fotos && fotos.length) h += '<h2>Comprovantes (' + fotos.length + ')</h2><div class="fotos">' + fotos.map(function (x) { return '<figure><img src="' + esc(anexoUrl(x[0])) + '" alt=""><figcaption>' + fmtDate(x[1].data) + ', ' + esc(exNomeDe(x[1])) + ', ' + m(Math.abs(num(x[1].valor))) + '</figcaption></figure>'; }).join('') + '</div>';
    return h;
  }
  /** Gráficos do documento, desenhados no tamanho da folha. Com um mês só, mostra os 6 últimos para dar comparação. */
  function docGraficos(r) {
    var ms = ymRange(r.de, r.ate), curto = ms.length < 3; if (curto) ms = ymRange(ymAdd(r.ate, -5), r.ate);
    if (ms.length > 24) ms = ms.slice(-24);
    var tm = ms.map(function (k) { return finTotals([k]); }), t = r.t, hoje = todayISO(), agora = ym(new Date());
    var svg = function (w, h, fn) { var el = { clientWidth: w, clientHeight: h, innerHTML: '' }; fn(el); return '<div class="viz">' + el.innerHTML + '</div>'; };
    var fig = function (tit, sub, dentro, cls) { return '<section class="gf' + (cls ? ' ' + cls : '') + '"><h3>' + esc(tit) + '</h3>' + (sub ? '<p>' + sub + '</p>' : '') + dentro + '</section>'; };
    var leg = function (a) { return '<div class="gf-leg">' + a.map(function (x) { return '<span><i class="sw ' + x[0] + '"></i>' + x[1] + '</span>'; }).join('') + '</div>'; };
    var out = '';
    if (tm.some(function (x) { return x.receita || x.despesa; })) out += fig('Receitas e despesas', curto ? 'Últimos 6 meses' : 'Mês a mês', leg([['s1', 'Receitas'], ['s2', 'Despesas']]) + svg(700, 210, function (el) {
      drawGrouped(el, ms, [{ cls: 's1', label: 'Receitas', values: tm.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tm.map(function (x) { return x.despesa; }) }]);
    }), 'larga');
    if (t.receita || t.despesa) out += fig('Composição do período', '', rosca([['s1', 'Receitas', t.receita], ['s2', 'Despesas', t.despesa]], 'Resultado', t.lucro));
    if (t.despesa) out += fig('Maiores despesas', 'Por categoria', hbars(t.porCat, t.despesa, 's2', 6, ''));
    var sm = ms.filter(function (k) { return k <= agora; });
    if (sm.length > 1) out += fig('Saldo em caixa', 'No fim de cada mês', svg(700, 180, function (el) { drawLine(el, sm, sm.map(function (k) { return saldoAte(k === agora ? hoje : lastDayISO(k)); }), 'Saldo'); }), 'larga');
    return out ? '<h2>Gráficos</h2><div class="gfs">' + out.replace(/ data-tip="[^"]*"/g, '') + '</div>' : '';
  }
  var DOC_PARTES = [['resumo', 'Resumo'], ['graf', 'Gráficos'], ['cat', 'Por categoria'], ['lanc', 'Lançamentos'], ['aberto', 'A pagar e a receber'], ['dre', 'DRE'], ['fotos', 'Comprovantes']];
  function docCorpo() {
    var r = docDados(), D = UI.doc;
    return '<div class="doc-op"><div class="chips">' + DOC_PARTES.map(function (x) { return '<button class="toggle" data-act="doc-parte" data-v="' + x[0] + '" aria-pressed="' + !!D[x[0]] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="fin-filtros">' + ddFiltro('ff.mes', 'De', 'exp', 'de') + ddFiltro('ff.mes', 'Até', 'exp', 'ate') + ddFiltro('ex.ordem', 'Lançamentos', 'doc', 'ordem') + '</div></div>' +
      '<div class="folha-fundo"><article class="folha">' + docFolha(r) + '</article></div>';
  }
  function docTemAnexo() { var r = docDados(); return r.L.concat(r.A).some(function (l) { return arr(l.anexos).length; }); }
  /** Abre por cima da página em que a pessoa está; o fundo fica embaçado. */
  function docJanela() {
    docDados();
    var ov = openSheet('Exportar', docCorpo(), '<button class="btn btn-ghost" data-act="fin-exp-ofx">Arquivo OFX</button><button class="btn btn-ghost" data-act="fin-exp-anexos"' + (docTemAnexo() ? '' : ' hidden') + '>Baixar comprovantes</button><span class="grow"></span>' +
      '<button class="btn" data-act="fin-exp-xlsx">' + icon('download') + 'Planilha</button><button class="btn btn-primary" data-act="fin-exp-pdf">' + icon('download') + 'PDF</button>');
    ov.className += ' overlay-janela'; $('.sheet', ov).className += ' janela';
    $('.sheet-head h2', ov).insertAdjacentHTML('afterend', '<button class="btn btn-ghost btn-icon hide-mobile" data-act="doc-cheia" aria-label="Aumentar ou diminuir a janela" title="Aumentar ou diminuir a janela">' + icon('cheia') + '</button>');
    if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur();
  }
  /** Mudou uma opção ou um filtro: redesenha só o que está dentro da janela. */
  function docPinta() {
    var j = $('.janela .sheet-body'); if (!j) return;
    var y = j.scrollTop; j.innerHTML = docCorpo(); j.scrollTop = y;
    $('.janela [data-act="fin-exp-anexos"]').hidden = !docTemAnexo();
  }
  ACT['doc-cheia'] = function () { $('.janela').classList.toggle('cheia'); };
  ACT['doc-parte'] = function (el) { var k = el.getAttribute('data-v'); UI.doc[k] = !UI.doc[k]; docPinta(); };
  ACT['fin-exp-pdf'] = function () {
    var r = docDados(), nome = 'Financeiro ' + r.nome + ' ' + rangeName(r);
    if (!navigator.standalone) { // o nome da página vira o nome do arquivo
      var t = document.title; document.title = nome; document.documentElement.classList.add('so-folha');
      var volta = function () { document.title = t; document.documentElement.classList.remove('so-folha'); window.removeEventListener('afterprint', volta); };
      window.addEventListener('afterprint', volta); window.print(); return;
    }
    // iPhone com o app na tela de início: a impressão só funciona em uma página à parte.
    var css = $all('link[rel="stylesheet"]').map(function (l) { return '<link rel="stylesheet" href="' + esc(l.href) + '">'; }).join('');
    var w = window.open('', '_blank'); if (!w) { toast('Permita abrir janelas para gerar o PDF.', true); return; }
    w.document.write('<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>' + esc(nome) + '</title>' + css + '</head><body style="background:#fff"><p class="so-tela" style="padding:12px"><button class="btn btn-primary" onclick="window.print()">Salvar PDF</button></p><article class="folha">' + docFolha(r) + '</article></body></html>'); w.document.close();
  };
  ACT['fin-exp-ofx'] = function () {
    var r = docDados(), d8 = function (s) { return s.replace(/-/g, ''); };
    var tr = r.L.map(function (l) {
      var v = (sinal(l) * Math.abs(num(l.valor))).toFixed(2);
      return '<STMTTRN>\n<TRNTYPE>' + (v >= 0 ? 'CREDIT' : 'DEBIT') + '\n<DTPOSTED>' + d8(dataCaixa(l)) + '\n<TRNAMT>' + v + '\n<FITID>' + (l.ref && l.ref.indexOf('ofx:') === 0 ? l.ref.slice(4) : 'rcg' + l.id) + '\n<NAME>' + esc(trunc(l.descricao, 32)) + '\n<MEMO>' + esc(trunc([l.categoria, l.cliente].filter(Boolean).join(' - '), 250)) + '\n</STMTTRN>';
    });
    download('extrato_' + rangeName(r) + '.ofx', 'OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nSECURITY:NONE\nENCODING:UTF-8\nCHARSET:NONE\nCOMPRESSION:NONE\nOLDFILEUID:NONE\nNEWFILEUID:NONE\n\n<OFX>\n<BANKMSGSRSV1>\n<STMTTRNRS>\n<STMTRS>\n<CURDEF>BRL\n<BANKTRANLIST>\n<DTSTART>' + d8(r.de + '-01') + '\n<DTEND>' + d8(lastDayISO(r.ate)) + '\n' + tr.join('\n') + '\n</BANKTRANLIST>\n</STMTRS>\n</STMTTRNRS>\n</BANKMSGSRSV1>\n</OFX>\n', 'application/x-ofx');
    toast('OFX baixado.');
  };
  ACT['fin-exp-anexos'] = function () {
    var r = docDados(), files = [];
    r.L.concat(r.A).forEach(function (l) { files = files.concat(arr(l.anexos)); });
    if (!files.length) { toast('Nenhum comprovante anexado nesse período.', true); return; }
    toast('Baixando ' + files.length + ' arquivo' + (files.length > 1 ? 's' : '') + '…');
    files.forEach(function (a, i) { setTimeout(function () { var el = document.createElement('a'); el.href = anexoUrl(a, true); el.download = a.nome || ''; document.body.appendChild(el); el.click(); el.remove(); }, i * 700); });
  };

  /* ---------- planilha .xlsx feita e lida no próprio aparelho ---------- */
  var XL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', XL_NS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', XL_R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', XL_P = 'http://schemas.openxmlformats.org/package/2006/';
  function crc32(b) {
    if (!crc32.t) { crc32.t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; crc32.t[n] = c >>> 0; } }
    var r = -1; for (var i = 0; i < b.length; i++) r = crc32.t[(r ^ b[i]) & 255] ^ (r >>> 8);
    return (r ^ -1) >>> 0;
  }
  function zipar(fs) {
    var out = [], cd = [], o = 0, te = new TextEncoder();
    var cab = function (local, b, n, pos) {
      var a = new Uint8Array(local ? 30 : 46), d = new DataView(a.buffer), p = local ? 4 : 6;
      d.setUint32(0, local ? 0x04034b50 : 0x02014b50, true); if (!local) d.setUint16(4, 20, true);
      d.setUint16(p, 20, true); d.setUint16(p + 2, 0x800, true); d.setUint16(p + 8, 0x21, true); d.setUint32(p + 10, crc32(b), true); d.setUint32(p + 14, b.length, true); d.setUint32(p + 18, b.length, true); d.setUint16(p + 22, n.length, true);
      if (!local) d.setUint32(42, pos, true);
      return a;
    };
    fs.forEach(function (f) { var n = te.encode(f[0]), b = te.encode(f[1]); out.push(cab(true, b, n), n, b); cd.push(cab(false, b, n, o), n); o += 30 + n.length + b.length; });
    var t = cd.reduce(function (a, x) { return a + x.length; }, 0), e = new Uint8Array(22), d = new DataView(e.buffer);
    d.setUint32(0, 0x06054b50, true); d.setUint16(8, fs.length, true); d.setUint16(10, fs.length, true); d.setUint32(12, t, true); d.setUint32(16, o, true);
    return new Blob(out.concat(cd, [e]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function xlTxt(s) { return esc(String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')); }
  function xlDia(s) { return Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / 864e5) + 25569; }
  // Célula: texto, número ou {v, f: fórmula, s: estilo}. Estilos: 1 título, 2 cabeçalho, 3 dinheiro, 4 data, 5 total, 6 total em dinheiro, 7 texto afastado.
  function xlAba(linhas, larg, op) {
    op = op || {};
    return XL + '<worksheet xmlns="' + XL_NS + '"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0" workbookViewId="0">' + (op.trava ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews><cols>' + larg.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols><sheetData>' + linhas.map(function (r, i) {
      return '<row r="' + (i + 1) + '">' + r.map(function (c, j) {
        if (c === '' || c == null) return ''; if (typeof c !== 'object') c = { v: c };
        var a = '<c r="' + String.fromCharCode(65 + j) + (i + 1) + '"' + (c.s ? ' s="' + c.s + '"' : '');
        if (c.f) return a + '><f>' + esc(c.f) + '</f><v>' + c.v + '</v></c>';
        return typeof c.v === 'number' ? a + '><v>' + c.v + '</v></c>' : a + ' t="inlineStr"><is><t xml:space="preserve">' + xlTxt(c.v) + '</t></is></c>';
      }).join('') + '</row>';
    }).join('') + '</sheetData>' + (op.filtro ? '<autoFilter ref="' + op.filtro + '"/>' : '') + '<pageSetup paperSize="9" orientation="' + (op.deitada ? 'landscape' : 'portrait') + '" fitToHeight="0"/></worksheet>';
  }
  function xlLivro(abas) {
    var ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.', fonte = function (x) { return '<font>' + x + '<name val="Calibri"/></font>'; }, cheio = function (c) { return '<fill><patternFill patternType="solid"><fgColor rgb="' + c + '"/></patternFill></fill>'; };
    var st = XL + '<styleSheet xmlns="' + XL_NS + '"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;R$&quot;\\ #,##0.00;[Red]\\-&quot;R$&quot;\\ #,##0.00"/><numFmt numFmtId="165" formatCode="dd/mm/yyyy"/></numFmts><fonts count="4">' + fonte('<sz val="11"/>') + fonte('<b/><sz val="16"/><color rgb="FF04316A"/>') + fonte('<b/><sz val="11"/><color rgb="FFFFFFFF"/>') + fonte('<b/><sz val="11"/>') + '</fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' + cheio('FF04316A') + cheio('FFF3EDF1') +
      '</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="8"><xf xfId="0"/><xf xfId="0" fontId="1" applyFont="1"/><xf xfId="0" fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" applyNumberFormat="1"/><xf xfId="0" numFmtId="165" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="left"/></xf><xf xfId="0" fontId="3" fillId="3" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="164" fontId="3" fillId="3" applyFont="1" applyFill="1" applyNumberFormat="1"/><xf xfId="0" applyAlignment="1"><alignment horizontal="left" indent="2"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    return zipar([
      ['[Content_Types].xml', XL + '<Types xmlns="' + XL_P + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + ct + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + ct + 'styles+xml"/>' + abas.map(function (a, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + ct + 'worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', XL + '<Relationships xmlns="' + XL_P + 'relationships"><Relationship Id="r1" Type="' + XL_R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', XL + '<workbook xmlns="' + XL_NS + '" xmlns:r="' + XL_R + '"><sheets>' + abas.map(function (a, i) { return '<sheet name="' + a[0] + '" sheetId="' + (i + 1) + '" r:id="r' + (i + 1) + '"/>'; }).join('') + '</sheets><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>'],
      ['xl/_rels/workbook.xml.rels', XL + '<Relationships xmlns="' + XL_P + 'relationships">' + abas.map(function (a, i) { return '<Relationship Id="r' + (i + 1) + '" Type="' + XL_R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="s" Type="' + XL_R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', st]
    ].concat(abas.map(function (a, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', a[1]]; })));
  }
  var EX_CAB = ['Data', 'Nome', 'Categoria', 'Grupo', 'Entrou', 'Saiu', 'Cliente ou fornecedor', 'Forma', 'Como está no banco', 'Observações', 'Código (não mude)'], EX_LARG = [12, 32, 30, 24, 15, 15, 28, 18, 46, 30, 18];
  function xlCab(l) { return l.map(function (t) { return { v: t, s: 2 }; }); }
  ACT['fin-exp-xlsx'] = function () {
    var r = docDados(), t = r.t, n = Math.max(2, r.L.length + 1), P = 'Lançamentos!', cent = function (v) { return Math.round(v * 100) / 100; };
    var D = function (v, f, tot) { return { v: cent(v), f: f, s: tot ? 6 : 3 }; }, faixa = function (c) { return P + '$' + c + '$2:$' + c + '$' + n; };
    var sg = function (g) { return 'SUMIFS(' + faixa(g === 'receita' || g === 'aporte' ? 'E' : 'F') + ',' + faixa('D') + ',"' + EX_GR[g][0] + '")'; };
    var l = [[{ v: r.nome, s: 1 }], ['Relatório financeiro. ' + r.rotulo], [], xlCab(['Resumo', 'Valor']), ['Receitas', D(t.receita, sg('receita'))], ['Despesas fixas', D(t.fixa, sg('fixa'))], ['Despesas variáveis', D(t.variavel, sg('variavel'))], [{ v: t.lucro < 0 ? 'Prejuízo' : 'Lucro', s: 5 }, D(t.lucro, 'B5-B6-B7', 1)], ['Investimentos', D(t.investimento, sg('investimento'))], ['Aportes dos sócios', D(t.aporte, sg('aporte'))], ['Retiradas dos sócios', D(t.retirada, sg('retirada'))]];
    if (r.saldo !== null) l.push([], xlCab(['Conferência com o banco', 'Valor']), ['Saldo no início', { v: cent(r.saldo), s: 3 }], ['Tudo que entrou', D(r.ent, 'SUM(' + faixa('E') + ')')], ['Tudo que saiu', D(r.sai, 'SUM(' + faixa('F') + ')')], [{ v: 'Saldo no fim', s: 5 }, D(r.saldo + r.ent - r.sai, 'B14+B15-B16', 1)]);
    l.push([], xlCab(['Categoria', 'Valor', 'Grupo']));
    docGrupos(r).forEach(function (x) { x.c.forEach(function (k) { var i = l.length + 1; l.push([k.slice(x.g.length + 1), D(r.cat[k], 'SUMIFS(' + faixa(x.g === 'receita' || x.g === 'aporte' ? 'E' : 'F') + ',' + faixa('C') + ',A' + i + ',' + faixa('D') + ',C' + i + ')'), EX_GR[x.g][0]]); }); });
    var L = [xlCab(EX_CAB)].concat(r.L.map(function (x) { var v = cent(Math.abs(num(x.valor))), e = sinal(x) > 0; return [{ v: xlDia(dataCaixa(x)), s: 4 }, exNomeDe(x), x.categoria || 'A classificar', EX_GR[exGrupo(x)][0], e ? { v: v, s: 3 } : '', e ? '' : { v: v, s: 3 }, { v: x.cliente || '', s: 7 }, x.forma, x.banco, x.observacoes, exCodigo(x)]; }));
    var abas = [['Resumo', xlAba(l, [36, 18, 28])], ['Lançamentos', xlAba(L, EX_LARG, { trava: true, filtro: 'A1:K' + n, deitada: true })]];
    if (r.A.length) abas.push(['A pagar e a receber', xlAba([xlCab(['Vence', 'Nome', 'Categoria', 'Parcela', 'A receber', 'A pagar', 'Cliente ou fornecedor'])].concat(r.A.map(function (x) { var p = exLerParc(x.parcela), v = cent(Math.abs(num(x.valor))), e = sinal(x) > 0; return [{ v: xlDia(x.data), s: 4 }, exNomeDe(x), x.categoria || 'A classificar', p ? p.n + ' de ' + p.de : '', e ? { v: v, s: 3 } : '', e ? '' : { v: v, s: 3 }, { v: x.cliente || '', s: 7 }]; })), [12, 32, 30, 12, 15, 15, 28], { trava: true, deitada: true })]);
    download('financeiro_' + rangeName(r) + '.xlsx', xlLivro(abas)); toast('Planilha baixada.');
  };
  function xlsxLer(buf) {
    var d = new DataView(buf), u = new Uint8Array(buf), e = u.length - 22, td = new TextDecoder(), F = {}, js = [];
    while (e > 0 && d.getUint32(e, true) !== 0x06054b50) e--;
    var p = d.getUint32(e + 16, true);
    var um = function (p) {
      var met = d.getUint16(p + 10, true), tam = d.getUint32(p + 20, true), nl = d.getUint16(p + 28, true), o = d.getUint32(p + 42, true), nome = td.decode(u.subarray(p + 46, p + 46 + nl)), s = o + 30 + d.getUint16(o + 26, true) + d.getUint16(o + 28, true), b = u.subarray(s, s + tam);
      if (/sharedStrings|worksheets\/sheet/.test(nome)) js.push((met ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text() : Promise.resolve(td.decode(b))).then(function (t) { F[nome] = new DOMParser().parseFromString(t, 'text/xml'); }));
      return p + 46 + nl + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    };
    for (var i = 0, n = d.getUint16(e + 10, true); i < n; i++) p = um(p);
    return Promise.all(js).then(function () {
      var tag = function (x, t) { return [].slice.call(x.getElementsByTagNameNS('*', t)); }, txt = function (x) { return tag(x, 't').map(function (y) { return y.textContent; }).join(''); };
      var ss = F['xl/sharedStrings.xml'] ? tag(F['xl/sharedStrings.xml'], 'si').map(txt) : [], out = [];
      Object.keys(F).filter(function (k) { return /worksheets/.test(k); }).sort().some(function (k) {
        var H = null;
        tag(F[k], 'row').forEach(function (r) {
          var c = {}; tag(r, 'c').forEach(function (x) { var v = tag(x, 'v')[0], t = x.getAttribute('t'); c[x.getAttribute('r').replace(/\d/g, '')] = t === 's' ? ss[+v.textContent] : t === 'inlineStr' ? txt(x) : v ? (t === 'str' ? v.textContent : +v.textContent) : ''; });
          if (!H) { var h = {}; Object.keys(c).forEach(function (q) { h[slugify(String(c[q])).replace(/\s*\(.*$/, '').trim()] = q; }); if (h.data && h.entrou && h.saiu) H = h; return; }
          var g = function (nm) { var v = H[nm] ? c[H[nm]] : ''; return v == null ? '' : v; }, nz = function (v) { return Math.abs(typeof v === 'number' ? v : parseValor(v)); };
          var da = g('data'), v = Math.round((nz(g('entrou')) - nz(g('saiu'))) * 100) / 100, cat = String(g('categoria')).trim(), gr = slugify(String(g('grupo'))), nome = String(g('nome')).trim();
          da = typeof da === 'number' && da > 20000 ? new Date((da - 25569) * 864e5).toISOString().slice(0, 10) : csvDate(da); if (!da || !v) return;
          if (/^(a classificar|sem categoria)$/i.test(cat)) cat = '';
          var lado = exLado(v), ok = lado.filter(function (x) { return slugify(EX_GR[x][0]) === gr; })[0] || lado.filter(function (x) { return exOpcoes(x).some(function (o) { return o.t === cat; }); })[0] || (v > 0 ? 'receita' : 'variavel');
          out.push({ data: da, valor: v, nome: nome, cat: cat ? ok + '|' + cat.slice(0, 60) : '', cliente: String(g('cliente ou fornecedor')).trim().slice(0, 60), descricao: String(g('como esta no banco') || nome || cat), fitid: '', cod: String(g('codigo')).trim() });
        });
        return H;
      });
      return out;
    });
  }
  /* ================================================================== */
  /* Ler extrato em PDF ou imagem, no próprio aparelho (nada sai daqui).  */
  /* ================================================================== */
  var LEITOR = (function () { var s = document.currentScript; return s ? s.src.replace(/app\.js.*$/, '') + 'leitor/' : ''; })();
  var LT = { pdf: null, ocr: null, diz: null };
  function ltDiz(t) { var el = $('#ex-lendo'); if (el) { el.hidden = !t; el.textContent = t || ''; } var d = $('.ex-sobe .drop'); if (d) d.classList.toggle('lendo', !!t); }
  function ltTipo(f) { return /\.pdf$/i.test(f.name) || f.type === 'application/pdf' ? 'pdf' : /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i.test(f.name) ? 'imagem' : ''; }

  /* ---------- PDF ---------- */
  function ltPdfLib() {
    if (!LT.pdf) {
      LT.pdf = import(LEITOR + 'pdf.js').then(function (m) { m.GlobalWorkerOptions.workerSrc = LEITOR + 'pdf-worker.js'; return m; });
      LT.pdf.catch(function () { LT.pdf = null; });
    }
    return LT.pdf;
  }
  function ltSenha(errou) {
    return new Promise(function (ok) {
      var foi = false;
      openSheet('PDF com senha', '<div class="field"><label for="ex-senha">' + (errou ? 'Senha incorreta. Tente de novo' : 'Senha do PDF') + '</label><input id="ex-senha" type="password" autocomplete="off"><small class="muted">Muitos bancos usam os primeiros números do CPF ou do CNPJ.</small></div>',
        '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-senha-ok">Abrir</button>', function () { if (!foi) ok(null); });
      ACT['ex-senha-ok'] = function () { var v = $('#ex-senha').value; if (!v) return; foi = true; closeSheet(); ok(v); };
      $('#ex-senha').addEventListener('keydown', function (e) { if (e.key === 'Enter') ACT['ex-senha-ok'](); }); $('#ex-senha').focus();
    });
  }
  function ltPdf(file) {
    var lib, doc, ocr = false;
    return Promise.all([ltPdfLib(), file.arrayBuffer()]).then(function (r) {
      lib = r[0];
      var t = lib.getDocument({ data: new Uint8Array(r[1]), isEvalSupported: false });
      t.onPassword = function (usa, motivo) { ltSenha(motivo === 2).then(function (s) { usa(s === null ? new Error('cancelou') : s); }); };
      return t.promise;
    }).then(function (d) {
      doc = d; var W = [], n = d.numPages, topo = 0;
      if (n > 60) throw { msg: 'Esse PDF tem ' + n + ' páginas. Envie no máximo 60 por vez.' };
      var pag = function (k) {
        if (k > n) return W;
        ltDiz('Lendo a página ' + k + ' de ' + n);
        return doc.getPage(k).then(function (p) {
          var vp = p.getViewport({ scale: 1 });
          return p.getTextContent().then(function (tc) {
            var ws = ltItens(tc.items, vp, lib);
            if (ws.reduce(function (a, w) { return a + w.t.length; }, 0) >= 40) return ws;
            ocr = true; // página escaneada: vira imagem
            var e = Math.min(2.6, 3800 / Math.max(vp.width, vp.height)), v2 = p.getViewport({ scale: e }), cv = document.createElement('canvas');
            cv.width = Math.round(v2.width); cv.height = Math.round(v2.height);
            return p.render({ canvasContext: cv.getContext('2d', { willReadFrequently: true }), viewport: v2 }).promise.then(function () { return ltOcr(cv, 'página ' + k + ' de ' + n); }).then(function (o) { o.forEach(function (w) { w.x0 /= e; w.x1 /= e; w.y /= e; w.h /= e; }); return o; });
          }).then(function (ws) { ws.forEach(function (w) { w.y += topo; w.pg = k; W.push(w); }); topo += vp.height + 200; p.cleanup(); return pag(k + 1); });
        });
      };
      return pag(1);
    }).then(function (W) { doc.destroy(); return { w: W, ocr: ocr }; }, function (e) { if (doc) doc.destroy(); throw e; });
  }
  function ltItens(items, vp, lib) {
    var out = [], sp = true;
    items.forEach(function (it) {
      if (!it.str) { if (it.hasEOL) sp = true; return; }
      var m = lib.Util.transform(vp.transform, it.transform), h = Math.hypot(m[2], m[3]) || 8, n = it.str.length, re = /\S+/g, a;
      if (Math.abs(m[1]) > Math.abs(m[0])) return; // texto de lado (marca d'água, código)
      if (!it.str.trim()) { sp = true; return; }
      while ((a = re.exec(it.str))) out.push({ t: a[0], x0: m[4] + it.width * a.index / n, x1: m[4] + it.width * (a.index + a[0].length) / n, y: m[5] - h * 0.35, h: h, sp: a.index > 0 || sp });
      sp = /\s$/.test(it.str) || !!it.hasEOL;
    });
    return out;
  }

  /* ---------- imagem ---------- */
  function ltOcrLib() {
    if (!LT.ocr) {
      LT.ocr = (window.Tesseract ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = LEITOR + 'imagem.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); })).then(function () {
        return new Promise(function (ok, no) {
          setTimeout(no, 90000); // internet lenta ou aparelho sem suporte: avisa em vez de esperar para sempre
          window.Tesseract.createWorker('por', 1, { workerPath: LEITOR + 'imagem-worker.js', corePath: LEITOR + 'imagem-core.js', langPath: LEITOR.replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', errorHandler: no, logger: function (m) { if (m.status === 'recognizing text' && LT.diz) ltDiz('Lendo a ' + LT.diz + ': ' + Math.round(m.progress * 100) + '%'); } }).then(ok, no);
        });
      }).then(function (w) { return w.setParameters({ tessedit_pageseg_mode: '11', preserve_interword_spaces: '1' }).then(function () { return w; }); });
      LT.ocr.catch(function () { LT.ocr = null; });
    }
    return LT.ocr;
  }
  function ltFim() { var p = LT.ocr; LT.ocr = null; LT.diz = null; if (p) p.then(function (w) { w.terminate(); }).catch(function () {}); ltDiz(''); }
  /** Tons de cinza, letra escura no fundo claro (o modo escuro do banco é invertido). */
  function ltLimpa(cv) {
    var c = cv.getContext('2d', { willReadFrequently: true }), d = c.getImageData(0, 0, cv.width, cv.height), p = d.data, s = 0, i, v;
    for (i = 0; i < p.length; i += 4) { v = (p[i] * 299 + p[i + 1] * 587 + p[i + 2] * 114) / 1000; p[i] = v; s += v; }
    var inv = s / (p.length / 4) < 110;
    for (i = 0; i < p.length; i += 4) { v = inv ? 255 - p[i] : p[i]; p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
    c.putImageData(d, 0, 0); return cv;
  }
  function ltOcr(cv, nome) {
    ltDiz('Lendo a ' + nome);
    return ltOcrLib().then(function (w) { LT.diz = nome; return w.recognize(ltLimpa(cv), {}, { text: false, blocks: true }); }).then(function (r) {
      var out = [], inc = [];
      arr(r.data.blocks).forEach(function (b) { arr(b.paragraphs).forEach(function (p) { arr(p.lines).forEach(function (l) { var bl = l.baseline; if (bl && bl.x1 - bl.x0 > cv.width * 0.12) inc.push((bl.y1 - bl.y0) / (bl.x1 - bl.x0)); arr(l.words).forEach(function (q) {
        var t = q.text.trim(); if (!t || (q.confidence < 35 && !/\d/.test(t))) return;
        out.push({ t: t, x0: q.bbox.x0, x1: q.bbox.x1, y: (q.bbox.y0 + q.bbox.y1) / 2, h: q.bbox.y1 - q.bbox.y0, sp: true });
      }); }); }); });
      inc.sort(function (a, b) { return a - b; }); var k = inc.length > 2 ? inc[inc.length >> 1] : 0; // foto um pouco torta
      if (Math.abs(k) > 0.002 && Math.abs(k) < 0.12) out.forEach(function (w) { w.y -= k * (w.x0 + w.x1) / 2; });
      return out;
    });
  }
  function ltImagem(file, nome) {
    return (window.createImageBitmap ? createImageBitmap(file) : Promise.reject()).catch(function () {
      return new Promise(function (ok, no) { var i = new Image(), u = URL.createObjectURL(file); i.onload = function () { ok(i); }; i.onerror = function () { no({ msg: 'Este aparelho não abre essa imagem. Envie em JPG ou PNG.' }); }; i.src = u; });
    }).then(function (b) {
      var e = Math.min(b.width < 1500 ? Math.min(2.5, 1600 / b.width) : 1, Math.sqrt(14e6 / (b.width * b.height)));
      var cv = document.createElement('canvas'); cv.width = Math.round(b.width * e); cv.height = Math.round(b.height * e);
      var c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.imageSmoothingQuality = 'high'; c.drawImage(b, 0, 0, cv.width, cv.height);
      return ltOcr(cv, nome);
    }).then(function (W) { return { w: W, ocr: true }; });
  }

  /* ---------- do texto para os lançamentos ---------- */
  var LT_MES = 'janeiro|fevereiro|marco|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez';
  var LT_SEM = '(?:(?:segunda|terca|quarta|quinta|sexta|sabado|domingo|seg|ter|qua|qui|sex|sab|dom)(?:-feira)?[.,]*\\s+(?:[-,]\\s*)?)?';
  var LT_D1 = new RegExp('^' + LT_SEM + '(\\d{1,2})([/.-])(\\d{1,2})(?:\\2(\\d{4}|\\d{2}))?(?![\\d,/])');
  var LT_D2 = new RegExp('^' + LT_SEM + '(\\d{1,2})[ºo°]?\\s*(?:de\\s+|/|-)?\\s*(' + LT_MES + ')\\b\\.?(?:\\s*(?:de\\s+|/|-|,)?\\s*(20\\d{2}))?(?![\\d,])');
  var LT_D3 = /^(hoje|ontem)\b/, LT_D4 = /^(20\d{2})-(\d{2})-(\d{2})\b/;
  // Tira acento sem mudar o tamanho do texto, para as posições continuarem valendo.
  function ltPlano(s) { return s.split('').map(function (c) { var x = c.normalize('NFD').charAt(0); return x.toLowerCase(); }).join(''); }
  /** Data no começo do texto: { d, m, a, n } (n = quantas letras ocupa) ou null. */
  function ltData(s) {
    var p = ltPlano(s), m, r = null, h = parseISO(todayISO());
    if ((m = p.match(LT_D4))) r = { a: +m[1], m: +m[2], d: +m[3] };
    else if ((m = p.match(LT_D1))) { if (m[2] === '.' && !m[4]) return null; r = { d: +m[1], m: +m[3], a: m[4] ? (m[4].length === 2 ? 2000 : 0) + +m[4] : 0 }; }
    else if ((m = p.match(LT_D2))) r = { d: +m[1], m: 'janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m[2].slice(0, 3)) / 3 + 1, a: +(m[3] || 0) };
    else if ((m = p.match(LT_D3))) { if (m[1] === 'ontem') h.setDate(h.getDate() - 1); r = { d: h.getDate(), m: h.getMonth() + 1, a: h.getFullYear() }; }
    if (!r || r.m < 1 || r.m > 12 || r.d < 1 || r.d > 31) return null;
    r.n = m[0].length; return r;
  }
  function ltValores(t, ocr) {
    var re = ocr ? /([-–—−+~])?\s?(R\s?[$S5§8]\s?)?([-–—−+~])?\s?(\d{1,3}(?:[.,]\d{3})+|\d+)\s?([.,])\s?(\d{2})(?!\d|[.,]\d|\s?%)(\s?[-−+](?![\wÀ-ú\d]))?(?:\s?\(?([CD])\b\)?)?/g : /([-–—−+])?\s?(R\$\s?)?([-–—−+])?\s?(\d{1,3}(?:\.\d{3})+|\d+)(,)(\d{2})(?!\d|[.,]\d|\s?%)(\s?[-−+](?![\wÀ-ú\d]))?(?:\s?\(?([CD])\b\)?)?/g, out = [], m;
    while ((m = re.exec(t))) {
      if (m[5] === '.' && !m[2]) continue; // "45.90" sem R$ não é valor em reais
      var ini = m.index + (m[0].length - m[0].replace(/^\s+/, '').length), a = t.charAt(ini - 1);
      if (/[\d.,\/:*]/.test(a) || /[\wÀ-ú]/.test(a)) continue;
      var v = +(m[4].replace(/[.,]/g, '') + '.' + m[6]), s = (m[1] || '') + (m[3] || '') + (m[7] || '');
      if (!v) { out.push({ v: 0, i: ini, f: m.index + m[0].length, s: 0 }); continue; }
      var par = /\(\s*$/.test(t.slice(0, ini + 1)) && t.charAt(m.index + m[0].length) === ')';
      out.push({ v: v, i: ini, f: m.index + m[0].length, s: m[8] ? (m[8] === 'D' ? -1 : 1) : /[-–—−~]/.test(s) || par ? -1 : /\+/.test(s) ? 1 : 0 });
    }
    return out;
  }
  function ltSo(w) { return /^[-–—−+~]$/.test(w.t); } // sinal sozinho: baixinho, mas é da mesma linha
  function ltLinhas(W) {
    var L = [];
    W.slice().sort(function (a, b) { return a.y - b.y; }).forEach(function (w) {
      var l = null; for (var i = L.length - 1; i >= 0 && i > L.length - 5; i--) if (Math.abs(L[i].y - w.y) < 0.45 * (ltSo(w) || (L[i].w.length === 1 && ltSo(L[i].w[0])) ? Math.max(L[i].h, w.h) : Math.min(L[i].h, w.h)) + 0.5) { l = L[i]; break; }
      if (l) { l.w.push(w); l.y = (l.y * (l.w.length - 1) + w.y) / l.w.length; l.h = Math.max(l.h, w.h); } else L.push({ w: [w], y: w.y, h: w.h });
    });
    L.sort(function (a, b) { return a.y - b.y; });
    L.forEach(function (l) {
      l.w.sort(function (a, b) { return a.x0 - b.x0; }); l.t = ''; l.p = []; // p = de que letra a que letra vai cada palavra
      l.w.forEach(function (w, i) { var q = l.w[i - 1]; if (q && (w.sp || w.x0 - q.x1 > 0.14 * w.h)) l.t += ' '; l.p.push(l.t.length); l.t += w.t; });
    });
    return L;
  }
  function ltX(l, v) { var a = null, b = null; l.p.forEach(function (p, k) { if (p < v.f && p + l.w[k].t.length > v.i) { if (!a) a = l.w[k]; b = l.w[k]; } }); return a ? { x0: a.x0, x1: b.x1 } : null; }
  var LT_POS = /recebid|deposito|estorno|rendimento|resgate|salario|reembolso|devolucao|cashback|provento/, LT_NEG = /enviad|pagamento|pagto|\bpag\b|compra|debito|saque|tarifa|taxa|\biof\b|juros|imposto|aplicacao|boleto|\bpara\b|mensalidade|\bdas\b|darf|anuidade|recarga/;
  var LT_LIXO = /^(agencia|ag[.: ]|conta\b|cnpj|cpf|pagina|pag\. ?\d|www|http|ouvidoria|sac\b|extrato|periodo|cliente|ver (mais|tudo|detalhes)|filtr|buscar|pesquisar|todos\b|entradas?\b|saidas?\b|movimentac|lancamentos\b|historico\b|gerado|emitido|inicio\b|voltar|compartilhar|exportar|minha conta|saldo\b)/;
  /** Lê as palavras com posição e devolve { rows: [{ data, valor, descricao, duv }], ... } */
  function ltLancamentos(W, ocr, antes) {
    var L = ltLinhas(W), tudo = L.map(function (l) { return l.t; }).join('\n'), m, re = /(\d{2})\/(\d{2})\/(20\d{2})/g, fim = null, seq = [], cols = null, cur = null, sec = 0, futuro = false, menos = false, topo = false;
    while ((m = re.exec(tudo))) { if (+m[2] <= 12) { var iso = m[3] + '-' + m[2] + '-' + m[1]; if (iso <= todayISO() && (!fim || iso > fim)) fim = iso; } }
    if (!fim && (m = ltPlano(tudo).match(new RegExp('\\b(' + LT_MES + ')\\b\\.?\\s*(?:de\\s+|/|-)?\\s*(20\\d{2})\\b')))) fim = m[2] + '-' + pad('janfevmarabrmaijunjulagosetoutnovdez'.indexOf(m[1].slice(0, 3)) / 3 + 1) + '-31';
    var per = ltPlano(tudo).match(/(\d{2})\/(\d{2})\/(20\d{2})\s*(?:a|ate|-|e)\s*(\d{2})\/(\d{2})\/(20\d{2})/); per = per ? { de: per[3] + '-' + per[2] + '-' + per[1], ate: per[6] + '-' + per[5] + '-' + per[4] } : null;
    if (per && per.de <= per.ate) fim = per.ate; else per = null;
    var ref = fim || todayISO();
    var iso = function (d) { var a = d.a || (+ref.slice(0, 4) - (pad(d.m) + '-' + pad(d.d) > ref.slice(5) ? 1 : 0)), s = a + '-' + pad(d.m) + '-' + pad(d.d); return new Date(s + 'T12:00:00').getDate() === d.d ? s : ''; };
    L.forEach(function (l) {
      var t = l.t.trim(), base = l.t.length - l.t.replace(/^\s+/, '').length, dt = null, d, corta = 0, n, vs, px;
      if (ocr) { var q = t.replace(/^(?:[^\wÀ-ú+\-–—−R]{1,3}\s+)+/, ''); base += t.length - q.length; t = q; }
      n = ltPlano(t);
      if (/^(\d{1,2}[\/.]\d{1,2}([\/.]\d{2,4})?)\s*(a|ate|-)\s*\d{1,2}[\/.]\d{1,2}/.test(n) || /^periodo/.test(n)) { seq.push({ k: 'sep', y: l.y }); return; }
      while ((d = ltData(t.slice(corta).replace(/^\s+/, '')))) { var e = t.slice(corta).length - t.slice(corta).replace(/^\s+/, '').length; if (!dt) dt = iso(d); corta += e + d.n; }
      if (corta && /^\s*(as\s*)?\d{1,2}[:h]\d{2}/.test(ltPlano(t.slice(corta)))) corta += ltPlano(t.slice(corta)).match(/^\s*(as\s*)?\d{1,2}[:h]\d{2}(:\d{2})?/)[0].length;
      vs = ltValores(t.slice(corta), ocr); vs.forEach(function (v) { v.i += corta; v.f += corta; });
      var rest = t.slice(corta); if (vs.length) { rest = ''; var at = corta; vs.forEach(function (v) { rest += t.slice(at, v.i) + ' '; at = v.f; }); rest += t.slice(at); }
      rest = rest.replace(/\bR\$/g, ' ').replace(/^\s*(às\s*)?\d{1,2}:\d{2}(:\d{2})?\b/i, ' ').replace(/^[\s·•|:;,.\-–—_*]+|[\s·•|:;,\-–—_*]+$/g, '').replace(/\s+/g, ' ');
      if (ocr) rest = rest.replace(/^(?:\S{1,2}\s+)(?=[A-ZÀ-Ú][a-zà-ú]{2,})/, function (x) { return /^(a|o|e|da|de|do|n)\s/i.test(x) ? x : ''; });
      n = ltPlano(rest);
      if (/(lancamentos|saidas|entradas|transacoes|agendamentos)\s+futur|^agendad[oa]s$|^proximos lancamentos/.test(n)) { futuro = true; seq.push({ k: 'sep', y: l.y }); return; }
      if (!vs.length) {
        topo = /\b(saldo|limite|disponivel|fatura)\b/.test(n); // o número grande logo abaixo não é lançamento
        var hc = {}, nc = 0; l.w.forEach(function (w) { var s = ltPlano(w.t), k = /^(creditos?|entradas?)\b/.test(s) ? 'c' : /^(debitos?|saidas?)\b/.test(s) ? 'd' : /^saldos?\b/.test(s) ? 's' : /^valor(es)?\b/.test(s) ? 'v' : /^(data|historico|descricao|lancamentos?|documento|movimentac(ao|oes))\b/.test(s) ? 'o' : ''; if (k) { nc++; if (k !== 'o') hc[k] = w; } });
        if (nc >= 2 && nc >= l.w.length / 3) { cols = hc; futuro = false; seq.push({ k: 'sep', y: l.y }); return; }
        if (dt) { cur = dt; sec = 0; futuro = false; seq.push({ k: 'data', y: l.y, d: dt }); if (rest.length < 3 || !/[a-zà-ú]{2}/i.test(rest)) return; }
        if (/^(entradas|creditos)$/.test(n)) sec = 1; else if (/^(saidas|debitos)$/.test(n)) sec = -1;
        if (/[a-zà-ú]{2}/i.test(rest) && !LT_LIXO.test(n) && l.y > 0) seq.push({ k: 'txt', y: l.y, h: l.h, t: rest }); else if (LT_LIXO.test(n)) seq.push({ k: 'lixo', y: l.y });
        return;
      }
      if (!dt && (m = t.match(/\b\d{2}\/\d{2}\/20\d{2}\b/)) && (d = ltData(m[0]))) { dt = iso(d); rest = rest.replace(m[0], ' ').replace(/\s+/g, ' ').trim(); }
      if (dt) { cur = dt; sec = 0; }
      var tot = n.match(/\btotal (?:de |das? |dos? )?(entrada|credito|saida|debito)/);
      if (tot) { sec = /^[ec]/.test(tot[1]) ? 1 : -1; futuro = false; seq.push({ k: 'data', y: l.y, d: cur, tot: true }); return; }
      if ((/\bsaldo\b/.test(n) && !/saldo devedor/.test(n)) || /^s a l d o/.test(n)) { var u = vs[vs.length - 1]; seq.push({ k: 'saldo', y: l.y, s: u.v * (u.s || 1) }); return; }
      if (/^(sub ?total|total|limite|disponivel|valor total|resumo|pagamento minimo)\b/.test(n) || /^((entradas?|saidas?|creditos?|debitos?|e)[\s:]*)+$/.test(n)) { seq.push({ k: 'sep', y: l.y }); return; }
      if (futuro) return;
      if (topo && !dt && !/[a-zà-ú]{2}/i.test(rest)) { topo = false; seq.push({ k: 'sep', y: l.y }); return; }
      topo = false;
      var val = null, sal = null;
      if (cols && (cols.c || cols.d || cols.s)) vs.forEach(function (v) {
        px = ltX(l, { i: v.i + base, f: v.f + base }); if (!px) return; var mk = '', md = 1e9;
        Object.keys(cols).forEach(function (k) { var c = cols[k], z = Math.min(Math.abs(c.x1 - px.x1), Math.abs(c.x0 - px.x0), Math.abs((c.x0 + c.x1 - px.x0 - px.x1) / 2)); if (z < md) { md = z; mk = k; } });
        v.col = mk;
      });
      vs.forEach(function (v, i) { if (v.col === 's' || (!v.col && i && i === vs.length - 1)) sal = v; else if (!val && v.v) { val = v; if (!v.s && v.col === 'c') v.s = 1; if (v.col === 'd') v.s = -1; } });
      if (!val && sal && cols && (cols.v || cols.c || cols.d) && vs.length === 1) { seq.push({ k: 'saldo', y: l.y, s: sal.v * (sal.s || 1), t: rest }); return; }
      if (!val) { if (sal && sal.v) { val = sal; sal = null; } else return; }
      if (val.s < 0) menos = true;
      seq.push({ k: 'tx', y: l.y, h: l.h, d: cur, dl: !!dt, v: val.v, s: val.s, sec: sec, t: /[a-zà-ú]{2}/i.test(rest) ? rest.replace(/\s+\d{4,}$/, '') : '', a: [], b: [], sal: sal ? sal.v * (sal.s || 1) : null });
    });
    var tx = seq.filter(function (s) { return s.k === 'tx'; }), datas = seq.filter(function (s) { return s.k === 'data' && !s.tot; });
    // Data embaixo do lançamento (comprovantes em lista)
    if (tx.length && !tx[0].d && datas.length >= tx.length) { var ult = null; seq.forEach(function (s) { if (s.k === 'tx') ult = s; else if (s.k === 'data' && ult) { ult.d = s.d; ult = null; } }); }
    // Cada linha de texto solta vai para o lançamento mais perto, sem passar por cima de uma data.
    var emb = tx.filter(function (x) { return x.dl && x.t; }).length > tx.length / 2;
    seq.forEach(function (s, i) {
      if (s.k !== 'txt') return; var c = null, b = null, j;
      for (j = i - 1; j >= 0 && (seq[j].k === 'txt' || seq[j].k === 'tx' || seq[j].k === 'lixo'); j--) if (seq[j].k === 'tx') { c = seq[j]; break; }
      for (j = i + 1; j < seq.length && (seq[j].k === 'txt' || seq[j].k === 'tx' || seq[j].k === 'lixo'); j++) if (seq[j].k === 'tx') { b = seq[j]; break; }
      var dc = c ? s.y - c.y : 1e9, db = b ? b.y - s.y : 1e9, lim = 5 * s.h;
      if (b && b.dl && b.t) db = 1e9;
      if (emb && c) db = 1e9;
      if (b && !b.t && !b.b.length && c && c.t && !emb) dc += s.h; // valor sem nome puxa o texto de cima
      if (Math.min(dc, db) > lim) return;
      if (dc <= db) { if (c.b.length < 3) c.b.push(s.t); } else b.a.push(s.t);
    });
    // Sinal pela diferença do saldo
    var sl = seq.filter(function (s) { return s.k === 'saldo' || s.k === 'tx'; });
    var bate = function (a, b) { return Math.abs(a - b) < 0.006; };
    sl.forEach(function (x, i) {
      if (x.k !== 'tx' || x.s) return; var p = sl[i - 1], q = sl[i + 1], sa = function (o) { return o ? o.k === 'saldo' ? o.s : o.sal : null; };
      if (sa(x) != null && sa(p) != null) { if (bate(sa(p) + x.v, sa(x))) x.s = 1; else if (bate(sa(p) - x.v, sa(x))) x.s = -1; }
      if (!x.s && sa(x) != null && sa(q) != null) { if (bate(sa(q) + x.v, sa(x))) x.s = 1; else if (bate(sa(q) - x.v, sa(x))) x.s = -1; }
    });
    var pri = tx.filter(function (x) { return x.d; })[0], ultima = null;
    var rows = tx.map(function (x) {
      var desc = x.a.concat(x.t ? [x.t] : [], x.b).join(' ').replace(/\s*[-–]?\s*ag[eê]ncia:?\s*\d.*$/i, '').replace(/\s+/g, ' ').trim(), p = ltPlano(desc), s = x.s || x.sec, duv = false, data = x.d, sd = !x.d;
      if (!s) { s = LT_POS.test(p) ? 1 : LT_NEG.test(p) ? -1 : /credito/.test(p) ? 1 : 0; }
      if (!s) { s = menos ? 1 : -1; duv = !menos || ocr; }
      if (!data) { data = ultima || antes || (pri && pri.d) || todayISO(); duv = true; }
      ultima = data;
      return { data: data, valor: s * x.v, descricao: desc || (s > 0 ? 'Entrada' : 'Saída'), fitid: '', duv: duv || !desc, sd: sd };
    });
    // Data fora do período ou fora da ordem do extrato: provável erro de leitura.
    if (per) rows.forEach(function (r) { if (r.data >= per.de && r.data <= per.ate) return; r.duv = true; if (ocr && per.de.slice(0, 7) === per.ate.slice(0, 7)) r.data = per.de.slice(0, 8) + r.data.slice(8); });
    var sobe = 0; rows.forEach(function (r, i) { if (i) sobe += r.data > rows[i - 1].data ? 1 : r.data < rows[i - 1].data ? -1 : 0; });
    rows.forEach(function (r, i) { if (i && sobe && (r.data < rows[i - 1].data) === sobe > 0 && r.data !== rows[i - 1].data) r.duv = true; });
    return rows.filter(function (r) { return r.data <= todayISO() || !r.duv; });
  }
  /** Fotos em sequência costumam repetir o fim da anterior no começo da seguinte. */
  function ltJunta(a, b) { return ltEmenda(a, b) || ltEmenda(b, a) || a.concat(b); } // vale também se vierem fora de ordem
  function ltEmenda(a, b) {
    var ig = function (x, y) { return x.valor === y.valor && (x.data === y.data || ((x.sd || y.sd) && exChave(x.descricao) === exChave(y.descricao))); }; // sd = o print cortou a data
    for (var n = Math.min(a.length, b.length); n > 0; n--) {
      var ok = true; for (var i = 0; i < n && ok; i++) ok = ig(a[a.length - n + i], b[i]);
      if (ok && (n > 1 || exChave(a[a.length - 1].descricao) === exChave(b[0].descricao))) return a.slice(0, a.length - n).concat(a.slice(a.length - n).map(function (x, i) { return x.sd ? b[i] : x; }), b.slice(n));
    }
    return null;
  }
  function exLerVarios(files) {
    var lidos = files.filter(ltTipo), rows = [];
    if (!lidos.length && files.length === 1) return exLerArquivo(files[0]);
    if (lidos.length !== files.length) return Promise.reject({ msg: 'Envie vários arquivos só se forem fotos ou PDF. OFX, CSV e planilha: um por vez.' });
    if (files.length > 20) return Promise.reject({ msg: 'Envie no máximo 20 arquivos por vez.' });
    return files.reduce(function (pr, f, i) {
      return pr.then(function () { return ltTipo(f) === 'pdf' ? ltPdf(f) : ltImagem(f, files.length > 1 ? 'imagem ' + (i + 1) + ' de ' + files.length : 'imagem'); }).then(function (r) {
        rows = ltJunta(rows, ltLancamentos(r.w, r.ocr, rows.length ? rows[rows.length - 1].data : null));
      });
    }, Promise.resolve()).then(function () { ltFim(); rows.lido = true; return rows; }, function (e) { ltFim(); throw e; });
  }

  /* ---------- conferir com o original e corrigir ---------- */
  ACT['ex-ver'] = function () {
    var fs = UI.ext.lidos;
    if (fs.length === 1 && ltTipo(fs[0]) === 'pdf') { var w = window.open(URL.createObjectURL(fs[0]), '_blank'); if (!w) toast('Permita abrir janelas para ver o PDF.', true); return; }
    var us = fs.map(function (f) { return URL.createObjectURL(f); });
    openSheet('Extrato enviado', '<div class="ex-fotos">' + fs.map(function (f, i) { return ltTipo(f) === 'pdf' ? '<a class="btn" target="_blank" rel="noopener" href="' + us[i] + '">' + esc(f.name) + '</a>' : '<img src="' + us[i] + '" alt="' + esc(f.name) + '">'; }).join('') + '</div>', '', function () { us.forEach(function (u) { URL.revokeObjectURL(u); }); });
  };
  ACT['ex-corrige'] = function (el) {
    exPronto(); var x = UI.exCor = UI.ext.items[+el.getAttribute('data-i')];
    openSheet('Corrigir', '<p class="small"><b>' + esc(x._nome || x.banco) + '</b></p><div class="form-grid"><div class="field"><label for="ex-cd">Data</label><input id="ex-cd" type="date" value="' + x.data + '"></div><div class="field"><label for="ex-cv">Valor</label><input id="ex-cv" type="text" inputmode="decimal" value="' + esc(brl(x.valor).replace(/[^\d.,]/g, '')) + '"></div><div class="field full"><span class="rot">Este dinheiro</span><div class="chips"><button type="button" class="toggle" data-act="ex-lado" data-v="1" aria-pressed="' + (x._sig > 0) + '">Entrou</button><button type="button" class="toggle" data-act="ex-lado" data-v="-1" aria-pressed="' + (x._sig < 0) + '">Saiu</button></div></div></div>',
      '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="ex-corrige-ok">Confirmar</button>');
  };
  ACT['ex-lado'] = function (el) { $all('[data-act="ex-lado"]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); }); };
  ACT['ex-corrige-ok'] = function () {
    var x = UI.exCor, d = $('#ex-cd').value, v = Math.abs(parseValor($('#ex-cv').value)), s = +$('[data-act="ex-lado"][aria-pressed="true"]').getAttribute('data-v'), us = {};
    if (!d || !v) { toast('Informe a data e o valor.', true); return; }
    if (s !== x._sig) { x._cat = ''; x._s = 0; }
    x.data = d; x.valor = v; x._sig = s; x._duv = false; x._tal = false; x._ok = true; x.ref = refKey({ data: d, valor: s * v, descricao: x.banco });
    UI.ext.items.forEach(function (o) { if (o !== x && o._baixa) us[o._baixa] = 1; });
    x._baixa = null; var p = exBaixa(x, us); if (p) x._baixa = p.id;
    UI.ext.items.sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a._i - b._i; });
    UI.ext.mexeu = true; closeSheet(); renderView();
  };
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
