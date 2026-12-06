window.TP = {};
TP.MODS = [['h_natacao','Natação',0],['h_bike','Bike',1],['h_corrida','Corrida',2],['h_forca','Musculação',3],['h_multi','Multiesporte',4],['h_outros','Outros',-1]];
TP.PAL = ['#2f78a8', '#df9532', '#5fb38a', '#963c63', '#7a6ccc', '#a39e93'];
TP.col = (i) => i < 0 ? 'var(--cds-chart-muted)' : TP.PAL[i];
TP.MODC = { 'Natação': 0, 'Bike': 1, 'Corrida': 2, 'Força': 3, 'Multiesporte': 4 };
TP.htot = (r) => TP.MODS.reduce((a, [k]) => a + (Number(r[k]) || 0), 0);
TP.MES = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
TP.DIA = ['dom','seg','ter','qua','qui','sex','sáb'];
TP.fmtMes = (s) => TP.MES[Number(s.slice(5, 7)) - 1] + '/' + s.slice(2, 4);
TP.fmtDia = (s) => s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(2, 4);
TP.utcMes = (d) => TP.MES[d.getUTCMonth()] + '/' + String(d.getUTCFullYear()).slice(2);
TP.dec = (v, n) => (n == null ? String(v) : Number(v).toFixed(n)).replace('.', ',');
TP.e = (v) => v === '' || v == null || (typeof v === 'number' && isNaN(v));
TP.n = (v) => TP.e(v) ? '—' : Math.round(Number(v));
TP.pace = (v) => { if (TP.e(v)) return '—'; const n = Number(v); let m = Math.floor(n), s = Math.round((n - m) * 60); if (s === 60) { m++; s = 0; } return m + ':' + String(s).padStart(2, '0'); };
TP.mmss = (sec) => { if (TP.e(sec)) return '—'; const n = Number(sec); return Math.floor(n / 60) + ':' + String(Math.round(n % 60)).padStart(2, '0'); };
TP.FMT = { mmss: TP.mmss, pace: TP.pace, h: (v) => TP.dec(Number(v), 1) + ' h', int: (v) => String(Math.round(v)), km: (v) => TP.dec(Number(v), 1) + ' km' };
TP.TICK = { mmss: TP.mmss, pace: TP.pace, h: (v) => v + 'h', int: d3.format('d'), km: (v) => v + ' km' };
TP.tip = (box) => { let t = box.querySelector(':scope > .tip'); if (!t) { t = document.createElement('div'); t.className = 'tip'; box.appendChild(t); } return {
  show(lines, x, y) { t.replaceChildren(); lines.forEach((l, i) => { const d = document.createElement('div'); if (i === 0) d.className = 'd'; d.textContent = l; t.appendChild(d); }); t.style.opacity = 1; const bw = box.clientWidth, tw = t.offsetWidth; t.style.left = Math.max(0, Math.min(bw - tw, x + 12)) + 'px'; t.style.top = Math.max(0, y - 48) + 'px'; },
  hide() { t.style.opacity = 0; } }; };
TP.axis = (g) => { g.attr('font-size', null).attr('font-family', null).attr('class', 'axis'); g.selectAll('text').style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)'); g.selectAll('line').attr('stroke', 'var(--cds-chart-grid)'); g.select('.domain').attr('stroke', 'var(--cds-chart-axis)'); };
TP.ready = (el, id) => {
  const d = dash.data(id);
  if (d.status === 'loading') { el.replaceChildren(); return null; }
  el.classList.remove('dash-skeleton');
  if (d.status !== 'ok') {
    el.replaceChildren();
    if (d.status === 'error') { el.style.display = 'flex'; el.style.alignItems = 'center'; el.style.justifyContent = 'center'; const dot = document.createElement('span'); dot.style.cssText = 'width:.375rem;height:.375rem;border-radius:50%;background:var(--color-bad);margin-right:8px'; const s = document.createElement('span'); s.className = 'muted'; s.textContent = 'Não carregou'; el.append(dot, s); }
    else el.textContent = '—';
    return null;
  }
  el.replaceChildren(); el.style.display = ''; return d.data;
};
TP.compact = (el) => window.matchMedia('(min-width:1200px)').matches ? (el.closest('#inicio') ? 0.6 : 0.78) : 1;
TP.svg = (el, H, label) => { H = Math.round(H * TP.compact(el)); const W = el.clientWidth || 600; return { W, H, svg: d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', label || '') }; };
TP.yGrid = (svg, y, m, W, fmt, n) => svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(n || 4).tickFormat(fmt || null).tickSize(-(W - m.l - m.r))).call(TP.axis).call(g => g.select('.domain').remove()).call(g => g.selectAll('line').attr('stroke-dasharray', '2 3'));
TP.bars = (el, rows, o) => {
  const { W, H, svg } = TP.svg(el, o.H || 240, o.label), m = { t: 12, r: 8, b: 26, l: 44 };
  const x = d3.scaleBand(rows.map(o.x), [m.l, W - m.r]).padding(o.pad == null ? 0.3 : o.pad);
  const ymax = d3.max(rows, r => Math.max(o.y(r), o.ref || 0)) * 1.1 || 1;
  const y = d3.scaleLinear([0, ymax], [H - m.b, m.t]).nice();
  TP.yGrid(svg, y, m, W, o.yFmt);
  const keys = rows.map(o.x), firsts = o.ticks ? o.ticks(keys) : keys;
  const step = Math.ceil(firsts.length / Math.max(2, Math.floor(W / 64)));
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(firsts.filter((_, i) => i % step === 0)).tickFormat(o.xFmt).tickSize(0).tickPadding(8)).call(TP.axis).call(g => g.select('.domain').attr('stroke', 'var(--cds-chart-axis)'));
  const tip = TP.tip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', r => x(o.x(r))).attr('width', x.bandwidth()).attr('y', r => y(o.y(r))).attr('height', r => y(0) - y(o.y(r))).attr('rx', Math.min(4, x.bandwidth() / 2)).style('fill', o.color)
    .on('mousemove', (e, r) => { const [px, py] = d3.pointer(e, el); tip.show(o.tip(r), px, py); }).on('mouseleave', () => tip.hide());
  if (o.ref) svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(o.ref)).attr('y2', y(o.ref)).attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '5 4');
  return { svg, x, y, m, W, H };
};
TP.weekTicks = (ks) => ks.filter((s, i) => i === 0 || s.slice(5, 7) !== ks[i - 1].slice(5, 7));
TP.rowsTo = (tb, rows, cells) => { const frag = document.createDocumentFragment(); rows.forEach(r => { const tr = document.createElement('tr'); if (r.id) { tr.dataset.id = r.id; tr.className = 'go'; tr.tabIndex = 0; } cells(r).forEach(([v, c]) => { const td = document.createElement('td'); td.textContent = v; if (c) td.className = c; tr.appendChild(td); }); frag.appendChild(tr); }); tb.replaceChildren(frag); };
TP.tbody = (id, tb) => { const d = dash.data(id); if (d.status !== 'ok') { tb.replaceChildren(); return null; } return d.data; };
TP.el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---- cores das modalidades, abas e impressão (fora dos desenhos: só estilos e atributos)
document.querySelectorAll('.tp [data-c]').forEach(e => { const c = TP.col(Number(e.dataset.c)); if (e.classList.contains('sw')) e.style.background = c; else e.style.setProperty('--mod-c', c); });
function showTab(t) {
  document.querySelectorAll('.tp .side button').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === t)));
  document.querySelectorAll('.tp section.tab').forEach(s => { s.hidden = s.dataset.tab !== t; });
}
document.querySelectorAll('.tp .side button').forEach(b => b.addEventListener('click', () => { showTab(b.dataset.tab); dash.setLink(b.dataset.tab); }));
document.querySelectorAll('.tp [data-goto]').forEach(b => b.addEventListener('click', () => { showTab(b.dataset.goto); dash.setLink(b.dataset.goto); document.querySelector('.tp .top').scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
// redesenha os gráficos quando a largura muda (girar o celular, redimensionar a janela, trocar de aba)
const TP_CHARTS = ['scatter', 'evo', 'semanas-mod', 'mes-dias', 'tri', 'ret-plano', 'ret-fc', 'ritmo', 'run-mes', 'carga', 'forca', 'gauge'];
const redrawCharts = () => TP_CHARTS.forEach(n => dash.draw(n));
document.querySelectorAll('.tp .side button, .tp [data-goto]').forEach(b => b.addEventListener('click', () => setTimeout(redrawCharts, 0)));
(() => { const m = document.querySelector('.tp main'); if (!m || !window.ResizeObserver) return; let w = m.clientWidth, t;
  new ResizeObserver(() => { const nw = m.clientWidth; if (Math.abs(nw - w) < 8) return; w = nw; clearTimeout(t); t = setTimeout(redrawCharts, 180); }).observe(m); })();
const named = location.hash.slice(1).replace(/[^a-z]/g, '');
if (named && document.querySelector('.tp section.tab[data-tab="' + named + '"]')) showTab(named);
let tabBeforePrint = null;
window.addEventListener('beforeprint', () => { if (tabBeforePrint == null) { const sel = document.querySelector('.tp .side button[aria-selected="true"]'); tabBeforePrint = sel ? sel.dataset.tab : 'inicio'; } document.querySelectorAll('.tp section.tab').forEach(s => { s.hidden = false; }); });
window.addEventListener('afterprint', () => { if (tabBeforePrint != null) { showTab(tabBeforePrint); tabBeforePrint = null; } });

// ---- números
dash.draw('ind', (el) => {
  const ind = dash.data('indicadores');
  if (ind.status === 'loading') return;
  el.classList.remove('dash-skeleton');
  if (ind.status !== 'ok') { el.textContent = '—'; return; }
  const k = (el.getAttribute('data-where') || '').split('=')[1], row = ind.data.find(r => r.chave === k);
  el.textContent = row ? String(row.valor).replace(/\.0$/, '').replace('.', ',') : '—';
});

// ---- minigráficos das modalidades
dash.draw('spark', (el) => {
  const rows = TP.ready(el, 'evolucao'); if (!rows) return;
  const col = el.dataset.col, inv = el.dataset.invert === '1', c = TP.col(Number(el.dataset.c));
  const R = rows.map((r, i) => ({ i, v: TP.e(r[col]) ? null : Number(r[col]) }));
  const W = el.clientWidth || 240, H = 46, svg = d3.select(el).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${H}`).attr('role', 'img').attr('aria-label', 'Evolução mês a mês');
  const vals = R.filter(r => r.v != null).map(r => r.v);
  const x = d3.scaleLinear([0, R.length - 1], [3, W - 6]), y = d3.scaleLinear(d3.extent(vals), inv ? [4, H - 4] : [H - 4, 4]);
  const line = d3.line().defined(r => r.v != null).x(r => x(r.i)).y(r => y(r.v));
  const area = d3.area().defined(r => r.v != null).x(r => x(r.i)).y0(inv ? 0 : H).y1(r => y(r.v));
  svg.append('path').datum(R).attr('d', area).style('fill', c).style('fill-opacity', 0.1);
  svg.append('path').datum(R).attr('d', line).attr('fill', 'none').style('stroke', c).attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
  const last = R.filter(r => r.v != null).at(-1);
  if (last) svg.append('circle').attr('cx', x(last.i)).attr('cy', y(last.v)).attr('r', 3.5).style('fill', c);
});

// ---- evolução mensal
dash.draw('evo', (el) => {
  const rows = TP.ready(el, 'evolucao'); if (!rows) return;
  const col = el.dataset.col, kind = el.dataset.kind, inv = el.dataset.invert === '1', f = el.dataset.fmt, c = TP.col(Number(el.dataset.c));
  const R = rows.slice(el.dataset.last ? -Number(el.dataset.last) : 0).map(r => ({ mes: r.mes, v: TP.e(r[col]) ? null : Number(r[col]), r }));
  const { W, H, svg } = TP.svg(el, Number(el.dataset.h) || 240, 'Evolução mês a mês'), m = { t: 18, r: 14, b: 26, l: 44 };
  const x = d3.scaleBand(R.map(r => r.mes), [m.l, W - m.r]).padding(kind === 'bar' ? 0.3 : 0);
  const vals = R.filter(r => r.v != null).map(r => r.v);
  let y;
  if (kind === 'bar') y = d3.scaleLinear([0, d3.max(vals) * 1.15 || 1], [H - m.b, m.t]).nice();
  else { const [lo, hi] = d3.extent(vals), pad = (hi - lo) * 0.15 || 1; y = d3.scaleLinear(inv ? [hi + pad, lo - pad] : [lo - pad, hi + pad], [H - m.b, m.t]); }
  if (el.dataset.band === '1' && x('2026-03') != null) {
    const x0 = x('2026-03'), x1 = x('2026-11') + x.bandwidth();
    svg.append('rect').attr('x', x0).attr('width', x1 - x0).attr('y', m.t).attr('height', H - m.t - m.b).style('fill', 'var(--cds-chart-status-critical)').style('fill-opacity', 0.07);
    if (H >= 130) svg.append('text').attr('x', x0 + 6).attr('y', m.t + 12).style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)').text('lesão e pausa');
  }
  TP.yGrid(svg, y, m, W, TP.TICK[f], H < 130 ? 2 : 4);
  if (H < 130) svg.selectAll('.axis text').style('font-size', '10px');
  const ks = TP.weekTicks(R.map(r => r.mes + '-01')).map(s => s.slice(0, 7)), step = Math.max(1, Math.ceil(ks.length / Math.max(2, Math.floor(W / 56))));
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(ks.filter((_, i) => i % step === 0)).tickFormat(s => TP.fmtMes(s + '-01')).tickSize(0).tickPadding(8)).call(TP.axis);
  const tip = TP.tip(el), cx = r => x(r.mes) + x.bandwidth() / 2;
  const show = (e, r) => { const [px, py] = d3.pointer(e, el); tip.show([TP.fmtMes(r.mes + '-01'), r.v == null ? 'sem registro' : TP.FMT[f](r.v)], px, py); };
  if (kind === 'bar') {
    svg.append('g').selectAll('rect').data(R.filter(r => r.v != null)).join('rect').attr('x', r => x(r.mes)).attr('width', x.bandwidth()).attr('y', r => y(r.v)).attr('height', r => y(0) - y(r.v)).attr('rx', Math.min(4, x.bandwidth() / 2)).style('fill', c)
      .on('mousemove', show).on('mouseleave', () => tip.hide());
  } else {
    svg.append('path').datum(R).attr('d', d3.area().defined(r => r.v != null).x(cx).y0(H - m.b).y1(r => y(r.v))).style('fill', c).style('fill-opacity', 0.08);
    svg.append('path').datum(R.filter(r => r.v != null)).attr('d', d3.line().x(cx).y(r => y(r.v))).attr('fill', 'none').style('stroke', c).style('stroke-opacity', 0.35).attr('stroke-width', 1.5).attr('stroke-dasharray', '3 3');
    svg.append('path').datum(R).attr('d', d3.line().defined(r => r.v != null).x(cx).y(r => y(r.v))).attr('fill', 'none').style('stroke', c).attr('stroke-width', 2.5).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
    svg.append('g').selectAll('circle').data(R.filter(r => r.v != null)).join('circle').attr('cx', cx).attr('cy', r => y(r.v)).attr('r', 3.5).style('fill', 'var(--color-panel)').style('stroke', c).attr('stroke-width', 2)
      .on('mousemove', show).on('mouseleave', () => tip.hide());
  }
  const last = R.filter(r => r.v != null).at(-1);
  if (last) { const lx = kind === 'bar' ? x(last.mes) + x.bandwidth() / 2 : cx(last);
    svg.append('text').attr('x', Math.min(lx, W - m.r)).attr('y', y(last.v) - 8).attr('text-anchor', 'end').style('fill', 'var(--color-fg)').style('font-size', 'var(--cds-font-size-caption)').style('font-weight', 600).text(TP.FMT[f](last.v)); }
});

// ---- volume semanal e trimestres
dash.draw('semanas-mod', (el) => {
  const rows = TP.ready(el, 'semanas'); if (!rows) return;
  const { W, H, svg } = TP.svg(el, 280, 'Horas de treino por semana, por modalidade'), m = { t: 16, r: 8, b: 26, l: 40 };
  const st = d3.stack().keys(TP.MODS.map(k => k[0])).value((r, k) => Number(r[k]) || 0)(rows);
  const x = d3.scaleBand(rows.map(r => r.semana), [m.l, W - m.r]).padding(0.18);
  const y = d3.scaleLinear([0, d3.max(st.at(-1), s => s[1]) * 1.08 || 1], [H - m.b, m.t]).nice();
  TP.yGrid(svg, y, m, W, v => v + 'h');
  const ks = TP.weekTicks(rows.map(r => r.semana)), step = Math.ceil(ks.length / Math.max(2, Math.floor(W / 60)));
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(ks.filter((_, i) => i % step === 0)).tickFormat(TP.fmtMes).tickSize(0).tickPadding(8)).call(TP.axis);
  const tip = TP.tip(el);
  svg.append('g').selectAll('g').data(st).join('g').style('fill', (_, i) => TP.col(TP.MODS[i][2])).selectAll('rect').data(s => s).join('rect')
    .attr('x', s => x(s.data.semana)).attr('width', x.bandwidth()).attr('y', s => y(s[1])).attr('height', s => Math.max(0, y(s[0]) - y(s[1])))
    .on('mousemove', (e, s) => { const [px, py] = d3.pointer(e, el); tip.show(['Semana até ' + TP.fmtDia(s.data.semana)].concat(TP.MODS.filter(([k]) => Number(s.data[k]) > 0).map(([k, n]) => n + ': ' + TP.dec(Number(s.data[k]), 1) + ' h')), px, py); })
    .on('mouseleave', () => tip.hide());
  [['2026-03-08', 'diagnóstico', 'start'], ['2026-09-20', 'pausa', 'end'], ['2026-11-29', 'retorno', 'end']].forEach(([s, t, a], i) => { if (x(s) == null) return; const gx = x(s) + x.bandwidth() / 2;
    svg.append('line').attr('x1', gx).attr('x2', gx).attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '4 4');
    svg.append('text').attr('x', a === 'start' ? gx + 4 : gx - 4).attr('text-anchor', a).attr('y', m.t + (i === 2 ? 22 : 8)).style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)').text(t); });
});
dash.draw('tri', (el) => {
  const rows = TP.ready(el, 'trimestres_mod'); if (!rows) return;
  const { W, H, svg } = TP.svg(el, 34 * rows.length + 30, 'Participação de cada modalidade nas horas de cada trimestre'), m = { t: 4, r: 8, b: 24, l: 64 };
  const y = d3.scaleBand(rows.map(r => r.tri), [m.t, H - m.b]).padding(0.28), x = d3.scaleLinear([0, 1], [m.l, W - m.r]);
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat(d3.format('.0%')).tickSize(-(H - m.t - m.b))).call(TP.axis).call(g => g.select('.domain').remove()).call(g => g.selectAll('line').attr('stroke-dasharray', '2 3'));
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).tickSize(0).tickPadding(8)).call(TP.axis).call(g => g.select('.domain').remove());
  const pk = TP.MODS.map(k => 'pct_' + k[0].slice(2)), st = d3.stack().keys(pk).value((r, k) => Number(r[k]) || 0)(rows), tip = TP.tip(el);
  svg.append('g').selectAll('g').data(st).join('g').style('fill', (_, i) => TP.col(TP.MODS[i][2])).selectAll('rect').data(s => s).join('rect')
    .attr('y', s => y(s.data.tri)).attr('height', y.bandwidth()).attr('x', s => x(s[0])).attr('width', s => Math.max(0, x(s[1]) - x(s[0]) - 1))
    .on('mousemove', (e, s) => { const [px, py] = d3.pointer(e, el); tip.show([s.data.tri + ' · ' + TP.dec(Number(s.data.h_total), 1) + ' h no total'].concat(TP.MODS.filter(([k]) => Number(s.data[k]) > 0).map(([k, n]) => n + ': ' + TP.dec(Number(s.data[k]), 1) + ' h (' + Math.round(Number(s.data['pct_' + k.slice(2)]) * 100) + '%)')), px, py); })
    .on('mouseleave', () => tip.hide());
});

// ---- retorno da corrida
const RUN_C = () => TP.col(2), LEVE = 168;
dash.draw('ret-track', (el) => {
  const d = dash.data('retorno_plano'); if (d.status !== 'ok') { el.replaceChildren(); return; }
  const frag = document.createDocumentFragment();
  d.data.forEach(r => {
    const w = TP.el('div', 'wk ' + r.status), bar = TP.el('div', 'b'), fill = TP.el('div', 'f');
    fill.style.height = Math.min(100, (Number(r.min_feitos) / Number(r.min_prev)) * 100) + '%';
    bar.title = 'Semana ' + r.semana_n + ': ' + r.min_feitos + ' de ' + r.min_prev + ' min';
    bar.appendChild(fill);
    w.append(bar, TP.el('span', null, 'S' + r.semana_n), TP.el('span', null, r.min_feitos + '/' + r.min_prev));
    frag.appendChild(w);
  });
  el.replaceChildren(frag);
});
dash.draw('ret-plano', (el) => {
  const rows = TP.ready(el, 'retorno_plano'); if (!rows) return;
  const { W, H, svg } = TP.svg(el, 240, 'Minutos de corrida previstos e feitos por semana'), m = { t: 22, r: 8, b: 40, l: 44 };
  const x = d3.scaleBand(rows.map(r => r.semana_n), [m.l, W - m.r]).padding(0.28);
  const y = d3.scaleLinear([0, d3.max(rows, r => Number(r.min_prev)) * 1.1], [H - m.b, m.t]).nice();
  TP.yGrid(svg, y, m, W, v => v + ' min');
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickFormat(n => 'S' + n).tickSize(0).tickPadding(8)).call(TP.axis);
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', r => x(r.semana_n) + x.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', '10px').text(r => r.periodo.slice(0, 5));
  const tip = TP.tip(el), show = (e, r) => { const [px, py] = d3.pointer(e, el); tip.show(['Semana ' + r.semana_n + ' · ' + r.periodo, 'Plano: ' + r.plano + ' (' + r.min_prev + ' min)', 'Feito: ' + r.sessoes_feitas + ' corridas, ' + r.min_feitos + ' min', r.fonte], px, py); };
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', r => x(r.semana_n)).attr('width', x.bandwidth()).attr('y', r => y(r.min_prev)).attr('height', r => y(0) - y(r.min_prev)).attr('rx', 5)
    .attr('fill', 'none').attr('stroke', 'var(--cds-chart-axis)').attr('stroke-width', 1.5).attr('stroke-dasharray', r => r.status === 'futura' ? '4 3' : null).on('mousemove', show).on('mouseleave', () => tip.hide());
  svg.append('g').selectAll('rect').data(rows.filter(r => Number(r.min_feitos) > 0)).join('rect').attr('x', r => x(r.semana_n) + 3).attr('width', x.bandwidth() - 6).attr('y', r => y(r.min_feitos)).attr('height', r => y(0) - y(r.min_feitos)).attr('rx', 4).style('fill', RUN_C())
    .on('mousemove', show).on('mouseleave', () => tip.hide());
  svg.append('g').selectAll('text.v').data(rows.filter(r => r.status !== 'futura')).join('text').attr('x', r => x(r.semana_n) + x.bandwidth() / 2).attr('y', r => y(r.min_prev) - 6).attr('text-anchor', 'middle').style('fill', 'var(--color-fg)').style('font-size', 'var(--cds-font-size-caption)').style('font-weight', 600).text(r => r.min_feitos + '/' + r.min_prev);
});
dash.draw('ret-fc', (el) => {
  const rows = TP.ready(el, 'retorno'); if (!rows) return;
  const { W, H, svg } = TP.svg(el, 240, 'FC média de cada corrida do retorno'), m = { t: 22, r: 16, b: 40, l: 44 };
  const x = d3.scalePoint(rows.map(r => r.id), [m.l + 30, W - m.r - 30]);
  const fcs = rows.map(r => Number(r.fc_media)), y = d3.scaleLinear([Math.min(150, d3.min(fcs) - 5), Math.max(185, d3.max(fcs) + 5)], [H - m.b, m.t]);
  TP.yGrid(svg, y, m, W, v => v + ' bpm');
  svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y.range()[1]).attr('height', y(LEVE) - y.range()[1]).style('fill', 'var(--cds-chart-status-critical)').style('fill-opacity', 0.06);
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(LEVE)).attr('y2', y(LEVE)).attr('stroke', 'var(--cds-chart-status-critical)').attr('stroke-dasharray', '5 4');
  svg.append('text').attr('x', W - m.r).attr('y', y(LEVE) - 6).attr('text-anchor', 'end').style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)').text('teto do leve: 168');
  svg.append('path').datum(rows).attr('d', d3.line().x(r => x(r.id)).y(r => y(Number(r.fc_media)))).attr('fill', 'none').attr('stroke', 'var(--cds-chart-axis)').attr('stroke-width', 1.5);
  const tip = TP.tip(el);
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', r => x(r.id)).attr('cy', r => y(Number(r.fc_media))).attr('r', 7)
    .style('fill', r => Number(r.fc_media) > LEVE ? 'var(--cds-chart-status-critical)' : RUN_C()).style('stroke', 'var(--color-panel)').attr('stroke-width', 2)
    .on('mousemove', (e, r) => { const [px, py] = d3.pointer(e, el); tip.show([TP.fmtDia(r.data), Math.round(r.fc_media) + ' bpm de média · máx. ' + Math.round(r.fc_max), TP.n(r.min) + ' min a ' + TP.pace(r.pace) + '/km'], px, py); }).on('mouseleave', () => tip.hide());
  svg.append('g').selectAll('text').data(rows).join('text').attr('x', r => x(r.id)).attr('y', r => y(Number(r.fc_media)) - 13).attr('text-anchor', 'middle').style('fill', 'var(--color-fg)').style('font-size', 'var(--cds-font-size-caption)').style('font-weight', 600).text(r => Math.round(r.fc_media));
  svg.append('g').selectAll('text.d').data(rows).join('text').attr('x', r => x(r.id)).attr('y', H - 18).attr('text-anchor', 'middle').style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)').text(r => TP.DIA[new Date(r.data + 'T12:00:00Z').getUTCDay()] + ' ' + r.data.slice(8, 10) + '/' + r.data.slice(5, 7));
});
dash.draw('ret-cards', (el) => {
  const d = dash.data('retorno'); if (d.status !== 'ok') { el.replaceChildren(); return; }
  const frag = document.createDocumentFragment();
  d.data.slice().reverse().forEach(r => {
    const card = TP.el('div', 'run'), top = TP.el('div', 'rt');
    top.append(TP.el('h3', null, TP.DIA[new Date(r.data + 'T12:00:00Z').getUTCDay()] + ', ' + r.data.slice(8, 10) + '/' + r.data.slice(5, 7)), TP.el('span', 'muted', 'semana ' + r.semana_n + ' · ' + r.local.toLowerCase()));
    const meta = TP.el('div', 'rm');
    [[TP.n(r.min) + ' min', 'previsto ' + r.alvo_min], [TP.pace(r.pace), 'min/km'], [TP.n(r.fc_media), 'bpm de média']].forEach(([v, l]) => { const box = TP.el('div'); box.append(TP.el('b', null, v), TP.el('span', null, l)); meta.appendChild(box); });
    const chips = TP.el('div', 'chips');
    chips.appendChild(TP.el('span', 'chip ' + (Number(r.fc_media) > LEVE ? 'bad' : 'ok'), Number(r.fc_media) > LEVE ? 'FC acima do leve' : 'FC no leve'));
    chips.appendChild(TP.el('span', 'chip ' + (Number(r.pace) >= 7 ? 'ok' : 'warn'), Number(r.pace) >= 7 ? 'ritmo acima de 7:00' : 'ritmo abaixo de 7:00'));
    chips.appendChild(TP.el('span', 'chip ' + (r.forca_antes === 'logo antes' ? 'bad' : 'ok'), r.forca_antes === 'logo antes' ? 'musculação logo antes' : 'sem musculação antes'));
    card.append(top, meta, chips); frag.appendChild(card);
  });
  el.replaceChildren(frag);
});
dash.draw('tb-retsem', (tb) => { const rows = TP.tbody('retorno_semanas', tb); if (!rows) return;
  const frag = document.createDocumentFragment();
  rows.slice().reverse().forEach(r => { const tr = document.createElement('tr'); tr.dataset.key = r.semana;
    [[r.periodo], [r.corridas], [r.min_corrida], [r.natacao], [d3.format(',')(Number(r.m_natacao)).replace(/,/g, '.') + ' m', 'hide-narrow'], [r.min_bike], [r.forca], [r.descanso]]
      .forEach(([v, c]) => { const td = document.createElement('td'); td.textContent = v; if (c) td.className = c; tr.appendChild(td); }); frag.appendChild(tr); });
  tb.replaceChildren(frag); });

// lista de treinos no mesmo formato dos "Últimos treinos" do Início; cada linha abre a página do treino
TP.dataCurta = (dt, ano) => TP.DIA[new Date(dt + 'T12:00:00Z').getUTCDay()] + ', ' + dt.slice(8, 10) + '/' + dt.slice(5, 7) + (ano ? '/' + dt.slice(2, 4) : '');
TP.titulos = () => { const d = dash.data('atividades'), m = new Map(); if (d.status === 'ok') d.data.forEach(r => m.set(String(r.id).slice(0, 16), r)); return m; };
TP.listaTreinos = (el, itens, vazio) => {
  const frag = document.createDocumentFragment();
  itens.forEach(it => {
    const row = TP.el('div', 'row go'), bar = TP.el('span', 'bar'), mid = TP.el('div'), c = TP.MODC[it.mod];
    bar.style.background = TP.col(c == null ? -1 : c);
    mid.append(TP.el('b', null, it.titulo || it.mod), TP.el('span', 'muted', it.sub.filter(Boolean).join(' · ')));
    row.append(bar, mid, TP.el('span', 'chip ok', it.chip || '—'));
    row.tabIndex = 0; row.setAttribute('role', 'link'); row.setAttribute('aria-label', (it.titulo || it.mod) + ': abrir o treino');
    row.addEventListener('click', () => TP.abreTreino(it.id));
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); } });
    frag.appendChild(row);
  });
  if (!itens.length) frag.appendChild(TP.el('p', 'muted', vazio || 'Nenhum treino encontrado.'));
  el.replaceChildren(frag);
};
TP.fc = (v) => TP.e(v) ? null : 'FC ' + Math.round(v);
TP.dur = (v) => { if (TP.e(v)) return '—'; const m = Math.round(Number(v)); return m >= 60 ? Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0') : m + ' min'; };
// ---- natação
const timeAxis = (svg, x, H, m, W) => svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(3, Math.floor(W / 90))).tickFormat(TP.utcMes).tickSize(0).tickPadding(8)).call(TP.axis);
dash.draw('ritmo', (el) => {
  const rows = TP.ready(el, 'natacao'); if (!rows) return;
  // ritmo mediano da piscina em cada mês (o mar varia demais com ondas e navegação)
  const pisc = rows.filter(r => r.local === 'Piscina' && !TP.e(r.ritmo_s));
  const M = d3.rollups(pisc, v => ({ p: d3.median(v, r => Number(r.ritmo_s)), n: v.length, m: d3.sum(v, r => Number(r.metros) || 0) }), r => r.data.slice(0, 7))
    .map(([mes, o]) => ({ mes, dt: new Date(mes + '-15T12:00:00Z'), ...o })).sort((a, b) => a.dt - b.dt);
  if (!M.length) { el.textContent = '—'; return; }
  const { W, H, svg } = TP.svg(el, 280, 'Ritmo mediano na piscina por mês'), m = { t: 22, r: 16, b: 26, l: 44 };
  const x = d3.scaleUtc([d3.utcMonth.offset(M[0].dt, -1), d3.utcMonth.offset(M[M.length - 1].dt, 1)], [m.l, W - m.r]);
  const ext = d3.extent(M, r => r.p), y = d3.scaleLinear([ext[1] + 6, ext[0] - 6], [H - m.b, m.t]);
  TP.yGrid(svg, y, m, W, TP.mmss); timeAxis(svg, x, H, m, W);
  // linha quebra quando passa mais de um mês sem nadar na piscina
  const seg = []; M.forEach((r, i) => { if (!i || d3.utcMonth.count(M[i - 1].dt, r.dt) > 1) seg.push([]); seg[seg.length - 1].push(r); });
  const cor = TP.col(0);
  seg.forEach(g => svg.append('path').datum(g).attr('fill', 'none').attr('stroke', cor).attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('d', d3.line().x(r => x(r.dt)).y(r => y(r.p))));
  const tip = TP.tip(el);
  svg.append('g').selectAll('circle').data(M).join('circle').attr('cx', r => x(r.dt)).attr('cy', r => y(r.p)).attr('r', 4.5)
    .style('fill', cor).style('stroke', 'var(--color-panel)').attr('stroke-width', 1.5)
    .on('mousemove', (e, r) => { const [px, py] = d3.pointer(e, el); tip.show([TP.fmtMes(r.mes + '-01'), TP.mmss(r.p) + ' /100 m', r.n + (r.n > 1 ? ' sessões' : ' sessão') + ' · ' + TP.dec(r.m / 1000, 1) + ' km'], px, py); })
    .on('mouseleave', () => tip.hide());
  // destaca o último mês e o melhor
  const ult = M[M.length - 1], melhor = M.reduce((a, b) => (b.p < a.p ? b : a));
  [[ult, 'agora ' + TP.mmss(ult.p)], ...(melhor !== ult ? [[melhor, 'melhor ' + TP.mmss(melhor.p)]] : [])].forEach(([r, t]) =>
    svg.append('text').attr('x', x(r.dt)).attr('y', y(r.p) - 10).attr('text-anchor', x(r.dt) > W - 60 ? 'end' : 'middle')
      .style('font-size', 'var(--cds-font-size-caption)').style('font-weight', 600).style('fill', 'var(--color-fg)').text(t));
});
dash.draw('tb-nat', (el) => { const rows = TP.tbody('natacao', el); if (!rows) return; const T = TP.titulos();
  TP.listaTreinos(el, rows.slice().sort((a, b) => String(b.id).localeCompare(String(a.id))).map(r => { const t = T.get(String(r.id).slice(0, 16));
    return { id: r.id, mod: 'Natação', titulo: t ? t.titulo : 'Natação', chip: r.metros + ' m',
      sub: [TP.dataCurta(r.data, true), r.local, r.ritmo_100m ? r.ritmo_100m + ' /100 m' : null, TP.e(r.swolf) ? null : 'swolf ' + Math.round(r.swolf), TP.fc(r.fc_media)] }; })); });

// ---- bike

dash.draw('tb-bike', (el) => { const rows = TP.tbody('bike', el); if (!rows) return;
  TP.listaTreinos(el, rows.filter(r => r.categoria === 'Treino').sort((a, b) => String(b.id).localeCompare(String(a.id))).map(r => ({ id: r.id, mod: 'Bike', titulo: r.titulo,
    chip: Number(r.km) ? TP.dec(r.km, 1) + ' km' : TP.dur(r.min),
    sub: [TP.dataCurta(r.data, true), r.ambiente, Number(r.km) ? TP.dur(r.min) : null, TP.e(r.vel_kmh) ? null : TP.dec(r.vel_kmh, 1) + ' km/h', TP.fc(r.fc_media)] }))); });

// ---- corrida
dash.draw('run-mes', (el) => { const rows = TP.ready(el, 'meses'); if (!rows) return;
  TP.bars(el, rows, { label: 'Km de corrida por mês', x: r => r.mes, y: r => Number(r.km_corrida), xFmt: s => TP.fmtMes(s + '-01'), ticks: ks => ks.filter((s, i) => i % 3 === 0), color: r => r.mes === '2026-03' ? 'var(--cds-chart-status-critical)' : TP.col(2), tip: r => [TP.fmtMes(r.mes + '-01'), TP.dec(Number(r.km_corrida), 1) + ' km', Number(r.n_corridas) + ' corridas'] }); });
dash.draw('carga', (el) => {
  const rows = TP.ready(el, 'semanas'); if (!rows) return;
  const R = rows.filter(r => r.semana >= '2025-08-01');
  const c = TP.bars(el, R, { H: 280, pad: 0.2, label: 'Km de corrida por semana e média das 4 semanas anteriores', x: r => r.semana, y: r => Number(r.km_corrida), xFmt: TP.fmtMes, ticks: TP.weekTicks,
    color: r => Number(r.razao_carga) > 1.5 && Number(r.km_corrida) > 5 ? 'var(--cds-chart-status-critical)' : 'var(--cds-chart-muted)',
    tip: r => ['Semana até ' + TP.fmtDia(r.semana), TP.dec(Number(r.km_corrida), 1) + ' km', 'Média 4 sem. anteriores: ' + (TP.e(r.media_4sem) ? '—' : TP.dec(Number(r.media_4sem), 1) + ' km'), 'Razão: ' + (TP.e(r.razao_carga) ? '—' : TP.dec(Number(r.razao_carga), 2) + '×')] });
  c.svg.append('path').datum(R).attr('d', d3.line().defined(r => !TP.e(r.media_4sem)).x(r => c.x(r.semana) + c.x.bandwidth() / 2).y(r => c.y(Number(r.media_4sem)))).attr('fill', 'none').attr('stroke', 'var(--cds-chart-reference)').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('stroke-linecap', 'round');
});

dash.draw('scatter', (el) => {
  const rows = TP.ready(el, 'corridas'); if (!rows) return;
  const R = rows.filter(r => r.tipo === 'Rua' && r.dado_valido === 'sim' && Number(r.km) >= 3.5 && !TP.e(r.fc_media)).map(r => ({ id: r.id, t: r.titulo, p: Number(r.pace_min_km), fc: Number(r.fc_media), leve: r.leve === 'sim', km: Number(r.km) })).sort((a, b) => a.leve - b.leve);
  const { W, H, svg } = TP.svg(el, 300, 'Pace e FC média das corridas de rua'), m = { t: 10, r: 12, b: 40, l: 48 };
  const x = d3.scaleLinear([d3.max(R, r => r.p) + 0.1, d3.min(R, r => r.p) - 0.1], [m.l, W - m.r]), y = d3.scaleLinear([150, 200], [H - m.b, m.t]);
  TP.yGrid(svg, y, m, W, v => v + ' bpm');
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(Math.max(3, Math.floor(W / 90))).tickFormat(TP.pace).tickSize(0).tickPadding(8)).call(TP.axis);
  svg.append('text').attr('x', W - m.r).attr('y', H - 4).attr('text-anchor', 'end').style('fill', 'var(--cds-text-secondary)').style('font-size', 'var(--cds-font-size-caption)').text('pace (min/km) → mais rápido');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(LEVE)).attr('y2', y(LEVE)).attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '5 4');
  const tip = TP.tip(el);
  svg.append('g').selectAll('circle').data(R).join('circle').attr('cx', r => x(r.p)).attr('cy', r => y(Math.max(150, Math.min(200, r.fc)))).attr('r', 4.5)
    .style('fill', r => r.leve ? 'var(--cds-chart-status-critical)' : 'var(--cds-chart-muted)').style('fill-opacity', 0.8)
    .on('mousemove', (e, r) => { const [px, py] = d3.pointer(e, el); tip.show([TP.fmtDia(r.id.slice(0, 10)), r.t, TP.pace(r.p) + ' /km · ' + r.fc + ' bpm · ' + TP.dec(r.km) + ' km'], px, py); })
    .on('mouseleave', () => tip.hide());
});window.TPS = { runKey: 'id', runDir: -1, allKey: 'id', allDir: -1 };
const sorter = (key, dir, numeric) => (a, b) => { const va = numeric.includes(key) ? (TP.e(a[key]) ? -1 : Number(a[key])) : a[key], vb = numeric.includes(key) ? (TP.e(b[key]) ? -1 : Number(b[key])) : b[key]; return (va > vb ? 1 : va < vb ? -1 : 0) * dir; };
dash.draw('tb-runs', (el) => { const rows = TP.tbody('corridas', el); if (!rows) return;
  const inp = document.getElementById('q'), q = ((inp && inp.value) || '').toLowerCase();
  TP.listaTreinos(el, rows.filter(r => !q || (r.id + ' ' + r.titulo + ' ' + r.fase).toLowerCase().includes(q)).sort((a, b) => String(b.id).localeCompare(String(a.id))).map(r => ({ id: r.id, mod: 'Corrida', titulo: r.titulo,
    chip: TP.dec(r.km, 2) + ' km',
    sub: [TP.dataCurta(r.data, true), r.tipo, r.dado_valido === 'não' ? 'pace inválido' : TP.pace(r.pace_min_km) + ' /km', TP.fc(r.fc_media)] }))); });
document.querySelectorAll('#q').forEach(i => i.addEventListener('input', () => dash.draw('tb-runs')));


// ---- musculação
dash.draw('forca', (el) => { const rows = TP.ready(el, 'semanas'); if (!rows) return;
  TP.bars(el, rows, { H: 260, pad: 0.18, label: 'Sessões de musculação por semana', x: r => r.semana, y: r => Number(r.n_forca), ref: 2, xFmt: TP.fmtMes, ticks: TP.weekTicks, yFmt: d3.format('d'), color: TP.col(3), tip: r => ['Semana até ' + TP.fmtDia(r.semana), Number(r.n_forca) + ' sessões · ' + TP.dec(Number(r.h_forca), 1) + ' h'] }); });

// ---- mês escolhido (tela Início)
window.TPM = { mes: null };
TP.MESNOME = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
TP.mesInfo = () => {
  const d = dash.data('dias'); if (d.status !== 'ok' || !d.data.length) return null;
  const rows = d.data, ultimo = rows[rows.length - 1].data, meses = [...new Set(rows.map(r => r.data.slice(0, 7)))];
  const mes = TPM.mes && meses.includes(TPM.mes) ? TPM.mes : meses[meses.length - 1];
  const atual = mes === ultimo.slice(0, 7), [yy, mm] = mes.split('-').map(Number);
  const fimDia = atual ? Number(ultimo.slice(8, 10)) : new Date(Date.UTC(yy, mm, 0)).getUTCDate();
  const prev = mm === 1 ? (yy - 1) + '-12' : yy + '-' + String(mm - 1).padStart(2, '0');
  const sum = (m, k, ate) => rows.filter(r => r.data.slice(0, 7) === m && Number(r.data.slice(8, 10)) <= ate).reduce((a, r) => a + (Number(r[k]) || 0), 0);
  const tot = (m, ate) => ({ h: TP.MODS.reduce((a, [k]) => a + sum(m, k, ate), 0), n: sum(m, 'n', ate), km_nat: sum(m, 'km_nat', ate), km_bike: sum(m, 'km_bike', ate), km_run: sum(m, 'km_run', ate),
    n_forca: sum(m, 'n_forca', ate), n_nat: sum(m, 'n_nat', ate), n_bike: sum(m, 'n_bike', ate), n_run: sum(m, 'n_run', ate), h_bike: sum(m, 'h_bike', ate), h_corrida: sum(m, 'h_corrida', ate), h_natacao: sum(m, 'h_natacao', ate), h_forca: sum(m, 'h_forca', ate),
    dias: rows.filter(r => r.data.slice(0, 7) === m && Number(r.data.slice(8, 10)) <= ate).length });
  return { rows, meses, mes, prev, atual, fimDia, nome: TP.MESNOME[mm - 1], nomePrev: TP.MESNOME[(mm + 10) % 12], cur: tot(mes, 31), base: tot(prev, fimDia), diasMes: new Date(Date.UTC(yy, mm, 0)).getUTCDate() };
};
TP.MESK = { h: ['h', 1], n: ['', 0], km_nat: ['km', 1], km_bike: ['km', 0], km_run: ['km', 1], n_forca: ['', 0], n_nat: ['', 0], n_bike: ['', 0], n_run: ['', 0], h_bike: ['h', 1], h_corrida: ['h', 1], dias: ['', 0] };
const redrawMes = () => ['mes-opts', 'mes-stat', 'mes-delta', 'mes-nome', 'mes-dias', 'mod-fato', 'kpi', 'kpi-cmp'].forEach(n => dash.draw(n));
dash.draw('mes-opts', (sel) => { const m = TP.mesInfo(); if (!m) return;
  sel.replaceChildren(...m.meses.slice().reverse().map(k => { const o = document.createElement('option'); o.value = k; o.textContent = TP.MESNOME[Number(k.slice(5, 7)) - 1] + ' de ' + k.slice(0, 4); o.selected = k === m.mes; return o; })); });
dash.draw('mes-nome', (el) => { const m = TP.mesInfo(); if (!m) return; el.textContent = el.dataset.f === 'prev' ? m.nomePrev : (el.dataset.f === 'periodo' ? (m.atual ? '1 a ' + m.fimDia + ' de ' + m.nome : m.nome + ' inteiro') : m.nome); });
dash.draw('mes-stat', (el) => { const m = TP.mesInfo(); if (!m) { el.textContent = '—'; return; } el.classList.remove('dash-skeleton');
  const k = el.dataset.k, [, dp] = TP.MESK[k]; el.textContent = TP.dec(Number(m.cur[k].toFixed(dp)), dp ? dp : null); });
dash.draw('mes-delta', (el) => { const m = TP.mesInfo(); if (!m) { el.textContent = ''; return; }
  const k = el.dataset.k, [u, dp] = TP.MESK[k], d = m.cur[k] - m.base[k];
  el.className = 'chip ' + (Math.abs(d) < (dp ? 0.05 : 0.5) ? 'ok' : d > 0 ? 'ok' : 'warn');
  el.textContent = (d > 0 ? '+' : d < 0 ? '−' : '±') + TP.dec(Number(Math.abs(d).toFixed(dp)), dp ? dp : null) + (u ? ' ' + u : '') + ' vs ' + m.nomePrev.slice(0, 3) + (m.atual ? ' (1–' + m.fimDia + ')' : ''); });
dash.draw('mes-dias', (el) => {
  const ok = TP.ready(el, 'dias'); if (!ok) return; const m = TP.mesInfo();
  const [yy, mm] = m.mes.split('-').map(Number), by = Object.fromEntries(m.rows.filter(r => r.data.slice(0, 7) === m.mes).map(r => [Number(r.data.slice(8, 10)), r]));
  const R = d3.range(1, m.diasMes + 1).map(d => Object.assign({ dia: d }, ...TP.MODS.map(([k]) => ({ [k]: by[d] ? Number(by[d][k]) || 0 : 0 }))));
  const { W, H, svg } = TP.svg(el, 260, 'Horas de treino por dia em ' + m.nome), mg = { t: 12, r: 8, b: 24, l: 36 };
  const st = d3.stack().keys(TP.MODS.map(k => k[0]))(R), x = d3.scaleBand(R.map(r => r.dia), [mg.l, W - mg.r]).padding(0.2);
  const y = d3.scaleLinear([0, Math.max(1.5, d3.max(st.at(-1), s => s[1]) * 1.1)], [H - mg.b, mg.t]).nice();
  TP.yGrid(svg, y, mg, W, v => v + 'h', 3);
  const step = W < 500 ? 5 : W < 800 ? 3 : 1, hoje = m.atual ? m.fimDia : 99;
  svg.append('g').attr('transform', `translate(0,${H - mg.b})`).call(d3.axisBottom(x).tickValues(R.map(r => r.dia).filter(d => d === 1 || d % step === 0)).tickSize(0).tickPadding(6)).call(TP.axis);
  svg.append('g').selectAll('rect.f').data(R.filter(r => r.dia > hoje)).join('rect').attr('x', r => x(r.dia)).attr('width', x.bandwidth()).attr('y', y(y.domain()[1]) ).attr('height', H - mg.b - mg.t).attr('rx', 3).style('fill', 'var(--cds-chart-grid)').style('fill-opacity', 0.35);
  const tip = TP.tip(el);
  svg.append('g').selectAll('g').data(st).join('g').style('fill', (_, i) => TP.col(TP.MODS[i][2])).selectAll('rect').data(s => s).join('rect')
    .attr('x', s => x(s.data.dia)).attr('width', x.bandwidth()).attr('y', s => y(s[1])).attr('height', s => Math.max(0, y(s[0]) - y(s[1]))).attr('rx', 2)
    .on('mousemove', (e, s) => { const [px, py] = d3.pointer(e, el); const l = TP.MODS.filter(([k]) => s.data[k] > 0).map(([k, n]) => n + ': ' + Math.round(s.data[k] * 60) + ' min'); tip.show([TP.DIA[new Date(Date.UTC(yy, mm - 1, s.data.dia)).getUTCDay()] + ', ' + s.data.dia + '/' + String(mm).padStart(2, '0')].concat(l.length ? l : ['descanso']), px, py); })
    .on('mouseleave', () => tip.hide());
});

// ---- números do topo das abas: seguem o mês escolhido, comparados com o mês anterior (mesmo período)
TP.medDe = (rs, k, f) => { const v = rs.filter(r => !TP.e(r[k]) && (!f || f(r))).map(r => Number(r[k])); return v.length ? d3.median(v) : null; };
TP.KPI = {
  nat_n:     { t: 'natacao', v: rs => rs.length, dp: 0 },
  nat_km:    { t: 'natacao', v: rs => d3.sum(rs, r => Number(r.metros) || 0) / 1000, dp: 1, u: 'km' },
  nat_ritmo: { t: 'natacao', v: rs => TP.medDe(rs, 'ritmo_s', r => r.local === 'Piscina'), fmt: TP.mmss, menor: true, u: '/100 m' },
  nat_swolf: { t: 'natacao', v: rs => TP.medDe(rs, 'swolf', r => Number(r.swolf) > 0), dp: 0, menor: true },
  bike_n:    { t: 'bike', f: r => r.categoria === 'Treino', v: rs => rs.length, dp: 0 },
  bike_km:   { t: 'bike', f: r => r.categoria === 'Treino', v: rs => d3.sum(rs, r => Number(r.km) || 0), dp: 0, u: 'km' },
  bike_h:    { t: 'bike', f: r => r.categoria === 'Treino', v: rs => d3.sum(rs, r => Number(r.min) || 0) / 60, dp: 1, u: 'h' },
  bike_fc:   { t: 'bike', f: r => r.categoria === 'Treino', v: rs => TP.medDe(rs, 'fc_media'), dp: 0, u: 'bpm', neutro: true },
  run_n:     { t: 'corridas', v: rs => rs.length, dp: 0 },
  run_km:    { t: 'corridas', v: rs => d3.sum(rs, r => Number(r.km) || 0), dp: 1, u: 'km' },
  run_pace:  { t: 'corridas', v: rs => TP.medDe(rs, 'pace_min_km', r => r.dado_valido !== 'não'), fmt: (v) => TP.mmss(v * 60), dif: (d) => TP.mmss(d * 60), menor: true, u: '/km' },
  run_fc:    { t: 'corridas', v: rs => TP.medDe(rs, 'fc_media'), dp: 0, u: 'bpm', neutro: true },
  forca_n:   { t: 'atividades', f: r => r.modalidade === 'Força', v: rs => rs.length, dp: 0 },
  forca_h:   { t: 'atividades', f: r => r.modalidade === 'Força', v: rs => d3.sum(rs, r => Number(r.min) || 0) / 60, dp: 1, u: 'h' },
  forca_sem: { t: 'atividades', f: r => r.modalidade === 'Força', v: (rs, dias) => rs.length / (dias / 7), dp: 1 },
  forca_min: { t: 'atividades', f: r => r.modalidade === 'Força', v: rs => rs.length ? d3.mean(rs, r => Number(r.min) || 0) : null, dp: 0, u: 'min' }
};
TP.kpi = (k) => {
  const K = TP.KPI[k], m = TP.mesInfo(), d = dash.data(K.t); if (!m || d.status !== 'ok') return null;
  const de = (mes, ate) => d.data.filter(r => String(r.data).slice(0, 7) === mes && Number(String(r.data).slice(8, 10)) <= ate && (!K.f || K.f(r)));
  const dias = m.atual ? m.fimDia : m.diasMes, [py, pm] = m.prev.split('-').map(Number), diasPrev = m.atual ? m.fimDia : new Date(Date.UTC(py, pm, 0)).getUTCDate();
  return { m, K, cur: K.v(de(m.mes, 31), dias), base: K.v(de(m.prev, m.atual ? m.fimDia : 31), diasPrev) };
};
TP.kpiFmt = (K, v) => v == null ? '—' : K.fmt ? K.fmt(v) : TP.dec(Number(v.toFixed(K.dp)), K.dp ? K.dp : null);
dash.draw('kpi', (el) => { const x = TP.kpi(el.dataset.k); if (!x) return; el.classList.remove('dash-skeleton'); el.textContent = TP.kpiFmt(x.K, x.cur); });
dash.draw('kpi-cmp', (el) => { const x = TP.kpi(el.dataset.k); if (!x) { el.textContent = ''; return; }
  const { K, m, cur, base } = x, ref = ' vs ' + m.nomePrev.slice(0, 3) + (m.atual ? ' (1–' + m.fimDia + ')' : '');
  if (cur == null && base == null) { el.className = 'chip'; el.textContent = 'sem treinos'; return; }
  if (cur == null || base == null) { el.className = 'chip'; el.textContent = (base == null ? 'sem dado' : TP.kpiFmt(K, base)) + ' em ' + m.nomePrev.slice(0, 3); return; }
  const d = cur - base, zero = Math.abs(d) < (K.fmt ? 0.5 / (K.dif ? 60 : 1) : (K.dp ? 0.05 : 0.5));
  const melhor = K.menor ? d < 0 : d > 0;
  el.className = 'chip ' + (zero || K.neutro ? 'ok' : melhor ? 'ok' : 'warn');
  const abs = Math.abs(d), txt = K.dif ? K.dif(abs) : K.fmt ? K.fmt(abs) : TP.dec(Number(abs.toFixed(K.dp)), K.dp ? K.dp : null);
  el.textContent = (zero ? '±' : d > 0 ? '+' : '−') + (zero ? '0' : txt) + (K.u && !zero ? ' ' + K.u : '') + ref; });
document.querySelectorAll('#f-mes').forEach(s => s.addEventListener('change', () => { TPM.mes = s.value; redrawMes(); }));

// ---- divisão de musculação (A, B, C, D)
dash.draw('musc', (el) => {
  const rows = TP.ready(el, 'musculacao'); if (!rows) return;
  const DIA = { A: 'Segunda · noite', B: 'Terça · noite', C: 'Quinta · noite', D: 'Sexta · noite' };
  const COR = { A: '#963c63', B: '#2f78a8', C: '#7a6ccc', D: '#df9532' };
  const CHIP = { ok: null, atencao: ['warn', 'atenção'], ajustar: ['bad', 'ajustar'], sugerido: ['ok', 'sugestão'] };
  const frag = document.createDocumentFragment();
  [...new Set(rows.map(r => r.treino))].forEach(t => {
    const ex = rows.filter(r => r.treino === t).sort((a, b) => Number(a.ordem) - Number(b.ordem));
    const card = TP.el('div', 'treino'); card.style.setProperty('--tc', COR[t] || '#5fb38a');
    const th = TP.el('div', 'th'); th.append(TP.el('h3', null, 'Treino ' + t + ' · ' + ex[0].nome_treino), TP.el('span', 'dia', DIA[t] || ''));
    const ol = TP.el('ol');
    ex.forEach(r => {
      const li = TP.el('li', r.status === 'sugerido' ? 'sugerido' : null); li.dataset.key = r.id;
      const left = TP.el('div'); left.append(TP.el('div', 'ex', r.exercicio), TP.el('div', 'gr', r.grupo));
      const kg = TP.e(r.carga_kg) ? '' : (Number(r.carga_kg) === 0 ? '' : ' × ' + TP.dec(Number(r.carga_kg)) + ' kg');
      const cg = TP.el('div', 'cg', TP.e(r.reps) ? (r.status === 'sugerido' ? '—' : '') : (Number(r.reps) + (kg || ' reps')));
      li.append(left, cg);
      const c = CHIP[r.status];
      if (c || !TP.e(r.nota)) { const nt = TP.el('div', 'nt'); if (c) { nt.append(TP.el('span', 'chip ' + c[0], c[1]), document.createTextNode(' ')); } if (!TP.e(r.nota)) nt.append(document.createTextNode(r.nota)); li.appendChild(nt); }
      ol.appendChild(li);
    });
    card.append(th, ol); frag.appendChild(card);
  });
  el.replaceChildren(frag);
});

// ---- todos os treinos
const allRows = () => { const d = dash.data('atividades'); if (d.status !== 'ok') return null;
  const sel = document.getElementById('f-mod'), inp = document.getElementById('q-all');
  const mod = sel ? sel.value : '', q = ((inp && inp.value) || '').toLowerCase();
  return { total: d.data.length, rows: d.data.filter(r => (!mod || r.modalidade === mod) && (!q || (r.id + ' ' + r.titulo + ' ' + r.tipo).toLowerCase().includes(q))).sort(sorter(TPS.allKey, TPS.allDir, ['min', 'fc_media', 'fc_max', 'te'])) }; };
dash.draw('tb-all', (el) => { const a = allRows(); if (!a) { el.replaceChildren(); return; }
  TP.listaTreinos(el, a.rows.map(r => ({ id: r.id, mod: r.modalidade, titulo: r.titulo, chip: TP.dur(r.min),
    sub: [TP.dataCurta(String(r.data).slice(0, 10), true), r.modalidade === 'Força' ? 'Musculação' : r.modalidade, TP.e(r.distancia) ? null : r.distancia, TP.e(r.ritmo) ? null : r.ritmo] }))); });
dash.draw('n-all', (el) => { const a = allRows(); el.textContent = a ? a.rows.length + ' de ' + a.total + ' atividades' : ''; });
const redrawAll = () => { dash.draw('tb-all'); dash.draw('n-all'); };
document.querySelectorAll('#f-mod').forEach(s => s.addEventListener('change', redrawAll));
document.querySelectorAll('#q-all').forEach(i => i.addEventListener('input', redrawAll));


// ---- início: minigráficos, medidor e últimos treinos
dash.draw('mini-bars', (el) => {
  const rows = TP.ready(el, 'semanas'); if (!rows) return;
  const R = rows.slice(-12), W = 96, H = 44, bw = W / R.length;
  const y = d3.scaleLinear([0, d3.max(R, TP.htot) || 1], [0, H - 2]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Horas nas últimas 12 semanas');
  const tip = TP.tip(el);
  svg.selectAll('rect').data(R).join('rect').attr('x', (_, i) => i * bw + 1.5).attr('width', bw - 3).attr('y', r => H - Math.max(2, y(TP.htot(r)))).attr('height', r => Math.max(2, y(TP.htot(r)))).attr('rx', 2.5)
    .style('fill', (_, i) => i === R.length - 1 ? 'var(--sage)' : 'color-mix(in srgb, var(--sage) 32%, transparent)')
    .on('mousemove', (e, r) => { const [px, py] = d3.pointer(e, el); tip.show(['Semana até ' + TP.fmtDia(r.semana), TP.dec(TP.htot(r), 1) + ' h'], px - 90, py); }).on('mouseleave', () => tip.hide());
});
dash.draw('mini-ret', (el) => {
  const rows = TP.ready(el, 'retorno'); if (!rows) return;
  const W = 96, H = 44, x = d3.scalePoint(rows.map(r => r.id), [6, W - 6]), y = d3.scaleLinear([0, d3.max(rows, r => Number(r.min)) * 1.2], [H - 4, 4]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Minutos de cada corrida do retorno');
  svg.append('path').datum(rows).attr('d', d3.line().x(r => x(r.id)).y(r => y(Number(r.min))).curve(d3.curveMonotoneX)).attr('fill', 'none').attr('stroke', '#fff').attr('stroke-width', 2.5).attr('stroke-linecap', 'round');
  svg.selectAll('circle').data(rows).join('circle').attr('cx', r => x(r.id)).attr('cy', r => y(Number(r.min))).attr('r', 3.5).attr('fill', '#fff');
});
dash.draw('gauge', (el) => {
  const d = dash.data('indicadores'); if (d.status === 'loading') return; el.classList.remove('dash-skeleton'); el.replaceChildren();
  if (d.status !== 'ok') { el.textContent = '—'; return; }
  const get = k => { const r = d.data.find(r => r.chave === k); return r ? Number(r.valor) : 0; };
  const p = Math.max(0, Math.min(1, get('ret_pct') / 100)), W = 220, H = 120, R = 92, r0 = 70;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('role', 'img').attr('aria-label', Math.round(p * 100) + '% dos minutos previstos');
  const g = svg.append('g').attr('transform', `translate(${W / 2},${H - 8})`), arc = d3.arc().innerRadius(r0).outerRadius(R).cornerRadius(10);
  g.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: Math.PI / 2 })).style('fill', 'color-mix(in srgb, var(--sage) 14%, transparent)');
  g.append('path').attr('d', arc({ startAngle: -Math.PI / 2, endAngle: -Math.PI / 2 + Math.PI * p })).style('fill', 'var(--sage)');
  g.append('text').attr('text-anchor', 'middle').attr('y', -14).style('fill', 'var(--color-fg)').style('font-size', '30px').style('font-weight', 600).text(Math.round(p * 100) + '%');
  g.append('text').attr('text-anchor', 'middle').attr('y', 4).style('fill', 'var(--cds-text-secondary)').style('font-size', '11px').text('do previsto');
});
dash.draw('ultimos', (el) => {
  const d = dash.data('atividades'); if (d.status !== 'ok') { el.replaceChildren(); return; }
  const frag = document.createDocumentFragment();
  d.data.slice().sort((a, b) => String(b.id).localeCompare(String(a.id))).slice(0, 6).forEach(r => {
    const row = TP.el('div', 'row'), bar = TP.el('span', 'bar'), mid = TP.el('div'), c = TP.MODC[r.modalidade];
    bar.style.background = TP.col(c == null ? -1 : c);
    const dt = String(r.data).slice(0, 10), dist = TP.e(r.distancia) ? '' : ' · ' + r.distancia;
    mid.append(TP.el('b', null, r.titulo), TP.el('span', 'muted', TP.DIA[new Date(dt + 'T12:00:00Z').getUTCDay()] + ', ' + dt.slice(8, 10) + '/' + dt.slice(5, 7) + ' · ' + (r.modalidade === 'Força' ? 'Musculação' : r.modalidade) + dist));
    row.append(bar, mid, TP.el('span', 'chip ok', TP.n(r.min) + ' min'));
    // cada treino abre a aba da modalidade (ou a lista completa, filtrada pela data)
    row.classList.add('go'); row.tabIndex = 0; row.setAttribute('role', 'link');
    row.setAttribute('aria-label', r.titulo + ': abrir o treino');
    row.addEventListener('click', () => TP.abreTreino(r.id));
    row.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); row.click(); } });
    frag.appendChild(row);
  });
  el.replaceChildren(frag);
});


// ---- navegação: cards clicáveis do Início
TP.ABA_MOD = { 'Natação': 'natacao', 'Bike': 'bike', 'Corrida': 'corrida', 'Força': 'forca' };
TP.abre = (aba, busca) => {
  if (busca != null) { const q = document.getElementById('q-all'); if (q) { q.value = busca; q.dispatchEvent(new Event('input')); } }
  showTab(aba); dash.setLink(aba);
  document.querySelector('.tp .top').scrollIntoView({ behavior: 'smooth', block: 'start' });
  setTimeout(redrawCharts, 0);
};
document.querySelectorAll('.tp [role="link"][data-goto]').forEach(el => el.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); }
}));
// links dentro de um card clicável não disparam o card também
document.querySelectorAll('.tp .go [data-goto]').forEach(b => b.addEventListener('click', (e) => e.stopPropagation()));
dash.draw('ret-prog', (el) => {
  const d = dash.data('indicadores'); if (d.status !== 'ok') return;
  const r = d.data.find(x => x.chave === 'ret_pct');
  el.style.width = Math.max(0, Math.min(100, Number(r ? r.valor : 0))) + '%';
});

// ---- números de cada modalidade no mês escolhido (cards do Início)
TP.FATOS = (m) => {
  const c = m.cur, ev = (dash.data('evolucao').data || []).find(r => r.mes === m.mes) || {};
  const h = (v) => TP.dec(Number(v.toFixed(1)), 1) + ' h', int = (v) => String(Math.round(v));
  const semanas = Math.max(1, m.fimDia / 7);
  return {
    nat_n: int(c.n_nat), nat_h: h(c.h_natacao),
    nat_ritmo: TP.e(ev.nat_ritmo_s) ? '—' : TP.mmss(ev.nat_ritmo_s) + '/100m',
    run_n: int(c.n_run), run_h: h(c.h_corrida),
    run_pace: c.km_run > 0.5 ? TP.pace(c.h_corrida * 60 / c.km_run) + '/km' : '—',
    bike_n: int(c.n_bike), bike_km: TP.dec(Math.round(c.km_bike), null) + ' km',
    bike_vel: !TP.e(ev.bike_vel) ? TP.dec(Number(ev.bike_vel), 1) + ' km/h' : (c.h_bike > 0 && c.km_bike > 0 ? TP.dec(Number((c.km_bike / c.h_bike).toFixed(1)), 1) + ' km/h' : '—'),
    forca_h: h(c.h_forca), forca_min: c.n_forca ? int(c.h_forca * 60 / c.n_forca) + ' min' : '—',
    forca_sem: TP.dec(Number((c.n_forca / semanas).toFixed(1)), 1)
  };
};
dash.draw('mod-fato', (el) => { const m = TP.mesInfo(); if (!m) { el.textContent = '—'; return; }
  el.classList.remove('dash-skeleton'); el.textContent = TP.FATOS(m)[el.dataset.f]; });

// ---- página de um treino (abre ao clicar em qualquer treino)
TP.decodifica = (str) => {
  const pts = []; let i = 0, lat = 0, lng = 0;
  while (i < str.length) {
    for (const eixo of [0, 1]) {
      let res = 0, shift = 0, b;
      do { b = str.charCodeAt(i++) - 63; res |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20);
      const d = (res & 1) ? ~(res >> 1) : (res >> 1);
      if (eixo === 0) lat += d; else lng += d;
    }
    pts.push([lat / 1e5, lng / 1e5]);
  }
  return pts;
};
window.TPT = { id: null, voltar: 'inicio', det: null };
// procura pelo id exato e, se não achar, pelo mesmo início com 1 minuto de diferença
TP.porId = (tabela, id) => {
  const d = dash.data(tabela); if (d.status !== 'ok' || !id) return null;
  const exato = d.data.find(r => r.id === id); if (exato) return exato;
  const t = Date.parse(id.slice(0, 16).replace(' ', 'T') + ':00Z');
  return d.data.find(r => r.id && Math.abs(Date.parse(String(r.id).slice(0, 16).replace(' ', 'T') + ':00Z') - t) <= 60000) || null;
};
TP.treino = () => {
  const a = TP.porId('atividades', TPT.id); if (!a) return null;
  const tab = { 'Corrida': 'corridas', 'Natação': 'natacao', 'Bike': 'bike' }[a.modalidade];
  const rota = TP.porId('rotas', a.id);
  return { a, det: tab ? TP.porId(tab, a.id) : null, rota: rota && rota.polyline ? rota.polyline : null };
};
// detalhe do treino (parciais e séries), gerado por scripts/detalhes.py
TP.DET = {};
TP.indiceDet = null;
TP.carregaDet = (id) => {
  const nome = id.replace(' ', '_').replace(/:/g, '');
  TP.indiceDet = TP.indiceDet || fetch('dados/treinos/indice.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : []).catch(() => []);
  return TP.DET[id] || (TP.DET[id] = TP.indiceDet.then(lista => !lista.includes(nome) ? null
    : fetch('dados/treinos/' + nome + '.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null)));
};
TP.abreTreino = (id) => {
  const atual = document.querySelector('.tp .side button[aria-selected="true"]');
  if (atual) TPT.voltar = atual.dataset.tab;
  TPT.id = id; showTab('treino');
  try { history.replaceState(null, '', '#treino/' + encodeURIComponent(id)); } catch (e) {}
  TPT.det = null;
  ['treino-cab', 'treino-stats', 'treino-mapa', 'treino-graf', 'treino-parc'].forEach(n => dash.draw(n));
  document.querySelector('.tp .top').scrollIntoView({ block: 'start' });
  const x = TP.treino();
  if (x) TP.carregaDet(x.a.id).then(d => {
    if (TPT.id !== id || !d) return;
    TPT.det = d; ['treino-stats', 'treino-graf', 'treino-parc'].forEach(n => dash.draw(n));
  });
};
document.getElementById('t-voltar').addEventListener('click', () => TP.abre(TPT.voltar || 'inicio'));
// linhas das tabelas (natação, bike, corrida, todos os treinos)
document.querySelectorAll('.tp table tbody').forEach(tb => {
  tb.addEventListener('click', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr) TP.abreTreino(tr.dataset.id); });
  tb.addEventListener('keydown', (e) => { const tr = e.target.closest('tr[data-id]'); if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); TP.abreTreino(tr.dataset.id); } });
});
TP.ICONE = { 'Natação': 'swim', 'Bike': 'bike', 'Corrida': 'run', 'Força': 'gym' };
TP.MESLONGO = ['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
TP.DIALONGO = ['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
dash.draw('treino-cab', (el) => {
  const x = TP.treino(); if (!x) { el.replaceChildren(TP.el('p', 'muted', 'Treino não encontrado.')); return; }
  const { a, det } = x, c = TP.MODC[a.modalidade], d = new Date(a.data + 'T12:00:00Z');
  el.style.setProperty('--mod-c', TP.col(c == null ? -1 : c));
  const ic = TP.el('span', 'dot'); ic.innerHTML = '<svg class="i" aria-hidden="true"><use href="#i-' + (TP.ICONE[a.modalidade] || 'list') + '"/></svg>';
  const onde = det && (det.local || det.ambiente || det.tipo) ? ' · ' + (det.local || det.ambiente || det.tipo) : '';
  const quando = TP.DIALONGO[d.getUTCDay()] + ', ' + Number(a.data.slice(8, 10)) + ' de ' + TP.MESLONGO[Number(a.data.slice(5, 7)) - 1] + ' de ' + a.data.slice(0, 4) + ' às ' + String(a.id).slice(11, 16);
  const h = TP.el('h2', null, a.titulo); h.id = 't-titulo';
  el.replaceChildren(ic, Object.assign(TP.el('div'), {}));
  el.lastChild.append(TP.el('span', 'lbl', a.tipo + onde), h, TP.el('span', 'muted', quando));
});
TP.num = (v) => (TP.e(v) ? null : Number(v));
TP.stats = (a, det) => {
  const n = TP.num, s = [], add = (v, l) => { if (v != null && v !== '' && v !== '—') s.push([v, l]); };
  const min = n(a.min), dur = (m) => m == null ? null : (m >= 60 ? Math.floor(m / 60) + 'h ' + String(Math.round(m % 60)).padStart(2, '0') + 'min' : Math.round(m) + ' min');
  const bpm = (v) => n(v) == null ? null : Math.round(n(v)) + ' bpm';
  if (a.modalidade === 'Bike') {
    add(a.distancia || null, 'Distância'); add(dur(det ? n(det.min) : min), 'Tempo total');
    add(det && n(det.vel_kmh) ? TP.dec(n(det.vel_kmh), 1) + ' km/h' : (a.ritmo || null), 'Velocidade média');
    add(bpm(a.fc_media), 'FC média'); add(bpm(a.fc_max), 'FC máxima');
  } else if (a.modalidade === 'Corrida') {
    add(a.distancia || null, 'Distância'); add(dur(det ? n(det.min) : min), 'Tempo');
    add(det && n(det.pace_min_km) ? TP.pace(det.pace_min_km) + ' /km' : (a.ritmo || null), 'Pace médio');
    add(bpm(a.fc_media), 'FC média'); add(bpm(a.fc_max), 'FC máxima');
    if (det) { add(n(det.pct_fcmax) ? Math.round(n(det.pct_fcmax)) + '%' : null, 'da FC máxima'); add(n(det.cadencia) ? Math.round(n(det.cadencia)) + ' ppm' : null, 'Cadência'); add(n(det.passada_m) ? TP.dec(n(det.passada_m), 2) + ' m' : null, 'Passada'); add(det.fase ? det.fase.replace(/^\d+\.\s*/, '') : null, 'Fase'); }
  } else if (a.modalidade === 'Natação') {
    add(det ? Math.round(n(det.metros)) + ' m' : (a.distancia || null), 'Distância'); add(det ? dur(n(det.min_nadando)) : null, 'Tempo nadando'); add(dur(det ? n(det.min_total) : min), 'Tempo total');
    add(det && det.ritmo_100m ? det.ritmo_100m + ' /100 m' : (a.ritmo || null), 'Ritmo'); add(bpm(a.fc_media), 'FC média');
    if (det) { add(n(det.swolf) ? Math.round(n(det.swolf)) : null, 'SWOLF'); add(n(det.bracadas_min) ? Math.round(n(det.bracadas_min)) + '/min' : null, 'Braçadas'); }
  } else {
    add(dur(min), 'Duração'); add(a.distancia || null, 'Distância'); add(bpm(a.fc_media), 'FC média'); add(bpm(a.fc_max), 'FC máxima');
  }
  if (n(a.te)) add(TP.dec(n(a.te), 1), 'Training Effect');
  return s;
};
dash.draw('treino-stats', (el) => {
  const x = TP.treino(); if (!x) { el.replaceChildren(); return; }
  const lista = TP.stats(x.a, x.det), grade = TP.el('div', 't-grade');
  const r = (TPT.det && TPT.det.resumo) || {}, tem = (l) => lista.some(s => s[1] === l);
  const dur = (s) => s >= 3600 ? Math.floor(s / 3600) + 'h ' + String(Math.round(s % 3600 / 60)).padStart(2, '0') + 'min' : Math.round(s / 60) + ' min';
  if (r.mov_s && r.tot_s && r.tot_s - r.mov_s >= 60) lista.push([dur(r.mov_s), 'Tempo em movimento']);
  if (r.elev_m) lista.push([r.elev_m + ' m', 'Ganho de elevação']);
  if (r.watts && x.a.modalidade === 'Bike') lista.push([r.watts + ' W', 'Potência média']);
  if (r.vel_max_kmh && x.a.modalidade === 'Bike') lista.push([TP.dec(r.vel_max_kmh, 1) + ' km/h', 'Velocidade máxima']);
  if (r.cal) lista.push([r.cal + ' kcal', 'Calorias']);
  if (r.esforco && !tem('Esforço relativo')) lista.push([r.esforco, 'Esforço relativo']);
  lista.forEach(([v, l], i) => { const d = TP.el('div', i < 3 ? 't-big' : 't-sm'); d.append(TP.el('b', null, String(v)), TP.el('span', 'muted', l)); grade.appendChild(d); });
  const extra = [];
  if (TP.ABA_MOD[x.a.modalidade]) { const b = TP.el('button', 'link', 'Ver evolução em ' + x.a.modalidade + ' →'); b.type = 'button'; b.onclick = () => TP.abre(TP.ABA_MOD[x.a.modalidade]); extra.push(b); }
  const rodape = TP.el('div', 't-rodape');
  if (!x.rota) rodape.append(TP.el('span', 'muted', /fechado|esteira|piscina/i.test(x.a.tipo) || x.a.modalidade === 'Força' ? 'Treino em local fechado, sem trajeto.' : 'Sem trajeto registrado para este treino.'));
  rodape.append(...extra);
  el.replaceChildren(grade, rodape);
});
dash.draw('treino-mapa', (el) => {
  const x = TP.treino(), card = el.closest('.c'), aviso = card.querySelector('.t-sem-mapa');
  const semMapa = (txt) => { el.hidden = true; aviso.hidden = false; aviso.textContent = txt; card.hidden = true; };
  if (!x) { semMapa(''); return; }
  if (!x.rota) {
    const indoor = /fechado|esteira|piscina|força/i.test(x.a.tipo) || ['Força'].includes(x.a.modalidade);
    semMapa(indoor ? 'Treino em local fechado: sem trajeto.' : 'Este treino não tem trajeto registrado.'); return;
  }
  if (!window.L) { semMapa('Não consegui carregar o mapa.'); return; }
  card.hidden = false; el.hidden = false; aviso.hidden = true;
  if (!el._mapa) {
    el._mapa = L.map(el, { scrollWheelZoom: false });
    // mapa do OpenStreetMap (não precisa de chave); o CSS deixa as cores mais suaves
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(el._mapa);
  }
  const m = el._mapa; m.invalidateSize();
  if (el._linha) el._linha.remove();
  const c = TP.MODC[x.a.modalidade], cor = TP.col(c == null ? -1 : c), pts = TP.decodifica(x.rota);
  el._linha = L.featureGroup([
    L.polyline(pts, { color: '#fff', weight: 7, opacity: 0.9 }),
    L.polyline(pts, { color: cor, weight: 4 }),
    L.circleMarker(pts[0], { radius: 5, color: '#fff', weight: 2, fillColor: cor, fillOpacity: 1 }),
    L.circleMarker(pts[pts.length - 1], { radius: 5, color: cor, weight: 2, fillColor: '#fff', fillOpacity: 1 })
  ]).addTo(m);
  m.fitBounds(el._linha.getBounds(), { padding: [20, 20] });
});
TP_CHARTS.push('treino-mapa');

// gráficos do treino: painéis empilhados com o mesmo eixo (distância ou tempo) e cursor sincronizado
TP.paineis = (mod, s) => {
  const P = [], v = s.v, ok = (a) => a && a.some(n => n != null && n > 0);
  const media = (a) => { const b = a.filter(n => n != null); return b.length ? d3.mean(b) : null; };
  if (ok(v)) {
    if (mod === 'Corrida') P.push({ nome: 'Pace', y: v.map(n => n > 0.8 ? Math.min(12, 1000 / n / 60) : null), inv: true, fmt: (n) => TP.pace(n) + ' /km', tick: TP.pace });
    else if (mod === 'Natação') P.push({ nome: 'Ritmo', y: v.map(n => n > 0.2 ? Math.min(300, 100 / n) : null), inv: true, fmt: (n) => TP.mmss(n) + ' /100 m', tick: TP.mmss });
    else P.push({ nome: 'Velocidade', y: v.map(n => n == null ? null : n * 3.6), fmt: (n) => TP.dec(n, 1) + ' km/h', tick: (n) => n });
  }
  if (ok(s.fc)) P.push({ nome: 'Frequência cardíaca', y: s.fc.map(n => n > 0 ? n : null), fmt: (n) => Math.round(n) + ' bpm', tick: (n) => n });
  if (s.alt && s.alt.length && d3.max(s.alt) - d3.min(s.alt) >= 3) P.push({ nome: 'Altimetria', y: s.alt, area: true, fmt: (n) => Math.round(n) + ' m', tick: (n) => n });
  if (ok(s.cad)) P.push({ nome: 'Cadência', y: s.cad.map(n => n > 0 ? n : null), fmt: (n) => Math.round(n) + (mod === 'Corrida' ? ' ppm' : mod === 'Bike' ? ' rpm' : '/min'), tick: (n) => n });
  P.forEach(p => { p.med = media(p.y); });
  // velocidade/ritmo médio oficial: distância total ÷ tempo em movimento
  const fim = s.d && s.mov ? s.d.length - 1 : -1, vm = fim > 0 && s.mov[fim] > 0 ? s.d[fim] * 1000 / s.mov[fim] : null;
  if (vm && P.length && ok(v)) P[0].med = mod === 'Corrida' ? 1000 / vm / 60 : mod === 'Natação' ? 100 / vm : vm * 3.6;
  return P;
};
dash.draw('treino-graf', (el) => {
  const x = TP.treino(), card = el.closest('.c'), det = TPT.det, s = det && det.series;
  el.replaceChildren();
  if (!x || !s || !(s.d || s.t)) { card.hidden = true; return; }
  const mod = x.a.modalidade, ci = TP.MODC[mod], cor = TP.col(ci == null ? -1 : ci);
  const porD = s.d && s.d[s.d.length - 1] >= 0.2, X = porD ? s.d : (s.mov || s.t).map(n => n / 60);
  const P = TP.paineis(mod, s);
  if (!P.length) { card.hidden = true; return; }
  card.hidden = false; card.style.setProperty('--mod-c', cor);
  const pos = card.querySelector('.t-pos');
  const fmtX = porD ? (n) => (mod === 'Natação' ? Math.round(n * 1000) + ' m' : TP.dec(n, 2) + ' km') : (n) => TP.mmss(n * 60);
  const W = el.clientWidth || 600, m = { t: 6, r: 12, b: 4, l: 46 }, H = window.matchMedia('(max-width:760px)').matches ? 84 : 104;
  const xs = d3.scaleLinear(d3.extent(X), [m.l, W - m.r]);
  const cursores = [];
  P.forEach((p, k) => {
    const ult = k === P.length - 1, h = H + (ult ? 22 : 0);
    const box = TP.el('div', 't-painel'), cab = TP.el('div', 't-pcab');
    const valor = TP.el('b', null, p.med != null ? p.fmt(p.med) : '—'), dica = TP.el('span', 'muted', 'média');
    cab.append(TP.el('span', 'lbl', p.nome), TP.el('span', 't-pval'));
    cab.lastChild.append(valor, dica);
    const ext = d3.extent(p.y.filter(n => n != null));
    if (ext[0] === ext[1]) { ext[0] -= 1; ext[1] += 1; }
    const pad = (ext[1] - ext[0]) * 0.08;
    const ys = d3.scaleLinear(p.inv ? [ext[1] + pad, ext[0] - pad] : [p.area ? ext[0] - pad * 2 : ext[0] - pad, ext[1] + pad], [H - m.b, m.t]);
    const svg = d3.select(box).append('svg').attr('width', '100%').attr('viewBox', `0 0 ${W} ${h}`).attr('role', 'img')
      .attr('aria-label', p.nome + ' ao longo do treino' + (p.med != null ? ', média ' + p.fmt(p.med) : ''));
    svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(ys).ticks(3).tickFormat(p.tick).tickSize(-(W - m.l - m.r)))
      .call(TP.axis).call(g => g.select('.domain').remove()).call(g => g.selectAll('line').attr('stroke-dasharray', '2 3'));
    const def = (d, i) => p.y[i] != null && X[i] != null;
    if (p.area) svg.append('path').datum(X).attr('fill', 'color-mix(in srgb, ' + cor + ' 22%, transparent)')
      .attr('d', d3.area().defined(def).x(d => xs(d)).y0(H - m.b).y1((d, i) => ys(p.y[i])));
    svg.append('path').datum(X).attr('fill', 'none').attr('stroke', cor).attr('stroke-width', 1.6).attr('stroke-linejoin', 'round')
      .attr('d', d3.line().defined(def).x(d => xs(d)).y((d, i) => ys(p.y[i])));
    if (p.med != null && !p.area) svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', ys(p.med)).attr('y2', ys(p.med))
      .attr('stroke', 'var(--cds-chart-reference)').attr('stroke-dasharray', '4 3');
    if (ult) svg.append('g').attr('transform', `translate(0,${H})`).call(d3.axisBottom(xs).ticks(Math.max(3, Math.floor(W / 110))).tickSize(4)
      .tickFormat(porD ? (n) => (mod === 'Natação' ? Math.round(n * 1000) + ' m' : TP.dec(n, n % 1 ? 1 : 0) + ' km') : (n) => Math.round(n) + ' min')).call(TP.axis);
    const lin = svg.append('line').attr('y1', m.t).attr('y2', H - m.b).attr('stroke', 'var(--color-fg)').attr('stroke-opacity', 0.45).style('display', 'none');
    const pt = svg.append('circle').attr('r', 3.5).attr('fill', cor).attr('stroke', '#fff').attr('stroke-width', 1.5).style('display', 'none');
    cursores.push({ p, ys, lin, pt, valor, dica });
    el.appendChild(box).prepend(cab);
  });
  const bis = d3.bisector(d => d).center;
  const mostra = (i) => {
    const px = xs(X[i]);
    cursores.forEach(c => {
      const v = c.p.y[i];
      c.lin.attr('x1', px).attr('x2', px).style('display', null);
      if (v != null) { c.pt.attr('cx', px).attr('cy', c.ys(v)).style('display', null); c.valor.textContent = c.p.fmt(v); }
      else { c.pt.style('display', 'none'); c.valor.textContent = '—'; }
      c.dica.textContent = '';
    });
    const sec = s.mov ? s.mov[i] : s.t[i], hms = sec >= 3600 ? Math.floor(sec / 3600) + ':' + TP.mmss(sec % 3600).padStart(5, '0') : TP.mmss(sec);
    pos.textContent = (porD ? fmtX(X[i]) + ' · ' : '') + hms;
  };
  const some = () => {
    cursores.forEach(c => { c.lin.style('display', 'none'); c.pt.style('display', 'none'); c.valor.textContent = c.p.med != null ? c.p.fmt(c.p.med) : '—'; c.dica.textContent = 'média'; });
    pos.textContent = '';
  };
  some();
  el.onpointermove = (e) => {
    const svg = e.target.closest && e.target.closest('svg'); if (!svg) return;
    const r = svg.getBoundingClientRect(), vx = (e.clientX - r.left) * (W / r.width);
    if (vx < m.l || vx > W - m.r) { some(); return; }
    mostra(Math.max(0, Math.min(X.length - 1, bis(X, xs.invert(vx)))));
  };
  el.onpointerleave = some;
});
TP_CHARTS.push('treino-graf');

// parciais: por km (corrida), a cada 5 km (bike) ou a cada 100 m (natação)
dash.draw('treino-parc', (el) => {
  const x = TP.treino(), card = el.closest('.c'), ps = TPT.det && TPT.det.parciais;
  el.replaceChildren();
  if (!x || !ps || ps.length < 2) { card.hidden = true; return; }
  card.hidden = false;
  const mod = x.a.modalidade, ci = TP.MODC[mod], cor = TP.col(ci == null ? -1 : ci);
  card.style.setProperty('--mod-c', cor);
  const vmax = d3.max(ps, p => p.v || 0), temFc = ps.some(p => p.fc), temSobe = ps.some(p => p.sobe);
  const ritmo = (p) => !p.v ? '—' : mod === 'Corrida' ? TP.mmss(1000 / p.v) + ' /km' : mod === 'Natação' ? TP.mmss(100 / p.v) + ' /100 m' : TP.dec(p.v * 3.6, 1) + ' km/h';
  let ac = 0;
  const rot = (p) => { const a = ac; ac += p.m; return mod === 'Corrida' ? (p.m >= 950 ? String(Math.round(ac / 1000)) : TP.dec(p.m / 1000, 2)) : mod === 'Natação' ? Math.round(ac) + ' m' : TP.dec(a / 1000, 0) + '–' + TP.dec(ac / 1000, ac % 1000 ? 1 : 0) + ' km'; };
  const t = TP.el('table', 't-parciais'), th = TP.el('thead'), tr = TP.el('tr');
  [mod === 'Corrida' ? 'Km' : mod === 'Natação' ? 'Até' : 'Trecho', 'Tempo', mod === 'Bike' ? 'Velocidade' : 'Ritmo', '', temFc ? 'FC' : null, temSobe ? 'Subida' : null]
    .forEach(h => { if (h != null) tr.appendChild(TP.el('th', null, h)); });
  th.appendChild(tr); t.appendChild(th);
  const tb = TP.el('tbody'), melhor = d3.max(ps.filter(p => p.m >= (mod === 'Natação' ? 90 : mod === 'Bike' ? 4500 : 950)), p => p.v);
  ps.forEach(p => {
    const r = TP.el('tr'); if (p.v && p.v === melhor) r.className = 'melhor';
    const barra = TP.el('td', 'barra'), b = TP.el('i'); b.style.width = (p.v ? Math.max(6, 100 * p.v / vmax) : 0) + '%'; barra.appendChild(b);
    r.append(TP.el('td', null, rot(p)), TP.el('td', null, TP.mmss(p.s)), TP.el('td', null, ritmo(p)), barra);
    if (temFc) r.appendChild(TP.el('td', null, p.fc ? p.fc + ' bpm' : '—'));
    if (temSobe) r.appendChild(TP.el('td', null, p.sobe != null ? p.sobe + ' m' : '—'));
    tb.appendChild(r);
  });
  t.appendChild(tb); el.appendChild(t);
});
// link direto para um treino: ...#treino/2026-12-05%2005%3A24
dash.carregado.then(() => {
  const h = location.hash.match(/^#treino\/(.+)$/);
  if (h) TP.abreTreino(decodeURIComponent(h[1]));
});


// ---- compartilhar o treino como imagem (sticker transparente ou arte com fundo), no estilo do Share Aura
TP.ESTILOS = [
  ['sticker', 'Sticker', 'Fundo transparente: cole por cima de uma foto nos stories.'],
  ['faixa', 'Faixa', 'Só os números, em uma linha, com fundo transparente.'],
  ['cartao', 'Cartão', 'Imagem pronta para os stories, com fundo creme.'],
  ['escuro', 'Escuro', 'Imagem pronta para os stories, com fundo escuro.']
];
TP.shareEstilo = 'sticker';
TP.shareNums = (x) => {
  const l = TP.stats(x.a, x.det).filter(([, r]) => !/^(Fase|da FC máxima)$/.test(r));
  const pri = { Corrida: ['Distância', 'Pace médio', 'Tempo'], Bike: ['Distância', 'Velocidade média', 'Tempo total'], Natação: ['Distância', 'Ritmo', 'Tempo nadando'] }[x.a.modalidade];
  const out = pri ? pri.map(k => l.find(s => s[1] === k)).filter(Boolean) : [];
  l.forEach(s => { if (out.length < 3 && !out.includes(s)) out.push(s); });
  return out.slice(0, 3).map(([v, r]) => [String(v), r.replace(' total', '').replace(' médio', '').replace(' média', '').replace(' nadando', '')]);
};
TP.desenhaRota = (ctx, pts, x0, y0, w, h, cor, larg, contorno) => {
  const lat0 = pts.reduce((a, p) => a + p[0], 0) / pts.length * Math.PI / 180;
  const P = pts.map(([la, lo]) => [lo * Math.cos(lat0), -la]);
  const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mx = Math.min(...xs), my = Math.min(...ys);
  const bw = Math.max(...xs) - mx || 1e-6, bh = Math.max(...ys) - my || 1e-6, k = Math.min(w / bw, h / bh);
  const ox = x0 + (w - bw * k) / 2, oy = y0 + (h - bh * k) / 2, q = P.map(([a, b]) => [ox + (a - mx) * k, oy + (b - my) * k]);
  const linha = () => { ctx.beginPath(); q.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.stroke(); };
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (contorno) { ctx.strokeStyle = contorno; ctx.lineWidth = larg + 8; linha(); }
  ctx.strokeStyle = cor; ctx.lineWidth = larg; linha();
  const ponto = (p, cheio) => { ctx.beginPath(); ctx.arc(p[0], p[1], larg * 0.9, 0, 7); ctx.fillStyle = cheio ? cor : (contorno || '#fff'); ctx.fill(); ctx.lineWidth = larg * 0.5; ctx.strokeStyle = cheio ? (contorno || '#fff') : cor; ctx.stroke(); };
  ponto(q[0], true); ponto(q[q.length - 1], false);
};
TP.imgTreino = (estilo, x) => {
  const nums = TP.shareNums(x), pts = x.rota ? TP.decodifica(x.rota) : null, ci = TP.MODC[x.a.modalidade], cor = TP.col(ci == null ? -1 : ci);
  const SANS = 'Inter, system-ui, sans-serif', SERIF = 'Fraunces, Georgia, serif';
  const d = new Date(x.a.data + 'T12:00:00Z'), quando = Number(x.a.data.slice(8, 10)) + ' de ' + TP.MESLONGO[d.getUTCMonth()] + ' de ' + x.a.data.slice(0, 4);
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  const txt = (t, px, py, font, fill, al) => { ctx.font = font; ctx.fillStyle = fill; ctx.textAlign = al || 'center'; ctx.fillText(t, px, py); };
  const cabe = (t, font, max) => { let s = t; ctx.font = font; while (ctx.measureText(s).width > max && s.length > 4) s = s.slice(0, -2); return s === t ? t : s.trimEnd() + '…'; };
  if (estilo === 'sticker') {
    const W = 1080, rotaH = pts ? 520 : 0, H = rotaH + 120 + nums.length * 190;
    cv.width = W; cv.height = H;
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 2;
    if (pts) TP.desenhaRota(ctx, pts, 240, 40, W - 480, rotaH - 60, '#fff', 12);
    nums.forEach(([v, r], i) => { const y = rotaH + 60 + i * 190; txt(r.toUpperCase(), W / 2, y + 40, `600 34px ${SANS}`, 'rgba(255,255,255,.9)'); txt(v, W / 2, y + 140, `700 104px ${SANS}`, '#fff'); });
  } else if (estilo === 'faixa') {
    const W = 1080, H = 260; cv.width = W; cv.height = H;
    ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12; ctx.shadowOffsetY = 2;
    const cw = W / nums.length;
    nums.forEach(([v, r], i) => { const cx = cw * i + cw / 2; txt(r.toUpperCase(), cx, 90, `600 28px ${SANS}`, 'rgba(255,255,255,.9)'); txt(cabe(v, `700 72px ${SANS}`, cw - 30), cx, 180, `700 72px ${SANS}`, '#fff'); });
  } else {
    const escuro = estilo === 'escuro', W = 1080, H = 1920, fg = escuro ? '#f6f1e8' : '#24302a', sub = escuro ? 'rgba(246,241,232,.65)' : '#6f7a73';
    cv.width = W; cv.height = H;
    ctx.fillStyle = escuro ? '#1d2621' : '#f4eee3'; ctx.fillRect(0, 0, W, H);
    // etiqueta da modalidade
    const mod = x.a.modalidade === 'Força' ? 'Musculação' : x.a.modalidade;
    ctx.font = `700 34px ${SANS}`; const tw = ctx.measureText(mod.toUpperCase()).width + 56;
    ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(90, 150, tw, 66, 33); ctx.fill();
    txt(mod.toUpperCase(), 90 + tw / 2, 196, `700 30px ${SANS}`, '#fff');
    txt(cabe(x.a.titulo, `600 84px ${SERIF}`, W - 180), 90, 330, `600 84px ${SERIF}`, fg, 'left');
    txt(quando + ' · ' + String(x.a.id).slice(11, 16), 90, 395, `400 36px ${SANS}`, sub, 'left');
    if (pts) {
      ctx.fillStyle = escuro ? 'rgba(255,255,255,.05)' : 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.roundRect(90, 470, W - 180, 860, 48); ctx.fill();
      TP.desenhaRota(ctx, pts, 170, 540, W - 340, 720, cor, 14, escuro ? '#1d2621' : '#fff');
    } else {
      ctx.fillStyle = cor; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.arc(W / 2, 900, 300, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      txt(nums[0] ? nums[0][0] : '', W / 2, 935, `700 120px ${SANS}`, fg);
      txt(nums[0] ? nums[0][1].toUpperCase() : '', W / 2, 1010, `600 34px ${SANS}`, sub);
    }
    const lista = pts ? nums : nums.slice(1), y0 = 1440;
    lista.forEach(([v, r], i) => {
      const col = i % 2, lin = Math.floor(i / 2), px = 90 + col * 470, py = y0 + lin * 190;
      txt(r.toUpperCase(), px, py, `600 30px ${SANS}`, sub, 'left');
      txt(cabe(v, `700 80px ${SANS}`, 440), px, py + 88, `700 80px ${SANS}`, fg, 'left');
    });
    txt('meus treinos', W - 90, H - 90, `600 30px ${SERIF}`, sub, 'right');
  }
  return cv;
};
TP.shareArquivo = () => 'treino-' + String(TPT.id || '').slice(0, 10) + '-' + TP.shareEstilo + '.png';
TP.shareBlob = () => new Promise(res => TP.shareCanvas.toBlob(res, 'image/png'));
TP.shareDesenha = async () => {
  const x = TP.treino(); if (!x) return;
  try { await document.fonts.ready; } catch (e) {}
  TP.shareCanvas = TP.imgTreino(TP.shareEstilo, x);
  const img = document.getElementById('share-img');
  img.src = TP.shareCanvas.toDataURL('image/png');
  img.closest('.share-prev').classList.toggle('transp', ['sticker', 'faixa'].includes(TP.shareEstilo));
  document.getElementById('share-dica').textContent = TP.ESTILOS.find(e => e[0] === TP.shareEstilo)[2];
  document.getElementById('share-copiar').textContent = ['sticker', 'faixa'].includes(TP.shareEstilo) ? 'Copiar sticker' : 'Copiar imagem';
  document.querySelectorAll('.share-estilos button').forEach(b => b.setAttribute('aria-checked', String(b.dataset.e === TP.shareEstilo)));
};
(() => {
  const dlg = document.getElementById('dlg-share'), st = document.getElementById('share-status'), box = dlg.querySelector('.share-estilos');
  TP.ESTILOS.forEach(([k, nome]) => { const b = TP.el('button', null, nome); b.type = 'button'; b.dataset.e = k; b.setAttribute('role', 'radio');
    b.onclick = () => { TP.shareEstilo = k; st.textContent = ''; TP.shareDesenha(); }; box.appendChild(b); });
  document.getElementById('t-compartilhar').addEventListener('click', () => { st.textContent = ''; dlg.showModal(); TP.shareDesenha(); });
  document.getElementById('share-fechar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  const salvar = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await TP.shareBlob()); a.download = TP.shareArquivo(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  document.getElementById('share-salvar').addEventListener('click', async () => { await salvar(); st.textContent = 'Imagem salva.'; });
  document.getElementById('share-copiar').addEventListener('click', async () => {
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': TP.shareBlob() })]); st.textContent = 'Copiado! No Instagram, abra os stories e cole por cima da foto.'; }
    catch (e) { st.textContent = 'Este navegador não deixa copiar imagens. Use "Salvar imagem".'; }
  });
  document.getElementById('share-enviar').addEventListener('click', async () => {
    const f = new File([await TP.shareBlob()], TP.shareArquivo(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f], title: (TP.treino() || { a: { titulo: 'Treino' } }).a.titulo }); st.textContent = ''; }
      catch (e) { if (e.name !== 'AbortError') st.textContent = 'Não consegui abrir o compartilhamento.'; }
    } else { await salvar(); st.textContent = 'Este navegador não compartilha arquivos; a imagem foi salva.'; }
  });
})();
// ---- botão "Atualizar app": baixa de novo os arquivos sem cache e recarrega a página
document.getElementById('btn-atualizar').addEventListener('click', async (e) => {
  const btn = e.currentTarget, st = document.getElementById('app-status');
  btn.disabled = true; st.textContent = 'Atualizando…';
  const arquivos = ['index.html', 'css/estilo.css', 'js/dados.js', 'js/app.js', ...dash.TABELAS.map(t => 'dados/' + t + '.csv')];
  try {
    await Promise.all(arquivos.map(f => fetch(f, { cache: 'reload' })));
    if (window.caches) { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); }
    if (navigator.serviceWorker) { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); }
  } catch (err) { console.error('Falha ao atualizar', err); }
  try { sessionStorage.setItem('tp-atualizado', new Date().toISOString()); } catch (err) {}
  const u = new URL(location.href); u.searchParams.set('v', Date.now()); u.hash = '';
  location.replace(u.toString());
});
(() => {
  let t = null; try { t = sessionStorage.getItem('tp-atualizado'); sessionStorage.removeItem('tp-atualizado'); } catch (e) {}
  if (!t) return;
  const st = document.getElementById('app-status'), d = new Date(t);
  st.textContent = '✓ App atualizado às ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0') + '.';
  st.classList.add('ok');
  try { const u = new URL(location.href); u.searchParams.delete('v'); history.replaceState(null, '', u.toString()); } catch (e) {}
})();
