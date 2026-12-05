// Carrega as tabelas da pasta dados/ (um CSV por tabela) e redesenha a página quando chegam.
// Os gráficos de js/app.js se registram com dash.draw(nome, fn) e são desenhados de novo depois do carregamento.
window.dash = {
  TABELAS: ['semanas', 'meses', 'dias', 'trimestres_mod', 'evolucao', 'indicadores', 'atividades',
    'corridas', 'natacao', 'bike', 'musculacao', 'retorno', 'retorno_semanas', 'retorno_plano', 'rotas'],
  _d: {}, _fns: {}, _status: 'loading',
  data(id) {
    if (this._d[id]) return { status: 'ok', data: this._d[id] };
    return { status: this._status === 'loading' ? 'loading' : 'error', data: [] };
  },
  draw(name, fn) {
    if (fn) this._fns[name] = fn;
    const f = this._fns[name]; if (!f) return;
    document.querySelectorAll('[data-draw="' + name + '"]').forEach(el => { try { f(el); } catch (e) { console.error('Erro ao desenhar ' + name, e); } });
  },
  redrawAll() { Object.keys(this._fns).forEach(n => this.draw(n)); },
  setLink(id) { try { history.replaceState(null, '', '#' + id); } catch (e) {} },
  colors: ['#2f78a8', '#df9532', '#5fb38a', '#963c63', '#7a6ccc', '#a39e93']
};

dash.carregado = Promise.all(dash.TABELAS.map(t =>
  d3.text('dados/' + t + '.csv', { cache: 'no-cache' })
    .then(txt => { dash._d[t] = d3.csvParse(txt); })
    .catch(e => console.error('Não consegui ler dados/' + t + '.csv', e))
)).then(() => {
  dash._status = 'done';
  if (Object.keys(dash._d).length === 0 && location.protocol === 'file:') {
    console.error('Abra a página por um servidor (veja o README): o navegador não deixa ler os CSVs direto do disco.');
  }
  dash.redrawAll();
});
