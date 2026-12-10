// Compartilhar o treino como imagem: sobreposições transparentes para colar por cima da foto nos stories.
// Tudo desenhado em <canvas> no próprio navegador.
(() => {
  const SANS = 'Inter, system-ui, sans-serif', SERIF = '"Instrument Serif", Georgia, serif', LARGA = '"Dela Gothic One", Inter, sans-serif';
  const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
  const BRANCO = '#fff';

  // ---------- dados do treino
  const extenso = (n) => {
    const u = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
    const d = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
    const c = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
    const ate999 = (x) => x < 20 ? u[x] : x < 100 ? d[Math.floor(x / 10)] + (x % 10 ? ' e ' + u[x % 10] : '') : x === 100 ? 'cem' : c[Math.floor(x / 100)] + (x % 100 ? ' e ' + ate999(x % 100) : '');
    if (n < 1000) return ate999(n);
    const m = Math.floor(n / 1000), r = n % 1000;
    return (m === 1 ? 'mil' : ate999(m) + ' mil') + (r ? (r < 100 || r % 100 === 0 ? ' e ' : ' ') + ate999(r) : '');
  };
  const dados = () => {
    const x = TP.treino(); if (!x) return null;
    const a = x.a, mod = a.modalidade, ci = TP.MODC[mod], cor = TP.col(ci == null ? -1 : ci);
    const det = TPT.det || {}, r = det.resumo || {}, n = TP.num;
    const seg = (mod !== 'Força' && r.mov_s) || r.tot_s || (n(a.min) ? n(a.min) * 60 : null); // tempo em movimento, como no Strava
    const relogio = seg == null ? '' : (seg >= 3600 ? Math.floor(seg / 3600) + ':' + String(Math.floor(seg % 3600 / 60)).padStart(2, '0') : Math.floor(seg / 60)) + ':' + String(Math.round(seg % 60)).padStart(2, '0');
    const curto = seg == null ? '' : seg >= 3600 ? Math.floor(seg / 3600) + 'h' + String(Math.round(seg % 3600 / 60)).padStart(2, '0') : Math.round(seg / 60) + ' min';
    let dist = null; // [número, unidade, valor numérico na unidade]
    if (mod === 'Natação') { const m = x.det ? n(x.det.metros) : parseFloat(String(a.distancia).replace('.', '').replace(',', '.')); if (m) dist = [m.toLocaleString('pt-BR'), 'm', m]; }
    else if (a.distancia) { const k = parseFloat(String(a.distancia).replace(',', '.')); if (k) dist = [TP.dec(k, 2), 'km', k]; }
    let ritmo = null; // [número, unidade, rótulo]
    if (mod === 'Corrida' && x.det && n(x.det.pace_min_km)) ritmo = [TP.pace(x.det.pace_min_km), '/km', 'Pace'];
    else if (mod === 'Bike' && x.det && n(x.det.vel_kmh)) ritmo = [TP.dec(n(x.det.vel_kmh), 1), 'km/h', 'Velocidade'];
    else if (mod === 'Natação' && x.det && x.det.ritmo_100m) ritmo = [x.det.ritmo_100m, '/100 m', 'Ritmo'];
    else if (a.ritmo) { const p = String(a.ritmo).split(' '); ritmo = [p[0], p.slice(1).join(' '), mod === 'Bike' ? 'Velocidade' : 'Ritmo']; }
    const d = new Date(a.data + 'T12:00:00Z');
    const stats = [];
    if (dist) stats.push(['Distância', dist[0], dist[1]]);
    if (ritmo) stats.push([ritmo[2], ritmo[0], ritmo[1]]);
    if (curto) stats.push(['Tempo', relogio, '']);
    if (r.elev_m) stats.push(['Elevação', String(r.elev_m), 'm']);
    if (!TP.e(a.fc_media)) stats.push(['FC média', String(Math.round(a.fc_media)), 'bpm']);
    if (r.cal) stats.push(['Calorias', String(r.cal), 'kcal']);
    const todas = (window.dash && dash.data('atividades').data) || [];
    const umAno = (Number(a.data.slice(0, 4)) - 1) + a.data.slice(4);
    const fcs = todas.filter(z => z.data <= a.data && z.data >= umAno).map(z => n(z.fc_max)).filter(v => v > 120);
    const segunda = (s) => { const q = new Date(s + 'T12:00:00Z'); q.setUTCDate(q.getUTCDate() - (q.getUTCDay() + 6) % 7); return q.toISOString().slice(0, 10); };
    const daSemana = todas.filter(z => z.modalidade === mod && z.data && segunda(z.data) === segunda(a.data) && String(z.id) <= String(a.id));
    const kmDe = (z) => /km/.test(String(z.distancia)) ? parseFloat(String(z.distancia).replace(',', '.')) || 0 : 0;
    return {
      a, mod, cor, dist, ritmo, relogio, curto, stats, r,
      nomeMod: mod === 'Força' ? 'Musculação' : mod,
      verbo: { Corrida: 'Corrida', Bike: 'Pedal', Natação: 'Natação', Força: 'Treino' }[mod] || 'Treino',
      ritmoTxt: ritmo ? ritmo[0] + (ritmo[1].startsWith('/') ? '' : ' ') + ritmo[1] : null,
      elev: r.elev_m ? r.elev_m + ' m' : null, bpm: TP.e(a.fc_media) ? null : Math.round(a.fc_media), cal: r.cal || null, seg,
      ano: a.data.slice(0, 4), dataNum: a.data.slice(8, 10) + '.' + a.data.slice(5, 7) + '.' + a.data.slice(0, 4),
      serieBruta: det.series || null, fcmax: fcs.length ? Math.max(...fcs) : 190,
      semanaN: daSemana.length, semanaKm: daSemana.reduce((t, z) => t + kmDe(z), 0), semanaMin: daSemana.reduce((t, z) => t + (n(z.min) || 0), 0),
      pts: x.rota ? TP.decodifica(x.rota) : null, serie: det.series || null, parciais: det.parciais || null,
      hora: String(a.id).slice(11, 16), semana: TP.DIALONGO[d.getUTCDay()].replace('-feira', ''), semanaLonga: TP.DIALONGO[d.getUTCDay()],
      dia: Number(a.data.slice(8, 10)), mes: TP.MES[d.getUTCMonth()],
      // número principal: distância, ou duração quando não há distância
      prin: dist ? [dist[0], dist[1]] : [String(Math.round((seg || 0) / 60)), 'min'],
      prinCurto: dist ? (dist[1] === 'km' ? TP.dec(dist[2], 1) + ' km' : dist[0] + ' m') : curto,
      porExtenso: dist ? (dist[1] === 'km' ? extenso(Math.round(dist[2])) + (Math.round(dist[2]) === 1 ? ' quilômetro' : ' quilômetros') : extenso(dist[2]) + ' metros')
        : extenso(Math.round((seg || 0) / 60)) + ' minutos'
    };
  };

  // ---------- ferramentas de desenho
  const novo = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const fonte = (ctx, o) => { ctx.font = `${o.it ? 'italic ' : ''}${o.peso || 400} ${o.px}px ${o.fam || SANS}`; };
  const larg = (ctx, t, o) => { fonte(ctx, o); try { ctx.letterSpacing = (o.esp || 0) + 'px'; } catch (e) {} const w = ctx.measureText(t).width; try { ctx.letterSpacing = '0px'; } catch (e) {} return w; };
  const escreve = (ctx, t, x, y, o) => {
    fonte(ctx, o); ctx.fillStyle = o.cor || BRANCO; ctx.textAlign = o.al || 'left'; ctx.textBaseline = o.base || 'alphabetic';
    try { ctx.letterSpacing = (o.esp || 0) + 'px'; } catch (e) {}
    ctx.fillText(t, x, y); const w = ctx.measureText(t).width; try { ctx.letterSpacing = '0px'; } catch (e) {} return w;
  };
  // número + unidade "elevada" (sobrescrita), como 6.71ᵐⁱ
  const comUnidade = (ctx, n, u, x, y, o) => {
    const ou = { ...o, px: Math.round(o.px * (o.uk || 0.42)), esp: 0 }, wn = larg(ctx, n, o), wu = u ? larg(ctx, u, ou) + o.px * 0.06 : 0;
    const x0 = o.al === 'center' ? x - (wn + wu) / 2 : o.al === 'right' ? x - wn - wu : x;
    escreve(ctx, n, x0, y, { ...o, al: 'left' });
    if (u) escreve(ctx, u, x0 + wn + o.px * 0.06, o.sobe === false ? y : y - o.px * 0.42, { ...ou, al: 'left' });
    return wn + wu;
  };
  // ajusta o tamanho da fonte até caber na largura
  const cabe = (ctx, t, o, max) => { let px = o.px; while (px > 10 && larg(ctx, t, { ...o, px }) > max) px -= 2; return px; };
  const recorta = (c, pad) => { // corta as bordas transparentes, deixando uma margem
    const ctx = c.getContext('2d'), { width: W, height: H } = c, d = ctx.getImageData(0, 0, W, H).data;
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 <= x0) return c;
    pad = pad || 30; x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad); y1 = Math.min(H, y1 + pad);
    const [n2, c2] = novo(x1 - x0, y1 - y0); c2.drawImage(c, -x0, -y0); return n2;
  };
  const caminhoRota = (pts, x0, y0, w, h) => {
    const lat0 = pts.reduce((a, p) => a + p[0], 0) / pts.length * Math.PI / 180, P = pts.map(([la, lo]) => [lo * Math.cos(lat0), -la]);
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mx = Math.min(...xs), my = Math.min(...ys);
    const bw = Math.max(...xs) - mx || 1e-6, bh = Math.max(...ys) - my || 1e-6, k = Math.min(w / bw, h / bh), ox = x0 + (w - bw * k) / 2, oy = y0 + (h - bh * k) / 2;
    return P.map(([a, b]) => [ox + (a - mx) * k, oy + (b - my) * k]);
  };
  const rota = (ctx, pts, x, y, w, h, espessura) => {
    const q = caminhoRota(pts, x, y, w, h); ctx.beginPath(); q.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)));
    ctx.strokeStyle = BRANCO; ctx.lineWidth = espessura || 4; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  };
  const serie = (D) => {
    const s = D.serie; if (!s || !s.d) return null;
    const suave = (arr) => arr.map((_, i) => { const j = arr.slice(Math.max(0, i - 2), i + 3).filter(v => v != null); return j.length ? j.reduce((a, b) => a + b, 0) / j.length : null; });
    if (s.v && s.v.some(v => v > 0)) { const lim = D.mod === 'Corrida' ? 0.8 : D.mod === 'Natação' ? 0.2 : 0.5; return { d: s.d, y: suave(s.v.map(v => (v > lim ? v : null))) }; }
    if (s.fc) return { d: s.d, y: suave(s.fc) };
    return null;
  };
  const ritmoParcial = (D, p) => !p.v ? '—' : D.mod === 'Corrida' ? TP.mmss(1000 / p.v) : D.mod === 'Natação' ? TP.mmss(100 / p.v) : TP.dec(p.v * 3.6, 1);

  // ---------- modelos (todos transparentes; tamanho final = conteúdo + margem)
  const M = [];
  const modelo = (k, nome, f, ok) => M.push({ k, nome, f, ok });

  modelo('rota-linha', 'Trajeto e números', (D) => {
    const [c, ctx] = novo(1080, 1080), st = D.stats.slice(0, 4);
    escreve(ctx, D.semanaLonga.toUpperCase(), 540, 70, { px: 22, peso: 600, al: 'center', esp: 3 });
    escreve(ctx, D.a.titulo, 540, 118, { px: 40, peso: 800, al: 'center' });
    if (D.pts) rota(ctx, D.pts, 140, 180, 800, 640, 5);
    const cw = 1000 / st.length;
    st.forEach(([l, n, u], i) => { const cx = 40 + cw * i + cw / 2;
      escreve(ctx, l.toUpperCase(), cx, 930, { px: 20, peso: 700, al: 'center', esp: 2 });
      comUnidade(ctx, n, u, cx, 990, { px: 50, peso: 800, al: 'center' }); });
    return recorta(c);
  }, D => !!D.pts);
  modelo('empilhado', 'Empilhado', (D) => {
    const [c, ctx] = novo(1080, 900), L = [[D.prin[0], D.prin[1]], ...(D.ritmo ? [[D.ritmo[0], D.ritmo[1]]] : []), ...(D.dist ? [[D.relogio, '']] : [])];
    escreve(ctx, D.hora, 300, 140, { px: 40, peso: 700 }); escreve(ctx, D.a.titulo, 440, 140, { px: 40, peso: 700 });
    L.forEach(([n, u], i) => comUnidade(ctx, n, u, 440, 280 + i * 150, { px: 130, peso: 400, fam: LARGA, uk: 0.4 }));
    return recorta(c);
  });
  modelo('mensagem', 'Mensagem', (D) => {
    const [c, ctx] = novo(1080, 420), t = D.prinCurto + (D.ritmo ? ', ' + D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1]) : '');
    const w = larg(ctx, t, { px: 64, peso: 500 }) + 100, x = (1080 - w) / 2;
    ctx.fillStyle = '#1f8bff'; ctx.beginPath(); ctx.roundRect(x, 80, w, 130, 65); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + w - 60, 190); ctx.quadraticCurveTo(x + w + 6, 222, x + w + 22, 214); ctx.quadraticCurveTo(x + w - 6, 196, x + w - 4, 150); ctx.fill();
    escreve(ctx, t, x + 50, 168, { px: 64, peso: 500 });
    escreve(ctx, D.verbo + ' às ' + D.hora, x + w, 270, { px: 32, peso: 500, al: 'right', cor: 'rgba(255,255,255,.85)' });
    return recorta(c);
  });
  modelo('verificado', 'Verificado', (D) => {
    const [c, ctx] = novo(1080, 300), t = D.prinCurto, w = larg(ctx, t, { px: 96, peso: 700 }), x = (1080 - w - 110) / 2;
    escreve(ctx, t, x, 190, { px: 96, peso: 700 });
    const cx = x + w + 70, cy = 155; ctx.fillStyle = '#1f8bff'; ctx.beginPath();
    for (let i = 0; i < 24; i++) { const ang = i / 24 * Math.PI * 2, rr = i % 2 ? 44 : 52; ctx.lineTo(cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr); }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BRANCO; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(cx - 20, cy + 2); ctx.lineTo(cx - 5, cy + 17); ctx.lineTo(cx + 22, cy - 14); ctx.stroke();
    return recorta(c);
  });
  modelo('selecao', 'Texto selecionado', (D) => {
    const [c, ctx] = novo(1080, 360), t = D.prinCurto + (D.ritmo ? ', ' + D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1]) : '');
    const px = cabe(ctx, t, { px: 70, peso: 500 }, 880), w = larg(ctx, t, { px, peso: 500 }), x = (1080 - w) / 2;
    ctx.fillStyle = 'rgba(214,164,46,.38)'; ctx.fillRect(x - 6, 120, w + 12, px * 1.25);
    escreve(ctx, t, x, 120 + px * 0.98, { px, peso: 500 });
    ctx.fillStyle = '#d6a42e'; ctx.fillRect(x - 10, 110, 6, px * 1.25 + 20); ctx.fillRect(x + w + 6, 110, 6, px * 1.25 + 20);
    ctx.beginPath(); ctx.arc(x - 7, 100, 22, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + w + 9, 120 + px * 1.25 + 22, 22, 0, 7); ctx.fill();
    return recorta(c);
  });
  modelo('curtida', 'Curtida', (D) => {
    const [c, ctx] = novo(1080, 340), t = D.prinCurto, w = larg(ctx, t, { px: 66, peso: 600 }) + 200, x = (1080 - w) / 2;
    ctx.fillStyle = '#ee3a4b'; ctx.beginPath(); ctx.roundRect(x, 70, w, 140, 70); ctx.fill();
    ctx.beginPath(); ctx.moveTo(540 - 26, 208); ctx.lineTo(540, 240); ctx.lineTo(540 + 26, 208); ctx.fill();
    const hx = x + 90, hy = 142; ctx.fillStyle = BRANCO; ctx.beginPath();
    ctx.moveTo(hx, hy + 26); ctx.bezierCurveTo(hx - 52, hy - 8, hx - 26, hy - 46, hx, hy - 20); ctx.bezierCurveTo(hx + 26, hy - 46, hx + 52, hy - 8, hx, hy + 26); ctx.fill();
    escreve(ctx, t, x + 150, 164, { px: 66, peso: 600 });
    return recorta(c);
  });
  modelo('jornal', 'Recorte de jornal', (D) => {
    const segs = (() => {
      const r = D.ritmo ? D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1]) : null;
      if (D.mod === 'Bike') return [[D.prinCurto, 1], [' de pedal em ', 0], [D.curto, 1], r ? [', a ', 0] : null, r ? [r, 1] : null, [' de média.', 0]];
      if (D.mod === 'Corrida') return [[D.prinCurto, 1], [' de corrida em ', 0], [D.curto, 1], r ? [', com pace de ', 0] : null, r ? [r, 1] : null, ['.', 0]];
      if (D.mod === 'Natação') return [[D.prinCurto, 1], [' nadados em ', 0], [D.curto, 1], r ? [', no ritmo de ', 0] : null, r ? [r, 1] : null, ['.', 0]];
      return [[D.curto, 1], [' de ' + D.nomeMod.toLowerCase() + ' numa ' + D.semana + '.', 0]];
    })().filter(Boolean);
    const [c, ctx] = novo(1080, 520), o = { px: 54, peso: 400, fam: SERIF }, maxW = 820, lh = 72;
    // quebra em linhas, palavra por palavra, mantendo o destaque
    const pal = []; segs.forEach(([t, h]) => t.split(/(\s+)/).forEach(p => { if (p) pal.push([p, h]); }));
    const linhas = [[]]; let w = 0;
    pal.forEach(([p, h]) => { const pw = larg(ctx, p, o); if (w + pw > maxW && p.trim()) { linhas.push([]); w = 0; if (!p.trim()) return; } linhas[linhas.length - 1].push([p, h, pw]); w += pw; });
    const H = linhas.length * lh + 70; ctx.fillStyle = '#f3efe6'; ctx.fillRect(100, 60, maxW + 80, H);
    linhas.forEach((ln, i) => { let x = 140; const y = 60 + 35 + lh * 0.72 + i * lh;
      ln.forEach(([p, h, pw]) => { if (h && p.trim()) { ctx.fillStyle = '#f3c63f'; ctx.fillRect(x - 3, y - o.px * 0.8, pw + 6, o.px * 1.02); }
        escreve(ctx, p, x, y, { ...o, cor: '#1d1d1b' }); x += pw; }); });
    return recorta(c, 20);
  });
  modelo('extenso', 'Por extenso', (D) => {
    const [c, ctx] = novo(1400, 320), t = D.porExtenso.charAt(0).toUpperCase() + D.porExtenso.slice(1);
    const px = cabe(ctx, t, { px: 120, fam: SERIF }, 1180), w = escreve(ctx, t, 700, 200, { px, fam: SERIF, al: 'center' });
    const rx = 700 + w / 2 + 24, ry = 200 - px * 0.12; ctx.strokeStyle = BRANCO; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(rx, ry, 15, 0, 7); ctx.stroke(); escreve(ctx, 'R', rx, ry + 8, { px: 20, peso: 700, al: 'center' });
    return recorta(c);
  });
  modelo('agenda', 'Data e números', (D) => {
    const [c, ctx] = novo(1080, 400), o = { px: 54, fam: LARGA };
    [D.semanaLonga.toUpperCase(), D.mes.toUpperCase() + ' ' + D.dia, D.hora].forEach((t, i) => escreve(ctx, t, 80, 120 + i * 70, o));
    const dir = [D.prinCurto.toUpperCase(), D.ritmo ? (D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1])).toUpperCase() : null, D.dist ? D.curto.toUpperCase() : null].filter(Boolean);
    dir.forEach((t, i) => escreve(ctx, t, 1000, 120 + i * 70, { ...o, al: 'right' }));
    return recorta(c);
  });
  modelo('manchete', 'Manchete', (D) => {
    const [c, ctx] = novo(1400, 420), t = D.prin.join(' ').toUpperCase(), px = cabe(ctx, t, { px: 190, fam: LARGA }, 1250);
    escreve(ctx, t, 700, 230, { px, fam: LARGA, al: 'center', cor: D.cor });
    const sub = [D.ritmo ? D.ritmo[0] + (D.ritmo[1] === '/km' ? '"' : ' ' + D.ritmo[1]) : null, D.dist ? D.curto : null, D.r.elev_m ? D.r.elev_m + ' m' : null].filter(Boolean).map(s => s.toUpperCase());
    const tot = sub.reduce((a, s) => a + larg(ctx, s, { px: 40, fam: LARGA }), 0) + (sub.length - 1) * 70; let x = 700 - tot / 2;
    sub.forEach(s => { x += escreve(ctx, s, x, 320, { px: 40, fam: LARGA, cor: D.cor }) + 70; });
    return recorta(c);
  });
  modelo('dia', 'Dia da semana', (D) => {
    const [c, ctx] = novo(1080, 420), dia = D.semana.charAt(0).toUpperCase() + D.semana.slice(1) + ':';
    escreve(ctx, dia, 540, 200, { px: 150, fam: SERIF, al: 'center' });
    const sub = D.a.titulo + ', ' + D.hora + ' · ' + D.prinCurto;
    escreve(ctx, sub, 540, 290, { px: cabe(ctx, sub, { px: 50, fam: SERIF, it: true }, 960), fam: SERIF, it: true, al: 'center' });
    return recorta(c);
  });
  modelo('grade', 'Grade elegante', (D) => {
    const st = D.stats.slice(0, 4), cols = st.length > 2 ? 2 : st.length, [c, ctx] = novo(1080, 520), cw = 900 / cols;
    st.forEach(([l, n, u], i) => { const cx = 90 + (i % cols) * cw + cw / 2, y = 150 + Math.floor(i / cols) * 200;
      escreve(ctx, l, cx, y, { px: 44, fam: SERIF, al: 'center' });
      escreve(ctx, n + (u ? ' ' + u : ''), cx, y + 90, { px: 80, fam: SERIF, it: true, al: 'center' }); });
    return recorta(c);
  });
  modelo('simples', 'Só a distância', (D) => {
    const [c, ctx] = novo(1080, 340), l = D.dist ? 'Distância' : 'Duração';
    escreve(ctx, l, 540, 130, { px: 56, fam: SERIF, al: 'center' });
    escreve(ctx, D.prin.join(' '), 540, 250, { px: 112, fam: SERIF, it: true, al: 'center' });
    return recorta(c);
  });
  modelo('mini-rota', 'Números e trajeto', (D) => {
    const [c, ctx] = novo(1200, 360), st = D.stats.slice(0, 2);
    let x = 60;
    st.forEach(([l, n, u]) => { const t = n + (u ? ' ' + u : ''), w = Math.max(larg(ctx, t, { px: 72, fam: SERIF, it: true }), larg(ctx, l, { px: 42, fam: SERIF }));
      escreve(ctx, l, x + w / 2, 140, { px: 42, fam: SERIF, al: 'center' });
      escreve(ctx, t, x + w / 2, 230, { px: 72, fam: SERIF, it: true, al: 'center' }); x += w + 70; });
    rota(ctx, D.pts, Math.max(x, 640), 50, 300, 260, 5);
    return recorta(c);
  }, D => !!D.pts);
  modelo('so-rota', 'Só o trajeto', (D) => { const [c, ctx] = novo(1080, 1080); rota(ctx, D.pts, 80, 80, 920, 920, 7); return recorta(c); }, D => !!D.pts);
  modelo('parciais', 'Parciais', (D) => {
    const P = D.parciais.slice(0, 12), [c, ctx] = novo(1080, 160 + P.length * 74), o = { px: 40, fam: LARGA };
    const un = D.mod === 'Corrida' ? 'KM' : D.mod === 'Natação' ? 'M' : 'KM';
    escreve(ctx, un, 90, 100, o); escreve(ctx, D.mod === 'Bike' ? 'KM/H' : 'RITMO', 230, 100, o);
    const vmax = Math.max(...P.map(p => p.v || 0)); let ac = 0;
    P.forEach((p, i) => { ac += p.m; const y = 180 + i * 74;
      const passo = D.mod === 'Natação' ? 100 : D.mod === 'Bike' ? 5000 : 1000, inteira = p.m >= passo * 0.95;
      const rot = D.mod === 'Natação' ? String(Math.round(ac)) : inteira ? String(Math.round(ac / 1000)) : TP.dec(ac / 1000, 1);
      escreve(ctx, rot, 90, y, o); escreve(ctx, ritmoParcial(D, p), 230, y, o);
      ctx.fillStyle = BRANCO; ctx.fillRect(470, y - 38, p.v ? Math.max(30, 520 * p.v / vmax) : 0, 40); });
    return recorta(c);
  }, D => D.parciais && D.parciais.length > 1);
  modelo('grafico', 'Gráfico', (D) => {
    const S = serie(D), [c, ctx] = novo(1080, 560), ok = S.y.map(v => v != null), vs = S.y.filter(v => v != null);
    const mn = Math.min(...vs), mx = Math.max(...vs), dm = S.d[S.d.length - 1] || 1, X = (d) => 90 + d / dm * 900, Y = (v) => 420 - (v - mn) / ((mx - mn) || 1) * 300;
    ctx.beginPath(); let ab = false; S.y.forEach((v, i) => { if (!ok[i]) { ab = false; return; } ab ? ctx.lineTo(X(S.d[i]), Y(v)) : ctx.moveTo(X(S.d[i]), Y(v)); ab = true; });
    ctx.strokeStyle = BRANCO; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    ctx.fillRect(90, 450, 900, 3);
    const st = D.stats.slice(0, 3), cw = 900 / st.length;
    st.forEach(([l, n, u], i) => comUnidade(ctx, n.toUpperCase(), u.toUpperCase(), 90 + i * cw + cw / 2, 530, { px: 44, fam: LARGA, al: 'center', uk: 0.5, sobe: false }));
    return recorta(c);
  }, D => !!serie(D));
  modelo('cartaz', 'Cartaz', (D) => {
    const L = [D.semanaLonga.toUpperCase(), D.prin.join(' ').toUpperCase(), D.ritmo ? (D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1])).toUpperCase() : null, D.dist ? D.curto.toUpperCase() : null,
      D.r.elev_m ? D.r.elev_m + ' M SUBIDA' : null, !TP.e(D.a.fc_media) ? Math.round(D.a.fc_media) + ' BPM' : null].filter(Boolean);
    const [c, ctx] = novo(1080, 120 + L.length * 120);
    L.forEach((t, i) => escreve(ctx, t, 540, 140 + i * 118, { px: cabe(ctx, t, { px: 116, fam: LARGA }, 980), fam: LARGA, al: 'center' }));
    return recorta(c);
  });
  modelo('distancia-serifa', 'Título e distância', (D) => {
    const [c, ctx] = novo(1080, 380);
    escreve(ctx, D.a.titulo, 540, 140, { px: cabe(ctx, D.a.titulo, { px: 90, fam: SERIF, it: true }, 980), fam: SERIF, it: true, al: 'center' });
    escreve(ctx, [D.prinCurto, D.ritmo ? D.ritmo[0] + (D.ritmo[1].startsWith('/') ? D.ritmo[1] : ' ' + D.ritmo[1]) : null, D.dist ? D.curto : null].filter(Boolean).join('  ·  '), 540, 250, { px: 46, peso: 600, al: 'center', esp: 1 });
    return recorta(c);
  });

  // ---------- mais modelos
  const CONDENSADA = 'Anton, Impact, "Arial Narrow", sans-serif', FINA = 'Inter, system-ui, sans-serif', FRAUNCES = 'Fraunces, Georgia, serif';
  const AZUL = '#1f8bff', VERMELHO = '#ff1f3d';
  const ZCOR = ['#8a8a8a', '#4a9cf0', '#43c486', '#f5a524', '#ef4444'];
  const quebra = (ctx, t, o, max) => { const L = []; let l = ''; String(t).split(' ').forEach(p => { const s = l ? l + ' ' + p : p; if (l && larg(ctx, s, o) > max) { L.push(l); l = p; } else l = s; }); if (l) L.push(l); return L; };
  const brilho = (ctx, b) => { ctx.shadowColor = 'rgba(255,255,255,.9)'; ctx.shadowBlur = b; };
  const apaga = (ctx) => { ctx.shadowBlur = 0; ctx.shadowColor = 'transparent'; };
  const caixa = (ctx, x, y, w, h, r, cor) => { ctx.fillStyle = cor; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); };
  const curvaY = (ctx, X, Y, d, y, base, fill) => { // linha (e área, se base) de uma série
    ctx.beginPath(); let ab = false, x0 = null, x1 = null;
    y.forEach((v, i) => { if (v == null) return; const px = X(d[i]), py = Y(v); if (x0 == null) x0 = px; x1 = px; ab ? ctx.lineTo(px, py) : ctx.moveTo(px, py); ab = true; });
    if (base != null && x0 != null) { ctx.save(); ctx.lineTo(x1, base); ctx.lineTo(x0, base); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
      ctx.beginPath(); ab = false; y.forEach((v, i) => { if (v == null) return; ab ? ctx.lineTo(X(d[i]), Y(v)) : ctx.moveTo(X(d[i]), Y(v)); ab = true; }); }
    ctx.strokeStyle = BRANCO; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
  };
  const grafico = (ctx, D, chave, x, y, w, h, area) => { // desenha uma série (fc, alt ou velocidade) num retângulo
    const s = D.serieBruta; if (!s || !s.d || !s[chave]) return false;
    const suave = (arr) => arr.map((_, i) => { const j = arr.slice(Math.max(0, i - 2), i + 3).filter(v => v != null); return j.length ? j.reduce((a, b) => a + b, 0) / j.length : null; });
    let ys = s[chave].map(v => (v == null ? null : Number(v)));
    if (chave === 'v') ys = suave(ys.map(v => (v > 0.5 ? (D.mod === 'Bike' ? v * 3.6 : v) : null)));
    else if (chave === 'fc') ys = suave(ys.map(v => (v > 40 ? v : null)));
    const vs = ys.filter(v => v != null); if (vs.length < 5) return false;
    const mn = Math.min(...vs), mx = Math.max(...vs), dm = s.d[s.d.length - 1] || 1;
    const lo = area ? mn - (mx - mn) * 0.15 : mn;
    curvaY(ctx, (d) => x + d / dm * w, (v) => y + h - (v - lo) / ((mx - lo) || 1) * h, s.d, ys, area ? y + h : null, area ? (() => { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); return g; })() : null);
    return true;
  };
  const zonas = (D) => {
    const s = D.serieBruta; if (!s || !s.fc || !(s.mov || s.t)) return null;
    const T = s.mov || s.t, lim = [0.6, 0.7, 0.8, 0.9].map(p => p * D.fcmax), z = [0, 0, 0, 0, 0];
    for (let i = 1; i < s.fc.length; i++) { const dt = T[i] - T[i - 1], f = s.fc[i]; if (!(dt > 0) || !(f > 40)) continue; z[lim.filter(l => f >= l).length] += dt; }
    return z.reduce((a, b) => a + b, 0) > 300 ? z : null;
  };
  const minTxt = (s) => { const m = Math.round(s / 60); return m >= 60 ? Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0') : m + ' min'; };
  const kmNoTrajeto = (D, q) => { // distância acumulada (proporcional) de cada ponto desenhado
    const R = 6371, rad = Math.PI / 180, ac = [0];
    for (let i = 1; i < D.pts.length; i++) { const [a1, o1] = D.pts[i - 1], [a2, o2] = D.pts[i];
      const h = Math.sin((a2 - a1) * rad / 2) ** 2 + Math.cos(a1 * rad) * Math.cos(a2 * rad) * Math.sin((o2 - o1) * rad / 2) ** 2;
      ac.push(ac[i - 1] + 2 * R * Math.asin(Math.sqrt(h))); }
    const tot = ac[ac.length - 1] || 1, k = D.dist && D.dist[1] === 'km' ? D.dist[2] / tot : 1;
    return ac.map(v => v * k);
  };
  const velEm = (D, km) => { const s = D.serieBruta; if (!s || !s.d || !s.v) return null; let i = s.d.findIndex(d => d >= km); if (i < 0) i = s.d.length - 1;
    const j = s.v.slice(Math.max(0, i - 3), i + 4).filter(v => v > 0.5); if (!j.length) return null; const v = j.reduce((a, b) => a + b, 0) / j.length;
    return D.mod === 'Corrida' ? TP.mmss(1000 / v) : D.mod === 'Natação' ? TP.mmss(100 / v) : TP.dec(v * 3.6, 1); };
  const statsCurtos = (D) => [D.prinCurto, D.elev, D.dist ? D.curto : null, D.ritmoTxt].filter(Boolean);
  const icone = (ctx, D, x, y, tam) => { // ícone de linha da modalidade (centro x,y)
    ctx.save(); ctx.strokeStyle = BRANCO; ctx.lineWidth = tam * 0.08; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (D.mod === 'Bike') {
      const r = tam * 0.24; ctx.beginPath(); ctx.arc(x - tam * 0.3, y + tam * 0.15, r, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.arc(x + tam * 0.3, y + tam * 0.15, r, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x - tam * 0.3, y + tam * 0.15); ctx.lineTo(x - tam * 0.08, y - tam * 0.2); ctx.lineTo(x + tam * 0.2, y - tam * 0.2); ctx.lineTo(x + tam * 0.3, y + tam * 0.15);
      ctx.moveTo(x - tam * 0.08, y - tam * 0.2); ctx.lineTo(x + 0, y + tam * 0.15); ctx.lineTo(x + tam * 0.2, y - tam * 0.2);
      ctx.moveTo(x - tam * 0.14, y - tam * 0.3); ctx.lineTo(x + 0, y - tam * 0.3); ctx.moveTo(x + tam * 0.2, y - tam * 0.2); ctx.lineTo(x + tam * 0.16, y - tam * 0.34); ctx.lineTo(x + tam * 0.28, y - tam * 0.34); ctx.stroke();
    } else { escreve(ctx, { Corrida: '🏃‍♀️', Natação: '🏊‍♀️', Força: '🏋️‍♀️' }[D.mod] || '⏱️', x, y + tam * 0.3, { px: tam * 0.8, al: 'center' }); }
    ctx.restore();
  };
  const pino = (ctx, x, y, s, cor) => { ctx.save(); ctx.strokeStyle = cor; ctx.lineWidth = s * 0.12; ctx.beginPath(); ctx.moveTo(x, y + s * 0.5);
    ctx.bezierCurveTo(x - s * 0.55, y - s * 0.05, x - s * 0.4, y - s * 0.55, x, y - s * 0.55); ctx.bezierCurveTo(x + s * 0.4, y - s * 0.55, x + s * 0.55, y - s * 0.05, x, y + s * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - s * 0.15, s * 0.14, 0, 7); ctx.stroke(); ctx.restore(); };

  // números em serifa (Distância / Elevação / Tempo …)
  const linhaSerifa = (D, n) => {
    const st = D.stats.slice(0, n), [c, ctx] = novo(1400, 340), cw = 1300 / st.length;
    st.forEach(([l, v, u], i) => { const cx = 50 + cw * i + cw / 2, t = v + (u ? ' ' + u : '');
      escreve(ctx, l, cx, 130, { px: 44, fam: SERIF, al: 'center' });
      escreve(ctx, t, cx, 230, { px: cabe(ctx, t, { px: 86, fam: SERIF, it: true }, cw - 30), fam: SERIF, it: true, al: 'center' }); });
    return recorta(c);
  };
  modelo('dois-numeros', 'Dois números', (D) => linhaSerifa(D, 2), D => D.stats.length >= 2);
  modelo('tres-numeros', 'Três números', (D) => linhaSerifa(D, 3), D => D.stats.length >= 3);
  modelo('grade-6', 'Grade com seis números', (D) => {
    const st = D.stats.slice(0, 6), [c, ctx] = novo(1200, 560), cw = 1100 / 3;
    st.forEach(([l, v, u], i) => { const cx = 50 + (i % 3) * cw + cw / 2, y = 150 + Math.floor(i / 3) * 210, t = v + (u ? ' ' + u : '');
      escreve(ctx, l, cx, y, { px: 40, fam: SERIF, al: 'center' });
      escreve(ctx, t, cx, y + 84, { px: cabe(ctx, t, { px: 70, fam: SERIF, it: true }, cw - 20), fam: SERIF, it: true, al: 'center' }); });
    return recorta(c);
  }, D => D.stats.length >= 5);
  modelo('bloco', 'Bloco', (D) => {
    const L = [D.prin.join(' '), D.elev || D.curto].filter(Boolean).map(s => s.toUpperCase()), [c, ctx] = novo(1200, 420);
    const px = Math.min(...L.map(t => cabe(ctx, t, { px: 170, fam: LARGA }, 1080)));
    L.forEach((t, i) => escreve(ctx, t, 60, 200 + i * px * 0.92, { px, fam: LARGA, esp: -4 }));
    return recorta(c);
  });
  modelo('frase', 'Balão com frase (escreva abaixo)', (D) => {
    const t = (document.getElementById('share-frase') || {}).value || 'dia de treino ✓';
    const [c, ctx] = novo(1200, 420), o = { px: 62, peso: 500 }, w = Math.min(1000, larg(ctx, t, o) + 100), px = cabe(ctx, t, o, 900), x = (1200 - w) / 2;
    ctx.fillStyle = AZUL; ctx.beginPath(); ctx.roundRect(x, 80, w, 130, 65); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x + w - 60, 190); ctx.quadraticCurveTo(x + w + 6, 222, x + w + 22, 214); ctx.quadraticCurveTo(x + w - 6, 196, x + w - 4, 150); ctx.fill();
    escreve(ctx, t, x + 50, 145, { px, peso: 500, base: 'middle' });
    escreve(ctx, D.verbo + ' ' + D.prinCurto, x + w, 270, { px: 32, peso: 500, al: 'right', cor: 'rgba(255,255,255,.85)' });
    return recorta(c);
  });
  modelo('data-rota', 'Data, trajeto e distância', (D) => {
    const [c, ctx] = novo(1200, 460);
    escreve(ctx, (D.dia + ' ' + D.mes + ', ' + D.ano).toUpperCase(), 140, 140, { px: 64, fam: LARGA });
    rota(ctx, D.pts, 150, 200, 150, 200, 5);
    escreve(ctx, D.a.titulo.toUpperCase(), 340, 270, { px: 34, peso: 800, esp: 2 });
    escreve(ctx, D.prinCurto.toUpperCase(), 340, 360, { px: 84, fam: LARGA });
    return recorta(c);
  }, D => !!D.pts);
  modelo('rota-placar', 'Trajeto e placar', (D) => {
    const [c, ctx] = novo(1080, 1200), sub = [D.elev, D.dist ? D.curto : null, D.ritmoTxt].filter(Boolean).map(s => s.toUpperCase());
    rota(ctx, D.pts, 240, 60, 600, 760, 7);
    const t = D.prin.join(' ').toUpperCase(); escreve(ctx, t, 540, 960, { px: cabe(ctx, t, { px: 150, fam: LARGA }, 960), fam: LARGA, al: 'center' });
    const cw = 900 / sub.length; sub.forEach((s, i) => escreve(ctx, s, 90 + cw * i + cw / 2, 1040, { px: 34, peso: 800, al: 'center', esp: 1 }));
    return recorta(c);
  }, D => !!D.pts);
  modelo('dia-vermelho', 'Dia em vermelho', (D) => {
    const [c, ctx] = novo(1300, 400), t = D.semana.toUpperCase(), px = cabe(ctx, t, { px: 190, fam: LARGA }, 1180), w = larg(ctx, t, { px, fam: LARGA });
    escreve(ctx, t, 650, 220, { px, fam: LARGA, al: 'center', cor: VERMELHO });
    const sub = [D.verbo, D.prinCurto, D.elev || D.curto].filter(Boolean).map(s => s.toUpperCase());
    escreve(ctx, sub[0], 650 - w / 2, 300, { px: 40, fam: LARGA, cor: VERMELHO });
    if (sub[1]) escreve(ctx, sub[1], 650, 300, { px: 40, fam: LARGA, cor: VERMELHO, al: 'center' });
    if (sub[2]) escreve(ctx, sub[2], 650 + w / 2, 300, { px: 40, fam: LARGA, cor: VERMELHO, al: 'right' });
    return recorta(c);
  });
  modelo('terminal', 'Terminal', (D) => {
    const [c, ctx] = novo(1200, 520), o = { px: 34, fam: MONO };
    escreve(ctx, D.hora, 80, 110, o); quebra(ctx, D.a.titulo.toLowerCase(), o, 520).forEach((l, i) => escreve(ctx, l, 80, 160 + i * 50, o));
    [D.prinCurto, D.ritmoTxt, D.relogio, D.elev, D.cal ? D.cal + ' kcal' : null, D.bpm ? D.bpm + ' bpm' : null].filter(Boolean)
      .forEach((t, i) => escreve(ctx, t, 1120, 110 + i * 50, { ...o, al: 'right' }));
    return recorta(c);
  });
  modelo('ficha-rota', 'Ficha com trajeto', (D) => {
    const [c, ctx] = novo(1300, 360), o = { px: 38, peso: 600 };
    const esq = [['DIST', D.prinCurto], [D.mod === 'Bike' ? 'VEL' : 'RITMO', D.ritmoTxt], ['TEMPO', D.curto]].filter(r => r[1]);
    const dir = [[D.elev, 'SUBIDA'], [D.bpm ? D.bpm + '' : null, 'BPM MÉDIO'], [D.cal ? D.cal + '' : null, 'KCAL']].filter(r => r[0]);
    esq.forEach(([l, v], i) => escreve(ctx, l + ' ' + v.toUpperCase(), 60, 110 + i * 60, o));
    dir.forEach(([v, l], i) => escreve(ctx, v.toUpperCase() + ' ' + l, 1240, 110 + i * 60, { ...o, al: 'right' }));
    rota(ctx, D.pts, 600, 50, 130, 220, 5);
    return recorta(c);
  }, D => !!D.pts);
  modelo('titulo-condensado', 'Título condensado', (D) => {
    const [c, ctx] = novo(1200, 460), t = D.a.titulo.toUpperCase(), px = cabe(ctx, t, { px: 200, fam: CONDENSADA }, 1000), w = larg(ctx, t, { px, fam: CONDENSADA });
    escreve(ctx, t, 600, 250, { px, fam: CONDENSADA, al: 'center' });
    escreve(ctx, D.prinCurto.toUpperCase(), 600 - w / 2, 330, { px: 54, fam: CONDENSADA });
    if (D.elev || D.curto) escreve(ctx, (D.elev || D.curto).toUpperCase(), 600 + w / 2, 330, { px: 54, fam: CONDENSADA, al: 'right' });
    return recorta(c);
  });
  modelo('assinatura', 'Assinatura', (D) => {
    const [c, ctx] = novo(1200, 380);
    if (D.pts) rota(ctx, D.pts, 70, 90, 120, 200, 4);
    escreve(ctx, D.hora, 250, 130, { px: 30, fam: MONO });
    const px = cabe(ctx, D.a.titulo, { px: 96, fam: SERIF }, 900); escreve(ctx, D.a.titulo, 250, 230, { px, fam: SERIF });
    escreve(ctx, [D.prinCurto, D.elev, D.relogio].filter(Boolean).join(', '), 250, 300, { px: 30, fam: MONO });
    return recorta(c);
  });
  modelo('convite', 'Convite', (D) => {
    const [c, ctx] = novo(1200, 520), st = D.stats.slice(0, 3), cw = 1000 / st.length, dia = D.semana.charAt(0).toUpperCase() + D.semana.slice(1);
    escreve(ctx, dia + ' às ' + D.hora, 600, 110, { px: 46, fam: SERIF, al: 'center' });
    escreve(ctx, D.a.titulo, 600, 240, { px: cabe(ctx, D.a.titulo, { px: 120, fam: SERIF }, 1080), fam: SERIF, al: 'center' });
    st.forEach(([l, v, u], i) => { const cx = 100 + cw * i + cw / 2; escreve(ctx, l, cx, 350, { px: 40, fam: SERIF, al: 'center' });
      escreve(ctx, v + (u ? ' ' + u : ''), cx, 425, { px: 62, fam: SERIF, it: true, al: 'center' }); });
    return recorta(c);
  });
  modelo('altimetria', 'Altimetria', (D) => {
    const [c, ctx] = novo(1080, 560), o = { px: 46, fam: LARGA };
    escreve(ctx, 'DISTÂNCIA', 110, 110, { px: 22, peso: 800, esp: 2 }); escreve(ctx, D.prinCurto.toUpperCase(), 110, 165, o);
    if (D.elev) { escreve(ctx, 'ELEVAÇÃO', 600, 110, { px: 22, peso: 800, esp: 2 }); escreve(ctx, D.elev.toUpperCase(), 600, 165, o); }
    grafico(ctx, D, 'alt', 110, 220, 860, 260, true);
    return recorta(c);
  }, D => !!(D.serieBruta && D.serieBruta.alt && D.serieBruta.alt.some(v => v != null)));
  const poster = (D, estilo) => {
    const [c, ctx] = novo(1000, 1400), mini = { px: 20, peso: 600 }, mono = { px: 20, fam: MONO };
    if (estilo === 'pontos') {
      for (let y = 160; y <= 1140; y += 35) for (let x = 140; x <= 860; x += 35) { ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fillRect(x - 2, y - 2, 4, 4); }
      escreve(ctx, D.a.titulo, 140, 120, mono); escreve(ctx, D.prinCurto, 860, 120, { ...mono, al: 'right' });
      if (D.elev) escreve(ctx, D.elev, 140, 1200, mono); escreve(ctx, D.curto, 860, 1200, { ...mono, al: 'right' });
      rota(ctx, D.pts, 220, 220, 560, 860, 5);
    } else if (estilo === 'tabela') {
      escreve(ctx, D.a.titulo.toUpperCase(), 160, 120, { px: 22, fam: LARGA }); escreve(ctx, (D.dia + ' DE ' + TP.MESLONGO[Number(D.a.data.slice(5, 7)) - 1]).toUpperCase(), 840, 120, { px: 22, fam: LARGA, al: 'right' });
      escreve(ctx, D.hora, 840, 150, { px: 20, fam: SERIF, al: 'right' });
      rota(ctx, D.pts, 250, 220, 500, 680, 4);
      escreve(ctx, 'DISTÂNCIA', 160, 1010, { px: 28, fam: LARGA }); escreve(ctx, D.prinCurto.toUpperCase(), 840, 1010, { px: 28, fam: LARGA, al: 'right' });
      D.stats.filter(s => s[0] !== 'Distância').slice(0, 5).forEach(([l, v, u], i) => { escreve(ctx, l, 160, 1060 + i * 34, { px: 24, fam: SERIF }); escreve(ctx, v + (u ? ' ' + u : ''), 840, 1060 + i * 34, { px: 24, fam: SERIF, al: 'right' }); });
    } else {
      escreve(ctx, D.a.titulo, 500, 110, { px: 30, peso: 700, al: 'center' });
      rota(ctx, D.pts, 220, 170, 560, 900, 4);
      const st = D.stats.slice(0, 4), cw = 720 / st.length;
      st.forEach(([l, v, u], i) => { const cx = 140 + cw * i + cw / 2; escreve(ctx, l.toUpperCase(), cx, 1170, { ...mini, al: 'center', esp: 1 });
        escreve(ctx, v + (u ? ' ' + u : ''), cx, 1210, { px: 30, peso: 800, al: 'center' }); });
    }
    return recorta(c);
  };
  modelo('poster', 'Pôster', (D) => poster(D), D => !!D.pts);
  modelo('poster-pontos', 'Pôster pontilhado', (D) => poster(D, 'pontos'), D => !!D.pts);
  modelo('poster-tabela', 'Pôster com tabela', (D) => poster(D, 'tabela'), D => !!D.pts);
  modelo('titulo-empilhado', 'Título e números grandes', (D) => {
    const L = [[D.prin[0], D.prin[1]], D.r.elev_m ? [String(D.r.elev_m), 'm'] : null, D.dist ? [D.relogio, ''] : null].filter(Boolean), [c, ctx] = novo(1200, 300 + L.length * 160);
    escreve(ctx, D.a.titulo.toUpperCase(), 120, 130, { px: 44, fam: LARGA });
    L.forEach(([n, u], i) => comUnidade(ctx, n, u.toUpperCase(), 120, 290 + i * 150, { px: 150, fam: LARGA, uk: 0.3 }));
    return recorta(c);
  });
  modelo('dia-rota', 'Dia e trajeto em vermelho', (D) => {
    const [c, ctx] = novo(1080, 1200), t = D.semana.toUpperCase();
    escreve(ctx, t, 540, 150, { px: cabe(ctx, t, { px: 110, fam: LARGA }, 900), fam: LARGA, al: 'center' });
    ctx.save(); ctx.globalCompositeOperation = 'source-over'; const q = caminhoRota(D.pts, 290, 220, 500, 680);
    ctx.beginPath(); q.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.strokeStyle = VERMELHO; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
    const d = D.prin.join(' ').toUpperCase(); escreve(ctx, d, 540, 1040, { px: cabe(ctx, d, { px: 130, fam: LARGA }, 900), fam: LARGA, al: 'center' });
    return recorta(c);
  }, D => !!D.pts);
  modelo('vidro', 'Cartão de vidro', (D) => {
    const [c, ctx] = novo(1200, 600), st = D.stats.slice(0, 6), cw = 920 / 3;
    caixa(ctx, 80, 80, 1040, st.length > 3 ? 440 : 320, 48, 'rgba(70,70,70,.82)');
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(80, 80, 1040, st.length > 3 ? 440 : 320, 48); ctx.stroke();
    escreve(ctx, D.a.titulo, 140, 190, { px: cabe(ctx, D.a.titulo, { px: 64, peso: 700 }, 920), peso: 700 });
    escreve(ctx, D.semanaLonga + ', ' + D.dia + ' ' + D.mes + ' · ' + D.hora, 140, 240, { px: 28, cor: 'rgba(255,255,255,.55)' });
    st.forEach(([l, v, u], i) => { const x = 140 + (i % 3) * cw, y = 310 + Math.floor(i / 3) * 120;
      escreve(ctx, l.toUpperCase(), x, y, { px: 20, peso: 600, cor: 'rgba(255,255,255,.65)', esp: 1 });
      escreve(ctx, v + (u ? ' ' + u : ''), x, y + 52, { px: 46, peso: 700 }); });
    return recorta(c, 4);
  });
  modelo('cartao-modalidade', 'Cartão da modalidade', (D) => {
    const [c, ctx] = novo(1200, 420);
    caixa(ctx, 100, 80, 1000, 280, 48, 'rgba(70,70,70,.82)');
    ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(100, 80, 1000, 280, 48); ctx.stroke();
    escreve(ctx, D.nomeMod, 170, 170, { px: 50, peso: 700 });
    icone(ctx, D, 230, 270, 110);
    escreve(ctx, D.prin.join(' '), 330, 270, { px: 84, peso: 700 });
    escreve(ctx, [D.dist ? D.curto : null, D.ritmoTxt].filter(Boolean).join(' · '), 330, 325, { px: 34, peso: 500, cor: 'rgba(255,255,255,.8)' });
    return recorta(c, 4);
  });
  modelo('rota-km', 'Trajeto com marcas de km', (D) => {
    const [c, ctx] = novo(1080, 1250), q = caminhoRota(D.pts, 200, 80, 680, 860), km = kmNoTrajeto(D, q), tot = km[km.length - 1];
    ctx.beginPath(); q.forEach(([a, b], i) => (i ? ctx.lineTo(a, b) : ctx.moveTo(a, b))); ctx.strokeStyle = BRANCO; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.stroke();
    const passo = tot > 40 ? 10 : tot > 15 ? 5 : tot > 6 ? 2 : 1, feitos = [];
    for (let k = passo; k < tot - passo * 0.4; k += passo) {
      const i = km.findIndex(v => v >= k); if (i < 0) continue; const [x, y] = q[i], lado = x > 540 ? 1 : -1;
      if (feitos.some(([a, b]) => Math.hypot(a - x, b - y) < 90)) continue; feitos.push([x, y]); // ida e volta: não sobrepõe
      ctx.fillStyle = BRANCO; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill();
      ctx.fillRect(lado > 0 ? x : x - 60, y - 1.5, 60, 3);
      const v = velEm(D, k), al = lado > 0 ? 'left' : 'right', tx = x + lado * 72;
      escreve(ctx, 'km ' + k, tx, y - 10, { px: 22, fam: MONO, al, cor: 'rgba(255,255,255,.7)' });
      if (v) escreve(ctx, v, tx, y + 22, { px: 30, fam: MONO, al });
    }
    escreve(ctx, D.a.titulo, 160, 1060, { px: 28, fam: MONO });
    escreve(ctx, D.semanaLonga + ', ' + D.hora, 160, 1100, { px: 28, fam: MONO });
    escreve(ctx, [D.prinCurto, D.ritmoTxt, D.curto].filter(Boolean).join('   '), 160, 1140, { px: 28, fam: MONO });
    return recorta(c);
  }, D => !!(D.pts && D.dist && D.dist[1] === 'km'));
  modelo('relatorio', 'Relatório com gráficos', (D) => {
    const [c, ctx] = novo(1080, 1700), mono = { px: 24, fam: MONO };
    rota(ctx, D.pts, 290, 60, 500, 520, 5);
    escreve(ctx, D.a.titulo, 120, 660, { ...mono, px: 28 }); escreve(ctx, D.semanaLonga + ', ' + D.hora, 960, 660, { ...mono, al: 'right' });
    const st = [['distância', D.prinCurto], ['tempo', D.relogio], [D.mod === 'Bike' ? 'velocidade' : 'ritmo', D.ritmoTxt], ['subida', D.elev]].filter(r => r[1]), cw = 840 / st.length;
    st.forEach(([l, v], i) => { escreve(ctx, l, 120 + cw * i, 720, { ...mono, px: 20, cor: 'rgba(255,255,255,.7)' }); escreve(ctx, v, 120 + cw * i, 760, { ...mono, px: 28 }); });
    let y = 830;
    [['v', D.mod === 'Bike' ? 'velocidade' : 'ritmo', D.ritmoTxt ? 'média ' + D.ritmoTxt : ''], ['fc', 'frequência cardíaca', D.bpm ? 'média ' + D.bpm + ' bpm' : ''], ['alt', 'elevação', D.elev ? '+' + D.elev : '']].forEach(([k, l, dir]) => {
      if (!D.serieBruta || !D.serieBruta[k]) return;
      escreve(ctx, l, 120, y, mono); escreve(ctx, dir, 960, y, { ...mono, al: 'right' });
      if (grafico(ctx, D, k, 120, y + 20, 840, 170, false)) y += 260; else y += 0;
    });
    return recorta(c);
  }, D => !!(D.pts && D.serieBruta));
  modelo('numero-serifa', 'Número em serifa', (D) => {
    const [c, ctx] = novo(1200, 420), t = D.prin.join(' ');
    ctx.save(); ctx.translate(600, 0); ctx.scale(0.82, 1);
    escreve(ctx, t, 0, 220, { px: cabe(ctx, t, { px: 190, peso: 600, fam: FRAUNCES }, 1300), peso: 600, fam: FRAUNCES, al: 'center', esp: -6 }); ctx.restore();
    if (D.elev || D.curto) escreve(ctx, D.elev || D.curto, 600, 300, { px: 50, fam: MONO, al: 'center' });
    return recorta(c);
  });
  modelo('notificacao', 'Notificação', (D) => {
    const [c, ctx] = novo(1200, 460), lar = '#f5a524';
    escreve(ctx, '‹ Meus treinos', 100, 110, { px: 36, peso: 500, cor: lar });
    escreve(ctx, D.prinCurto, 1100, 110, { px: 36, peso: 500, cor: lar, al: 'right' });
    const frase = D.verbo + ' de ' + D.prinCurto + (D.ritmoTxt ? (D.mod === 'Corrida' ? ' com pace de ' : D.mod === 'Bike' ? ' a ' : ' no ritmo de ') + D.ritmoTxt : '') + ' numa ' + D.semana + ' às ' + D.hora;
    quebra(ctx, frase, { px: 56, peso: 600 }, 1000).forEach((l, i) => escreve(ctx, l, 100, 200 + i * 72, { px: 56, peso: 600 }));
    return recorta(c);
  });
  modelo('moldura', 'Moldura para foto', (D) => {
    const [c, ctx] = novo(1080, 1500), am = '#f5c518', t = (D.prinCurto + (D.elev ? ', ' + D.elev : '')).toUpperCase();
    ctx.strokeStyle = am; ctx.lineWidth = 7; ctx.beginPath(); ctx.roundRect(160, 160, 700, 1150, 40); ctx.stroke();
    const w = larg(ctx, t, { px: 34, peso: 800 }) + 40; caixa(ctx, 510 - w / 2, 70, w, 58, 10, am); escreve(ctx, t, 510, 112, { px: 34, peso: 800, al: 'center', cor: '#111' });
    ctx.save(); ctx.translate(950, 735); ctx.strokeStyle = am; ctx.fillStyle = am; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 18, 0, 7); ctx.fill();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 30, Math.sin(a) * 30); ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44); ctx.stroke(); }
    ctx.restore();
    return recorta(c, 10);
  });
  modelo('editorial', 'Editorial vertical', (D) => {
    const [c, ctx] = novo(800, 1300), s = { px: 24, fam: SERIF };
    escreve(ctx, D.nomeMod, 120, 120, s); escreve(ctx, D.prinCurto.toUpperCase(), 120, 180, { px: 56, fam: LARGA });
    [D.elev ? 'Subida  ' + D.elev : null, 'Tempo  ' + D.curto, D.ritmoTxt ? (D.mod === 'Bike' ? 'Velocidade  ' : 'Ritmo  ') + D.ritmoTxt : null].filter(Boolean).forEach((t, i) => escreve(ctx, t, 120, 230 + i * 34, s));
    escreve(ctx, D.a.titulo, 120, 1180, s);
    ctx.save(); ctx.translate(680, 1180); ctx.rotate(-Math.PI / 2);
    escreve(ctx, D.semanaLonga + ', ' + D.dia + ' de ' + TP.MESLONGO[Number(D.a.data.slice(5, 7)) - 1] + ', ' + D.hora, 0, 0, s); ctx.restore();
    ctx.save(); ctx.translate(680, 220); ctx.rotate(Math.PI / 2); escreve(ctx, 'Meus treinos', 0, 0, { px: 24, peso: 700, fam: SERIF }); ctx.restore();
    return recorta(c);
  });
  modelo('local', 'Etiqueta de lugar', (D) => {
    const [c, ctx] = novo(1200, 300), t = D.a.titulo + ', ' + D.prinCurto, o = { px: 58, fam: MONO }, px = cabe(ctx, t, o, 900), w = larg(ctx, t, { ...o, px }) + 170, x = (1200 - w) / 2;
    caixa(ctx, x, 70, w, 140, 24, BRANCO); pino(ctx, x + 75, 140, 64, '#111');
    escreve(ctx, t, x + 125, 140, { ...o, px, cor: '#111', base: 'middle' });
    return recorta(c, 10);
  });
  modelo('mapa', 'Mapa', async (D) => {
    const W = 840, H = 1000, [c, ctx] = novo(1080, 1300), x0 = 120, y0 = 60;
    const lon2x = (lo, z) => (lo + 180) / 360 * 256 * 2 ** z, lat2y = (la, z) => { const s = Math.sin(la * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * 256 * 2 ** z; };
    const las = D.pts.map(p => p[0]), los = D.pts.map(p => p[1]); let z = 17;
    while (z > 3 && (lon2x(Math.max(...los), z) - lon2x(Math.min(...los), z) > W * 0.62 || lat2y(Math.min(...las), z) - lat2y(Math.max(...las), z) > H * 0.62)) z--;
    const cx = (lon2x(Math.max(...los), z) + lon2x(Math.min(...los), z)) / 2, cy = (lat2y(Math.min(...las), z) + lat2y(Math.max(...las), z)) / 2;
    const ox = cx - W / 2, oy = cy - H / 2;
    const [m, mc] = novo(W, H); mc.fillStyle = '#ececec'; mc.fillRect(0, 0, W, H);
    const pedidos = [];
    for (let tx = Math.floor(ox / 256); tx <= Math.floor((ox + W) / 256); tx++) for (let ty = Math.floor(oy / 256); ty <= Math.floor((oy + H) / 256); ty++) {
      pedidos.push(new Promise((ok) => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => ok([im, tx, ty]); im.onerror = () => ok(null);
        im.src = 'https://tile.openstreetmap.org/' + z + '/' + tx + '/' + ty + '.png'; setTimeout(() => ok(null), 6000); }));
    }
    const tiles = (await Promise.all(pedidos)).filter(Boolean);
    tiles.forEach(([im, tx, ty]) => mc.drawImage(im, tx * 256 - ox, ty * 256 - oy));
    try { const d = mc.getImageData(0, 0, W, H), p = d.data; // cinza claro
      for (let i = 0; i < p.length; i += 4) { const g = 0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2], v = 150 + g * 0.42; p[i] = p[i + 1] = p[i + 2] = v; }
      mc.putImageData(d, 0, 0);
    } catch (e) { mc.fillStyle = '#ececec'; mc.fillRect(0, 0, W, H); } // imagens sem permissão: fica sem o fundo
    mc.beginPath(); D.pts.forEach(([la, lo], i) => { const px = lon2x(lo, z) - ox, py = lat2y(la, z) - oy; i ? mc.lineTo(px, py) : mc.moveTo(px, py); });
    mc.strokeStyle = '#111'; mc.lineWidth = 9; mc.lineJoin = 'round'; mc.lineCap = 'round'; mc.stroke();
    if (tiles.length) escreve(mc, '© OpenStreetMap', W - 14, H - 14, { px: 16, al: 'right', cor: '#555' });
    ctx.save(); ctx.beginPath(); ctx.roundRect(x0, y0, W, H + 200, 30); ctx.clip(); ctx.drawImage(m, x0, y0); ctx.fillStyle = '#0d0d0d'; ctx.fillRect(x0, y0 + H, W, 200); ctx.restore();
    [[D.ritmoTxt, 'left'], [D.curto, 'right']].forEach(([t, al]) => { if (!t) return; const w = larg(ctx, t, { px: 32, peso: 700 }) + 36, x = al === 'left' ? x0 + 24 : x0 + W - 24 - w;
      caixa(ctx, x, y0 + 24, w, 56, 28, 'rgba(255,255,255,.92)'); escreve(ctx, t, x + 18, y0 + 63, { px: 32, peso: 700, cor: '#111' }); });
    const t = D.prin.join(' '); escreve(ctx, t, x0 + 40, y0 + H + 140, { px: cabe(ctx, t, { px: 120, peso: 800 }, W - 80), peso: 800, esp: -3 });
    return recorta(c, 4);
  }, D => !!D.pts);
  modelo('contador', 'Contador', (D) => {
    const [c, ctx] = novo(1240, 560), u = D.dist && D.dist[1] === 'km' ? 'km' : 'min';
    const hoje = u === 'km' ? Math.round(D.dist[2]) : Math.round((D.seg || 0) / 60), sem = Math.round(u === 'km' ? D.semanaKm : D.semanaMin);
    caixa(ctx, 60, 60, 1120, 440, 40, BRANCO);
    escreve(ctx, 'Contador', 110, 160, { px: 56, peso: 800, cor: '#111' });
    const grupos = [[String(D.semanaN).padStart(2, '0'), D.semanaN === 1 ? 'treino na semana' : 'treinos na semana', true], [String(hoje).padStart(2, '0'), u + ' hoje'], [String(sem).padStart(2, '0'), u + ' na semana']];
    let x = 110; const dw = 74, gap = 10;
    grupos.forEach(([n, l, az], gi) => { const dig = n.split('');
      dig.forEach((d, i) => { caixa(ctx, x + i * (dw + gap), 210, dw, 120, 8, az ? '#1530ff' : '#ececec'); escreve(ctx, d, x + i * (dw + gap) + dw / 2, 295, { px: 70, fam: MONO, al: 'center', cor: az ? BRANCO : '#111' }); });
      escreve(ctx, l, x, 380, { px: 26, fam: MONO, cor: '#333' });
      const gw = Math.max(dig.length * (dw + gap), larg(ctx, l, { px: 26, fam: MONO }));
      x += gw + 40; if (gi < grupos.length - 1) { ctx.fillStyle = '#ddd'; ctx.fillRect(x - 22, 210, 3, 200); }
    });
    return recorta(c, 4);
  });
  modelo('perfil', 'Cartão com perfil', (D) => {
    const [c, ctx] = novo(1300, 640);
    caixa(ctx, 60, 60, 1180, 520, 50, 'rgba(20,20,20,.92)');
    escreve(ctx, 'Aline', 120, 150, { px: 40, peso: 700 }); const w = larg(ctx, 'Aline', { px: 40, peso: 700 });
    escreve(ctx, ' · ' + D.semana + ' às ' + D.hora, 120 + w, 150, { px: 40, cor: 'rgba(255,255,255,.55)' });
    escreve(ctx, 'meus treinos', 1180, 150, { px: 38, peso: 700, cor: 'rgba(255,255,255,.7)', al: 'right' });
    ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(60, 190, 1180, 2);
    ctx.strokeStyle = '#1530ff'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(240, 390, 108, 0, 7); ctx.stroke();
    caixa(ctx, 150, 300, 180, 180, 90, '#2b2b2b'); icone(ctx, D, 240, 390, 120);
    const st = D.stats.slice(0, 6);
    st.forEach(([l, v, u], i) => { const x = 420 + (i % 3) * 270, y = 330 + Math.floor(i / 3) * 140;
      escreve(ctx, v + (u ? ' ' + u : ''), x, y, { px: cabe(ctx, v + (u ? ' ' + u : ''), { px: 50, peso: 600 }, 250), peso: 600 });
      escreve(ctx, l.toLowerCase(), x, y + 44, { px: 30, cor: 'rgba(255,255,255,.5)' }); });
    return recorta(c, 4);
  });
  modelo('certificado', 'Certificado', (D) => {
    const [c, ctx] = novo(1200, 480);
    escreve(ctx, D.dataNum + ' // ' + D.relogio, 600, 110, { px: 34, fam: MONO, al: 'center' });
    const t = D.prin.join(' ').toUpperCase(); escreve(ctx, t, 600, 270, { px: cabe(ctx, t, { px: 170, peso: 900 }, 1000), peso: 900, al: 'center', esp: -4 });
    const tag = D.verbo.toUpperCase(), tw = larg(ctx, tag, { px: 28, peso: 800 }) + 20, cert = 'CERTIFICADO', cw = larg(ctx, cert + ' ✓', { px: 44, peso: 900, it: true });
    let x = 600 - (tw + 16 + cw) / 2; caixa(ctx, x, 302, tw, 44, 6, BRANCO); escreve(ctx, tag, x + 10, 335, { px: 28, peso: 800, cor: '#111' });
    escreve(ctx, cert + ' ✓', x + tw + 16, 342, { px: 44, peso: 900, it: true });
    const baixo = [D.elev, D.cal ? D.cal + ' kcal' : null].filter(Boolean).join(' // ').toUpperCase(), bw = larg(ctx, baixo, { px: 30, fam: MONO });
    x = 600 - (bw + 260) / 2; escreve(ctx, baixo, x, 410, { px: 30, fam: MONO });
    let semente = [...String(D.a.id)].reduce((a, ch) => a * 31 + ch.charCodeAt(0) >>> 0, 7); x += bw + 30;
    for (let i = 0; i < 40; i++) { semente = (semente * 1103515245 + 12345) >>> 0; const lw = 1 + (semente >> 16) % 4; ctx.fillStyle = BRANCO; ctx.fillRect(x, 378, lw, 40); x += lw + 2 + (semente >> 20) % 3; }
    return recorta(c);
  });
  const listaBrilho = (D, linhas, cores) => {
    const [c, ctx] = novo(1200, 160 + linhas.length * 92);
    brilho(ctx, 10); linhas.forEach((t, i) => t && escreve(ctx, t, 160, 150 + i * 92, { px: 84, peso: 900, esp: -3, cor: (cores && cores[i]) || BRANCO })); apaga(ctx);
    return recorta(c);
  };
  modelo('lista-brilho', 'Lista com brilho', (D) => listaBrilho(D, [(D.dia + ' ' + D.mes + ' ' + D.ano), D.hora, D.a.titulo, D.prinCurto, D.elev, D.dist ? D.curto : null, D.ritmoTxt, D.cal ? D.cal + ' kcal' : null, D.bpm ? D.bpm + ' bpm' : null].filter(Boolean).map(s => s.toUpperCase())));
  modelo('dia-brilho', 'Dia com brilho', (D) => listaBrilho(D, [D.semana, D.dia + ' ' + D.mes, '', D.hora, D.verbo, D.prinCurto, D.elev, D.dist ? D.curto : null].filter(v => v != null).map(s => s.toUpperCase())));
  modelo('dia-curto', 'Dia curto', (D) => {
    const [c, ctx] = novo(1200, 520), d3 = D.semana.slice(0, 3).toUpperCase();
    brilho(ctx, 12); escreve(ctx, d3, 600, 200, { px: 180, peso: 900, al: 'center', cor: VERMELHO, esp: -6 });
    const st = statsCurtos(D).slice(0, 4).map(s => s.toUpperCase());
    st.forEach((t, i) => escreve(ctx, t, i % 2 ? 620 : 580, 300 + Math.floor(i / 2) * 90, { px: 72, peso: 900, al: i % 2 ? 'left' : 'right', esp: -3 }));
    apaga(ctx); return recorta(c);
  });
  modelo('cronometro', 'Cronômetro', (D) => {
    const [c, ctx] = novo(1200, 380), t = D.relogio;
    escreve(ctx, t, 600, 200, { px: cabe(ctx, t, { px: 170, fam: LARGA }, 1000), fam: LARGA, al: 'center' });
    const sub = [D.dist ? D.prinCurto : null, D.ritmoTxt, D.elev].filter(Boolean).join('   ').toUpperCase();
    escreve(ctx, sub, 600, 270, { px: cabe(ctx, sub, { px: 40, fam: LARGA }, 1000), fam: LARGA, al: 'center' });
    return recorta(c);
  }, D => !!D.relogio);
  modelo('empilhado-serifa', 'Empilhado em serifa', (D) => {
    const L = [[D.prinCurto], [D.elev], [D.dist ? D.curto : null, null, D.a.titulo], [D.ritmoTxt, D.hora], [D.cal ? D.cal + ' kcal' : null], [D.bpm ? D.bpm + ' bpm' : null, null, D.nomeMod]].filter(r => r[0]);
    const [c, ctx] = novo(1200, 140 + L.length * 120), m = { px: 24, fam: MONO };
    L.forEach(([t, e, d], i) => { const y = 160 + i * 120, w = escreve(ctx, t, 600, y, { px: 120, fam: SERIF, al: 'center' });
      if (e) escreve(ctx, e, 600 - w / 2 - 24, y - 30, { ...m, al: 'right' });
      if (d) quebra(ctx, d.toUpperCase(), m, 200).slice(0, 2).forEach((l, j) => escreve(ctx, l, 600 + w / 2 + 24, y - 50 + j * 28, m)); });
    return recorta(c);
  });
  modelo('janela', 'Janela', (D) => {
    const L = [D.dataNum, D.nomeMod, '', D.prinCurto, D.elev, D.curto, D.ritmoTxt, '', D.a.titulo].filter(v => v != null), [c, ctx] = novo(1100, 230 + L.length * 64);
    const x = 120, y = 80, w = 860, h = 110 + L.length * 64;
    caixa(ctx, x, y, w, h, 18, '#f2f2f2'); ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + 64); g.addColorStop(0, '#eaeaea'); g.addColorStop(1, '#cfcfcf'); ctx.fillStyle = g; ctx.fillRect(x, y, w, 64);
    ctx.fillStyle = '#b5b5b5'; ctx.fillRect(x, y + 64, w, 2); ctx.restore();
    ['#ff5f57', '#febc2e', '#28c840'].forEach((cor, i) => { ctx.fillStyle = '#c9c9c9'; ctx.beginPath(); ctx.arc(x + 36 + i * 36, y + 32, 12, 0, 7); ctx.fill(); });
    escreve(ctx, 'meus treinos', x + w / 2, y + 44, { px: 32, peso: 600, al: 'center', cor: '#333' });
    caixa(ctx, x + w - 44, y + 90, 22, 140, 11, AZUL);
    L.forEach((t, i) => t && escreve(ctx, t, x + 40, y + 140 + i * 64, { px: 42, peso: 500, cor: '#333' }));
    const lw = larg(ctx, L[L.length - 1], { px: 42, peso: 500 }); ctx.fillStyle = '#f5a524'; ctx.fillRect(x + 44 + lw, y + 140 + (L.length - 1) * 64 - 36, 4, 46);
    return recorta(c, 6);
  });
  const fino = (rot, valor, o) => (D) => {
    const [c, ctx] = novo(1200, 420), v = valor(D);
    escreve(ctx, rot(D), 600, 130, { px: 48, peso: 500, al: 'center', ...(o && o.r) });
    escreve(ctx, v, 600, 330, { px: cabe(ctx, v, { px: 220, peso: 200, ...(o && o.v) }, 1100), peso: 200, al: 'center', esp: -4, ...(o && o.v) });
    return recorta(c);
  };
  modelo('hora', 'Hora de início', fino(() => 'Início', D => D.hora));
  modelo('dia-fino', 'Dia e distância', fino(D => D.semana.slice(0, 3) + ', ' + D.dia + ' ' + D.mes, D => D.prin.join(' ')));
  modelo('data-serifa', 'Data em serifa', fino(() => 'Data', D => D.dia + ' de ' + TP.MESLONGO[Number(D.a.data.slice(5, 7)) - 1], { r: { fam: SERIF, peso: 400, px: 56 }, v: { fam: SERIF, it: true, peso: 400, esp: 0 } }));
  modelo('hora-serifa', 'Hora em serifa', fino(() => 'Início', D => D.hora, { r: { fam: SERIF, peso: 400, px: 56 }, v: { fam: SERIF, it: true, peso: 400, esp: 0 } }));
  modelo('zonas', 'Zonas de FC', (D) => {
    const z = zonas(D), tot = z.reduce((a, b) => a + b, 0), [c, ctx] = novo(1200, 520);
    escreve(ctx, D.a.titulo.toUpperCase(), 100, 120, { px: 26, peso: 800, esp: 2 }); escreve(ctx, D.curto.toUpperCase(), 1100, 120, { px: 26, peso: 800, al: 'right', esp: 2 });
    escreve(ctx, 'ZONAS', 100, 210, { px: 96, fam: LARGA });
    let x = 100; z.forEach((s, i) => { const w = s / tot * 1000; if (w > 0) caixa(ctx, x + 2, 250, Math.max(4, w - 4), 12, 6, ZCOR[i]); x += w; });
    z.forEach((s, i) => { const xx = 100 + i * 200; escreve(ctx, 'z' + (i + 1), xx, 310, { px: 24, peso: 600, cor: ZCOR[i] }); escreve(ctx, minTxt(s), xx, 345, { px: 28, peso: 600 }); });
    escreve(ctx, 'média ' + (D.bpm || '—') + ' bpm · máx. ' + (TP.num(D.a.fc_max) ? Math.round(D.a.fc_max) : '—') + ' bpm · zonas pela FC máx. de ' + D.fcmax, 100, 400, { px: 22, fam: MONO, cor: 'rgba(255,255,255,.7)' });
    return recorta(c);
  }, D => !!zonas(D));
  modelo('zonas-vertical', 'Zonas de FC (barra)', (D) => {
    const z = zonas(D), tot = z.reduce((a, b) => a + b, 0), [c, ctx] = novo(1000, 1300);
    escreve(ctx, D.a.titulo.toUpperCase(), 200, 110, { px: 24, peso: 800, esp: 2 }); escreve(ctx, 'ZONAS', 200, 190, { px: 80, fam: LARGA });
    let y = 1150; z.forEach((s, i) => { const h = s / tot * 900; if (h <= 0) return; y -= h; caixa(ctx, 200, y + 3, 60, Math.max(4, h - 6), 4, ZCOR[i]);
      escreve(ctx, 'Z' + (i + 1), 290, y + Math.min(h / 2, 40) + 12, { px: 28, peso: 700, cor: ZCOR[i] }); escreve(ctx, minTxt(s).toUpperCase(), 350, y + Math.min(h / 2, 40) + 12, { px: 28, peso: 700 }); });
    return recorta(c);
  }, D => !!zonas(D));
  modelo('caixa-mono', 'Caixa mono', (D) => {
    const st = D.stats.slice(0, 3), [c, ctx] = novo(1200, 320), cw = 960 / st.length;
    caixa(ctx, 80, 70, 1040, 190, 6, 'rgba(80,80,80,.85)');
    st.forEach(([l, v, u], i) => { escreve(ctx, l, 130 + cw * i, 140, { px: 30, fam: MONO, cor: 'rgba(255,255,255,.8)' }); escreve(ctx, v + (u ? ' ' + u : ''), 130 + cw * i, 210, { px: 46, fam: MONO }); });
    return recorta(c, 4);
  });
  modelo('alarme', 'Despertador', (D) => {
    const [c, ctx] = novo(1200, 400);
    caixa(ctx, 100, 70, 1000, 250, 40, '#050505'); ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(100, 70, 1000, 250, 40); ctx.stroke();
    escreve(ctx, D.hora, 160, 230, { px: 150, peso: 200, esp: -4 });
    escreve(ctx, D.a.titulo + ', ' + D.prinCurto, 165, 285, { px: 28, cor: 'rgba(255,255,255,.75)' });
    caixa(ctx, 900, 150, 140, 80, 40, '#34c759'); ctx.fillStyle = BRANCO; ctx.beginPath(); ctx.arc(1000, 190, 34, 0, 7); ctx.fill();
    return recorta(c, 4);
  });

  // ---------- janela
  let atual = null, canvas = null;
  const dlg = document.getElementById('dlg-share'), st = document.getElementById('share-status'), box = dlg.querySelector('.share-estilos');
  const galeria = async () => {
    box.replaceChildren(); st.textContent = 'Preparando os modelos…';
    try { await Promise.all(['200 40px Inter', '900 40px Inter', '400 40px Anton', '600 40px Fraunces', '400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '400 40px "Dela Gothic One"', '800 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))); } catch (e) {}
    const D = dados(); if (!D) return;
    const lista = M.filter(m => !m.ok || m.ok(D));
    if (!lista.some(m => m.k === atual)) atual = lista[0].k;
    const prontos = await Promise.all(lista.map(async m => { try { return [m, await m.f(D)]; } catch (e) { console.warn('modelo', m.k, e); return null; } }));
    prontos.filter(Boolean).forEach(([m, cv]) => {
      const b = document.createElement('button'), im = document.createElement('img');
      b.type = 'button'; b.dataset.e = m.k; b.setAttribute('role', 'radio'); b.setAttribute('aria-label', m.nome); b.title = m.nome;
      b.setAttribute('aria-checked', String(m.k === atual)); b._cv = cv;
      im.src = cv.toDataURL('image/png'); im.alt = '';
      b.appendChild(im);
      b.onclick = () => { atual = m.k; canvas = cv; st.textContent = m.nome + ' selecionado.'; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b))); };
      box.appendChild(b);
      if (m.k === atual) canvas = cv;
    });
    st.textContent = '';
  };
  const blob = () => new Promise(res => canvas.toBlob(res, 'image/png'));
  const arquivo = () => 'treino-' + String(TPT.id || '').slice(0, 10) + '-' + atual + '.png';
  const salvar = async () => { const a = document.createElement('a'); a.href = URL.createObjectURL(await blob()); a.download = arquivo(); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); };
  document.getElementById('t-compartilhar').addEventListener('click', () => { dlg.showModal(); galeria(); });
  document.getElementById('share-frase').addEventListener('input', () => { // redesenha só o balão com frase
    const b = box.querySelector('button[data-e="frase"]'), D = dados(), m = M.find(x => x.k === 'frase'); if (!b || !D) return;
    const cv = m.f(D); b._cv = cv; b.querySelector('img').src = cv.toDataURL('image/png'); if (atual === 'frase') canvas = cv;
    b.onclick = () => { atual = 'frase'; canvas = b._cv; st.textContent = m.nome + ' selecionado.'; box.querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b))); };
  });
  document.getElementById('share-fechar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  document.getElementById('share-salvar').addEventListener('click', async () => { if (!canvas) return; await salvar(); st.textContent = 'Imagem salva.'; });
  document.getElementById('share-copiar').addEventListener('click', async () => {
    if (!canvas) return;
    try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); st.textContent = 'Copiado! No Instagram, abra os stories e cole por cima da foto.'; }
    catch (e) { st.textContent = 'Este navegador não deixa copiar imagens. Use "Salvar".'; }
  });
  document.getElementById('share-enviar').addEventListener('click', async () => {
    if (!canvas) return;
    const f = new File([await blob()], arquivo(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try { await navigator.share({ files: [f] }); st.textContent = ''; }
      catch (e) { if (e.name !== 'AbortError') st.textContent = 'Não consegui abrir o compartilhamento.'; }
    } else { await salvar(); st.textContent = 'Este navegador não compartilha arquivos; a imagem foi salva.'; }
  });
  window.TP_SHARE = { modelos: M, dados };
})();
