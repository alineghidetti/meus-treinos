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
    const seg = r.tot_s || (n(a.min) ? n(a.min) * 60 : null);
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
    return {
      a, mod, cor, dist, ritmo, relogio, curto, stats, r,
      nomeMod: mod === 'Força' ? 'Musculação' : mod,
      verbo: { Corrida: 'Corrida', Bike: 'Pedal', Natação: 'Natação', Força: 'Treino' }[mod] || 'Treino',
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

  // ---------- janela
  let atual = null, canvas = null;
  const dlg = document.getElementById('dlg-share'), st = document.getElementById('share-status'), box = dlg.querySelector('.share-estilos');
  const galeria = async () => {
    box.replaceChildren(); st.textContent = 'Preparando os modelos…';
    try { await Promise.all(['400 40px "Instrument Serif"', 'italic 400 40px "Instrument Serif"', '400 40px "Dela Gothic One"', '800 40px Inter', '500 40px Inter'].map(f => document.fonts.load(f))); } catch (e) {}
    const D = dados(); if (!D) return;
    const lista = M.filter(m => !m.ok || m.ok(D));
    if (!lista.some(m => m.k === atual)) atual = lista[0].k;
    lista.forEach(m => {
      let cv; try { cv = m.f(D); } catch (e) { console.warn('modelo', m.k, e); return; }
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
