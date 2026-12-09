// Modo noturno: o botão da lua/sol no topo alterna e a escolha fica guardada neste aparelho.
// Sem escolha guardada, o app segue o modo do celular.
(() => {
  const html = document.documentElement, btn = document.getElementById('tema');
  const meta = document.querySelector('meta[name=theme-color]');
  const escolhido = () => { try { return localStorage.getItem('tp-tema'); } catch (e) { return null; } };
  const sistema = window.matchMedia('(prefers-color-scheme: dark)');
  const aplica = (tema) => {
    html.dataset.tema = tema;
    if (meta) meta.content = tema === 'escuro' ? '#121513' : '#f4eee3';
    if (btn) { const esc = tema === 'escuro'; btn.setAttribute('aria-label', esc ? 'Ativar modo claro' : 'Ativar modo noturno'); btn.title = esc ? 'Modo claro' : 'Modo noturno'; btn.setAttribute('aria-pressed', String(esc)); }
    if (typeof redrawCharts === 'function') requestAnimationFrame(() => redrawCharts());
  };
  aplica(html.dataset.tema || (sistema.matches ? 'escuro' : 'claro'));
  if (btn) btn.addEventListener('click', () => {
    const novo = html.dataset.tema === 'escuro' ? 'claro' : 'escuro';
    try { localStorage.setItem('tp-tema', novo); } catch (e) {}
    html.classList.add('tema-troca'); aplica(novo); setTimeout(() => html.classList.remove('tema-troca'), 400);
  });
  sistema.addEventListener('change', (e) => { if (!escolhido()) aplica(e.matches ? 'escuro' : 'claro'); });
})();
