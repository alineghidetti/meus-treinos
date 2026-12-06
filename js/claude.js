// Chat com o Claude: perguntas e análises sobre os treinos.
// A chave da API fica só neste aparelho (localStorage) e vai direto do navegador para a Anthropic;
// nada passa pelo GitHub. Sem chave, dá para copiar os dados e colar no Claude.ai.
(() => {
  const SDK = 'https://esm.sh/@anthropic-ai/sdk@1.17.0';
  const MODELO = 'claude-opus-5-5';
  const CHAVE = 'tp-claude-chave';
  // tabelas enviadas como contexto (sem rotas.csv, que tem o desenho dos trajetos, e sem dias.csv, repetido em atividades)
  const TABELAS = ['indicadores', 'meses', 'semanas', 'trimestres_mod', 'evolucao', 'atividades', 'corridas', 'natacao', 'bike',
    'musculacao', 'retorno', 'retorno_plano', 'retorno_semanas'];
  const SUGESTOES = ['Como foi minha última semana?', 'Como está indo meu retorno à corrida?', 'Compare este mês com o anterior',
    'O que posso melhorar na natação?', 'Minha carga de treino está equilibrada?'];

  const $ = (s, el = document) => el.querySelector(s);
  const dlg = $('#dlg-claude'), lista = $('#cl-msgs'), campo = $('#cl-texto'), form = $('#cl-form'), envia = $('#cl-enviar');
  const cfg = $('#cl-cfg'), chat = $('#cl-chat'), status = $('#cl-status');
  let conversa = [], fluxo = null, dadosTxt = null, sdk = null;

  const chave = () => { try { return localStorage.getItem(CHAVE) || ''; } catch (e) { return ''; } };

  // ---------- dados de contexto
  const carregaDados = () => dadosTxt || (dadosTxt = Promise.all(TABELAS.map(t =>
    fetch('dados/' + t + '.csv', { cache: 'no-cache' }).then(r => r.ok ? r.text() : '').then(txt => txt ? `<tabela nome="${t}.csv">\n${txt.trim()}\n</tabela>` : '')
  )).then(p => p.filter(Boolean).join('\n\n')));

  const SISTEMA = `Você é um treinador e analista de dados esportivos conversando com a Aline dentro do app "Meus treinos".
Ela treina para triathlon (natação, bike, corrida) e faz musculação. Os dados vêm do Garmin e do Strava e estão nas tabelas CSV abaixo.

Como responder:
- Sempre em português do Brasil, num tom próximo e direto.
- Respostas curtas e fáceis de ler no celular: frases curtas, listas com poucos itens, negrito para números-chave. Evite tabelas largas (no máximo 3 colunas).
- Baseie-se nos dados. Cite datas e números concretos e diga quando algo é uma estimativa sua. Se faltar dado para responder, diga isso.
- Ela está voltando a correr depois de uma lesão, com um plano passado pelo ortopedista (tabelas retorno*). Não sugira passar do plano; para dor ou dúvida médica, oriente a falar com o ortopedista ou fisioterapeuta.

Dicionário rápido:
- atividades.csv: todas as sessões. id = data e hora de início; min = duração em minutos; fc_* = frequência cardíaca (bpm); te = efeito de treino aeróbico do Garmin.
- corridas.csv: pace_min_km em minutos decimais por km (6.5 = 6:30/km); eficiencia = velocidade ÷ FC (maior é melhor); fase = fase do plano.
- natacao.csv: ritmo_s = segundos por 100 m; swolf menor é melhor.
- bike.csv: vel_kmh, fc_media. musculacao.csv: ficha atual de exercícios, cargas e notas.
- semanas.csv / meses.csv / trimestres_mod.csv: horas (h_*) e volumes por período; razao_carga = carga da semana ÷ média das 4 anteriores (acima de ~1,5 é salto grande).
- evolucao.csv: indicadores mensais por modalidade. retorno*.csv: plano e sessões do retorno à corrida.`;

  // ---------- markdown simples e seguro (escapa tudo antes de formatar)
  const esc = (s) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
  const md = (txt) => {
    const linhas = txt.split('\n'), out = []; let i = 0;
    while (i < linhas.length) {
      const l = linhas[i];
      if (/^\s*\|.*\|\s*$/.test(l)) { // tabela
        const t = []; while (i < linhas.length && /^\s*\|.*\|\s*$/.test(linhas[i])) t.push(linhas[i++]);
        const cel = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
        const corpo = t.filter(r => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
        out.push('<div class="cl-tab"><table>' + corpo.map((r, k) => '<tr>' + cel(r).map(c => k ? `<td>${inline(c)}</td>` : `<th>${inline(c)}</th>`).join('') + '</tr>').join('') + '</table></div>');
        continue;
      }
      if (/^\s*([-*•]|\d+[.)])\s+/.test(l)) { // lista
        const num = /^\s*\d/.test(l), it = [];
        while (i < linhas.length && /^\s*([-*•]|\d+[.)])\s+/.test(linhas[i])) it.push(linhas[i++].replace(/^\s*([-*•]|\d+[.)])\s+/, ''));
        out.push(`<${num ? 'ol' : 'ul'}>` + it.map(x => `<li>${inline(x)}</li>`).join('') + `</${num ? 'ol' : 'ul'}>`);
        continue;
      }
      const h = l.match(/^#{1,4}\s+(.*)/);
      if (h) out.push(`<p class="cl-h">${inline(h[1])}</p>`);
      else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) out.push('<hr>');
      else if (l.trim()) out.push(`<p>${inline(l)}</p>`);
      i++;
    }
    return out.join('');
  };

  // ---------- interface
  const bolha = (quem, html) => { const d = document.createElement('div'); d.className = 'cl-msg ' + quem; d.innerHTML = html; lista.appendChild(d); lista.scrollTop = lista.scrollHeight; return d; };
  const mostraSugestoes = () => {
    lista.innerHTML = '<div class="cl-vazio"><p>Pergunte qualquer coisa sobre seus treinos. O Claude lê todos os seus dados antes de responder.</p><div class="cl-sug"></div></div>';
    const box = $('.cl-sug', lista);
    SUGESTOES.forEach(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = () => pergunta(s); box.appendChild(b); });
  };
  const tela = (qual) => { cfg.hidden = qual !== 'cfg'; chat.hidden = qual !== 'chat'; if (qual === 'cfg') { $('#cl-chave').value = chave(); $('#cl-remover').hidden = !chave(); } };
  const ocupado = (sim) => { envia.textContent = sim ? 'Parar' : 'Enviar'; envia.classList.toggle('parar', sim); campo.disabled = sim; };

  // o que está na tela agora (vai junto da pergunta, fora do trecho guardado em cache)
  const agora = () => {
    const aba = document.querySelector('.tp')?.dataset.aba || 'inicio', partes = [`Hoje é ${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}.`, `Aba aberta no app: ${aba}.`];
    if (window.TPM && TPM.mes) partes.push(`Mês selecionado no app: ${TPM.mes}.`);
    if (aba === 'treino' && window.TPT && TPT.det) partes.push(`Ela está vendo o treino ${TPT.id}. Resumo e parciais: ${JSON.stringify({ resumo: TPT.det.resumo, parciais: TPT.det.parciais })}`);
    return partes.join(' ');
  };

  const erroAmigavel = (e) => {
    const A = sdk && sdk.default;
    if (A && e instanceof A.AuthenticationError) return 'A chave da API não foi aceita. Confira tocando no ícone de chave, no alto.';
    if (A && e instanceof A.PermissionDeniedError) return 'Essa chave não tem permissão para usar o modelo.';
    if (A && e instanceof A.RateLimitError) return 'Muitas perguntas seguidas. Espere um minuto e tente de novo.';
    if (A && e instanceof A.APIConnectionError) return 'Sem conexão com o Claude. Confira a internet e tente de novo.';
    if (A && e instanceof A.APIError && /credit|billing/i.test(e.message || '')) return 'A conta da API está sem créditos. Adicione créditos no console da Anthropic.';
    return 'Não consegui responder agora (' + (e && e.message ? e.message.slice(0, 140) : 'erro') + ').';
  };

  async function pergunta(texto) {
    texto = (texto || '').trim(); if (!texto || fluxo) return;
    if (!chave()) { tela('cfg'); status.textContent = 'Primeiro, cole sua chave da API.'; return; }
    if (!conversa.length) lista.innerHTML = '';
    bolha('eu', `<p>${esc(texto)}</p>`); campo.value = ''; ajusta();
    const resp = bolha('ia', '<p class="cl-pensa"><span></span><span></span><span></span></p>');
    const msgUser = { role: 'user', content: [{ type: 'text', text: `<contexto>${agora()}</contexto>\n\n${texto}` }] };
    ocupado(true);
    let txt = '', pinta = 0;
    try {
      const [mod, dados] = await Promise.all([sdk ? Promise.resolve(sdk) : import(SDK), carregaDados()]); sdk = mod;
      const client = new mod.default({ apiKey: chave(), dangerouslyAllowBrowser: true });
      fluxo = client.beta.messages.stream({
        model: MODELO, max_tokens: 16000,
        output_config: { effort: 'medium' },
        betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default', // se o modelo recusar, a API tenta outro
        cache_control: { type: 'ephemeral' }, // guarda o contexto: as perguntas seguintes ficam bem mais baratas
        system: [{ type: 'text', text: SISTEMA }, { type: 'text', text: 'Dados da Aline:\n\n' + dados }],
        messages: [...conversa, msgUser]
      });
      for await (const ev of fluxo) {
        if (ev.type === 'content_block_delta' && ev.delta.type === 'text_delta') {
          txt += ev.delta.text;
          if (!pinta) pinta = requestAnimationFrame(() => { pinta = 0; resp.innerHTML = md(txt); lista.scrollTop = lista.scrollHeight; });
        }
      }
      const fim = await fluxo.finalMessage();
      if (fim.stop_reason === 'refusal') txt = txt || 'O Claude preferiu não responder a essa pergunta. Tente reformular.';
      else conversa.push(msgUser, { role: 'assistant', content: fim.content });
      if (fim.stop_reason === 'max_tokens') txt += '\n\n*(resposta cortada por ser longa demais)*';
      cancelAnimationFrame(pinta); resp.innerHTML = md(txt || '(sem resposta)');
    } catch (e) {
      cancelAnimationFrame(pinta);
      const A = sdk && sdk.default, parou = A && e instanceof A.APIUserAbortError;
      if (parou) resp.innerHTML = md((txt || '') + '\n\n*(interrompido)*');
      else { resp.classList.add('erro'); resp.innerHTML = `<p>${esc(erroAmigavel(e))}</p>`; console.warn('Claude:', e); }
    } finally {
      fluxo = null; ocupado(false); lista.scrollTop = lista.scrollHeight;
    }
  }

  // ---------- eventos
  const ajusta = () => { campo.style.height = 'auto'; campo.style.height = Math.min(campo.scrollHeight, 140) + 'px'; };
  campo.addEventListener('input', ajusta);
  campo.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && window.matchMedia('(hover:hover)').matches) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', (e) => { e.preventDefault(); if (fluxo) { fluxo.abort(); return; } pergunta(campo.value); });

  const abre = () => {
    tela(chave() ? 'chat' : 'cfg');
    if (!conversa.length && !lista.querySelector('.cl-msg')) mostraSugestoes();
    dlg.showModal(); carregaDados();
    if (chave() && window.matchMedia('(hover:hover)').matches) campo.focus();
  };
  document.querySelectorAll('[data-abre-claude]').forEach(b => b.addEventListener('click', abre));
  $('#cl-fechar').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  $('#cl-nova').addEventListener('click', () => { if (fluxo) fluxo.abort(); conversa = []; mostraSugestoes(); });
  $('#cl-engr').addEventListener('click', () => { status.textContent = ''; tela(cfg.hidden ? 'cfg' : 'chat'); });

  $('#cl-salvar').addEventListener('click', () => {
    const v = $('#cl-chave').value.trim();
    if (!/^sk-ant-/.test(v)) { status.textContent = 'A chave começa com "sk-ant-". Confira se copiou inteira.'; return; }
    try { localStorage.setItem(CHAVE, v); } catch (e) { status.textContent = 'Não consegui guardar a chave neste navegador.'; return; }
    status.textContent = ''; tela('chat'); if (!conversa.length) mostraSugestoes();
  });
  $('#cl-remover').addEventListener('click', () => { try { localStorage.removeItem(CHAVE); } catch (e) {} $('#cl-chave').value = ''; $('#cl-remover').hidden = true; status.textContent = 'Chave apagada deste aparelho.'; });
  $('#cl-copiar').addEventListener('click', async () => {
    try {
      const dados = await carregaDados();
      await navigator.clipboard.writeText(SISTEMA + '\n\n' + agora() + '\n\nDados da Aline:\n\n' + dados + '\n\nMinha pergunta: ');
      status.textContent = 'Dados copiados! Abra o Claude.ai, cole e escreva sua pergunta no final.';
    } catch (e) { status.textContent = 'Não consegui copiar. Tente de novo.'; }
  });
})();
