// Análise por IA na página de cada treino.
// - Se o treino já tem análise pronta (dados/analises.json, escrita pela tarefa agendada do Claude), ela aparece aqui.
// - O botão "Analisar com o Claude" monta a ficha do treino (o mesmo texto de scripts/analise.py),
//   copia para a área de transferência e abre o Claude já com o texto, usando o plano da Aline (sem chave de API).
(() => {
  const FC_LEVE = 168;
  let analises = null;
  const carrega = () => analises || (analises = fetch('dados/analises.json', { cache: 'no-cache' })
    .then(r => r.ok ? r.json() : {}).catch(() => ({})));

  const num = (v) => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? null : n; };
  const mmss = (s) => { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  const dec = (v, c) => v.toFixed(c).replace('.', ',');
  const tab = (t) => { const d = dash.data(t); return d.status === 'ok' ? d.data : []; };
  const fim = (a) => { const t = new Date(String(a.id).slice(0, 16).replace(' ', 'T') + ':00Z'); t.setUTCMinutes(t.getUTCMinutes() + Math.round(num(a.min) || 0)); return t.toISOString().slice(11, 16); };
  const curta = (a) => {
    const p = [a.data, a.titulo, a.tipo];
    if (a.distancia) p.push(a.distancia); if (a.ritmo) p.push(a.ritmo);
    if (num(a.min)) p.push(Math.round(num(a.min)) + ' min'); if (num(a.fc_media)) p.push('FC ' + Math.round(num(a.fc_media)));
    return p.join(' · ');
  };

  const contexto = (a) => {
    const ind = Object.fromEntries(tab('indicadores').map(r => [r.chave, r.valor]));
    const c = ['Atleta amadora de triathlon (natação, bike, corrida) que também faz musculação; dados do Garmin e do Strava.',
      'Treino leve: corrida abaixo de ' + FC_LEVE + ' bpm, bike abaixo de ~150 bpm.'];
    if (a.modalidade === 'Corrida' && ind.ret_semana) c.push('Está voltando a correr depois de uma lesão na tíbia, num plano de retorno do ortopedista: semana ' + ind.ret_semana +
      ' de ' + tab('retorno_plano').length + ' (semanas 6 e 7 são de viagem, com 2 trotes leves de 20 min por semana), corridas de ' + (ind.ret_alvo_atual || '?') + ' min, ritmo acima de 7:00/km, FC abaixo de ' + FC_LEVE +
      ', correr antes da musculação (não logo depois) e dor até 2/10. Não sugira aumentar volume além do plano.');
    return c.join('\n');
  };

  const ficha = (a, det) => {
    const id = String(a.id), mod = a.modalidade, L = ['Treino: ' + a.titulo + ' (' + mod + ' · ' + a.tipo + ')', 'Quando: ' + a.data + ' às ' + id.slice(11, 16)];
    if (a.distancia) L.push('Distância: ' + a.distancia);
    if (a.ritmo) L.push('Ritmo/velocidade: ' + a.ritmo);
    if (num(a.min)) L.push('Duração: ' + Math.round(num(a.min)) + ' min');
    if (num(a.fc_media)) L.push('FC média ' + Math.round(num(a.fc_media)) + ' bpm' + (num(a.fc_max) ? ', máxima ' + Math.round(num(a.fc_max)) + ' bpm' : ''));
    const t = { 'Corrida': 'corridas', 'Bike': 'bike', 'Natação': 'natacao' }[mod];
    const ex = t ? tab(t).find(r => String(r.id) === id) : null;
    if (ex) {
      const campos = mod === 'Corrida' ? [['Cadência', 'cadencia', ' ppm'], ['Passada', 'passada_m', ' m'], ['% da FC máxima', 'pct_fcmax', '%'], ['Fase', 'fase', '']]
        : mod === 'Natação' ? [['Local', 'local', ''], ['Metros', 'metros', ''], ['Ritmo /100 m', 'ritmo_100m', ''], ['SWOLF', 'swolf', ''], ['Braçadas/min', 'bracadas_min', '']]
        : [['Ambiente', 'ambiente', ''], ['Categoria', 'categoria', '']];
      campos.forEach(([r, c, u]) => { if (ex[c] !== '' && ex[c] != null) L.push(r + ': ' + ex[c] + u); });
    }
    if (det) {
      const r = det.resumo || {};
      [['Ganho de elevação', 'elev_m', ' m'], ['Potência média', 'watts', ' W'], ['Calorias', 'cal', ' kcal'], ['Esforço relativo (Strava)', 'esforco', '']]
        .forEach(([rot, c, u]) => { if (r[c] && !(c === 'watts' && mod !== 'Bike')) L.push(rot + ': ' + r[c] + u); });
      const ps = det.parciais || [];
      if (ps.length) {
        L.push('Parciais:'); let ac = 0;
        ps.forEach(p => {
          ac += p.m;
          const rit = !p.v ? '—' : mod === 'Corrida' ? mmss(1000 / p.v) + ' /km' : mod === 'Natação' ? mmss(100 / p.v) + ' /100 m' : dec(p.v * 3.6, 1) + ' km/h';
          const rot = mod === 'Corrida' ? 'km ' + dec(ac / 1000, 2) : mod === 'Natação' ? 'até ' + Math.round(ac) + ' m' : 'até ' + dec(ac / 1000, 1) + ' km';
          L.push('  ' + rot + ': ' + mmss(p.s) + ' · ' + rit + (p.fc ? ' · FC ' + p.fc : '') + (p.sobe ? ' · subida ' + p.sobe + ' m' : ''));
        });
      }
      const s = det.series || {}, fc = s.fc || [], tt = s.t || [];
      if (fc.length > 10 && tt.length === fc.length) {
        const n = fc.length, med = [0, 1, 2].map(i => fc.slice(Math.floor(i * n / 3), Math.floor((i + 1) * n / 3))).filter(x => x.length).map(x => Math.round(x.reduce((a, b) => a + b, 0) / x.length));
        L.push('FC média por terço do treino: ' + med.join(' → ') + ' bpm');
        if (mod === 'Corrida') { let ac = 0; for (let i = 0; i < n - 1; i++) if (fc[i] > FC_LEVE) ac += tt[i + 1] - tt[i]; L.push('Tempo com FC acima de ' + FC_LEVE + ': ' + mmss(ac) + ' de ' + mmss(tt[n - 1])); }
      }
    }
    const ativ = tab('atividades');
    const antes = ativ.filter(x => x.data === a.data && String(x.id) < id).sort((x, y) => String(x.id) < String(y.id) ? -1 : 1);
    if (antes.length) L.push('Antes, no mesmo dia: ' + antes.map(x => String(x.id).slice(11, 16) + '–' + fim(x) + ' ' + x.modalidade + ' (' + x.titulo + ')').join('; '));
    const ant = ativ.filter(x => x.modalidade === mod && String(x.id) < id).sort((x, y) => String(x.id) < String(y.id) ? 1 : -1).slice(0, 5);
    if (ant.length) { L.push('Últimos treinos de ' + mod + ':'); ant.forEach(x => L.push('  ' + curta(x))); }
    return L.join('\n');
  };

  const pedido = (a, det) => 'Analise este treino meu como uma treinadora de triathlon. Responda em português, de forma curta e direta: ' +
    'como foi o treino, o que foi bom, o que ajustar e uma sugestão para o próximo. Se algo indicar risco (por exemplo, FC alta demais no retorno da lesão), diga com clareza.\n\n' +
    '## Contexto\n' + contexto(a) + '\n\n## Dados\n' + ficha(a, det);

  // texto da análise: parágrafos, listas com "- " e **negrito**
  const formata = (txt) => {
    const frag = document.createDocumentFragment();
    const inline = (el, s) => s.split(/(\*\*[^*]+\*\*)/).forEach(p => { if (/^\*\*[^*]+\*\*$/.test(p)) el.appendChild(TP.el('b', null, p.slice(2, -2))); else if (p) el.appendChild(document.createTextNode(p)); });
    txt.trim().split(/\n\s*\n/).forEach(bloco => {
      const linhas = bloco.split('\n').map(l => l.trim()).filter(Boolean);
      if (linhas.every(l => /^[-•]\s/.test(l))) { const ul = TP.el('ul'); linhas.forEach(l => { const li = TP.el('li'); inline(li, l.replace(/^[-•]\s+/, '')); ul.appendChild(li); }); frag.appendChild(ul); }
      else if (/^#+\s/.test(linhas[0]) && linhas.length === 1) frag.appendChild(TP.el('h3', null, linhas[0].replace(/^#+\s+/, '')));
      else { const p = TP.el('p'); inline(p, linhas.join(' ')); frag.appendChild(p); }
    });
    return frag;
  };

  const abreClaude = async (a, aviso) => {
    const det = TPT.det || await TP.carregaDet(a.id);
    const txt = pedido(a, det);
    let copiou = false;
    try { await navigator.clipboard.writeText(txt); copiou = true; } catch (e) {}
    window.open('https://claude.ai/new?q=' + encodeURIComponent(txt), '_blank', 'noopener');
    aviso.hidden = false;
    aviso.textContent = copiou ? 'Abri o Claude com os dados do treino. Se o texto não aparecer lá, é só colar: ele já está copiado.'
      : 'Abri o Claude com os dados do treino.';
  };

  dash.draw('treino-ia', (el) => {
    const x = TP.treino(); el.replaceChildren(); if (!x) return;
    const a = x.a, id = TPT.id;
    const cab = TP.el('div', 'head'); cab.append(TP.el('h2', null, 'Análise da IA'));
    const corpo = TP.el('div', 'ia-texto'), acoes = TP.el('div', 'ia-acoes'), aviso = TP.el('p', 'muted ia-aviso'); aviso.hidden = true; aviso.setAttribute('aria-live', 'polite');
    const btn = TP.el('button', 'btn', 'Analisar com o Claude'); btn.type = 'button';
    btn.addEventListener('click', () => abreClaude(a, aviso));
    acoes.append(btn); el.append(cab, corpo, acoes, aviso);
    corpo.append(TP.el('p', 'muted', 'Carregando…'));
    carrega().then(d => {
      if (TPT.id !== id) return;
      const an = d[a.id];
      if (an && an.texto) {
        corpo.replaceChildren(formata(an.texto));
        const [y, m, dd] = (an.em || '').split('-');
        if (y) cab.append(TP.el('span', 'muted', 'feita pelo Claude em ' + dd + '/' + m));
        btn.textContent = 'Perguntar mais ao Claude'; btn.className = 'btn ghost';
      } else corpo.replaceChildren(TP.el('p', 'muted', 'Este treino ainda não tem análise pronta. Toque no botão para o Claude analisar agora, com os dados do treino já preenchidos.'));
    });
  });
  TP.pedidoIA = (id) => { const a = TP.porId('atividades', id); return a ? TP.carregaDet(a.id).then(det => pedido(a, det)) : Promise.resolve(null); };
})();
