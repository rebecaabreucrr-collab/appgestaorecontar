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
    [/\b(das|simples nacional|iss|issqn|darf|receita federal|inss|gps|irpj|csll|pis|cofins)\b/i, 'despesa', 'Impostos (DAS / ISS)'],
    [/pro.?labore/i, 'despesa', 'Pró-labore'],
    [/(tarifa|tar\.|cesta|pacote de servi|manut.*conta|iof)/i, 'despesa', 'Tarifas bancárias'],
    [/(vivo|claro|tim\b|oi fibra|net servi|internet|telefon)/i, 'despesa', 'Internet e telefone'],
    [/(google|microsoft|adobe|canva|notion|dropbox|apple\.com|icloud|zoom|calendly|hostinger|hostgator|locaweb|dominio|registro\.br|wordpress|chatgpt|openai|anthropic|claude)/i, 'despesa', 'Softwares e sistemas'],
    [/(facebk|facebook|meta ads|instagram|google ads|tiktok ads)/i, 'despesa', 'Anúncios e marketing'],
    [/(uber|99 ?app|99pop|cabify|posto|combust|estaciona|shell|ipiranga)/i, 'despesa', 'Transporte e deslocamento'],
    [/(ifood|restaurante|lanchonete|padaria|cafe|café)/i, 'despesa', 'Alimentação'],
    [/(aluguel|coworking|condominio|condomínio)/i, 'despesa', 'Aluguel / coworking'],
    [/(neoenergia|cemig|enel|light|copel|celpe|caesb|sabesp|energia|agua|água)/i, 'despesa', 'Energia e água'],
    [/(unimed|amil|bradesco saude|sulamerica|hapvida|plano de saude)/i, 'despesa', 'Plano de saúde'],
    [/(certificado digital|crc|conselho regional)/i, 'despesa', 'Anuidade do conselho'],
    [/(rendimento|rend pago|juros|remunera)/i, 'receita', 'Rendimentos financeiros'],
    [/(honorario|honorário|mensalidade)/i, 'receita', 'Honorários mensais'],
    [/(consultoria|mentoria)/i, 'receita', 'Consultoria']
  ];

  // Filtros de cada aba. ano: '2026' ou 'todos'; per: 'ano', 't1'..'t4' ou '01'..'12'; regime: caixa (o que entrou e saiu) ou competencia.
  var LANC_MAX = 150;
  var FIN_ANO = String(new Date().getFullYear()), FIN_MES = ('0' + (new Date().getMonth() + 1)).slice(-2);
  UI.fin = { ano: FIN_ANO, per: 'ano', regime: 'caixa' };
  try { if (localStorage.getItem('rcg_regime') === 'competencia') UI.fin.regime = 'competencia'; } catch (e) { /* sem armazenamento */ }
  function lanLimpo() { return { ano: FIN_ANO, per: FIN_MES, busca: '', tipo: '', cat: '', status: '', cliente: '', fornecedor: '', forma: '', max: LANC_MAX }; }
  UI.lan = lanLimpo();
  UI.apo = { ano: 'todos', per: 'ano', tipo: '', socio: '' };
  UI.inv = { ano: 'todos', per: 'ano', cat: '', fornecedor: '', status: '' };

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
   * Soma os meses pedidos. Regime de caixa: só o que foi pago ou recebido, no dia em que foi.
   * Competência: tudo, pela data do lançamento. Em aberto (aReceber, aPagar) sempre pelo vencimento.
   * Aporte, retirada e investimento ficam separados: não entram em receita, despesa nem lucro.
   */
  function finTotals(months, regime) {
    var caixa = (regime || UI.fin.regime) === 'caixa', set = {}; months.forEach(function (k) { set[k] = 1; });
    var t = { receita: 0, recebido: 0, aReceber: 0, despesa: 0, pago: 0, aPagar: 0, fixa: 0, variavel: 0, imposto: 0, investimento: 0, aporte: 0, retirada: 0, nReceitas: 0, clientes: {}, porCat: {}, porCatRec: {}, porCliente: {}, porFornecedor: {} };
    var soma = function (o, k, v) { o[k] = (o[k] || 0) + v; };
    lancs().forEach(function (l) {
      var v = Math.abs(num(l.valor)), pend = isPend(l);
      if (pend && l.data && set[l.data.slice(0, 7)]) { if (l.tipo === 'receita') t.aReceber += v; else if (l.tipo === 'despesa') t.aPagar += v; }
      if (caixa && pend) return;
      var d = caixa ? dataCaixa(l) : l.data;
      if (!d || !set[d.slice(0, 7)]) return;
      if (l.tipo === 'receita') {
        t.receita += v; t.nReceitas++;
        if (!pend) t.recebido += v;
        soma(t.porCliente, (l.cliente || '').trim() || 'Sem cliente informado', v);
        if (l.cliente) t.clientes[slugify(l.cliente)] = 1;
        soma(t.porCatRec, l.categoria || 'A classificar', v);
      } else if (l.tipo === 'despesa') {
        t.despesa += v;
        if (!pend) t.pago += v;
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
    return '<div class="chips setor-abas fin-abas">' + [['financeiro', 'Painel'], ['lancamentos', 'Lançamentos'], ['aportes', 'Aportes e retiradas'], ['investimentos', 'Investimentos'], ['precificacao', 'Precificação']].map(function (a) {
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
          '<p class="small muted" style="margin-top:16px">Dica: no app do banco, exporte o extrato em <b>OFX</b> (ou CSV) e importe aqui. O app separa receitas e despesas e sugere as categorias.</p></div>'
      };
    }
    var hoje = todayISO(), agora = ym(new Date()), caixa = UI.fin.regime === 'caixa', ano = UI.fin.ano;
    var months = finMonths(), span = months.length, rot = finPeriodLabel();
    var t = finTotals(months);
    var antes = months.map(function (k) { return ymAdd(k, -span); }), p = finTotals(antes), rotAntes = perRotulo(antes);
    // O ano inteiro, mês a mês (gráficos)
    var meses = ymRange(ano + '-01', ano + '-12'), tm = meses.map(function (k) { return finTotals([k]); }), ta = finTotals(meses);
    var ate = caixa && ano === agora.slice(0, 4) ? meses.filter(function (k) { return k <= agora; }).length : 12; // mini-gráfico não desenha meses que ainda não chegaram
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
    if (venc) alerts += '<div class="alert warn"><div class="grow"><b>' + venc + ' conta' + (venc > 1 ? 's' : '') + ' vencida' + (venc > 1 ? 's' : '') + '</b> ainda em aberto.</div><a class="btn btn-sm" href="#/lancamentos?status=vencido">Ver</a></div>';
    if (semClass) alerts += '<div class="alert info"><div class="grow"><b>' + semClass + ' lançamento' + (semClass > 1 ? 's' : '') + ' sem categoria.</b> Classifique para a análise ficar certa.</div><a class="btn btn-sm" href="#/lancamentos?cat=__sem">Classificar</a></div>';
    if (t.receita && t.lucro < 0) alerts += '<div class="alert warn"><div class="grow">As despesas passaram as receitas em <b>' + esc(brl(-t.lucro)) + '</b> no período.</div></div>';

    var spark = function (cls, campo, rotulo) { return function (el) { drawSpark(el, meses.slice(0, campo === 'pend' ? 12 : ate), campo === 'pend' ? tm.map(function (x) { return x.aReceber + x.aPagar; }) : serie(campo), cls, rotulo); }; };
    var kpis = '<div class="grid grid-4 fin-kpis">' +
      finCard('k-rec', 'Receitas', brl(t.receita), comparacao(t.receita, p.receita, rotAntes) + (metaPer ? '<br>' + fmtPct(pct(t.receita, metaPer)) + ' da meta de ' + esc(brl(metaPer, true)) : ''), '', spark('s1', 'receita', 'Receitas')) +
      finCard('k-desp', 'Despesas', brl(t.despesa), comparacao(t.despesa, p.despesa, rotAntes, true), '', spark('s2', 'despesa', 'Despesas')) +
      finCard('k-res' + (t.lucro < 0 ? ' neg' : ''), 'Resultado líquido', brl(t.lucro), 'Margem do período', anelMargem(t.margem), null).replace(/<\/div>$/, '<div class="viz spark" data-chart="sp-res"></div></div>') +
      finCard('k-pend', 'Pendências', brl(t.aReceber + t.aPagar), '<span class="fk-par"><span>A receber</span><b>' + esc(brl(t.aReceber)) + '</b></span><span class="fk-par"><span>A pagar</span><b>' + esc(brl(t.aPagar)) + '</b></span>', '', spark('s4', 'pend', 'Em aberto')) +
      '</div>';
    FIN_CHARTS['sp-res'] = spark('s3', 'lucro', 'Resultado');

    var verbos = caixa ? ['Recebimentos', 'Pagamentos'] : ['Receitas', 'Despesas'];
    var c1 = chartBox('recdesp', 'Receitas e despesas', 'Comparativo mês a mês · ' + (caixa ? 'o que foi recebido e pago' : 'pela data do lançamento'), legendItem('s1', 'Receitas') + legendItem('s2', 'Despesas'), function (el) {
      drawGrouped(el, meses, [{ cls: 's1', label: 'Receitas', values: tm.map(function (x) { return x.receita; }) }, { cls: 's2', label: 'Despesas', values: tm.map(function (x) { return x.despesa; }) }]);
    }, { h: 260 }).replace('<div class="viz-legend">', '<div class="fin-tot">' + linhaValor('Receitas ' + ano, ta.receita, 'in') + linhaValor('Despesas ' + ano, ta.despesa, 'out') + linhaValor('Resultado ' + ano, ta.lucro) + '</div><div class="viz-legend">');
    var c2 = chartBox('lucro', 'Lucro mês a mês', 'Receitas menos despesas', legendItem('s1', 'Lucro') + legendItem('s2', 'Prejuízo'), function (el) {
      drawLucro(el, meses, tm.map(function (x) { return x.lucro; }));
    });
    var mesesSaldo = meses.filter(function (k) { return k <= agora; }); if (!mesesSaldo.length) mesesSaldo = [agora];
    var c3 = chartBox('saldo', 'Saldo em caixa', 'No fim de cada mês, com aportes, retiradas e investimentos', '', function (el) {
      drawLine(el, mesesSaldo, mesesSaldo.map(function (k) { return saldoAte(k === agora ? hoje : lastDayISO(k)); }), 'Saldo');
    }).replace('<div class="viz"', '<div class="fin-tot">' + linhaValor('Em ' + fmtDate(dSaldo), saldo) + '<button class="btn btn-sm" data-act="fin-saldo" data-d="' + dSaldo + '">Ver a conta</button></div><div class="viz"');
    var circ = '<section class="card"><div class="card-head"><div><h2>Composição do período</h2><div class="tiny muted">' + (caixa ? 'Receitas e despesas realizadas' : 'Receitas e despesas lançadas') + '</div></div></div>' + rosca([['s1', 'Receitas', t.receita], ['s2', 'Despesas', t.despesa]], 'Resultado', t.lucro) + '</section>';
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

    var body = finAbas('financeiro') + finFiltros('Dados de: <b>' + esc(rot) + '</b>', filtroPeriodo('fin') + ddFiltro('ff.regime', 'Regime', 'fin', 'regime') + '<button class="btn" data-act="fin-atualiza">' + icon('refresh') + 'Atualizar</button>') +
      finBlocks({ alertas: alerts, kpis: kpis, recdesp: c1, rosca: circ, lucro: c2, saldo: c3, composicao: comp, categorias: cats, clientes: clis, fornecedores: forn, servicos: serv, contas: contas, dre: dre, indicadores: ind });
    return { title: 'Financeiro', actions: finActions(), body: body, wide: true, mount: mountCharts };
  };
  ACT['fin-atualiza'] = function () { sync(true); toast('Atualizando os dados.'); };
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
      return !q || slugify([l.descricao, l.categoria, l.cliente, l.observacoes, l.forma].join(' ')).indexOf(q) >= 0;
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
  var INV_TAB = [{ k: 'data', t: 'Data' }, { k: 'descricao', t: 'Descrição' }, { k: 'valor', t: 'Valor' }, { k: 'categoria', t: 'Categoria' }, { k: 'nome', t: 'Fornecedor' }, { k: 'status', t: 'Situação' }, { k: 'forma', t: 'Forma' }];
  var LANC_CEL = (function () {
    var dd = function (lista, l, k, cheio) { return '<td>' + ddBtn(lista, l[k], false, 'data-ent="lancamentos" data-id="' + l.id + '" data-k="' + k + '"' + (cheio ? ' data-cheio="1"' : '')) + '</td>'; };
    return {
      data: function (l) { return '<td class="lt-data">' + (l.data ? fmtDate(l.data) : '—') + (isLate(l) ? ' ' + chip('Vencido', 'red') : '') + '</td>'; },
      descricao: function (l) { var n = arr(l.anexos).length; return '<td class="lt-desc">' + esc(l.descricao || l.categoria || FIN_TIPO_NOME[l.tipo] || '') + (n ? '<span class="lt-anexo" title="' + n + ' comprovante' + (n > 1 ? 's' : '') + '">' + icon('clip') + n + '</span>' : '') + '</td>'; },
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
    return '<div class="table-wrap cp-table fin-table"><table><thead><tr data-sort="tab:' + id + '" data-sort-axis="x">' + tabHead(id, cols) + '</tr></thead><tbody>' + list.slice(0, max).map(function (l) {
      return '<tr data-act="fin-edit" data-id="' + l.id + '">' + cols.map(function (c) { return c.extra ? tabExtra('lancamentos', l, c) : LANC_CEL[c.k](l); }).join('') + '<td></td></tr>';
    }).join('') + '</tbody></table></div>' + (list.length > max ? '<div class="btn-row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="fin-mais">Mostrar mais (' + (list.length - max) + ')</button></div>' : '');
  }
  ACT['fin-mais'] = function () { UI.lan.max += 300; renderView(); };
  function finAcoes(tipo, texto) {
    return '<button class="btn" data-act="fin-import">' + icon('upload') + '<span class="hide-mobile">Importar extrato</span></button><button class="btn" data-act="fin-export">' + icon('download') + '<span class="hide-mobile">Exportar</span></button><button class="btn btn-primary" data-act="fin-new"' + (tipo ? ' data-t="' + tipo + '"' : '') + '>' + icon('plus') + '<span class="hide-mobile">' + texto + '</span></button>';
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
    var body = finAbas('lancamentos') + finFiltros('<input class="search" type="search" placeholder="Buscar descrição, nome…" data-filter="lan.busca" value="' + esc(F.busca) + '">', filtros) +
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
    var ajuda = '<details class="card fin-ajuda"' + (todos.length ? '' : ' open') + '><summary>Como usar esta aba</summary><ul>' +
      '<li><b>Aporte</b>: dinheiro seu que você coloca na conta da empresa. Exemplo: passou R$ 2.000 da conta pessoal para a da empresa.</li>' +
      '<li><b>Retirada</b>: lucro que sai da empresa para você. O pró-labore não entra aqui, ele é despesa.</li>' +
      '<li>Nada daqui aumenta as receitas nem as despesas, e não muda o resultado do Painel. Só muda o <b>saldo em caixa</b>, porque o dinheiro entrou ou saiu da conta.</li></ul></details>';
    var body = finAbas('aportes') + finFiltros('Dados de: <b>' + esc(perRotulo(perMeses(F))) + '</b>', filtroPeriodo('apo', true) + ddFiltro('ff.mov', 'Movimento', 'apo', 'tipo', 'Todos') + ddFiltro('ff.socio', 'Sócio', 'apo', 'socio', 'Todos')) + ajuda +
      '<div class="fin-sum">' + caixinha('Aportes', ap, '', 'Entrou do sócio') + caixinha('Retiradas', re, '', 'Saiu para o sócio') + caixinha('Aportes menos retiradas', ap - re, '', ap >= re ? 'Você colocou mais do que tirou' : 'Você tirou mais do que colocou') + caixinha('Capital social', cap, '', cap ? 'Do contrato social' : 'Informe em Configurar') + '</div>' +
      finTabela('aportes', APO_TAB, list, list.length, '<p>Nenhum aporte ou retirada aqui.</p><div class="btn-row" style="justify-content:center"><button class="btn btn-primary" data-act="fin-new" data-t="aporte">' + icon('plus') + 'Aporte</button><button class="btn" data-act="fin-new" data-t="retirada">' + icon('plus') + 'Retirada</button></div>');
    return { title: 'Aportes e retiradas', body: body, wide: true, actions: '<button class="btn" data-act="fin-cfg" aria-label="Configurar">' + icon('gear') + '<span class="hide-mobile">Configurar</span></button><button class="btn" data-act="fin-new" data-t="retirada">' + icon('plus') + 'Retirada</button><button class="btn btn-primary" data-act="fin-new" data-t="aporte">' + icon('plus') + 'Aporte</button>' };
  };

  VIEWS.investimentos = function () {
    var F = UI.inv, per = noPeriodo(F), todos = lancs().filter(function (l) { return l.tipo === 'investimento'; });
    var list = todos.filter(function (l) { return per(l) && statusOk(l, F.status) && (!F.cat || l.categoria === F.cat) && (!F.fornecedor || l.cliente === F.fornecedor); }).sort(porData);
    var tot = somaTipo(list, 'investimento'), pend = somaTipo(list, 'investimento', 'pendente'), porCat = {}, porForn = {};
    list.forEach(function (l) { var v = Math.abs(num(l.valor)), c = l.categoria || 'A classificar', n = l.cliente || 'Sem fornecedor informado'; porCat[c] = (porCat[c] || 0) + v; porForn[n] = (porForn[n] || 0) + v; });
    var body = finAbas('investimentos') + finFiltros('Dados de: <b>' + esc(perRotulo(perMeses(F))) + '</b>', filtroPeriodo('inv', true) + ddFiltro('ff.catinv', 'Categoria', 'inv', 'cat', 'Todas') + ddFiltro('ff.fornecedor', 'Fornecedor', 'inv', 'fornecedor', 'Todos') + ddFiltro('ff.status', 'Situação', 'inv', 'status', 'Todas')) +
      '<p class="small muted fin-nota">O que a empresa compra para crescer: equipamentos, móveis, site, capacitação. Fica fora das despesas e do resultado do Painel; só muda o saldo em caixa.</p>' +
      '<div class="fin-sum">' + caixinha('Investido', tot) + caixinha('Pago', tot - pend) + caixinha('A pagar', pend) + caixinha('Investimentos', String(list.length)) + '</div>' +
      (list.length ? '<div class="home-grid" style="margin-bottom:14px"><div class="hb"><section class="card"><div class="card-head"><h2>Por categoria</h2></div>' + hbars(porCat, tot, 's3', 7, '') + '</section></div><div class="hb"><section class="card"><div class="card-head"><h2>Por fornecedor</h2></div>' + hbars(porForn, tot, 's3', 7, '') + '</section></div></div>' : '') +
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
      dd(quem === 'cliente' ? 'Cliente' : quem === 'socio' ? 'Sócio' : 'Fornecedor', 'fi.' + quem, 'cliente') +
      dd('Forma de pagamento', 'fi.forma', 'forma') +
      dd('Situação', listaStatus(d), 'status', true) +
      (pend ? '' : '<div class="field"><label for="f-pago">' + (recebe ? 'Recebido em' : 'Pago em') + '</label><input id="f-pago" type="date" value="' + esc(d.pago_em || d.data || '') + '"><div class="help">É o dia que vale no regime de caixa.</div></div>') +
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
  function uploadOne(file, retried) {
    return shrinkImage(file).then(function (f) {
      var fd = new FormData();
      fd.append('file', f, f.name || 'foto.jpg');
      return fetch(CFG.api + 'anexo', { method: 'POST', body: fd, credentials: 'same-origin', headers: { 'X-WP-Nonce': CFG.nonce } }).then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (j) {
          if ((res.status === 401 || res.status === 403) && !retried) return refreshNonce().then(function () { return uploadOne(file, true); });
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
  /** Sugere tipo e categoria: 1º pelo que você já classificou, 2º pelas palavras. */
  function guess(t) {
    var key = slugify(t.descricao).replace(/[\d.\/-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28);
    var seen = null;
    if (key) lancs().some(function (l) { if (l.categoria && slugify(l.descricao).replace(/[\d.\/-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) === key && sinal(l) === (t.valor >= 0 ? 1 : -1)) { seen = l; return true; } return false; });
    if (seen) return { tipo: seen.tipo, categoria: seen.categoria, natureza: seen.natureza, cliente: seen.cliente };
    var tipo = t.valor >= 0 ? 'receita' : 'despesa';
    for (var i = 0; i < FIN_REGRAS.length; i++) {
      if (FIN_REGRAS[i][0].test(t.descricao) && FIN_REGRAS[i][1] === tipo) {
        var cat = FIN_REGRAS[i][2];
        if (CLI && !['receita', 'fixa', 'variavel'].some(function (g) { return opcoes('fi.cat.' + g).some(function (o) { return o.t === cat; }); })) continue; // categoria que o cliente não usa
        return { tipo: tipo, categoria: cat, natureza: tipo === 'despesa' ? (finCfg().categorias.fixa.indexOf(cat) >= 0 ? 'fixa' : 'variavel') : '' };
      }
    }
    return { tipo: tipo, categoria: '', natureza: tipo === 'despesa' ? 'variavel' : '' };
  }
  function formaFrom(desc) {
    if (/pix/i.test(desc)) return 'Pix';
    if (/boleto|pagto cobranca|pag.*titulo/i.test(desc)) return 'Boleto';
    if (/ted|doc|transf/i.test(desc)) return 'Transferência';
    if (/debito auto|déb.*aut/i.test(desc)) return 'Débito automático';
    if (/cart|compra/i.test(desc)) return 'Cartão de débito';
    return '';
  }

  ACT['fin-import'] = function () {
    UI.imp = null;
    var body = '<p>Exporte o extrato no app ou site do seu banco e escolha o arquivo aqui. Funciona com <b>OFX</b> (o melhor — todo banco tem, às vezes chamado “Money” ou “Quicken”) e <b>CSV</b> (Nubank, Inter, C6, planilhas).</p>' +
      '<label class="drop"><input type="file" accept=".ofx,.csv,.txt,text/csv,application/x-ofx" data-fin-ext hidden>' + icon('upload') + '<b>Escolher arquivo do extrato</b><span class="tiny muted">OFX ou CSV</span></label>' +
      '<div class="field" style="margin-top:12px"><label><input type="checkbox" id="imp-guard" checked style="width:auto"> Guardar o arquivo do extrato como anexo (para consultar depois)</label></div>' +
      '<div class="tiny muted">Lançamentos que já existem no app não são duplicados.</div>';
    openSheet('Importar extrato', body, '<button class="btn" data-act="close-sheet">Cancelar</button>');
  };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!el.hasAttribute || !el.hasAttribute('data-fin-ext')) return;
    var file = el.files && el.files[0];
    if (!file) return;
    var guard = $('#imp-guard') && $('#imp-guard').checked;
    var rd = new FileReader();
    rd.onload = function () {
      var txt = String(rd.result || '');
      if (/[ÃÂ]\W/.test(txt) === false && /�/.test(txt)) { var r2 = new FileReader(); r2.onload = function () { gotExtrato(String(r2.result), file, guard); }; r2.readAsText(file, 'windows-1252'); return; }
      gotExtrato(txt, file, guard);
    };
    rd.readAsText(file, 'utf-8');
  });
  function gotExtrato(txt, file, guard) {
    var rows = /<OFX>|<STMTTRN>/i.test(txt) ? parseOFX(txt) : parseCSV(txt);
    if (!rows.length) { toast('Não encontrei lançamentos nesse arquivo. Confira se é OFX ou CSV do extrato.', true); return; }
    var have = {}; lancs().forEach(function (l) { if (l.ref) have[l.ref] = 1; });
    var items = rows.map(function (t) {
      var g = guess(t);
      var ref = refKey(t);
      return { _ok: !have[ref], _dup: !!have[ref], tipo: g.tipo, natureza: g.natureza || '', categoria: g.categoria, cliente: g.cliente || nomeDoExtrato(t.descricao), descricao: trunc(t.descricao, 200), valor: Math.abs(t.valor), _sig: t.valor >= 0 ? 1 : -1, data: t.data, status: 'pago', pago_em: t.data, forma: formaFrom(t.descricao), anexos: [], ref: ref, grupo: '', observacoes: '' };
    }).sort(function (a, b) { return a.data < b.data ? 1 : -1; });
    UI.imp = { items: items, file: guard ? file : null };
    renderImport();
  }
  function renderImport() {
    var it = UI.imp.items;
    var novos = it.filter(function (x) { return x._ok; });
    var ent = 0, sai = 0; novos.forEach(function (x) { if (x._sig > 0) ent += x.valor; else sai += x.valor; });
    var dups = it.filter(function (x) { return x._dup; }).length;
    var dd = function (i, lista, x, k, rot, cheio) { return '<div class="imp-dd"><span class="tiny muted">' + rot + '</span>' + ddBtn(lista, x[k], false, 'data-alvo="imp" data-id="' + i + '" data-k="' + k + '"' + (cheio ? ' data-cheio="1"' : '')) + '</div>'; };
    var body = '<div class="fin-sum" style="margin-bottom:12px"><div><span>Novos</span><b>' + novos.length + '</b></div><div><span>Entradas</span><b class="in">' + esc(brl(ent)) + '</b></div><div><span>Saídas</span><b class="out">' + esc(brl(sai)) + '</b></div>' + (dups ? '<div><span>Já no app</span><b>' + dups + '</b></div>' : '') + '</div>' +
      '<p class="tiny muted">Confira o tipo, a categoria e o nome sugeridos. Dinheiro seu que entrou na empresa é Aporte; lucro que saiu para você é Retirada. Desmarque o que não for da empresa (ex.: gasto pessoal).</p><div class="imp-list">' + it.map(function (x, i) {
        return '<div class="imp-row' + (x._dup ? ' dup' : '') + '"><label class="imp-chk"><input type="checkbox" data-imp="' + i + '"' + (x._ok ? ' checked' : '') + '></label>' +
          '<div class="grow"><div class="imp-top"><span class="tiny muted">' + fmtDate(x.data) + '</span><b class="' + (x._sig > 0 ? 'in' : 'out') + '">' + (x._sig > 0 ? '+ ' : '− ') + esc(brl(x.valor)) + '</b></div>' +
          '<div class="small imp-desc">' + esc(x.descricao) + (x._dup ? ' <em class="tiny muted">(já importado)</em>' : '') + '</div>' +
          '<div class="imp-dds">' + dd(i, 'fi.tipo.' + (x._sig > 0 ? 'entra' : 'sai'), x, 'tipo', 'Tipo', true) + (x.tipo === 'despesa' ? dd(i, 'fi.nat', x, 'natureza', 'Fixa ou variável', true) : '') + dd(i, listaCat(x), x, 'categoria', nomeTipo(x.tipo) === 'socio' ? 'Motivo' : 'Categoria') +
          dd(i, 'fi.' + nomeTipo(x.tipo), x, 'cliente', { cliente: 'Cliente', fornecedor: 'Fornecedor', socio: 'Sócio' }[nomeTipo(x.tipo)]) + '</div></div></div>';
      }).join('') + '</div>';
    var foot = '<button class="btn" data-act="close-sheet">Cancelar</button><button class="btn btn-primary" data-act="imp-go">Importar ' + novos.length + '</button>';
    var ov = $('.overlay');
    if (ov && $('.sheet-head h2', ov) && $('.sheet-head h2', ov).textContent === 'Conferir extrato') {
      var b = $('.sheet-body', ov), y = b.scrollTop; b.innerHTML = body; b.scrollTop = y; $('.sheet-foot', ov).innerHTML = foot;
    } else openSheet('Conferir extrato', body, foot);
  }
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (!UI.imp || !el.getAttribute) return;
    if (el.hasAttribute('data-imp')) { UI.imp.items[+el.getAttribute('data-imp')]._ok = el.checked; renderImport(); }
  });
  ACT['imp-go'] = function (el) {
    var imp = UI.imp;
    var items = imp.items.filter(function (x) { return x._ok; }).map(function (x) { var c = clone(x); Object.keys(c).forEach(function (k) { if (k.charAt(0) === '_') delete c[k]; }); return c; });
    if (!items.length) { toast('Nada marcado para importar.', true); return; }
    el.disabled = true; el.textContent = 'Importando…';
    var up = imp.file ? uploadOne(imp.file).catch(function () { return null; }) : Promise.resolve(null);
    up.then(function (a) {
      if (a) items.forEach(function (x) { x.observacoes = 'Importado do extrato ' + (imp.file.name || ''); });
      if (a) items[0].anexos = [a];
      var chunks = [];
      for (var i = 0; i < items.length; i += 300) chunks.push(items.slice(i, i + 300));
      return chunks.reduce(function (p, ch) { return p.then(function () { return api('POST', 'lancamentos/bulk', { items: ch }).then(function (rows) { S.lancamentos = arr(rows).concat(S.lancamentos); }); }); }, Promise.resolve());
    }).then(function () { return guardarNomes(items); }).then(function () {
      UI.imp = null; closeSheet();
      var sem = items.filter(function (x) { return !x.categoria; }).length;
      toast(items.length + ' lançamentos importados.' + (sem ? ' ' + sem + ' para classificar.' : ''));
      var months = items.map(function (x) { return x.data.slice(0, 7); }).sort();
      UI.lan = lanLimpo(); UI.lan.ano = months[months.length - 1].slice(0, 4); UI.lan.per = months[months.length - 1].slice(5);
      if (UI.route.name !== 'lancamentos') go('#/lancamentos'); else { UI.lan._q = UI.route.raw; renderView(); }
    }, function (e) { el.disabled = false; el.textContent = 'Importar'; fail(e); });
  };

  /* ------------------------------------------------------------------ */
  /* Exportar: planilha, extrato para imprimir/PDF, comprovantes          */
  /* ------------------------------------------------------------------ */
  ACT['fin-export'] = function () {
    var ms = perMeses({ lancamentos: UI.lan, aportes: UI.apo, investimentos: UI.inv }[UI.route.name] || UI.fin) || perMeses(UI.fin);
    UI.exp = { de: ms[0], ate: ms[ms.length - 1] };
    var body = '<div class="fin-filtros">' + ddFiltro('ff.mes', 'De', 'exp', 'de') + ddFiltro('ff.mes', 'Até', 'exp', 'ate') + '</div>' +
      '<div class="list" style="margin-top:14px">' +
      expRow('fin-exp-pdf', 'printer', 'Extrato e relatório (PDF)', 'Resumo, DRE, todos os lançamentos e as fotos dos comprovantes. Abre a tela de impressão — escolha “Salvar como PDF”.') +
      expRow('fin-exp-csv', 'list', 'Planilha (Excel / Google Planilhas)', 'Todos os lançamentos do período em CSV, com categoria, cliente, situação e link do comprovante.') +
      expRow('fin-exp-ofx', 'download', 'Arquivo OFX', 'Formato de extrato bancário, para mandar para a contabilidade ou outro sistema.') +
      expRow('fin-exp-anexos', 'clip', 'Baixar comprovantes', 'Baixa um por um os arquivos anexados no período.') + '</div>';
    openSheet('Exportar', body);
  };
  function expRow(act, ico, t, d) { return '<div class="row" data-act="' + act + '"><span class="module-ico">' + icon(ico) + '</span><div class="grow"><div class="title">' + esc(t) + '</div><div class="tiny muted">' + esc(d) + '</div></div>' + icon('next') + '</div>'; }
  function expRange() {
    var de = UI.exp.de, ate = UI.exp.ate;
    if (de > ate) { var x = de; de = ate; ate = x; }
    return { de: de, ate: ate, months: ymRange(de, ate), list: lancs().filter(function (l) { return l.data && l.data.slice(0, 7) >= de && l.data.slice(0, 7) <= ate; }).sort(function (a, b) { return a.data < b.data ? -1 : a.data > b.data ? 1 : a.id - b.id; }) };
  }
  function rangeName(r) { return r.de === r.ate ? r.de : r.de + '_a_' + r.ate; }
  ACT['fin-exp-csv'] = function () {
    var r = expRange();
    var q = function (v) { v = String(v == null ? '' : v); return /[;"\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var head = ['Data', 'Tipo', 'Natureza', 'Categoria', 'Descrição', 'Cliente/Fornecedor', 'Forma', 'Situação', 'Pago em', 'Entrada', 'Saída', 'Comprovantes', 'Observações'];
    var lines = [head.join(';')].concat(r.list.map(function (l) {
      var v = Math.abs(num(l.valor)), money = v.toFixed(2).replace('.', ',');
      return [fmtDate(l.data), FIN_TIPO_NOME[l.tipo] || l.tipo, natureza(l) === 'fixa' ? 'Fixa' : natureza(l) === 'variavel' ? 'Variável' : '', l.categoria, l.descricao, l.cliente, l.forma,
        isPend(l) ? (l.tipo === 'receita' ? 'A receber' : 'A pagar') : (l.tipo === 'receita' ? 'Recebido' : 'Pago'), isPend(l) ? '' : fmtDate(dataCaixa(l)),
        sinal(l) > 0 ? money : '', sinal(l) < 0 ? money : '', arr(l.anexos).map(function (a) { return a.nome; }).join(' | '), l.observacoes].map(q).join(';');
    }));
    download('financeiro_' + rangeName(r) + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    toast('Planilha baixada.');
  };
  ACT['fin-exp-ofx'] = function () {
    var r = expRange();
    var d8 = function (s) { return s.replace(/-/g, ''); };
    var tr = r.list.filter(function (l) { return !isPend(l); }).map(function (l) {
      var v = (sinal(l) * Math.abs(num(l.valor))).toFixed(2);
      return '<STMTTRN>\n<TRNTYPE>' + (v >= 0 ? 'CREDIT' : 'DEBIT') + '\n<DTPOSTED>' + d8(l.data) + '\n<TRNAMT>' + v + '\n<FITID>' + (l.ref && l.ref.indexOf('ofx:') === 0 ? l.ref.slice(4) : 'rcg' + l.id) + '\n<NAME>' + esc(trunc(l.descricao, 32)) + '\n<MEMO>' + esc(trunc([l.categoria, l.cliente].filter(Boolean).join(' - '), 250)) + '\n</STMTTRN>';
    });
    var ofx = 'OFXHEADER:100\nDATA:OFXSGML\nVERSION:102\nSECURITY:NONE\nENCODING:UTF-8\nCHARSET:NONE\nCOMPRESSION:NONE\nOLDFILEUID:NONE\nNEWFILEUID:NONE\n\n<OFX>\n<BANKMSGSRSV1>\n<STMTTRNRS>\n<STMTRS>\n<CURDEF>BRL\n<BANKTRANLIST>\n<DTSTART>' + d8(r.de + '-01') + '\n<DTEND>' + d8(lastDayISO(r.ate)) + '\n' + tr.join('\n') + '\n</BANKTRANLIST>\n</STMTRS>\n</STMTTRNRS>\n</BANKMSGSRSV1>\n</OFX>\n';
    download('extrato_' + rangeName(r) + '.ofx', ofx, 'application/x-ofx');
    toast('OFX baixado.');
  };
  ACT['fin-exp-anexos'] = function () {
    var r = expRange();
    var files = [];
    r.list.forEach(function (l) { arr(l.anexos).forEach(function (a) { files.push(a); }); });
    if (!files.length) { toast('Nenhum comprovante anexado nesse período.', true); return; }
    toast('Baixando ' + files.length + ' arquivo' + (files.length > 1 ? 's' : '') + '…');
    files.forEach(function (a, i) {
      setTimeout(function () { var el = document.createElement('a'); el.href = anexoUrl(a, true); el.download = a.nome || ''; document.body.appendChild(el); el.click(); el.remove(); }, i * 700);
    });
  };
  ACT['fin-exp-pdf'] = function () {
    var r = expRange();
    var t = finTotals(r.months, 'competencia');
    var f = finCfg();
    var label = r.de === r.ate ? ymLabel(r.de, true) : ymLabel(r.de, true) + ' a ' + ymLabel(r.ate, true);
    var fotos = [];
    var rows = r.list.map(function (l) {
      var v = Math.abs(num(l.valor));
      arr(l.anexos).forEach(function (a) { if (/^image\//.test(a.tipo || '')) fotos.push({ a: a, l: l }); });
      return '<tr><td>' + fmtDate(l.data) + '</td><td>' + esc(l.descricao) + (l.cliente ? '<br><small>' + esc(l.cliente) + '</small>' : '') + '</td><td>' + esc(l.categoria || 'A classificar') + '<br><small>' + esc(FIN_TIPO_NOME[l.tipo] || '') + (natureza(l) ? ' · ' + (natureza(l) === 'fixa' ? 'fixa' : 'variável') : '') + '</small></td>' +
        '<td>' + (isPend(l) ? (l.tipo === 'receita' ? 'A receber' : 'A pagar') : (l.tipo === 'receita' ? 'Recebido' : 'Pago')) + '</td><td class="num in">' + (sinal(l) > 0 ? esc(brl(v)) : '') + '</td><td class="num out">' + (sinal(l) < 0 ? esc(brl(v)) : '') + '</td><td>' + (arr(l.anexos).length ? '' + arr(l.anexos).length : '') + '</td></tr>';
    }).join('');
    var saldoIni = saldoAte(iso(addDays(parseISO(r.de + '-01'), -1)));
    var saldoFim = saldoAte(lastDayISO(r.ate));
    var cats = Object.keys(t.porCat).sort(function (a, b) { return t.porCat[b] - t.porCat[a]; }).map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="num">' + esc(brl(t.porCat[k])) + '</td><td class="num">' + fmtPct(pct(t.porCat[k], t.despesa)) + '</td></tr>'; }).join('');
    var html = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Financeiro ' + esc(label) + ' · ' + esc(CFG.marca || '') + '</title><style>' +
      'body{font:12px/1.45 -apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#13213D;margin:24px}h1{font-size:20px;margin:0;color:' + esc(S.settings.cor || '#04316A') + '}h2{font-size:14px;margin:22px 0 8px;border-bottom:2px solid ' + esc(S.settings.cor2 || '#D33B76') + ';padding-bottom:4px}' +
      '.top{display:flex;justify-content:space-between;align-items:flex-end;gap:12px}.muted,small{color:#5C6378}.kp{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.kp div{border:1px solid #E7DFE4;border-radius:8px;padding:8px}.kp b{display:block;font-size:15px}' +
      'table{width:100%;border-collapse:collapse}td,th{padding:5px 6px;border-bottom:1px solid #E7DFE4;text-align:left;vertical-align:top}th{font-size:11px;text-transform:uppercase;color:#5C6378}.num{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.in{color:#1D6E47}.out{color:#A3271F}' +
      '.sub td{font-weight:700;background:#F3EDF1}.fotos{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}.fotos figure{margin:0;break-inside:avoid;border:1px solid #E7DFE4;border-radius:8px;padding:8px}.fotos img{width:100%;max-height:420px;object-fit:contain}.fotos figcaption{font-size:11px;margin-top:4px}' +
      '.bar{position:sticky;top:0;background:#fff;padding:8px 0 12px;display:flex;gap:8px}.bar button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #ccc;background:#04316A;color:#fff}@media print{.bar{display:none}body{margin:0}}</style></head><body>' +
      '<div class="bar"><button onclick="window.print()">Imprimir / Salvar PDF</button><button onclick="window.close()" style="background:#fff;color:#13213D">Fechar</button></div>' +
      '<div class="top"><div><h1>' + esc(CLI ? CLI.nome : CFG.marca || 'Financeiro') + ' — Relatório financeiro</h1><div class="muted">' + esc(label) + '</div></div><div class="muted">Gerado em ' + fmtDate(todayISO()) + '</div></div>' +
      '<h2>Resumo</h2><div class="kp"><div>Receitas<b class="in">' + esc(brl(t.receita)) + '</b></div><div>Despesas<b class="out">' + esc(brl(t.despesa)) + '</b></div><div>' + (t.lucro >= 0 ? 'Lucro' : 'Prejuízo') + '<b>' + esc(brl(t.lucro)) + '</b><small>margem ' + fmtPct(t.margem) + '</small></div><div>Saldo em caixa<b>' + esc(brl(saldoFim)) + '</b><small>início: ' + esc(brl(saldoIni)) + '</small></div>' +
      '<div>Despesas fixas<b>' + esc(brl(t.fixa)) + '</b></div><div>Despesas variáveis<b>' + esc(brl(t.variavel)) + '</b></div><div>Investimentos<b>' + esc(brl(t.investimento)) + '</b></div><div>Capital social<b>' + esc(brl(f.capital_social)) + '</b></div></div>' +
      '<h2>DRE simplificada</h2>' + dreTable(t).replace('class="table-wrap dre"', '') +
      (cats ? '<h2>Despesas por categoria</h2><table><tbody>' + cats + '</tbody></table>' : '') +
      '<h2>Extrato de lançamentos (' + r.list.length + ')</h2><table><thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Situação</th><th class="num">Entrada</th><th class="num">Saída</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
      (fotos.length ? '<h2>Comprovantes (' + fotos.length + ')</h2><div class="fotos">' + fotos.map(function (x) { return '<figure><img src="' + esc(anexoUrl(x.a)) + '" alt=""><figcaption>' + fmtDate(x.l.data) + ' · ' + esc(x.l.descricao) + ' · ' + esc(brl(x.l.valor)) + '</figcaption></figure>'; }).join('') + '</div>' : '') +
      '</body></html>';
    var w = window.open('', '_blank');
    if (!w) { toast('Permita pop-ups para gerar o PDF.', true); return; }
    w.document.open(); w.document.write(html); w.document.close();
  };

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
