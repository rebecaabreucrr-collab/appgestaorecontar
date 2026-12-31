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
    pen: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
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
