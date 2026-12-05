# Instruções para o Claude

- Publique as alterações direto na branch `main` (commit + push), sem pedir confirmação:
  o site no GitHub Pages (https://alineghidetti.github.io/meus-treinos/) é gerado a partir dela
  e a Aline quer ver as mudanças no ar automaticamente.
- Antes de publicar, confira a página no navegador (todas as abas, sem erros no console).
- Os dados ficam em `dados/*.csv`; os resumos são recalculados por `scripts/recalcula.py`.
- Escreva para a Aline em português.
- Ao mudar CSS ou JS, troque o `?v=` dos links em `index.html` (ex.: `?v=20261205b`), para o celular
  não usar a versão antiga guardada em cache.
