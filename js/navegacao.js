// Navegação no celular: barra inferior flutuante (indicador que desliza) e troca de aba arrastando
// o dedo para os lados. Na página de um treino, arrastar para a direita volta.
(() => {
  const tp = document.querySelector('.tp'), nav = tp.querySelector('.side'), main = tp.querySelector('main');
  const botoes = [...nav.querySelectorAll('button[data-tab]')], ordem = botoes.map(b => b.dataset.tab);
  const movel = () => window.matchMedia('(max-width:780px)').matches;
  const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const secao = (t) => tp.querySelector('section.tab[data-tab="' + t + '"]');
  const abaAtual = () => (tp.querySelector('section.tab:not([hidden])') || {}).dataset?.tab || 'inicio';

  // ---------- indicador (a "pílula" branca atrás do item ativo)
  const ind = document.createElement('span'); ind.className = 'nav-ind'; ind.setAttribute('aria-hidden', 'true'); nav.prepend(ind);
  const coloca = (pos, animado) => { // pos pode ser fracionário durante o arrasto (ex.: 2.4)
    if (!movel()) return;
    const i0 = Math.max(0, Math.min(botoes.length - 1, Math.floor(pos))), i1 = Math.min(botoes.length - 1, i0 + 1), f = Math.max(0, Math.min(1, pos - i0));
    const r = nav.getBoundingClientRect(), a = botoes[i0].getBoundingClientRect(), b = botoes[i1].getBoundingClientRect();
    ind.style.transition = animado && !reduzido() ? 'transform .32s cubic-bezier(.2,.8,.2,1), width .32s cubic-bezier(.2,.8,.2,1)' : 'none';
    ind.style.width = (a.width + (b.width - a.width) * f) + 'px';
    ind.style.transform = `translateX(${a.left - r.left + (b.left - a.left) * f}px)`;
    // o rótulo do item mais próximo fica destacado durante o arrasto
    const perto = Math.round(pos); botoes.forEach((x, i) => x.classList.toggle('perto', i === perto));
  };

  // ---------- troca de aba: guarda a rolagem de cada aba e atualiza a barra
  const rolagem = {};
  const showTabOriginal = window.showTab;
  window.showTab = (t) => {
    const antes = abaAtual(); if (antes !== t) rolagem[antes] = window.scrollY;
    showTabOriginal(t); tp.dataset.aba = t;
    const i = ordem.indexOf(t); if (i >= 0) coloca(i, true);
    if (movel() && antes !== t && t !== 'treino') window.scrollTo(0, rolagem[t] || 0);
  };
  tp.dataset.aba = abaAtual();
  requestAnimationFrame(() => coloca(Math.max(0, ordem.indexOf(abaAtual())), false));
  window.addEventListener('resize', () => coloca(Math.max(0, ordem.indexOf(abaAtual())), false));
  if (document.fonts) document.fonts.ready.then(() => coloca(Math.max(0, ordem.indexOf(abaAtual())), false));

  // ---------- lente de vidro: ao tocar a barra, uma bolha de vidro aparece sob o dedo, acompanha o
  // arrasto pelos itens e, ao soltar, encolhe até a cápsula do item escolhido (como a barra do iOS)
  const lente = document.createElement('span'); lente.className = 'nav-lente'; lente.setAttribute('aria-hidden', 'true'); nav.appendChild(lente);
  const MOLA = 'cubic-bezier(.34,1.45,.64,1)';
  let p = null, clicouAgora = 0;
  const geo = () => { const r = nav.getBoundingClientRect(); return { r, bs: botoes.map(b => b.getBoundingClientRect()) }; };
  const maisPerto = (x, bs) => { let m = 0, d = 1e9; bs.forEach((b, i) => { const c = Math.abs(b.left + b.width / 2 - x); if (c < d) { d = c; m = i; } }); return m; };
  const poeLente = (cx, w, h, r, trans, opac) => { // cx relativo à barra
    lente.style.transition = trans;
    lente.style.width = w + 'px'; lente.style.height = h + 'px';
    lente.style.transform = `translate(${cx - w / 2}px, ${(r.height - h) / 2}px)`;
    lente.style.opacity = opac;
  };
  const capsula = (i, G) => { const b = G.bs[i]; return { cx: b.left - G.r.left + b.width / 2, w: b.width, h: b.height }; };
  const grande = (G) => ({ w: G.bs[0].width + 16, h: G.r.height + 18 });
  nav.addEventListener('pointerdown', (e) => {
    if (!movel() || (e.pointerType === 'mouse' && e.button !== 0) || !e.target.closest('button[data-tab]')) return;
    const G = geo(), i = maisPerto(e.clientX, G.bs), c = capsula(i, G), L = grande(G);
    p = { id: e.pointerId, G, i, x0: e.clientX, moveu: false };
    try { nav.setPointerCapture(e.pointerId); } catch (_) {}
    nav.classList.add('lente-on');
    botoes.forEach((x, k) => x.classList.toggle('perto', k === i));
    if (reduzido()) { poeLente(c.cx, L.w, L.h, G.r, 'none', 1); return; }
    poeLente(c.cx, c.w, c.h, G.r, 'none', 0); lente.getBoundingClientRect(); // parte da cápsula…
    poeLente(c.cx, L.w, L.h, G.r, `transform .38s ${MOLA}, width .38s ${MOLA}, height .38s ${MOLA}, opacity .15s`, 1); // …e cresce
  });
  nav.addEventListener('pointermove', (e) => {
    if (!p || e.pointerId !== p.id) return;
    if (Math.abs(e.clientX - p.x0) > 6) p.moveu = true;
    if (!p.moveu) return;
    const G = p.G, L = grande(G), meia = L.w / 2;
    const cx = Math.max(meia - 8, Math.min(G.r.width - meia + 8, e.clientX - G.r.left)); // segue o dedo, sem sair muito da barra
    poeLente(cx, L.w, L.h, G.r, reduzido() ? 'none' : `width .3s ${MOLA}, height .3s ${MOLA}, opacity .15s`, 1);
    const i = maisPerto(e.clientX, G.bs);
    if (i !== p.i) { p.i = i; botoes.forEach((x, k) => x.classList.toggle('perto', k === i)); }
  });
  const solta = (e, cancelou) => {
    if (!p || e.pointerId !== p.id) return;
    const x = p; p = null;
    try { nav.releasePointerCapture(e.pointerId); } catch (_) {}
    const c = capsula(x.i, x.G);
    poeLente(c.cx, c.w, c.h, x.G.r, reduzido() ? 'none' : `transform .42s ${MOLA}, width .42s ${MOLA}, height .42s ${MOLA}, opacity .3s ease .12s`, 0);
    nav.classList.remove('lente-on');
    if (cancelou) { coloca(Math.max(0, ordem.indexOf(abaAtual())), true); return; }
    const t = ordem[x.i]; clicouAgora = performance.now();
    if (t !== abaAtual()) { showTab(t); dash.setLink(t); setTimeout(() => typeof redrawCharts === 'function' && redrawCharts(), 0); }
    else coloca(x.i, true);
  };
  nav.addEventListener('pointerup', (e) => solta(e, false));
  nav.addEventListener('pointercancel', (e) => solta(e, true));
  // o toque já foi tratado no pointerup: evita que o clique repita a troca de aba
  nav.addEventListener('click', (e) => { if (performance.now() - clicouAgora < 600 && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);

  // ---------- arrastar para os lados
  const IGNORA = '.leaflet-container, .t-graf, input, select, textarea, dialog, [data-sem-deslize]';
  let g = null; // gesto em andamento
  const rolaHorizontal = (el) => { for (let e = el; e && e !== main; e = e.parentElement) if (e.scrollWidth > e.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(e).overflowX)) return true; return false; };
  const limpa = (s) => { if (!s) return; s.style.transform = ''; s.style.transition = ''; s.style.position = ''; s.style.top = ''; s.style.left = ''; s.style.width = ''; s.style.willChange = ''; };

  main.addEventListener('touchstart', (e) => {
    if (!movel() || e.touches.length !== 1 || document.querySelector('dialog[open]')) return;
    const t = e.touches[0], W = window.innerWidth;
    if (t.clientX < 18 || t.clientX > W - 18) return; // bordas: deixa o gesto do sistema
    if (e.target.closest(IGNORA) || rolaHorizontal(e.target)) return;
    g = { x0: t.clientX, y0: t.clientY, t0: performance.now(), dx: 0, dir: null, aba: abaAtual(), viz: null, alvo: null };
  }, { passive: true });

  main.addEventListener('touchmove', (e) => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x0, dy = t.clientY - g.y0;
    if (!g.dir) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      g.dir = Math.abs(dx) > Math.abs(dy) * 1.3 ? 'h' : 'v';
      if (g.dir === 'v') { g = null; return; }
      g.cur = secao(g.aba); g.w = g.cur.offsetWidth; g.gap = 24;
      g.cur.style.willChange = 'transform';
    }
    e.preventDefault();
    // vizinha: a aba ao lado na ordem da barra; no treino, só para a direita (volta)
    const lado = dx > 0 ? -1 : 1;
    let alvo = null;
    if (g.aba === 'treino') alvo = lado < 0 ? (window.TPT && TPT.voltar) || 'inicio' : null;
    else { const i = ordem.indexOf(g.aba) + lado; alvo = ordem[i] || null; }
    if (alvo !== g.alvo) {
      if (g.viz) { g.viz.hidden = true; limpa(g.viz); }
      g.alvo = alvo; g.viz = alvo ? secao(alvo) : null;
      if (g.viz) {
        Object.assign(g.viz.style, { position: 'absolute', top: g.cur.offsetTop + 'px', left: g.cur.offsetLeft + 'px', width: g.w + 'px', willChange: 'transform' });
        g.viz.hidden = false;
        if (!g.viz._desenhada) { g.viz._desenhada = true; requestAnimationFrame(() => typeof redrawCharts === 'function' && redrawCharts()); }
      }
    }
    g.dx = g.viz ? dx : dx * 0.3; // sem vizinha: resistência elástica
    g.cur.style.transition = 'none'; g.cur.style.transform = `translateX(${g.dx}px)`;
    if (g.viz) { g.viz.style.transition = 'none'; g.viz.style.transform = `translateX(${g.dx + (dx > 0 ? -1 : 1) * (g.w + g.gap)}px)`; }
    if (g.aba !== 'treino') coloca(ordem.indexOf(g.aba) - g.dx / (g.w + g.gap), false);
  }, { passive: false });

  const fim = () => {
    if (!g || g.dir !== 'h') { g = null; return; }
    const x = g; g = null;
    const v = x.dx / Math.max(1, performance.now() - x.t0), vai = x.viz && (Math.abs(x.dx) > x.w * 0.28 || (Math.abs(v) > 0.45 && Math.abs(x.dx) > 30));
    const dur = reduzido() ? 0 : 280, curva = `transform ${dur}ms cubic-bezier(.2,.8,.2,1)`, sinal = x.dx > 0 ? 1 : -1;
    const termina = () => {
      limpa(x.cur);
      if (vai) {
        limpa(x.viz);
        if (x.aba === 'treino') TP.abre(x.alvo); else { showTab(x.alvo); dash.setLink(x.alvo); setTimeout(() => typeof redrawCharts === 'function' && redrawCharts(), 0); }
      } else { if (x.viz) { x.viz.hidden = true; limpa(x.viz); } coloca(Math.max(0, ordem.indexOf(abaAtual())), true); }
    };
    x.cur.style.transition = curva; if (x.viz) x.viz.style.transition = curva;
    if (vai) {
      x.cur.style.transform = `translateX(${sinal * (x.w + x.gap)}px)`; x.viz.style.transform = 'translateX(0)';
      if (x.aba !== 'treino') coloca(ordem.indexOf(x.alvo), true);
    } else {
      x.cur.style.transform = 'translateX(0)';
      if (x.viz) x.viz.style.transform = `translateX(${-sinal * (x.w + x.gap)}px)`;
    }
    if (!dur) termina(); else setTimeout(termina, dur + 20);
  };
  main.addEventListener('touchend', fim);
  main.addEventListener('touchcancel', fim);
})();
